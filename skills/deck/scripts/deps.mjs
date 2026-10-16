#!/usr/bin/env node
/**
 * deps.mjs — feza-sunum önbelleği: bağımlılık yükleme, kurma ve Chromium başlatma.
 *
 * Kullanım (CLI):
 *     node scripts/deps.mjs --check     sabit sürümleri önbellekte arar, bulunanları yazar
 *     node scripts/deps.mjs --install   npm paketlerini ve Chromium'u önbelleğe kurar
 *
 * Kütüphane olarak (deck betikleri):
 *     import { loadDeps, launchChromium, ToolMissingError } from './deps.mjs';
 *
 *   loadDeps(names, { install })  Paket adı -> değer eşlemesi döner:
 *       'playwright'           -> playwright modülü (.chromium ile)
 *       '@axe-core/playwright' -> AxeBuilder sınıfı
 *       'pdfjs-dist'           -> paketin mutlak dizini (string). pdf.js Node'da
 *                                 içe aktarılmaz, tarayıcıya statik dosya olarak sunulur.
 *   launchChromium()              Başsız Chromium döner; çalıştırılabilir dosya yoksa
 *                                 ve kurulum açıksa Chromium'u kurup bir kez yeniden dener.
 *   ToolMissingError              Bağımlılık ya da Chromium yok; CLI'lar çıkış 2'ye çevirir.
 *
 * Önbellek kökü (cacheRoot): FEZA_SUNUM_CACHE; yoksa Windows %LOCALAPPDATA%\feza-sunum,
 * macOS ~/Library/Caches/feza-sunum, Linux ${XDG_CACHE_HOME:-~/.cache}/feza-sunum.
 * npm paketleri <kök>/node/, tarayıcılar <kök>/ms-playwright/ altına kurulur
 * (PLAYWRIGHT_BROWSERS_PATH önceden tanımlıysa o kullanılır; göreli ise Playwright
 * gibi INIT_CWD ya da çalışma dizinine göre mutlaklaştırılır). Paketler yalnız
 * önbellekten çözülür; repoya node_modules girmez.
 * Linux'ta Chromium'un sistem kütüphaneleri eksikse Chromium kurulmaz; hata
 * mesajı install-deps komutunu (sudo ile) önerir.
 * FEZA_SUNUM_NO_INSTALL=1 ise hiçbir kurulum denenmez (--install de çıkış 2 verir).
 *
 * Sabit sürümler (PINS): playwright 1.64.1, @axe-core/playwright 4.14.0,
 * pdfjs-dist 6.4.299. Önbellekte farklı sürüm bulunursa eksik sayılır.
 *
 * Çıkış kodları: 0 tümü hazır | 2 eksik bağımlılık, kurulum hatası ya da hatalı argüman.
 * (1 kullanılmaz; bu betik bulgu üretmez.)
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PINS = Object.freeze({
  'playwright': '1.64.1',
  '@axe-core/playwright': '4.14.0',
  'pdfjs-dist': '6.4.299',
});

// npm ve Chromium kurulumu için üst süre (ms).
const KURULUM_ZAMAN_ASIMI_MS = 590000;

// Hata mesajlarında gösterilen adlar.
const GORUNEN_AD = {
  'playwright': 'Playwright',
  '@axe-core/playwright': 'axe-core (@axe-core/playwright)',
  'pdfjs-dist': 'pdf.js (pdfjs-dist)',
};

const BU_DOSYA = fileURLToPath(import.meta.url);

// --------------------------------------------------------------------------- #
// Hata tipi / mesajlar
// --------------------------------------------------------------------------- #

export class ToolMissingError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'ToolMissingError';
  }
}

// Playwright'ın ASCII kutu karakterleri: ═ ║ ╔ ╗ ╚ ╝
const KUTU_KARAKTERI = /[═║╔╗╚╝]/g;

// Hata mesajını kısaltır. Playwright istemcisi mesajın başına "<api>: " ekler
// (ör. "browserType.launch: ") ve asıl nedeni çoğu zaman bir ASCII kutunun
// içine koyar; önek ve kutu atılır, ilk `enFazla` anlamlı satır tutulur.
function hataMetni(hata, enFazla = 3) {
  const metin = hata && hata.message ? hata.message : String(hata);
  const satirlar = metin
    .replace(/^\s*[a-z]\w*\.[a-z]\w*:/, '')
    .replace(KUTU_KARAKTERI, '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return satirlar.length ? satirlar.slice(0, enFazla).join('\n  ') : metin.trim() || metin;
}

function kurulumIpucu(install) {
  if (!install) {
    return 'Kurulum denenmedi (FEZA_SUNUM_NO_INSTALL=1 ya da install:false). ' +
      'Kurmak için / to install: node "' + BU_DOSYA + '" --install';
  }
  return 'Kurmak için / to install: node "' + BU_DOSYA + '" --install';
}

function eksikMesaji(adlar, ayrinti, install, kok) {
  const gorunen = adlar.map((ad) => GORUNEN_AD[ad] || ad).join(', ');
  return [
    'Otomatik kontrol çalışmadı: ' + gorunen + ' bulunamadı.',
    'Automated check could not run: ' + gorunen + ' not found.',
    ayrinti ? 'Ayrıntı / detail: ' + ayrinti : '',
    'Önbellek / cache: ' + path.join(kok, 'node'),
    kurulumIpucu(install),
  ]
    .filter(Boolean)
    .join('\n');
}

function chromiumMesaji(ayrinti, install, ipucu = kurulumIpucu(install)) {
  return [
    'Otomatik kontrol çalışmadı: Chromium bulunamadı ya da başlatılamadı.',
    'Automated check could not run: Chromium was not found or could not start.',
    ayrinti ? 'Ayrıntı / detail: ' + ayrinti : '',
    'Tarayıcı dizini / browsers path: ' + (process.env.PLAYWRIGHT_BROWSERS_PATH || '(varsayılan)'),
    ipucu,
  ]
    .filter(Boolean)
    .join('\n');
}

// --------------------------------------------------------------------------- #
// Önbellek kökü
// --------------------------------------------------------------------------- #

/**
 * Önbellek kökünü döner. Birleştirme hedef platformun yol kurallarıyla yapılır,
 * bu yüzden sonuç çalışan işletim sisteminden bağımsızdır.
 *
 * @param {Record<string, string|undefined>} env
 * @param {string} platform
 * @param {string} home
 * @returns {string}
 */
export function cacheRoot(env = process.env, platform = process.platform, home = os.homedir()) {
  if (env.FEZA_SUNUM_CACHE) return env.FEZA_SUNUM_CACHE;
  const p = platform === 'win32' ? path.win32 : path.posix;
  if (platform === 'win32') {
    const taban = env.LOCALAPPDATA || p.join(home, 'AppData', 'Local');
    return p.join(taban, 'feza-sunum');
  }
  if (platform === 'darwin') return p.join(home, 'Library', 'Caches', 'feza-sunum');
  // XDG: göreli XDG_CACHE_HOME geçersizdir, yok sayılır.
  const xdg = env.XDG_CACHE_HOME && p.isAbsolute(env.XDG_CACHE_HOME) ? env.XDG_CACHE_HOME : null;
  return p.join(xdg || p.join(home, '.cache'), 'feza-sunum');
}

function kurulumAcik() {
  return process.env.FEZA_SUNUM_NO_INSTALL !== '1';
}

// Mutlak önbellek kökü (göreli FEZA_SUNUM_CACHE çalışma dizinine göre çözülür).
function kokDizini() {
  return path.resolve(cacheRoot());
}

function nodeDizini(kok) {
  return path.join(kok, 'node');
}

// Playwright tarayıcı yolunu, playwright içe aktarılmadan önce ayarlar.
// playwright-core bu değişkeni modül yüklenirken okur. Kullanıcının verdiği göreli
// yol, Playwright'ın yaptığı gibi INIT_CWD ya da çalışma dizinine göre mutlaklaştırılır;
// yoksa chromiumKur'un alt süreci (cwd: playwright dizini) onu başka yere çözer.
// '0' (paket içi .local-browsers) iki süreçte de aynı yere çözüldüğü için kalır.
function tarayiciYolunuAyarla(kok) {
  process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.join(kok, 'ms-playwright');
  const yol = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (yol && yol !== '0' && !path.isAbsolute(yol)) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve(process.env.INIT_CWD || process.cwd(), yol);
  }
  return process.env.PLAYWRIGHT_BROWSERS_PATH;
}

// --------------------------------------------------------------------------- #
// Paket çözme (yalnız önbellekten)
// --------------------------------------------------------------------------- #

/**
 * Paketi <kök>/node/package.json'a göre çözer.
 * @returns {{ ad: string, dizin: string, surum: string, pkg: any, req: NodeRequire } | null}
 */
function paketBul(kok, ad) {
  const pkgJson = path.join(nodeDizini(kok), 'package.json');
  if (!fs.existsSync(pkgJson)) return null;
  const req = createRequire(pkgJson);
  const aramaYollari = req.resolve.paths(ad) || [];
  for (const nm of aramaYollari) {
    const aday = path.join(nm, ...ad.split('/'), 'package.json');
    if (!fs.existsSync(aday)) continue;
    try {
      const pkg = JSON.parse(fs.readFileSync(aday, 'utf8'));
      return { ad, dizin: path.dirname(aday), surum: pkg.version, pkg, req };
    } catch {
      return null;
    }
  }
  return null;
}

function hazirMi(bilgi) {
  return Boolean(bilgi) && bilgi.surum === PINS[bilgi.ad];
}

function axeSec(mod) {
  if (mod && typeof mod.AxeBuilder === 'function') return mod.AxeBuilder;
  if (mod && mod.default && typeof mod.default.AxeBuilder === 'function') {
    return mod.default.AxeBuilder;
  }
  if (mod && typeof mod.default === 'function') return mod.default;
  if (mod && mod.default && typeof mod.default.default === 'function') return mod.default.default;
  return null;
}

async function paketYukle(bilgi, kok, install) {
  if (bilgi.ad === 'pdfjs-dist') {
    if (!fs.existsSync(path.join(bilgi.dizin, 'build', 'pdf.mjs'))) {
      throw new ToolMissingError(
        eksikMesaji(['pdfjs-dist'], 'build/pdf.mjs yok: ' + bilgi.dizin, install, kok)
      );
    }
    return bilgi.dizin;
  }
  let mod;
  try {
    mod = await import(pathToFileURL(bilgi.req.resolve(bilgi.ad)).href);
  } catch (hata) {
    throw new ToolMissingError(eksikMesaji([bilgi.ad], hataMetni(hata), install, kok), {
      cause: hata,
    });
  }
  if (bilgi.ad === 'playwright') {
    const pw = mod && mod.chromium ? mod : mod && mod.default;
    if (!pw || !pw.chromium) {
      throw new ToolMissingError(
        eksikMesaji(['playwright'], 'playwright.chromium dışa aktarımı yok', install, kok)
      );
    }
    return pw;
  }
  const AxeBuilder = axeSec(mod);
  if (!AxeBuilder) {
    throw new ToolMissingError(
      eksikMesaji([bilgi.ad], 'AxeBuilder dışa aktarımı bulunamadı', install, kok)
    );
  }
  return AxeBuilder;
}

// --------------------------------------------------------------------------- #
// Kurulum
// --------------------------------------------------------------------------- #

const ALT_SUREC = {
  // Alt süreç çıktısı stderr'e gider; stdout JSON yazan CLI'lar için temiz kalır.
  stdio: ['ignore', 2, 2],
  timeout: KURULUM_ZAMAN_ASIMI_MS,
  windowsHide: true,
};

// Windows'ta npm, cmd.exe tırnaklama sorunlarından kaçınmak için node.exe'nin
// yanındaki npm-cli.js ile çalıştırılır; bulunamazsa npm.cmd cmd.exe üzerinden
// çağrılır (shell:true kullanmadan, DEP0190 uyarısını önlemek için).
function npmCalistir(args, cwd) {
  if (process.platform === 'win32') {
    const npmCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (fs.existsSync(npmCli)) {
      execFileSync(process.execPath, [npmCli, ...args], { ...ALT_SUREC, cwd });
      return;
    }
    const comspec = process.env.ComSpec || 'cmd.exe';
    execFileSync(comspec, ['/d', '/s', '/c', 'npm.cmd', ...args], { ...ALT_SUREC, cwd, shell: false });
    return;
  }
  execFileSync('npm', args, { ...ALT_SUREC, cwd, shell: false });
}

// Sabit sürümlü paketlerin TÜMÜNÜ tek npm çağrısıyla kurar. `--no-save`, aynı
// çağrıda adı geçmeyen paketleri budadığı için eksik olsun olmasın hepsi verilir.
function paketleriKur(kok) {
  const dizin = nodeDizini(kok);
  fs.mkdirSync(dizin, { recursive: true });
  const pkgJson = path.join(dizin, 'package.json');
  if (!fs.existsSync(pkgJson)) {
    fs.writeFileSync(pkgJson, JSON.stringify({ name: 'feza-sunum-deps', private: true }, null, 2) + '\n');
  }
  const paketler = Object.entries(PINS).map(([ad, surum]) => ad + '@' + surum);
  process.stderr.write('feza-sunum: bağımlılıklar kuruluyor (' + paketler.join(', ') + ') -> ' + dizin + '\n');
  npmCalistir(
    ['install', '--prefix', dizin, '--no-save', '--silent', '--no-audit', '--no-fund', ...paketler],
    dizin
  );
}

// Önbellekteki playwright paketinin CLI betiği (package.json "bin").
function playwrightCli(pwBilgi) {
  const bin = pwBilgi.pkg && pwBilgi.pkg.bin;
  const binYolu = typeof bin === 'string' ? bin : (bin && bin.playwright) || 'cli.js';
  return path.join(pwBilgi.dizin, binYolu);
}

// Chromium'u önbellekteki playwright CLI'ı ile kurar (process.execPath ile; kabuk
// yok). Alt süreç process.env'i, dolayısıyla PLAYWRIGHT_BROWSERS_PATH'i devralır.
function chromiumKur(pwBilgi) {
  if (!pwBilgi) throw new Error('playwright önbellekte bulunamadı');
  const cli = playwrightCli(pwBilgi);
  process.stderr.write('feza-sunum: Chromium kuruluyor -> ' + process.env.PLAYWRIGHT_BROWSERS_PATH + '\n');
  execFileSync(process.execPath, [cli, 'install', 'chromium'], { ...ALT_SUREC, cwd: pwBilgi.dizin });
}

// --------------------------------------------------------------------------- #
// Dışa açık API
// --------------------------------------------------------------------------- #

/**
 * İstenen bağımlılıkları önbellekten yükler; eksikse ve kurulum açıksa kurar.
 * Paketler yalnız <kök>/node/package.json'a göre çözülür (çıplak import denenmez).
 *
 * @param {string[]} names PINS anahtarları.
 * @param {{ install?: boolean }} [options] Varsayılan: FEZA_SUNUM_NO_INSTALL !== '1'.
 * @returns {Promise<Record<string, any>>} Anahtar paket adıdır:
 *   'playwright' -> playwright modülü (.chromium, .firefox, ...);
 *   '@axe-core/playwright' -> AxeBuilder sınıfı;
 *   'pdfjs-dist' -> paketin mutlak dizini (string; ör. <dizin>/build/pdf.mjs).
 * @throws {ToolMissingError} Paket bulunamadı ya da kurulamadı.
 */
export async function loadDeps(names, { install = kurulumAcik() } = {}) {
  const kok = kokDizini();
  tarayiciYolunuAyarla(kok);
  if (!Array.isArray(names)) throw new TypeError('loadDeps: names bir dizi olmalı.');
  for (const ad of names) {
    if (!Object.prototype.hasOwnProperty.call(PINS, ad)) {
      throw new TypeError('loadDeps: bilinmeyen bağımlılık "' + ad + '" (PINS: ' + Object.keys(PINS).join(', ') + ')');
    }
  }

  let bilgiler = names.map((ad) => paketBul(kok, ad));
  let eksik = names.filter((_, i) => !hazirMi(bilgiler[i]));
  if (eksik.length) {
    if (!install) {
      throw new ToolMissingError(eksikMesaji(eksik, surumAyrintisi(eksik, bilgiler, names), false, kok));
    }
    try {
      paketleriKur(kok);
    } catch (hata) {
      throw new ToolMissingError(
        eksikMesaji(eksik, 'npm install başarısız: ' + hataMetni(hata), true, kok),
        { cause: hata }
      );
    }
    bilgiler = names.map((ad) => paketBul(kok, ad));
    eksik = names.filter((_, i) => !hazirMi(bilgiler[i]));
    if (eksik.length) {
      throw new ToolMissingError(
        eksikMesaji(eksik, 'kurulumdan sonra da çözülemedi; ' + surumAyrintisi(eksik, bilgiler, names), true, kok)
      );
    }
  }

  const sonuc = {};
  for (let i = 0; i < names.length; i++) {
    sonuc[names[i]] = await paketYukle(bilgiler[i], kok, install);
  }
  return sonuc;
}

function surumAyrintisi(eksik, bilgiler, names) {
  return eksik
    .map((ad) => {
      const bilgi = bilgiler[names.indexOf(ad)];
      return bilgi
        ? ad + ' ' + bilgi.surum + ' bulundu, ' + PINS[ad] + ' gerekli'
        : ad + '@' + PINS[ad] + ' önbellekte yok';
    })
    .join('; ');
}

// Yalnız çalıştırılabilir dosya yoksa Chromium kurmak işe yarar. Kutudaki
// "npx playwright install-deps" önerisi bu desene takılmamalı.
function tarayiciEksikMi(metin) {
  return /Executable doesn't exist/.test(metin);
}

// Linux: "Host system is missing dependencies to run browsers." Chromium'u
// yeniden kurmak bunu çözmez; sistem kütüphaneleri install-deps ile kurulur.
function sistemKutuphanesiEksikMi(metin) {
  return /missing dependencies/i.test(metin);
}

function sistemKutuphanesiIpucu() {
  const sudo = typeof process.getuid === 'function' && process.getuid() !== 0 ? 'sudo ' : '';
  const pwBilgi = paketBul(kokDizini(), 'playwright');
  const komut = pwBilgi
    ? sudo + '"' + process.execPath + '" "' + playwrightCli(pwBilgi) + '" install-deps chromium'
    : sudo + 'npx playwright@' + PINS.playwright + ' install-deps chromium';
  return 'Sistem kütüphaneleri eksik; Chromium kurmak bunu çözmez. ' +
    'Kurmak için / to install system libraries: ' + komut;
}

// Başlatma hatasını ToolMissingError'a çevirir; nedene göre doğru ipucunu seçer.
function chromiumHatasi(hata, install) {
  const metin = hata && hata.message ? hata.message : String(hata);
  if (sistemKutuphanesiEksikMi(metin)) {
    return new ToolMissingError(chromiumMesaji(hataMetni(hata, 1), install, sistemKutuphanesiIpucu()), {
      cause: hata,
    });
  }
  // Dosya yoksa kutudaki "npx playwright install" yerine kendi ipucumuz yazılır;
  // ilk satır (beklenen yol) yeter.
  return new ToolMissingError(chromiumMesaji(hataMetni(hata, tarayiciEksikMi(metin) ? 1 : 3), install), {
    cause: hata,
  });
}

/**
 * Başsız Chromium başlatır. Çalıştırılabilir dosya yoksa ve kurulum açıksa
 * Chromium'u önbelleğe kurar ve bir kez yeniden dener. Sistem kütüphanesi
 * eksikse (Linux) kurulum denenmez; mesaj install-deps komutunu önerir.
 *
 * @param {{ install?: boolean }} [options] Varsayılan: FEZA_SUNUM_NO_INSTALL !== '1'.
 * @returns {Promise<import('playwright').Browser>}
 * @throws {ToolMissingError} Playwright ya da Chromium yok veya başlatılamadı.
 */
export async function launchChromium({ install = kurulumAcik() } = {}) {
  const { playwright } = await loadDeps(['playwright'], { install });
  try {
    return await playwright.chromium.launch({ headless: true });
  } catch (ilk) {
    if (!install || !tarayiciEksikMi(ilk && ilk.message ? ilk.message : String(ilk))) {
      throw chromiumHatasi(ilk, install);
    }
    try {
      chromiumKur(paketBul(kokDizini(), 'playwright'));
    } catch (hata) {
      throw new ToolMissingError(
        chromiumMesaji('Chromium kurulumu başarısız: ' + hataMetni(hata), install),
        { cause: hata }
      );
    }
    try {
      return await playwright.chromium.launch({ headless: true });
    } catch (ikinci) {
      throw chromiumHatasi(ikinci, install);
    }
  }
}

// --------------------------------------------------------------------------- #
// CLI
// --------------------------------------------------------------------------- #

function kurulanTarayicilar(tarayiciDizini) {
  try {
    return fs
      .readdirSync(tarayiciDizini, { withFileTypes: true })
      .filter((g) => g.isDirectory() && /^chromium/.test(g.name))
      .map((g) => g.name)
      .sort();
  } catch {
    return [];
  }
}

function kontrolEt() {
  const kok = kokDizini();
  const tarayiciDizini = tarayiciYolunuAyarla(kok);
  process.stdout.write('Önbellek: ' + kok + '\n');
  let eksikSayisi = 0;
  for (const [ad, surum] of Object.entries(PINS)) {
    const bilgi = paketBul(kok, ad);
    if (hazirMi(bilgi)) {
      process.stdout.write('  [tamam] ' + ad + '@' + surum + '  ' + bilgi.dizin + '\n');
    } else if (bilgi) {
      eksikSayisi++;
      process.stdout.write('  [eksik] ' + ad + '@' + surum + '  (' + bilgi.surum + ' bulundu: ' + bilgi.dizin + ')\n');
    } else {
      eksikSayisi++;
      process.stdout.write('  [eksik] ' + ad + '@' + surum + '  (önbellekte yok)\n');
    }
  }
  const tarayicilar = kurulanTarayicilar(tarayiciDizini);
  process.stdout.write(
    'Tarayıcılar (bilgi): ' + tarayiciDizini + ' -> ' + (tarayicilar.length ? tarayicilar.join(', ') : 'yok') + '\n'
  );
  if (eksikSayisi) {
    process.stderr.write(
      eksikSayisi + ' bağımlılık eksik. Kurmak için / to install: node "' + BU_DOSYA + '" --install\n'
    );
    return 2;
  }
  return 0;
}

async function kur() {
  if (!kurulumAcik()) {
    process.stderr.write('FEZA_SUNUM_NO_INSTALL=1: kurulum denenmez. Değişkeni kaldırıp yeniden çalıştırın.\n');
    return 2;
  }
  try {
    await loadDeps(Object.keys(PINS), { install: true });
    try {
      chromiumKur(paketBul(kokDizini(), 'playwright'));
    } catch (hata) {
      throw new ToolMissingError(chromiumMesaji('Chromium kurulumu başarısız: ' + hataMetni(hata), true), {
        cause: hata,
      });
    }
    // Doğrulama: kurulan Chromium gerçekten başlıyor mu?
    const tarayici = await launchChromium({ install: false });
    const surum = tarayici.version();
    await tarayici.close();
    const tarayicilar = kurulanTarayicilar(process.env.PLAYWRIGHT_BROWSERS_PATH);
    process.stdout.write('Hazır: ' + Object.entries(PINS).map(([a, s]) => a + '@' + s).join(', ') + '\n');
    process.stdout.write('Chromium ' + surum + ' (' + tarayicilar.join(', ') + ') -> ' + process.env.PLAYWRIGHT_BROWSERS_PATH + '\n');
    return 0;
  } catch (hata) {
    if (hata instanceof ToolMissingError) {
      process.stderr.write(hata.message + '\n');
    } else {
      process.stderr.write('Beklenmeyen hata: ' + (hata && hata.stack ? hata.stack : hata) + '\n');
    }
    return 2;
  }
}

async function cli(argv) {
  if (argv.length === 1 && argv[0] === '--check') return kontrolEt();
  if (argv.length === 1 && argv[0] === '--install') return kur();
  process.stderr.write('Kullanım: node scripts/deps.mjs --check | --install\n');
  return 2;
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
