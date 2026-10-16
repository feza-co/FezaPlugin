/**
 * profile.test.mjs — profile.mjs testleri: HTML ve PDF referans sunumdan stil profili
 * (sayfa, tuval, yazı boyutları, kelime, font, renk), yazılan dosyalar ve CLI çıkış kodları.
 *
 * Çalıştırma: FEZA_SUNUM_DECK_STRICT=1 node --test tests/sunum/deck/profile.test.mjs
 */

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ProfileInputError,
  profileReference,
  renkleriTopla,
  yaziOzeti,
} from '../../../plugins/feza-sunum/skills/deck/scripts/profile.mjs';
import { renderDeck } from '../../../plugins/feza-sunum/skills/deck/scripts/render.mjs';
import { pikselRengi, pngBoyutu, tarayiciGerekli } from './yardimci.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const GECER = join(BURASI, 'fixtures', 'gecer.html');
const PROFILE = resolve(BURASI, '../../../plugins/feza-sunum/skills/deck/scripts/profile.mjs');

let tmp;
before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'feza-profil-'));
});
after(() => {
  rmSync(tmp, { recursive: true, force: true });
});

function cliCalistir(args) {
  return spawnSync(process.execPath, [PROFILE, ...args], { encoding: 'utf8', timeout: 180000 });
}

// Profilin genel biçimini denetler (her iki tür için ortak).
function bicimiDenetle(p, outDir) {
  assert.equal(typeof p.kaynak, 'string');
  assert.equal(p.kelime_sayfa.length, p.sayfa);
  for (const k of p.kelime_sayfa) assert.ok(Number.isInteger(k) && k >= 0);
  for (let i = 1; i < p.yazi.length; i++) assert.ok(p.yazi[i - 1].px > p.yazi[i].px, 'px azalan sırada');
  for (const y of p.yazi) assert.ok(Number.isInteger(y.px) && y.kelime > 0);
  assert.ok(p.renkler.length > 0 && p.renkler.length <= 8);
  let toplam = 0;
  for (const r of p.renkler) {
    assert.match(r.hex, /^#[0-9a-f]{6}$/);
    assert.ok(r.pay > 0 && r.pay <= 1);
    toplam += r.pay;
  }
  // pay 4 basamağa yuvarlanır; toplam en fazla yuvarlama payı kadar 1'i aşabilir.
  assert.ok(toplam <= 1.001);
  for (let i = 1; i < p.renkler.length; i++) assert.ok(p.renkler[i - 1].pay >= p.renkler[i].pay);
  // Dosyalar: profil.json dönen değerle aynı; sayfa başına bir PNG.
  assert.deepEqual(JSON.parse(readFileSync(join(outDir, 'profil.json'), 'utf8')), p);
  for (let i = 1; i <= p.sayfa; i++) {
    const png = join(outDir, 'sayfa-' + String(i).padStart(2, '0') + '.png');
    assert.ok(existsSync(png), png);
  }
}

// --- Plan testleri (Görev 9, Adım 1) ---

test('HTML referansı ölçülür', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const p = await profileReference(GECER, { outDir: tmp });
  assert.equal(p.tur, 'html'); assert.equal(p.sayfa, 2);
  assert.deepEqual(p.tuval, { w: 1920, h: 1080 });
  assert.ok(p.yazi.some(y => y.px === 72) && p.yazi.some(y => y.px === 48));
  assert.ok(p.renkler.length > 0 && p.fontlar.length > 0);
});

test('PDF referansı ölçülür', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const { pdf } = await renderDeck(GECER, { pdf: join(tmp, 'ref.pdf') });
  const p = await profileReference(pdf, { outDir: join(tmp, 'pdf') });
  assert.equal(p.tur, 'pdf'); assert.equal(p.sayfa, 2);
  assert.deepEqual(p.tuval, { w: 1920, h: 1080 });
  assert.ok(p.yazi.some(y => Math.abs(y.px - 72) <= 1));
});

test('pptx için CLI 2 döner', () => {
  assert.equal(spawnSync(process.execPath, [PROFILE, 'a.pptx', '--out', tmp]).status, 2);
});

// --- Ek testler: profil içeriği ve dosyalar ---

test('HTML profili: biçim, dosyalar, sayfa başına kelime ve baskın renk', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const outDir = join(tmp, 'html ayrıntı');
  const p = await profileReference(GECER, { outDir });
  bicimiDenetle(p, outDir);
  assert.equal(p.kaynak, resolve(GECER));
  // gecer.html: aside.notes sayılmaz; "▸" harf ya da rakam içermediği için kelime değildir.
  assert.deepEqual(p.kelime_sayfa, [21, 25]);
  for (const px of [120, 72, 48, 36]) assert.ok(p.yazi.some((y) => y.px === px), String(px));
  assert.equal(p.yazi[0].px, 120);
  assert.match(p.fontlar[0], /Segoe UI/);
  // Zemin beyazdır ve en büyük paya sahiptir; marka turuncusu (#ff671e) şeritte görünür.
  assert.equal(p.renkler[0].hex, '#ffffff');
  assert.ok(p.renkler[0].pay > 0.5);
  for (let i = 1; i <= 2; i++) {
    assert.deepEqual(pngBoyutu(join(outDir, `sayfa-0${i}.png`)), { w: 1920, h: 1080 });
  }
});

test('PDF profili: biçim, 1920 genişlikte PNG, HTML profiliyle tutarlı', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const { pdf } = await renderDeck(GECER, { pdf: join(tmp, 'tutarlilik.pdf') });
  const outDir = join(tmp, 'pdf ayrıntı');
  const p = await profileReference(pdf, { outDir });
  bicimiDenetle(p, outDir);
  assert.equal(p.kaynak, resolve(pdf));
  for (let i = 1; i <= 2; i++) {
    assert.deepEqual(pngBoyutu(join(outDir, `sayfa-0${i}.png`)), { w: 1920, h: 1080 });
  }
  for (const px of [120, 72, 48, 36]) assert.ok(p.yazi.some((y) => Math.abs(y.px - px) <= 1), String(px));
  assert.ok(p.fontlar.length > 0);
  assert.equal(p.renkler[0].hex, '#ffffff');
  // Aynı sunumun HTML profiliyle sayfa başına kelime en fazla 2 farklıdır.
  const h = await profileReference(GECER, { outDir: join(tmp, 'html karşılaştırma') });
  for (let i = 0; i < 2; i++) {
    assert.ok(Math.abs(p.kelime_sayfa[i] - h.kelime_sayfa[i]) <= 2, `${p.kelime_sayfa} / ${h.kelime_sayfa}`);
  }
});

test('boşluk ve Türkçe karakterli yollar (HTML ve PDF)', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const dizin = join(mkdtempSync(join(tmp, 'kopya-')), 'çalışma klasörü');
  mkdirSync(dizin);
  const kopya = join(dizin, 'referans sunum.html');
  copyFileSync(GECER, kopya);
  const h = await profileReference(kopya, { outDir: join(dizin, 'çıktı', 'html') });
  assert.equal(h.sayfa, 2);
  assert.ok(existsSync(join(dizin, 'çıktı', 'html', 'profil.json')));
  const { pdf } = await renderDeck(kopya, { pdf: join(dizin, 'referans şablon.pdf') });
  const p = await profileReference(pdf, { outDir: join(dizin, 'çıktı', 'pdf') });
  assert.equal(p.sayfa, 2);
  assert.ok(existsSync(join(dizin, 'çıktı', 'pdf', 'sayfa-02.png')));
});

test('.slide yoksa bütün belge tek sayfa sayılır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const yol = join(tmp, 'slidesiz.html');
  writeFileSync(
    yol,
    '<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n<title>Düz belge</title>\n' +
      '<style>html,body{margin:0;background:#ffffff;color:#1d2733;font-family:Arial,sans-serif}' +
      'h1{margin:0;font-size:64px}p{margin:0;font-size:32px}</style>\n</head>\n<body>\n' +
      '<h1>Düz belge</h1>\n<p>Bu belgede sayfa öğesi yok.</p>\n</body>\n</html>\n'
  );
  const outDir = join(tmp, 'slidesiz');
  const p = await profileReference(yol, { outDir });
  assert.equal(p.tur, 'html');
  assert.equal(p.sayfa, 1);
  assert.deepEqual(p.tuval, { w: 1920, h: 1080 });
  assert.deepEqual(p.kelime_sayfa, [7]);
  assert.deepEqual(p.yazi, [{ px: 64, kelime: 2 }, { px: 32, kelime: 5 }]);
  assert.ok(existsSync(join(outDir, 'sayfa-01.png')));
});

// Fonttan bağımsız küçük bir HTML yazar; `govde` <body> içeriğidir, `ekStil` ortak
// stilin sonuna eklenir (üstüne yazar).
function sayfaYaz(ad, govde, ekStil = '') {
  const yol = join(tmp, ad);
  writeFileSync(
    yol,
    '<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n<title>Deneme</title>\n' +
      '<style>@page{size:1920px 1080px;margin:0}html,body{margin:0;padding:0;background:#ffffff}' +
      'body{font-family:Arial,sans-serif;color:#1d2733}p{margin:0}' +
      '.slide{box-sizing:border-box;width:1920px;height:1080px;padding:96px 120px;font-size:48px}' +
      'aside.notes{display:none}' +
      ekStil +
      '</style>\n</head>\n<body>\n' +
      govde +
      '\n</body>\n</html>\n'
  );
  return yol;
}

test('SVG metni viewBox ölçeğiyle; gizli metin ve konuşma notu sayılmaz', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const yol = sayfaYaz(
    'svg.html',
    '<section class="slide">' +
      '<p>Üç kelimelik gövde</p>' +
      '<p style="visibility:hidden">gizli metin sayılmaz</p>' +
      // viewBox genişliği 960, çizim genişliği 1440: 24 × 1,5 = 36 px.
      '<svg viewBox="0 0 960 300" width="1440" height="450" role="img" aria-label="Grafik">' +
      '<text x="10" y="100" font-size="24">grafik <tspan>yazısı</tspan></text></svg>' +
      '<aside class="notes">Bu not hiçbir sayıma girmez.</aside>' +
      '</section>'
  );
  const p = await profileReference(yol, { outDir: join(tmp, 'svg') });
  assert.equal(p.sayfa, 1);
  assert.deepEqual(p.kelime_sayfa, [5]);
  assert.deepEqual(p.yazi, [{ px: 48, kelime: 3 }, { px: 36, kelime: 2 }]);
});

test('SVG metni ekran ölçeğiyle: preserveAspectRatio ve <g transform> dahil', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const yol = sayfaYaz(
    'svg-olcek.html',
    '<section class="slide">' +
      // Kutu 1680 × 400, viewBox 800 × 400: "meet" küçük oranı (1) seçer; 36 × 1 = 36 px.
      '<svg viewBox="0 0 800 400" style="display:block;width:1680px;height:400px" role="img" aria-label="Geniş grafik">' +
      '<text x="10" y="100" font-size="36">geniş kutu</text></svg>' +
      // viewBox ölçeği 0,5 ve <g> ölçeği 0,5: 160 × 0,25 = 40 px.
      '<svg viewBox="0 0 800 400" width="400" height="200" role="img" aria-label="İç içe grafik">' +
      '<g transform="scale(0.5)"><text x="10" y="200" font-size="160">yarım ölçek</text></g></svg>' +
      '</section>'
  );
  const p = await profileReference(yol, { outDir: join(tmp, 'svg-olcek') });
  assert.deepEqual(p.yazi, [{ px: 40, kelime: 2 }, { px: 36, kelime: 2 }]);
});

test('ölçeklenen sunum (transform, scale, zoom; sıfır boyutlu ölçekleyici): px tuval koordinatında', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // 1280 × 720 sahne 1,5 kat büyütülür: 1920 × 1080 tuvalde başlık 72, gövde 48 px.
  const ek = '.slide{width:1280px;height:720px;padding:64px 80px;font-size:32px}h1{margin:0;font-size:48px}';
  const govde =
    '<div class="deck"><section class="slide"><h1>Ölçekli başlık</h1>' +
    // Satır içi öğede transform uygulanmaz; yazı 48 px kalır.
    '<p>Dört kelimelik <span style="transform:scale(2)">gövde</span> metni</p></section></div>';
  for (const [ad, deck] of [
    ['transform', '.deck{transform:scale(1.5);transform-origin:0 0}'],
    ['zoom', '.deck{zoom:1.5}'],
    ['scale', '.deck{scale:1.5;transform-origin:0 0}'],
    // Yerleşim boyutu 0 × 0 olan ölçekleyici (mutlak konumlu sayfalar): ölçek kutudan okunamaz.
    [
      'sifir-kutu',
      '.deck{position:absolute;top:0;left:0;transform:scale(1.5);transform-origin:0 0}' +
        '.slide{position:absolute;top:0;left:0}',
    ],
  ]) {
    const outDir = join(tmp, 'olcekli-' + ad);
    const p = await profileReference(sayfaYaz('olcekli-' + ad + '.html', govde, ek + deck), { outDir });
    assert.deepEqual(p.tuval, { w: 1920, h: 1080 }, ad);
    assert.deepEqual(p.yazi, [{ px: 72, kelime: 2 }, { px: 48, kelime: 4 }], ad);
    assert.deepEqual(p.kelime_sayfa, [6], ad);
    assert.deepEqual(pngBoyutu(join(outDir, 'sayfa-01.png')), { w: 1920, h: 1080 }, ad);
  }
});

test('satır içi işaretlemeyle bölünen kelime bir kez sayılır (S5 ile aynı tanım)', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const yol = sayfaYaz(
    'bolunen.html',
    '<section class="slide">' +
      // Rakamdan sonraki Türkçe ek, data-kanit öğesinin dışında kalır: 5 kelime.
      '<p>Kayıp <b data-kanit="K1">%44</b>\'lük düşüş, <span data-kanit="K2">2026</span>\'da hedef.</p>' +
      // <br>, ayrı liste öğeleri ve yalnız boşluk içeren düğüm kelimeyi böler: 2 + 2 + 2.
      '<p>bir<br>iki</p><ul><li>üç</li><li>dört</li></ul><p><b>beş</b> <b>altı</b></p>' +
      '<aside class="notes" style="display:block">Görünür not sayılmaz.</aside>' +
      '</section>'
  );
  const p = await profileReference(yol, { outDir: join(tmp, 'bolunen') });
  assert.deepEqual(p.kelime_sayfa, [11]);
  assert.deepEqual(p.yazi, [{ px: 48, kelime: 11 }]);
});

test('gizli .slide tek tek gösterilerek ölçülür (etkin sayfa deseni)', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const yol = sayfaYaz(
    'etkin.html',
    '<section class="slide s1 active"><p>Birinci sayfa</p></section>' +
      '<section class="slide s2"><p>İkinci sayfa metni</p></section>' +
      '<section class="slide s3" style="visibility:hidden"><p>Üçüncü sayfanın kısa metni</p></section>',
    '.slide{display:none}.slide.active{display:flex;flex-direction:column}' +
      '.s1{background:#ffffff}.s2{background:#0b1f4b;color:#ffffff}.s3{background:#ffe600}'
  );
  const outDir = join(tmp, 'etkin');
  const p = await profileReference(yol, { outDir });
  assert.equal(p.sayfa, 3);
  assert.deepEqual(p.tuval, { w: 1920, h: 1080 });
  assert.deepEqual(p.kelime_sayfa, [2, 3, 4]);
  assert.deepEqual(p.yazi, [{ px: 48, kelime: 9 }]);
  for (let i = 1; i <= 3; i++) {
    assert.deepEqual(pngBoyutu(join(outDir, `sayfa-0${i}.png`)), { w: 1920, h: 1080 });
  }
  assert.deepEqual(await pikselRengi(join(outDir, 'sayfa-02.png'), 5, 5), [11, 31, 75]);
  assert.deepEqual(await pikselRengi(join(outDir, 'sayfa-03.png'), 5, 5), [255, 230, 0]);
});

test('üst üste duran sayfalar: ölçülen dışındakiler gizlenir', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // Etkin sayfa DOM'da sondadır ve öbürünün üstünde çizilir. Etkin olmayan sayfa
  // visibility ile, opacity ile ya da hiç gizlenmez (yalnız z-index ile altta kalır).
  for (const [ad, gizle] of [
    ['visibility', '.slide{visibility:hidden}.slide.active{visibility:visible}'],
    ['opacity', '.slide{opacity:0}.slide.active{opacity:1}'],
    ['z-index', '.slide.active{z-index:2}'],
  ]) {
    const yol = sayfaYaz(
      'yigin-' + ad + '.html',
      '<section class="slide s1"><p>Alttaki sayfa</p></section>' +
        '<section class="slide s2 active"><p>Üstteki etkin sayfa</p></section>',
      '.slide{position:absolute;top:0;left:0}' + gizle +
        '.s1{background:#0b1f4b;color:#ffffff}.s2{background:#ffe600}'
    );
    const outDir = join(tmp, 'yigin-' + ad);
    const p = await profileReference(yol, { outDir });
    assert.equal(p.sayfa, 2, ad);
    assert.deepEqual(p.kelime_sayfa, [2, 3], ad);
    assert.deepEqual(await pikselRengi(join(outDir, 'sayfa-01.png'), 5, 5), [11, 31, 75], ad);
    assert.deepEqual(await pikselRengi(join(outDir, 'sayfa-02.png'), 5, 5), [255, 230, 0], ad);
    // Zeminler yarı yarıya: lacivert ve sarı ilk iki renktir.
    assert.deepEqual(p.renkler.slice(0, 2).map((r) => r.hex).sort(), ['#0b1f4b', '#ffe600'], ad);
  }
});

test('foreignObject içindeki HTML metni SVG ölçeğiyle', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // viewBox 400, çizim 800 genişlik: 2 kat; içindeki 12 px yazı 24 px çizilir.
  const yol = sayfaYaz(
    'foreign.html',
    '<section class="slide"><p>Gövde metni</p>' +
      '<svg viewBox="0 0 400 100" width="800" height="200" role="img" aria-label="Grafik">' +
      '<foreignObject x="0" y="0" width="400" height="100">' +
      '<p xmlns="http://www.w3.org/1999/xhtml" style="font-size:12px">yabancı nesne yazısı</p>' +
      '</foreignObject></svg></section>'
  );
  const p = await profileReference(yol, { outDir: join(tmp, 'foreign') });
  assert.deepEqual(p.yazi, [{ px: 48, kelime: 2 }, { px: 24, kelime: 3 }]);
});

test('hiçbir .slide gösterilemezse ProfileInputError ve CLI 2; çıktı dizini oluşmaz', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const yol = sayfaYaz(
    'gizli.html',
    '<div class="deck"><section class="slide"><p>Birinci sayfa</p></section>' +
      '<section class="slide"><p>İkinci sayfa</p></section></div>',
    '.deck{display:none}'
  );
  const outDir = join(tmp, 'gizli');
  await assert.rejects(
    profileReference(yol, { outDir }),
    (hata) => hata instanceof ProfileInputError && /gösterilemedi/.test(hata.message)
  );
  assert.equal(existsSync(outDir), false);
  const c = cliCalistir([yol, '--out', outDir]);
  assert.equal(c.status, 2, c.stderr);
  assert.match(c.stderr, /gösterilemedi/);
});

test('aynı çıktı dizininde önceki çalıştırmadan kalan fazla sayfa PNG\'leri silinir', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const outDir = join(tmp, 'tekrar');
  mkdirSync(outDir, { recursive: true });
  for (const ad of ['sayfa-03.png', 'sayfa-12.png', 'baska.png', 'sayfa-xx.png']) {
    writeFileSync(join(outDir, ad), 'eski');
  }
  const p = await profileReference(GECER, { outDir });
  assert.equal(p.sayfa, 2);
  assert.deepEqual(pngBoyutu(join(outDir, 'sayfa-02.png')), { w: 1920, h: 1080 });
  assert.equal(existsSync(join(outDir, 'sayfa-03.png')), false);
  assert.equal(existsSync(join(outDir, 'sayfa-12.png')), false);
  assert.ok(existsSync(join(outDir, 'baska.png')));
  assert.ok(existsSync(join(outDir, 'sayfa-xx.png')));
});

// --- Ek testler: girdi hataları (tarayıcı gerekmez) ---

test('desteklenmeyen uzantı, olmayan dosya ve PDF olmayan .pdf için ProfileInputError', async () => {
  await assert.rejects(
    profileReference(join(tmp, 'a.pptx'), { outDir: tmp }),
    (hata) => hata instanceof ProfileInputError && hata.message.includes("PPTX'i PDF olarak dışa aktarın")
  );
  await assert.rejects(profileReference(join(tmp, 'a.docx'), { outDir: tmp }), ProfileInputError);
  await assert.rejects(profileReference(join(tmp, 'yok.pdf'), { outDir: tmp }), ProfileInputError);
  await assert.rejects(profileReference(join(tmp, 'yok.html'), { outDir: tmp }), ProfileInputError);
  await assert.rejects(profileReference(tmp, { outDir: tmp }), ProfileInputError);
  const sahte = join(tmp, 'sahte.pdf');
  writeFileSync(sahte, 'PDF değil\n');
  await assert.rejects(profileReference(sahte, { outDir: tmp }), ProfileInputError);
  await assert.rejects(profileReference(GECER, {}), ProfileInputError);
});

test('CLI: pptx mesajı, eksik --out, bilinmeyen bayrak ve okunamayan dosya 2', () => {
  const r = cliCalistir(['sunum.pptx', '--out', tmp]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /PPTX'i PDF olarak dışa aktarın/);
  const sahte = join(tmp, 'bozuk.pdf');
  writeFileSync(sahte, 'PDF değil\n');
  for (const args of [
    [GECER],
    [GECER, '--out'],
    [GECER, '--out', tmp, '--bilinmeyen'],
    [GECER, GECER, '--out', tmp],
    ['--out', tmp],
    [join(tmp, 'yok.pdf'), '--out', tmp],
    [sahte, '--out', tmp],
    ['notlar.txt', '--out', tmp],
  ]) {
    const c = cliCalistir(args);
    assert.equal(c.status, 2, args.join(' ') + '\n' + c.stderr);
    assert.ok(c.stderr.length > 0, args.join(' '));
  }
});

test('CLI: araç yoksa (boş önbellek, kurulum kapalı) 2 ve iki dilli mesaj', () => {
  const bosOnbellek = mkdtempSync(join(tmp, 'bos-onbellek-'));
  const pdf = join(tmp, 'kucuk.pdf');
  writeFileSync(pdf, '%PDF-1.4\n%%EOF\n');
  const env = { ...process.env, FEZA_SUNUM_CACHE: bosOnbellek, FEZA_SUNUM_NO_INSTALL: '1' };
  for (const girdi of [pdf, GECER]) {
    const c = spawnSync(process.execPath, [PROFILE, girdi, '--out', join(tmp, 'aracsiz')], {
      encoding: 'utf8',
      timeout: 60000,
      env,
    });
    assert.equal(c.status, 2, girdi + '\n' + c.stderr);
    assert.match(c.stderr, /bulunamadı/);
    assert.match(c.stderr, /not found/);
  }
  assert.equal(existsSync(join(tmp, 'aracsiz')), false);
});

test('CLI: HTML referansı için 0 ve JSON çıktı', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const outDir = join(tmp, 'cli çıktı');
  const r = cliCalistir([GECER, '--out', outDir]);
  assert.equal(r.status, 0, r.stderr);
  const p = JSON.parse(r.stdout);
  assert.equal(p.tur, 'html');
  assert.equal(p.sayfa, 2);
  assert.deepEqual(JSON.parse(readFileSync(join(outDir, 'profil.json'), 'utf8')), p);
});

test('CLI: bozuk PDF tarayıcıda okunamazsa 2', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // Başlığı doğru ama gövdesi bozuk PDF: pdf.js açamaz.
  const bozuk = join(tmp, 'yarim.pdf');
  writeFileSync(bozuk, '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n');
  const c = cliCalistir([bozuk, '--out', join(tmp, 'yarim')]);
  assert.equal(c.status, 2, c.stderr);
  assert.match(c.stderr, /PDF bozuk/);
});

// --- Ek testler: saf yardımcılar ---

test('yaziOzeti: aynı boyut birleşir, kelimesiz boyut düşer, px azalan sırada', () => {
  const ozet = yaziOzeti([
    { px: 48, metin: 'iki kelime' },
    { px: 72, metin: 'Başlık burada' },
    { px: 48, metin: '%44 pay' },
    { px: 36, metin: '▸ — ' },
    { px: 36, metin: '' },
  ]);
  assert.deepEqual(ozet, [{ px: 72, kelime: 2 }, { px: 48, kelime: 4 }]);
});

test('renkleriTopla: 16 katına nicemlenir, en sık 8 kova, ortalama hex ve pay', () => {
  // Kova: [anahtar, adet, toplamR, toplamG, toplamB]; anahtar = (r>>4)<<8 | (g>>4)<<4 | (b>>4).
  const kova = (r, g, b, adet) => [((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4), adet, r * adet, g * adet, b * adet];
  const sayfa1 = { toplam: 100, kovalar: [kova(255, 255, 255, 60), kova(255, 103, 30, 30), kova(29, 39, 51, 10)] };
  const sayfa2 = { toplam: 100, kovalar: [kova(255, 255, 255, 50), kova(250, 250, 250, 30), kova(29, 39, 51, 20)] };
  const renkler = renkleriTopla([sayfa1, sayfa2]);
  // 250 ve 255 aynı kovadadır (240–255): ortalama round((255×110 + 250×30) / 140) = 254.
  assert.deepEqual(renkler[0], { hex: '#fefefe', pay: 0.7 });
  assert.deepEqual(renkler[1], { hex: '#1d2733', pay: 0.15 });
  assert.deepEqual(renkler[2], { hex: '#ff671e', pay: 0.15 });
  const cok = { toplam: 12, kovalar: Array.from({ length: 12 }, (_, i) => kova(i * 16, 0, 0, 1)) };
  assert.equal(renkleriTopla([cok]).length, 8);
});
