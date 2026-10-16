/**
 * shoot.test.mjs — shoot.mjs testleri: kişisel veri maskesi, seçici, tam sayfa, bekleme,
 * boşluklu ve Türkçe karakterli yerel yol, CLI çıkış kodları.
 *
 * fixtures/ dizini node:http ile 127.0.0.1 üzerinde rastgele bir kapıdan sunulur.
 * Sunucu bu süreçte çalıştığı için sunucuya giden CLI çağrıları spawnSync ile değil,
 * olay döngüsünü bloklamayan spawn ile yapılır.
 *
 * Çalıştırma: FEZA_SUNUM_DECK_STRICT=1 node --test tests/sunum/deck/shoot.test.mjs
 */

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { ShootInputError, shoot } from '../../../plugins/feza-sunum/skills/deck/scripts/shoot.mjs';
import { pikselRengi, pngBoyutu, tarayiciGerekli } from './yardimci.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(BURASI, 'fixtures');
const SHOOT = resolve(BURASI, '../../../plugins/feza-sunum/skills/deck/scripts/shoot.mjs');

const MAGENTA = [255, 0, 255];
const BEYAZ = [255, 255, 255];

let tmp;
let png;
let sunucu;
let base;

before(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'feza-shoot-'));
  png = join(tmp, 'ekran.png');
  sunucu = createServer((istek, yanit) => {
    let yol = null;
    try {
      const ad = decodeURIComponent(new URL(istek.url, 'http://127.0.0.1').pathname).replace(/^\/+/, '');
      yol = resolve(FIXTURES, ad);
    } catch {
      yol = null;
    }
    if (!yol || !yol.startsWith(FIXTURES + sep) || !existsSync(yol) || !statSync(yol).isFile()) {
      yanit.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      yanit.end('bulunamadı');
      return;
    }
    const tur = yol.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream';
    yanit.writeHead(200, { 'content-type': tur });
    yanit.end(readFileSync(yol));
  });
  await new Promise((tamam) => sunucu.listen(0, '127.0.0.1', tamam));
  base = 'http://127.0.0.1:' + sunucu.address().port;
});

after(async () => {
  sunucu.closeAllConnections();
  await new Promise((tamam) => sunucu.close(tamam));
  rmSync(tmp, { recursive: true, force: true });
});

// Her test kendi çıktı dizinini kullanır.
function yeniDizin(ad) {
  const dizin = join(mkdtempSync(join(tmp, 'd-')), ad);
  mkdirSync(dizin, { recursive: true });
  return dizin;
}

// CLI'ı olay döngüsünü bloklamadan çalıştırır (yerel sunucu bu süreçte yanıt verir).
function cliCalistir(args) {
  return new Promise((tamam, hata) => {
    const cocuk = spawn(process.execPath, [SHOOT, ...args], { windowsHide: true });
    let stdout = '';
    let stderr = '';
    cocuk.stdout.setEncoding('utf8').on('data', (p) => (stdout += p));
    cocuk.stderr.setEncoding('utf8').on('data', (p) => (stderr += p));
    const zamanlayici = setTimeout(() => cocuk.kill(), 180000);
    cocuk.on('error', (e) => {
      clearTimeout(zamanlayici);
      hata(e);
    });
    cocuk.on('close', (status) => {
      clearTimeout(zamanlayici);
      tamam({ status, stdout, stderr });
    });
  });
}

// Uygulama fixture'ını boşluk ve Türkçe karakter içeren bir dizine kopyalar (İnceleme Odağı 1).
function turkceKopya() {
  const dizin = yeniDizin('çalışma klasörü');
  const kopya = join(dizin, 'uygulama sayfası.html');
  copyFileSync(join(FIXTURES, 'uygulama.html'), kopya);
  return kopya;
}

// --- Plan testleri (Görev 8, Adım 1) ---

test('maske kişisel veriyi kapatır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // node:http ile fixtures/ dizini 127.0.0.1:0 üzerinde sunulur
  const r = await shoot(`${base}/uygulama.html`, { out: png, viewport: '800x600', masks: ['.kisisel'] });
  assert.equal(r.out, resolve(png));
  // deviceScaleFactor 2 → (300,140) css = (600,280) px; pikselRengi cihaz pikseli alır.
  assert.deepEqual(await pikselRengi(png, 600, 280), MAGENTA);
});

test('ulaşılamayan adres için CLI 2 döner', () => {
  const out = join(yeniDizin('ulasilamaz'), 'ekran.png');
  const r = spawnSync(process.execPath, [SHOOT, 'http://127.0.0.1:9/', '--out', out], {
    encoding: 'utf8',
    timeout: 180000,
  });
  assert.equal(r.status, 2, r.stderr);
  assert.equal(existsSync(out), false);
});

// --- Ek testler: shoot() ---

test('sonuç mutlak yol ve cihaz pikseli boyutu; maske yalnız seçilen kutuyu kapatır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const dizin = yeniDizin('alt dizin');
  const maskeli = join(dizin, 'yok', 'iç içe', 'maskeli.png');
  const r = await shoot(`${base}/uygulama.html`, { out: maskeli, viewport: '800x600', masks: ['.kisisel'] });
  assert.deepEqual(r, { out: resolve(maskeli), width: 1600, height: 1200 });
  assert.deepEqual(pngBoyutu(maskeli), { w: 1600, h: 1200 });
  // Maskenin köşeleri: CSS (100,100)–(500,180) → piksel (200,200)–(1000,360).
  assert.deepEqual(await pikselRengi(maskeli, 202, 202), MAGENTA);
  assert.deepEqual(await pikselRengi(maskeli, 997, 357), MAGENTA);
  // Maske dışı: CSS (650,150) boş zemin.
  assert.deepEqual(await pikselRengi(maskeli, 1300, 300), BEYAZ);

  // Maskesiz çekimde aynı piksel macenta değildir: rengi maske verir.
  const acik = join(dizin, 'maskesiz.png');
  await shoot(`${base}/uygulama.html`, { out: acik, viewport: '800x600' });
  assert.notDeepEqual(await pikselRengi(acik, 600, 280), MAGENTA);
});

test('seçici yalnız öğeyi çeker; maske seçiciyle birlikte uygulanır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const out = join(yeniDizin('secici'), 'panel.png');
  const r = await shoot(`${base}/uygulama.html`, {
    out,
    viewport: '800x600',
    selector: '.panel',
    masks: ['.panel p:first-child'],
  });
  // .panel 300 × 150 CSS px.
  assert.deepEqual({ w: r.width, h: r.height }, { w: 600, h: 300 });
  assert.deepEqual(pngBoyutu(out), { w: 600, h: 300 });
  // İlk paragraf (panel içinde CSS y 16–36) maskeli; altı panel zemini #e3e7ec.
  assert.deepEqual(await pikselRengi(out, 40, 50), MAGENTA);
  assert.deepEqual(await pikselRengi(out, 40, 250), [227, 231, 236]);
});

test('tam sayfa belgenin tamamını çeker', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const out = join(yeniDizin('tam'), 'tam.png');
  const r = await shoot(`${base}/uygulama.html`, { out, viewport: '800x600', fullPage: true, masks: ['.kisisel'] });
  // Belge 800 × 1000 CSS px.
  assert.deepEqual({ w: r.width, h: r.height }, { w: 1600, h: 2000 });
  // Görüntü alanının dışındaki alt bant (#5a6878) da görüntüdedir.
  assert.deepEqual(await pikselRengi(out, 800, 1940), [90, 104, 120]);
  assert.deepEqual(await pikselRengi(out, 600, 280), MAGENTA);
});

test('bekleme süresi geç çizilen içeriği yakalar', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const dizin = yeniDizin('bekleme');
  // .gec kutusu yüklemeden 2,5 sn sonra maviye döner; merkezi CSS (650,350) = piksel (1300,700).
  const hemen = join(dizin, 'hemen.png');
  await shoot(`${base}/uygulama.html`, { out: hemen, viewport: '800x600' });
  assert.deepEqual(await pikselRengi(hemen, 1300, 700), BEYAZ);
  const sonra = join(dizin, 'sonra.png');
  await shoot(`${base}/uygulama.html`, { out: sonra, viewport: '800x600', waitMs: 3500 });
  assert.deepEqual(await pikselRengi(sonra, 1300, 700), [0, 0, 255]);
});

test('yerel dosya: boşluk ve Türkçe karakterli yol ve file: URL', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const kopya = turkceKopya();
  const yoldan = join(dirname(kopya), 'görüntü 1.png');
  const r1 = await shoot(kopya, { out: yoldan, viewport: '800x600', masks: ['.kisisel'] });
  assert.deepEqual(r1, { out: yoldan, width: 1600, height: 1200 });
  assert.deepEqual(await pikselRengi(yoldan, 600, 280), MAGENTA);

  const urlden = join(dirname(kopya), 'görüntü 2.png');
  const r2 = await shoot(pathToFileURL(kopya).href, { out: urlden, viewport: '800x600' });
  assert.deepEqual({ w: r2.width, h: r2.height }, { w: 1600, h: 1200 });
});

test('seçici ya da maske eşleşmezse ShootInputError ve dosya yazılmaz', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const dizin = yeniDizin('eslesmez');
  const durumlar = [
    [{ selector: '.yok' }, /bulunamadı/],
    [{ selector: '.satir' }, /2 öğeyle eşleşti \(2 görünür, 0 gizli\)/],
    // İlk eşleşme gizli, ikincisi görünür: neden "gizli" değil çoklu eşleşmedir.
    [{ selector: '.menu' }, /2 öğeyle eşleşti \(1 görünür, 1 gizli\)/],
    [{ selector: '.gizli' }, /görünür bir öğeyle eşleşmedi: \.gizli \(öğe gizli\)/],
    [{ masks: ['.kisisel', '.yok'] }, /\.yok/],
    [{ masks: ['div['] }, /maske/i],
    [{ selector: 'div[' }, /seçici/i],
  ];
  for (const [i, [secenek, desen]] of durumlar.entries()) {
    const out = join(dizin, 'e' + i + '.png');
    await assert.rejects(
      shoot(`${base}/uygulama.html`, { out, viewport: '800x600', ...secenek }),
      (hata) => hata instanceof ShootInputError && desen.test(hata.message),
      JSON.stringify(secenek)
    );
    assert.equal(existsSync(out), false, JSON.stringify(secenek));
  }
});

test('HTTP hata durumu ve olmayan dosya gezinme hatasıdır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const dizin = yeniDizin('http');
  const out = join(dizin, 'yok.png');
  await assert.rejects(
    shoot(`${base}/yok.html`, { out, viewport: '800x600' }),
    (hata) => hata instanceof ShootInputError && /404/.test(hata.message)
  );
  await assert.rejects(
    shoot(pathToFileURL(join(dizin, 'yok.html')).href, { out, viewport: '800x600' }),
    ShootInputError
  );
  assert.equal(existsSync(out), false);
});

test('geçersiz girdi tarayıcı açılmadan ShootInputError', async () => {
  const url = `${base}/uygulama.html`;
  const out = join(tmp, 'gecersiz.png');
  const durumlar = [
    [url, { out, viewport: '800' }],
    [url, { out, viewport: '0x600' }],
    [url, { out, viewport: '800x0' }],
    [url, { out, viewport: 'enxboy' }],
    [url, { out, viewport: '800x600x2' }],
    [url, { out, viewport: '99999x600' }],
    [url, { out, viewport: 800 }],
    [url, {}],
    [url, { out: '' }],
    [url, { out: join(tmp, 'ekran.jpg') }],
    [url, { out: tmp }],
    [url, { out, masks: '.kisisel' }],
    [url, { out, masks: [''] }],
    [url, { out, selector: '' }],
    [url, { out, waitMs: -1 }],
    [url, { out, waitMs: 1.5 }],
    [url, { out, waitMs: '100' }],
    [url, { out, selector: '.panel', fullPage: true }],
    ['', { out }],
    ['ftp://127.0.0.1/a.html', { out }],
    ['localhost:3000', { out }],
    [join(tmp, 'olmayan.html'), { out }],
  ];
  for (const [adres, secenek] of durumlar) {
    await assert.rejects(shoot(adres, secenek), ShootInputError, adres + ' ' + JSON.stringify(secenek));
  }
  await assert.rejects(shoot(url), ShootInputError);
  assert.equal(existsSync(out), false);
});

// --- Ek testler: CLI ---

test('CLI: başarılı çekim JSON yazar; birden çok --mask', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const out = join(yeniDizin('çıktı klasörü'), 'SUNUM ekranı.png');
  const r = await cliCalistir([
    `${base}/uygulama.html`,
    '--out',
    out,
    '--viewport',
    '800x600',
    '--mask',
    '.kisisel',
    '--mask',
    '.panel',
    '--wait',
    '0',
  ]);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { out, width: 1600, height: 1200 });
  assert.deepEqual(await pikselRengi(out, 600, 280), MAGENTA);
  // .panel merkezi CSS (250,375) = piksel (500,750).
  assert.deepEqual(await pikselRengi(out, 500, 750), MAGENTA);
});

test('CLI: yerel Türkçe yol ve --selector; seçici yoksa 2', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const kopya = turkceKopya();
  const out = join(dirname(kopya), 'seçili.png');
  const r = await cliCalistir([kopya, '--out', out, '--viewport', '800x600', '--selector', '.panel']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { out, width: 600, height: 300 });

  const yok = await cliCalistir([kopya, '--out', join(dirname(kopya), 'yok.png'), '--selector', '.yok']);
  assert.equal(yok.status, 2, yok.stderr);
  assert.match(yok.stderr, /bulunamadı/);
});

test('CLI: hatalı argümanlar 2', () => {
  const out = join(tmp, 'cli.png');
  const url = 'http://127.0.0.1:9/';
  for (const args of [
    [],
    [url],
    [url, '--out'],
    [url, '--out', '--full'],
    [url, '--out', out, '--bilinmeyen'],
    [url, '--out', out, '--viewport', '800'],
    [url, '--out', out, '--viewport', '800x600', '--viewport', '800x600'],
    [url, '--out', out, '--wait', '-5'],
    [url, '--out', out, '--wait', 'beş'],
    [url, '--out', out, '--mask'],
    [url, '--out', out, '--selector', '.a', '--full'],
    [url, url, '--out', out],
    [url, '--out', join(tmp, 'cli.jpg')],
  ]) {
    const r = spawnSync(process.execPath, [SHOOT, ...args], { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.status, 2, args.join(' ') + '\n' + r.stderr);
    assert.ok(r.stderr.length > 0, args.join(' '));
  }
  assert.equal(existsSync(out), false);
});
