/**
 * template.test.mjs — assets/deck-template.html bileşen şablonunun testleri: S1–S16'yı
 * örnek kanıt defteriyle geçmesi, dokuz sayfa ve gömülü fontla render edilmesi, sayfada
 * ::before örtüsü olmaması, :root token'larının palette.mjs çıktısıyla aynı olması,
 * references/ornek-kanit.md defterinin geçerli olması, başlığın her sayfada aynı yerde
 * başlaması, rozet durumunun metinde de bulunması, grafik serisinin ≥ 3:1 token'la
 * çizilmesi ve sınırlar bloğunun sütun başlıklı tablo olması.
 *
 * CI'da Ubuntu'da (Segoe UI yok) da geçmelidir (plan, İnceleme Odağı 2).
 *
 * Çalıştırma: FEZA_SUNUM_DECK_STRICT=1 node --test tests/sunum/deck/template.test.mjs
 */

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchChromium } from '../../../plugins/feza-sunum/skills/deck/scripts/deps.mjs';
import { KOKENLER, parseLedger, validateLedger } from '../../../plugins/feza-sunum/skills/deck/scripts/ledger.mjs';
import { renderDeck } from '../../../plugins/feza-sunum/skills/deck/scripts/render.mjs';
import { verifyDeck } from '../../../plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs';
import { tarayiciGerekli } from './yardimci.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(BURASI, '../../../plugins/feza-sunum/skills/deck');
const SABLON = join(SKILL, 'assets', 'deck-template.html');
const ORNEK_KANIT = join(SKILL, 'references', 'ornek-kanit.md');
const PALETTE = join(SKILL, 'scripts', 'palette.mjs');

let tmp;
before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'feza-sablon-'));
});
after(() => {
  rmSync(tmp, { recursive: true, force: true });
});

// Başarısız kodların ayrıntısı; assert mesajında hangi öğenin düştüğünü gösterir.
function dusenOzeti(rapor) {
  return Object.entries(rapor.results)
    .filter(([, s]) => s.ok === false)
    .map(([kod, s]) => kod + ' ' + JSON.stringify(s.value) + ' ' + JSON.stringify(s.detay.slice(0, 5)))
    .join('\n');
}

// --- Plan testleri (Görev 10, Adım 1) ---

test('şablon tüm eşikleri geçer', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await verifyDeck(SABLON, { kanit: ORNEK_KANIT });
  assert.equal(r.ok, true, dusenOzeti(r));
  for (const [kod, s] of Object.entries(r.results)) assert.notEqual(s.ok, false, kod + ': ' + dusenOzeti(r));
  // Defter verildiği için S13 bilgi değil, gerçek sonuçtur.
  assert.equal(r.results.S13.ok, true);
});

test('şablon render edilir ve fontlar gömülüdür', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await renderDeck(SABLON, { pdf: join(tmp, 's.pdf') });
  assert.equal(r.pages, 9);
  assert.equal(r.pdfPages, 9);
  assert.equal(r.fontsEmbedded, true);
});

test('şablonda ::before ile sayfa örtüsü yok', () => {
  assert.doesNotMatch(readFileSync(SABLON, 'utf8'), /\.slide::before/);
});

// --- Ek testler ---

test('örnek kanıt defteri geçerli ve altı kökenin her birinden bir kayıt taşır', () => {
  const kayitlar = parseLedger(readFileSync(ORNEK_KANIT, 'utf8'));
  assert.deepEqual(validateLedger(kayitlar), []);
  assert.deepEqual(
    kayitlar.map((k) => k.id),
    ['K1', 'K2', 'K3', 'K4', 'K5', 'K6']
  );
  assert.deepEqual(kayitlar.map((k) => k.koken).sort(), [...KOKENLER].sort());
});

test('üst etiket ve başlık kapak dışındaki her sayfada aynı yerde başlar', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const tarayici = await launchChromium();
  try {
    const sayfa = await tarayici.newPage({ viewport: { width: 1920, height: 1080 } });
    await sayfa.goto(pathToFileURL(SABLON).href);
    const konumlar = await sayfa.evaluate(() =>
      Array.from(document.querySelectorAll('.slide:not(.kapak)')).map((s) => {
        const sr = s.getBoundingClientRect();
        const ust = (sec) => Math.round(s.querySelector(sec).getBoundingClientRect().top - sr.top);
        return { kicker: ust('.kicker'), h1: ust('.h1') };
      })
    );
    assert.equal(konumlar.length, 8);
    // Rozetli sayfa dahil: başlık sayfa çevrilirken yerinden oynamaz.
    for (const k of konumlar) assert.deepEqual(k, konumlar[0], JSON.stringify(konumlar));
  } finally {
    await tarayici.close();
  }
});

test('dolu rozetin durumu yalnız renkle değil, görünür ✓ ile de verilir', () => {
  const html = readFileSync(SABLON, 'utf8');
  const rozetler = [...html.matchAll(/<li class="rozet( on)?">([^<]*)<\/li>/g)];
  assert.ok(rozetler.length >= 2);
  for (const [, on, metin] of rozetler) assert.equal(metin.startsWith('✓ '), Boolean(on), metin);
});

test('grafikteki veri serisi --vurgu-dekor ile çizilmez (WCAG 1.4.11, < 3:1)', () => {
  const html = readFileSync(SABLON, 'utf8');
  const grafikler = html.match(/<figure class="grafik"[\s\S]*?<\/figure>/g) || [];
  assert.ok(grafikler.length >= 1);
  for (const g of grafikler) assert.doesNotMatch(g, /\b[sf]-dekor\b/);
});

test('sınırlar bloğu sütun başlıklı gerçek bir tablodur', () => {
  const html = readFileSync(SABLON, 'utf8');
  const sinirlar = html.slice(html.indexOf('<section class="slide kapanis"'));
  assert.match(sinirlar, /<table class="tablo">/);
  assert.equal((sinirlar.match(/<th scope="col"/g) || []).length, 2);
});

test(':root token satırı palette.mjs --css çıktısıyla aynı', () => {
  const r = spawnSync(process.execPath, [PALETTE, '--brand', '#ff671e', '--css'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const satir = r.stdout.trim();
  assert.match(satir, /^:root\{/);
  const html = readFileSync(SABLON, 'utf8');
  assert.ok(html.includes('\n' + satir + '\n'), ':root satırı şablonda yok: ' + satir);
  assert.equal(html.match(/:root\s*\{/g).length, 1);
});
