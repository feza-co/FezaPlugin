#!/usr/bin/env node
/**
 * profile.mjs — referans sunumdan (PDF ya da HTML) stil profili çıkarır.
 *
 * Kullanım:
 *     node scripts/profile.mjs <ref.pdf|ref.html> --out <dir>
 *
 *   <ref.pdf>     Referans sunumun PDF'i. pdf.js (pdfjs-dist) Chromium içinde çalışır;
 *                 her sayfa 1920 px genişliğe ölçeklenerek <canvas>'a çizilir.
 *   <ref.html>    Referans sunumun HTML'i (.html, .htm). 1920 × 1080 görünümde açılır;
 *                 sayfalar `.slide` öğeleridir, hiç yoksa bütün belge tek sayfa sayılır.
 *                 Gizli (display:none, visibility:hidden, opacity:0) ya da üst üste duran
 *                 `.slide` varsa (ör. yalnız etkin sayfanın göründüğü sunum) sayfalar tek tek
 *                 gösterilerek ölçülür: ölçülen sayfa görünür yapılır, öbürleri gizlenir.
 *                 Yine de gösterilemeyen sayfa stderr uyarısıyla atlanır.
 *   --out DIR     Çıktı dizini (gerekli): DIR/profil.json ve DIR/sayfa-01.png, sayfa-02.png, ...
 *                 Dizin yoksa oluşturulur. Profile ayrılmış bir dizin olmalıdır (ör.
 *                 .feza/deck/<zaman>/profil; render.mjs'in sayfa-NN.png'leriyle aynı dizin
 *                 değil): önceki çalıştırmadan kalan fazla sayfa-NN.png'ler silinir.
 *
 * PPTX, PPT, Keynote ve ODP doğrudan okunmaz; önce PDF olarak dışa aktarılır
 * ("PPTX'i PDF olarak dışa aktarın").
 *
 * stdout'a profil JSON olarak yazılır (profil.json ile aynı):
 *     { "kaynak": "<mutlak yol>", "tur": "pdf"|"html", "sayfa": 2,
 *       "tuval": { "w": 1920, "h": 1080 },
 *       "yazi": [{ "px": 72, "kelime": 7 }, ...],
 *       "kelime_sayfa": [21, 25],
 *       "fontlar": ["SegoeUI-Bold", ...],
 *       "renkler": [{ "hex": "#ffffff", "pay": 0.83 }, ...] }
 *
 *   tuval         HTML: ilk ölçülen `.slide`'ın çizilen CSS px boyutu (transform ve zoom
 *                 dahil; sayfa PNG'siyle aynı); `.slide` yoksa görünüm, 1920 × 1080.
 *                 PDF: { w: 1920, h: round(1920 × sayfaYüksekliğiPt / sayfaGenişliğiPt) },
 *                 ilk sayfadan.
 *   yazi          Yazı boyutu (px, tam sayı) başına kelime sayısı; px azalan sırada.
 *                 HTML: hesaplanan `font-size` × öğenin çizim ölçeği. HTML öğesinde ölçek,
 *                 öğenin ve atalarının transform, `scale` ve zoom matrislerinin çarpımının
 *                 dikey ölçeğidir (kutu boyutundan bağımsız; döndürmede tam). SVG metninde
 *                 getScreenCTM()'in dikey ölçeğidir (viewBox, preserveAspectRatio, <g
 *                 transform> ve HTML atalarının transform / zoom'u dahil); foreignObject
 *                 içindeki HTML bu matristen başlar. Aynı bloktaki, aynı boyut ve fonttaki
 *                 bitişik metin düğümleri (aralarında <br> ya da blok kutu yoksa) birleşir;
 *                 kelimenin ortasında boyut ya da font değişirse kelime iki parçada da sayılır.
 *                 PDF: round(hypot(transform[0], transform[1]) × 1920 / sayfaGenişliğiPt).
 *                 px her iki türde de tuval koordinatındadır.
 *   kelime_sayfa  Sayfa başına kelime: boşluklardan bölünen ve en az bir harf ya da rakam
 *                 içeren parçalar. HTML: sayfanın innerText'i, görünür `aside.notes`
 *                 çıkarılarak (S5 ile aynı ölçüm). PDF: sayfanın metin öğeleri.
 *   fontlar       Kelime ağırlığına göre azalan sırada. HTML: hesaplanan `font-family`
 *                 yığını. PDF: gömülü fontun adı (alt küme öneki "ABCDEF+" atılır); ad
 *                 okunamazsa pdf.js'in `styles[fontName].fontFamily` değeri.
 *   renkler       Sayfa görüntüleri <canvas>'a çizilir; kanallar 16'nın katlarına nicemlenir,
 *                 en sık 8 kova bulunur. hex kovadaki piksellerin ortalamasıdır, pay kovanın
 *                 tüm piksellere oranıdır (0–1, 4 basamak; 0'a yuvarlanan kova yazılmaz).
 *
 * Kütüphane olarak:
 *     import { profileReference } from './profile.mjs';
 *     const p = await profileReference('referans.pdf', { outDir: '.feza/deck/<zaman>/profil' });
 *
 * Çıkış kodları: 0 başarılı | 2 desteklenmeyen uzantı, okunamayan dosya, bozuk ya da
 * şifreli PDF, hiçbir `.slide` gösterilemiyor, argüman hatası ya da araç yok (Chromium,
 * pdf.js).
 * (1 kullanılmaz; bu betik bulgu üretmez.)
 *
 * Bağımlılıklar: playwright, pdfjs-dist (deps.mjs ile feza-sunum önbelleğinden; repoya
 * node_modules girmez). PDF için 127.0.0.1 üzerinde rastgele portta geçici bir statik
 * sunucu açılır: ES modülleri ve pdf.js işçisi file:// üzerinden yüklenmez.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchChromium, loadDeps, ToolMissingError } from './deps.mjs';

// PDF sayfaları bu genişliğe ölçeklenir; HTML görünümü de bu boyuttadır (CSS px).
const TUVAL_GENISLIGI = 1920;
const GORUNUM = Object.freeze({ width: 1920, height: 1080 });
const EN_FAZLA_RENK = 8;
// Nicemleme: kanal >> 4 (16'nın katları) -> 16 × 16 × 16 = 4096 kova.
const KOVA_SAYISI = 4096;
const PAY_BASAMAGI = 4;
const GEZINME_ZAMAN_ASIMI_MS = 60000;
const EKRAN_GORUNTUSU_ZAMAN_ASIMI_MS = 15000;
// pdf.js'in yüklenmesi ve tek bir sayfanın çizimi için üst süre.
const PDFJS_ZAMAN_ASIMI_MS = 120000;
// Uzantı kontrolünden sonra okunan baş bayt sayısı (`%PDF-` imzası bu aralıkta aranır).
const BAS_BAYT = 1024;

const HTML_UZANTILARI = new Set(['.html', '.htm']);
const PDF_UZANTILARI = new Set(['.pdf']);
// Doğrudan okunmayan sunum biçimleri ve kullanıcıya önerilen dışa aktarma.
const DISA_AKTARILACAK = {
  '.pptx': "PPTX'i PDF olarak dışa aktarın",
  '.ppt': "PPTX'i PDF olarak dışa aktarın",
  '.ppsx': "PPTX'i PDF olarak dışa aktarın",
  '.pps': "PPTX'i PDF olarak dışa aktarın",
  '.potx': "PPTX'i PDF olarak dışa aktarın",
  '.key': "Keynote sunumunu PDF olarak dışa aktarın",
  '.odp': "ODP'yi PDF olarak dışa aktarın",
};

// pdf.js dizininde sunulan alt dizinler.
const PDFJS_ALT_DIZINLERI = new Set(['build', 'cmaps', 'standard_fonts', 'wasm', 'iccs']);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.pdf': 'application/pdf',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.pfb': 'application/octet-stream',
  '.bcmap': 'application/octet-stream',
  '.icc': 'application/vnd.iccprofile',
};

const BU_DOSYA = fileURLToPath(import.meta.url);

const KULLANIM = 'Kullanım: node scripts/profile.mjs <ref.pdf|ref.html> --out <dir>';

// --------------------------------------------------------------------------- #
// Hata tipi
// --------------------------------------------------------------------------- #

/**
 * Girdi hatası: desteklenmeyen uzantı, okunamayan dosya, bozuk ya da şifreli PDF,
 * hiçbir `.slide` gösterilemiyor ya da geçersiz seçenek. CLI çıkış 2'ye çevirir.
 */
export class ProfileInputError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'ProfileInputError';
  }
}

// --------------------------------------------------------------------------- #
// Saf yardımcılar (Node tarafı; testlerde doğrudan çağrılır)
// --------------------------------------------------------------------------- #

const HARF_YA_DA_RAKAM = /[\p{L}\p{N}]/u;

/** Boşluklardan bölünen ve en az bir harf ya da rakam içeren parçaların sayısı. */
export function kelimeSay(metin) {
  if (typeof metin !== 'string' || metin === '') return 0;
  let adet = 0;
  for (const parca of metin.split(/\s+/)) {
    if (HARF_YA_DA_RAKAM.test(parca)) adet++;
  }
  return adet;
}

/**
 * Metin parçalarını yazı boyutuna göre toplar.
 *
 * @param {Array<{ px: number, metin: string }>} parcalar
 * @returns {Array<{ px: number, kelime: number }>} px tam sayıya yuvarlanır; kelimesiz
 *   boyutlar düşer; px azalan sırada.
 */
export function yaziOzeti(parcalar) {
  const boyutlar = new Map();
  for (const { px, metin } of parcalar) {
    const kelime = kelimeSay(metin);
    if (!kelime || !Number.isFinite(px)) continue;
    const yuvarlak = Math.round(px);
    boyutlar.set(yuvarlak, (boyutlar.get(yuvarlak) || 0) + kelime);
  }
  return Array.from(boyutlar, ([px, kelime]) => ({ px, kelime })).sort((a, b) => b.px - a.px);
}

/**
 * Ağırlıklı ad listesini sıralar: ağırlık azalan, eşitlikte ad artan.
 * @param {Map<string, number>} agirliklar
 * @returns {string[]}
 */
function agirligaGoreSirala(agirliklar) {
  return Array.from(agirliklar)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([ad]) => ad);
}

function onaltilik(deger) {
  return Math.max(0, Math.min(255, Math.round(deger))).toString(16).padStart(2, '0');
}

/**
 * Sayfa başına renk kovalarını birleştirir; en sık 8 kovanın ortalama rengini ve payını döner.
 *
 * @param {Array<{ toplam: number, kovalar: Array<[number, number, number, number, number]> }>} sayfalar
 *   Kova: [anahtar, adet, toplamR, toplamG, toplamB]; anahtar = (r>>4)<<8 | (g>>4)<<4 | (b>>4).
 * @returns {Array<{ hex: string, pay: number }>} pay azalan sırada; eşitlikte anahtar artan.
 */
export function renkleriTopla(sayfalar) {
  const adet = new Float64Array(KOVA_SAYISI);
  const kirmizi = new Float64Array(KOVA_SAYISI);
  const yesil = new Float64Array(KOVA_SAYISI);
  const mavi = new Float64Array(KOVA_SAYISI);
  let toplam = 0;
  for (const sayfa of sayfalar) {
    toplam += sayfa.toplam;
    for (const [anahtar, n, r, g, b] of sayfa.kovalar) {
      adet[anahtar] += n;
      kirmizi[anahtar] += r;
      yesil[anahtar] += g;
      mavi[anahtar] += b;
    }
  }
  if (!toplam) return [];
  const dolu = [];
  for (let k = 0; k < KOVA_SAYISI; k++) if (adet[k] > 0) dolu.push(k);
  dolu.sort((a, b) => adet[b] - adet[a] || a - b);
  const carpan = 10 ** PAY_BASAMAGI;
  const renkler = [];
  for (const k of dolu.slice(0, EN_FAZLA_RENK)) {
    const pay = Math.round((adet[k] / toplam) * carpan) / carpan;
    if (pay <= 0) continue;
    const hex =
      '#' + onaltilik(kirmizi[k] / adet[k]) + onaltilik(yesil[k] / adet[k]) + onaltilik(mavi[k] / adet[k]);
    renkler.push({ hex, pay });
  }
  return renkler;
}

// PDF metin öğelerini aynı yazı boyutundaki ardışık parçalara böler. Boşluk öğeleri
// parçayı bölmez; satır sonu (hasEOL) satır sonu karakteri olarak eklenir. Böylece
// pdf.js'in bir kelimeyi iki öğeye böldüğü yerde kelime iki kez sayılmaz.
function pdfParcalari(ogeler) {
  const parcalar = [];
  let simdiki = null;
  for (const oge of ogeler) {
    const bosluk = !/\S/.test(oge.str);
    const px = Math.round(oge.px);
    if (!bosluk && (!simdiki || simdiki.px !== px)) {
      simdiki = { px, metin: '' };
      parcalar.push(simdiki);
    }
    if (simdiki) simdiki.metin += oge.str + (oge.eol ? '\n' : '');
  }
  return parcalar;
}

// Gömülü font adındaki alt küme önekini ("ABCDEF+") atar.
function fontAdi(ad) {
  return String(ad).replace(/^[A-Z]{6}\+/, '').trim();
}

// --------------------------------------------------------------------------- #
// Girdi denetimi
// --------------------------------------------------------------------------- #

function girdiTuru(yol) {
  const uzanti = path.extname(yol).toLowerCase();
  if (PDF_UZANTILARI.has(uzanti)) return 'pdf';
  if (HTML_UZANTILARI.has(uzanti)) return 'html';
  if (Object.prototype.hasOwnProperty.call(DISA_AKTARILACAK, uzanti)) {
    throw new ProfileInputError(
      'Bu biçim doğrudan okunmaz: ' + yol + '\n' + DISA_AKTARILACAK[uzanti] +
        ' ve PDF\'i verin (ya da sunumun HTML\'ini).'
    );
  }
  throw new ProfileInputError(
    'Desteklenmeyen uzantı: ' + (uzanti || '(yok)') + ' (' + yol + '). Yalnız .pdf, .html ve .htm okunur.'
  );
}

// Dosyanın baş baytlarını okur; yoksa, dosya değilse ya da okunamazsa ProfileInputError.
function basBaytlari(yol) {
  let bilgi;
  try {
    bilgi = fs.statSync(yol);
  } catch {
    throw new ProfileInputError('Dosya bulunamadı: ' + yol);
  }
  if (!bilgi.isFile()) throw new ProfileInputError('Dosya değil: ' + yol);
  let fd;
  try {
    fd = fs.openSync(yol, 'r');
    const tampon = Buffer.alloc(Math.min(BAS_BAYT, bilgi.size));
    const okunan = fs.readSync(fd, tampon, 0, tampon.length, 0);
    return tampon.subarray(0, okunan);
  } catch (hata) {
    throw new ProfileInputError('Dosya okunamadı: ' + yol + ' (' + (hata && hata.code ? hata.code : hata) + ')', {
      cause: hata,
    });
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function pngAdi(sira) {
  return 'sayfa-' + String(sira).padStart(2, '0') + '.png';
}

function dataUrlBaytlari(dataUrl) {
  const virgul = dataUrl.indexOf(',');
  return Buffer.from(dataUrl.slice(virgul + 1), 'base64');
}

function pngDataUrl(baytlar) {
  return 'data:image/png;base64,' + baytlar.toString('base64');
}

// Söz verilen sürede bitmezse hata fırlatır (tarayıcı finally'de kapanır).
function sureSinirli(soz, ms, mesaj) {
  let zamanlayici;
  const zaman = new Promise((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(new Error(mesaj)), ms);
  });
  return Promise.race([soz, zaman]).finally(() => clearTimeout(zamanlayici));
}

// --------------------------------------------------------------------------- #
// Tarayıcı içi işlevler (page.evaluate ile çalışır; dış kapsama erişmez)
// --------------------------------------------------------------------------- #

// PNG'yi <canvas>'a çizer ve renk kovalarını sayar. Saydam pikseller beyaz zemine karışır.
async function pikselKovalari(dataUrl) {
  const resim = new Image();
  resim.src = dataUrl;
  await resim.decode();
  const w = resim.naturalWidth;
  const h = resim.naturalHeight;
  const tuval = document.createElement('canvas');
  tuval.width = w;
  tuval.height = h;
  const ctx = tuval.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(resim, 0, 0);
  const veri = ctx.getImageData(0, 0, w, h).data;
  const adet = new Uint32Array(4096);
  const r = new Float64Array(4096);
  const g = new Float64Array(4096);
  const b = new Float64Array(4096);
  for (let i = 0; i < veri.length; i += 4) {
    const k = ((veri[i] >> 4) << 8) | ((veri[i + 1] >> 4) << 4) | (veri[i + 2] >> 4);
    adet[k]++;
    r[k] += veri[i];
    g[k] += veri[i + 1];
    b[k] += veri[i + 2];
  }
  const kovalar = [];
  for (let k = 0; k < 4096; k++) if (adet[k]) kovalar.push([k, adet[k], r[k], g[k], b[k]]);
  tuval.width = 0;
  tuval.height = 0;
  return { toplam: w * h, kovalar };
}

// Yalnız `sira`. `.slide`'ı gösterir: o sayfa görünür yapılır (display:none ise görünür bir
// `.slide`'ın display değeri, yoksa block; visibility:visible), öbürleri display:none olur.
// `sira` < 0 ise yalnız özgün `style` öznitelikleri geri yüklenir. Özgün durum ilk çağrıda
// saklanır; her çağrı önce onu geri yükler.
function sayfayiGoster(sira) {
  const sayfalar = Array.from(document.querySelectorAll('.slide'));
  let kayit = window.__fezaProfilKaydi;
  if (!kayit) {
    const gorunur = sayfalar.find((s) => getComputedStyle(s).display !== 'none');
    kayit = {
      stiller: sayfalar.map((s) => s.getAttribute('style')),
      display: gorunur ? getComputedStyle(gorunur).display : 'block',
    };
    window.__fezaProfilKaydi = kayit;
  }
  sayfalar.forEach((s, i) => {
    const stil = kayit.stiller[i];
    if (stil === null || stil === undefined) s.removeAttribute('style');
    else s.setAttribute('style', stil);
  });
  if (sira < 0) return;
  sayfalar.forEach((s, i) => {
    if (i !== sira) {
      s.style.setProperty('display', 'none', 'important');
      return;
    }
    if (getComputedStyle(s).display === 'none') s.style.setProperty('display', kayit.display, 'important');
    s.style.setProperty('visibility', 'visible', 'important');
    if (Number(getComputedStyle(s).opacity) === 0) s.style.setProperty('opacity', '1', 'important');
  });
}

// Sayfalar tek tek gösterilmeli mi: gizli (display:none ya da boyutsuz, visibility,
// opacity:0) bir `.slide` varsa ya da iki sayfa üst üste duruyorsa (iç içe olanlar hariç).
// Üst üste duran sayfaların ekran görüntüsünde üstteki sayfa görünür.
function tekTekGosterilmeli() {
  const sayfalar = Array.from(document.querySelectorAll('.slide'));
  const kutular = [];
  for (const s of sayfalar) {
    const cs = getComputedStyle(s);
    const r = s.getBoundingClientRect();
    if (cs.visibility !== 'visible' || Number(cs.opacity) === 0 || r.width <= 0 || r.height <= 0) return true;
    kutular.push(r);
  }
  for (let i = 0; i < kutular.length; i++) {
    for (let j = i + 1; j < kutular.length; j++) {
      if (sayfalar[i].contains(sayfalar[j]) || sayfalar[j].contains(sayfalar[i])) continue;
      const a = kutular[i];
      const b = kutular[j];
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 1 && h > 1) return true;
    }
  }
  return false;
}

// Bir HTML sayfasını (`sira`. `.slide`; `sira` < 0 ise bütün belge) ölçer: tuval, görünür
// metin parçaları (yazı boyutu tuval koordinatında, font) ve S5 tanımıyla kelime sayısı.
function htmlSayfasiniOlc(sira) {
  const kok = sira >= 0 ? document.querySelectorAll('.slide')[sira] : document.body;
  if (!kok) return { tuval: { w: window.innerWidth, h: window.innerHeight }, parcalar: [], kelime: 0 };
  let tuval;
  if (sira >= 0) {
    const r = kok.getBoundingClientRect();
    tuval = { w: Math.round(r.width), h: Math.round(r.height) };
  } else {
    tuval = { w: window.innerWidth, h: window.innerHeight };
  }

  const kelimeSay = (metin) =>
    String(metin || '').split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
  // S5 ile aynı: sayfanın innerText'i; görünür (render edilen) `aside.notes` çıkarılır.
  let kelime = kelimeSay(kok.innerText);
  for (const not of kok.querySelectorAll('aside.notes')) {
    if (not.parentElement && not.parentElement.closest('aside.notes')) continue;
    if (not.getClientRects().length > 0) kelime -= kelimeSay(not.innerText);
  }

  const ATLA = 'aside.notes, script, style, noscript, template, svg title, svg desc';
  // Satır içi düzey (inline, inline-block, ...) ve kutusuz (contents) öğeler akışı bölmez.
  const SATIR_ICI = /^(inline|ruby|contents)/;
  const blokOnbellegi = new Map();
  const blokMu = (oge) => {
    if (!blokOnbellegi.has(oge)) {
      const d = getComputedStyle(oge).display;
      blokOnbellegi.set(oge, d !== 'none' && !SATIR_ICI.test(d));
    }
    return blokOnbellegi.get(oge);
  };
  const blokAtasi = (oge) => {
    for (let e = oge; e && e !== kok; e = e.parentElement) if (blokMu(e)) return e;
    return kok;
  };
  const zoomu = (e) => (e && typeof e.currentCSSZoom === 'number' && e.currentCSSZoom > 0 ? e.currentCSSZoom : 1);
  // Dönüşüm uygulanmayan kutular: atomik olmayan satır içi, kutusuz ve tablo sütunu.
  const DONUSUMSUZ = /^(inline|ruby|ruby-text|contents|table-column|table-column-group|none)$/;
  // Öğenin kendi matrisi: kendi zoom'u, `scale` özelliği ve `transform` (spesifikasyondaki
  // sırayla: scale × transform). Öteleme ve `rotate` uzunluğu değiştirmediği için alınmaz.
  const kendiMatrisi = (e) => {
    let m = new DOMMatrix();
    const s = getComputedStyle(e);
    if (!DONUSUMSUZ.test(s.display)) {
      if (s.transform && s.transform !== 'none') {
        try {
          m = new DOMMatrix(s.transform);
        } catch {
          m = new DOMMatrix();
        }
      }
      if (s.scale && s.scale !== 'none') {
        const [sx, sy] = s.scale.split(/\s+/).map(Number);
        if (Number.isFinite(sx)) m = new DOMMatrix().scale(sx, Number.isFinite(sy) ? sy : sx).multiply(m);
      }
    }
    const z = zoomu(e) / zoomu(e.parentElement);
    return z === 1 ? m : new DOMMatrix().scale(z, z).multiply(m);
  };
  // Öğeden görünüme birikmiş matris: atalarının ve kendisinin matrisleri dıştan içe çarpılır.
  // foreignObject içindeki HTML, SVG'nin ekran matrisinden (getScreenCTM) başlar.
  const matrisOnbellegi = new Map();
  const birikmisMatris = (e) => {
    if (!e) return new DOMMatrix();
    if (matrisOnbellegi.has(e)) return matrisOnbellegi.get(e);
    const ust = e.parentElement;
    let taban;
    if (ust instanceof SVGElement) {
      const ctm = typeof ust.getScreenCTM === 'function' ? ust.getScreenCTM() : null;
      taban = ctm ? new DOMMatrix([ctm.a, ctm.b, ctm.c, ctm.d, ctm.e, ctm.f]) : new DOMMatrix();
    } else {
      taban = birikmisMatris(ust);
    }
    const m = taban.multiply(kendiMatrisi(e));
    matrisOnbellegi.set(e, m);
    return m;
  };
  // HTML öğesinin çizim ölçeği: birikmiş matrisin dikey ölçeği (atalardaki transform, scale
  // ve zoom dahil; kutu boyutundan bağımsız, döndürülmüş kutuda da tam).
  const htmlOlcegi = (oge) => {
    const m = birikmisMatris(oge);
    const olcek = Math.hypot(m.c, m.d);
    return olcek > 0 && Number.isFinite(olcek) ? olcek : 1;
  };
  // SVG metninin ölçeği ekran dönüşümünden: viewBox, preserveAspectRatio, iç içe <svg>,
  // <g transform> ve HTML atalarının transform / zoom'u dahil; dikey eksen alınır.
  const svgOlcegi = (oge) => {
    const m = typeof oge.getScreenCTM === 'function' ? oge.getScreenCTM() : null;
    const olcek = m ? Math.hypot(m.c, m.d) : 0;
    return olcek > 0 ? olcek : 1;
  };

  // Metin düğümleri belge sırasıyla gezilir. Aynı bloktaki, aynı yazı boyutu ve fonttaki
  // bitişik düğümler (aralarında <br> ya da blok kutu yoksa) tek parçada birleşir; böylece
  // satır içi işaretlemeyle bölünen kelime ("<b>%44</b>'lük") bir kez sayılır.
  const aralik = document.createRange();
  const parcalar = [];
  let simdiki = null;
  let kirildi = true;
  const gezgin = document.createTreeWalker(kok, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (d) =>
      d.nodeType === Node.ELEMENT_NODE && d.matches(ATLA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  for (let dugum = gezgin.nextNode(); dugum; dugum = gezgin.nextNode()) {
    if (dugum.nodeType === Node.ELEMENT_NODE) {
      if (dugum.localName === 'br' || blokMu(dugum)) kirildi = true;
      continue;
    }
    const metin = dugum.data;
    // Yalnız boşluk: kelimeleri ayırır, yeni parça başlatmaz.
    if (!/\S/.test(metin)) {
      if (simdiki && !kirildi) simdiki.metin += metin;
      continue;
    }
    const oge = dugum.parentElement;
    if (!oge) continue;
    const stil = getComputedStyle(oge);
    if (stil.visibility !== 'visible') continue;
    // Kutusu olmayan metin (display:none atası ya da boyutsuz) çizilmez.
    aralik.selectNodeContents(dugum);
    const kutular = Array.from(aralik.getClientRects()).filter((k) => k.width > 0 && k.height > 0);
    if (!kutular.length) continue;
    const blok = blokAtasi(oge);
    const ayni = simdiki && !kirildi && simdiki.blok === blok;
    // Harf ya da rakam içermeyen düğüm (noktalama) kelime eklemez; yalnız aynı akıştaki
    // parçaya eklenir ki kelimeyi bölmesin.
    if (!/[\p{L}\p{N}]/u.test(metin)) {
      if (ayni) simdiki.metin += metin;
      continue;
    }
    const px = parseFloat(stil.fontSize) * (oge instanceof SVGElement ? svgOlcegi(oge) : htmlOlcegi(oge));
    if (ayni && Math.round(simdiki.px) === Math.round(px) && simdiki.font === stil.fontFamily) {
      simdiki.metin += metin;
    } else {
      simdiki = { px, font: stil.fontFamily, blok, metin };
      parcalar.push(simdiki);
    }
    kirildi = false;
  }
  return {
    tuval,
    parcalar: parcalar.map(({ px, font, metin }) => ({ px, font, metin })),
    kelime: Math.max(0, kelime),
  };
}

// pdf.js'i yükleyen sayfa. Modül dinamik içe aktarılır; hata window.pdfjsDurum'a yazılır.
const PDF_SAYFASI = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Referans profili</title>
</head>
<body>
<script type="module">
import('/pdfjs/build/pdf.mjs').then(
  (pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('/pdfjs/build/pdf.worker.mjs', location.href).href;
    window.pdfjsLib = pdfjs;
    window.pdfjsDurum = 'hazir';
  },
  (hata) => {
    window.pdfjsDurum = 'hata: ' + (hata && hata.message ? hata.message : String(hata));
  }
);
</script>
</body>
</html>
`;

async function pdfBelgesiniAc({ url, kok }) {
  try {
    const belge = await window.pdfjsLib.getDocument({
      url,
      cMapUrl: kok + 'cmaps/',
      cMapPacked: true,
      standardFontDataUrl: kok + 'standard_fonts/',
      wasmUrl: kok + 'wasm/',
      iccUrl: kok + 'iccs/',
      // Gömülü fontun adını (FontFaceObject.name) taşır.
      fontExtraProperties: true,
      isEvalSupported: false,
      enableXfa: false,
    }).promise;
    window.pdfBelgesi = belge;
    return { sayfa: belge.numPages };
  } catch (hata) {
    return { hata: { ad: hata && hata.name ? hata.name : 'Error', mesaj: hata && hata.message ? hata.message : String(hata) } };
  }
}

async function pdfSayfasiniCiz({ no, genislik }) {
  try {
    const sayfa = await window.pdfBelgesi.getPage(no);
    const taban = sayfa.getViewport({ scale: 1 });
    const olcek = genislik / taban.width;
    const gorunum = sayfa.getViewport({ scale: olcek });
    const tuval = document.createElement('canvas');
    tuval.width = Math.round(gorunum.width);
    tuval.height = Math.round(gorunum.height);
    await sayfa.render({ canvas: tuval, viewport: gorunum }).promise;
    const icerik = await sayfa.getTextContent();
    const ogeler = [];
    for (const oge of icerik.items) {
      if (typeof oge.str !== 'string') continue;
      let font = '';
      if (/\S/.test(oge.str)) {
        try {
          if (sayfa.commonObjs.has(oge.fontName)) {
            const yuklu = sayfa.commonObjs.get(oge.fontName);
            if (yuklu && typeof yuklu.name === 'string') font = yuklu.name;
          }
        } catch {
          font = '';
        }
        if (!font) {
          const stil = icerik.styles[oge.fontName];
          font = stil && stil.fontFamily ? stil.fontFamily : '';
        }
      }
      ogeler.push({
        str: oge.str,
        eol: Boolean(oge.hasEOL),
        px: Math.hypot(oge.transform[0], oge.transform[1]) * olcek,
        font,
      });
    }
    const png = tuval.toDataURL('image/png');
    tuval.width = 0;
    tuval.height = 0;
    sayfa.cleanup();
    return { genislikPt: taban.width, yukseklikPt: taban.height, png, ogeler };
  } catch (hata) {
    return { hata: { ad: hata && hata.name ? hata.name : 'Error', mesaj: hata && hata.message ? hata.message : String(hata) } };
  }
}

// --------------------------------------------------------------------------- #
// HTML
// --------------------------------------------------------------------------- #

async function htmlProfili(tarayici, kaynak) {
  const baglam = await tarayici.newContext({ viewport: { ...GORUNUM }, deviceScaleFactor: 1 });
  const sekme = await baglam.newPage();
  await sekme.goto(pathToFileURL(kaynak).href, { waitUntil: 'load', timeout: GEZINME_ZAMAN_ASIMI_MS });
  await sekme.evaluate(() => document.fonts.ready.then(() => undefined));

  // Her sayfanın önce ekran görüntüsü alınır, sonra ölçülür: `animations: 'disabled'`
  // sonlu animasyonları bitirir, ölçüm giriş animasyonunun ara ölçeğine denk gelmez.
  const sayfaOgeleri = sekme.locator('.slide');
  const adet = await sayfaOgeleri.count();
  const pngler = [];
  const olcumler = [];
  if (adet === 0) {
    pngler.push(await sekme.screenshot({ type: 'png', fullPage: true, animations: 'disabled' }));
    olcumler.push(await sekme.evaluate(htmlSayfasiniOlc, -1));
  } else {
    // Gizli ya da üst üste duran `.slide` varsa (ör. yalnız etkin sayfanın göründüğü sunum)
    // sayfalar tek tek gösterilir: ölçülen sayfa görünür yapılır, öbürleri gizlenir; sonunda
    // özgün stil döner.
    const tekTek = await sekme.evaluate(tekTekGosterilmeli);
    const atlanan = [];
    for (let i = 0; i < adet; i++) {
      const oge = sayfaOgeleri.nth(i);
      if (tekTek) {
        await sekme.evaluate(sayfayiGoster, i);
        if (!(await oge.isVisible())) {
          atlanan.push(i + 1 + '. sayfa');
          continue;
        }
      }
      pngler.push(await oge.screenshot({ type: 'png', animations: 'disabled', timeout: EKRAN_GORUNTUSU_ZAMAN_ASIMI_MS }));
      olcumler.push(await sekme.evaluate(htmlSayfasiniOlc, i));
    }
    if (tekTek) await sekme.evaluate(sayfayiGoster, -1);
    if (!olcumler.length) {
      throw new ProfileInputError(
        'Hiçbir .slide gösterilemedi (' + adet + ' sayfa; display:none bir ata ya da boyutsuz). ' +
          'Sayfaları görünür yapın ya da sunumu PDF olarak verin: ' + kaynak
      );
    }
    if (atlanan.length) {
      process.stderr.write('Uyarı: gösterilemeyen .slide atlandı: ' + atlanan.join(', ') + ' (' + kaynak + ')\n');
    }
  }

  // Renkler boş bir sekmede, sayfa görüntülerinden sayılır.
  const bos = await baglam.newPage();
  const kovalar = [];
  for (const png of pngler) kovalar.push(await bos.evaluate(pikselKovalari, pngDataUrl(png)));
  await baglam.close();

  const parcalar = [];
  const fontAgirligi = new Map();
  const kelimeSayfa = [];
  for (const olcum of olcumler) {
    for (const m of olcum.parcalar) {
      parcalar.push({ px: m.px, metin: m.metin });
      const n = kelimeSay(m.metin);
      if (m.font && n) fontAgirligi.set(m.font, (fontAgirligi.get(m.font) || 0) + n);
    }
    kelimeSayfa.push(olcum.kelime);
  }

  return {
    profil: {
      kaynak,
      tur: 'html',
      sayfa: olcumler.length,
      tuval: olcumler[0].tuval,
      yazi: yaziOzeti(parcalar),
      kelime_sayfa: kelimeSayfa,
      fontlar: agirligaGoreSirala(fontAgirligi),
      renkler: renkleriTopla(kovalar),
    },
    pngler,
  };
}

// --------------------------------------------------------------------------- #
// PDF
// --------------------------------------------------------------------------- #

// PDF'i ve pdf.js dosyalarını 127.0.0.1'de rastgele portta sunar.
function pdfSunucusuAc(pdfBaytlari, pdfjsDizini) {
  const kok = path.resolve(pdfjsDizini);
  const sunucu = http.createServer((istek, yanit) => {
    const gonder = (kod, tur, govde) => {
      yanit.writeHead(kod, { 'Content-Type': tur, 'Cache-Control': 'no-store' });
      yanit.end(istek.method === 'HEAD' ? undefined : govde);
    };
    try {
      if (istek.method !== 'GET' && istek.method !== 'HEAD') {
        gonder(405, 'text/plain; charset=utf-8', 'İzin verilmeyen yöntem');
        return;
      }
      const yol = decodeURIComponent(new URL(istek.url, 'http://127.0.0.1').pathname);
      if (yol === '/' || yol === '/index.html') {
        gonder(200, MIME['.html'], PDF_SAYFASI);
        return;
      }
      if (yol === '/belge.pdf') {
        gonder(200, MIME['.pdf'], pdfBaytlari);
        return;
      }
      if (yol.startsWith('/pdfjs/')) {
        const goreli = yol.slice('/pdfjs/'.length);
        const dosya = path.resolve(kok, goreli);
        const icinde = path.relative(kok, dosya);
        const ilkDizin = icinde.split(/[\\/]/)[0];
        if (icinde && !icinde.startsWith('..') && !path.isAbsolute(icinde) && PDFJS_ALT_DIZINLERI.has(ilkDizin)) {
          let bilgi = null;
          try {
            bilgi = fs.statSync(dosya);
          } catch {
            bilgi = null;
          }
          if (bilgi && bilgi.isFile()) {
            gonder(200, MIME[path.extname(dosya).toLowerCase()] || 'application/octet-stream', fs.readFileSync(dosya));
            return;
          }
        }
      }
      gonder(404, 'text/plain; charset=utf-8', 'Bulunamadı');
    } catch {
      gonder(500, 'text/plain; charset=utf-8', 'Sunucu hatası');
    }
  });
  return new Promise((coz, reddet) => {
    sunucu.on('error', reddet);
    sunucu.listen(0, '127.0.0.1', () => {
      const { port } = sunucu.address();
      coz({
        origin: 'http://127.0.0.1:' + port,
        kapat: () =>
          new Promise((bitti) => {
            if (typeof sunucu.closeAllConnections === 'function') sunucu.closeAllConnections();
            sunucu.close(() => bitti());
          }),
      });
    });
  });
}

// pdf.js'in tarayıcıda bildirdiği hatayı uygun tipe çevirir.
function pdfHatasi(hata, kaynak) {
  const girdiHatalari = ['InvalidPDFException', 'PasswordException', 'MissingPDFException', 'FormatError'];
  if (girdiHatalari.includes(hata.ad)) {
    const neden = hata.ad === 'PasswordException' ? 'PDF şifreli' : 'PDF bozuk ya da okunamıyor';
    return new ProfileInputError(neden + ' (' + hata.ad + ': ' + hata.mesaj + '): ' + kaynak);
  }
  return new Error('pdf.js hatası (' + hata.ad + '): ' + hata.mesaj);
}

async function pdfProfili(tarayici, kaynak, pdfjsDizini) {
  let pdfBaytlari;
  try {
    pdfBaytlari = fs.readFileSync(kaynak);
  } catch (hata) {
    throw new ProfileInputError('Dosya okunamadı: ' + kaynak, { cause: hata });
  }
  const sunucu = await pdfSunucusuAc(pdfBaytlari, pdfjsDizini);
  try {
    const baglam = await tarayici.newContext({ viewport: { ...GORUNUM }, deviceScaleFactor: 1 });
    const sekme = await baglam.newPage();
    await sekme.goto(sunucu.origin + '/', { waitUntil: 'load', timeout: GEZINME_ZAMAN_ASIMI_MS });
    await sekme.waitForFunction(() => Boolean(window.pdfjsDurum), null, { timeout: PDFJS_ZAMAN_ASIMI_MS });
    const durum = await sekme.evaluate(() => window.pdfjsDurum);
    if (durum !== 'hazir') {
      throw new ToolMissingError(
        'pdf.js tarayıcıda yüklenemedi / pdf.js could not load in the browser: ' + durum +
          '\nÖnbellek / cache: ' + pdfjsDizini
      );
    }

    const acilis = await sureSinirli(
      sekme.evaluate(pdfBelgesiniAc, { url: sunucu.origin + '/belge.pdf', kok: sunucu.origin + '/pdfjs/' }),
      PDFJS_ZAMAN_ASIMI_MS,
      'PDF açılamadı: zaman aşımı (' + kaynak + ')'
    );
    if (acilis.hata) throw pdfHatasi(acilis.hata, kaynak);
    if (!acilis.sayfa) throw new ProfileInputError('PDF\'te sayfa yok: ' + kaynak);

    const pngler = [];
    const kovalar = [];
    const parcalar = [];
    const kelimeSayfa = [];
    const fontAgirligi = new Map();
    let tuval = null;
    for (let no = 1; no <= acilis.sayfa; no++) {
      const s = await sureSinirli(
        sekme.evaluate(pdfSayfasiniCiz, { no, genislik: TUVAL_GENISLIGI }),
        PDFJS_ZAMAN_ASIMI_MS,
        no + '. sayfa çizilemedi: zaman aşımı (' + kaynak + ')'
      );
      if (s.hata) throw pdfHatasi(s.hata, kaynak);
      if (!tuval) {
        tuval = { w: TUVAL_GENISLIGI, h: Math.round((TUVAL_GENISLIGI * s.yukseklikPt) / s.genislikPt) };
      }
      pngler.push(dataUrlBaytlari(s.png));
      kovalar.push(await sekme.evaluate(pikselKovalari, s.png));
      const sayfaParcalari = pdfParcalari(s.ogeler);
      let kelime = 0;
      for (const p of sayfaParcalari) {
        kelime += kelimeSay(p.metin);
        parcalar.push(p);
      }
      kelimeSayfa.push(kelime);
      for (const oge of s.ogeler) {
        if (!oge.font) continue;
        const ad = fontAdi(oge.font);
        if (ad) fontAgirligi.set(ad, (fontAgirligi.get(ad) || 0) + kelimeSay(oge.str));
      }
    }
    await sekme.evaluate(() => (window.pdfBelgesi ? window.pdfBelgesi.destroy() : undefined)).catch(() => {});
    await baglam.close();

    return {
      profil: {
        kaynak,
        tur: 'pdf',
        sayfa: acilis.sayfa,
        tuval,
        yazi: yaziOzeti(parcalar),
        kelime_sayfa: kelimeSayfa,
        fontlar: agirligaGoreSirala(fontAgirligi),
        renkler: renkleriTopla(kovalar),
      },
      pngler,
    };
  } finally {
    await sunucu.kapat();
  }
}

// --------------------------------------------------------------------------- #
// Dışa açık API
// --------------------------------------------------------------------------- #

function dosyalariYaz(outDir, profil, pngler) {
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch (hata) {
    throw new ProfileInputError('Çıktı dizini oluşturulamadı: ' + outDir + ' (' + (hata && hata.code ? hata.code : hata) + ')', {
      cause: hata,
    });
  }
  pngler.forEach((png, i) => fs.writeFileSync(path.join(outDir, pngAdi(i + 1)), png));
  // Aynı dizinde önceki bir çalıştırmadan kalan fazla sayfa görüntüleri silinir; yoksa
  // eski referansın sayfaları yenileriyle karışır.
  for (const ad of fs.readdirSync(outDir)) {
    const eslesme = /^sayfa-(\d+)\.png$/.exec(ad);
    if (!eslesme || Number(eslesme[1]) <= pngler.length) continue;
    try {
      fs.unlinkSync(path.join(outDir, ad));
    } catch {
      // Dizinse ya da silinemiyorsa olduğu gibi bırakılır.
    }
  }
  fs.writeFileSync(path.join(outDir, 'profil.json'), JSON.stringify(profil, null, 2) + '\n');
}

/**
 * Referans sunumdan stil profili çıkarır; <outDir>/profil.json ve <outDir>/sayfa-NN.png yazar.
 *
 * @param {string} input Referans sunum: .pdf, .html ya da .htm.
 * @param {{ outDir: string }} options
 * @returns {Promise<{ kaynak: string, tur: 'pdf'|'html', sayfa: number, tuval: { w: number, h: number },
 *   yazi: Array<{ px: number, kelime: number }>, kelime_sayfa: number[], fontlar: string[],
 *   renkler: Array<{ hex: string, pay: number }> }>}
 * @throws {ProfileInputError} Desteklenmeyen uzantı (PPTX için "PPTX'i PDF olarak dışa aktarın"),
 *   okunamayan dosya, bozuk ya da şifreli PDF, hiçbir `.slide` gösterilemiyor ya da outDir eksik.
 * @throws {ToolMissingError} Playwright, Chromium ya da pdf.js yok.
 */
export async function profileReference(input, { outDir } = {}) {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new ProfileInputError('Referans sunum dosyasının yolu gerekli.');
  }
  if (typeof outDir !== 'string' || outDir.trim() === '') {
    throw new ProfileInputError('Çıktı dizini (outDir) gerekli.');
  }
  const kaynak = path.resolve(input);
  const cikti = path.resolve(outDir);
  const tur = girdiTuru(kaynak);
  const bas = basBaytlari(kaynak);
  if (tur === 'pdf' && !bas.toString('latin1').includes('%PDF-')) {
    throw new ProfileInputError('PDF değil (%PDF- imzası yok): ' + kaynak);
  }

  const pdfjsDizini = tur === 'pdf' ? (await loadDeps(['pdfjs-dist']))['pdfjs-dist'] : null;
  const tarayici = await launchChromium();
  let sonuc;
  try {
    sonuc = tur === 'pdf' ? await pdfProfili(tarayici, kaynak, pdfjsDizini) : await htmlProfili(tarayici, kaynak);
  } finally {
    await tarayici.close().catch(() => {});
  }
  dosyalariYaz(cikti, sonuc.profil, sonuc.pngler);
  return sonuc.profil;
}

// --------------------------------------------------------------------------- #
// CLI
// --------------------------------------------------------------------------- #

function argumanlariAyristir(argv) {
  const secenek = { girdi: null, out: null, yardim: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      secenek.yardim = true;
      continue;
    }
    if (arg === '--out') {
      const deger = argv[i + 1];
      if (deger === undefined || deger.startsWith('--') || deger.trim() === '') {
        throw new ProfileInputError('--out bir dizin bekler.');
      }
      if (secenek.out !== null) throw new ProfileInputError('--out birden çok kez verildi.');
      secenek.out = deger;
      i++;
      continue;
    }
    if (arg.startsWith('-')) throw new ProfileInputError('Bilinmeyen seçenek: ' + arg);
    if (secenek.girdi !== null) throw new ProfileInputError('Fazla argüman: ' + arg);
    secenek.girdi = arg;
  }
  if (secenek.yardim) return secenek;
  if (secenek.girdi === null) throw new ProfileInputError('Referans sunum dosyası gerekli (.pdf ya da .html).');
  if (secenek.out === null) throw new ProfileInputError('--out <dir> gerekli.');
  return secenek;
}

// Beklenmeyen hatanın kısa metni: Playwright'ın "<api>: " öneki, ANSI renk kodları ve
// "Call log:" sonrası çağrı günlüğü atılır; ilk 3 anlamlı satır tutulur.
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
  try {
    const profil = await profileReference(secenek.girdi, { outDir: secenek.out });
    process.stdout.write(JSON.stringify(profil, null, 2) + '\n');
    return 0;
  } catch (hata) {
    if (hata instanceof ProfileInputError || hata instanceof ToolMissingError) {
      process.stderr.write(hata.message + '\n');
    } else {
      process.stderr.write('Profil çıkarılamadı / profiling failed: ' + hataOzeti(hata) + '\n');
    }
    return 2;
  }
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
