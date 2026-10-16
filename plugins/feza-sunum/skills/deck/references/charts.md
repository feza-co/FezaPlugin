# Grafikler

Bir sayfanın görsel kanıtı bir sayı dizisiyse grafik, `.grafik` bileşeninde (`references/components.md`) satır içi SVG olarak çizilir. Grafikteki her değer kanıt defterindedir (`references/evidence-ledger.md`). Bu belge mesaja göre grafik seçimini, çizim kurallarını ve şablondaki grafikle uyumlu SVG iskeletini verir. Dayanakların kaynakları `references/research-basis.md` dosyasındadır.

## 1. Mesaj → grafik

Grafik, sayfanın iddia cümlesinin (`.h1`) söylediği şeye göre seçilir. Aşağıdaki tablo, Financial Times Visual Vocabulary'nin mesaj kategorilerinden yola çıkılarak bu skill için yazılmıştır; FT'nin metni ve örnekleri kullanılmaz. Seçimde ortak eksen üzerinde konum ve uzunluk önce gelir, çünkü bu kodlamalar açı ve alandan daha doğru okunur (Cleveland & McGill 1984; Heer & Bostock 2010).

Önce grafiğin gerekip gerekmediğine bakılır:

| Durum | Grafik yerine |
|-------|---------------|
| Bir ya da iki rakam | Rakam kutusu (`.stat`) |
| Sıralı bir süreç | Üç adım (`.adimlar`) |
| Nitel karşılaştırma | Tablo (`.tablo`) |

| Mesaj kategorisi | Sunumdaki iddia örneği | Önerilen biçim | Kaçınılan | Eksen |
|------------------|------------------------|----------------|-----------|-------|
| Büyüklük | "Yeni yöntem kaynağın yarısını harcar" | Sütun ya da yatay çubuk; karşılaştırmada iki seri yan yana (şablondaki grafik) | Pasta, 3B sütun, ikon dizisiyle ölçek | Sıfırdan başlar |
| Sıralama | "Sürenin çoğu veri hazırlığında geçiyor" | Büyükten küçüğe sıralı yatay çubuk; anlatılan çubuk vurgulu | Alfabetik sıra, pasta | Sıfırdan başlar |
| Zaman içinde değişim | "Hata oranı her sürümde düştü" | Çok noktada çizgi; az ve ayrık dönemde sütun; önce / sonra için iki noktalı eğim çizgisi | Çok serili alan grafiği; eşit olmayan aralıkları eşit çizmek | Çizgide sıfır şart değil, başlangıç değeri eksende yazılır; sütunda sıfırdan başlar |
| Sapma | "Tahmin gerçekleşenden en çok %5 saptı" | Sıfır ya da hedef çizgisinden iki yöne çubuk | Farkı iki ayrı seriden okutmak | Referans çizgisi (sıfır ya da hedef) çizili ve etiketli |
| Parça-bütün | "Maliyetin yarısı enerjiden" | Tek yığılmış %100 çubuk ya da sıralı çubuk; küçük parçalar "diğer" altında toplanır | Pasta, halka, 3B | Toplam %100 yazılır |
| Dağılım | "Yanıtların çoğu 200 ms'nin altında" | Histogram, nokta şeridi ya da kutu grafiği; eşik çizgisiyle | Dağılım yerine yalnız ortalama | Histogram sıfırdan başlar |
| İlişki | "Veri arttıkça doğruluk artıyor" | Saçılım (nokta) grafiği; az ve doğrudan etiketli nokta | Çift eksenli çizgi | Sıfır şart değil; iki eksende ad ve birim. İlişki nedensellik diye sunulmaz |
| Akış | "İstek üç aşamada işlenir" | Üç adım (`.adimlar`); miktar taşıyan akış gerekiyorsa az düğümlü sade akış çizimi | Çok düğümlü akış diyagramı | — |
| Mekânsal | "Arızaların çoğu iki bölgede" | Konum mesajın kendisiyse gömülü, sade SVG harita ve doğrudan etiket; değilse bölgelere göre sıralı çubuk | Dış harita servisi (S14); küçük farkı renk tonuyla göstermek | — |

## 2. Kurallar

| # | Kural | Uygulama | Dayanak / denetim |
|---|-------|----------|-------------------|
| G1 | Çubuk sıfırdan başlar | Çubuk ve sütunun tabanı 0 değeridir; eksen kesilmez ve kırılmaz. Çizgi ve nokta grafikte sıfır şart değildir; eksenin başlangıç değeri yazılır. Kesik eksen açıklama metniyle telafi edilmez: bozulmuş grafik doğru açıklama metniyle de yanlış okunur. | Datawrapper Academy; Pandey vd. (2015); görsel öz-denetim |
| G2 | Doğrudan etiket | Gösterge kutusu (lejant) kullanılmaz. Seri adı, serinin son öğesinin yanına kısa bir kılavuz çizgisiyle yazılır (şablonda sağdaki "Sabit sayı" ve "Tahminle"). Değer etiketi gerekiyorsa çubuğun ucuna yazılır. Renk tek başına anlam taşımaz; her serinin adı yazılıdır. | Mayer & Fiorella (2014), bitişiklik; öz-denetim soru 4 |
| G3 | Tek vurgu serisi | Anlatılan seri `.f-vurgu` / `.s-vurgu`, karşılaştırma serileri `.f-ikincil` / `.s-ikincil` ile çizilir. Vurgulu serinin adı `.t-seri.t-vurgu`, diğerlerininki `.t-seri.t-ikincil` sınıfını taşır. Başlıktaki vurgulu söz (`.vurgu`) bu seriyi anlatır. | Mayer & Fiorella (2014), vurgulama; öz-denetim soru 3 |
| G4 | Seri zeminde ≥ 3:1 | Anlam taşıyan çubuk, çizgi ve nokta zeminde en az 3:1 kontrastla çizilir (WCAG 2.2 SC 1.4.11). Bu yüzden vurgu serisi marka renginin metin tonuyla (`--vurgu-metin`) çizilir. Marka rengi zeminde ≥ 4,5:1 ise bu token marka renginin kendisidir; değilse aynı ton yalnız AA için koyulaştırılmıştır (`references/palette.md`). Örnek: `#ff671e` beyazda 2,91:1'dir; seride `#cd4b00` (4,56:1) kullanılır. `figure.grafik` içinde `.s-dekor` ve `.f-dekor` kullanılmaz (şablon testi). Seriler arasında zemin rengi boşluk bırakılır (şablonda 8 px); böylece her çubuğun komşusu zemindir. | `verify-deck` ölçmez; görsel öz-denetim |
| G5 | Çok seride Okabe–Ito | Tek vurgu ve gri yetmiyorsa, yani her seri ayrı ayrı ayırt edilmek zorundaysa Okabe–Ito paleti kullanılır (aşağıdaki sıra ve CSS). Seri sayısı küçük tutulur; fazlası "diğer" altında toplanır ya da grafik ikiye bölünür. Seri adları `--metin` ile yazılır ve önlerine seri renginde küçük bir kare konur: Okabe–Ito renklerinin bir kısmı metin için yeterli kontrast vermez (sarı `#F0E442` beyazda 1,32:1) ve renk tek başına anlam taşımamalıdır. | R `palette.colors()`; S9 |
| G6 | Grafik yazısı ≥ 36 px | Yazılar gerçek `<text>` öğesidir; path'e ya da görsele çevrilmez. Ekranda çizilen boyut, `font-size` ile SVG'nin ekrandaki ölçeğinin çarpımıdır ve ≥ 36 px olmalıdır. `<svg>` öğesinin `width` ve `height` değerleri `viewBox` ile aynı tutulur (ölçek 1); `<g transform="scale(…)">` kullanılmaz. Şablonda eksen ve kategori yazısı 38 px, seri adı 40 px kalındır. | S4 |
| G7 | Türkçe sayı biçimi | Sayılar `Intl.NumberFormat('tr-TR')` biçiminde yazılır: ondalık virgül, binlik nokta, yüzde işareti önde (`172,5`, `50.000`, `1.150`, `%48`). Sunumdaki değer, defterdeki `deger` alanıyla aynı yazılır. Komut aşağıdadır. | Node `Intl` |
| G8 | Kanıt bağı | `figure.grafik` grafikteki değerlerin bütün kimliklerini taşır: `data-kanit="K2"` ya da `data-kanit="K2,K3"`. Köken etiketi `figcaption.ev` (`data-rol="dipnot"`) öğesidir. Eksen değerleri de rakamdır ve bu kapsayıcıyla S12'yi geçer. | S12, S13 |
| G9 | Erişilebilir ad | `<svg role="img" aria-labelledby="…">` ve ilk çocuk olarak `<title id="…">`. Başlık metni grafiğin ne gösterdiğini, yöntemini ve tüm değerleri cümle olarak verir. `<title>` görünmez ve sayfanın kelime sayısına girmez. | S16 (`svg-img-alt`) |
| G10 | Başlık çıkarım cümlesidir | Grafiğin ayrı başlığı yoktur; sayfanın `.h1` öğesi grafikten çıkan iddiadır ("Tahminle pişirilseydi artan yemek %48 azalırdı"). Eksen adı yalnız birim için yazılır (şablonda sol üstte "artan tabak"). | Garner & Alley (2013) |
| G11 | Sade çizim | Izgara 3–4 yatay çizgidir (`.s-cizgi`, 2 px); taban çizgisi `.s-ikincil`, 3 px. Tik işareti, 3B, gölge, degrade, desen ve çift eksen kullanılmaz. | Mayer & Fiorella (2014), gereksiz öğe çıkarma; öz-denetim soru 5 |
| G12 | Az veri, tek mesaj | Grafik yaklaşık 3 saniyede okunur. Ayrıntılı sonuçlar `aside.notes` öğesine ve kanıt dosyasına gider. Grafik yazıları sayfanın kelime sayısına dahildir. | Duarte (2012); S5 |
| G13 | Yerleşim payı | SVG yazısı satır kırmaz. Segoe UI olmayan makinede yedek font (ör. Linux'ta DejaVu Sans) yaklaşık %10–15 daha geniştir. Doğrudan etiketin sonu ile `viewBox`'ın sağ kenarı arasında etiket genişliğinin en az dörtte biri kadar boşluk; yan yana yazılar arasında aynı pay; üst üste yazılar arasında en az bir yazı yüksekliği bırakılır. Her öğe `viewBox` içinde kalır. | S6, S8 |

Sayı biçimi komutu (G7):

```text
$ node -e "const f=new Intl.NumberFormat('tr-TR'); console.log(f.format(172.5), f.format(50000), f.format(1150), new Intl.NumberFormat('tr-TR',{style:'percent'}).format(0.48))"
172,5 50.000 1.150 %48
```

### Okabe–Ito sırası

| Sıra | Renk | Hex | Beyaz zeminde | Kullanım |
|-----:|------|-----|---------------|----------|
| 1 | Mavi | `#0072B2` | 5,18:1 | Dolgu, çizgi, nokta |
| 2 | Kırmızımsı turuncu | `#D55E00` | 3,86:1 | Dolgu, çizgi, nokta |
| 3 | Mavimsi yeşil | `#009E73` | 3,42:1 | Dolgu, çizgi, nokta |
| 4 | Kırmızımsı mor | `#CC79A7` | 3,06:1 | Dolgu, çizgi, nokta; beyazdan koyu zeminde 3:1'in altına iner |
| 5 | Siyah | `#000000` | 21:1 | Dolgu, çizgi, nokta |
| 6 | Turuncu | `#E69F00` | 2,25:1 | Yalnız dolgu, kenar çizgisiyle |
| 7 | Gök mavisi | `#56B4E9` | 2,30:1 | Yalnız dolgu, kenar çizgisiyle |
| 8 | Sarı | `#F0E442` | 1,32:1 | Yalnız dolgu, kenar çizgisiyle |

- Sıra bu skill'in seçimidir: beyaz zeminde 3:1'i kendi başına sağlayan beş renk önce gelir. Oranlar aşağı yuvarlanmıştır.
- Beyaz olmayan zeminde oran yeniden ölçülür. `node scripts/palette.mjs --brand "<seri hex>" --bg "<zemin>"` çıktısındaki `contrast` kaydının `vurgu-dekor/zemin` değeri, seri renginin o zemindeki oranıdır. Örnek: `#CC79A7` için `--bg "#f4f1ea"` ile değer 2,71:1'dir; bu zeminde 4. renk de kenar çizgisi alır.
- 3:1'in altındaki renk yalnız dolgu olarak ve 2 px `--metin` kenar çizgisiyle (`.kenar`) kullanılır; ince çizgi ve küçük noktada kullanılmaz.

Okabe–Ito sınıfları şablonda yoktur. Çok serili grafik varsa sunumun `<style>` bloğunun sonuna eklenir:

```css
/* Çok serili grafik: Okabe–Ito (references/charts.md) */
svg .f-oi1{fill:#0072b2} svg .f-oi2{fill:#d55e00} svg .f-oi3{fill:#009e73} svg .f-oi4{fill:#cc79a7}
svg .f-oi5{fill:#000000} svg .f-oi6{fill:#e69f00} svg .f-oi7{fill:#56b4e9} svg .f-oi8{fill:#f0e442}
svg .s-oi1{stroke:#0072b2} svg .s-oi2{stroke:#d55e00} svg .s-oi3{stroke:#009e73} svg .s-oi4{stroke:#cc79a7} svg .s-oi5{stroke:#000000}
svg .kenar{stroke:var(--metin);stroke-width:2}
```

## 3. SVG iskeleti

İskelet, şablonun 4. sayfasındaki grafiktir: iki seri, beş kategori, gruplu sütun. Ölçüler `.icerik` alanına göredir: genişlik 1696 px (1920 − 12 px şerit − 108 px ve 104 px iç boşluk), yükseklik 520 px.

```html
<figure class="grafik" data-kanit="K2">
  <svg width="1696" height="520" viewBox="0 0 1696 520" role="img" aria-labelledby="g4-ad">
    <title id="g4-ad">Gün başına artan tabak, geçen dönemin beş haftalık verisiyle geriye dönük test (gün ortalaması). Sabit sayıyla: pazartesi 280, salı 190, çarşamba 230, perşembe 160, cuma 290. Tahminle: 130, 110, 120, 88, 150. Haftalık toplam 1.150 tabaktan 598 tabağa iner, %48 az.</title>
    <!-- 1. Izgara: eksen değerlerinde yatay çizgi (taban hariç) -->
    <line class="s-cizgi" x1="160" y1="80" x2="1300" y2="80" stroke-width="2"/>
    <line class="s-cizgi" x1="160" y1="200" x2="1300" y2="200" stroke-width="2"/>
    <line class="s-cizgi" x1="160" y1="320" x2="1300" y2="320" stroke-width="2"/>
    <!-- 2. Seriler: karşılaştırma .f-ikincil, anlatılan seri .f-vurgu; h = değer × 1,2; y = 440 − h -->
    <rect class="f-ikincil" x="190" y="104" width="80" height="336"/>
    <rect class="f-vurgu" x="278" y="284" width="80" height="156"/>
    <rect class="f-ikincil" x="418" y="212" width="80" height="228"/>
    <rect class="f-vurgu" x="506" y="308" width="80" height="132"/>
    <rect class="f-ikincil" x="646" y="164" width="80" height="276"/>
    <rect class="f-vurgu" x="734" y="296" width="80" height="144"/>
    <rect class="f-ikincil" x="874" y="248" width="80" height="192"/>
    <rect class="f-vurgu" x="962" y="334.4" width="80" height="105.6"/>
    <rect class="f-ikincil" x="1102" y="92" width="80" height="348"/>
    <rect class="f-vurgu" x="1190" y="260" width="80" height="180"/>
    <!-- 3. Taban (sıfır) çizgisi, serilerin üstünde -->
    <line class="s-ikincil" x1="160" y1="440" x2="1300" y2="440" stroke-width="3"/>
    <!-- 4. Doğrudan etiket kılavuzları: son grubun çubuk tepesinden etiket sütununa -->
    <line class="s-ikincil" x1="1182" y1="92" x2="1290" y2="92" stroke-width="2"/>
    <line class="s-vurgu" x1="1270" y1="260" x2="1290" y2="260" stroke-width="2"/>
    <!-- 5. Yazılar: eksen adı, eksen değerleri, seri adları, kategoriler -->
    <text class="t-ikincil" x="0" y="40">artan tabak</text>
    <text class="t-ikincil" x="130" y="93" text-anchor="end">300</text>
    <text class="t-ikincil" x="130" y="213" text-anchor="end">200</text>
    <text class="t-ikincil" x="130" y="333" text-anchor="end">100</text>
    <text class="t-ikincil" x="130" y="453" text-anchor="end">0</text>
    <text class="t-seri t-ikincil" x="1302" y="106">Sabit sayı</text>
    <text class="t-seri t-vurgu" x="1302" y="274">Tahminle</text>
    <text x="274" y="496" text-anchor="middle">Pzt</text>
    <text x="502" y="496" text-anchor="middle">Sal</text>
    <text x="730" y="496" text-anchor="middle">Çar</text>
    <text x="958" y="496" text-anchor="middle">Per</text>
    <text x="1186" y="496" text-anchor="middle">Cum</text>
  </svg>
  <figcaption class="ev" data-rol="dipnot">▸ test senaryomuzda</figcaption>
</figure>
```

Ölçüler:

| Parça | Şablondaki değer | Kural |
|-------|------------------|-------|
| Çizim alanı | x 160–1300, y 80–440 | Solda eksen yazısı, sağda doğrudan etiket için yer kalır |
| Ölçek | k = (440 − 80) / 300 = 1,2 px | Eksenin üst değeri (300) en büyük veriden büyük, yuvarlak bir sayıdır |
| Çubuk | `h = değer × k`, `y = 440 − h`, genişlik 80 | Örnek: 280 → `h` 336, `y` 104 |
| Grup | İlk grup x 190; çift içinde adım 88 (8 px boşluk); grup adımı 228 | Kategori yazısı grubun ortasındadır: `x = grup başı + 84`, `y` 496 |
| Eksen değerleri | x 130, `text-anchor="end"`, `y = 440 − t × k + 13` | 13 px kaydırma, 38 px yazının ortasını çizgiye denk getirir |
| Doğrudan etiket | Kılavuz çizgisi son grubun çubuk tepesinden x 1290'a; ad x 1302, `y = tepe + 14` | Etiketler arasında en az bir yazı yüksekliği dikey fark (G13) |

Koordinatlar elle değil, küçük bir hesapla yazılır. Aşağıdaki betik `.feza/deck/<zaman>/grafik.mjs` olarak kaydedilip `node` ile çalıştırılır; çıktısı şablondaki çubuk, kategori ve eksen satırlarıyla birebir aynıdır. Veri dizisi defterdeki değerlerle değiştirilir.

```js
const f = new Intl.NumberFormat('tr-TR');
const TABAN = 440, UST = 80, EKSEN_UST = 300, k = (TABAN - UST) / EKSEN_UST;
const r = (v) => Math.round(v * 100) / 100;
const veri = [['Pzt', 280, 130], ['Sal', 190, 110], ['Çar', 230, 120], ['Per', 160, 88], ['Cum', 290, 150]];
veri.forEach(([ad, sabit, tahmin], i) => {
  const x = 190 + i * 228;
  console.log(`<rect class="f-ikincil" x="${x}" y="${r(TABAN - sabit * k)}" width="80" height="${r(sabit * k)}"/>`);
  console.log(`<rect class="f-vurgu" x="${x + 88}" y="${r(TABAN - tahmin * k)}" width="80" height="${r(tahmin * k)}"/>`);
  console.log(`<text x="${x + 84}" y="496" text-anchor="middle">${ad}</text>`);
});
for (const t of [300, 200, 100, 0]) {
  console.log(`<text class="t-ikincil" x="130" y="${r(TABAN - t * k + 13)}" text-anchor="end">${f.format(t)}</text>`);
}
```

Biçime göre değişen parçalar:

| Biçim | İskeletten farkı |
|-------|------------------|
| Yatay çubuk (sıralama, büyüklük) | Taban dikey bir çizgidir (`.s-ikincil`, 3 px); çubuk `width = değer × k` ile tabandan sağa uzar. Kategori adı tabanın solunda `text-anchor="end"` ile, değer etiketi çubuğun ucunda yazılır. Çubuklar büyükten küçüğe dizilir. |
| Çizgi (zaman içinde değişim) | Seri `<polyline class="s-vurgu" fill="none" stroke-width="6" points="…"/>`; karşılaştırma serisi `.s-ikincil`, 4 px. Veri noktalarında aynı tonda `<circle class="f-vurgu" r="8">`. Seri adı son noktanın sağında yazılır. |
| Nokta / saçılım (ilişki) | `<circle r="10">`; anlatılan nokta `.f-vurgu`, diğerleri `.f-ikincil`. İki eksende de ad ve birim yazılır; etiket yalnız anlatılan noktalara konur. |
| Sapma | Taban yerine ortada sıfır ya da hedef çizgisi (`.s-metin`, 3 px) ve etiketi; artı değer yukarı, eksi değer aşağı çizilir. Yön, etiket metninde de yazılır (`+%3`, `−%5`). |
| Çok seri (Okabe–Ito) | `.f-vurgu` ve `.f-ikincil` yerine sıradaki `.f-oi1`, `.f-oi2`, ...; 3:1'in altındaki renklerde `.kenar` eklenir. Seri adları `--metin` ile, önlerinde seri renginde küçük bir kareyle yazılır (G5). |
