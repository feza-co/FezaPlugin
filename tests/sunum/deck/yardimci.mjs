/**
 * yardimci.mjs — deck testleri için ortak yardımcılar.
 *
 * tarayiciGerekli(t)
 *   Tarayıcı gerektiren her testin ilk satırında çağrılır:
 *       if (!(await tarayiciGerekli(t))) return;
 *   Süreç başına bir kez launchChromium() denenir (başlat, sonra kapat) ve sonuç
 *   saklanır. Chromium başlatılamazsa FEZA_SUNUM_DECK_STRICT=1 iken hata fırlatır
 *   (test FAIL olur); değilse t.skip('Chromium yok') çağırıp false döner.
 *
 * pngBoyutu(dosya)
 *   PNG'nin piksel boyutunu IHDR baytlarından okur: { w, h }.
 */

import { readFileSync } from 'node:fs';
import { launchChromium } from '../../../plugins/feza-sunum/skills/deck/scripts/deps.mjs';

// Süreç başına tek başlatma denemesi: Promise<{ ok: boolean, hata?: unknown }>
let denemeSozu = null;

function chromiumDene() {
  if (!denemeSozu) {
    denemeSozu = (async () => {
      try {
        const tarayici = await launchChromium();
        await tarayici.close();
        return { ok: true };
      } catch (hata) {
        return { ok: false, hata };
      }
    })();
  }
  return denemeSozu;
}

export async function tarayiciGerekli(t) {
  const sonuc = await chromiumDene();
  if (sonuc.ok) return true;
  if (process.env.FEZA_SUNUM_DECK_STRICT === '1') {
    const ayrinti = sonuc.hata && sonuc.hata.message ? sonuc.hata.message : String(sonuc.hata);
    throw new Error('Chromium başlatılamadı (FEZA_SUNUM_DECK_STRICT=1):\n' + ayrinti, {
      cause: sonuc.hata,
    });
  }
  t.skip('Chromium yok');
  return false;
}

// PNG imzası (8 bayt); ardından ilk parça IHDR gelir.
const PNG_IMZASI = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * pngBoyutu(dosya) -> { w, h }
 *   PNG'nin piksel boyutunu IHDR parçasından okur: genişlik 16–19., yükseklik
 *   20–23. baytlarda (büyük uçlu). PNG değilse hata fırlatır.
 */
export function pngBoyutu(dosya) {
  const baytlar = readFileSync(dosya);
  if (
    baytlar.length < 24 ||
    !baytlar.subarray(0, 8).equals(PNG_IMZASI) ||
    baytlar.subarray(12, 16).toString('latin1') !== 'IHDR'
  ) {
    throw new Error('PNG değil ya da IHDR yok: ' + dosya);
  }
  return { w: baytlar.readUInt32BE(16), h: baytlar.readUInt32BE(20) };
}
