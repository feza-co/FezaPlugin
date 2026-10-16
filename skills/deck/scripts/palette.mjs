#!/usr/bin/env node
/**
 * palette.mjs — marka renginden sunum paleti (renk token'ları) türetir.
 *
 * Kullanım:
 *     node scripts/palette.mjs --brand <hex> [--bg <hex>] [--css]
 *
 *   --brand <hex>  Marka rengi: #rrggbb ya da #rgb (# isteğe bağlı). Kabukta #
 *                  yorum başlatabilir; değeri tırnakla yaz: --brand "#ff671e".
 *   --bg <hex>     Sayfa zemini. Varsayılan #ffffff.
 *   --css          JSON yerine tek satır `:root{--zemin:…;--metin:…;…}` yazar
 *                  (8 token, aşağıdaki sırayla).
 *
 * Token kuralları (plan A.6):
 *   zemin          girdi zemin
 *   metin          #1d2733; zeminde < 4,5:1 ise OKLCH L düşürülür
 *   metin-ikincil  #5a6878; zeminde < 4,5:1 ise OKLCH L düşürülür
 *   vurgu-dekor    marka rengi aynen (şerit, kısa çizgi, ikon, vurgulanan seri)
 *   vurgu-metin    marka rengi zeminde ≥ 4,5:1 ise aynen; değilse OKLCH'de C ve h
 *                  korunur, L 0,005 adımlarla düşürülür, ilk ≥ 4,5:1 değerde durulur
 *   vurgu-zemin    OKLCH L = 0,97, C = min(C, 0,03), aynı h (açıklama bantları)
 *   vurgu-uzeri    #ffffff, vurgu-metin üzerinde ≥ 4,5:1 ise; değilse metin
 *   cizgi          #e3e7ec
 *
 * Kontrast WCAG 2.x göreli parlaklık formülüyle hesaplanır ve yuvarlanmaz.
 * Oklab / OKLCH dönüşümü Björn Ottosson'un 2020 tanımına göredir; sRGB
 * doğrusallaştırması WCAG formülüyle aynıdır. Tüm renk çıktıları küçük harf
 * #rrggbb biçimindedir.
 *
 * Varsayılan çıktı JSON'dur: { tokens, contrast }. `contrast` kaydının
 * anahtarları "<ön plan>/<arka plan>" biçimindedir: metin/zemin,
 * metin-ikincil/zemin, vurgu-dekor/zemin (yalnız bilgi; dekor metin değildir),
 * vurgu-metin/zemin, vurgu-uzeri/vurgu-metin.
 *
 * Koyulaştırma yalnız L'yi düşürür; koyu zeminde metin token'ları 4,5:1'i
 * sağlayamayabilir. Bu durumda stderr'e uyarı yazılır, çıkış kodu değişmez.
 *
 * Çıkış kodları: 0 başarılı | 2 girdi hatası (geçersiz hex, eksik ya da
 * bilinmeyen argüman). Bu betik bulgu raporlamaz; 1 kullanılmaz.
 *
 * Bağımlılık yok (Node ESM, yalnız standart modüller).
 */

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// --------------------------------------------------------------------------- #
// Sabitler
// --------------------------------------------------------------------------- #

const AA = 4.5;
const L_ADIMI = 0.005;
const VARSAYILAN_ZEMIN = '#ffffff';
const METIN = '#1d2733';
const METIN_IKINCIL = '#5a6878';
const CIZGI = '#e3e7ec';
const BEYAZ = '#ffffff';
const SIYAH = '#000000';
const VURGU_ZEMIN_L = 0.97;
const VURGU_ZEMIN_C_UST = 0.03;
// Doğrusal sRGB'de gamut toleransı (kayan nokta artıkları için).
const GAMUT_TOLERANSI = 1e-6;
const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

// A.6 sırası; --css çıktısı ve tokens nesnesi bu sırayı izler.
const TOKEN_SIRASI = [
  'zemin',
  'metin',
  'metin-ikincil',
  'vurgu-dekor',
  'vurgu-metin',
  'vurgu-zemin',
  'vurgu-uzeri',
  'cizgi',
];

class InputError extends Error {}

// --------------------------------------------------------------------------- #
// Hex ve sRGB
// --------------------------------------------------------------------------- #

/**
 * "#rrggbb" ya da "#rgb" (# isteğe bağlı, harf büyüklüğü fark etmez) değerini
 * 0–255 aralığında kanallara ayırır. Geçersiz girdide TypeError fırlatır.
 */
export function parseHex(hex) {
  if (typeof hex !== 'string') {
    throw new TypeError('Geçersiz hex renk: ' + String(hex));
  }
  const m = HEX_RE.exec(hex.trim());
  if (!m) throw new TypeError('Geçersiz hex renk: ' + JSON.stringify(hex));
  let d = m[1];
  if (d.length === 3) d = d[0] + d[0] + d[1] + d[1] + d[2] + d[2];
  return {
    r: parseInt(d.slice(0, 2), 16),
    g: parseInt(d.slice(2, 4), 16),
    b: parseInt(d.slice(4, 6), 16),
  };
}

function kanalHex(v) {
  return v.toString(16).padStart(2, '0');
}

function rgbToHex({ r, g, b }) {
  return '#' + kanalHex(r) + kanalHex(g) + kanalHex(b);
}

// Girdiyi doğrular ve küçük harf #rrggbb biçimine getirir.
function normalHex(hex) {
  return rgbToHex(parseHex(hex));
}

function sinirla(v, alt, ust) {
  return Math.min(ust, Math.max(alt, v));
}

// WCAG 2.x sRGB doğrusallaştırması (0–255 → 0–1 doğrusal).
function dogrusal(kanal8) {
  const c = kanal8 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

// Doğrusal 0–1 → gama kodlu 0–1 (sRGB transfer fonksiyonu).
function gamaKodla(v) {
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

function goreliParlaklik(hex) {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * dogrusal(r) + 0.7152 * dogrusal(g) + 0.0722 * dogrusal(b);
}

/** WCAG 2.x kontrast oranı; yuvarlanmaz, girdi sırası fark etmez. */
export function contrastRatio(a, b) {
  const la = goreliParlaklik(a);
  const lb = goreliParlaklik(b);
  const acik = Math.max(la, lb);
  const koyu = Math.min(la, lb);
  return (acik + 0.05) / (koyu + 0.05);
}

// --------------------------------------------------------------------------- #
// Oklab / OKLCH (Björn Ottosson, 2020)
// --------------------------------------------------------------------------- #

function dogrusalToOklab(r, g, b) {
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
  ];
}

function oklabToDogrusal(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}

function oklchToDogrusal(l, c, h) {
  const rad = (h * Math.PI) / 180;
  return oklabToDogrusal(l, c * Math.cos(rad), c * Math.sin(rad));
}

function gamutIcinde(rgb) {
  return rgb.every((v) => v >= -GAMUT_TOLERANSI && v <= 1 + GAMUT_TOLERANSI);
}

/** Hex → OKLCH: l 0–1, c ≥ 0, h 0–360 derece. */
export function toOklch(hex) {
  const { r, g, b } = parseHex(hex);
  const [L, A, B] = dogrusalToOklab(dogrusal(r), dogrusal(g), dogrusal(b));
  const c = Math.sqrt(A * A + B * B);
  let h = (Math.atan2(B, A) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h };
}

/**
 * OKLCH → küçük harf #rrggbb. Renk sRGB dışındaysa önce L ve h korunarak C
 * düşürülür (ikili arama); C = 0'da da dışarıdaysa (L < 0 ya da L > 1)
 * kanallar 0–1 aralığına sınırlanır.
 */
export function fromOklch(o) {
  if (!o || typeof o !== 'object') {
    throw new TypeError('fromOklch bir { l, c, h } nesnesi bekler.');
  }
  const l = Number(o.l);
  let c = Math.max(0, Number(o.c));
  let h = Number(o.h);
  if (!Number.isFinite(l) || !Number.isFinite(c) || !Number.isFinite(h)) {
    throw new TypeError('Geçersiz OKLCH değeri: ' + JSON.stringify(o));
  }
  h = ((h % 360) + 360) % 360;

  let rgb = oklchToDogrusal(l, c, h);
  if (!gamutIcinde(rgb)) {
    if (gamutIcinde(oklchToDogrusal(l, 0, h))) {
      let alt = 0;
      let ust = c;
      for (let i = 0; i < 50; i++) {
        const orta = (alt + ust) / 2;
        if (gamutIcinde(oklchToDogrusal(l, orta, h))) alt = orta;
        else ust = orta;
      }
      c = alt;
    } else {
      c = 0;
    }
    rgb = oklchToDogrusal(l, c, h);
  }
  const [r, g, b] = rgb.map((v) => Math.round(sinirla(gamaKodla(sinirla(v, 0, 1)), 0, 1) * 255));
  return rgbToHex({ r, g, b });
}

// --------------------------------------------------------------------------- #
// Koyulaştırma ve palet
// --------------------------------------------------------------------------- #

/**
 * `hex` zeminde (`bg`) `target` kontrastı sağlıyorsa aynen (küçük harf) döner.
 * Sağlamıyorsa OKLCH'de C ve h korunur, L 0,005 adımlarla düşürülür; sRGB
 * dışına çıkan adımda yalnız C azaltılır (fromOklch). Hedefi sağlayan ilk
 * değerde durulur. Hedef hiç tutmazsa '#000000' döner.
 */
export function darkenToContrast(hex, bg, target) {
  const kaynak = normalHex(hex);
  const zemin = normalHex(bg);
  if (typeof target !== 'number' || !Number.isFinite(target)) {
    throw new TypeError('Geçersiz hedef kontrast: ' + String(target));
  }
  if (contrastRatio(kaynak, zemin) >= target) return kaynak;
  const o = toOklch(kaynak);
  for (let i = 1; ; i++) {
    const l = o.l - L_ADIMI * i;
    if (l < 0) break;
    const aday = fromOklch({ l, c: o.c, h: o.h });
    if (contrastRatio(aday, zemin) >= target) return aday;
  }
  return SIYAH;
}

/**
 * Marka renginden A.6 token'larını ve kontrast kaydını türetir.
 * Dönüş: { tokens: { zemin, metin, metin-ikincil, vurgu-dekor, vurgu-metin,
 * vurgu-zemin, vurgu-uzeri, cizgi }, contrast: { "<ön>/<arka>": oran } }.
 */
export function derivePalette({ brand, bg = VARSAYILAN_ZEMIN } = {}) {
  const marka = normalHex(brand);
  const zemin = normalHex(bg);

  const metin = darkenToContrast(METIN, zemin, AA);
  const metinIkincil = darkenToContrast(METIN_IKINCIL, zemin, AA);
  const vurguMetin = darkenToContrast(marka, zemin, AA);
  const o = toOklch(marka);
  const vurguZemin = fromOklch({ l: VURGU_ZEMIN_L, c: Math.min(o.c, VURGU_ZEMIN_C_UST), h: o.h });
  const vurguUzeri = contrastRatio(BEYAZ, vurguMetin) >= AA ? BEYAZ : metin;

  const tokens = {
    'zemin': zemin,
    'metin': metin,
    'metin-ikincil': metinIkincil,
    'vurgu-dekor': marka,
    'vurgu-metin': vurguMetin,
    'vurgu-zemin': vurguZemin,
    'vurgu-uzeri': vurguUzeri,
    'cizgi': CIZGI,
  };
  const contrast = {
    'metin/zemin': contrastRatio(metin, zemin),
    'metin-ikincil/zemin': contrastRatio(metinIkincil, zemin),
    'vurgu-dekor/zemin': contrastRatio(marka, zemin),
    'vurgu-metin/zemin': contrastRatio(vurguMetin, zemin),
    'vurgu-uzeri/vurgu-metin': contrastRatio(vurguUzeri, vurguMetin),
  };
  return { tokens, contrast };
}

function cssSatiri(tokens) {
  return ':root{' + TOKEN_SIRASI.map((k) => `--${k}:${tokens[k]}`).join(';') + '}';
}

// --------------------------------------------------------------------------- #
// CLI
// --------------------------------------------------------------------------- #

const KULLANIM =
  'Kullanım: node scripts/palette.mjs --brand <hex> [--bg <hex>] [--css]\n' +
  '\n' +
  '  --brand <hex>  Marka rengi (#rrggbb ya da #rgb; # isteğe bağlı).\n' +
  '                 Kabukta # yorum başlatabilir: --brand "#ff671e".\n' +
  '  --bg <hex>     Zemin (varsayılan #ffffff).\n' +
  '  --css          JSON yerine tek satır :root{…} yazar.\n' +
  '\n' +
  'Çıkış: 0 başarılı, 2 girdi hatası.\n';

function degerAl(argv, i, ad) {
  const v = argv[i + 1];
  if (v === undefined || v.startsWith('--')) {
    throw new InputError(ad + ' bir değer bekler. Kabukta # yorum başlatabilir; değeri tırnakla yaz.');
  }
  return v;
}

function parseArgs(argv) {
  const args = { brand: null, bg: VARSAYILAN_ZEMIN, css: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--brand') {
      args.brand = degerAl(argv, i, '--brand');
      i++;
    } else if (a.startsWith('--brand=')) {
      args.brand = a.slice('--brand='.length);
    } else if (a === '--bg') {
      args.bg = degerAl(argv, i, '--bg');
      i++;
    } else if (a.startsWith('--bg=')) {
      args.bg = a.slice('--bg='.length);
    } else if (a === '--css') {
      args.css = true;
    } else if (a === '--help' || a === '-h') {
      args.help = true;
    } else {
      throw new InputError('Beklenmeyen argüman: ' + a);
    }
  }
  if (!args.help && !args.brand) {
    throw new InputError('--brand gerekli. ' + KULLANIM.split('\n')[0]);
  }
  return args;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    process.stderr.write('Girdi hatası: ' + err.message + '\n');
    process.exitCode = 2;
    return;
  }
  if (args.help) {
    process.stdout.write(KULLANIM);
    return;
  }

  let sonuc;
  try {
    sonuc = derivePalette({ brand: args.brand, bg: args.bg });
  } catch (err) {
    if (err instanceof TypeError) {
      process.stderr.write('Girdi hatası: ' + err.message + '\n');
      process.exitCode = 2;
      return;
    }
    throw err;
  }

  // Koyu zeminde koyulaştırma yetmeyebilir; çıktıyı bozmadan uyar.
  for (const k of ['metin/zemin', 'metin-ikincil/zemin', 'vurgu-metin/zemin', 'vurgu-uzeri/vurgu-metin']) {
    if (sonuc.contrast[k] < AA) {
      process.stderr.write(
        `Uyarı: ${k} kontrastı ${sonuc.contrast[k].toFixed(2)}:1 (< 4,5:1). ` +
        'Palet yalnız koyulaştırır; açık bir zemin seç.\n'
      );
    }
  }

  if (args.css) {
    process.stdout.write(cssSatiri(sonuc.tokens) + '\n');
  } else {
    process.stdout.write(JSON.stringify(sonuc, null, 2) + '\n');
  }
}

// Yalnız doğrudan çalıştırıldığında CLI devreye girer (içe aktarmada değil).
// Boşluk ve Türkçe karakter içeren yollar için iki taraf da gerçek yola çevrilir.
function dogrudanCalistirildi() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (dogrudanCalistirildi()) main();
