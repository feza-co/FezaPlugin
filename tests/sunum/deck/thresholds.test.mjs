/**
 * thresholds.test.mjs — references/deck-thresholds.md içindeki makine okunur json
 * bloğunun verify-deck.mjs THRESHOLDS nesnesiyle birebir aynı olduğunu denetler.
 *
 * Kullanım:
 *   node --test tests/sunum/deck/thresholds.test.mjs
 *
 * Tarayıcı gerekmez; yalnız Node standart modülleri kullanılır.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { THRESHOLDS } from '../../../plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const THRESHOLDS_MD = resolve(BURASI, '../../../plugins/feza-sunum/skills/deck/references/deck-thresholds.md');

test('deck-thresholds.md json bloğu verify-deck THRESHOLDS ile aynı', () => {
  const md = readFileSync(THRESHOLDS_MD, 'utf8');
  const blok = md.slice(md.indexOf('```json') + 7, md.indexOf('```', md.indexOf('```json') + 7));
  assert.deepEqual(JSON.parse(blok), THRESHOLDS);
});
