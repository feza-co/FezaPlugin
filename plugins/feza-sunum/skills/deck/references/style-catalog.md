# Tarz Kataloğu

Bu belge akışın 3. adımını (tarz) tanımlar. Bir sunumun tarzı iki katmandan oluşur. Sabit katman her tarzda aynıdır ve
hiçbir tarz tarafından gevşetilemez. Türetilen katman jüriden ve seçilen tarzdan gelir. Tarz her seferinde kullanıcıya
sorulur; önerilen tarz jüriden ya da referans sunumun profilinden türetilir, katalogdan 1–2 alternatif eklenir.

## Sabit katman kuralları

| Kural | Değer | Denetim |
|-------|-------|---------|
| Tuval | 1920 × 1080 CSS px; `@page{size:1920px 1080px;margin:0}` | S6, `scripts/render.mjs` |
| Tek dosya | Dış ya da göreli kaynak yok; görseller `data:` URI olarak gömülür | S14 |
| Font | Sistem yığını: `"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif` | `scripts/render.mjs` (gömülü font) |
| Yazı boyutu | Başlık ≥ 72 px, gövde ≥ 48 px, rollü metin ve grafik yazısı ≥ 36 px; tarz bu boyutları büyütebilir, küçültemez | S1, S3, S4 |
| Başlık | İddia cümlesi, en çok 2 satır | S2, görsel öz-denetim |
| Kelime | Sayfa başına ≤ 60 (`aside.notes` hariç); çıkarılan ayrıntı `aside.notes` öğesine gider | S5 |
| Kontrast | Metin WCAG AA zorunlu (≥ 4,5:1, büyük metin ≥ 3:1); AAA (7:1) yalnız bilgi | S9, S10 |
| Büyük harf | Elle yazılır; `text-transform` kullanılmaz | S11 |
| Rakam | Her rakam `data-kanit` taşıyan öğede ve köken etiketiyle; sayfa numarası ve kaynak satırı `data-rakam-muaf` | S12, S13 |
| Yerleşim | Tuval dışına taşma, kutu taşması ve metin çakışması yok | S6, S7, S8 |
| Sol şerit | `.slide{border-left:12px solid var(--vurgu-dekor)}`; `::before` örtüsü kullanılmaz | Şablon testi |
| Altbilgi | Yalnız sayfa numarası | — |
| Mesaj | Sayfa başına tek mesaj ve görsel kanıt; tek vurgu | Görsel öz-denetim |
| Hareket | Animasyon ve sayfa geçiş efekti yok | — |

Eşiklerin tam tanımı `references/deck-thresholds.md`, bileşenler `references/components.md` içindedir.

## Türetilen katman

| Öğe | Kaynak | Araç ya da referans |
|-----|--------|---------------------|
| Renk token'ları | Jüri ya da sponsorun marka rengi | `scripts/palette.mjs`; `references/jury-discovery.md` bölüm 2–3, `references/palette.md` |
| Sektör dili | Jürinin düzenleyicileri, standartları, sistem adları | `references/jury-discovery.md` bölüm 5 |
| Açılış rakamları | Jürinin kendi yayınları (kaynak ve tarihle) | `references/jury-discovery.md` bölüm 6, `references/evidence-ledger.md` |
| Motif | Projenin konusundan çizilen sade SVG; kapak ve kapanışta tekrar edilir | `.motif` (`references/components.md`) |
| Logo | Marka kiti ya da izin varsa, yalnız kapak ve kapanış | `references/jury-discovery.md` bölüm 7 |
| Zemin, yerleşim, bileşen ağırlığı | Seçilen tarz | Bu belgenin tarz tabloları |
| Sayfa sırası ve sayısı | Yarışma tipi ve süre | `references/narrative-skeletons.md` |

## Tarzlar

| Tarz | Görünüm | Uyduğu jüri | Risk ve önlem |
|------|---------|-------------|---------------|
| Kanıt odaklı kurumsal (varsayılan) | Beyaz zemin; marka rengi şeritte ve tek vurguda; iddia başlık, rakam kutuları ve köken etiketi, konuya özel motif | Sponsor şirket, kamu kurumu, kurumsal jüri | Metin yoğunluğuna kayar; S5 sınırı ve tek mesaj kuralı korunur, ayrıntı `aside.notes` öğesine taşınır |
| Koyu teknik keynote | Koyu zemin, doygun vurgu; kod, mimari ve akış çizimleri öne çıkar | Geliştirici jürisi, teknik hackathon | Aydınlık salonda kontrast kaybı, baskıda zayıf; yalnız aşağıdaki koşul sağlanırsa önerilir |
| Editoryal ızgara | Sıkı ızgara, asimetrik yerleşim, sola dayalı metin, az süs; tablo ve karşılaştırma ağırlıklı | Tasarım odaklı, akademik ya da nitelik odaklı jüri | Soğuk görünebilir; motif kapak ve kapanışta korunur |
| Cesur girişim | Büyük tipografi, renk blokları, iddialı rakamlar | Demo day, yatırımcı jürisi | Kanıt zayıfsa "boş pazarlama" algısı; yalnız defterde güçlü kayıt varsa önerilir |
| Veri gazeteciliği | Grafik ağırlıklı; açıklamalı grafik, her grafiğin altında köken satırı | Analiz ya da etki odaklı jüri | Grafik üretim maliyeti yüksek; yalnız defterde seri veri varsa önerilir |

| Tarz | Önerilme koşulu | Palet | Ağırlıklı bileşenler |
|------|-----------------|-------|----------------------|
| Kanıt odaklı kurumsal | Varsayılan; jüri belirsizse de önerilir | `node scripts/palette.mjs --brand "<hex>" --css` | `.stat`, `.kart`, `.adim`, `.ekran`, `.rozetler`, `.motif` |
| Koyu teknik keynote | Teslim basılı değil ve `node scripts/palette.mjs --brand "<hex>" --bg "#0f1720"` çıktısında `contrast["vurgu-dekor/zemin"]` ≥ 4,5:1 | Aşağıdaki koyu zemin token'ları | `.grafik`, `.adim`, `.ekran` |
| Editoryal ızgara | Jüri bileşimi uyuyorsa | `node scripts/palette.mjs --brand "<hex>" --css` | `.tablo`, `.kart`, `.band-zemin` |
| Cesur girişim | Defterde `olcum` ya da `test-senaryosu` kökenli kayıt var | Aynı palet; vurgu bandında zemin `--vurgu-metin`, metin `--vurgu-uzeri` | `.bignum`, `.band-vurgu`, büyük kelimeli kapak |
| Veri gazeteciliği | Defterde grafiğe dönüşebilecek seri var (`olcum` ya da `simulasyon` kökenli) | Aynı palet; çok seride Okabe–Ito (`references/charts.md`) | `.grafik`, `.ev`, `.band-zemin` |

Koyu zemin token'ları: `scripts/palette.mjs` yalnız koyulaştırır; koyu zeminde metin token'larını üretemez ve stderr'e
uyarı yazar. Koyu tarzda `:root` aşağıdaki değerlerle elle yazılır. Marka rengi koyu zeminde 4,5:1'i sağlamıyorsa (ör.
lacivert marka renginde) bu tarz önerilmez. Son söz S9'undur: her metin gerçek zeminiyle ölçülür.

| Token | Değer | Kontrast |
|-------|-------|----------|
| `zemin` | `#0f1720` | — |
| `metin` | `#f3f5f7` | 16,51:1 |
| `metin-ikincil` | `#b8c2cd` | 10,00:1 |
| `vurgu-dekor` | Marka rengi | Grid Up turuncusu `#ff671e`: 6,20:1 |
| `vurgu-metin` | Marka rengi | ≥ 4,5:1 olmalı |
| `vurgu-zemin` | `#1b2632` | `metin` bu zeminde 14,03:1 |
| `vurgu-uzeri` | `#0f1720`, `vurgu-metin` üzerinde ≥ 4,5:1 ise; değilse `#ffffff` | Turuncu üzerinde 6,20:1 |
| `cizgi` | `#2a3644` | Dekor; metin değildir |

## Büyük kelime minimalizmi

Takahashi ve Lessig yöntemi sayfaya tek bir kelime ya da kısa bir söz koyar. Bu biçim kanıt taşımadığı için yarışma
iskeletinin gövdesinde kullanılmaz.

| Kural | Uygulama |
|-------|----------|
| Yer | Yalnız açılış (kapak) ya da kapanış sayfası; bir sunumda en çok bu iki sayfa |
| Sabit katman | `.h1` büyütülebilir (≥ 72 px), en çok 2 satır kalır; söz bir rakam içeriyorsa `data-kanit` taşır |
| Tarz | Cesur girişimde doğal seçimdir; diğer tarzlarda isteğe bağlıdır |
| Kanıt | Söz, gövdedeki kanıtlı sayfalara dayanır; kanıtı olmayan bir vaat büyük kelimeyle yazılmaz |

## `profil.json` → tarz eşleme kuralları

Kullanıcı bir referans sunum verirse stil profili çıkarılır:

```text
node scripts/profile.mjs <ref.pdf|ref.html> --out .feza/deck/<zaman>/profil
```

Çıktı `profil.json` ve `sayfa-NN.png` dosyalarıdır. Çıkış dizini profile ayrılır; `scripts/render.mjs`'in sayfa
görüntüleriyle aynı dizin kullanılmaz. PPTX, Keynote ve ODP doğrudan okunmaz; kullanıcıdan dosyayı PDF olarak dışa
aktarması istenir (çıkış `2`). Araç yoksa da çıkış `2` olur; tarz bu durumda yalnız jüriden önerilir.

Profil tarzı belirler, sabit katmanı değiştirmez: referansın küçük yazısı ve yoğunluğu kopyalanmaz.

| Alan | Ölçüm | Karar |
|------|-------|-------|
| `renkler[0]` | Baskın renk (çoğunlukla zemin). `node scripts/palette.mjs --brand "<renkler[0].hex>"` çıktısında `contrast["vurgu-dekor/zemin"]` ≥ 4,5:1 ise baskın renk beyaz yazı taşıyacak kadar koyudur | Koyu teknik keynote adayı; değilse açık zeminli tarzlar |
| `renkler` (nötr olmayanlar) | Nötr: kanalların en büyüğü ile en küçüğü arasındaki fark ≤ 32. Nötr olmayan renklerden en yüksek paya sahip olanı referansın vurgu rengidir | Vurgu rengi yalnız jüri rengi bulunamadığında aday olur ve tarz sorusunda gösterilir |
| `renkler` (pay toplamı) | Nötr olmayan renklerin `pay` toplamı | ≥ 0,20: renk blokları, cesur girişim adayı. < 0,05: tek vurgu (kurumsal, editoryal ya da veri gazeteciliği) |
| `yazi` (büyük) | 140 px'ten büyük yazının toplam kelimeye payı | ≥ %10: büyük tipografi, cesur girişim adayı (140 px, rakam kutusunun üst sınırıdır) |
| `yazi` (küçük) | 48 px altındaki gövde ve 36 px altındaki yazının payı | Referans eşiklerin altındadır: boyutlar sabit katmana yükseltilir, metin kısaltılır; tarz kararını değiştirmez |
| `kelime_sayfa` | Sayfa başına kelime sayısı dizisi; karar dizinin ortalamasına göre verilir | > 60: referans yoğundur; yoğunluk kopyalanmaz, ayrıntı `aside.notes` öğesine gider; tarz kararını değiştirmez |
| `fontlar` | Sistem yığınında olmayan font | Font adı jüri kartına yazılır; sunumda sistem yığını kullanılır |
| `tuval` | En-boy oranı | 16:9 değilse (ör. 4:3) yerleşim oranı uyarlanır; tuval 1920 × 1080 kalır |
| `sayfa` | Sayfa sayısı | Yalnız bilgi; sayfa sayısını iskelet ve süre belirler |
| `sayfa-NN.png` | Profil grafik ve ızgarayı ölçmez; görüntülere bakılır | Sayfaların yarısından çoğunda grafik: veri gazeteciliği. Sıkı ızgara, asimetrik ve süssüz yerleşim: editoryal ızgara. Koyu zeminde kod ve mimari çizimleri: koyu teknik keynote |

Karar sırası:

1. Referans verildiyse önerilen tarz bu tablodan gelir. Birden çok tarz işaret ediliyorsa jüriye uyan seçilir
   ("Uyduğu jüri" sütunu). Hiçbiri işaret edilmiyorsa kanıt odaklı kurumsal önerilir.
2. Referans yoksa önerilen tarz jüri bileşiminden gelir; jüri belirsizse kanıt odaklı kurumsal önerilir.
3. Önerilen tarzın önerilme koşulu sağlanmıyorsa koşulu sağlayan bir sonraki uygun tarz önerilir.
4. Renk her durumda jüriden türetilir (`references/jury-discovery.md`).

Örnek: Grid Up final sunumunun profilinde baskın renk beyaz, nötr olmayan tek belirgin renk turuncudur. Başlık 56–60 px,
gövde 29–32 px, sayfa başına ortalama 83 kelimedir. Eşleme kanıt odaklı kurumsal tarzı verir. Revize denemesinde
boyutlar sabit katmana yükseltildi; sayfa başına ortalama kelime 83'ten 45'e indi, en küçük yazı 17 px'ten 36 px'e
çıktı.

## Tarz sorusu şablonu

Tarz her seferinde, referans profili olsa bile, tek bir `AskUserQuestion` çağrısında tek soruyla sorulur:

- **Soru:** "Sunum hangi tarzda olsun? Renkler <kurum> rengi <hex> üzerinden türetildi."
- **Header:** "Tarz"
- **Seçenekler:** Önerilen tarz ilk sıradadır ve etiketi "(önerilen)" ile biter. Ardından önerilme koşulunu sağlayan
  1–2 alternatif gelir. Araç bir "Other" seçeneği ekler; kullanıcının kendi tarifi yalnız türetilen katmanı değiştirir.
- **Her seçenek:** `label` tarz adıdır. `description`, tarzın bu jüriye neden uyduğunu ve riskini tek cümleyle söyler.
  `preview` aşağıdaki önizleme metnidir. Köşeli parantezli yerler bu sunumun gerçek içeriğiyle doldurulur: ilk içerik
  sayfasının başlığı, defterden bir rakam ve köken etiketi, palet token'ları. Araç önizleme alanını desteklemiyorsa
  önizlemenin ilk satırı `description` sonuna eklenir.
- **Kayıt:** Cevap, `SUNUM_KANIT_<proje>.md` dosyasının "Sunum özeti" bölümüne tarz kararı olarak yazılır.

Kanıt odaklı kurumsal:

```text
Zemin beyaz · şerit ve vurgu <vurgu-dekor> · metin vurgusu <vurgu-metin>
+-----------------------------------------------+
|| <ÜST ETİKET>                                 |
|| <İddia başlığı, en çok iki satır>            |
||                                              |
||   <rakam>        <rakam>        <rakam>      |
||   ----           ----           ----         |
||   <açıklama>     <açıklama>     <açıklama>   |
||   ▸ <köken>      ▸ <köken>      ▸ <köken>    |
||                                          02  |
+-----------------------------------------------+
```

Koyu teknik keynote:

```text
Zemin koyu #0f1720 · metin #f3f5f7 · vurgu <vurgu-dekor>
+###############################################+
|| <ÜST ETİKET>                                 |
|| <İddia başlığı: mimarinin kazandırdığı>      |
||                                              |
||   [<girdi>] ---> [<bileşen>] ---> [<çıktı>]  |
||                                              |
||   <rakam> <birim>   ▸ <köken>                |
||                                          04  |
+###############################################+
```

Editoryal ızgara:

```text
Zemin beyaz · sola dayalı ızgara · vurgu yalnız ayrımda
+-----------------------------------------------+
|| <ÜST ETİKET>                                 |
|| <İddia başlığı>          | <kısa açıklama>   |
||                          |                   |
||   Ölçüt     | Mevcut     | Biz               |
||   <ölçüt>   | <değer>    | <değer>           |
||   <ölçüt>   | <değer>    | <değer>           |
||                                          07  |
+-----------------------------------------------+
```

Cesur girişim:

```text
Zemin beyaz · renk blokları <vurgu-metin> · büyük tipografi
+-----------------------------------------------+
||                                              |
|| <TEK İDDİA, DEV YAZI>                        |
||                                              |
|| ############################################ |
|| ##  <rakam> <birim>   <kısa açıklama>     ## |
|| ############################################ |
||   ▸ <köken>                              01  |
+-----------------------------------------------+
```

Veri gazeteciliği:

```text
Zemin beyaz · tek vurgu serisi <vurgu-metin> · diğer seriler gri
+-----------------------------------------------+
|| <ÜST ETİKET>                                 |
|| <İddia başlığı: grafiğin çıkarımı>           |
||                                              |
||   <seri>   ######################  <değer>   |
||   <diğer>  ############            <değer>   |
||   <diğer>  ########                <değer>   |
||   ▸ <köken satırı>                       05  |
+-----------------------------------------------+
```
