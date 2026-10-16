#!/usr/bin/env node
/**
 * shoot.mjs — çalışan uygulamadan kişisel verisi maskelenmiş ekran görüntüsü alır.
 *
 * Kullanım:
 *     node scripts/shoot.mjs <url> --out <png> [--viewport WxH] [--mask <css>]...
 *                            [--selector <css>] [--wait <ms>] [--full]
 *
 *   <url>            http://, https:// ya da file:// adresi. Yerel bir HTML dosyasının yolu da
 *                    verilebilir (boşluk ve Türkçe karakter içerebilir); file: URL'sine çevrilir.
 *   --out FILE       PNG çıktısı (.png uzantılı). Üst klasörler oluşturulur.
 *   --viewport WxH   Görüntü alanı, CSS px (100–4096). Varsayılan 1440x900. Görüntü
 *                    deviceScaleFactor 2 ile alınır: 1440x900 → 2880 × 1800 piksel.
 *   --mask CSS       Üzerine #FF00FF kutu çizilecek öğe (kişisel veri). Birden çok kez
 *                    verilebilir. Hiçbir öğeyle eşleşmeyen maske hatadır: maskelenmesi istenen
 *                    veri bulunamadıysa maskesiz görüntü yazılmaz.
 *   --selector CSS   Yalnız bu öğenin görüntüsü alınır. Tek bir görünür öğeyle eşleşmeli.
 *   --wait MS        Sayfa yüklendikten (ağ boşta) sonra ek bekleme, 0–120000 ms. Varsayılan 0.
 *   --full           Tüm sayfa (görüntü alanının dışı dahil). --selector ile birlikte verilemez.
 *
 * Seçiciler Playwright seçicisidir (CSS; `text=`, `xpath=` önekleri de çalışır).
 *
 * stdout'a sonuç JSON olarak yazılır (boyutlar PNG'nin cihaz pikselleridir):
 *     { "out": "<mutlak yol>", "width": 2880, "height": 1800 }
 *
 * Kütüphane olarak:
 *     import { shoot } from './shoot.mjs';
 *     const r = await shoot('http://127.0.0.1:3000/', { out: '.feza/deck/<zaman>/ekran-1.png',
 *       viewport: '1440x900', masks: ['.kullanici-adi'], selector: null, waitMs: 0, fullPage: false });
 *
 * Çıkış kodları: 0 başarılı | 2 adrese ulaşılamadı, gezinme hata verdi (HTTP ≥ 400 dahil),
 * seçici ya da maske bulunamadı, argüman hatalı ya da Chromium yok.
 * (1 kullanılmaz; bu betik bulgu üretmez.)
 *
 * Bağımlılık: playwright (deps.mjs ile feza-sunum önbelleğinden; repoya node_modules girmez).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchChromium, ToolMissingError } from './deps.mjs';

// 1920 tuvalde keskinlik için cihaz ölçeği.
const CIHAZ_OLCEGI = 2;
const VARSAYILAN_GORUNTU_ALANI = '1440x900';
const GORUNTU_ALANI_EN_AZ = 100;
const GORUNTU_ALANI_EN_COK = 4096;
const BEKLEME_EN_COK_MS = 120000;
const MASKE_RENGI = '#FF00FF';
const GEZINME_ZAMAN_ASIMI_MS = 60000;
// Seçici ve maske öğelerinin sayfada belirmesi için kısa bekleme.
const SECICI_ZAMAN_ASIMI_MS = 5000;
const EKRAN_GORUNTUSU_ZAMAN_ASIMI_MS = 30000;
const DESTEKLENEN_SEMALAR = new Set(['http:', 'https:', 'file:']);

const BU_DOSYA = fileURLToPath(import.meta.url);

const KULLANIM =
  'Kullanım: node scripts/shoot.mjs <url> --out <png> [--viewport WxH] [--mask <css>]... ' +
  '[--selector <css>] [--wait <ms>] [--full]';

// --------------------------------------------------------------------------- #
// Hata tipi
// --------------------------------------------------------------------------- #

/**
 * Girdi ya da sayfa hatası: argüman geçersiz, adrese ulaşılamadı, gezinme hata verdi,
 * seçici ya da maske bulunamadı. CLI çıkış 2'ye çevirir.
 */
export class ShootInputError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'ShootInputError';
  }
}

// --------------------------------------------------------------------------- #
// Girdi doğrulama (tarayıcı açılmadan)
// --------------------------------------------------------------------------- #

// Adresi doğrular. Şemasız metin yerel dosya yolu sayılır ve file: URL'sine çevrilir.
function hedefAdres(url) {
  if (typeof url !== 'string' || url.trim() === '') {
    throw new ShootInputError('Adres gerekli (http://, https://, file:// ya da yerel dosya yolu).');
  }
  const metin = url.trim();
  // Windows sürücü harfli yol (C:\… ya da C:/…) URL şeması sanılmasın.
  if (!/^[A-Za-z]:[\\/]/.test(metin)) {
    let adres = null;
    try {
      adres = new URL(metin);
    } catch {
      adres = null;
    }
    if (adres) {
      if (!DESTEKLENEN_SEMALAR.has(adres.protocol)) {
        throw new ShootInputError(
          'Desteklenmeyen adres: ' + metin + '. Adres http://, https:// ya da file:// ile başlamalı ' +
            '(ör. http://localhost:3000/).'
        );
      }
      return adres.href;
    }
  }
  const yol = path.resolve(metin);
  let bilgi = null;
  try {
    bilgi = fs.statSync(yol);
  } catch {
    bilgi = null;
  }
  if (!bilgi || !bilgi.isFile()) {
    throw new ShootInputError(
      'Adres geçersiz ya da dosya bulunamadı: ' + metin + ' (http://, https://, file:// ya da yerel dosya yolu).'
    );
  }
  return pathToFileURL(yol).href;
}

function ciktiYolu(out) {
  if (typeof out !== 'string' || out.trim() === '') {
    throw new ShootInputError('Çıktı yolu gerekli (--out <png>).');
  }
  const yol = path.resolve(out);
  if (path.extname(yol).toLowerCase() !== '.png') {
    throw new ShootInputError('Çıktı .png uzantılı olmalı: ' + yol);
  }
  let bilgi = null;
  try {
    bilgi = fs.statSync(yol);
  } catch {
    bilgi = null;
  }
  if (bilgi && !bilgi.isFile()) throw new ShootInputError('Çıktı yolu bir dosya değil: ' + yol);
  return yol;
}

/**
 * 'WxH' biçimli görüntü alanını ayrıştırır (CSS px).
 * @param {string} metin
 * @returns {{ width: number, height: number }}
 */
function goruntuAlani(metin) {
  if (typeof metin !== 'string') {
    throw new ShootInputError('Görüntü alanı WxH biçiminde bir metin olmalı (ör. 1440x900).');
  }
  const m = metin.trim().match(/^(\d{1,5})\s*[xX×]\s*(\d{1,5})$/);
  if (!m) {
    throw new ShootInputError('Görüntü alanı WxH biçiminde olmalı (ör. 1440x900): ' + metin);
  }
  const width = Number(m[1]);
  const height = Number(m[2]);
  for (const deger of [width, height]) {
    if (deger < GORUNTU_ALANI_EN_AZ || deger > GORUNTU_ALANI_EN_COK) {
      throw new ShootInputError(
        'Görüntü alanının kenarları ' + GORUNTU_ALANI_EN_AZ + '–' + GORUNTU_ALANI_EN_COK + ' CSS px olmalı: ' + metin
      );
    }
  }
  return { width, height };
}

function seciciMetni(deger, ad) {
  if (typeof deger !== 'string' || deger.trim() === '') {
    throw new ShootInputError(ad + ' boş olmayan bir seçici olmalı.');
  }
  return deger;
}

function maskeListesi(masks) {
  if (!Array.isArray(masks)) throw new ShootInputError('masks bir seçici dizisi olmalı.');
  return masks.map((s) => seciciMetni(s, 'Maske'));
}

function beklemeSuresi(waitMs) {
  if (!Number.isInteger(waitMs) || waitMs < 0 || waitMs > BEKLEME_EN_COK_MS) {
    throw new ShootInputError('Bekleme 0–' + BEKLEME_EN_COK_MS + ' ms arasında bir tam sayı olmalı: ' + String(waitMs));
  }
  return waitMs;
}

// --------------------------------------------------------------------------- #
// Yardımcılar
// --------------------------------------------------------------------------- #

// Playwright mesajlarındaki "<api>: " öneki, ANSI renk kodları ve "Call log:" sonrası
// çağrı günlüğü atılır; ilk 3 anlamlı satır tutulur.
function hataOzeti(hata) {
  const metin = hata && hata.message ? hata.message : String(hata);
  const satirlar = metin
    .replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
    .split(/\r?\n\s*Call log:/)[0]
    .replace(/^\s*[a-z]\w*\.[a-z]\w*:\s*/, '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return satirlar.length ? satirlar.slice(0, 3).join('\n  ') : metin.trim() || metin;
}

function zamanAsimiMi(hata) {
  return Boolean(hata) && hata.name === 'TimeoutError';
}

// PNG baytlarından cihaz pikseli boyutu (IHDR: genişlik 16–19., yükseklik 20–23. bayt).
function pngBoyutu(baytlar) {
  if (baytlar.length < 24 || baytlar.readUInt32BE(0) !== 0x89504e47 || baytlar.toString('latin1', 12, 16) !== 'IHDR') {
    throw new Error('Ekran görüntüsü PNG değil.');
  }
  return { width: baytlar.readUInt32BE(16), height: baytlar.readUInt32BE(20) };
}

// Adresi açar; ulaşılamazsa, zaman aşımında ya da HTTP ≥ 400'de ShootInputError.
async function sayfayiAc(sekme, adres) {
  let yanit;
  try {
    yanit = await sekme.goto(adres, { waitUntil: 'networkidle', timeout: GEZINME_ZAMAN_ASIMI_MS });
  } catch (hata) {
    const neden = zamanAsimiMi(hata)
      ? 'sayfa ' + GEZINME_ZAMAN_ASIMI_MS / 1000 + ' sn içinde yüklenip ağ boşta durumuna gelmedi'
      : hataOzeti(hata);
    throw new ShootInputError('Adres açılamadı / could not open: ' + adres + '\n  ' + neden, { cause: hata });
  }
  if (yanit && yanit.status() >= 400) {
    throw new ShootInputError(
      'Adres hata döndürdü / page returned an error: HTTP ' + yanit.status() + ' ' + yanit.statusText() + ' — ' + adres
    );
  }
}

// Her maske en az bir öğeyle eşleşmeli; öğe kısa bir süre içinde belirmezse hata.
async function maskeleriHazirla(sekme, maskeler) {
  const konumlar = [];
  for (const secici of maskeler) {
    const konum = sekme.locator(secici);
    try {
      await konum.first().waitFor({ state: 'attached', timeout: SECICI_ZAMAN_ASIMI_MS });
    } catch (hata) {
      if (zamanAsimiMi(hata)) {
        throw new ShootInputError(
          'Maske hiçbir öğeyle eşleşmedi: ' + secici + '. Kişisel veri maskelenemeyeceği için görüntü yazılmadı.',
          { cause: hata }
        );
      }
      throw new ShootInputError('Geçersiz maske seçicisi: ' + secici + '\n  ' + hataOzeti(hata), { cause: hata });
    }
    konumlar.push(konum);
  }
  return konumlar;
}

// Seçici tek ve görünür bir öğeyle eşleşmeli. Önce öğenin sayfada belirmesi beklenir ve
// eşleşmeler sayılır; görünürlük yalnız tek eşleşmede beklenir. Böylece ilki gizli, sonraki
// görünür birden çok eşleşme (ör. ayrı mobil ve masaüstü menüsü) "gizli" diye raporlanmaz.
async function seciliOge(sekme, secici) {
  const konum = sekme.locator(secici);
  try {
    await konum.first().waitFor({ state: 'attached', timeout: SECICI_ZAMAN_ASIMI_MS });
  } catch (hata) {
    if (!zamanAsimiMi(hata)) {
      throw new ShootInputError('Geçersiz seçici: ' + secici + '\n  ' + hataOzeti(hata), { cause: hata });
    }
    throw new ShootInputError('Seçici bulunamadı: ' + secici, { cause: hata });
  }
  const adet = await konum.count();
  if (adet > 1) {
    const gorunur = await konum.filter({ visible: true }).count();
    throw new ShootInputError(
      'Seçici ' + adet + ' öğeyle eşleşti (' + gorunur + ' görünür, ' + (adet - gorunur) + ' gizli); ' +
        'tek öğe seçin: ' + secici
    );
  }
  try {
    await konum.first().waitFor({ state: 'visible', timeout: SECICI_ZAMAN_ASIMI_MS });
  } catch (hata) {
    if (!zamanAsimiMi(hata)) {
      throw new ShootInputError('Geçersiz seçici: ' + secici + '\n  ' + hataOzeti(hata), { cause: hata });
    }
    // Beklerken öğe sayfadan kalkmış olabilir.
    const kalan = await konum.count().catch(() => 0);
    throw new ShootInputError(
      kalan === 0
        ? 'Seçici bulunamadı: ' + secici
        : 'Seçici görünür bir öğeyle eşleşmedi: ' + secici + ' (öğe gizli)',
      { cause: hata }
    );
  }
  return konum;
}

// --------------------------------------------------------------------------- #
// Ekran görüntüsü
// --------------------------------------------------------------------------- #

/**
 * Adresi Chromium'da açar ve maskeli ekran görüntüsünü PNG olarak yazar.
 *
 * @param {string} url http(s)/file adresi ya da yerel HTML dosyasının yolu.
 * @param {{ out: string, viewport?: string, masks?: string[], selector?: string|null,
 *   waitMs?: number, fullPage?: boolean }} options
 * @returns {Promise<{ out: string, width: number, height: number }>} `out` mutlak yoldur;
 *   boyutlar PNG'nin cihaz pikselleridir (deviceScaleFactor 2).
 * @throws {ShootInputError} Girdi geçersiz, adrese ulaşılamadı, gezinme hata verdi,
 *   seçici ya da maske bulunamadı.
 * @throws {ToolMissingError} Playwright ya da Chromium yok.
 */
export async function shoot(
  url,
  { out, viewport = VARSAYILAN_GORUNTU_ALANI, masks = [], selector = null, waitMs = 0, fullPage = false } = {}
) {
  const adres = hedefAdres(url);
  const hedef = ciktiYolu(out);
  const alan = goruntuAlani(viewport);
  const maskeler = maskeListesi(masks);
  const secici = selector === null || selector === undefined ? null : seciciMetni(selector, 'Seçici');
  const bekleme = beklemeSuresi(waitMs);
  if (typeof fullPage !== 'boolean') throw new ShootInputError('fullPage true ya da false olmalı.');
  if (secici && fullPage) {
    throw new ShootInputError('Tam sayfa (--full) ile seçici (--selector) birlikte kullanılamaz.');
  }

  const tarayici = await launchChromium();
  try {
    const baglam = await tarayici.newContext({ viewport: alan, deviceScaleFactor: CIHAZ_OLCEGI });
    const sekme = await baglam.newPage();
    await sayfayiAc(sekme, adres);
    if (bekleme > 0) await sekme.waitForTimeout(bekleme);

    const mask = await maskeleriHazirla(sekme, maskeler);
    const ayar = {
      type: 'png',
      mask,
      maskColor: MASKE_RENGI,
      animations: 'disabled',
      timeout: EKRAN_GORUNTUSU_ZAMAN_ASIMI_MS,
    };
    const baytlar = secici
      ? await (await seciliOge(sekme, secici)).screenshot(ayar)
      : await sekme.screenshot({ ...ayar, fullPage });

    const { width, height } = pngBoyutu(baytlar);
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    fs.writeFileSync(hedef, baytlar);
    return { out: hedef, width, height };
  } finally {
    await tarayici.close().catch(() => {});
  }
}

// --------------------------------------------------------------------------- #
// CLI
// --------------------------------------------------------------------------- #

const DEGERLI_SECENEKLER = new Set(['--out', '--viewport', '--mask', '--selector', '--wait']);

function beklemeAyristir(metin) {
  if (!/^\d+$/.test(metin.trim())) {
    throw new ShootInputError('--wait 0–' + BEKLEME_EN_COK_MS + ' arasında bir tam sayı (ms) olmalı: ' + metin);
  }
  return beklemeSuresi(Number(metin.trim()));
}

function argumanlariAyristir(argv) {
  const secenek = {
    url: null,
    out: null,
    viewport: VARSAYILAN_GORUNTU_ALANI,
    masks: [],
    selector: null,
    waitMs: 0,
    fullPage: false,
    yardim: false,
  };
  const gorulen = new Set();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      secenek.yardim = true;
      continue;
    }
    if (arg === '--full') {
      if (gorulen.has(arg)) throw new ShootInputError(arg + ' birden çok kez verildi.');
      gorulen.add(arg);
      secenek.fullPage = true;
      continue;
    }
    if (DEGERLI_SECENEKLER.has(arg)) {
      const deger = argv[i + 1];
      if (deger === undefined || deger.startsWith('--') || deger.trim() === '') {
        throw new ShootInputError(arg + ' bir değer bekler.');
      }
      i++;
      if (arg === '--mask') {
        secenek.masks.push(deger);
        continue;
      }
      if (gorulen.has(arg)) throw new ShootInputError(arg + ' birden çok kez verildi.');
      gorulen.add(arg);
      if (arg === '--wait') secenek.waitMs = beklemeAyristir(deger);
      else if (arg === '--viewport') secenek.viewport = deger;
      else secenek[arg.slice(2)] = deger;
      continue;
    }
    if (arg.startsWith('-')) throw new ShootInputError('Bilinmeyen seçenek: ' + arg);
    if (secenek.url !== null) throw new ShootInputError('Fazla argüman: ' + arg);
    secenek.url = arg;
  }
  if (!secenek.yardim) {
    if (secenek.url === null) throw new ShootInputError('Adres gerekli.');
    if (secenek.out === null) throw new ShootInputError('--out <png> gerekli.');
  }
  return secenek;
}

async function cli(argv) {
  let secenek;
  try {
    secenek = argumanlariAyristir(argv);
  } catch (hata) {
    process.stderr.write(hata.message + '\n' + KULLANIM + '\n');
    return 2;
  }
  if (secenek.yardim) {
    process.stdout.write(KULLANIM + '\n');
    return 0;
  }

  let sonuc;
  try {
    sonuc = await shoot(secenek.url, {
      out: secenek.out,
      viewport: secenek.viewport,
      masks: secenek.masks,
      selector: secenek.selector,
      waitMs: secenek.waitMs,
      fullPage: secenek.fullPage,
    });
  } catch (hata) {
    if (hata instanceof ShootInputError || hata instanceof ToolMissingError) {
      process.stderr.write(hata.message + '\n');
    } else {
      process.stderr.write('Ekran görüntüsü alınamadı / screenshot failed: ' + hataOzeti(hata) + '\n');
    }
    return 2;
  }

  process.stdout.write(JSON.stringify(sonuc, null, 2) + '\n');
  return 0;
}

// Doğrudan çalıştırıldıysa CLI'ı başlat (içe aktarıldığında değil).
function anaModulMu() {
  if (!process.argv[1]) return false;
  try {
    const bu = fs.realpathSync(BU_DOSYA);
    const giris = fs.realpathSync(path.resolve(process.argv[1]));
    return process.platform === 'win32' ? bu.toLowerCase() === giris.toLowerCase() : bu === giris;
  } catch {
    return false;
  }
}

if (anaModulMu()) {
  cli(process.argv.slice(2)).then(
    (kod) => {
      process.exitCode = kod;
    },
    (hata) => {
      process.stderr.write('Beklenmeyen hata: ' + (hata && hata.stack ? hata.stack : hata) + '\n');
      process.exitCode = 2;
    }
  );
}
