# Kanıt Defteri

Adım 4'te kullanılır. Sunumdaki her rakam bu defterdeki bir kayda bağlıdır. Defter `SUNUM_KANIT_<proje>.md` dosyasındadır. Biçimini `scripts/ledger.mjs`, sunumla bağını `scripts/verify-deck.mjs` (S12, S13) denetler. Altı köken türünün her birinden bir örnek taşıyan tam defter: `references/ornek-kanit.md`.

## 1. Defter şeması

Konum ve biçim:

- Defter, `## Kanıt Defteri` başlığının altındaki ilk `json` kod bloğudur. Başlıkta bölüm numarası olabilir (`## 2 Kanıt Defteri`, `## 2. Kanıt Defteri`).
- Blok aynı bölümde olmalıdır: bir sonraki `#` ya da `##` başlığından sonra gelen blok defter sayılmaz. Başka kod bloklarının içindeki satırlar başlık ya da blok sayılmaz.
- Blok, kayıtlardan oluşan bir JSON dizisidir. Bölümde json bloğundan önce aynı kayıtların okunur tablosu yer alır (kimlik, iddia, değer, köken, sunumdaki etiket, sayfa); kaynak ve tarih json bloğundadır. `scripts/ledger.mjs` yalnız json bloğunu okur.

```json
[{ "id": "K1", "iddia": "Sabit eşikten önce uyarı", "deger": "172,5", "birim": "saat",
   "koken": "test-senaryosu", "kaynak_turu": "komut", "yol_veya_komut": "python sim/run.py --senaryo S1",
   "tarih": "2026-10-09", "commit": "a1b2c3d", "ortam": "Windows 11, Python 3.11", "not": "tek senaryo" }]
```

| Alan | Zorunlu | Kural |
|------|:-------:|-------|
| `id` | evet | `^K[0-9]+$` (K1, K2, …); defterde tekil |
| `iddia` | evet | Rakamın desteklediği kısa cümle |
| `deger` | evet | Metin, Türkçe sayı biçimiyle (`Intl.NumberFormat('tr-TR')`: "172,5", "1.700"). JSON sayısı kabul edilmez. Sunumdaki rakam `deger` ve `birim` ile aynıdır; yuvarlama varsa ham değer `not` alanına yazılır. |
| `birim` | hayır | "saat", "ms", "%", "test" |
| `koken` | evet | `olcum`, `test-senaryosu`, `simulasyon`, `tasarim-hedefi`, `tahmin`, `dis-kaynak` (Bölüm 2) |
| `kaynak_turu` | evet | `dosya`, `komut`, `dis-kaynak` |
| `yol_veya_komut` | evet | `dosya`: repo kökünden göreli yol. `komut`: onaylanıp çalıştırılan komutun tam metni. `dis-kaynak`: URL ya da yayın adı. |
| `tarih` | evet | `YYYY-MM-DD`, gerçek bir takvim günü. Komutta çalıştırma günü, dosyada dosyanın tarihi, dış kaynakta yayın tarihi. |
| `commit` | hayır | Kısa commit kimliği (ör. `a1b2c3d`); ölçüm ve test kayıtlarında doldurulur |
| `ortam` | hayır | İşletim sistemi, çalışma zamanı sürümleri |
| `not` | hayır | Çekince, varsayım, ham değer, log dosyası |

Zorunlu alanlar boş olmayan metindir. İsteğe bağlı alan verilirse metin olmalıdır; `null` ya da sayı hata sayılır. Tabloda olmayan alan denetlenmez ve kullanılmaz.

Doğrulama: `node scripts/ledger.mjs SUNUM_KANIT_<proje>.md`

| Çıkış | Anlam | Yapılacak |
|:-----:|-------|-----------|
| 0 | Defter geçerli; kayıt sayısı ve kimlikler yazılır | — |
| 1 | Kural ihlali; her hata `Kayıt N (Kx): …` biçiminde listelenir | Kayıtları düzelt, yeniden çalıştır |
| 2 | Dosya, başlık ya da json bloğu yok; blok kapanmamış; JSON bozuk ya da dizi değil | Konumu ve JSON'u düzelt |

Sunuma bağlama:

- Her rakam `data-kanit="K1"` (birden çok kimlik için `data-kanit="K1,K2"`) taşıyan bir öğenin içinde durur. Kimlik, rakamı içeren en küçük kapsayıcıya konur: rakam kutusu, tablo hücresi ya da `figure.grafik`.
- `data-kanit=""` ya da değersiz `data-kanit` kanıt sayılmaz.
- Sayfa numarası ve kaynak satırı `data-rakam-muaf` taşır.
- S12: atasında (kendisi dahil) `data-kanit` ya da `data-rakam-muaf` olmayan rakamlı metin FAIL olur. S13: defterde olmayan kimlik FAIL olur; defter verilmezse `ok: null`.
- Denetim: `node scripts/verify-deck.mjs SUNUM_<proje>.html --kanit SUNUM_KANIT_<proje>.md`
- Defterde olup sunumda kullanılmayan kayıt hata değildir; konuşma notlarında ya da eklerde kullanılabilir.

## 2. Köken etiketleri

Etiket kalıpları `scripts/ledger.mjs` içindeki `KOKEN_ETIKETLERI` sabitindedir. `{tarih}` ve `{yol_veya_komut}` yer tutucularını `kokenEtiketi(kayıt)` defter kaydından doldurur.

| `koken` | Sunumdaki etiket | Ne zaman | Tipik `kaynak_turu` |
|---------|------------------|----------|---------------------|
| `olcum` | "▸ ölçüm · {tarih}" | Gerçek bir çalıştırmadan elde edilen değer | `komut` |
| `test-senaryosu` | "▸ test senaryomuzda" | Kontrollü test ya da senaryo testi | `komut`, `dosya` |
| `simulasyon` | "▸ simülasyon" | Model ya da sanal ortam çıktısı | `komut`, `dosya` |
| `tasarim-hedefi` | "▸ tasarım hedefi" | Henüz ölçülmemiş hedef değer | `dosya` |
| `tahmin` | "▸ kaba tahmin" | Hesap ya da varsayım | `dosya` |
| `dis-kaynak` | "Kaynak: {yol_veya_komut}, {tarih}" | Jürinin ya da üçüncü tarafın yayımladığı değer | `dis-kaynak` |

Kurallar:

- Etiket, rakamın yanında `.ev` (`data-rol="dipnot"`) öğesinde durur.
- Etiketten sonra " · " ile kısa bir çekince eklenebilir (ör. "▸ simülasyon · tek senaryo"). Çekince `not` alanından gelir.
- Köken, kanıtın gerçekte ne olduğunu söyler. Daha güçlü görünen etiket seçilmez: simülasyon çıktısı "ölçüm", hedef "test senaryosu" diye yazılmaz.

## 3. "Kaynağını göster ya da çıkar" kuralı

Sunumda defterde karşılığı olmayan rakam bulunmaz. Dayanak: otomatik sunum sistemlerinde en zayıf boyut içerik doğruluğu ve sadakatidir (PresentBench; `references/research-basis.md`).

| Durum | Yapılacak |
|-------|-----------|
| Rakam bir dokümanda var (README, test raporu, FezaPlugin çıktısı) | `kaynak_turu: dosya`; `yol_veya_komut` dosya yolu |
| Rakam yalnız çalıştırarak elde edilir | Komut listesine girer (Bölüm 4) |
| Rakam jürinin ya da üçüncü tarafın | `dis-kaynak`; URL ya da yayın adı ve yayın tarihi (`references/jury-discovery.md`) |
| Rakam bir hedef | `tasarim-hedefi`; ölçülmüş gibi sunulmaz |
| Rakam hesapla türetildi | `tahmin`; formül ve varsayımlar `not` alanına, ayrıntı eke |
| Rakam başka bir metinde geçiyor (`DEMO_SCRIPT_<proje>.md`, sunum taslağı) | Kendi başına kanıt değildir; gösterdiği dosyadan ya da komuttan doğrulanır |
| Kaynak bulunamadı ya da komut onaylanmadı | Rakam sayfadan çıkarılır. İddia rakamsız yazılır ya da sayfa değiştirilir. Eksik, kanıt dosyasının "Bilinen Boşluklar" bölümüne yazılır. |
| Rakam içeren ad (standart, sürüm, model: "IEC 104", "Python 3.11"), sayfa numarası, kaynak satırındaki tarih | İddia değildir; `data-rakam-muaf` taşır. `data-rakam-muaf` bir iddiayı defterden kaçırmak için kullanılmaz. |

Kalite kapısında "Kanıt bağlılığı" kriteri %30 ağırlıklıdır. 5 puan için sunumdaki rakamların tümü defterde olmalı, S12 ve S13 geçmelidir (`references/quality-gate.md`).

## 4. Komut onayı akışı

Kullanıcıya sormadan projede komut çalıştırılmaz. Kanıt önce dokümanlardan toplanır; komut yalnız eksik kalan rakamlar için önerilir.

| Adım | İş |
|------|----|
| 1 | Dokümanlardan topla: README, `docs/`, test ve benchmark raporları, CI çıktıları, FezaPlugin çıktıları, `DEMO_SCRIPT_<proje>.md` (okuma sırası `references/input-discovery.md`). Bulunan rakamlar defterlenir. |
| 2 | Eksikleri çıkar: iskeletteki (`references/narrative-skeletons.md`) kanıt sayfalarında rakamı bulunmayan iddialar. |
| 3 | Komutları projenin kendi dosyalarından seç: README, Makefile, `package.json` betikleri, `pyproject.toml`, CI iş akışı. Komut uydurulmaz; belgelenmiş komut yoksa eksik "Bilinen Boşluklar" bölümüne yazılır. `commit` ve `ortam` alanları için gereken okuma komutları da listeye girer. |
| 4 | Listeyi göster, tek soruyla (`AskUserQuestion`) onay al. |
| 5 | Yalnız onaylanan komutları çalıştır (Bölüm 5), sonuçları defterle. |
| 6 | Onaylanmayan ya da sonuç vermeyen komutun rakamı sunuma girmez (Bölüm 3). |

Liste biçimi:

| N | Komut | Ne ölçer | Süre tahmini | Yan etki |
|--:|-------|----------|--------------|----------|
| 1 | `git rev-parse --short HEAD` | Defterin `commit` alanı | < 1 sn | Yok; yalnız okur |
| 2 | `npm test` | Geçen test sayısı (X/Y) | ~2 dk | `coverage/` klasörünü yazabilir |
| 3 | `python sim/run.py --senaryo S1` | Eşikten önce uyarı süresi (saat) | ~5 dk | `out/` altına CSV yazar |
| 4 | `npm run dev` | Ölçmez; ekran görüntüsü için uygulamayı açar | Görüntüler alınana dek, en çok 10 dk | 3000 portunda yerel sunucu açar |
| 5 | `node scripts/shoot.mjs http://127.0.0.1:3000/ --out .feza/deck/<zaman>/ekran-1.png --viewport 1140x780 --mask ".kullanici-adi"` | Ana ekranın görüntüsü | < 1 dk | PNG yazar; maske kişisel veriyi kapatır |

Liste kuralları:

- `N`, komutun log dosyasının numarasıdır (`komut-N.log`).
- Çalışma dizini proje kökü değilse komut sütununda belirtilir.
- Süre tahmini README, CI kayıtları ya da komutun türünden verilir. 10 dakikayı aşması beklenen komut yerine daha dar bir sürümü (tek senaryo, tek test dosyası) önerilir.
- Yan etki sütunu dosya yazmayı, ağdan indirmeyi (`npm install`, `pip install`), port açmayı, veritabanı değişikliğini ve dış servise isteği söyler. Bilinmiyorsa "bilinmiyor" yazılır.
- Ekran görüntüleri listede ayrı satırdır: hangi adres, hangi maske.

Soru: "Kanıt için bu komutları çalıştırayım mı?" Seçenekler:

| Seçenek | Sonuç |
|---------|-------|
| Hepsini çalıştır | Listenin tamamı çalışır |
| Hiçbirini çalıştırma | Eksik rakamlar sunumdan çıkarılır ve "Bilinen Boşluklar" bölümüne yazılır |

Bir kısmını çalıştırmak için ayrı seçenek yoktur; seçenek yalnız etiketini döndürür. Sorunun metni şunu söyler: "Yalnız bazılarını çalıştırmak için Other ile numaraları yaz (ör. `1,3`)." Yalnız yazılan numaralar çalışır; çalışmayanların rakamları "Hiçbirini çalıştırma" satırındaki gibi işlenir.

Eksik yoksa soru sorulmaz. Adım 4'ün soru hakkı birdir: onaydan sonra listeye komut eklenmez. Sonradan gereken rakam sunuma girmez ve "Bilinen Boşluklar" bölümüne yazılır.

## 5. Çalıştırma güvenliği

| Kural | Uygulama |
|-------|----------|
| Yalnız onaylı komut | Listede gösterilen metin birebir çalıştırılır; argüman, dizin ve sıra değişmez. Çıktı yönlendirmesi dışında ekleme yapılmaz. |
| 10 dk zaman aşımı | Komut başına 600000 ms (Bash aracının zaman aşımı). Aşılırsa süreç durdurulur, rakam alınmaz, durum log'a ve "Bilinen Boşluklar" bölümüne yazılır. Sunucu komutu görüntüler alınınca, en geç 10 dakikada durdurulur. |
| Çıktı dosyası | stdout ve stderr birlikte `.feza/deck/<zaman>/komut-N.log` dosyasına yazılır. `<zaman>` bu çalıştırmanın `YYYYMMDD-HHMMSS` klasörüdür; `N` listedeki sıradır. Log teslim değildir. |
| Sıfırdan farklı çıkış kodu | Çıktı yine okunur. Rakam yalnız çıktıda açıkça yazıyorsa alınır (ör. "12 passed, 2 failed" → 12/14) ve başarısızlık sayfada gizlenmez. |
| Defter kaydı | `kaynak_turu: komut`; `yol_veya_komut` onaylanan komut; `tarih` çalıştırma günü; `commit` ve `ortam` doldurulur; `not` log dosyasını anar. Benchmark sonucu koşullarıyla (ortam, commit, senaryo) verilir. |
| Gizli bilgi | Log'dan yalnız rakam ve sayım alınır. Log'da parola, token ya da kişisel veri görülürse defterde, sunumda ve notlarda kullanılmaz. |

## 6. Ekran görüntüsü (`scripts/shoot.mjs`)

Komut:

```bash
node scripts/shoot.mjs <url> --out <png> [--viewport WxH] [--mask <css>]... [--selector <css>] [--wait <ms>] [--full]
```

| Argüman | Anlam |
|---------|-------|
| `<url>` | `http://`, `https://` ya da `file://` adresi; yerel HTML dosyasının yolu da verilebilir (boşluk ve Türkçe karakter içerebilir) |
| `--out FILE` | PNG çıktısı (`.png` uzantılı); `.feza/deck/<zaman>/ekran-N.png`. Üst klasörler oluşturulur. |
| `--viewport WxH` | Görüntü alanı, CSS px (100–4096); varsayılan `1440x900`. Görüntü `deviceScaleFactor` 2 ile alınır: 1440x900 → 2880 × 1800 piksel. `.ekran` bileşeni için `1140x780` verilir (2280 × 1560 piksel): görüntü bileşenin 760 × 520 oranında olmalıdır, yoksa sıkışır (`references/components.md`, 2.8). |
| `--mask CSS` | Üzerine `#FF00FF` kutu çizilecek öğe; birden çok kez verilebilir |
| `--selector CSS` | Yalnız bu öğenin görüntüsü; tek bir görünür öğeyle eşleşmeli |
| `--wait MS` | Ağ boşa çıktıktan sonra ek bekleme, 0–120000 ms; varsayılan 0 |
| `--full` | Tüm sayfa; `--selector` ile birlikte verilemez |

Seçiciler Playwright seçicisidir (CSS; `text=` ve `xpath=` önekleri de çalışır). stdout'a `{ "out": "<mutlak yol>", "width": 2880, "height": 1800 }` yazılır. Çıkış kodları: 0 başarılı; 2 adrese ulaşılamadı, gezinme hata verdi (HTTP ≥ 400 dahil), seçici ya da maske bulunamadı, argüman hatalı ya da Chromium yok. 1 kullanılmaz.

Maske kuralları:

- Ekran örnek veriyle (seed, fixture, kurgusal kayıt) açılır. Gerçek kullanıcı verisi içeren ekran sunuma girmez; maske ikinci güvencedir.
- Kişisel veri gösteren her öğe (ad, e-posta, telefon, adres, kimlik ya da hesap numarası, oturum bilgisi) `--mask` ile verilir.
- Hiçbir öğeyle eşleşmeyen maske hatadır (çıkış 2) ve maskesiz görüntü yazılmaz. Seçici düzeltilir, görüntü yeniden alınır.
- Görüntü alındıktan sonra PNG okunur. Maskelenmemiş kişisel veri görülürse maske eklenir ve görüntü yeniden alınır.

Sunumda:

- Görüntü base64 `data:` URI olarak gömülür (S14) ve anlamlı bir `alt` metni taşır (S16).
- `.ekran` bileşeninin `.cap` (`data-rol="dipnot"`) satırı "Arayüzden görüntü · örnek veri" etiketini taşır.
- Görüntünün içindeki rakamlar sayfa metni olmadığı için S12 onları görmez. Aynı rakam sayfa metninde iddia olarak geçerse defterlenir.
- Chromium yoksa (çıkış 2) repodaki mevcut ekran görüntüleri, kişisel veri içermiyorsa kullanılır. Uygun görüntü yoksa ekran sayfası eke iner ya da çıkarılır; eksik "Bilinen Boşluklar" bölümüne yazılır.
