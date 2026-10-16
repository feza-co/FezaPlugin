// ledger.mjs testleri: kanıt defterini ayrıştırma, doğrulama, köken etiketleri ve CLI çıkış kodları.
// Çalıştırma: node --test tests/sunum/deck/ledger.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  LedgerError,
  parseLedger,
  validateLedger,
  KOKEN_ETIKETLERI,
  kokenEtiketi,
} from '../../../plugins/feza-sunum/skills/deck/scripts/ledger.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const ORNEK = join(BURASI, 'fixtures', 'kanit-ornek.md');
const LEDGER = resolve(BURASI, '../../../plugins/feza-sunum/skills/deck/scripts/ledger.mjs');

// Geçerli bir kayıt; testler tek alanı bozarak kullanır.
function kayit(ek = {}) {
  return {
    id: 'K1',
    iddia: 'a',
    deger: '1',
    koken: 'olcum',
    kaynak_turu: 'komut',
    yol_veya_komut: 'x',
    tarih: '2026-10-16',
    ...ek,
  };
}

function defterMd(json, baslik = '## Kanıt Defteri') {
  return `# Örnek\n\n${baslik}\n\n\`\`\`json\n${json}\n\`\`\`\n`;
}

// Boşluk ve Türkçe karakter içeren geçici dizin (İnceleme Odağı 1).
function geciciDizin(t) {
  const kok = mkdtempSync(join(tmpdir(), 'feza-ledger-'));
  t.after(() => rmSync(kok, { recursive: true, force: true }));
  const dizin = join(kok, 'çalışma klasörü');
  mkdirSync(dizin);
  return dizin;
}

// --- Plan testleri (Görev 6, Adım 1) ---

test('örnek defter ayrışır ve geçerlidir', () => {
  const e = parseLedger(readFileSync(ORNEK, 'utf8'));
  assert.deepEqual(e.map(x => x.id), ['K1', 'K2']);
  assert.deepEqual(validateLedger(e), []);
});

test('tekrarlanan id, bilinmeyen köken ve bozuk tarih yakalanır', () => {
  const hatalar = validateLedger([
    { id: 'K1', iddia: 'a', deger: '1', koken: 'olcum', kaynak_turu: 'komut', yol_veya_komut: 'x', tarih: '2026-10-16' },
    { id: 'K1', iddia: 'b', deger: '2', koken: 'uydurma', kaynak_turu: 'komut', yol_veya_komut: 'x', tarih: '16.10.2026' },
  ]);
  assert.equal(hatalar.length, 3);
});

test('defter yoksa LedgerError', () => {
  assert.throws(() => parseLedger('# Başlık\n'), LedgerError);
});

test('CLI çıkış kodları', () => {
  assert.equal(spawnSync(process.execPath, [LEDGER, ORNEK]).status, 0);
  assert.equal(spawnSync(process.execPath, [LEDGER, 'yok.md']).status, 2);
});

// --- Ek testler: ayrıştırma ---

test('örnek defterde köken ve kaynak türleri beklenen', () => {
  const e = parseLedger(readFileSync(ORNEK, 'utf8'));
  assert.deepEqual(e.map(x => [x.koken, x.kaynak_turu]), [
    ['test-senaryosu', 'komut'],
    ['dis-kaynak', 'dis-kaynak'],
  ]);
});

test('CRLF satır sonu ve BOM ile ayrışır', () => {
  const md = '﻿' + readFileSync(ORNEK, 'utf8').replace(/\r?\n/g, '\r\n');
  const e = parseLedger(md);
  assert.deepEqual(e.map(x => x.id), ['K1', 'K2']);
  assert.deepEqual(validateLedger(e), []);
});

test('numaralı bölüm başlığı da kabul edilir', () => {
  const json = JSON.stringify([kayit()]);
  for (const baslik of ['## 2 Kanıt Defteri', '## 2. Kanıt Defteri', '##   Kanıt Defteri  ']) {
    assert.deepEqual(parseLedger(defterMd(json, baslik)).map(x => x.id), ['K1'], baslik);
  }
});

test('başlıktan önceki json bloğu ve başka bölümdeki blok alınmaz', () => {
  const md = [
    '# Örnek',
    '',
    '```json',
    '[{"id":"K9"}]',
    '```',
    '',
    '## Kanıt Defteri',
    '',
    'Tablo burada.',
    '',
    '## Doğrulama sonuçları',
    '',
    '```json',
    '[{"id":"K8"}]',
    '```',
    '',
  ].join('\n');
  assert.throws(() => parseLedger(md), LedgerError);
});

test('alt başlık altındaki blok bölüme dahildir; diğer kod blokları atlanır', () => {
  const md = [
    '## Kanıt Defteri',
    '',
    '```text',
    '## Kanıt Defteri değil, kod bloğu',
    '```',
    '',
    '### Makine okunur',
    '',
    '```json',
    JSON.stringify([kayit({ id: 'K3' })], null, 2),
    '```',
  ].join('\n');
  assert.deepEqual(parseLedger(md).map(x => x.id), ['K3']);
});

test('kod bloğu içindeki başlık defter başlığı sayılmaz', () => {
  const md = '```md\n## Kanıt Defteri\n```\n\n```json\n[]\n```\n';
  assert.throws(() => parseLedger(md), LedgerError);
});

test('blok yok, kapanmamış blok, bozuk JSON ve dizi olmayan JSON için LedgerError', () => {
  assert.throws(() => parseLedger('## Kanıt Defteri\n\nYalnız metin.\n'), LedgerError);
  assert.throws(() => parseLedger('## Kanıt Defteri\n\n```json\n[]\n'), LedgerError);
  assert.throws(() => parseLedger(defterMd('[{"id": "K1",]')), LedgerError);
  assert.throws(() => parseLedger(defterMd('{"id": "K1"}')), LedgerError);
  assert.throws(() => parseLedger(42), LedgerError);
});

test('boş dizi geçerli bir defterdir', () => {
  assert.deepEqual(parseLedger(defterMd('[]')), []);
  assert.deepEqual(validateLedger([]), []);
});

// --- Ek testler: doğrulama ---

test('hata metni kayıt sırasını, kimliği ve alanı anar', () => {
  const [hata] = validateLedger([kayit(), kayit({ id: 'K2', koken: 'uydurma' })]);
  assert.match(hata, /2/);
  assert.match(hata, /K2/);
  assert.match(hata, /koken/);
});

test('id kalıbı ^K[0-9]+$', () => {
  for (const id of ['k1', 'K', 'K1a', 'X1', ' K1', '']) {
    assert.equal(validateLedger([kayit({ id })]).length, 1, JSON.stringify(id));
  }
  assert.deepEqual(validateLedger([kayit({ id: 'K007' })]), []);
});

test('zorunlu alanlar eksik, boş ya da metin değilse her biri tek hata', () => {
  const zorunlu = ['iddia', 'deger', 'koken', 'kaynak_turu', 'yol_veya_komut', 'tarih'];
  for (const alan of zorunlu) {
    const eksik = kayit();
    delete eksik[alan];
    assert.equal(validateLedger([eksik]).length, 1, `${alan} eksik`);
    assert.equal(validateLedger([kayit({ [alan]: '   ' })]).length, 1, `${alan} boş`);
    assert.equal(validateLedger([kayit({ [alan]: 5 })]).length, 1, `${alan} sayı`);
  }
  const hepsiEksik = { id: 'K1' };
  assert.equal(validateLedger([hepsiEksik]).length, zorunlu.length);
});

test('köken ve kaynak türü listeleri', () => {
  for (const koken of ['olcum', 'test-senaryosu', 'simulasyon', 'tasarim-hedefi', 'tahmin', 'dis-kaynak']) {
    assert.deepEqual(validateLedger([kayit({ koken })]), [], koken);
  }
  for (const kaynak_turu of ['dosya', 'komut', 'dis-kaynak']) {
    assert.deepEqual(validateLedger([kayit({ kaynak_turu })]), [], kaynak_turu);
  }
  assert.equal(validateLedger([kayit({ kaynak_turu: 'web' })]).length, 1);
  assert.equal(validateLedger([kayit({ koken: 'Olcum' })]).length, 1);
});

test('tarih YYYY-MM-DD ve gerçek bir takvim günü', () => {
  for (const tarih of ['2026-02-29', '2026-13-01', '2026-04-31', '2026-1-5', '2026-10-16T00:00', '16.10.2026']) {
    assert.equal(validateLedger([kayit({ tarih })]).length, 1, tarih);
  }
  for (const tarih of ['2028-02-29', '2026-12-31', '2026-01-01']) {
    assert.deepEqual(validateLedger([kayit({ tarih })]), [], tarih);
  }
});

test('isteğe bağlı alanlar varsa metin olmalı', () => {
  assert.deepEqual(validateLedger([kayit({ birim: 'saat', commit: 'a1b2c3d', ortam: 'Python 3.11', not: '' })]), []);
  for (const alan of ['birim', 'commit', 'ortam', 'not']) {
    assert.equal(validateLedger([kayit({ [alan]: 3 })]).length, 1, alan);
  }
});

test('nesne olmayan kayıt ve dizi olmayan girdi', () => {
  assert.equal(validateLedger([null, 'K1', []]).length, 3);
  assert.equal(validateLedger({}).length, 1);
});

// --- Ek testler: köken etiketleri ---

test('KOKEN_ETIKETLERI A.8 tablosuyla aynı', () => {
  assert.deepEqual({ ...KOKEN_ETIKETLERI }, {
    'olcum': '▸ ölçüm · {tarih}',
    'test-senaryosu': '▸ test senaryomuzda',
    'simulasyon': '▸ simülasyon',
    'tasarim-hedefi': '▸ tasarım hedefi',
    'tahmin': '▸ kaba tahmin',
    'dis-kaynak': 'Kaynak: {yol_veya_komut}, {tarih}',
  });
});

test('kokenEtiketi yer tutucuları doldurur', () => {
  assert.equal(kokenEtiketi(kayit()), '▸ ölçüm · 2026-10-16');
  assert.equal(
    kokenEtiketi(kayit({ koken: 'dis-kaynak', yol_veya_komut: 'Örnek Rapor 2025, s. 4', tarih: '2026-03-31' })),
    'Kaynak: Örnek Rapor 2025, s. 4, 2026-03-31',
  );
  assert.equal(kokenEtiketi(kayit({ koken: 'test-senaryosu' })), '▸ test senaryomuzda');
  assert.equal(kokenEtiketi(kayit({ koken: 'uydurma' })), null);
});

// --- Ek testler: CLI ---

test('CLI: doğrulama hatası 1, defter yok 2, bozuk JSON 2; boşluklu ve Türkçe yol', (t) => {
  const dizin = geciciDizin(t);
  const hatali = join(dizin, 'SUNUM_KANIT_işarama.md');
  writeFileSync(hatali, defterMd(JSON.stringify([kayit(), kayit({ koken: 'uydurma' })])));
  const r1 = spawnSync(process.execPath, [LEDGER, hatali], { encoding: 'utf8' });
  assert.equal(r1.status, 1, r1.stderr);
  assert.match(r1.stdout, /koken/);

  const defterYok = join(dizin, 'deftersiz.md');
  writeFileSync(defterYok, '# Başlık\n\nDefter yok.\n');
  assert.equal(spawnSync(process.execPath, [LEDGER, defterYok]).status, 2);

  const bozuk = join(dizin, 'bozuk.md');
  writeFileSync(bozuk, defterMd('[{"id": "K1",]'));
  assert.equal(spawnSync(process.execPath, [LEDGER, bozuk]).status, 2);

  const gecerli = join(dizin, 'geçerli kanıt.md');
  writeFileSync(gecerli, readFileSync(ORNEK, 'utf8'));
  const r0 = spawnSync(process.execPath, [LEDGER, gecerli], { encoding: 'utf8' });
  assert.equal(r0.status, 0, r0.stderr);
  assert.match(r0.stdout, /K1/);
});

test('CLI: argümansız ya da fazla argümanla 2', () => {
  assert.equal(spawnSync(process.execPath, [LEDGER]).status, 2);
  assert.equal(spawnSync(process.execPath, [LEDGER, ORNEK, 'fazla.md']).status, 2);
  assert.equal(spawnSync(process.execPath, [LEDGER, '--bilinmeyen']).status, 2);
});
