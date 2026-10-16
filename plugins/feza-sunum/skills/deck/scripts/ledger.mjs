#!/usr/bin/env node
/**
 * ledger.mjs — kanıt defterini (SUNUM_KANIT_<proje>.md) ayrıştırır ve doğrular.
 *
 * Kullanım:
 *     node scripts/ledger.mjs <SUNUM_KANIT_<proje>.md>
 *
 * Defter, `## Kanıt Defteri` başlığının altındaki ilk ```json kod bloğudur ve
 * kayıtlardan oluşan bir JSON dizisidir. Başlıkta bölüm numarası olabilir
 * (`## 2 Kanıt Defteri`, `## 2. Kanıt Defteri`). Blok aynı bölümde aranır: bir
 * sonraki `#` ya da `##` başlığından sonrası defter sayılmaz. Başka kod
 * bloklarının içindeki satırlar başlık ya da blok sayılmaz.
 *
 * Kayıt kuralları:
 *   id                                     ^K[0-9]+$, defterde tekil
 *   iddia, deger, koken, kaynak_turu,      zorunlu, boş olmayan metin
 *   yol_veya_komut, tarih
 *   koken                                  olcum | test-senaryosu | simulasyon |
 *                                          tasarim-hedefi | tahmin | dis-kaynak
 *   kaynak_turu                            dosya | komut | dis-kaynak
 *   tarih                                  YYYY-MM-DD, gerçek bir takvim günü
 *   birim, commit, ortam, not              isteğe bağlı; verilirse metin
 *
 * Kütüphane olarak:
 *     import { parseLedger, validateLedger, KOKEN_ETIKETLERI, kokenEtiketi,
 *              LedgerError } from './ledger.mjs';
 *
 *   parseLedger(markdown)   Kayıt dizisini döndürür. Başlık ya da blok yoksa,
 *                           blok kapanmamışsa, JSON bozuksa ya da dizi değilse
 *                           LedgerError fırlatır.
 *   validateLedger(kayıtlar) Hata metinlerini döndürür; boş dizi geçerli demektir.
 *   KOKEN_ETIKETLERI        Sunumdaki köken etiketi kalıpları ({tarih},
 *                           {yol_veya_komut} yer tutucularıyla).
 *   kokenEtiketi(kayıt)     Kalıbı kaydın alanlarıyla doldurur; köken
 *                           bilinmiyorsa null döner.
 *
 * Çıkış kodları: 0 defter geçerli | 1 doğrulama hatası var | 2 dosya ya da
 * defter yok, JSON bozuk ya da girdi hatası.
 *
 * Bağımlılık yok: yalnız Node standart modülleri kullanılır.
 */

import { readFileSync, realpathSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// --------------------------------------------------------------------------- #
// Şema
// --------------------------------------------------------------------------- #

export class LedgerError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LedgerError';
  }
}

// Sunumdaki köken etiketleri (plan A.8). Yer tutucular kokenEtiketi ile doldurulur.
export const KOKEN_ETIKETLERI = Object.freeze({
  'olcum': '▸ ölçüm · {tarih}',
  'test-senaryosu': '▸ test senaryomuzda',
  'simulasyon': '▸ simülasyon',
  'tasarim-hedefi': '▸ tasarım hedefi',
  'tahmin': '▸ kaba tahmin',
  'dis-kaynak': 'Kaynak: {yol_veya_komut}, {tarih}',
});

export const KOKENLER = Object.freeze(Object.keys(KOKEN_ETIKETLERI));
export const KAYNAK_TURLERI = Object.freeze(['dosya', 'komut', 'dis-kaynak']);

const ZORUNLU_ALANLAR = ['iddia', 'deger', 'koken', 'kaynak_turu', 'yol_veya_komut', 'tarih'];
const ISTEGE_BAGLI_ALANLAR = ['birim', 'commit', 'ortam', 'not'];
const SECENEKLER = { koken: KOKENLER, kaynak_turu: KAYNAK_TURLERI };

const ID_RE = /^K[0-9]+$/;
const TARIH_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Markdown satır kalıpları. Başlık en çok 3 boşlukla girintili olabilir ve
// isteğe bağlı bir bölüm numarası taşıyabilir.
const DEFTER_BASLIGI_RE = /^ {0,3}##\s+(?:\d+(?:\.\d+)*\.?\s+)?Kanıt Defteri\s*$/;
const BOLUM_SONU_RE = /^ {0,3}#{1,2}(?:\s|$)/;
const CIT_ACILIS_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

// --------------------------------------------------------------------------- #
// Ayrıştırma
// --------------------------------------------------------------------------- #

function citKapanisiMi(satir, cit) {
  const m = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(satir);
  return Boolean(m) && m[1][0] === cit.karakter && m[1].length >= cit.uzunluk;
}

/**
 * `## Kanıt Defteri` bölümündeki ilk ```json bloğunu JSON.parse eder.
 * @param {string} markdown
 * @returns {Array<object>}
 */
export function parseLedger(markdown) {
  if (typeof markdown !== 'string') {
    throw new LedgerError('Kanıt dosyasının içeriği metin olmalı.');
  }
  const satirlar = markdown.replace(/^﻿/, '').split(/\r\n|\r|\n/);

  let baslikBulundu = false;
  let bolumde = false;
  let cit = null; // açık kod bloğu: { karakter, uzunluk, defter, bas }

  for (let i = 0; i < satirlar.length; i++) {
    const satir = satirlar[i];

    if (cit) {
      if (citKapanisiMi(satir, cit)) {
        if (cit.defter) return blokuCoz(satirlar.slice(cit.bas + 1, i), cit.bas + 1);
        cit = null;
      }
      continue;
    }

    const acilis = CIT_ACILIS_RE.exec(satir);
    // Ters tırnaklı çitin bilgi metninde ters tırnak olamaz (satır içi kod olur).
    if (acilis && !(acilis[1][0] === '`' && acilis[2].includes('`'))) {
      const dil = acilis[2].trim().split(/\s+/)[0].toLowerCase();
      cit = {
        karakter: acilis[1][0],
        uzunluk: acilis[1].length,
        defter: bolumde && acilis[1][0] === '`' && dil === 'json',
        bas: i,
      };
      continue;
    }

    if (DEFTER_BASLIGI_RE.test(satir)) {
      baslikBulundu = true;
      bolumde = true;
      continue;
    }
    if (bolumde && BOLUM_SONU_RE.test(satir)) break;
  }

  if (cit && cit.defter) {
    throw new LedgerError(`Kanıt defterinin json bloğu kapanmamış (satır ${cit.bas + 1}).`);
  }
  if (!baslikBulundu) {
    throw new LedgerError('"## Kanıt Defteri" başlığı bulunamadı.');
  }
  throw new LedgerError('"## Kanıt Defteri" bölümünde ```json kod bloğu bulunamadı.');
}

function blokuCoz(govde, satirNo) {
  let veri;
  try {
    veri = JSON.parse(govde.join('\n'));
  } catch (err) {
    throw new LedgerError(
      `Kanıt defterinin JSON'u ayrıştırılamadı (blok satır ${satirNo}): ${err.message}`
    );
  }
  if (!Array.isArray(veri)) {
    throw new LedgerError(
      `Kanıt defteri bir JSON dizisi olmalı (blok satır ${satirNo}, bulunan: ${turAdi(veri)}).`
    );
  }
  return veri;
}

// --------------------------------------------------------------------------- #
// Doğrulama
// --------------------------------------------------------------------------- #

function turAdi(deger) {
  if (deger === null) return 'null';
  if (Array.isArray(deger)) return 'dizi';
  switch (typeof deger) {
    case 'string': return 'metin';
    case 'number': return 'sayı';
    case 'boolean': return 'mantıksal';
    case 'undefined': return 'yok';
    default: return 'nesne';
  }
}

function sahipMi(nesne, alan) {
  return Object.prototype.hasOwnProperty.call(nesne, alan) && nesne[alan] !== undefined;
}

function gercekTarihMi(yil, ay, gun) {
  const t = new Date(0);
  t.setUTCFullYear(yil, ay - 1, gun);
  return t.getUTCFullYear() === yil && t.getUTCMonth() === ay - 1 && t.getUTCDate() === gun;
}

// Zorunlu bir metin alanını denetler; ilk sorunu döndürür (yoksa null).
function zorunluAlanHatasi(kayit, alan) {
  if (!sahipMi(kayit, alan)) return `"${alan}" alanı eksik.`;
  const deger = kayit[alan];
  if (typeof deger !== 'string') return `"${alan}" metin olmalı (bulunan: ${turAdi(deger)}).`;
  if (deger.trim() === '') return `"${alan}" boş olamaz.`;
  if (SECENEKLER[alan] && !SECENEKLER[alan].includes(deger)) {
    return `"${alan}" değeri ${JSON.stringify(deger)} geçersiz; izin verilenler: ${SECENEKLER[alan].join(', ')}.`;
  }
  if (alan === 'tarih') {
    const m = TARIH_RE.exec(deger);
    if (!m) return `"tarih" değeri ${JSON.stringify(deger)} YYYY-MM-DD biçiminde olmalı.`;
    if (!gercekTarihMi(Number(m[1]), Number(m[2]), Number(m[3]))) {
      return `"tarih" değeri ${JSON.stringify(deger)} gerçek bir takvim günü değil.`;
    }
  }
  return null;
}

/**
 * Kayıtları plan A.8 kurallarına göre denetler. Her ihlal için bir hata metni
 * döndürür; boş dizi defterin geçerli olduğu anlamına gelir.
 * @param {Array<object>} entries
 * @returns {string[]}
 */
export function validateLedger(entries) {
  if (!Array.isArray(entries)) {
    return [`Kanıt defteri bir dizi olmalı (bulunan: ${turAdi(entries)}).`];
  }
  const hatalar = [];
  const ilkKullanim = new Map(); // id -> ilk kayıt sırası

  entries.forEach((kayit, i) => {
    const sira = i + 1;
    if (kayit === null || typeof kayit !== 'object' || Array.isArray(kayit)) {
      hatalar.push(`Kayıt ${sira}: nesne olmalı (bulunan: ${turAdi(kayit)}).`);
      return;
    }
    const ad = typeof kayit.id === 'string' && kayit.id.trim() !== '' ? kayit.id : '?';
    const onek = `Kayıt ${sira} (${ad})`;

    // id
    if (!sahipMi(kayit, 'id')) {
      hatalar.push(`${onek}: "id" alanı eksik.`);
    } else if (typeof kayit.id !== 'string') {
      hatalar.push(`${onek}: "id" metin olmalı (bulunan: ${turAdi(kayit.id)}).`);
    } else if (!ID_RE.test(kayit.id)) {
      hatalar.push(`${onek}: "id" değeri ${JSON.stringify(kayit.id)} ^K[0-9]+$ kalıbına uymuyor (örnek: K1).`);
    } else if (ilkKullanim.has(kayit.id)) {
      hatalar.push(`${onek}: "id" tekrarlanıyor; ilk kullanım: kayıt ${ilkKullanim.get(kayit.id)}.`);
    } else {
      ilkKullanim.set(kayit.id, sira);
    }

    for (const alan of ZORUNLU_ALANLAR) {
      const hata = zorunluAlanHatasi(kayit, alan);
      if (hata) hatalar.push(`${onek}: ${hata}`);
    }

    for (const alan of ISTEGE_BAGLI_ALANLAR) {
      if (sahipMi(kayit, alan) && typeof kayit[alan] !== 'string') {
        hatalar.push(`${onek}: "${alan}" isteğe bağlıdır ama verilirse metin olmalı (bulunan: ${turAdi(kayit[alan])}).`);
      }
    }
  });

  return hatalar;
}

/**
 * Kaydın köken etiketini üretir ({tarih} ve {yol_veya_komut} doldurulur).
 * Köken bilinmiyorsa null döner.
 * @param {object} entry
 * @returns {string|null}
 */
export function kokenEtiketi(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (!Object.prototype.hasOwnProperty.call(KOKEN_ETIKETLERI, entry.koken)) return null;
  return KOKEN_ETIKETLERI[entry.koken].replace(
    /\{(tarih|yol_veya_komut)\}/g,
    (_, alan) => (entry[alan] === undefined || entry[alan] === null ? '' : String(entry[alan]))
  );
}

// --------------------------------------------------------------------------- #
// CLI
// --------------------------------------------------------------------------- #

const KULLANIM = 'Kullanım: node scripts/ledger.mjs <SUNUM_KANIT_<proje>.md>\n';

function main(argv) {
  if (argv.includes('-h') || argv.includes('--help')) {
    process.stdout.write(
      KULLANIM +
      '\n' +
      '"## Kanıt Defteri" bölümündeki ```json bloğunu ayrıştırır ve kayıtları\n' +
      'denetler. Çıkış: 0 geçerli, 1 doğrulama hatası, 2 dosya ya da defter yok,\n' +
      'JSON bozuk ya da girdi hatası.\n'
    );
    return 0;
  }
  const bilinmeyen = argv.filter((a) => a.startsWith('-') && a !== '-');
  if (bilinmeyen.length > 0) {
    process.stderr.write(`Girdi hatası: bilinmeyen seçenek: ${bilinmeyen.join(', ')}\n${KULLANIM}`);
    return 2;
  }
  if (argv.length !== 1) {
    process.stderr.write(`Girdi hatası: tek bir kanıt dosyası verilmeli.\n${KULLANIM}`);
    return 2;
  }

  const dosya = resolve(argv[0]);
  let metin;
  try {
    if (!statSync(dosya).isFile()) throw new Error('dosya değil');
    metin = readFileSync(dosya, 'utf8');
  } catch {
    process.stderr.write(`Girdi hatası: kanıt dosyası bulunamadı ya da okunamadı: ${dosya}\n`);
    return 2;
  }

  let kayitlar;
  try {
    kayitlar = parseLedger(metin);
  } catch (err) {
    if (err instanceof LedgerError) {
      process.stderr.write(`Girdi hatası: ${err.message} (${dosya})\n`);
      return 2;
    }
    throw err;
  }

  const hatalar = validateLedger(kayitlar);
  if (hatalar.length > 0) {
    process.stdout.write(
      `Kanıt defterinde ${hatalar.length} hata (${dosya}):\n` +
      hatalar.map((h) => `  - ${h}\n`).join('')
    );
    return 1;
  }
  const kimlikler = kayitlar.map((k) => k.id).join(', ');
  process.stdout.write(
    `Kanıt defteri geçerli: ${kayitlar.length} kayıt${kimlikler ? ` (${kimlikler})` : ''}.\n`
  );
  return 0;
}

// Betik doğrudan çalıştırıldıysa CLI'ı başlat; içe aktarıldığında çalıştırma.
function dogrudanCalistirildiMi() {
  if (!process.argv[1]) return false;
  try {
    const bu = realpathSync.native(fileURLToPath(import.meta.url));
    const giris = realpathSync.native(resolve(process.argv[1]));
    return process.platform === 'win32' ? bu.toLowerCase() === giris.toLowerCase() : bu === giris;
  } catch {
    return false;
  }
}

if (dogrudanCalistirildiMi()) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`Beklenmeyen hata: ${err && err.stack ? err.stack : err}\n`);
    process.exitCode = 2;
  }
}
