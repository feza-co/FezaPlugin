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
 *
 * pikselRengi(png, x, y)
 *   PNG'yi Chromium'da bir <canvas>'a çizer ve (x, y) cihaz pikselinin rengini
 *   [r, g, b] olarak döner (getImageData). Koordinatlar PNG'nin kendi pikselleridir;
 *   deviceScaleFactor 2 ile alınmış görüntüde CSS (300, 140) = piksel (600, 280).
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

/**
 * pikselRengi(png, x, y) -> Promise<[r, g, b]>
 *   PNG dosyasını data: URL olarak Chromium sayfasında bir <canvas>'a çizer ve
 *   getImageData ile (x, y) cihaz pikselini okur. Koordinat görüntü dışındaysa
 *   hata fırlatır. Her çağrı kendi Chromium'unu başlatır ve kapatır.
 */
export async function pikselRengi(png, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    throw new TypeError('pikselRengi: x ve y tam sayı olmalı.');
  }
  const veri = 'data:image/png;base64,' + readFileSync(png).toString('base64');
  const tarayici = await launchChromium();
  try {
    const sekme = await tarayici.newPage();
    return await sekme.evaluate(
      async ({ veri, x, y }) => {
        const resim = new Image();
        resim.src = veri;
        await resim.decode();
        const w = resim.naturalWidth;
        const h = resim.naturalHeight;
        if (x < 0 || y < 0 || x >= w || y >= h) {
          throw new Error('Piksel görüntü dışında: (' + x + ', ' + y + '), boyut ' + w + ' × ' + h);
        }
        const tuval = document.createElement('canvas');
        tuval.width = w;
        tuval.height = h;
        const baglam = tuval.getContext('2d');
        baglam.drawImage(resim, 0, 0);
        const d = baglam.getImageData(x, y, 1, 1).data;
        return [d[0], d[1], d[2]];
      },
      { veri, x, y }
    );
  } finally {
    await tarayici.close().catch(() => {});
  }
}
