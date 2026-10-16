/**
 * verify.test.mjs — verify-deck.mjs testleri: her S kodu için bir başarısız fixture,
 * geçen ve rakamsız sunum, THRESHOLDS bloğu, rapor biçimi ve CLI çıkış kodları.
 *
 * Beklentiler tests/sunum/deck/expected.json içindedir:
 *   { "<fixture>.html": { "kanit"?: "<md>", "exit": 0|1, "fail": ["S…"], "null"?: ["S…"], "note"?: "…" } }
 * Her girdi için CLI çalıştırılır (spawnSync) ve şunlar denetlenir: çıkış kodu,
 * report.json'daki ok === false kodlarının kümesi = fail, null listesindeki kodlar ok === null.
 *
 * Çalıştırma: FEZA_SUNUM_DECK_STRICT=1 node --test tests/sunum/deck/verify.test.mjs
 */

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { THRESHOLDS, verifyDeck } from '../../../plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs';
import { tarayiciGerekli } from './yardimci.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(BURASI, 'fixtures');
const VERIFY = resolve(BURASI, '../../../plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs');
const BEKLENEN = JSON.parse(readFileSync(join(BURASI, 'expected.json'), 'utf8'));
const KODLAR = Array.from({ length: 16 }, (_, i) => 'S' + (i + 1));

// fixtures/ altında sunum olmayan HTML'ler: uygulama.html, shoot.mjs'nin (Görev 8)
// ekran görüntüsü aldığı örnek uygulamadır; .slide içermez, verify-deck'e girmez.
const SUNUM_OLMAYAN = new Set(['uygulama.html']);

let tmp;
before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'feza-verify-'));
});
after(() => {
  rmSync(tmp, { recursive: true, force: true });
});

function cliCalistir(args) {
  return spawnSync(process.execPath, [VERIFY, ...args], { encoding: 'utf8', timeout: 180000 });
}

const kodSirasi = (a, b) => Number(a.slice(1)) - Number(b.slice(1));

// Başarısız kodların ayrıntısı; assert mesajında hangi öğenin düştüğünü gösterir.
function dusenOzeti(rapor) {
  return Object.entries(rapor.results)
    .filter(([, s]) => s.ok === false)
    .map(([kod, s]) => kod + ' ' + JSON.stringify(s.value) + ' ' + JSON.stringify(s.detay.slice(0, 3)))
    .join('\n');
}

// --- Plan testleri (Görev 7, Adım 1) ---

test('THRESHOLDS bloğu JSON.parse ile okunur ve dışa aktarımla aynı', () => {
  const kaynak = readFileSync(VERIFY, 'utf8');
  const bas = kaynak.indexOf('// THRESHOLDS-BEGIN');
  const son = kaynak.indexOf('// THRESHOLDS-END');
  assert.ok(bas !== -1 && son > bas, 'THRESHOLDS-BEGIN / THRESHOLDS-END işaretleri yok');
  const blok = kaynak.slice(bas + '// THRESHOLDS-BEGIN'.length, son).trim();
  const m = /^export const THRESHOLDS = (\{.*\});$/s.exec(blok);
  assert.ok(m, 'blok "export const THRESHOLDS = {…};" biçiminde değil: ' + blok);
  const deger = JSON.parse(m[1]);
  assert.deepEqual(deger, {
    S1: 72, S2: 2, S3: 48, S4: 36, S5: 60, S7: 2, S8: 2,
    S9: { normal: 4.5, buyuk: 3 },
    S10: { normal: 7, buyuk: 4.5 },
  });
  assert.deepEqual(deger, JSON.parse(JSON.stringify(THRESHOLDS)));
});

test('fixtures/ içindeki her sunum HTML\'i için expected.json girdisi var', () => {
  const htmller = readdirSync(FIXTURES)
    .filter((ad) => ad.endsWith('.html') && !SUNUM_OLMAYAN.has(ad))
    .sort();
  assert.deepEqual(htmller, Object.keys(BEKLENEN).sort());
  for (const [ad, b] of Object.entries(BEKLENEN)) {
    if (b.kanit) assert.ok(existsSync(join(FIXTURES, b.kanit)), ad + ': kanıt dosyası yok: ' + b.kanit);
    for (const kod of [...b.fail, ...(b.null || [])]) assert.ok(KODLAR.includes(kod), ad + ': bilinmeyen kod ' + kod);
    if (b.fail.length > 1) assert.ok(b.note, ad + ': ikinci düşen kod "note" ile gerekçelendirilmeli');
  }
});

for (const [ad, b] of Object.entries(BEKLENEN)) {
  const ad2 = b.fail.length ? 'FAIL ' + b.fail.join(', ') : 'FAIL yok';
  test(ad + ': çıkış ' + b.exit + ', ' + ad2 + (b.null ? ', null ' + b.null.join(', ') : ''), async (t) => {
    if (!(await tarayiciGerekli(t))) return;
    const out = mkdtempSync(join(tmp, 'rapor-'));
    const args = [join(FIXTURES, ad), '--out', out];
    if (b.kanit) args.push('--kanit', join(FIXTURES, b.kanit));
    const r = cliCalistir(args);
    const cikti = '\n--- stdout ---\n' + r.stdout + '\n--- stderr ---\n' + r.stderr;
    assert.equal(r.status, b.exit, 'çıkış kodu' + cikti);

    const rapor = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    const dusen = Object.entries(rapor.results)
      .filter(([, s]) => s.ok === false)
      .map(([kod]) => kod)
      .sort(kodSirasi);
    assert.deepEqual(dusen, [...b.fail].sort(kodSirasi), 'düşen kodlar\n' + dusenOzeti(rapor));
    for (const kod of b.null || []) assert.equal(rapor.results[kod].ok, null, kod + ' null olmalı');
    assert.equal(rapor.ok, b.fail.length === 0);
  });
}

// --- Ek testler: rapor biçimi ve CLI ---

test('rapor biçimi: alanlar, S1–S16, S10 bilgi, report.json yazılır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const out = join(tmp, 'kutuphane rapor');
  const r = await verifyDeck(join(FIXTURES, 's9.html'), { outDir: out });
  assert.deepEqual(Object.keys(r).sort(), ['axe', 'dosya', 'ok', 'results', 'tarih']);
  assert.equal(r.ok, false);
  assert.equal(r.dosya, join(FIXTURES, 's9.html'));
  assert.ok(!Number.isNaN(Date.parse(r.tarih)));
  assert.deepEqual(Object.keys(r.results), KODLAR);
  for (const [kod, s] of Object.entries(r.results)) {
    assert.deepEqual(Object.keys(s).sort(), ['detay', 'method', 'ok', 'threshold', 'value'], kod);
    assert.ok([true, false, null].includes(s.ok), kod);
    assert.ok(['number', 'string'].includes(typeof s.value), kod);
    assert.equal(s.method, kod === 'S10' ? 'bilgi' : 'otomatik', kod);
    assert.ok(Array.isArray(s.detay), kod);
    for (const d of s.detay) {
      assert.deepEqual(Object.keys(d).sort(), ['deger', 'oge', 'sayfa'], kod);
      assert.equal(typeof d.sayfa, 'number', kod);
    }
  }
  // 48 px #9a9a9a beyaz zeminde 2,8:1: S9 FAIL; S10 bilgi olarak null, asla false değil.
  assert.equal(r.results.S9.ok, false);
  assert.ok(r.results.S9.value < 3 && r.results.S9.value > 2.7, String(r.results.S9.value));
  assert.equal(r.results.S9.detay[0].sayfa, 1);
  assert.equal(r.results.S10.ok, null);
  assert.ok(r.results.S10.value >= 1);
  assert.deepEqual(r.results.S9.threshold, { normal: 4.5, buyuk: 3 });
  assert.equal(typeof r.axe.ihlal, 'number');
  assert.equal(typeof r.axe.belirsiz, 'number');
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')), r);
});

// --- Ölçüm ayrıntıları: opacity (S9), boş data-kanit (S12), tuval ve kırpma (S6), iç içe kutu (S8) ---

test('s9-opaklik: öğenin, atanın ve zeminli grubun opacity değeri S9\'a girer', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await verifyDeck(join(FIXTURES, 's9-opaklik.html'));
  const detay = r.results.S9.detay;
  assert.deepEqual(detay.map((d) => d.oge.split(' ')[0]).sort(), ['p.alt', 'p.alt.soluk', 'p.band'], JSON.stringify(detay));
  for (const d of detay) assert.ok(parseFloat(d.deger) < 3, d.oge + ': ' + d.deger);
  assert.equal(r.results.S10.ok, null);
});

test('s12-bos-kanit: kimliksiz data-kanit rakamı S12\'den gizlemez (defterli ve deftersiz)', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  for (const kanit of [join(FIXTURES, 'kanit-ornek.md'), null]) {
    const r = await verifyDeck(join(FIXTURES, 's12-bos-kanit.html'), { kanit });
    assert.equal(r.results.S12.ok, false);
    assert.deepEqual(r.results.S12.detay.map((d) => d.oge).sort(), ['p.alt.bos', 'p.alt.degersiz', 'p.alt.virgul']);
    // K1 defterde var: defterle S13 geçer, defter yoksa null.
    assert.equal(r.results.S13.ok, kanit ? true : null);
  }
});

test('s4-svg: SVG yazısı ekran matrisiyle ölçülür (preserveAspectRatio, <g transform>, iç içe <svg>)', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const s4 = async (ad) => (await verifyDeck(join(FIXTURES, ad))).results.S4;
  // meet: min(1680 / 800, 280 / 400) = 0,7 → 40 × 0,7 = 28 px (genişlik oranı 84 px sanırdı).
  const oran = await s4('s4-svg-oran.html');
  assert.equal(oran.ok, false);
  assert.equal(oran.value, 28);
  assert.deepEqual(oran.detay.map((d) => [d.oge.split(' ')[0], d.deger]), [
    ['text.eksen.eski', 28],
    ['text.eksen.yeni', 28],
  ]);
  // scale(0.5) içinde 60 → 30 px; grup dışındaki 40 px başlık geçer.
  const grup = await s4('s4-svg-grup.html');
  assert.equal(grup.ok, false);
  assert.deepEqual(grup.detay.map((d) => [d.oge.split(' ')[0], d.deger]), [['text.etiket', 30]]);
  // slice (×2), <g transform="scale(2)"> ve iç içe <svg> (×2 × 2) yazıları 40 px çizilir;
  // en küçük S4 değeri 36 px'lik etiket ve altbilgidir.
  const gecer = await s4('s4-svg-gecer.html');
  assert.equal(gecer.ok, true, JSON.stringify(gecer.detay));
  assert.equal(gecer.value, 36);
  assert.deepEqual(gecer.detay, []);
});

// Yazı tipinden bağımsız: ölçülen kutuların hepsi açık genişlik ve yükseklik taşır.
const TUVAL_SUNUMU = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Tuval ve kırpma örneği</title>
<style>
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#ffffff}
body{font-family:Arial,sans-serif;color:#1d2733}
p{margin:0;font-size:48px;line-height:60px}
.slide{position:relative;width:1920px;height:1080px;background:#ffffff}
.slide.genis{width:2600px}
.slide.uzun{height:1200px}
.mutlak{position:absolute;width:300px;height:60px}
.kutu{overflow:hidden;width:300px;height:100px}
</style>
</head>
<body>
<main>
<section class="slide genis">
  <p class="mutlak sag" style="left:2000px;top:500px">Sağda</p>
</section>
<section class="slide">
  <div class="kutu"><p class="mutlak dis" style="left:100px;top:1000px;height:200px">Kesik</p></div>
  <div class="kutu" style="position:relative"><p class="mutlak ic" style="left:0;top:1000px;height:200px">Gizli</p></div>
  <div class="kutu"><p class="akan" style="height:2000px">Akan</p></div>
</section>
<section class="slide uzun">
  <p class="mutlak" style="left:100px;top:100px">Uzun</p>
</section>
<section class="slide">
  <p class="a" style="position:absolute;left:200px;top:500px;width:900px"><span style="display:inline-block">ye</span> Birinci kutu</p>
  <p class="b" style="position:absolute;left:300px;top:520px;width:900px">İkinci kutu</p>
</section>
</main>
</body>
</html>
`;

test('S6 tuval ve sayfa boyutu, kapsayan blok kırpması; S8 inline-block içeren paragraf', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const sunum = join(mkdtempSync(join(tmp, 'tuval-')), 'sunum.html');
  writeFileSync(sunum, TUVAL_SUNUMU);
  const r = await verifyDeck(sunum);
  const s6 = r.results.S6.detay;
  const ozet = JSON.stringify(s6, null, 1);
  const var6 = (sayfa, oge, deger) => s6.some((d) => d.sayfa === sayfa && d.oge.startsWith(oge) && deger.test(d.deger));
  // Sayfa kendi dikdörtgenine değil 1920 × 1080 tuvale göre ölçülür; boyutu da raporlanır.
  assert.ok(var6(1, 'section.slide.genis', /^sayfa boyutu 2600 × 1080 px/), ozet);
  assert.ok(var6(1, 'p.mutlak.sag', /^sağ 380 px$/), ozet);
  assert.ok(var6(3, 'section.slide.uzun', /^sayfa boyutu 1920 × 1200 px/), ozet);
  assert.ok(!s6.some((d) => (d.sayfa === 2 || d.sayfa === 4) && /sayfa boyutu/.test(d.deger)), ozet);
  // Mutlak öğeyi, kapsayan bloğunun altındaki statik kutu kırpmaz; konumlanmış kutu kırpar.
  assert.ok(var6(2, 'p.mutlak.dis', /^alt 120 px$/), ozet);
  assert.ok(!s6.some((d) => /^p\.(mutlak\.ic|akan)/.test(d.oge)), ozet);
  // S8: inline-block rozet içeren paragraf da karşılaştırılır.
  const s8 = r.results.S8.detay;
  assert.ok(s8.some((d) => d.sayfa === 4 && /^p\.a .* × p\.b /.test(d.oge)), JSON.stringify(s8));
});

test('CLI --json stdout\'a yalnız raporu yazar', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const out = mkdtempSync(join(tmp, 'json-'));
  const r = cliCalistir([join(FIXTURES, 'rakamsiz.html'), '--out', out, '--json']);
  assert.equal(r.status, 0, r.stderr);
  const rapor = JSON.parse(r.stdout);
  assert.deepEqual(rapor, JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')));
  assert.equal(rapor.results.S13.ok, null);
  assert.equal(rapor.results.S12.ok, true);
});

test('boşluk ve Türkçe karakterli yol (sunum, kanıt ve çıktı)', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const dizin = join(mkdtempSync(join(tmp, 'yol-')), 'çalışma klasörü');
  mkdirSync(dizin);
  const sunum = join(dizin, 'sunum ı.html');
  const kanit = join(dizin, 'kanıt dosyası.md');
  copyFileSync(join(FIXTURES, 'gecer.html'), sunum);
  copyFileSync(join(FIXTURES, 'kanit-ornek.md'), kanit);
  const out = join(dizin, 'rapor çıktısı');
  const r = cliCalistir([sunum, '--kanit', kanit, '--out', out]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rapor = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
  assert.equal(rapor.dosya, sunum);
  assert.equal(rapor.ok, true);
  assert.equal(rapor.results.S13.ok, true);
});

test('--out verilmezse rapor <cwd>/.feza/deck/<YYYYMMDD-HHMMSS>/ altına yazılır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const cwd = mkdtempSync(join(tmp, 'cwd-'));
  const r = spawnSync(process.execPath, [VERIFY, join(FIXTURES, 'rakamsiz.html')], {
    cwd,
    encoding: 'utf8',
    timeout: 180000,
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const zamanlar = readdirSync(join(cwd, '.feza', 'deck'));
  assert.equal(zamanlar.length, 1);
  assert.match(zamanlar[0], /^\d{8}-\d{6}$/);
  assert.ok(existsSync(join(cwd, '.feza', 'deck', zamanlar[0], 'report.json')));
});

test('olmayan dosya için CLI 2 döner', () => {
  const r = cliCalistir([join(tmp, 'yok.html'), '--out', join(tmp, 'yok-out')]);
  assert.equal(r.status, 2, r.stderr);
});

test('olmayan ya da defteri bozuk --kanit için CLI 2 döner', () => {
  const sunum = join(FIXTURES, 'gecer.html');
  const yok = cliCalistir([sunum, '--kanit', join(tmp, 'yok.md'), '--out', join(tmp, 'k1')]);
  assert.equal(yok.status, 2, yok.stderr);
  const defterYok = join(tmp, 'defter-yok.md');
  writeFileSync(defterYok, '# SUNUM_KANIT_x\n\nDefter bölümü yok.\n');
  const r1 = cliCalistir([sunum, '--kanit', defterYok, '--out', join(tmp, 'k2')]);
  assert.equal(r1.status, 2, r1.stderr);
  const bozuk = join(tmp, 'bozuk.md');
  writeFileSync(bozuk, '## Kanıt Defteri\n\n```json\n[{ "id": "K1", }\n```\n');
  const r2 = cliCalistir([sunum, '--kanit', bozuk, '--out', join(tmp, 'k3')]);
  assert.equal(r2.status, 2, r2.stderr);
});

test('araç yoksa CLI 2 döner ve "Otomatik kontrol çalışmadı" yazar', () => {
  const bosOnbellek = mkdtempSync(join(tmp, 'bos-onbellek-'));
  const r = spawnSync(process.execPath, [VERIFY, join(FIXTURES, 'gecer.html'), '--out', join(tmp, 'arac-yok')], {
    encoding: 'utf8',
    timeout: 60000,
    env: { ...process.env, FEZA_SUNUM_CACHE: bosOnbellek, FEZA_SUNUM_NO_INSTALL: '1' },
  });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /Otomatik kontrol çalışmadı/);
  assert.ok(!existsSync(join(tmp, 'arac-yok', 'report.json')));
});

test('hatalı argüman için CLI 2 döner', () => {
  assert.equal(cliCalistir([]).status, 2);
  assert.equal(cliCalistir([join(FIXTURES, 'gecer.html'), '--bilinmeyen']).status, 2);
  assert.equal(cliCalistir([join(FIXTURES, 'gecer.html'), '--kanit']).status, 2);
});
