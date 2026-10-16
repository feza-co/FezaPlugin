/**
 * palette.test.mjs — palette.mjs (marka paleti) testleri.
 *
 * Kullanım:
 *   node --test tests/sunum/deck/palette.test.mjs
 *
 * Tarayıcı gerekmez; yalnız Node standart modülleri kullanılır.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  parseHex,
  contrastRatio,
  toOklch,
  fromOklch,
  darkenToContrast,
  derivePalette,
} from '../../../plugins/feza-sunum/skills/deck/scripts/palette.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..', '..');
const PALETTE = path.join(ROOT, 'plugins', 'feza-sunum', 'skills', 'deck', 'scripts', 'palette.mjs');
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

function cli(args, betik = PALETTE) {
  return spawnSync(process.execPath, [betik, ...args], { encoding: 'utf8' });
}

// İki ton arasındaki en kısa açı farkı (derece).
function tonFarki(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

// ---------------------------------------------------------------------------
// Plan testleri (Görev 4, Adım 1)
// ---------------------------------------------------------------------------

test('Grid Up renkleri ölçülen kontrastı verir', () => {
  assert.ok(Math.abs(contrastRatio('#1d2733', '#ffffff') - 15.11) < 0.01);
  assert.ok(Math.abs(contrastRatio('#c64c12', '#ffffff') - 4.73) < 0.01);
  assert.ok(Math.abs(contrastRatio('#5a6878', '#ffffff') - 5.70) < 0.01);
});

test('OKLCH gidiş-dönüş', () => {
  assert.equal(fromOklch(toOklch('#c64c12')), '#c64c12');
});

test('parlak turuncu: dekor korunur, metin tonu en az koyulaştırılır', () => {
  const { tokens } = derivePalette({ brand: '#ff671e' });
  assert.equal(tokens['vurgu-dekor'], '#ff671e');
  const k = contrastRatio(tokens['vurgu-metin'], '#ffffff');
  assert.ok(k >= 4.5 && k < 4.75);
  assert.ok(Math.abs(toOklch(tokens['vurgu-metin']).h - toOklch('#ff671e').h) <= 3);
});

test('koyu marka rengi değişmez', () => {
  const { tokens } = derivePalette({ brand: '#0b1f4b' });
  assert.equal(tokens['vurgu-metin'], '#0b1f4b');
  assert.equal(tokens['vurgu-uzeri'], '#ffffff');
});

test('açık sarı ve gri sonlanır ve AA sağlar', () => {
  for (const brand of ['#ffe600', '#808080']) {
    const { tokens } = derivePalette({ brand });
    assert.ok(contrastRatio(tokens['vurgu-metin'], '#ffffff') >= 4.5);
  }
});

test('tüm metin token’ları zeminde ≥ 4.5', () => {
  const { tokens } = derivePalette({ brand: '#ff671e' });
  for (const k of ['metin', 'metin-ikincil', 'vurgu-metin']) assert.ok(contrastRatio(tokens[k], tokens.zemin) >= 4.5);
  assert.ok(contrastRatio(tokens['vurgu-uzeri'], tokens['vurgu-metin']) >= 4.5);
});

test('geçersiz hex için CLI 2 döner', () => {
  const r = cli(['--brand', '#12']);
  assert.equal(r.status, 2);
});

// ---------------------------------------------------------------------------
// Ek testler: uç değerler, arayüz ayrıntıları, CLI
// ---------------------------------------------------------------------------

test('parseHex: kısa ve uzun biçim, büyük harf; geçersizde TypeError', () => {
  assert.deepEqual(parseHex('#ff671e'), { r: 255, g: 103, b: 30 });
  assert.deepEqual(parseHex('#FF671E'), { r: 255, g: 103, b: 30 });
  assert.deepEqual(parseHex('#abc'), { r: 170, g: 187, b: 204 });
  assert.deepEqual(parseHex('ff671e'), { r: 255, g: 103, b: 30 });
  for (const kotu of ['#12', '#12345', '#1234567', 'ff671e00', '#gg0000', '', 'kırmızı', null, undefined, 42]) {
    assert.throws(() => parseHex(kotu), TypeError, String(kotu));
  }
});

test('contrastRatio simetrik ve yuvarlanmaz', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  assert.equal(contrastRatio('#ffffff', '#ffffff'), 1);
  assert.equal(contrastRatio('#c64c12', '#ffffff'), contrastRatio('#ffffff', '#c64c12'));
  const k = contrastRatio('#c64c12', '#ffffff');
  assert.notEqual(k, Math.round(k * 100) / 100);
});

test('OKLCH gidiş-dönüş: gamut köşeleri ve uç marka renkleri', () => {
  for (const hex of ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff',
    '#808080', '#ffe600', '#0b1f4b', '#ff671e', '#1d2733', '#5a6878', '#e3e7ec']) {
    assert.equal(fromOklch(toOklch(hex)), hex);
  }
});

test('fromOklch gamut dışını önce C düşürerek sınırlar; çıktı küçük harf #rrggbb', () => {
  // L = 0,5'te C = 0,4 sRGB dışındadır; ton korunarak C düşürülmeli.
  const hex = fromOklch({ l: 0.5, c: 0.4, h: 40 });
  assert.match(hex, /^#[0-9a-f]{6}$/);
  const o = toOklch(hex);
  assert.ok(Math.abs(o.l - 0.5) < 0.01, `L ${o.l}`);
  assert.ok(o.c < 0.4 && o.c > 0.1, `C ${o.c}`);
  assert.ok(tonFarki(o.h, 40) <= 2, `h ${o.h}`);
  // L tanım aralığı dışındaysa sınırlanır.
  assert.equal(fromOklch({ l: 1.2, c: 0, h: 0 }), '#ffffff');
  assert.equal(fromOklch({ l: -0.1, c: 0, h: 0 }), '#000000');
});

test('darkenToContrast: hedef zaten tutuyorsa renk aynen; hiç tutmazsa #000000', () => {
  assert.equal(darkenToContrast('#0B1F4B', '#ffffff', 4.5), '#0b1f4b');
  // Siyah zeminde koyulaştırma kontrastı artırmaz.
  assert.equal(darkenToContrast('#333333', '#000000', 4.5), '#000000');
});

test('uç marka renkleri: sarı ve gri en az koyulaştırılır, ton korunur', () => {
  for (const brand of ['#ffe600', '#808080']) {
    const { tokens } = derivePalette({ brand });
    assert.equal(tokens['vurgu-dekor'], brand);
    const k = contrastRatio(tokens['vurgu-metin'], '#ffffff');
    assert.ok(k >= 4.5 && k < 4.75, `${brand}: ${k}`);
    assert.ok(contrastRatio(tokens['vurgu-uzeri'], tokens['vurgu-metin']) >= 4.5, brand);
  }
  const sari = derivePalette({ brand: '#ffe600' }).tokens['vurgu-metin'];
  assert.ok(tonFarki(toOklch(sari).h, toOklch('#ffe600').h) <= 3, sari);
  const gri = parseHex(derivePalette({ brand: '#808080' }).tokens['vurgu-metin']);
  assert.ok(gri.r === gri.g && gri.g === gri.b, JSON.stringify(gri));
});

test('derivePalette: token kümesi, sabitler, vurgu-zemin ve kontrast kaydı', () => {
  const { tokens, contrast } = derivePalette({ brand: '#ff671e' });
  assert.deepEqual(Object.keys(tokens), TOKEN_SIRASI);
  for (const v of Object.values(tokens)) assert.match(v, /^#[0-9a-f]{6}$/);
  assert.equal(tokens.zemin, '#ffffff');
  assert.equal(tokens.metin, '#1d2733');
  assert.equal(tokens['metin-ikincil'], '#5a6878');
  assert.equal(tokens.cizgi, '#e3e7ec');
  assert.equal(tokens['vurgu-uzeri'], '#ffffff');
  const vz = toOklch(tokens['vurgu-zemin']);
  assert.ok(Math.abs(vz.l - 0.97) < 0.005, `L ${vz.l}`);
  assert.ok(vz.c <= 0.0305, `C ${vz.c}`);
  assert.ok(tonFarki(vz.h, toOklch('#ff671e').h) <= 5, `h ${vz.h}`);
  assert.equal(contrast['vurgu-metin/zemin'], contrastRatio(tokens['vurgu-metin'], tokens.zemin));
  assert.equal(contrast['metin/zemin'], contrastRatio(tokens.metin, tokens.zemin));
  assert.equal(contrast['metin-ikincil/zemin'], contrastRatio(tokens['metin-ikincil'], tokens.zemin));
  assert.equal(contrast['vurgu-uzeri/vurgu-metin'], contrastRatio(tokens['vurgu-uzeri'], tokens['vurgu-metin']));
  // A.6 metni 2,86:1 der; WCAG formülü #ff671e için 2,91:1 verir.
  assert.ok(Math.abs(contrast['vurgu-dekor/zemin'] - 2.91) < 0.01);
});

test('derivePalette: açık gri zeminde metin token’ları gerekirse koyulaşır', () => {
  const { tokens } = derivePalette({ brand: '#ff671e', bg: '#D0D4D9' });
  assert.equal(tokens.zemin, '#d0d4d9');
  for (const k of ['metin', 'metin-ikincil', 'vurgu-metin']) {
    assert.ok(contrastRatio(tokens[k], tokens.zemin) >= 4.5, k);
  }
  assert.notEqual(tokens['metin-ikincil'], '#5a6878');
});

test('CLI: varsayılan JSON, --css tek satır ve A.6 sırası', () => {
  const j = cli(['--brand', '#ff671e']);
  assert.equal(j.status, 0, j.stderr);
  const veri = JSON.parse(j.stdout);
  assert.deepEqual(Object.keys(veri.tokens), TOKEN_SIRASI);
  assert.deepEqual(veri, derivePalette({ brand: '#ff671e' }));

  const c = cli(['--brand', '#ff671e', '--bg', '#ffffff', '--css']);
  assert.equal(c.status, 0, c.stderr);
  const satirlar = c.stdout.split('\n').filter(Boolean);
  assert.equal(satirlar.length, 1);
  const { tokens } = derivePalette({ brand: '#ff671e' });
  const beklenen = ':root{' + TOKEN_SIRASI.map((k) => `--${k}:${tokens[k]}`).join(';') + '}';
  assert.equal(satirlar[0], beklenen);
});

test('CLI: eksik --brand ve geçersiz --bg 2 döner', () => {
  assert.equal(cli([]).status, 2);
  assert.equal(cli(['--brand', '#ff671e', '--bg', 'mavi']).status, 2);
  assert.equal(cli(['--brand']).status, 2);
});

test('CLI: boşluk ve Türkçe karakterli yoldan çalışır', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'feza-palet-'));
  try {
    const dizin = path.join(tmp, 'çalışma klasörü');
    fs.mkdirSync(dizin);
    const kopya = path.join(dizin, 'palette.mjs');
    fs.copyFileSync(PALETTE, kopya);
    const r = cli(['--brand', '#0b1f4b', '--css'], kopya);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^:root\{--zemin:#ffffff;.*--vurgu-metin:#0b1f4b;/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
