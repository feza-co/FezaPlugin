/**
 * render.test.mjs — render.mjs testleri: PDF, sayfa PNG'leri, gömülü font kontrolü
 * ve CLI çıkış kodları.
 *
 * Çalıştırma: FEZA_SUNUM_DECK_STRICT=1 node --test tests/sunum/deck/render.test.mjs
 */

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RenderInputError,
  embeddedFontStatus,
  pdfPageCount,
  renderDeck,
} from '../../../plugins/feza-sunum/skills/deck/scripts/render.mjs';
import { pngBoyutu, tarayiciGerekli } from './yardimci.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const GECER = join(BURASI, 'fixtures', 'gecer.html');
const RENDER = resolve(BURASI, '../../../plugins/feza-sunum/skills/deck/scripts/render.mjs');

let tmp;
before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'feza-render-'));
});
after(() => {
  rmSync(tmp, { recursive: true, force: true });
});

// GECER'i boşluk ve Türkçe karakter içeren yeni bir dizine kopyalar (İnceleme Odağı 1).
function turkceKopya(ad = 'sunum.html') {
  const dizin = join(mkdtempSync(join(tmp, 'kopya-')), 'çalışma klasörü');
  mkdirSync(dizin);
  const kopya = join(dizin, ad);
  copyFileSync(GECER, kopya);
  return kopya;
}

// Tek sayfalık, fonttan bağımsız küçük bir HTML yazar; `govde` <body> içeriğidir.
function htmlYaz(ad, govde, ekStil = '') {
  const yol = join(tmp, ad);
  writeFileSync(
    yol,
    '<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n<title>Deneme</title>\n' +
      '<style>@page{size:1920px 1080px;margin:0}html,body{margin:0;padding:0;background:#ffffff}' +
      'body{font-family:"Segoe UI",system-ui,sans-serif;color:#1d2733}' +
      '.slide{box-sizing:border-box;width:1920px;height:1080px;padding:96px 120px;font-size:48px}' +
      ekStil +
      '</style>\n</head>\n<body>\n' +
      govde +
      '\n</body>\n</html>\n'
  );
  return yol;
}

function cliCalistir(args) {
  return spawnSync(process.execPath, [RENDER, ...args], { encoding: 'utf8', timeout: 180000 });
}

// --- Plan testleri (Görev 5, Adım 1) ---

test('iki sayfalık PDF ve PNG', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await renderDeck(GECER, { pdf: join(tmp, 'a.pdf'), pngDir: tmp, scale: 0.5 });
  assert.equal(r.pages, 2);
  const pdf = readFileSync(r.pdf);
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal((pdf.toString('latin1').match(/\/MediaBox \[0 0 1440 810\]/g) || []).length, 2);
  assert.equal(r.fontsEmbedded, true);
  assert.deepEqual(pngBoyutu(r.pngs[0]), { w: 960, h: 540 }); // IHDR baytlarından
});

test('boşluk ve Türkçe karakterli yol', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const kopya = turkceKopya();
  const r = await renderDeck(kopya, { pdf: join(dirname(kopya), 'b.pdf') });
  assert.equal(r.pages, 2);
  assert.ok(existsSync(join(dirname(kopya), 'b.pdf')));
});

test('olmayan dosya için CLI 2 döner', () => {
  assert.equal(spawnSync(process.execPath, [RENDER, 'yok.html']).status, 2);
});

// --- Ek testler: renderDeck ---

test('PNG adları sayfa-NN.png; ölçek 1 tam boyut; PDF istenmezse null', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const pngDir = join(tmp, 'tam boyut', 'iç içe');
  const r = await renderDeck(GECER, { pngDir, scale: 1 });
  assert.equal(r.pages, 2);
  assert.equal(r.pdf, null);
  assert.equal(r.fontsEmbedded, null);
  assert.deepEqual(r.pngs.map((p) => basename(p)), ['sayfa-01.png', 'sayfa-02.png']);
  for (const p of r.pngs) {
    assert.equal(dirname(p), resolve(pngDir));
    assert.deepEqual(pngBoyutu(p), { w: 1920, h: 1080 });
  }
});

test('PDF sayfa sayısı .slide sayısıyla aynı ve yol mutlak', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await renderDeck(GECER, { pdf: join(tmp, 'alt dizin', 'c.pdf') });
  assert.equal(r.pdf, resolve(tmp, 'alt dizin', 'c.pdf'));
  assert.equal(r.pdfPages, 2);
  assert.deepEqual(r.pngs, []);
  assert.equal(pdfPageCount(readFileSync(r.pdf)), r.pages);
});

test('hiç .slide yoksa RenderInputError, CLI 2', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const bos = htmlYaz('slidesiz.html', '<main><h1>Başlık</h1><p>Sayfa öğesi yok.</p></main>');
  await assert.rejects(renderDeck(bos, { pdf: join(tmp, 'slidesiz.pdf') }), RenderInputError);
  assert.equal(existsSync(join(tmp, 'slidesiz.pdf')), false);
  const r = cliCalistir([bos]);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /\.slide/);
});

test('gizli .slide beklemeden RenderInputError, CLI 2 ve okunur mesaj', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  for (const [ad, stil] of [
    ['gizli-display.html', 'display:none'],
    ['gizli-visibility.html', 'visibility:hidden'],
  ]) {
    const yol = htmlYaz(
      ad,
      '<main><section class="slide"><h1>Birinci sayfa</h1></section>' +
        `<section class="slide" style="${stil}"><h1>İkinci sayfa</h1></section></main>`
    );
    const pdf = join(tmp, ad + '.pdf');
    const pngDir = join(tmp, ad + '-png');
    await assert.rejects(
      renderDeck(yol, { pdf, pngDir }),
      (hata) => hata instanceof RenderInputError && /gizli/i.test(hata.message) && /2\. sayfa/.test(hata.message),
      stil
    );
    assert.equal(existsSync(pdf), false, stil);
    assert.equal(existsSync(pngDir), false, stil);
    for (const args of [[yol, '--pdf', pdf, '--png', pngDir], [yol, '--pdf', pdf]]) {
      const c = cliCalistir(args);
      assert.equal(c.status, 2, stil + '\n' + c.stderr);
      assert.match(c.stderr, /[Gg]izli \.slide/, stil);
      // Playwright zaman aşımı ve ANSI kodlu çağrı günlüğü kullanıcıya sızmaz.
      assert.doesNotMatch(c.stderr, /Timeout|Call log|\x1b\[/, stil);
    }
  }
});

// PDF'teki görsel nesnelerin (/Subtype /Image) piksel boyutları.
function pdfGorselBoyutlari(pdf) {
  const metin = pdf.toString('latin1');
  const boyutlar = [];
  for (const m of metin.matchAll(/\/Subtype\s*\/Image(?![A-Za-z0-9])/g)) {
    const bas = metin.lastIndexOf('obj', m.index);
    const son = metin.indexOf('stream', m.index);
    const sozluk = metin.slice(bas, son === -1 ? metin.length : son);
    const w = sozluk.match(/\/Width\s+(\d+)/);
    const h = sozluk.match(/\/Height\s+(\d+)/);
    boyutlar.push({ w: w ? Number(w[1]) : null, h: h ? Number(h[1]) : null });
  }
  return boyutlar;
}

test('PDF çözünürlüğü --scale ölçeğinden bağımsız (DPR ile çizilen tuval)', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // Tuvalin arka belleği window.devicePixelRatio ile boyutlanır; PDF'e bu boyutta girer.
  const tuval = htmlYaz(
    'tuval.html',
    '<main><section class="slide"><canvas id="c" style="display:block;width:1600px;height:800px"></canvas>' +
      '</section></main>\n<script>const c=document.getElementById("c");const d=window.devicePixelRatio;' +
      'c.width=1600*d;c.height=800*d;const x=c.getContext("2d");x.fillStyle="#1d2733";' +
      'x.fillRect(0,0,c.width,c.height);</script>'
  );
  const boyutlar = [];
  for (const scale of [0.25, 2]) {
    const pngDir = join(tmp, 'tuval-' + scale);
    const r = await renderDeck(tuval, { pdf: join(pngDir, 'tuval.pdf'), pngDir, scale });
    assert.deepEqual(pngBoyutu(r.pngs[0]), { w: 1920 * scale, h: 1080 * scale }, String(scale));
    boyutlar.push(pdfGorselBoyutlari(readFileSync(r.pdf)));
  }
  assert.deepEqual(boyutlar[0], [{ w: 1600, h: 800 }]);
  assert.deepEqual(boyutlar[1], boyutlar[0]);
});

test('geçersiz ölçek ve girdi tarayıcı açılmadan RenderInputError', async () => {
  for (const scale of [0.1, 2.5, 0, -1, Number.NaN, '0.5', null]) {
    await assert.rejects(renderDeck(GECER, { scale }), RenderInputError, String(scale));
  }
  await assert.rejects(renderDeck(join(tmp, 'yok.html')), RenderInputError);
  await assert.rejects(renderDeck(tmp), RenderInputError);
  await assert.rejects(renderDeck(''), RenderInputError);
});

// --- Ek testler: gömülü font ve sayfa sayımı (PDF baytları) ---

function pdfMetni(...nesneler) {
  return Buffer.from(
    '%PDF-1.4\n' + nesneler.map((g, i) => `${i + 1} 0 obj\n${g}\nendobj\n`).join('') + '%%EOF\n',
    'latin1'
  );
}

test('embeddedFontStatus: tanımlayıcı başına font dosyası', () => {
  const tamam = pdfMetni(
    '<</Type /FontDescriptor /FontName /AAAAAA+SegoeUI /FontFile2 3 0 R>>',
    '<</Type/FontDescriptor/FontName/BAAAAA+Ornek/FontFile3 4 0 R>>',
    '<</Type /FontDescriptor /FontName /CAAAAA+Tip1 /FontFile 5 0 R>>'
  );
  assert.equal(embeddedFontStatus(tamam), true);
  assert.equal(embeddedFontStatus(new Uint8Array(tamam)), true);

  const eksik = pdfMetni(
    '<</Type /FontDescriptor /FontName /AAAAAA+SegoeUI /FontFile2 3 0 R>>',
    '<</Type /FontDescriptor /FontName /Arial>>'
  );
  assert.equal(embeddedFontStatus(eksik), false);
});

test('embeddedFontStatus: Type3 fontun tanımlayıcısı dosya gerektirmez', () => {
  // Chromium renkli emoji gibi glifleri Type3 font olarak çizer; tanımlayıcısında
  // FontFile yoktur ama glifler PDF'in içindedir.
  const pdf = pdfMetni(
    '<</Type /FontDescriptor /FontName /AAAAAA+SegoeUI /FontFile2 3 0 R>>',
    '<</Type /FontDescriptor /FontName /BAAAAA+SegoeUIEmoji /Flags 4>>',
    '<</Type /Font /Subtype /Type3 /Resources <</XObject <</X 9 0 R>>>> /FontDescriptor 2 0 R /Widths [1]>>'
  );
  assert.equal(embeddedFontStatus(pdf), true);
  const ekEksik = pdfMetni(
    '<</Type /FontDescriptor /FontName /AAAAAA+SegoeUI>>',
    '<</Type /FontDescriptor /FontName /BAAAAA+SegoeUIEmoji /Flags 4>>',
    '<</Type /Font /Subtype /Type3 /FontDescriptor 2 0 R>>'
  );
  assert.equal(embeddedFontStatus(ekEksik), false);
});

test('embeddedFontStatus: nesne akışı ya da tanımlayıcı yoksa null', () => {
  const akisli = pdfMetni(
    '<</Type /ObjStm /N 3 /First 20 /Filter /FlateDecode /Length 1>>',
    '<</Type /FontDescriptor /FontName /AAAAAA+SegoeUI /FontFile2 3 0 R>>'
  );
  assert.equal(embeddedFontStatus(akisli), null);
  assert.equal(embeddedFontStatus(pdfMetni('<</Type /Catalog /Pages 2 0 R>>')), null);
});

test('pdfPageCount: /Type /Page sayılır, /Pages sayılmaz', () => {
  const pdf = pdfMetni(
    '<</Type /Pages /Kids [2 0 R 3 0 R 4 0 R] /Count 3>>',
    '<</Type /Page /Parent 1 0 R /MediaBox [0 0 1440 810]>>',
    '<</Type/Page/Parent 1 0 R>>',
    '<</Parent 1 0 R /Type\n/Page>>'
  );
  assert.equal(pdfPageCount(pdf), 3);
  assert.equal(pdfPageCount(pdfMetni('<</Type /Catalog>>')), 0);
});

// --- Ek testler: CLI ---

test('CLI: PDF ve PNG, JSON çıktı; boşluklu ve Türkçe yol', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const kopya = turkceKopya('SUNUM_işarama.html');
  const dizin = dirname(kopya);
  const pdf = join(dizin, 'SUNUM_işarama.pdf');
  const png = join(dizin, '.feza', 'deck', 'görüntüler');
  const r = cliCalistir([kopya, '--pdf', pdf, '--png', png, '--scale', '0.25']);
  assert.equal(r.status, 0, r.stderr);
  const sonuc = JSON.parse(r.stdout);
  assert.equal(sonuc.pages, 2);
  assert.equal(sonuc.pdf, pdf);
  assert.equal(sonuc.fontsEmbedded, true);
  assert.equal(sonuc.pngs.length, 2);
  assert.ok(existsSync(pdf));
  assert.deepEqual(pngBoyutu(join(png, 'sayfa-02.png')), { w: 480, h: 270 });
});

test('CLI: PDF sayfa sayısı .slide sayısından farklıysa 1', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // Tek .slide iki sayfa boyunda: PDF 2 sayfa olur.
  const uzun = htmlYaz(
    'uzun.html',
    '<main><section class="slide uzun"><h1>Uzun sayfa</h1><p>Bu sayfa tuvalden uzundur.</p></section></main>',
    '.slide.uzun{height:2160px}'
  );
  const pdf = join(tmp, 'uzun.pdf');
  const r = await renderDeck(uzun, { pdf });
  assert.equal(r.pages, 1);
  assert.equal(r.pdfPages, 2);
  const c = cliCalistir([uzun, '--pdf', pdf]);
  assert.equal(c.status, 1, c.stderr);
  assert.match(c.stderr, /sayfa/i);
});

test('CLI: geçersiz ölçek, eksik değer, bilinmeyen bayrak ve klasör girdisi 2', () => {
  for (const args of [
    [GECER, '--scale', '3'],
    [GECER, '--scale', '0.2'],
    [GECER, '--scale', 'yarım'],
    [GECER, '--scale'],
    [GECER, '--pdf'],
    [GECER, '--png', '--pdf', 'x.pdf'],
    [GECER, '--bilinmeyen'],
    [GECER, GECER],
    [],
    [tmp],
  ]) {
    const r = cliCalistir(args);
    assert.equal(r.status, 2, args.join(' ') + '\n' + r.stderr);
    assert.ok(r.stderr.length > 0, args.join(' '));
  }
});
