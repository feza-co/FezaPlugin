# Bileşen Kütüphanesi

Sunum, `assets/deck-template.html` şablonundaki bileşenlerle tek dosya HTML olarak yazılır. Şablon kopyalanır, `:root` satırı `node scripts/palette.mjs --brand "<hex>" --css` çıktısıyla değiştirilir ve her sayfa aşağıdaki bileşenlerden kurulur; örnek sayfalar projenin sayfalarıyla değiştirilir. Bu belge şablondaki sınıfları, her bileşenin HTML parçacığını ve `data-rol`, `data-kanit`, `data-rakam-muaf` niteliklerinin kullanımını anlatır. Grafiğin iç yapısı `references/charts.md`, renk token'ları `references/palette.md`, sayfa sırası `references/narrative-skeletons.md` dosyasındadır.

## 1. Bileşen tablosu

Ortak kurallar:

- Sol şerit `.slide{border-left:12px solid var(--vurgu-dekor)}` ile çizilir. Sayfaya `::before` örtüsü konmaz: Grid Up denemesinde bu örtü yüzünden axe metinlerin çoğunda zemini belirleyemedi.
- Renkler yalnız palet token'larından (`var(--zemin)`, `var(--metin)`, ...) alınır; başka renk elle yazılmaz. Tek istisna çok serili grafikteki Okabe–Ito renkleridir (`references/charts.md`).
- Altbilgide (`.foot`) yalnız sayfa numarası bulunur.
- Font yığını: `"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`. Web fontu ve dış font dosyası kullanılmaz (S14).
- Aşağıdaki boyutlar şablondaki değerlerdir ve eşiklerin üstündedir. Tarz boyutu büyütebilir, küçültemez. Bileşen boyutları satır içi `font-size` ile ezilmez.
- Metin bileşenin genişliğini sınırına kadar doldurmaz. Segoe UI olmayan makinede yedek font (ör. Linux'ta DejaVu Sans) yaklaşık %10–15 daha geniştir; pay bırakılmazsa satır erken kırılır ve S2, S6, S7 ya da S8 düşer.

| Sınıf | Rol | Şablondaki boyut | Denetim |
|-------|-----|------------------|---------|
| `.kicker` (`data-rol="etiket"`) | Üst etiket; kaynakta büyük harfle yazılır, CSS harf dönüşümü yok | 36 px, kalın, harf aralığı .1em, `--vurgu-metin` | S4, S11 |
| `.h1` | İddia başlığı | 72 px (kapakta 88 px), kalın, en çok 1560 px genişlik, ≤ 2 satır | S1, S2 |
| `.alt` | Alt cümle | 48 px, en çok 1240 px genişlik | S3 |
| `.stat`, `.bignum` | Dev rakam kutusu: rakam + kısa çizgi + açıklama + `.ev` | Rakam 128 px (A.10 aralığı 104–140 px), birim (`small`) 56 px, açıklama (`.stat-metin`) 48 px | S3, S12 |
| `.ev` (`data-rol="dipnot"`) | Köken etiketi "▸ …" ya da kaynak satırı | 36 px, `--metin-ikincil` | S4, S12 |
| `.band-zemin`, `.band-vurgu` | Açıklama bandı (`--vurgu-zemin` zemin, sol şerit); vurgu bandı (`--vurgu-metin` zemin, `--vurgu-uzeri` metin) | 48 px | S3, S9 |
| `.kart`, `.adim` | İki kart, üç adım | 48 px; adım adı (`.adim-ad`) 56 px | S3 |
| `.tablo` | Karşılaştırma ya da sınırlar tablosu (2 sütun, gövdede ≤ 4 satır) | Başlık 36 px (`thead data-rol="etiket"`), hücre 48 px | S3, S4, S5 |
| `.rozetler`, `.rozet.on` | "Neden biz" ilerleme rozetleri; dolu rozet ✓ taşır | 36 px | S4 |
| `.grafik` | Satır içi SVG grafik; `<text>` öğeleri path'e çevrilmez | Grafik yazısı 38 px, seri etiketi 40 px kalın | S4, S8 |
| `.ekran` + `.cap` (`data-rol="dipnot"`) | Açıklamalı ekran görüntüsü; altyazı "Arayüzden görüntü · örnek veri" | Görsel 760 × 520 px, altyazı 36 px | S4, S14, S16 |
| `.motif` | Konuya özel SVG motif; kapakta ve kapanışta tekrar edilir | Kapakta 640 × 251 px, kapanışta 360 × 142 px | S6 |
| `.foot` (`data-rol="altbilgi"`, `data-rakam-muaf`) | Sayfa numarası | 36 px, kalın | S4, S12 |
| `aside.notes` | Konuşma notu ve çıkarılan ayrıntı; gizli (`hidden`) | — | S5'e sayılmaz |

Yardımcı sınıflar:

| Sınıf | Görev |
|-------|-------|
| `.slide` | 1920 × 1080 px sayfa; iç boşluk `56px 104px 104px 108px`; sol şerit; `overflow:hidden`; `.slide+.slide` yeni PDF sayfasında başlar |
| `.icerik` | Başlıktan sonraki esnek alan; içeriği dikeyde ortalar, öğeler arası 48 px |
| `.ust` | Üst etiketle rozetleri aynı satırda tutar |
| `.vurgu` | Başlıkta tek vurgulu söz (`--vurgu-metin`) |
| `.etiket` | Kart içi etiket: 36 px, kalın, `--metin-ikincil`, `data-rol="etiket"` |
| `.cizgi-kisa` | 80 × 6 px kısa çizgi, `--vurgu-dekor`, `aria-hidden="true"` |
| `.statlar`, `.statlar.iki`, `.stat-metin` | Üçlü ya da ikili rakam ızgarası; rakamın açıklaması |
| `.kartlar`, `.kart-ust`, `.sonuc` | İki sütunlu kart ızgarası; ikon ve etiket satırı; kartın vurgulu sonuç cümlesi |
| `.adimlar`, `.adim-ad`, `.ok` | Adım dizisi; adım adı (kaynakta büyük harf); adımlar arası ok (`--vurgu-dekor`) |
| `.ekran-duzen`, `.aciklamalar`, `.aciklama`, `.isaret`, `.karar` | Açıklama sütunu ve görsel ızgarası; harfli açıklama satırı; 56 px daire içinde harf (`data-rol="etiket"`); kararı söyleyen kalın cümle |
| `.kapak`, `.kapak-govde`, `.kapak-satir`, `.kapak-alt`, `.kunye` | Kapak düzeni; künye satırı (36 px, `data-rol="etiket"`) |
| `.kapanis` | Kapanış düzeni; `.motif` sağ üstte |
| `.biz` | Tablonun "bizim" sütunu: hücrede `--vurgu-zemin` ve sol şerit, başlıkta `--vurgu-metin` |
| `.ikon` | 96 × 96 `viewBox`'lı çizgi ikon: `stroke:var(--metin)`, 4 px, dolgusuz |
| `.s-dekor`, `.s-vurgu`, `.s-metin`, `.s-ikincil`, `.s-cizgi` | SVG çizgi rengi (`stroke`): `--vurgu-dekor`, `--vurgu-metin`, `--metin`, `--metin-ikincil`, `--cizgi` |
| `.f-dekor`, `.f-vurgu`, `.f-metin`, `.f-ikincil`, `.f-zemin`, `.f-vzemin` | SVG dolgu rengi (`fill`): `--vurgu-dekor`, `--vurgu-metin`, `--metin`, `--metin-ikincil`, `--zemin`, `--vurgu-zemin` |
| `.t-ikincil`, `.t-seri`, `.t-vurgu` | Grafik yazısı: ikincil renk; seri etiketi (40 px, kalın); vurgulu seri etiketi (`references/charts.md`) |

## 2. HTML parçacıkları

Parçacıklar şablondan alınmıştır. Örnek metinler kurgusaldır (yemekhane için günlük talep tahmini) ve projenin metniyle değiştirilir. Kimlikler (`id`, `aria-labelledby`) sayfa sırasına göre yeniden numaralanır. Rakamlar kanıt defterindeki kimliklere bağlanır (Bölüm 3).

### 2.1 Sayfa iskeleti

```html
<section class="slide" aria-labelledby="s2-baslik">
  <p class="kicker" data-rol="etiket">SORUNUN BOYUTU</p>
  <h2 class="h1" id="s2-baslik">Pişen yemeğin bir kısmı tabağa hiç girmiyor</h2>
  <div class="icerik">
    <!-- 2.3–2.10'daki bileşenlerden biri; gerekirse altında bir bant (2.4) -->
  </div>
  <p class="foot" data-rol="altbilgi" data-rakam-muaf>02</p>
  <aside class="notes" hidden>Açılış jürinin kendi rakamıyla yapılır: %21 kurumun atık raporundan (s. 18).</aside>
</section>
```

- Her sayfa bir `<section class="slide">` öğesidir; `aria-labelledby` başlığın `id` değerini gösterir.
- Kapakta başlık `<h1 class="h1">`, diğer sayfalarda `<h2 class="h1">` olur.
- DOM sırası görsel sırayla aynıdır: üst etiket → başlık → içerik → köken etiketi → kaynak → altbilgi → notlar.
- Üst etiket ve başlık kapak dışındaki her sayfada aynı yerde başlar. Rozetli sayfada bu konum `.ust` satırıyla korunur (2.10).
- Alt cümle gerekiyorsa başlıktan hemen sonra yazılır: `<p class="alt">…</p>`.
- Başlıkta en çok bir vurgulu söz bulunur; rakamsa kimlik taşır: `<span class="vurgu" data-kanit="K2">%48</span>`.

### 2.2 Kapak (`.kapak`, `.motif`)

```html
<section class="slide kapak" aria-labelledby="s1-baslik">
  <p class="kicker" data-rol="etiket">YEMEKHANE İÇİN TALEP TAHMİNİ</p>
  <div class="kapak-govde">
    <h1 class="h1" id="s1-baslik">Artan yemeği daha pişmeden önleriz</h1>
    <div class="kapak-satir">
      <p class="alt">Mutfağa her sabah menü başına tabak sayısı veren tahmin aracı</p>
      <svg class="motif" viewBox="0 0 560 220" aria-hidden="true" focusable="false">
        <rect class="f-dekor" x="20" y="40" width="52" height="160" rx="6"/>
        <rect class="f-dekor" x="96" y="80" width="52" height="120" rx="6"/>
        <rect class="f-dekor" x="172" y="120" width="52" height="80" rx="6"/>
        <rect class="f-vurgu" x="248" y="160" width="52" height="40" rx="6"/>
        <circle class="f-zemin s-ikincil" cx="436" cy="110" r="96" stroke-width="6"/>
        <circle class="f-zemin s-ikincil" cx="436" cy="110" r="60" stroke-width="4"/>
      </svg>
    </div>
  </div>
  <div class="kapak-alt">
    <div class="cizgi-kisa" aria-hidden="true"></div>
    <p class="kunye" data-rol="etiket">Kapanışta canlı demo</p>
  </div>
  <aside class="notes" hidden>Açılış iddiası tek cümle. Çıkarılan: ekip adı ve kurum adı.</aside>
</section>
```

- Kapakta altbilgi yoktur. Başlık bir iddia cümlesidir; ekip ve kurum adı notlara gider.
- Motif projenin konusundan çizilen sade bir SVG'dir; metin taşımaz, `aria-hidden="true"` ve `focusable="false"` alır. Aynı motif kapanışta tekrar edilir (2.11).
- Logo yalnız marka kiti ya da izin varsa ve yalnız kapak ile kapanışta kullanılır (`references/jury-discovery.md`).

### 2.3 Rakam kutuları (`.statlar`, `.stat`, `.bignum`, `.ev`)

```html
<div class="statlar iki">
  <div class="stat" data-kanit="K6">
    <p class="bignum">%21</p>
    <div class="cizgi-kisa" aria-hidden="true"></div>
    <p class="stat-metin">üretimin servis edilmeden atılan payı</p>
    <p class="ev" data-rol="dipnot" data-rakam-muaf>Kaynak: Örnek Kurum atık raporu s. 18, 2026-03-31</p>
  </div>
  <div class="stat" data-kanit="K5">
    <p class="bignum">≈40<small>kg</small></p>
    <div class="cizgi-kisa" aria-hidden="true"></div>
    <p class="stat-metin">mutfak başına günde atılan yemek</p>
    <p class="ev" data-rol="dipnot">▸ kaba tahmin</p>
  </div>
</div>
```

- İki kutu için `.statlar.iki`, üç kutu için `.statlar` kullanılır; sayfada en çok üç kutu bulunur.
- `.bignum` satır kırmaz. Rakam ve birim kısa tutulur; üçlü ızgarada taşarsa (S6, S7) ikili ızgaraya geçilir ya da sayfa bölünür.
- Birim `<small>` içinde yazılır. Açıklama kısa bir isim öbeğidir.
- Kimlik `.stat` öğesine konur; `.ev` aynı kutunun içinde köken etiketini taşır. Jürinin ya da üçüncü tarafın rakamında `.ev` kaynak satırıdır ve `data-rakam-muaf` taşır.

### 2.4 Bantlar (`.band-zemin`, `.band-vurgu`)

```html
<p class="band-zemin"><b>Mutfak, yarının sayısını bilmeden pişiriyor</b></p>

<div class="band-zemin" data-kanit="K1">
  <p>Bir haftalık tahmin 0,4 sn'de hazır</p>
  <p class="ev" data-rol="dipnot">▸ ölçüm · 2026-10-09</p>
</div>

<p class="band-vurgu">Sonraki adım: bir dönemlik pilot · ardından canlı demo →</p>
```

- `.band-zemin` bileşenin altında tek cümlelik çıkarımı ya da rakamlı bir yan bilgiyi taşır. Rakam varsa bant `<div>` olur, kimliği ve `.ev` etiketini taşır.
- `.band-zemin` içinde metin rengi `--metin` kalır. `--vurgu-metin` bu zeminde 4,5:1'in altına inebilir (`references/palette.md`).
- `.band-vurgu` en güçlü vurgudur ve sayfada en çok bir kez kullanılır. Şablonda yalnız kapanışta, sonraki adımı söylemek için yer alır.

### 2.5 İki kart (`.kartlar`, `.kart`)

```html
<div class="kartlar">
  <div class="kart">
    <div class="kart-ust">
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false"><path class="ikon" d="M14 68 A34 34 0 0 1 82 68"/><path class="ikon" d="M48 68 L26 50"/><circle class="f-metin" cx="48" cy="68" r="6"/></svg>
      <p class="etiket" data-rol="etiket">SAKİN GÜN</p>
    </div>
    <p>Sınav haftasında salon yarı boş</p>
    <p class="sonuc">Fazla yemek çöpe gider</p>
  </div>
  <div class="kart">
    <div class="kart-ust">
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false"><path class="ikon" d="M14 68 A34 34 0 0 1 82 68"/><path class="ikon s-vurgu" d="M48 68 L70 50"/><circle class="f-vurgu" cx="48" cy="68" r="6"/></svg>
      <p class="etiket" data-rol="etiket">YOĞUN GÜN</p>
    </div>
    <p>Yağmurda herkes içeride yer</p>
    <p class="sonuc">Yemek erken biter, sıra uzar</p>
  </div>
</div>
```

- İki kart bir karşıtlığı ya da iki somut senaryoyu anlatır; kart başına bir durum cümlesi ve bir sonuç cümlesi yazılır.
- İkon süstür (`aria-hidden="true"`); anlam etiket ve cümlede taşınır. İkonda vurgu yalnız bir çizgide `.s-vurgu` ile verilir.

### 2.6 Grafik (`.grafik`)

```html
<figure class="grafik" data-kanit="K2">
  <svg width="1696" height="520" viewBox="0 0 1696 520" role="img" aria-labelledby="g4-ad">
    <title id="g4-ad">Ne gösterdiği, yöntemi ve tüm değerleri cümle olarak</title>
    <!-- ızgara, seriler, taban çizgisi, doğrudan etiketler: references/charts.md, Bölüm 3 -->
  </svg>
  <figcaption class="ev" data-rol="dipnot">▸ test senaryomuzda</figcaption>
</figure>
```

- `width` ve `height`, `viewBox` ile aynıdır (ölçek 1); grafik yazısı ekranda yazıldığı boyutta çizilir (S4).
- Kimlik `<figure>` öğesine konur; eksen değerleri dahil tüm rakamlar bu kapsayıcıyla S12'yi geçer. Köken etiketi `figcaption.ev` öğesidir.
- Grafik seçimi, çizim kuralları ve tam SVG iskeleti `references/charts.md` dosyasındadır.

### 2.7 Üç adım (`.adimlar`, `.adim`, `.ok`)

```html
<div class="adimlar">
  <div class="adim">
    <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false"><rect class="ikon" x="12" y="20" width="72" height="64" rx="6"/><line class="ikon" x1="12" y1="38" x2="84" y2="38"/><line class="ikon" x1="30" y1="12" x2="30" y2="26"/><line class="ikon" x1="66" y1="12" x2="66" y2="26"/><rect class="ikon s-vurgu" x="52" y="52" width="18" height="16" rx="2"/></svg>
    <h3 class="adim-ad">TOPLAR</h3>
    <p>Menü, takvim ve hava verisi</p>
  </div>
  <div class="ok" aria-hidden="true"><svg viewBox="0 0 64 40" focusable="false"><line class="s-dekor" x1="4" y1="20" x2="44" y2="20" stroke-width="8"/><polygon class="f-dekor" points="40,4 62,20 40,36"/></svg></div>
  <!-- 2. ve 3. adım aynı yapıdadır; aralarında bir .ok daha bulunur -->
</div>
```

- Adım adı kısa bir fiildir ve kaynakta büyük harfle yazılır. Adım cümlesi kısa bir isim öbeğidir.
- Ok süstür ve `--vurgu-dekor` ile çizilir. Adım sırası DOM'da soldan sağa okunur.
- Rakamlı bir yan bilgi (ör. işlem süresi) adımların altında kimlikli `.band-zemin` ile verilir (2.4).

### 2.8 Açıklamalı ekran (`.ekran`, `.cap`)

```html
<div class="ekran-duzen">
  <ul class="aciklamalar">
    <li class="aciklama"><p class="isaret" data-rol="etiket">A</p><div><p class="baslik">Tahmin</p><p>Menü başına tabak sayısı</p></div></li>
    <li class="aciklama"><p class="isaret" data-rol="etiket">B</p><div><p class="baslik">Aralık</p><p>Düşük ve yüksek sınır</p></div></li>
    <li class="aciklama"><p class="isaret" data-rol="etiket">C</p><div><p class="baslik">Etkenler</p><p>Takvim ve hava etkisi</p></div></li>
    <li><p class="karar">Son sayıyı aşçıbaşı onaylar</p></li>
  </ul>
  <figure class="ekran">
    <img src="data:image/png;base64,…" width="760" height="520" alt="Mutfak ekranı örneği: yarının tabak tahmini ve menülere dağılımı, düşük ve yüksek sınır, etkenler; altta planı onaylama ve sayıyı düzeltme düğmeleri.">
    <p class="isaret" data-rol="etiket" aria-hidden="true" style="top:91px">A</p>
    <p class="isaret" data-rol="etiket" aria-hidden="true" style="top:242px">B</p>
    <p class="isaret" data-rol="etiket" aria-hidden="true" style="top:362px">C</p>
    <figcaption class="cap" data-rol="dipnot">Arayüzden görüntü · örnek veri</figcaption>
  </figure>
</div>
```

- Görsel `data:` URI olarak gömülür (S14); `src` içindeki `…` gerçek base64 verisiyle değiştirilir. Dönüştürme komutu `references/verification.md` dosyasındaki S14 satırındadır.
- Ekran görüntüsü `scripts/shoot.mjs` ile alınır ve kişisel veri maskelenir (`references/evidence-ledger.md`). `.cap` her zaman "Arayüzden görüntü · örnek veri" etiketini taşır.
- Görüntünün en-boy oranı bileşeninkiyle (760 × 520) aynıdır; şablon CSS'i iki boyutu da sabitler ve farklı oranlı görüntü sıkışır. Görüntü `--viewport 1140x780` (ya da aynı oranda `1520x1040`) ile alınır; `shoot.mjs`'in varsayılanı `1440x900` (16:10) bu bileşene uymaz. Oran tutturulamıyorsa (ör. `--selector` ile alınan öğe) `<img>` yüksekliği 760 × görüntü yüksekliği / görüntü genişliği olarak hem `height` niteliğine hem `style="height:…px"` değerine yazılır, `.isaret` `top` değerleri yeniden ayarlanır ve sayfa S6, S7 ile yeniden ölçülür.
- Harfler soldaki açıklamayı görseldeki alanla eşler. Görsel üstündeki harfler tekrar olduğu için `aria-hidden="true"` alır; `top` değeri görseldeki alana göre ayarlanır.
- `alt`, görselin kanıtladığını anlatır. Açıklamalar görselin yanında durur. Görselin üstüne açıklama metni konmaz; yalnız kendi zemini olan harf işaretleri (`.isaret`) görselin kenarına oturur (S8, S9).

### 2.9 Tablo (`.tablo`, `.biz`)

```html
<table class="tablo">
  <thead data-rol="etiket"><tr><th scope="col">BUGÜN</th><th scope="col" class="biz">BİZİMLE</th></tr></thead>
  <tbody>
    <tr><td><b>Sabit liste:</b> her gün aynı</td><td class="biz">Güne göre <b>değişen</b> sayı</td></tr>
    <tr><td><b>Sezgi:</b> deneyime dayalı</td><td class="biz">Geçmiş veriyle <b>sınanmış</b></td></tr>
    <tr><td><b>Artık sayımı:</b> ay sonunda</td><td class="biz">Artık <b>her gün</b> kayda geçer</td></tr>
  </tbody>
</table>
```

- Tablo 2 sütundur ve gövdede en çok 4 satır taşır (S5). Fazlası notlara ya da ikinci sayfaya gider.
- Başlık satırı `<thead data-rol="etiket">` ve `<th scope="col">` ile yazılır; sağ sütun `.biz` ile ekibin katkısını gösterir.
- Hücrede rakam varsa kimlik o hücreye konur: `<td class="biz" data-kanit="K3">`.
- Sınırlar tablosu aynı bileşendir: sütunlar "SINIR VE NEDENİ" ve "CEVAP / SONRAKİ ADIM" olur (`references/narrative-skeletons.md`).

### 2.10 Rozetler (`.rozetler`, `.rozet.on`)

```html
<div class="ust">
  <p class="kicker" data-rol="etiket">NEDEN BİZ</p>
  <ul class="rozetler" data-rol="etiket" aria-label="Neden biz konuları; işaretli olanlar bu sayfada">
    <li class="rozet on">✓ Artık</li>
    <li class="rozet on">✓ Doğruluk</li>
    <li class="rozet on">✓ Kurulum</li>
    <li class="rozet">Uyum</li>
  </ul>
</div>
<h2 class="h1" id="s8-baslik">Az artık, tutan tahmin, kısa kurulum hedefi</h2>
```

- Rozet dizisi "neden biz" sayfalarının hepsinde aynı sırayla tekrarlanır; yalnız dolu rozetler değişir.
- Durum yalnız renkle verilmez: dolu rozetin metni "✓ " ile başlar, boş rozetinki başlamaz (şablon testi).
- Şablonda rozet sayfasının içeriği üç rakam kutusudur (2.3).

### 2.11 Kapanış (`.kapanis`)

```html
<section class="slide kapanis" aria-labelledby="s9-baslik">
  <p class="kicker" data-rol="etiket">SINIRLAR VE SONRAKİ ADIM</p>
  <h2 class="h1" id="s9-baslik">Eksik kalanı bir dönemlik pilotta ölçelim</h2>
  <svg class="motif" viewBox="0 0 560 220" aria-hidden="true" focusable="false">
    <!-- kapaktaki motifin aynısı (2.2) -->
  </svg>
  <div class="icerik">
    <table class="tablo">
      <thead data-rol="etiket"><tr><th scope="col">SINIR VE NEDENİ</th><th scope="col" class="biz">CEVAP / SONRAKİ ADIM</th></tr></thead>
      <tbody>
        <tr><td><b>Yalnız geçmiş veri:</b> canlı servis yok</td><td class="biz">Pilotta her gün ölçeriz</td></tr>
        <tr><td><b>Kurulum süresi:</b> yalnız hedef</td><td class="biz">İlk kurulumda süreyi ölçeriz</td></tr>
      </tbody>
    </table>
    <p class="band-vurgu">Sonraki adım: bir dönemlik pilot · ardından canlı demo →</p>
  </div>
  <p class="foot" data-rol="altbilgi" data-rakam-muaf>09</p>
  <aside class="notes" hidden>Her sınır aynı sırayla söylenir: sınır, neden, cevap ya da sonraki adım.</aside>
</section>
```

- Kapanış talebi ve sonraki adımı söyler, ardından demoya geçilir. Kapanıştaki `.motif` sağ üstte, başlığın yanında durur; başlık ve üst etiket 1200 px ile sınırlıdır.
- Şablon kapanışı ve sınırlar tablosunu yalnız bileşeni göstermek için aynı sayfada birleştirir. Sponsorlu / kurumsal iskelette sınırlar eklerin ilk sayfasındadır ve kapanış tek satırla bu eke atıf verir; birleşik yerleşim açık hackathonun "sonraki adım" sayfasına uyar (`references/narrative-skeletons.md`).

## 3. `data-rol`, `data-kanit`, `data-rakam-muaf`

| Nitelik | Değer | Nereye konur | Denetim | Yasak kullanım |
|---------|-------|--------------|---------|----------------|
| `data-rol` | `etiket`, `dipnot`, `altbilgi` (küçük harf) | `etiket`: `.kicker`, `.etiket`, `.kunye`, `.isaret`, tablo `thead`, `.rozetler`. `dipnot`: `.ev`, `.cap`. `altbilgi`: `.foot` | S4: bu üç roldeki metin ≥ 36 px. Rolsüz metin ve başka değer taşıyan metin gövdedir: S3, ≥ 48 px | Gövde metnine, 48 px'e sığmadığı için rol vermek |
| `data-kanit` | Defter kimliği: `K1`; birden çok kimlik virgülle: `K1,K2` | Rakamı içeren en küçük kapsayıcı: `.stat`, rakamlı `.band-zemin`, `figure.grafik`, tablo hücresi, başlıktaki `span.vurgu` | S12: rakamlı metnin kendisinde ya da atasında boş olmayan kimlik. S13: her kimlik defterde | `.slide`, `.icerik` ya da `main` gibi geniş kapsayıcıya koymak; boş değer (`data-kanit=""`) |
| `data-rakam-muaf` | Değersiz nitelik | `.foot` (sayfa numarası); kaynak satırı (`.ev` "Kaynak: …"); rakam içeren ad ("IEC 104", "Python 3.11") | S12: atasında bu nitelik olan rakam kanıt aramaz | Bir iddia rakamını defterden kaçırmak |

Kurallar:

- Rol, öğenin kendisinden ya da en yakın atasından okunur. Bu yüzden `thead` ve `.rozetler` tek nitelikle tüm alt öğelerini kapsar. Rollü bir kapsayıcının içine gövde metni konmaz; konursa o metin de 36 px eşiğine düşer ve S3 atlatılmış olur.
- SVG `<text>` rol taşımaz; S4 her grafik yazısına 36 px eşiğini uygular (`references/charts.md`).
- `data-kanit` kapsayıcının içindeki bütün rakamları defter kaydına bağlar. Geniş bir kapsayıcı, sayfadaki her rakamı tek kayda bağlamış gibi görünür; S12 geçer ama rakamla kaydın eşleşmesi kaybolur.
- Kimlik defterdeki `id` ile birebir yazılır (`K3`; `K03` ya da `k3` değil). Defterde olmayan rakam için önce kayıt eklenir ya da rakam çıkarılır: kaynağını göster ya da çıkar (`references/evidence-ledger.md`).
- Her kimlikli rakamın köken etiketi aynı sayfadadır. Kutu, bant ve grafikte `.ev` aynı kapsayıcının içinde durur. Başlıktaki rakamın etiketi, aynı kimliği taşıyan bileşenin `.ev` öğesidir (şablonda 4. sayfa: başlıktaki `%48` ile grafik ikisi de `K2`).
- Köken etiketinin metni defter kaydının `koken` alanından gelir ("▸ ölçüm · {tarih}", "▸ test senaryomuzda", ...); tam tablo `references/evidence-ledger.md` dosyasındadır.
- `data-rakam-muaf` bir kimlikli kapsayıcının içinde de kullanılır: şablonun 2. sayfasında `%21` kutusu `K6` taşır, kutudaki kaynak satırı ayrıca `data-rakam-muaf` taşır. Satırdaki tarih ve sayfa numarası iddia değildir.
- Rakam içeren bir ad metnin içinde geçiyorsa yalnız ad sarılır: `<span data-rakam-muaf>IEC 104</span>`.
- Denetim: `node scripts/verify-deck.mjs SUNUM_<proje>.html --kanit SUNUM_KANIT_<proje>.md`. Düzeltme yolları `references/verification.md` dosyasındadır.
