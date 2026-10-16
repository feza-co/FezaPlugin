# Anlatı İskeletleri

Adım 5'te sayfa sırası bu dosyadan kurulur. Yarışma tipi yarışma kartından (Adım 1) gelir. `DEMO_SCRIPT_<proje>.md` varsa içerik ipuçları, süre ve canlı demonun yeri oradan alınır (Bölüm 4). Bileşenlerin HTML'i `references/components.md`, rakamların kanıt kuralları `references/evidence-ledger.md` dosyasındadır.

## 1. İskeletler

| Yarışma tipi | Ana sayfa | Sıra |
|--------------|----------:|------|
| Sponsorlu / kurumsal hackathon (Grid Up) | 8–12 + ek | kapak (iddia + motif) → jürinin kendi rakamları → problem (somut senaryo) → çözümün özü (kanıt grafiği) → nasıl çalışır (3 adım) → kullanıcı ne görür (ekran) → neden biz (rozetli 3–4 sayfa) → mevcut yaklaşımlardan fark → kapanış (talep + pilot + demoya geçiş) → ekler (sınırlar, yöntem, kaynaklar, yedek soru sayfaları) |
| Açık hackathon (MLH / Devpost) | 3–6 | ne yaptık (tek cümle) → canlı demo → nasıl çalışır → çalıştığının kanıtı → sonraki adım |
| Demo day / girişim (yalnız istenirse) | 10–12 | problem → çözüm → neden şimdi → pazar → ürün → çekiş → iş modeli → rekabet → ekip → talep |

Seçim kuralları:

- Tip yarışma kartından okunur. Demo day iskeleti yalnız kullanıcı açıkça isterse kullanılır.
- Ekler ana sayfa sayısına girmez; soru-cevapta açılır.
- Açık hackathonda ürün puanlanır, sunum teşvik edilmez (MLH kuralları). Sunum demoyu destekler, onun yerini almaz.

### 1.1 Sponsorlu / kurumsal hackathon

| Sayfa | Adet | Taşıdığı mesaj | Önerilen bileşen | Tipik köken |
|-------|-----:|----------------|------------------|-------------|
| Kapak | 1 | Projenin tek iddiası | `.h1` + `.motif` | — |
| Jürinin kendi rakamları | 1 | Problemin jüri için büyüklüğü, jürinin yayımladığı veriyle | `.stat` / `.bignum` | `dis-kaynak` |
| Problem | 1 | Somut senaryo: kim, ne zaman, ne kaybediyor | `.kart` ya da `.band-zemin` | `dis-kaynak`, `tahmin` |
| Çözümün özü | 1 | Çözümün işe yaradığının görsel kanıtı | `.grafik` | `olcum`, `test-senaryosu`, `simulasyon` |
| Nasıl çalışır | 1 | Üç adımlık işleyiş | `.adim` | — |
| Kullanıcı ne görür | 1 | Gerçek arayüz, açıklamalı | `.ekran` + `.cap` | ekran görüntüsü, "örnek veri" |
| Neden biz | 3–4 | Her sayfada tek gerekçe; rozetler ilerlemeyi gösterir | `.rozetler`, `.rozet.on` + `.stat` | `olcum`, `test-senaryosu` |
| Mevcut yaklaşımlardan fark | 1 | Mevcut çözümle karşılaştırma | `.tablo` | `dis-kaynak`, `olcum` |
| Kapanış | 1 | Talep, pilot önerisi, demoya geçiş | `.h1` + `.motif` | `tasarim-hedefi` |
| Ekler | — | Sınırlar, yöntem, kaynaklar, yedek soru sayfaları | `.tablo`, `.band-zemin` | defterdeki tüm kökenler |

### 1.2 Açık hackathon

| Sayfa | Taşıdığı mesaj | Önerilen bileşen |
|-------|----------------|------------------|
| Ne yaptık | Tek cümle: ne yapıyor, kimin için | `.h1` + `.alt` |
| Canlı demo | Demoya geçiş; tek ekran görüntüsü demo çökerse yedektir | `.ekran` + `.cap` |
| Nasıl çalışır | Üç adımlık işleyiş | `.adim` |
| Çalıştığının kanıtı | Test, ölçüm ya da benchmark sonucu | `.stat` ya da `.grafik` |
| Sonraki adım | Sınır → sonraki adım satırları (Bölüm 3) | `.tablo` |

Sponsor ödülüne katılınıyorsa sponsorun gereksinimi "ne yaptık" ve canlı demo sayfalarında görünür; ana demo akışında yer almayan gereksinim jüriye ulaşmaz.

### 1.3 Demo day / girişim

On sayfa türü sabittir. Pazar ve çekiş rakamları defterde kayıtlıdır: pazar büyüklüğü `dis-kaynak` ya da `tahmin` kökenlidir ve varsayımları ektedir. Sınırlar, talep sayfasından sonra ek olarak yer alır.

## 2. Sayfa kuralları

| Kural | Uygulama | Denetim |
|-------|----------|---------|
| Başlık bir iddia cümlesidir | `.h1` konu adı değil, savunulan bir cümledir: "Test sonuçları" yerine "Uyarı, eşik aşılmadan önce gelir". En çok 2 satır. | S1, S2 |
| Her sayfa tek mesaj taşır ve görsel kanıt içerir | Kanıt öğesi: rakam kutusu, grafik, ekran görüntüsü, adım dizisi ya da tablo. İkinci mesaj ayrı sayfaya ya da notlara gider. | Görsel öz-denetim (`references/verification.md`) |
| Rakamın yanında köken etiketi bulunur | Rakam `data-kanit` taşıyan öğenin içindedir; `.ev` köken etiketini taşır. Kaynak satırı `data-rakam-muaf` taşır. | S12, S13 |
| Çıkarılan ayrıntı kaybolmaz | Sayfadan çıkarılan metin `aside.notes` öğesine ve `SUNUM_KANIT_<proje>.md` dosyasının 6. bölümüne (sayfa başına konuşma notları) yazılır. | S5 (≤ 60 kelime) |
| Sınır cevapsız kalmaz | Her satır: sınır → neden → cevap ya da sonraki adım (Bölüm 3). | Kalite kapısı, "Sınırlar ve cevapları" |
| Her ana sayfa jüriye bağlanır | Sayfa bir rubrik maddesine ya da sponsor problemine karşılık gelir; eşleme `SUNUM_KANIT_<proje>.md` dosyasının 4. bölümüne (jüri kartı) yazılır. | Kalite kapısı, "Jüri uyumu" |
| Okuma sırası görsel sırayla aynıdır | DOM sırası: üst etiket → başlık → içerik → köken etiketi → kaynak. | Görsel öz-denetim |
| Kapak ve kapanış aynı motifi taşır | `.motif` kapakta ve kapanışta tekrar edilir. | — |

## 3. Sınırlar sayfası şablonu

Kurallar:

- Her satır üç parçalıdır: sınır → neden → cevap ya da sonraki adım. Cevabı henüz olmayan sınır için sonraki adım (pilot, deney, ölçüm) yazılır. "Sınırlarımız var" deyip ne yapılacağını söylememek anti-hedeftir.
- Dayanak: çürütmeli iki taraflı mesaj, tek taraflı mesajdan; o da çürütmesiz iki taraflı mesajdan daha ikna edicidir (O'Keefe 1999; `references/research-basis.md`).
- Sayfa başına en çok 3 sınır yazılır (S5, ≤ 60 kelime). Fazlası ikinci bir sınırlar sayfasına gider. Tam liste kanıt dosyasındadır.
- Sonraki adımdaki rakamlar (pilot süresi, ölçüm sayısı) da defterdedir; kökenleri `tasarim-hedefi` olur.

Yeri:

| İskelet | Sınırlar nerede |
|---------|-----------------|
| Sponsorlu / kurumsal | Eklerin ilk sayfası. Kapanış sayfası tek satırla bu eke atıf verir ve sonraki adımı söyler. |
| Açık hackathon | "Sonraki adım" sayfası; sığmazsa ayrı sayfa. |
| Demo day | Talep sayfasından sonra ek. |

Sayfa içeriği:

| Öğe | İçerik | Örnek (nötr) |
|-----|--------|--------------|
| `.kicker` | Büyük harfle yazılmış üst etiket (CSS dönüşümü yok) | SINIRLAR VE CEVAPLARI |
| `.h1` | Sınırları sahiplenen iddia cümlesi | "Saha verisi henüz yok; pilotta ölçmeyi öneriyoruz" |
| `.tablo` başlık satırı | İki sütun | "Sınır ve nedeni" · "Cevap ya da sonraki adım" |
| `.tablo` satırları (en çok 3) | Bir satırda bir sınır | "Tek senaryoda test edildi: saha erişimi yoktu" · "Pilotta gerçek veriyle ölçülür" |
| `.foot` | Yalnız sayfa numarası | — |
| `aside.notes` | Her sınırın uzun açıklaması | — |

Kanıt dosyasındaki karşılığı (`SUNUM_KANIT_<proje>.md`, 3. bölüm):

```markdown
## 3 Sınırlar ve cevapları

| # | Sınır | Neden | Cevap ya da sonraki adım | Kanıt | Sayfa |
|---|-------|-------|--------------------------|-------|-------|
| 1 | <sınır> | <neden> | <cevap ya da sonraki adım; kim, ne zaman> | K<n> | <sayfa no> |
```

## 4. `DEMO_SCRIPT_<proje>.md` bölüm → sayfa eşlemesi

`DEMO_SCRIPT_<proje>.md`, `/feza-toolkit:demo-script` çıktısıdır. Deck bu dosyayı tekrar üretmez, girdi olarak okur.

Kurallar:

- Sayfa türleri ve sırası iskeletten (Bölüm 1) gelir. DEMO_SCRIPT her sayfanın içerik ipucunu, süresini ve canlı demonun yerini verir. Bölüm sırası iskelet sırasıyla çelişirse iskelet sırası geçerlidir: ör. `7. Validation / Test` içeriği çözümün özü sayfasına girer ve bu sayfa neden biz sayfalarından önce kalır.
- Jürinin kendi rakamları DEMO_SCRIPT'ten değil jüri keşfinden (`references/jury-discovery.md`) gelir; `1. Problem` bölümü bu sayfaya yalnız bağlam verir.
- Bölümler numara ve anahtar sözcükle eşleştirilir. Türkçe karakter farkı ("Cozum" / "Çözüm") önemsenmez.
- "Soyle" satırları sayfanın `aside.notes` öğesine ve kanıt dosyasındaki konuşma notlarına alınır.
- "Sayfa N" satırları içerik ipucudur. Başlık iddia cümlesine çevrilir; 60 kelime sınırı geçerlidir.
- "Kanit" satırlarındaki dosyalar defterde `kaynak_turu: dosya` adaylarıdır. DEMO_SCRIPT'teki rakam kendi başına kanıt değildir: gösterdiği dosyadan doğrulanır, doğrulanamazsa sunuma girmez (`references/evidence-ledger.md`).
- Soru-cevap bankası sunuma taşınmaz. En olası sorular, eklerdeki yedek soru sayfalarını seçmek için kullanılır.
- Demo day iskeleti istenmişse DEMO_SCRIPT'ten yalnız süre ve canlı demonun yeri alınır; sayfa türleri iskeletten gelir.

| DEMO_SCRIPT bölümü | Süre | Sponsorlu iskelette | Açık hackathon iskeletinde |
|--------------------|------|---------------------|----------------------------|
| `0. Opening Hook` | 30 sn | Kapak; açılış cümlesi kapak iddiasına dönüşür | Ne yaptık |
| `1. Problem` | 90 sn | Jürinin kendi rakamları + problem (persona → somut senaryo) | Ne yaptık sayfasının alt cümlesi; ayrıntı notlara |
| `2. Cozum Konsepti` | 90 sn | Çözümün özü + nasıl çalışır (3 ana özellik → 3 adım) | Nasıl çalışır |
| `3. Live Demo` | 3 dk | Kullanıcı ne görür (ekran) demodan hemen önce; demo süresince sayfa yok | Canlı demo |
| `4. Mimari + Teknoloji` | 60 sn | Nasıl çalışır sayfasının içinde ya da ek (yöntem) | Notlar ya da ek |
| `5. Sayisal Kanitlar` | 90 sn | Neden biz rakam kutuları | Çalıştığının kanıtı |
| `6. Standart Uyumu` | 60 sn | Neden biz rozeti ya da mevcut yaklaşımlardan fark | Notlar |
| `7. Validation / Test` | 60 sn | Çözümün özü (kanıt grafiği) ya da neden biz | Çalıştığının kanıtı |
| `8. Closing` | 30 sn | Kapanış (talep + pilot + demoya geçiş) | Sonraki adım |
| `9. Q&A` | 3–5 dk | Ekler: sınırlar, yöntem, kaynaklar, yedek soru sayfaları | Sayfa yok; sınırlar sonraki adım sayfasında |

Süreler kullanıcının DEMO_SCRIPT dosyasındaki değerlerden okunur; tablodaki süreler standart akışın değerleridir.

## 5. Süre → sayfa sayısı

Kurallar:

- Süre kaynağı: DEMO_SCRIPT bölüm süreleri; yoksa yarışma kartındaki süre (Adım 1).
- Sahnede yaklaşık 1 sayfa/dakika hesaplanır. Ana sayfa sayısı, sunuma kalan dakikadır: toplam süreden canlı demo ve soru-cevap düşülür, sonuç tam sayıya yuvarlanır.
- Sonuç iskeletin aralığına çekilir. Alt sınıra çekildiğinde sayfa başına süre 1 dakikanın altına iner; bu durum Adım 9 raporunun süre satırında belirtilir. Üst sınırı aşan süre demoya ve soruya bırakılır.
- Ekler sayılmaz. Kısaltmada çıkan sayfalar eke iner.
- Açık hackathonda MLH kuralı geçerlidir: demo videosu ≤ 2 dk; jüri proje başına 4 dk planlar (yaklaşık 2 dk sunum ve demo, 1 dk soru, 1 dk geçiş).

| Durum | Sunuma kalan süre | Ana sayfa |
|-------|-------------------|----------:|
| Açık hackathon, MLH tipi masa (proje başına 4 dk) | ≈ 1 dk + demo | 3 (alt sınır) |
| Açık hackathon, 6 dk sahne, 2 dk demo | 4 dk | 4 |
| Sponsorlu, 10 dk sahne, 3 dk demo, soru ayrı | 7 dk | 8 (alt sınır) |
| Sponsorlu, 15 dk sahne, 3 dk demo | 12 dk | 12 |
| Demo day, 10 dk | 10 dk | 10 |

Kısaltma sırası (her adım bir sayfa düşürür; uzatma ters sırayla yapılır):

| İskelet | Sıra | Hiç çıkarılmayan sayfalar |
|---------|------|---------------------------|
| Sponsorlu / kurumsal (12 → 8) | 1. Neden biz 4 → 3 sayfa. 2. Mevcut yaklaşımlardan fark eke iner. 3. Canlı demo varsa "kullanıcı ne görür" eke iner (demo aynı ekranı gösterir; demo çökerse ekten açılır). 4. Neden biz 3 → 2 sayfa. | Kapak, jürinin kendi rakamları, problem, çözümün özü, nasıl çalışır, kapanış |
| Açık hackathon (6 → 3) | 1. Ayrı sınırlar sayfası "sonraki adım" sayfasına katılır (en çok 3 satır). 2. "Nasıl çalışır" demo sırasında anlatılır, metni notlara gider. 3. Canlı demo sayfası kalkar; "ne yaptık" sayfası demoya geçer. | Ne yaptık, çalıştığının kanıtı, sonraki adım |
| Demo day (12 → 10) | Süre 11–12 dakikaysa ürün ve çekiş sayfaları ikişer sayfaya bölünebilir; 10 dakikanın altında da on sayfa türü korunur. | On sayfa türünün tümü |
