#!/usr/bin/env node
/**
 * render.mjs — sunum HTML'ini Chromium ile PDF'e ve sayfa PNG'lerine çevirir.
 *
 * Kullanım:
 *     node scripts/render.mjs <deck.html> [--pdf <out.pdf>] [--png <dir>] [--scale <0.25-2>]
 *
 *   <deck.html>   Tek dosya sunum. Her sayfa bir `.slide` öğesidir (1920 × 1080 CSS px;
 *                 `@page{size:1920px 1080px;margin:0}`).
 *   --pdf FILE    PDF çıktısı. `@page` boyutu kullanılır, arka planlar basılır
 *                 (Chromium sayfası 1440 × 810 pt). Üst klasörler oluşturulur.
 *   --png DIR     Her `.slide` için DIR/sayfa-01.png, sayfa-02.png, ... yazılır.
 *   --scale S     PNG ölçeği (deviceScaleFactor), 0.25–2. Varsayılan 0.5 (960 × 540).
 *                 Yalnız PNG'leri etkiler: PDF her zaman ayrı bir bağlamda deviceScaleFactor 1
 *                 ile basılır (DPR'ye göre çizilen tuval ve srcset önizleme ölçeğine bağlı kalmaz).
 *
 * stdout'a sonuç JSON olarak yazılır:
 *     { "pages": 2, "pdf": "<mutlak yol>|null", "pngs": [...], "fontsEmbedded": true|false|null,
 *       "pdfPages": 2|null }
 *
 *   pages          `.slide` öğesi sayısı.
 *   pdfPages       PDF'teki `/Type /Page` sayısı (`/Pages` hariç). `pages`'ten farklıysa bir
 *                  sayfa tuvale sığmıyor ya da sayfa sonu eksik demektir.
 *   fontsEmbedded  PDF baytlarında `/Type /FontDescriptor` sayısı, `/FontFile2`, `/FontFile3`
 *                  ve `/FontFile` toplamına eşitse true. Type3 fontların (ör. renkli emoji)
 *                  glifleri PDF'in içinde çizildiği için onların dosyasız tanımlayıcıları
 *                  sayımdan düşülür. PDF'te nesne akışı (`/ObjStm`) varsa sözlükler sıkıştırılmış
 *                  olabileceğinden, hiç tanımlayıcı yoksa (metinsiz sunum) ya da PDF istenmediyse
 *                  null (kontrol edilemedi).
 *
 * Kütüphane olarak:
 *     import { renderDeck } from './render.mjs';
 *     const r = await renderDeck('SUNUM_x.html', { pdf: 'SUNUM_x.pdf', pngDir: '.feza/deck/<zaman>/', scale: 0.5 });
 *
 * Çıkış kodları: 0 başarılı | 1 bulgu: PDF sayfa sayısı `.slide` sayısından farklı ya da
 * gömülmemiş font var | 2 dosya yok, hiç `.slide` yok, gizli `.slide` var (display:none,
 * visibility:hidden ya da boyutsuz), argüman hatalı ya da Chromium yok.
 *
 * Bağımlılık: playwright (deps.mjs ile feza-sunum önbelleğinden; repoya node_modules girmez).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchChromium, ToolMissingError } from './deps.mjs';

// Sunum tuvali (CSS px).
const TUVAL = Object.freeze({ width: 1920, height: 1080 });
const OLCEK_EN_AZ = 0.25;
const OLCEK_EN_COK = 2;
const VARSAYILAN_OLCEK = 0.5;
// PDF bağlamının deviceScaleFactor'ü; --scale yalnız PNG önizlemelerini etkiler.
const PDF_OLCEGI = 1;
const GEZINME_ZAMAN_ASIMI_MS = 60000;
// Görünürlüğü denetlenmiş bir sayfanın ekran görüntüsü için üst sınır.
const EKRAN_GORUNTUSU_ZAMAN_ASIMI_MS = 15000;

const BU_DOSYA = fileURLToPath(import.meta.url);

const KULLANIM =
  'Kullanım: node scripts/render.mjs <deck.html> [--pdf <out.pdf>] [--png <dir>] [--scale <0.25-2>]';

// --------------------------------------------------------------------------- #
// Hata tipi
// --------------------------------------------------------------------------- #

/** Girdi hatası: dosya yok, `.slide` yok ya da seçenek geçersiz. CLI çıkış 2'ye çevirir. */
export class RenderInputError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'RenderInputError';
  }
}

// --------------------------------------------------------------------------- #
// PDF bayt incelemesi (Chromium PDF'lerinde nesne sözlükleri sıkıştırılmaz)
// --------------------------------------------------------------------------- #

function pdfMetni(pdf) {
  if (Buffer.isBuffer(pdf)) return pdf.toString('latin1');
  if (pdf instanceof Uint8Array || pdf instanceof ArrayBuffer) return Buffer.from(pdf).toString('latin1');
  throw new TypeError('PDF baytları Buffer, Uint8Array ya da ArrayBuffer olmalı.');
}

function nesneAkisiVarMi(metin) {
  return /\/ObjStm(?![A-Za-z0-9])/.test(metin);
}

// Her dolaylı nesnenin ("N G obj") sözlük kısmını, nesne numarasıyla eşler.
// Akış içeriği (stream ... endstream) atlanır; ikili veri sözlük sanılmaz.
function nesneSozlukleri(metin) {
  const sozlukler = new Map();
  const bas = /(\d+)\s+\d+\s+obj(?![A-Za-z0-9])/g;
  const son = /(?<![A-Za-z])(?:stream|endobj)(?![A-Za-z])/g;
  let m;
  while ((m = bas.exec(metin))) {
    const baslangic = m.index + m[0].length;
    son.lastIndex = baslangic;
    const s = son.exec(metin);
    const bitis = s ? s.index : metin.length;
    sozlukler.set(m[1], metin.slice(baslangic, bitis));
    let devam = bitis;
    if (s && s[0] === 'stream') {
      const akisSonu = metin.indexOf('endstream', bitis);
      devam = akisSonu === -1 ? metin.length : akisSonu;
    }
    bas.lastIndex = Math.max(devam, bas.lastIndex);
  }
  return sozlukler;
}

const TANIMLAYICI_RE = /\/Type\s*\/FontDescriptor(?![A-Za-z0-9])/;
const FONT_DOSYASI_RE = /\/FontFile[23]?(?![A-Za-z0-9])/;

// Type3 fontların başvurduğu ve font dosyası taşımayan tanımlayıcıların sayısı.
function dosyasizType3Tanimlayicilari(metin) {
  const sozlukler = nesneSozlukleri(metin);
  const numaralar = new Set();
  for (const sozluk of sozlukler.values()) {
    if (!/\/Subtype\s*\/Type3(?![A-Za-z0-9])/.test(sozluk)) continue;
    const ref = sozluk.match(/\/FontDescriptor\s+(\d+)\s+\d+\s+R(?![A-Za-z0-9])/);
    if (!ref) continue;
    const tanim = sozlukler.get(ref[1]);
    if (tanim && TANIMLAYICI_RE.test(tanim) && !FONT_DOSYASI_RE.test(tanim)) numaralar.add(ref[1]);
  }
  return numaralar.size;
}

/**
 * PDF'teki fontların gömülü olup olmadığını bayt sayımıyla söyler.
 *
 * @param {Buffer|Uint8Array|ArrayBuffer} pdf
 * @returns {boolean|null} true: her tanımlayıcının font dosyası var (Type3 hariç);
 *   false: en az biri eksik; null: `/ObjStm` var ya da hiç tanımlayıcı yok.
 */
export function embeddedFontStatus(pdf) {
  const metin = pdfMetni(pdf);
  if (nesneAkisiVarMi(metin)) return null;
  const tanimlayici = (metin.match(new RegExp(TANIMLAYICI_RE.source, 'g')) || []).length;
  if (tanimlayici === 0) return null;
  const dosya = (metin.match(new RegExp(FONT_DOSYASI_RE.source, 'g')) || []).length;
  return dosya === tanimlayici - dosyasizType3Tanimlayicilari(metin);
}

/**
 * PDF sayfa sayısı: `/Type /Page` sözlükleri (`/Pages` düğümleri sayılmaz).
 *
 * @param {Buffer|Uint8Array|ArrayBuffer} pdf
 * @returns {number|null} `/ObjStm` varsa (sayfa sözlükleri sıkıştırılmış olabilir) null.
 */
export function pdfPageCount(pdf) {
  const metin = pdfMetni(pdf);
  if (nesneAkisiVarMi(metin)) return null;
  return (metin.match(/\/Type\s*\/Page(?![A-Za-z0-9])/g) || []).length;
}

// --------------------------------------------------------------------------- #
// Render
// --------------------------------------------------------------------------- #

function olcekGecerliMi(olcek) {
  return typeof olcek === 'number' && Number.isFinite(olcek) && olcek >= OLCEK_EN_AZ && olcek <= OLCEK_EN_COK;
}

// Girdi HTML'ini mutlak yola çevirir; yoksa ya da dosya değilse RenderInputError.
function girdiDosyasi(htmlPath) {
  if (typeof htmlPath !== 'string' || htmlPath.trim() === '') {
    throw new RenderInputError('Sunum HTML dosyasının yolu gerekli.');
  }
  const yol = path.resolve(htmlPath);
  let bilgi;
  try {
    bilgi = fs.statSync(yol);
  } catch {
    throw new RenderInputError('Dosya bulunamadı: ' + yol);
  }
  if (!bilgi.isFile()) throw new RenderInputError('Dosya değil: ' + yol);
  return yol;
}

function ciktiYolu(deger, ad) {
  if (deger === null || deger === undefined) return null;
  if (typeof deger !== 'string' || deger.trim() === '') {
    throw new RenderInputError(ad + ' boş olmayan bir yol olmalı.');
  }
  return path.resolve(deger);
}

function pngAdi(sira) {
  return 'sayfa-' + String(sira).padStart(2, '0') + '.png';
}

// Sunumu verilen deviceScaleFactor ile yeni bir bağlamda açar; yükleme ve fontlar beklenir.
async function sekmeAc(tarayici, kaynak, olcek) {
  const baglam = await tarayici.newContext({ viewport: { ...TUVAL }, deviceScaleFactor: olcek });
  const sekme = await baglam.newPage();
  await sekme.goto(pathToFileURL(kaynak).href, { waitUntil: 'load', timeout: GEZINME_ZAMAN_ASIMI_MS });
  await sekme.evaluate(() => document.fonts.ready.then(() => undefined));
  return sekme;
}

// `.slide` öğelerini sayar. Hiç yoksa ya da gizli olan varsa RenderInputError: gizli
// sayfanın ekran görüntüsü alınamaz, PDF'te ise ya hiç yer almaz ya da boş basılır.
async function sayfalariDenetle(sekme, kaynak) {
  const sayfalar = sekme.locator('.slide');
  const adet = await sayfalar.count();
  if (adet === 0) {
    throw new RenderInputError('Sunumda hiç .slide öğesi yok: ' + kaynak);
  }
  const gizli = [];
  for (let i = 0; i < adet; i++) {
    if (!(await sayfalar.nth(i).isVisible())) gizli.push(i + 1 + '. sayfa');
  }
  if (gizli.length) {
    throw new RenderInputError(
      'Gizli .slide var: ' + gizli.join(', ') + ' (display:none, visibility:hidden ya da boyutsuz). ' +
        'Gizli sayfa PNG\'ye çekilemez, PDF\'te ya hiç yer almaz ya da boş basılır; ' +
        'sayfayı silin ya da görünür yapın: ' + kaynak
    );
  }
  return { sayfalar, adet };
}

/**
 * Sunumu Chromium'da açar; istenirse PDF'e ve sayfa PNG'lerine çevirir.
 *
 * @param {string} htmlPath Sunum HTML dosyası.
 * @param {{ pdf?: string|null, pngDir?: string|null, scale?: number }} [options]
 * @returns {Promise<{ pages: number, pdf: string|null, pngs: string[], fontsEmbedded: boolean|null,
 *   pdfPages: number|null }>} Yollar mutlaktır.
 * @throws {RenderInputError} Dosya yok, `.slide` yok, gizli `.slide` var ya da seçenek geçersiz.
 * @throws {ToolMissingError} Playwright ya da Chromium yok.
 */
export async function renderDeck(htmlPath, { pdf = null, pngDir = null, scale = VARSAYILAN_OLCEK } = {}) {
  const kaynak = girdiDosyasi(htmlPath);
  if (!olcekGecerliMi(scale)) {
    throw new RenderInputError(
      'Ölçek ' + OLCEK_EN_AZ + ' ile ' + OLCEK_EN_COK + ' arasında bir sayı olmalı: ' + String(scale)
    );
  }
  const pdfYolu = ciktiYolu(pdf, 'pdf');
  const pngDizini = ciktiYolu(pngDir, 'pngDir');
  if (pdfYolu && path.relative(pdfYolu, kaynak) === '') {
    throw new RenderInputError('PDF çıktısı girdi dosyasının üzerine yazılamaz: ' + pdfYolu);
  }

  const tarayici = await launchChromium();
  try {
    // PNG'ler --scale ölçeğinde, PDF PDF_OLCEGI ölçeğinde basılır. Ölçekler aynıysa tek
    // bağlam yeter; değilse PDF için sunum ikinci bir bağlamda yeniden açılır.
    const ilkOlcek = pngDizini ? scale : PDF_OLCEGI;
    const sekme = await sekmeAc(tarayici, kaynak, ilkOlcek);
    const { sayfalar, adet } = await sayfalariDenetle(sekme, kaynak);

    // Önce PNG'ler (ekran ortamı), sonra PDF (baskı ortamı).
    const pngs = [];
    if (pngDizini) {
      fs.mkdirSync(pngDizini, { recursive: true });
      for (let i = 0; i < adet; i++) {
        const hedef = path.join(pngDizini, pngAdi(i + 1));
        const png = await sayfalar.nth(i).screenshot({
          type: 'png',
          animations: 'disabled',
          timeout: EKRAN_GORUNTUSU_ZAMAN_ASIMI_MS,
        });
        fs.writeFileSync(hedef, png);
        pngs.push(hedef);
      }
    }

    let fontsEmbedded = null;
    let pdfPages = null;
    if (pdfYolu) {
      const pdfSekmesi = ilkOlcek === PDF_OLCEGI ? sekme : await sekmeAc(tarayici, kaynak, PDF_OLCEGI);
      const baytlar = await pdfSekmesi.pdf({ preferCSSPageSize: true, printBackground: true });
      fs.mkdirSync(path.dirname(pdfYolu), { recursive: true });
      fs.writeFileSync(pdfYolu, baytlar);
      fontsEmbedded = embeddedFontStatus(baytlar);
      pdfPages = pdfPageCount(baytlar);
    }

    return { pages: adet, pdf: pdfYolu, pngs, fontsEmbedded, pdfPages };
  } finally {
    await tarayici.close().catch(() => {});
  }
}

// --------------------------------------------------------------------------- #
// CLI
// --------------------------------------------------------------------------- #

const DEGERLI_SECENEKLER = new Set(['--pdf', '--png', '--scale']);

function olcekAyristir(metin) {
  const duz = metin.trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(duz)) {
    throw new RenderInputError('--scale bir sayı olmalı (' + OLCEK_EN_AZ + '–' + OLCEK_EN_COK + '): ' + metin);
  }
  const olcek = Number(duz);
  if (!olcekGecerliMi(olcek)) {
    throw new RenderInputError('--scale ' + OLCEK_EN_AZ + ' ile ' + OLCEK_EN_COK + ' arasında olmalı: ' + metin);
  }
  return olcek;
}

function argumanlariAyristir(argv) {
  const secenek = { girdi: null, pdf: null, png: null, scale: VARSAYILAN_OLCEK, yardim: false };
  const gorulen = new Set();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      secenek.yardim = true;
      continue;
    }
    if (DEGERLI_SECENEKLER.has(arg)) {
      const deger = argv[i + 1];
      if (deger === undefined || deger.startsWith('--') || deger.trim() === '') {
        throw new RenderInputError(arg + ' bir değer bekler.');
      }
      if (gorulen.has(arg)) throw new RenderInputError(arg + ' birden çok kez verildi.');
      gorulen.add(arg);
      i++;
      if (arg === '--scale') secenek.scale = olcekAyristir(deger);
      else secenek[arg.slice(2)] = deger;
      continue;
    }
    if (arg.startsWith('-')) throw new RenderInputError('Bilinmeyen seçenek: ' + arg);
    if (secenek.girdi !== null) throw new RenderInputError('Fazla argüman: ' + arg);
    secenek.girdi = arg;
  }
  if (!secenek.yardim && secenek.girdi === null) {
    throw new RenderInputError('Sunum HTML dosyası gerekli.');
  }
  return secenek;
}

// Beklenmeyen hatanın kısa metni. Playwright mesajlarındaki "<api>: " öneki, ANSI renk
// kodları ve "Call log:" sonrası çağrı günlüğü atılır; ilk 3 anlamlı satır tutulur.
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

// Sonuçtaki bulgular (çıkış 1) ve bilgi notları.
function bulgular(sonuc) {
  const liste = [];
  if (sonuc.pdfPages !== null && sonuc.pdfPages !== sonuc.pages) {
    liste.push(
      'Bulgu: PDF ' + sonuc.pdfPages + ' sayfa, sunumda ' + sonuc.pages + ' .slide var. ' +
        'Bir sayfa tuvale sığmıyor ya da sayfa sonu eksik ' +
        '(@page{size:1920px 1080px;margin:0}, her .slide 1920 × 1080 px).'
    );
  }
  if (sonuc.fontsEmbedded === false) {
    liste.push(
      'Bulgu: PDF\'te gömülmemiş font var; PDF başka bir makinede farklı fontla görünebilir.'
    );
  }
  return liste;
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
    sonuc = await renderDeck(secenek.girdi, { pdf: secenek.pdf, pngDir: secenek.png, scale: secenek.scale });
  } catch (hata) {
    if (hata instanceof RenderInputError || hata instanceof ToolMissingError) {
      process.stderr.write(hata.message + '\n');
    } else {
      process.stderr.write('Render başarısız / render failed: ' + hataOzeti(hata) + '\n');
    }
    return 2;
  }

  process.stdout.write(JSON.stringify(sonuc, null, 2) + '\n');
  if (sonuc.pdf && sonuc.fontsEmbedded === null) {
    process.stderr.write(
      'Bilgi: gömülü font kontrol edilemedi (PDF\'te nesne akışı var ya da hiç metin yok).\n'
    );
  }
  const liste = bulgular(sonuc);
  for (const satir of liste) process.stderr.write(satir + '\n');
  return liste.length ? 1 : 0;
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
