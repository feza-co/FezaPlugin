# Jüri Keşfi

Bu belge akışın 2. adımını (jüri keşfi ve palet) tanımlar. Sunumun tarzı tek bir kalıptan gelmez, jüriden türetilir:
renk jüri ya da sponsorun kurumsal renginden, dil jürinin sektör dilinden, açılış jürinin kendi yayımladığı rakamlardan
alınır. Bölümler aşağıdaki sırayla işlenir.

Her bulgu `SUNUM_KANIT_<proje>.md` dosyasının "Jüri kartı ve kaynakları" bölümüne `Alan | Değer | Kaynak | Tarih`
satırı olarak yazılır. Web kaynaklarında tarih erişim tarihidir. Kaynağı ve tarihi olmayan bulgu sunumda kullanılmaz.

## 1. Organizatör kuralları

Yarışma kartında (Adım 1) kullanıcıdan alınan bilgi yeniden sorulmaz. Bu adımda aynı bilgi organizatörün belgesiyle
doğrulanır ve kaynağı eklenir. Belge ile kullanıcının cevabı çelişirse kullanıcının cevabı uygulanır ve çelişki jüri
kartına not edilir.

| Bilgi | Nerede aranır | Sunuma etkisi |
|-------|---------------|---------------|
| Süre (sunum, demo, soru) | Şartname, katılımcı rehberi, yarışma sayfası, jüri planı | Sayfa sayısı; sahnede yaklaşık 1 sayfa/dakika (`references/narrative-skeletons.md`) |
| Teslim biçimi | Şartname, teslim platformunun yarışma sayfası | PDF ya da HTML teslim edilir. Yalnız PPTX kabul ediliyorsa deck PPTX üretmez; kullanıcıya PDF teslimi önerilir ve durum "Bilinen Boşluklar" bölümüne yazılır |
| Rubrik (puanlama tablosu) | Şartname, jüri planı | Her ana sayfa bir rubrik maddesine ya da sponsor problemine bağlanır; eşleme jüri kartına `rubrik maddesi → sayfa` olarak yazılır (kalite kapısı "Jüri uyumu" kriteri, `references/quality-gate.md`) |
| Sponsor problemi ya da yarışma kolu | Şartname, sponsorun yarışma sayfası | Sponsor gereksinimi ana akışta görünür; "problem" ve "çözümün özü" sayfaları bu probleme bağlanır |
| Jüri bileşimi | Jüri listesi, yarışma sayfası | Tarz önerisi (`references/style-catalog.md`, "Uyduğu jüri" sütunu) |
| Marka kiti ya da katılımcı rehberindeki görsel kurallar | Organizatörün ve sponsorun kurumsal kimlik ya da basın sayfası | Renk (bölüm 2) ve logo (bölüm 7) |

Açık hackathonlarda (MLH kuralları) sunum teşvik edilmez, ürün puanlanır. Demo videosu en fazla 2 dakikadır ve jüri
proje başına 4 dakika planlar. Bu nedenle açık hackathon sunumu 3–6 sayfalık, demo odaklı iskeleti kullanır.

## 2. Marka rengi kaynak sırası

Renk, sponsorlu ya da kurumsal yarışmada sponsorun (yarışma kolunun sahibinin), diğer yarışmalarda jüriyi oluşturan
ya da yarışmayı düzenleyen kurumun rengidir. Kaynaklar aşağıdaki sırayla denenir; ilk sonuç veren kaynak kullanılır.

| Sıra | Kaynak | Nasıl okunur | Not |
|-----:|--------|--------------|-----|
| 1 | Resmî marka kiti (kurumsal kimlik kılavuzu, basın kiti) | Kılavuzda ana (birincil) renk olarak verilen hex değeri | En güvenilir kaynak; birden çok renk varsa ana renk alınır |
| 2 | Logo SVG dosyasının renkleri | `fill`, `stroke` ve `stop-color` değerleri; nötr renkler (beyaz, siyah, gri) dışında en çok kullanılan renk | Logo yalnız raster biçimdeyse bu basamak atlanır |
| 3 | Sitenin `<meta name="theme-color">` etiketi ve CSS değişkenleri | Etiketin `content` değeri; `--primary`, `--brand` gibi rol adı taşıyan değişkenler | `theme-color` Baseline değildir ve her sitede bulunmaz; CSS değişkeninin adı rengin rolünü göstermelidir |

Kurallar:

- Bulunan renk jüri kartına hex değeri, kaynak URL'si ya da belge adı ve erişim tarihiyle yazılır.
- Marka rengi dekorda olduğu gibi kullanılır. Metin tonu yalnız AA'yı sağlayana kadar koyulaştırılır (bölüm 3).
- Hiçbir kaynak sonuç vermezse ya da web erişimi yoksa, belgenin sonundaki tek soru sorulur.

## 3. `palette.mjs` kullanımı

Palet, marka renginden `scripts/palette.mjs` ile türetilir. Kabukta `#` yorum başlatabileceği için hex değeri tırnak
içinde yazılır.

| Komut | Çıktı |
|-------|-------|
| `node scripts/palette.mjs --brand "#ff671e"` | JSON: `tokens` (8 token) ve `contrast` (oranlar, yuvarlanmamış) |
| `node scripts/palette.mjs --brand "#ff671e" --css` | Tek satır `:root{--zemin:…;…;--cizgi:…}`; şablonun `:root` bloğunun yerine konur |
| `node scripts/palette.mjs --brand "#ff671e" --bg "#f5f7f9"` | Beyaz dışında açık bir zemin için aynı türetme |

Örnek (Grid Up turuncusu):

```text
$ node scripts/palette.mjs --brand "#ff671e" --css
:root{--zemin:#ffffff;--metin:#1d2733;--metin-ikincil:#5a6878;--vurgu-dekor:#ff671e;--vurgu-metin:#cd4b00;--vurgu-zemin:#fff2ed;--vurgu-uzeri:#ffffff;--cizgi:#e3e7ec}
```

Çıktıda bakılacaklar:

| Alan | Anlamı | Karar |
|------|--------|-------|
| `contrast["vurgu-metin/zemin"]` | Metinde kullanılacak marka tonunun kontrastı | ≥ 4,5:1 olmalıdır; palet ilk ≥ 4,5:1 değerde durur (örnekte `#cd4b00`, 4,56:1) |
| `contrast["vurgu-dekor/zemin"]` | Marka renginin kendisinin kontrastı | Yalnız bilgi; dekor metin değildir (örnekte 2,91:1; yalnız şerit, kısa çizgi ve ikon) |
| stderr uyarısı | Koyu zeminde metin token'ları 4,5:1'i sağlamadı | Palet yalnız koyulaştırır; açık zemin seçilir ya da koyu tarzın kuralı uygulanır (`references/style-catalog.md`) |

Çıkış kodları: `0` başarılı, `2` girdi hatası (geçersiz hex, eksik ya da bilinmeyen argüman). Token kuralları, dekor ve
metin ayrımı ve uç renk örnekleri `references/palette.md` içindedir.

## 4. Font

- Sunum her zaman sistem font yığınını kullanır: `"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`.
- Marka fontu indirilmez ve sunuma gömülmez. Lisanslı bir marka fontu yalnız adıyla jüri kartına yazılır.
- PDF'e, render sırasında kullanılan sistem fontu gömülür; `scripts/render.mjs` gömülü font durumunu denetler.
- Segoe UI bulunmayan makinede (Linux, macOS) yığındaki yedek font kullanılır ve satır kırılımı değişir. Başlıkta ve
  kutularda pay bırakılır. Sunum, gösterileceği makinede yeniden render edilip doğrulanır (`references/verification.md`).

## 5. Sektör dili

Sunum, jürinin her gün kullandığı adlarla konuşur. Terimler sponsorun raporlarından, şartnameden ve sektörün düzenleyici
kurumunun yayınlarından toplanır; her terim kaynağıyla jüri kartına yazılır.

| Terim türü | Grid Up örneği (elektrik dağıtımı) | Nereden |
|------------|------------------------------------|---------|
| Düzenleyici kurum | EPDK | Düzenleyicinin sitesi, sponsorun faaliyet raporu |
| Standart | IEC 104, IEC 62443 | Şartname, sponsorun teknik dokümanları |
| Sistem adı | SCADA | Şartname, sponsorun faaliyet raporu |
| Performans göstergesi | SAİDİ, SAİFİ | Sponsorun faaliyet raporu, düzenleyicinin yayınları |

Kurallar:

- Terim jürinin yazdığı biçimde yazılır (büyük harf ve Türkçe karakter dahil: SAİDİ). Büyük harf CSS dönüşümüyle
  üretilmez (S11).
- Kısaltmanın açılımı sayfaya değil `aside.notes` öğesine yazılır; sayfa başına kelime sınırı (S5) korunur.
- Rakam içeren ad (IEC 104, IEC 62443) bir ölçüm değildir, ama S12 doğrudan metindeki her rakamı arar. Bu adı taşıyan
  öğe `data-rakam-muaf` alır.
- "IEC 62443 ile uyumlu" gibi bir uyum cümlesi iddiadır: kanıt defterinde kaydı olur ve `data-kanit` taşır
  (`references/evidence-ledger.md`).
- Projede gerçekten kullanılmayan bir standart ya da sistem adı, yalnız jüriye yakın görünmek için sunuma girmez.

## 6. Jürinin kendi rakamları

Sponsorlu yarışmada sunum, jürinin kendi yayımladığı rakamlarla açılır (iskeletin 2. sayfası,
`references/narrative-skeletons.md`). Rakamlar aşağıdaki kaynaklardan alınır.

| Kaynak | Ne verir | Not |
|--------|----------|-----|
| Faaliyet raporu | İşletme ve hizmet göstergeleri | Raporun yılı ve sayfa numarası kaydedilir |
| Sürdürülebilirlik raporu | Çevresel ve sosyal göstergeler, hedefler | Hedef ile gerçekleşen ayrı tutulur |
| Basın bülteni | Duyurulan yatırım, hedef ve sonuçlar | Yayın tarihi kaydedilir |
| KAP (yalnız halka açık şirketler) | Özel durum açıklamaları, finansal raporlar | Bildirim tarihi kaydedilir |

Her rakam kanıt defterinde bir `dis-kaynak` kaydıdır:

```json
{ "id": "K2", "iddia": "<Kurum> yıllık planlı bakım sayısı", "deger": "<yayımlanan değer>", "birim": "<birim>",
  "koken": "dis-kaynak", "kaynak_turu": "dis-kaynak", "yol_veya_komut": "<Kurum> 2025 Faaliyet Raporu, s. 14",
  "tarih": "2026-04-30", "not": "yayın tarihi" }
```

Kurallar:

- `yol_veya_komut` yayın adı (sayfa numarasıyla) ya da URL'dir; `tarih` yayın tarihidir. Yalnız yayın yılı biliniyorsa
  `tarih` erişim tarihi olur ve `not` alanına "yayın yılı <yıl>; tarih erişim tarihidir" yazılır.
- Sayfada rakamın yanındaki etiket "Kaynak: {yol_veya_komut}, {tarih}" biçimindedir. Rakamı taşıyan öğe `data-kanit`,
  kaynak satırı `data-rakam-muaf` alır.
- Rakam yayımlandığı birimle ve kesinlikle aktarılır; sessizce yuvarlanmaz ya da birimi değiştirilmez.
- Yayımlanan rakamlardan hesaplanan oran, fark ya da toplam ayrı bir kayıttır: `koken` `tahmin` olur, hesap `not`
  alanına yazılır, sayfadaki etiket "▸ kaba tahmin" olur.
- Defter `node scripts/ledger.mjs SUNUM_KANIT_<proje>.md` ile doğrulanır (çıkış `0` geçerli, `1` doğrulama hatası,
  `2` dosya ya da defter yok).
- Kaynağı bulunamayan rakam sunumdan çıkarılır. Açılış sayfası kurulamazsa durum "Bilinen Boşluklar" bölümüne yazılır.

## 7. Logo kuralı

Logo kullanımı için evrensel bir kural yoktur. Aşağıdaki kurallar ihtiyatlı varsayılandır.

| Kural | Uygulama |
|-------|----------|
| Kullanım dayanağı | Logo yalnız kullanımını tarif eden bir marka kiti varsa ya da kullanıcı kurumun izni olduğunu belirtirse eklenir. Dayanak belirsizse logo kullanılmaz; kurumun adı düz metinle yazılır |
| Değiştirilmeden | Renk, oran, kırpma ve efekt değiştirilmez; marka kitindeki en küçük boyut ve boşluk kuralına uyulur |
| Yer | Yalnız kapak ve kapanış sayfası |
| Görünüm | Sunum kurumun resmî belgesi gibi görünmez; logo ekibin ve projenin adının önüne geçmez |
| Gömme | Logo `<img>` öğesiyle ve `data:` URI olarak gömülür (S14); `alt="<Kurum> logosu"` taşır (S16). Satır içi SVG yerine `<img>` kullanılır; logonun içindeki yazı sunum metni olarak ölçülmez |

Bu hukuki tavsiye değildir.

## Web erişimi yoksa: tek soru

Web erişimi yoksa ya da bölüm 2'deki kaynakların hiçbiri sonuç vermezse tek bir `AskUserQuestion` çağrısı yapılır:

- **Soru:** "Jürinin ya da sponsorun kurumsal rengine web üzerinden ulaşamadım. Rengi nereden alalım?"
- **Header:** "Marka rengi"
- **Seçenek 1:** "Hex kodunu yazacağım" — `description`: "Other ile rengi #rrggbb biçiminde yaz (ör. marka kitindeki ana renk)."
- **Seçenek 2:** "Marka kiti ya da logo vereceğim" — `description`: "Other ile dosya yolunu yaz; renk bölüm 2'deki sırayla dosyadan okunur."
- **Seçenek 3:** "Projenin kendi rengini kullan" — `description`: "Renk projedeki CSS değişkenlerinden ya da theme-color etiketinden alınır; jüri kartına 'renk jüriden türetilemedi' notu düşülür."

Web erişimi olmadan sektör dili ve jüri rakamları yalnız yerel belgelerden (şartname, kullanıcının verdiği raporlar)
toplanır. Bulunamayanlar "Bilinen Boşluklar" bölümüne yazılır.
