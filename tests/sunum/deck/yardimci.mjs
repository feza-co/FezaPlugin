/**
 * yardimci.mjs — deck testleri için ortak yardımcılar.
 *
 * tarayiciGerekli(t)
 *   Tarayıcı gerektiren her testin ilk satırında çağrılır:
 *       if (!(await tarayiciGerekli(t))) return;
 *   Süreç başına bir kez launchChromium() denenir (başlat, sonra kapat) ve sonuç
 *   saklanır. Chromium başlatılamazsa FEZA_SUNUM_DECK_STRICT=1 iken hata fırlatır
 *   (test FAIL olur); değilse t.skip('Chromium yok') çağırıp false döner.
 */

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
