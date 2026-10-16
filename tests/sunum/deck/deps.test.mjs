/**
 * deps.test.mjs — önbellek kökü, bağımlılık yükleme ve deps.mjs CLI testleri.
 *
 * Çalıştırma: FEZA_SUNUM_DECK_STRICT=1 node --test tests/sunum/deck/deps.test.mjs
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  PINS,
  ToolMissingError,
  cacheRoot,
  launchChromium,
  loadDeps,
} from '../../../plugins/feza-sunum/skills/deck/scripts/deps.mjs';
import { tarayiciGerekli } from './yardimci.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const DEPS = join(BURASI, '..', '..', '..', 'plugins', 'feza-sunum', 'skills', 'deck', 'scripts', 'deps.mjs');

// Boşluk ve Türkçe karakter içeren boş geçici önbellek kökü.
function bosOnbellek() {
  return mkdtempSync(join(tmpdir(), 'feza sunum önbellek-'));
}

// Playwright'ın wrapInASCIIBox biçimini taklit eder (U+2554 U+2550 U+2557 köşeler,
// U+2551 kenarlar, U+255A U+255D alt köşeler).
function kutula(satirlar) {
  const en = Math.max(...satirlar.map((s) => s.length));
  return [
    '\u2554' + '\u2550'.repeat(en + 2) + '\u2557',
    ...satirlar.map((s) => '\u2551 ' + s.padEnd(en) + ' \u2551'),
    '\u255A' + '\u2550'.repeat(en + 2) + '\u255D',
  ].join('\n');
}

// Playwright 1.64.1'in Linux'ta sistem kütüphanesi eksikken attığı hata:
// mesaj "\n" + kutu; istemci başına "<api>: " ekler.
function kutuphaneEksikHatasi() {
  const hata = new Error(
    '\n' +
      kutula([
        'Host system is missing dependencies to run browsers.',
        'Please install them with the following command:',
        '',
        '    sudo npx playwright install-deps',
        '',
        '<3 Playwright Team',
      ])
  );
  hata.message = 'browserType.launch: ' + hata.message;
  return hata;
}

// playwright.chromium.launch'u fn süresince sahte(n) ile değiştirir; çağrı sayısını döner.
async function launchDegistir(sahte, fn) {
  const { playwright } = await loadDeps(['playwright'], { install: false });
  const chromium = playwright.chromium;
  const eski = Object.getOwnPropertyDescriptor(chromium, 'launch');
  let cagri = 0;
  chromium.launch = async () => {
    cagri++;
    return sahte(cagri);
  };
  try {
    await fn();
  } finally {
    if (eski) Object.defineProperty(chromium, 'launch', eski);
    else delete chromium.launch;
  }
  return cagri;
}

// Promise reddedilirse hatayı, çözülürse null döner.
function hatasiniAl(soz) {
  return soz.then(
    () => null,
    (hata) => hata
  );
}

function ortamGeriYukle(ad, deger) {
  if (deger === undefined) delete process.env[ad];
  else process.env[ad] = deger;
}

test('FEZA_SUNUM_CACHE önceliklidir', () => {
  assert.equal(cacheRoot({ FEZA_SUNUM_CACHE: '/x' }, 'linux', '/home/a'), '/x');
});

test('Windows varsayılanı', () => {
  assert.equal(cacheRoot({ LOCALAPPDATA: 'C:\\L' }, 'win32', 'C:\\Users\\a'), 'C:\\L\\feza-sunum');
});

test('macOS varsayılanı', () => {
  assert.equal(cacheRoot({}, 'darwin', '/Users/a'), '/Users/a/Library/Caches/feza-sunum');
});

test('Linux XDG ve varsayılan', () => {
  assert.equal(cacheRoot({ XDG_CACHE_HOME: '/xdg' }, 'linux', '/home/a'), '/xdg/feza-sunum');
  assert.equal(cacheRoot({}, 'linux', '/home/a'), '/home/a/.cache/feza-sunum');
});

test('kurulum kapalı ve önbellek boşken ToolMissingError', async () => {
  const tmp = bosOnbellek();
  const eskiKok = process.env.FEZA_SUNUM_CACHE;
  const eskiTarayici = process.env.PLAYWRIGHT_BROWSERS_PATH;
  process.env.FEZA_SUNUM_CACHE = tmp;
  try {
    await assert.rejects(
      loadDeps(['playwright'], { install: false }),
      (hata) => hata instanceof ToolMissingError && /Playwright bulunamadı/.test(hata.message)
    );
    // install:false iken önbelleğe hiçbir şey yazılmaz.
    assert.equal(existsSync(join(tmp, 'node')), false);
  } finally {
    ortamGeriYukle('FEZA_SUNUM_CACHE', eskiKok);
    ortamGeriYukle('PLAYWRIGHT_BROWSERS_PATH', eskiTarayici);
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI --check boş önbellekte 2 döner', () => {
  const tmp = bosOnbellek();
  try {
    const r = spawnSync(process.execPath, [DEPS, '--check'], {
      env: { ...process.env, FEZA_SUNUM_CACHE: tmp, FEZA_SUNUM_NO_INSTALL: '1' },
      encoding: 'utf8',
    });
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stdout + r.stderr, /playwright/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('göreli PLAYWRIGHT_BROWSERS_PATH INIT_CWD ya da çalışma dizinine göre mutlaklaştırılır', () => {
  const calisma = bosOnbellek();
  const baslangic = bosOnbellek();
  const kok = bosOnbellek();
  try {
    const kod = [
      `const m = await import(${JSON.stringify(pathToFileURL(DEPS).href)});`,
      "try { await m.loadDeps(['playwright'], { install: false }); } catch {}",
      'console.log(JSON.stringify({ yol: process.env.PLAYWRIGHT_BROWSERS_PATH, cwd: process.cwd() }));',
    ].join('\n');
    const calistir = (ek) => {
      const env = { ...process.env, FEZA_SUNUM_CACHE: kok, FEZA_SUNUM_NO_INSTALL: '1' };
      delete env.INIT_CWD;
      Object.assign(env, { PLAYWRIGHT_BROWSERS_PATH: 'rel-tarayici' }, ek);
      const r = spawnSync(process.execPath, ['--input-type=module', '-e', kod], {
        cwd: calisma,
        env,
        encoding: 'utf8',
      });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      return JSON.parse(r.stdout.trim().split(/\r?\n/).pop());
    };
    // Kurulum alt süreci başka cwd ile çalışır; göreli yol iki yerde farklı çözülmemeli.
    const yalin = calistir({});
    assert.equal(yalin.yol, join(yalin.cwd, 'rel-tarayici'));
    // Playwright gibi önce INIT_CWD (npm betikleri) kullanılır.
    assert.equal(calistir({ INIT_CWD: baslangic }).yol, join(baslangic, 'rel-tarayici'));
  } finally {
    for (const d of [calisma, baslangic, kok]) rmSync(d, { recursive: true, force: true });
  }
});

test('dolu önbellekte loadDeps belgelenen biçimleri döner ve --check 0 döner', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const d = await loadDeps(Object.keys(PINS), { install: false });
  assert.equal(typeof d.playwright.chromium.launch, 'function');
  assert.equal(typeof d['@axe-core/playwright'], 'function');
  assert.equal(typeof d['pdfjs-dist'], 'string');
  assert.ok(existsSync(join(d['pdfjs-dist'], 'build', 'pdf.mjs')));
  const r = spawnSync(process.execPath, [DEPS, '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('Chromium yokken kurulum kapalıysa launchChromium ToolMissingError verir', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const bos = mkdtempSync(join(tmpdir(), 'feza tarayıcı yok-'));
  try {
    const kod = [
      `const m = await import(${JSON.stringify(pathToFileURL(DEPS).href)});`,
      'try {',
      '  const b = await m.launchChromium();',
      '  await b.close();',
      "  console.log('ACILDI');",
      '} catch (e) {',
      "  console.log(e instanceof m.ToolMissingError ? 'TOOLMISSING' : 'BASKA');",
      '  console.log(e.message);',
      '}',
    ].join('\n');
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', kod], {
      env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: bos, FEZA_SUNUM_NO_INSTALL: '1' },
      encoding: 'utf8',
      timeout: 120000,
    });
    assert.match(r.stdout, /TOOLMISSING/, r.stdout + r.stderr);
    assert.match(r.stdout, /Chromium/);
    // Ayrıntıda "<api>:" öneki değil, gerçek neden görünür.
    assert.match(r.stdout, /Executable doesn't exist/);
    assert.doesNotMatch(r.stdout, /browserType\.launch:/);
  } finally {
    rmSync(bos, { recursive: true, force: true });
  }
});

test('sistem kütüphanesi eksikse Chromium kurulmaz; neden ve install-deps ipucu gösterilir', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  let yakalanan;
  const cagri = await launchDegistir(
    () => {
      throw kutuphaneEksikHatasi();
    },
    async () => {
      yakalanan = await hatasiniAl(launchChromium({ install: true }));
    }
  );
  assert.ok(yakalanan instanceof ToolMissingError, String(yakalanan));
  assert.equal(cagri, 1, 'Chromium kurulup yeniden denenmemeli');
  assert.match(yakalanan.message, /Host system is missing dependencies to run browsers/);
  assert.doesNotMatch(yakalanan.message, /browserType\.launch:/);
  assert.doesNotMatch(yakalanan.message, /[\u2550\u2551\u2554\u2557\u255A\u255D]/);
  assert.match(yakalanan.message, /install-deps chromium/);
  // --install sistem kütüphanelerini kuramaz; önerilmez.
  assert.doesNotMatch(yakalanan.message, /--install/);
});

test('Chromium kurulduktan sonra sistem kütüphanesi eksikse install-deps ipucu gösterilir', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  let yakalanan;
  const cagri = await launchDegistir(
    (n) => {
      if (n > 1) throw kutuphaneEksikHatasi();
      const hata = new Error(
        "Executable doesn't exist at /yok/chrome-headless-shell\n" + kutula(['npx playwright install'])
      );
      hata.message = 'browserType.launch: ' + hata.message;
      throw hata;
    },
    async () => {
      yakalanan = await hatasiniAl(launchChromium({ install: true }));
    }
  );
  assert.equal(cagri, 2, 'kurulumdan sonra bir kez yeniden denenmeli');
  assert.ok(yakalanan instanceof ToolMissingError, String(yakalanan));
  assert.match(yakalanan.message, /Host system is missing dependencies to run browsers/);
  assert.match(yakalanan.message, /install-deps chromium/);
});
