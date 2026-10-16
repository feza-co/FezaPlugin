#!/usr/bin/env node
/**
 * verify-deck.mjs — sunum HTML'ini S1–S16 eşikleriyle doğrular: okunabilirlik, yerleşim,
 * kontrast, kanıt bağı, dış kaynak, yer tutucu metin ve axe-core erişilebilirlik taraması.
 *
 * Kullanım:
 *     node scripts/verify-deck.mjs <deck.html> [--kanit <md>] [--out <dir>] [--json]
 *
 *   <deck.html>   Tek dosya sunum. Her sayfa bir `.slide` öğesidir (1920 × 1080 CSS px).
 *   --kanit MD    SUNUM_KANIT_<proje>.md. `## Kanıt Defteri` bölümündeki json blok S13 için
 *                 okunur. Verilmezse ve sunumda data-kanit kimliği varsa S13 `ok: null` olur.
 *   --out DIR     report.json'un yazılacağı klasör. Varsayılan:
 *                 <cwd>/.feza/deck/<YYYYMMDD-HHMMSS>/ (yerel saat).
 *   --json        stdout'a yalnız report.json içeriği yazılır (varsayılan: kısa tablo).
 *
 * Kontroller (eşikler THRESHOLDS bloğunda; ölçümler Chromium'da, 1920 × 1080 görünümde):
 *   S1  .h1 başlık (ve içindeki metin) yazı boyutu ≥ 72 px
 *   S2  .h1 satır sayısı ≤ 2: round(içerik yüksekliği / satır yüksekliği);
 *       line-height: normal ise 1,2 × font-size
 *   S3  rolsüz gövde metni ≥ 48 px (.h1 ve SVG dışı; data-rol etiket/dipnot/altbilgi
 *       dışındaki değerler de gövde sayılır)
 *   S4  data-rol = etiket | dipnot | altbilgi metni ve SVG <text> ≥ 36 px. SVG'de ekranda
 *       çizilen boyut ölçülür: font-size × hypot(m.c, m.d), m = öğenin getScreenCTM()
 *       matrisi (viewBox, preserveAspectRatio, iç içe <svg>, <g transform> ve HTML
 *       atalarının transform'u dahil). Matris alınamazsa (null) font-size × (svg
 *       genişliği / viewBox genişliği); viewBox yoksa çarpan 1
 *   S5  sayfa başına kelime ≤ 60 (`aside.notes` hariç; harf ya da rakam içeren parçalar)
 *   S6  tuvalden (sayfanın sol üst köşesinden başlayan 1920 × 1080 dikdörtgen) 1 px'ten
 *       fazla taşan öğe yok; boyutu tuvalden 1 px'ten fazla farklı sayfa da raporlanır.
 *       Sayfa içindeki overflow ≠ visible ataların kırptığı kısım sayılmaz; yalnız öğenin
 *       kapsayan blok zincirindeki atalar kırpar (mutlak/sabit konumlu öğeyi, kapsayan
 *       bloğunun altındaki ata kırpmaz)
 *   S7  satır içi olmayan öğede scrollWidth > clientWidth + 2 ya da
 *       (overflow ≠ visible ve scrollHeight > clientHeight + 2) yok
 *   S8  aynı sayfadaki metin kutuları (metnin blok kutusu; SVG'de <text>) iki eksende
 *       > 2 px kesişmez; biri diğerini DOM'da içeren çift atlanır
 *   S9  metin kontrastı, ata zeminlerine karşı (yarı saydam katmanlar bindirilir, zemin
 *       yoksa #ffffff). Öğenin ve atalarının CSS opacity değeri grubu (zemini dahil)
 *       soldurur; metin ve zemin pikseli buna göre hesaplanır. ≥ 4,5:1; büyük metin
 *       (≥ 24 px ya da ≥ 18,66 px ve ağırlık ≥ 700; SVG'de S4'teki çizilen boyut)
 *       ≥ 3:1. Kontrast yuvarlanmadan karşılaştırılır.
 *   S10 aynı ölçüm, AAA eşikleri (7:1, büyük 4,5:1). Yalnız bilgi: eşik altında öğe
 *       varsa `ok: null` ve `value` = öğe sayısı; hiçbir zaman FAIL değildir.
 *   S11 text-transform: uppercase | lowercase olan metin öğesi yok
 *   S12 doğrudan metninde rakam (\p{Nd}) olan öğenin atasında (kendisi dahil)
 *       data-rakam-muaf ya da en az bir boş olmayan kimlik taşıyan data-kanit var
 *       (data-kanit="" ya da değersiz data-kanit kanıt sayılmaz)
 *   S13 her data-kanit kimliği (virgülle ayrılmış) defterde var. Defter yoksa ve kimlik
 *       varsa `ok: null`; hiç kimlik yoksa `ok: true`
 *   S14 src/data/poster/srcset (img, source, video, audio, iframe, object, embed, script,
 *       track, input[type=image]), link href, SVG image/use/feImage/script href, satır içi
 *       stil, <style> ve SVG sunum niteliklerindeki url(...) ile @import değeri
 *       `data:` ya da `#` ile başlar (<a href> hariç)
 *   S15 görünür metinde yer tutucu yok: TBD, lorem, ipsum, XXX, ???, {{
 *   S16 axe-core (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa; color-contrast hariç,
 *       S9 kapsar) serious + critical ihlal sayısı (kural) = 0
 *
 *   Metin öğesi: boş olmayan doğrudan metin düğümü olan, `aside.notes` içinde olmayan ve
 *   görünür olan öğe (SVG <text>/<tspan> dahil). Rol, öğenin kendisindeki ya da en yakın
 *   atasındaki data-rol değeridir. Sayfa numarası belge sırasıyla 1'den başlar; sayfa
 *   dışındaki öğeler (ör. <head> içindeki <link>) sayfa 0 olarak raporlanır.
 *   Doğrulama sırasında dış ağ istekleri engellenir; yalnız file: ve data: yüklenir.
 *
 * Rapor (report.json; stdout'a --json ile):
 *   { ok, dosya, tarih,
 *     results: { S1…S16: { ok: true|false|null, value, threshold, method, detay: [{ sayfa, oge, deger }] } },
 *     axe: { ihlal, belirsiz } }
 *   `ok`, `ok === false` olan sonuç yoksa true olur (null başarısız sayılmaz). `detay`
 *   eşiği aşan öğeleri listeler. `axe.ihlal` serious + critical ihlal (kural) sayısı,
 *   `axe.belirsiz` axe'ın karar veremediği (incomplete) düğüm sayısıdır.
 *
 * Kütüphane olarak:
 *     import { verifyDeck, THRESHOLDS } from './verify-deck.mjs';
 *     const rapor = await verifyDeck('SUNUM_x.html', { kanit: 'SUNUM_KANIT_x.md', outDir: null });
 *   `kanit` dosya yolu ya da ayrıştırılmış defter dizisidir. `outDir` verilirse
 *   report.json oraya yazılır.
 *
 * Çıkış kodları: 0 tümü geçti | 1 en az bir FAIL | 2 araç yok (Playwright, axe-core ya da
 * Chromium), dosya yok, hiç `.slide` yok, kanıt dosyası okunamadı ya da defter
 * ayrıştırılamadı, argüman hatalı.
 *
 * Bağımlılıklar: playwright, @axe-core/playwright (deps.mjs ile feza-sunum önbelleğinden;
 * repoya node_modules girmez).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchChromium, loadDeps, ToolMissingError } from './deps.mjs';
import { LedgerError, parseLedger } from './ledger.mjs';

// THRESHOLDS-BEGIN
export const THRESHOLDS = {"S1":72,"S2":2,"S3":48,"S4":36,"S5":60,"S7":2,"S8":2,"S9":{"normal":4.5,"buyuk":3},"S10":{"normal":7,"buyuk":4.5}};
// THRESHOLDS-END
Object.freeze(THRESHOLDS.S9);
Object.freeze(THRESHOLDS.S10);
Object.freeze(THRESHOLDS);

export const KODLAR = Object.freeze(Array.from({ length: 16 }, (_, i) => 'S' + (i + 1)));

// Ölçüm sabitleri (eşik değil; A.7 tanımları).
const OLCUM = Object.freeze({
  tuvalToleransiPx: 1, // S6
  buyukMetinPx: 24, // S9/S10: büyük metin
  buyukKalinMetinPx: 18.66, // S9/S10: kalın büyük metin
  kalinAgirlik: 700,
  normalSatirKatsayisi: 1.2, // S2: line-height: normal
  roller: ['etiket', 'dipnot', 'altbilgi'], // S4
});

const AXE_ETIKETLERI = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const TUVAL = Object.freeze({ width: 1920, height: 1080 });
const GEZINME_ZAMAN_ASIMI_MS = 60000;

const BU_DOSYA = fileURLToPath(import.meta.url);

const KULLANIM =
  'Kullanım: node scripts/verify-deck.mjs <deck.html> [--kanit <md>] [--out <dir>] [--json]';

// --------------------------------------------------------------------------- #
// Hata tipi
// --------------------------------------------------------------------------- #

/** Girdi hatası: dosya yok, `.slide` yok, kanıt dosyası ya da defter hatalı. CLI çıkış 2. */
export class DeckInputError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'DeckInputError';
  }
}

// --------------------------------------------------------------------------- #
// Sayfa içi ölçüm (page.evaluate ile tarayıcıda çalışır; dış değişken kullanmaz)
// --------------------------------------------------------------------------- #

function sayfadaOlc(p) {
  const esik = p.esik;
  const sayfalar = Array.from(document.querySelectorAll('.slide'));
  const sayfaNo = new Map(sayfalar.map((s, i) => [s, i + 1]));
  const sayfasi = (el) => {
    const s = el.closest('.slide');
    return s && sayfaNo.has(s) ? sayfaNo.get(s) : 0;
  };
  const yuvarla = (x) => Math.round(x * 100) / 100;
  // Kontrast gösterimde aşağı yuvarlanır: 4,497 "4,5" görünüp FAIL olmasın.
  const asagiYuvarla = (x) => Math.floor(x * 100) / 100;
  const enKucuk = (a, b) => (a === null ? b : Math.min(a, b));
  const enBuyuk = (a, b) => (a === null ? b : Math.max(a, b));

  // Doğrudan metin düğümleri boşlukla birleştirilir (<br> ile ayrılan satırlar yapışmasın).
  const dogrudanMetin = (el) => {
    const parcalar = [];
    for (const n of el.childNodes) if (n.nodeType === Node.TEXT_NODE) parcalar.push(n.nodeValue);
    return parcalar.join(' ');
  };
  const kisalt = (metin, n = 40) => {
    const t = String(metin).replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  };
  const tanim = (el, metinli = true) => {
    let s = el.localName;
    if (el.id) s += '#' + el.id;
    const sinif = (el.getAttribute('class') || '').trim();
    if (sinif) s += '.' + sinif.split(/\s+/).slice(0, 2).join('.');
    if (metinli) {
      const metin = dogrudanMetin(el).trim() || (el.textContent || '').trim();
      if (metin) s += ' "' + kisalt(metin) + '"';
    }
    return s;
  };
  const svgMi = (el) => el instanceof SVGElement;
  const notlarda = (el) => el.closest('aside.notes') !== null;
  // data-kanit değerindeki boş olmayan kimlikler (virgülle ayrılmış; S12, S13).
  const kimlikleri = (deger) =>
    String(deger || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  const gorunur = (el) => {
    if (typeof el.checkVisibility === 'function') {
      const secenek = { checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true };
      if (!el.checkVisibility(secenek)) return false;
    } else {
      const cs = getComputedStyle(el);
      if (cs.visibility !== 'visible' || Number(cs.opacity) === 0 || el.getClientRects().length === 0) return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // Sayfalardaki tüm öğeler (sayfanın kendisi dahil), belge sırasıyla ve tekil.
  const ogeKumesi = new Set();
  for (const s of sayfalar) {
    ogeKumesi.add(s);
    for (const el of s.querySelectorAll('*')) ogeKumesi.add(el);
  }
  const ogeler = Array.from(ogeKumesi);
  const METINSIZ = new Set(['script', 'style', 'template', 'noscript', 'title', 'desc', 'metadata']);
  const metinOgeleri = ogeler.filter(
    (el) => !METINSIZ.has(el.localName) && dogrudanMetin(el).trim() !== '' && !notlarda(el) && gorunur(el)
  );

  const yaziBoyutu = (el) => parseFloat(getComputedStyle(el).fontSize) || 0;
  // SVG metninin çizim ölçeği ekran matrisinden: getScreenCTM() viewBox,
  // preserveAspectRatio (meet küçük, slice büyük oranı alır), iç içe <svg>, <g transform>,
  // öğenin kendi transform'u ve HTML atalarının CSS transform'unu içerir. Dikey eksen
  // alınır: hypot(c, d), döndürmede de tam. Matris yoksa (null) eski yaklaşım:
  // svg genişliği / viewBox genişliği; viewBox yoksa 1.
  const svgOlcegi = (el) => {
    const m = typeof el.getScreenCTM === 'function' ? el.getScreenCTM() : null;
    if (m) return Math.hypot(m.c, m.d);
    const svg = el.ownerSVGElement;
    if (!svg) return 1;
    const vb = svg.viewBox && svg.viewBox.baseVal;
    if (!vb || !(vb.width > 0)) return 1;
    const w = svg.getBoundingClientRect().width;
    return w > 0 ? w / vb.width : 1;
  };
  const etkinBoyut = (el) => (svgMi(el) ? yaziBoyutu(el) * svgOlcegi(el) : yaziBoyutu(el));
  const rolu = (el) => {
    const r = el.closest('[data-rol]');
    return r ? (r.getAttribute('data-rol') || '').trim() : '';
  };
  const ROLLER = new Set(p.roller);

  const sonuc = {};

  // S1 / S2: .h1 başlıklar
  const basliklar = ogeler.filter((el) => el.classList.contains('h1') && !notlarda(el) && gorunur(el));
  const baslikMetni = new Set(basliklar);
  for (const el of metinOgeleri) if (el.closest('.h1')) baslikMetni.add(el);
  {
    let deger = null;
    const detay = [];
    for (const el of baslikMetni) {
      const fs = yuvarla(etkinBoyut(el));
      deger = enKucuk(deger, fs);
      if (fs < esik.S1) detay.push({ sayfa: sayfasi(el), oge: tanim(el), deger: fs });
    }
    sonuc.S1 = { value: deger, detay };
  }
  {
    let deger = null;
    const detay = [];
    for (const el of basliklar) {
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize) || 0;
      const lh = cs.lineHeight === 'normal' ? p.normalSatirKatsayisi * fs : parseFloat(cs.lineHeight);
      if (!(lh > 0)) continue;
      const r = el.getBoundingClientRect();
      const dikey = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']
        .map((k) => parseFloat(cs[k]) || 0)
        .reduce((a, b) => a + b, 0);
      const satir = Math.max(1, Math.round((r.height - dikey) / lh));
      deger = enBuyuk(deger, satir);
      if (satir > esik.S2) detay.push({ sayfa: sayfasi(el), oge: tanim(el), deger: satir });
    }
    sonuc.S2 = { value: deger, detay };
  }

  // S3 / S4: gövde ve rollü metin
  {
    let d3 = null;
    let d4 = null;
    const detay3 = [];
    const detay4 = [];
    for (const el of metinOgeleri) {
      if (el.closest('.h1')) continue;
      const fs = yuvarla(etkinBoyut(el));
      if (svgMi(el) || ROLLER.has(rolu(el))) {
        d4 = enKucuk(d4, fs);
        if (fs < esik.S4) detay4.push({ sayfa: sayfasi(el), oge: tanim(el), deger: fs });
      } else {
        d3 = enKucuk(d3, fs);
        if (fs < esik.S3) detay3.push({ sayfa: sayfasi(el), oge: tanim(el), deger: fs });
      }
    }
    sonuc.S3 = { value: d3, detay: detay3 };
    sonuc.S4 = { value: d4, detay: detay4 };
  }

  // S5: sayfa başına kelime
  {
    const kelimeSay = (metin) =>
      String(metin || '').split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
    let deger = null;
    const detay = [];
    for (const s of sayfalar) {
      let n = kelimeSay(s.innerText);
      // Görünür (render edilen) notlar innerText'e girer; çıkarılır. Gizli notlar zaten girmez.
      for (const not of s.querySelectorAll('aside.notes')) {
        if (not.parentElement && not.parentElement.closest('aside.notes')) continue;
        if (not.getClientRects().length > 0) n -= kelimeSay(not.innerText);
      }
      deger = enBuyuk(deger, n);
      if (n > esik.S5) detay.push({ sayfa: sayfasi(s), oge: tanim(s, false), deger: n });
    }
    sonuc.S5 = { value: deger, detay };
  }

  // S6: tuval dışına çıkan öğe ve tuval boyutunda olmayan sayfa
  {
    const tol = p.tuvalToleransiPx;
    const detay = [];
    const yok = (v) => !v || v === 'none' || v === 'normal' || v === 'auto';
    // Konum dışında mutlak ve sabit konumlu torunlara kapsayan blok kuran özellikler.
    const blokKurar = (cs) =>
      !yok(cs.transform) || !yok(cs.translate) || !yok(cs.rotate) || !yok(cs.scale) ||
      !yok(cs.perspective) || !yok(cs.filter) || !yok(cs.backdropFilter) || !yok(cs.containerType) ||
      /\b(layout|paint|strict|content)\b/.test(cs.contain || '') ||
      /\b(transform|translate|rotate|scale|perspective|filter)\b/.test(cs.willChange || '');
    for (const s of sayfalar) {
      const sr = s.getBoundingClientRect();
      // Tuval, sayfanın sol üst köşesinden başlayan 1920 × 1080 dikdörtgendir.
      const tuval = { left: sr.left, top: sr.top, right: sr.left + p.tuval.width, bottom: sr.top + p.tuval.height };
      if (Math.abs(sr.width - p.tuval.width) > tol || Math.abs(sr.height - p.tuval.height) > tol) {
        detay.push({
          sayfa: sayfasi(s),
          oge: tanim(s, false),
          deger:
            'sayfa boyutu ' + yuvarla(sr.width) + ' × ' + yuvarla(sr.height) + ' px (tuval ' +
            p.tuval.width + ' × ' + p.tuval.height + ')',
        });
      }
      for (const el of s.querySelectorAll('*')) {
        if (notlarda(el) || !gorunur(el)) continue;
        const r = el.getBoundingClientRect();
        let { left, top, right, bottom } = r;
        // Sayfanın içindeki kırpan atalar (overflow ≠ visible) görünen kısmı sınırlar; yalnız
        // öğenin kapsayan blok zincirindeki atalar kırpar. Mutlak konumlu öğede konumlanmış
        // (ya da blok kuran) ataya, sabit konumlu öğede blok kuran ataya kadarki atalar atlanır.
        let konum = getComputedStyle(el).position;
        for (let a = el.parentElement; a && a !== s; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (konum === 'absolute' && cs.position === 'static' && !blokKurar(cs)) continue;
          if (konum === 'fixed' && !blokKurar(cs)) continue;
          konum = cs.position;
          if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
          const ar = a.getBoundingClientRect();
          if (cs.overflowX !== 'visible') {
            left = Math.max(left, ar.left);
            right = Math.min(right, ar.right);
          }
          if (cs.overflowY !== 'visible') {
            top = Math.max(top, ar.top);
            bottom = Math.min(bottom, ar.bottom);
          }
        }
        if (right - left <= 0 || bottom - top <= 0) continue;
        const tasma = [];
        if (left < tuval.left - tol) tasma.push('sol ' + yuvarla(tuval.left - left) + ' px');
        if (top < tuval.top - tol) tasma.push('üst ' + yuvarla(tuval.top - top) + ' px');
        if (right > tuval.right + tol) tasma.push('sağ ' + yuvarla(right - tuval.right) + ' px');
        if (bottom > tuval.bottom + tol) tasma.push('alt ' + yuvarla(bottom - tuval.bottom) + ' px');
        if (tasma.length) detay.push({ sayfa: sayfasi(s), oge: tanim(el), deger: tasma.join(', ') });
      }
    }
    sonuc.S6 = { value: detay.length, detay };
  }

  // S7: taşan kutu (Grid Up #check kuralı)
  {
    const tol = esik.S7;
    const detay = [];
    for (const s of sayfalar) {
      for (const el of s.querySelectorAll('*')) {
        if (!(el instanceof HTMLElement) || notlarda(el) || !gorunur(el)) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'inline' || cs.display === 'contents') continue;
        if (el.clientWidth <= 0) continue;
        const yatay = el.scrollWidth > el.clientWidth + tol;
        const dikey = cs.overflow !== 'visible' && el.scrollHeight > el.clientHeight + tol;
        if (yatay || dikey) {
          detay.push({
            sayfa: sayfasi(s),
            oge: tanim(el),
            deger:
              'scroll ' + el.scrollWidth + '×' + el.scrollHeight + ' / client ' + el.clientWidth + '×' + el.clientHeight,
          });
        }
      }
    }
    sonuc.S7 = { value: detay.length, detay };
  }

  // S8: çakışan metin kutuları. Metin kutusu, metin öğesinin blok kutusudur: satır içi
  // öğelerde en yakın satır içi olmayan ata, SVG'de <text> öğesi. Tüm kutular
  // karşılaştırılır; biri diğerini DOM'da içeren çift (ör. paragraf ve içindeki
  // inline-block rozet) atlanır.
  {
    const tol = esik.S8;
    const detay = [];
    const kutuOgesi = (el, s) => {
      if (svgMi(el)) {
        const t = el.closest('text');
        return t && svgMi(t) ? t : el;
      }
      for (let a = el; a && a !== s; a = a.parentElement) {
        const d = getComputedStyle(a).display;
        if (d !== 'inline' && d !== 'contents') return a;
      }
      return s;
    };
    for (const s of sayfalar) {
      const kutular = new Set();
      for (const el of metinOgeleri) if (s.contains(el) && el.closest('.slide') === s) kutular.add(kutuOgesi(el, s));
      const liste = Array.from(kutular);
      const dortgenler = liste.map((k) => k.getBoundingClientRect());
      for (let i = 0; i < liste.length; i++) {
        for (let j = i + 1; j < liste.length; j++) {
          const a = liste[i];
          const b = liste[j];
          if (a.contains(b) || b.contains(a)) continue;
          const ra = dortgenler[i];
          const rb = dortgenler[j];
          const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
          const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
          if (w > tol && h > tol) {
            detay.push({ sayfa: sayfasi(s), oge: tanim(a) + ' × ' + tanim(b), deger: yuvarla(w) + ' × ' + yuvarla(h) + ' px' });
          }
        }
      }
    }
    sonuc.S8 = { value: detay.length, detay };
  }

  // S9 / S10: metin kontrastı
  {
    const onbellek = new Map();
    let tuval = null;
    const SINAMA = '#010203';
    const renkCoz = (str) => {
      if (!str) return null;
      if (onbellek.has(str)) return onbellek.get(str);
      let c = null;
      const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/i.exec(str.trim());
      if (m) {
        let a = m[4] === undefined ? 1 : parseFloat(m[4]);
        if (m[5] === '%') a /= 100;
        c = { r: +m[1], g: +m[2], b: +m[3], a };
      } else if (str.trim() === 'transparent') {
        c = { r: 0, g: 0, b: 0, a: 0 };
      } else {
        // Modern renk uzayları (oklch(), color(), color-mix()): 1 px tuvale boyanıp sRGB okunur.
        try {
          if (!tuval) {
            const kanvas = document.createElement('canvas');
            kanvas.width = 1;
            kanvas.height = 1;
            tuval = kanvas.getContext('2d', { willReadFrequently: true });
          }
          tuval.clearRect(0, 0, 1, 1);
          tuval.fillStyle = SINAMA;
          tuval.fillStyle = str;
          if (tuval.fillStyle !== SINAMA) {
            tuval.fillRect(0, 0, 1, 1);
            const d = tuval.getImageData(0, 0, 1, 1).data;
            c = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
          }
        } catch {
          c = null;
        }
      }
      onbellek.set(str, c);
      return c;
    };
    // Renkler önceden çarpılmış (premultiplied) biçimde bindirilir: { r·a, g·a, b·a, a }.
    const carpimli = (c) => ({ r: c.r * c.a, g: c.g * c.a, b: c.b * c.a, a: c.a });
    const ustune = (ust, alt) => ({
      r: ust.r + alt.r * (1 - ust.a),
      g: ust.g + alt.g * (1 - ust.a),
      b: ust.b + alt.b * (1 - ust.a),
      a: ust.a + alt.a * (1 - ust.a),
    });
    const soldur = (c, k) => ({ r: c.r * k, g: c.g * k, b: c.b * k, a: c.a * k });
    const parlaklik = (c) => {
      const d = (v) => {
        const x = v / 255;
        return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * d(c.r) + 0.7152 * d(c.g) + 0.0722 * d(c.b);
    };
    const kontrast = (a, b) => {
      const l1 = parlaklik(a);
      const l2 = parlaklik(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const hex = (c) =>
      '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    // Metin pikseli ve yanındaki zemin pikseli, öğeden köke doğru kurulur: her öğe
    // (kendisi dahil) önce kendi zeminini alta koyar, sonra opacity < 1 ise grubunu
    // (zemini dahil) o oranda soldurur; en sonda beyaz tuvale bindirilir. opacity yoksa
    // sonuç, ilk opak zemine kadarki yarı saydam zeminlerin bindirilmesiyle aynıdır.
    // SVG'de yalnız <svg> öğesinin zemini boyanır; opacity her SVG öğesinde geçerlidir.
    const BEYAZ = { r: 255, g: 255, b: 255, a: 1 };
    const pikseller = (el, on) => {
      let metin = carpimli(on);
      let arka = { r: 0, g: 0, b: 0, a: 0 };
      for (let a = el; a; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.display === 'contents') continue;
        if (!svgMi(a) || a.localName === 'svg') {
          const c = renkCoz(cs.backgroundColor);
          if (c && c.a > 0) {
            const z = carpimli(c);
            metin = ustune(metin, z);
            arka = ustune(arka, z);
          }
        }
        const op = parseFloat(cs.opacity);
        if (Number.isFinite(op) && op < 1) {
          metin = soldur(metin, op);
          arka = soldur(arka, op);
        }
      }
      return { on: ustune(metin, BEYAZ), arka: ustune(arka, BEYAZ) };
    };
    const metinRengi = (el, cs) => {
      if (svgMi(el)) {
        const f = cs.fill;
        if (!f || f === 'none' || /url\(/i.test(f)) return null;
        const c = renkCoz(f);
        if (!c) return null;
        const op = parseFloat(cs.fillOpacity);
        return Number.isFinite(op) ? { ...c, a: c.a * op } : c;
      }
      return renkCoz(cs.webkitTextFillColor || cs.color);
    };

    let d9 = null;
    const detay9 = [];
    const detay10 = [];
    for (const el of metinOgeleri) {
      const cs = getComputedStyle(el);
      const renk = metinRengi(el, cs);
      if (!renk || renk.a === 0) continue;
      const { on, arka } = pikseller(el, renk);
      const k = kontrast(on, arka);
      const fs = etkinBoyut(el);
      const agirlik = parseInt(cs.fontWeight, 10) || 400;
      const buyuk = fs >= p.buyukMetinPx || (fs >= p.buyukKalinMetinPx && agirlik >= p.kalinAgirlik);
      const e9 = buyuk ? esik.S9.buyuk : esik.S9.normal;
      const e10 = buyuk ? esik.S10.buyuk : esik.S10.normal;
      d9 = enKucuk(d9, asagiYuvarla(k));
      const deger = (e) => asagiYuvarla(k) + ':1 (' + hex(on) + ' / ' + hex(arka) + ', eşik ' + e + ')';
      if (k < e9) detay9.push({ sayfa: sayfasi(el), oge: tanim(el), deger: deger(e9) });
      if (k < e10) detay10.push({ sayfa: sayfasi(el), oge: tanim(el), deger: deger(e10) });
    }
    sonuc.S9 = { value: d9, detay: detay9 };
    sonuc.S10 = { value: detay10.length, detay: detay10 };
  }

  // S11: CSS büyük / küçük harf dönüşümü
  {
    const detay = [];
    for (const el of metinOgeleri) {
      const tt = getComputedStyle(el).textTransform || '';
      if (/\b(uppercase|lowercase)\b/.test(tt)) detay.push({ sayfa: sayfasi(el), oge: tanim(el), deger: tt });
    }
    sonuc.S11 = { value: detay.length, detay };
  }

  // S12: kanıtsız rakam. Boş ya da değersiz data-kanit kanıt sayılmaz (S13'te de kimlik
  // üretmez); daha üstteki bir ata kimlik taşıyorsa rakam o kimliğe bağlıdır.
  {
    const kanitli = (el) => {
      for (let a = el; a; a = a.parentElement) {
        if (a.hasAttribute('data-rakam-muaf')) return true;
        if (kimlikleri(a.getAttribute('data-kanit')).length > 0) return true;
      }
      return false;
    };
    const detay = [];
    for (const el of metinOgeleri) {
      const metin = dogrudanMetin(el);
      if (!/\p{Nd}/u.test(metin)) continue;
      if (kanitli(el)) continue;
      detay.push({ sayfa: sayfasi(el), oge: tanim(el, false), deger: kisalt(metin) });
    }
    sonuc.S12 = { value: detay.length, detay };
  }

  // S13: data-kanit kimlikleri (defterle karşılaştırma Node tarafında)
  {
    const kimlikler = [];
    for (const el of document.querySelectorAll('[data-kanit]')) {
      for (const id of kimlikleri(el.getAttribute('data-kanit'))) {
        kimlikler.push({ sayfa: sayfasi(el), oge: tanim(el, false), id });
      }
    }
    sonuc.S13 = { kimlikler };
  }

  // S14: dış ya da göreli kaynak
  {
    const detay = [];
    const disMi = (v) => {
      const t = String(v || '').trim();
      return !(/^data:/i.test(t) || t.startsWith('#'));
    };
    const URL_RE = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi;
    const IMPORT_RE = /@import\s+(?:"([^"]*)"|'([^']*)')/gi;
    const cssAdresleri = (metin) => {
      const adresler = [];
      const temiz = String(metin || '').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const re of [URL_RE, IMPORT_RE]) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(temiz))) adresler.push(m[1] ?? m[2] ?? m[3] ?? '');
      }
      return adresler;
    };
    // srcset adayları virgül + boşlukla ayrılır (data: URI'nin kendi virgülü boşluksuzdur).
    const srcsetAdresleri = (v) =>
      String(v || '')
        .split(/,\s+/)
        .map((s) => s.trim().split(/\s+/)[0])
        .filter(Boolean);
    const ekle = (el, nitelik, deger) => {
      if (disMi(deger)) {
        detay.push({ sayfa: sayfasi(el), oge: tanim(el, false) + ' [' + nitelik + ']', deger: kisalt(deger, 80) });
      }
    };
    const KAYNAK = new Set(['img', 'source', 'video', 'audio', 'iframe', 'object', 'embed', 'script', 'track', 'input']);
    const SVG_HREF = new Set(['image', 'use', 'feImage', 'script']);
    const SVG_URL_NITELIKLERI = ['fill', 'stroke', 'filter', 'mask', 'clip-path', 'marker-start', 'marker-mid', 'marker-end'];
    for (const el of document.querySelectorAll('*')) {
      const ad = el.localName;
      if (!svgMi(el) && KAYNAK.has(ad)) {
        const resimDugmesi = ad !== 'input' || (el.getAttribute('type') || '').toLowerCase() === 'image';
        if (resimDugmesi) {
          for (const n of ['src', 'data', 'poster']) if (el.hasAttribute(n)) ekle(el, n, el.getAttribute(n));
          if (el.hasAttribute('srcset')) for (const u of srcsetAdresleri(el.getAttribute('srcset'))) ekle(el, 'srcset', u);
        }
      }
      if (!svgMi(el) && ad === 'link' && el.hasAttribute('href')) ekle(el, 'href', el.getAttribute('href'));
      if (svgMi(el) && SVG_HREF.has(ad)) {
        const h = el.getAttribute('href') ?? el.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
        if (h !== null) ekle(el, 'href', h);
      }
      if (el.hasAttribute('style')) for (const u of cssAdresleri(el.getAttribute('style'))) ekle(el, 'style url()', u);
      if (svgMi(el)) {
        for (const n of SVG_URL_NITELIKLERI) {
          const v = el.getAttribute(n);
          if (v && /url\(/i.test(v)) for (const u of cssAdresleri(v)) ekle(el, n, u);
        }
      }
      if (ad === 'style') for (const u of cssAdresleri(el.textContent)) ekle(el, 'url() / @import', u);
    }
    sonuc.S14 = { value: detay.length, detay };
  }

  // S15: yer tutucu metin
  {
    const YER_TUTUCU = /\b(TBD|lorem|ipsum|XXX)\b|\?\?\?|\{\{/i;
    const detay = [];
    for (const el of metinOgeleri) {
      const m = YER_TUTUCU.exec(dogrudanMetin(el));
      if (m) detay.push({ sayfa: sayfasi(el), oge: tanim(el), deger: m[0] });
    }
    sonuc.S15 = { value: detay.length, detay };
  }

  return { sayfaSayisi: sayfalar.length, sonuc };
}

// axe hedef seçicilerinin sayfa numaraları (tarayıcıda çalışır).
function axeSayfalari(hedefler) {
  const sayfalar = Array.from(document.querySelectorAll('.slide'));
  return hedefler.map((secici) => {
    try {
      const el = secici ? document.querySelector(secici) : null;
      const s = el ? el.closest('.slide') : null;
      return s ? sayfalar.indexOf(s) + 1 : 0;
    } catch {
      return 0;
    }
  });
}

// --------------------------------------------------------------------------- #
// Girdi
// --------------------------------------------------------------------------- #

function girdiDosyasi(htmlPath) {
  if (typeof htmlPath !== 'string' || htmlPath.trim() === '') {
    throw new DeckInputError('Sunum HTML dosyasının yolu gerekli.');
  }
  const yol = path.resolve(htmlPath);
  let bilgi;
  try {
    bilgi = fs.statSync(yol);
  } catch {
    throw new DeckInputError('Dosya bulunamadı: ' + yol);
  }
  if (!bilgi.isFile()) throw new DeckInputError('Dosya değil: ' + yol);
  return yol;
}

// Kanıt defterini okur: dosya yolu ya da ayrıştırılmış kayıt dizisi kabul edilir.
function defterOku(kanit) {
  if (kanit === null || kanit === undefined) return null;
  if (Array.isArray(kanit)) return kanit;
  if (typeof kanit !== 'string' || kanit.trim() === '') {
    throw new DeckInputError('kanit bir dosya yolu ya da kayıt dizisi olmalı.');
  }
  const yol = path.resolve(kanit);
  let metin;
  try {
    if (!fs.statSync(yol).isFile()) throw new Error('dosya değil');
    metin = fs.readFileSync(yol, 'utf8');
  } catch {
    throw new DeckInputError('Kanıt dosyası bulunamadı ya da okunamadı: ' + yol);
  }
  try {
    return parseLedger(metin);
  } catch (hata) {
    if (hata instanceof LedgerError) {
      throw new DeckInputError('Kanıt defteri ayrıştırılamadı: ' + hata.message + ' (' + yol + ')', { cause: hata });
    }
    throw hata;
  }
}

// --------------------------------------------------------------------------- #
// Rapor
// --------------------------------------------------------------------------- #

function sonucNesnesi(ok, value, threshold, detay, method = 'otomatik') {
  return {
    ok,
    value: value === null || value === undefined ? 'yok' : value,
    threshold,
    method,
    detay,
  };
}

function s13Sonucu(kimlikler, defter) {
  if (kimlikler.length === 0) return sonucNesnesi(true, 0, 0, []);
  const tekil = new Set(kimlikler.map((k) => k.id));
  if (!defter) return sonucNesnesi(null, 'defter verilmedi (' + tekil.size + ' kimlik)', 0, []);
  const defterde = new Set(defter.filter((k) => k && typeof k.id === 'string').map((k) => k.id));
  const eksik = kimlikler.filter((k) => !defterde.has(k.id));
  const eksikTekil = new Set(eksik.map((k) => k.id));
  return sonucNesnesi(
    eksik.length === 0,
    eksikTekil.size,
    0,
    eksik.map((k) => ({ sayfa: k.sayfa, oge: k.oge, deger: k.id }))
  );
}

function raporuKur(dosya, olcum, defter, axe) {
  const s = olcum.sonuc;
  const T = THRESHOLDS;
  const gecti = (r) => r.detay.length === 0;
  const results = {
    S1: sonucNesnesi(gecti(s.S1), s.S1.value, T.S1, s.S1.detay),
    S2: sonucNesnesi(gecti(s.S2), s.S2.value, T.S2, s.S2.detay),
    S3: sonucNesnesi(gecti(s.S3), s.S3.value, T.S3, s.S3.detay),
    S4: sonucNesnesi(gecti(s.S4), s.S4.value, T.S4, s.S4.detay),
    S5: sonucNesnesi(gecti(s.S5), s.S5.value, T.S5, s.S5.detay),
    S6: sonucNesnesi(gecti(s.S6), s.S6.value, 0, s.S6.detay),
    S7: sonucNesnesi(gecti(s.S7), s.S7.value, T.S7, s.S7.detay),
    S8: sonucNesnesi(gecti(s.S8), s.S8.value, T.S8, s.S8.detay),
    S9: sonucNesnesi(gecti(s.S9), s.S9.value, { ...T.S9 }, s.S9.detay),
    // S10 yalnız bilgi: eşik altı öğe varsa null, asla false değil.
    S10: sonucNesnesi(gecti(s.S10) ? true : null, s.S10.value, { ...T.S10 }, s.S10.detay, 'bilgi'),
    S11: sonucNesnesi(gecti(s.S11), s.S11.value, 0, s.S11.detay),
    S12: sonucNesnesi(gecti(s.S12), s.S12.value, 0, s.S12.detay),
    S13: s13Sonucu(s.S13.kimlikler, defter),
    S14: sonucNesnesi(gecti(s.S14), s.S14.value, 0, s.S14.detay),
    S15: sonucNesnesi(gecti(s.S15), s.S15.value, 0, s.S15.detay),
    S16: sonucNesnesi(axe.ihlal === 0, axe.ihlal, 0, axe.detay),
  };
  return {
    ok: !Object.values(results).some((r) => r.ok === false),
    dosya,
    tarih: new Date().toISOString(),
    results,
    axe: { ihlal: axe.ihlal, belirsiz: axe.belirsiz },
  };
}

async function axeTara(sekme, AxeBuilder) {
  const sonuc = await new AxeBuilder({ page: sekme })
    .withTags(AXE_ETIKETLERI)
    .disableRules(['color-contrast'])
    .analyze();
  const ciddi = (sonuc.violations || []).filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const belirsiz = (sonuc.incomplete || []).reduce((t, v) => t + (v.nodes || []).length, 0);
  const dugumler = [];
  for (const v of ciddi) {
    for (const n of v.nodes || []) {
      // Hedef, iframe ya da gölge DOM'da iç içe dizi olabilir; ilk seçici sayfayı belirler.
      const t = Array.isArray(n.target) ? n.target[0] : n.target;
      const secici = Array.isArray(t) ? t[0] : t;
      dugumler.push({ kural: v.id, etki: v.impact, secici: typeof secici === 'string' ? secici : '' });
    }
  }
  const sayfaNo = dugumler.length ? await sekme.evaluate(axeSayfalari, dugumler.map((d) => d.secici)) : [];
  const detay = dugumler.map((d, i) => ({ sayfa: sayfaNo[i] || 0, oge: d.kural + ': ' + d.secici, deger: d.etki }));
  return { ihlal: ciddi.length, belirsiz, detay };
}

function raporuYaz(rapor, outDir) {
  const hedef = path.resolve(outDir);
  try {
    fs.mkdirSync(hedef, { recursive: true });
    fs.writeFileSync(path.join(hedef, 'report.json'), JSON.stringify(rapor, null, 2) + '\n');
  } catch (hata) {
    throw new DeckInputError('report.json yazılamadı: ' + path.join(hedef, 'report.json') + ' (' + hata.message + ')', {
      cause: hata,
    });
  }
  return path.join(hedef, 'report.json');
}

/**
 * Sunumu Chromium'da açar ve S1–S16'yı ölçer.
 *
 * @param {string} htmlPath Sunum HTML dosyası.
 * @param {{ kanit?: string|Array<object>|null, outDir?: string|null }} [options]
 *   kanit: SUNUM_KANIT_<proje>.md yolu ya da ayrıştırılmış defter; outDir: report.json klasörü.
 * @returns {Promise<{ ok: boolean, dosya: string, tarih: string,
 *   results: Record<string, { ok: boolean|null, value: number|string, threshold: number|object|null,
 *     method: 'otomatik'|'bilgi', detay: Array<{ sayfa: number, oge: string, deger: string|number }> }>,
 *   axe: { ihlal: number, belirsiz: number } }>}
 * @throws {DeckInputError} Dosya yok, `.slide` yok, kanıt dosyası okunamadı ya da defter hatalı.
 * @throws {ToolMissingError} Playwright, axe-core ya da Chromium yok.
 */
export async function verifyDeck(htmlPath, { kanit = null, outDir = null } = {}) {
  const kaynak = girdiDosyasi(htmlPath);
  const defter = defterOku(kanit);
  if (outDir !== null && outDir !== undefined && (typeof outDir !== 'string' || outDir.trim() === '')) {
    throw new DeckInputError('outDir boş olmayan bir yol olmalı.');
  }

  const { '@axe-core/playwright': AxeBuilder } = await loadDeps(['@axe-core/playwright']);
  const tarayici = await launchChromium();
  let rapor;
  try {
    const baglam = await tarayici.newContext({ viewport: { ...TUVAL }, deviceScaleFactor: 1 });
    // Sunum tek dosya olmalı: dış ağ istekleri engellenir (S14 bunları ayrıca raporlar).
    await baglam.route(
      (url) => !['file:', 'data:', 'blob:', 'about:'].includes(url.protocol),
      (route) => route.abort('blockedbyclient')
    );
    const sekme = await baglam.newPage();
    await sekme.goto(pathToFileURL(kaynak).href, { waitUntil: 'load', timeout: GEZINME_ZAMAN_ASIMI_MS });
    await sekme.evaluate(() => document.fonts.ready.then(() => undefined));

    const olcum = await sekme.evaluate(sayfadaOlc, { esik: THRESHOLDS, ...OLCUM, tuval: TUVAL });
    if (olcum.sayfaSayisi === 0) {
      throw new DeckInputError('Sunumda hiç .slide öğesi yok: ' + kaynak);
    }
    const axe = await axeTara(sekme, AxeBuilder);
    rapor = raporuKur(kaynak, olcum, defter, axe);
  } finally {
    await tarayici.close().catch(() => {});
  }
  if (outDir) raporuYaz(rapor, outDir);
  return rapor;
}

// --------------------------------------------------------------------------- #
// CLI
// --------------------------------------------------------------------------- #

function zamanDamgasi(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return (
    d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds())
  );
}

const DEGERLI_SECENEKLER = new Set(['--kanit', '--out']);

function argumanlariAyristir(argv) {
  const secenek = { girdi: null, kanit: null, out: null, json: false, yardim: false };
  const gorulen = new Set();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      secenek.yardim = true;
      continue;
    }
    if (arg === '--json') {
      secenek.json = true;
      continue;
    }
    if (DEGERLI_SECENEKLER.has(arg)) {
      const deger = argv[i + 1];
      if (deger === undefined || deger.startsWith('--') || deger.trim() === '') {
        throw new DeckInputError(arg + ' bir değer bekler.');
      }
      if (gorulen.has(arg)) throw new DeckInputError(arg + ' birden çok kez verildi.');
      gorulen.add(arg);
      i++;
      secenek[arg.slice(2)] = deger;
      continue;
    }
    if (arg.startsWith('-')) throw new DeckInputError('Bilinmeyen seçenek: ' + arg);
    if (secenek.girdi !== null) throw new DeckInputError('Fazla argüman: ' + arg);
    secenek.girdi = arg;
  }
  if (!secenek.yardim && secenek.girdi === null) {
    throw new DeckInputError('Sunum HTML dosyası gerekli.');
  }
  return secenek;
}

const KURAL_ADLARI = {
  S1: '.h1 başlık yazı boyutu (px)',
  S2: '.h1 satır sayısı',
  S3: 'gövde yazı boyutu (px)',
  S4: 'rollü metin ve grafik yazısı (px)',
  S5: 'sayfa başına kelime',
  S6: 'tuval dışına çıkan öğe ya da sayfa boyutu',
  S7: 'taşan kutu',
  S8: 'çakışan metin kutusu',
  S9: 'metin kontrastı (AA)',
  S10: 'gelişmiş kontrast (AAA, bilgi)',
  S11: 'CSS büyük/küçük harf dönüşümü',
  S12: 'kanıtsız rakam',
  S13: 'defterde olmayan kanıt kimliği',
  S14: 'dış ya da göreli kaynak',
  S15: 'yer tutucu metin',
  S16: 'axe-core serious + critical ihlal',
};

function esikMetni(kod, esik) {
  if (kod === 'S1' || kod === 'S3' || kod === 'S4') return '≥ ' + esik;
  if (kod === 'S2' || kod === 'S5') return '≤ ' + esik;
  if (kod === 'S7' || kod === 'S8') return '0 (±' + esik + ' px)';
  if (kod === 'S9' || kod === 'S10') return '≥ ' + esik.normal + ' / büyük ≥ ' + esik.buyuk;
  return '0';
}

const AYRINTI_SINIRI = 5;

function tabloYaz(rapor, raporYolu) {
  const satirlar = ['verify-deck — ' + rapor.dosya];
  for (const kod of KODLAR) {
    const r = rapor.results[kod];
    let durum;
    if (r.ok === true) durum = 'OK';
    else if (r.ok === false) durum = 'FAIL';
    else durum = r.method === 'bilgi' ? 'BİLGİ' : 'N/A';
    satirlar.push(
      '  ' + durum.padEnd(6) + kod.padEnd(5) + 'değer: ' + String(r.value).padEnd(10) + ' eşik: ' +
        esikMetni(kod, r.threshold).padEnd(22) + ' ' + KURAL_ADLARI[kod]
    );
    if (r.ok !== true) {
      for (const d of r.detay.slice(0, AYRINTI_SINIRI)) {
        satirlar.push('          sayfa ' + d.sayfa + ' · ' + d.oge + ' · ' + d.deger);
      }
      if (r.detay.length > AYRINTI_SINIRI) {
        satirlar.push('          … ' + (r.detay.length - AYRINTI_SINIRI) + ' öğe daha (report.json)');
      }
    }
  }
  satirlar.push(
    'axe-core: ' + rapor.axe.ihlal + ' serious/critical ihlal, ' + rapor.axe.belirsiz +
      ' belirsiz düğüm (elle bakılmalı)'
  );
  const dusen = KODLAR.filter((k) => rapor.results[k].ok === false);
  satirlar.push('Genel: ' + (rapor.ok ? 'OK' : 'FAIL (' + dusen.join(', ') + ')'));
  if (rapor.results.S13.ok === null) {
    satirlar.push('Not: S13 için kanıt defteri verilmedi (--kanit SUNUM_KANIT_<proje>.md).');
  }
  satirlar.push('report.json: ' + raporYolu);
  process.stdout.write(satirlar.join('\n') + '\n');
}

// Beklenmeyen hatanın kısa metni: Playwright "<api>: " öneki, ANSI kodları ve çağrı günlüğü atılır.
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
    process.stderr.write('Girdi hatası: ' + hata.message + '\n' + KULLANIM + '\n');
    return 2;
  }
  if (secenek.yardim) {
    process.stdout.write(KULLANIM + '\n');
    return 0;
  }

  const outDir = secenek.out ? path.resolve(secenek.out) : path.join(process.cwd(), '.feza', 'deck', zamanDamgasi());
  let rapor;
  try {
    rapor = await verifyDeck(secenek.girdi, { kanit: secenek.kanit, outDir });
  } catch (hata) {
    if (hata instanceof DeckInputError) {
      process.stderr.write('Girdi hatası: ' + hata.message + '\n');
    } else if (hata instanceof ToolMissingError) {
      process.stderr.write(hata.message + '\n');
    } else {
      process.stderr.write(
        'Otomatik kontrol çalışmadı: doğrulama tamamlanamadı.\n' +
          'Automated check could not run: verification did not complete.\n' +
          'Ayrıntı / detail: ' + hataOzeti(hata) + '\n'
      );
    }
    return 2;
  }

  if (secenek.json) process.stdout.write(JSON.stringify(rapor, null, 2) + '\n');
  else tabloYaz(rapor, path.join(outDir, 'report.json'));
  return rapor.ok ? 0 : 1;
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
