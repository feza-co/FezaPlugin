# Palet

Sunumun renkleri, jüri ya da sponsorun marka renginden `scripts/palette.mjs` ile türetilir. Marka rengi korunur: metin tonu yalnız WCAG AA'yı sağlayana kadar koyulaştırılır, dekor tonu marka renginin kendisidir. Marka renginin nereden bulunacağı `references/jury-discovery.md` dosyasındadır.

## Token kuralları

Girdi: marka rengi (hex) ve zemin (varsayılan `#ffffff`). Her token, `--css` çıktısında aynı adla CSS değişkeni olur (`--zemin`, `--metin`, ...).

| Token | Kural | Kullanım |
|-------|-------|----------|
| `zemin` | Girdi zemin | Sayfa zemini |
| `metin` | `#1d2733`; zeminde < 4,5:1 ise OKLCH L düşürülür | Başlık ve gövde metni |
| `metin-ikincil` | `#5a6878`; zeminde < 4,5:1 ise OKLCH L düşürülür | Köken etiketi (`.ev`), ikincil metin |
| `vurgu-dekor` | Marka rengi aynen | Sol şerit (`border-left`), kısa çizgi, ikon; metin ve grafik serisi için kullanılmaz |
| `vurgu-metin` | Marka rengi zeminde ≥ 4,5:1 ise aynen. Değilse OKLCH'de C ve h korunur, L 0,005 adımlarla düşürülür; **ilk** ≥ 4,5:1 değerde durulur | Üst etiket (`.kicker`), vurgulu metin, grafikte vurgulanan seri |
| `vurgu-zemin` | OKLCH L = 0,97, C = min(C, 0,03), aynı h | Açıklama bantları |
| `vurgu-uzeri` | `#ffffff`, eğer `vurgu-metin` üzerinde ≥ 4,5:1; değilse `metin` | `vurgu-metin` zeminli banttaki metin |
| `cizgi` | `#e3e7ec` | Ayırıcı ve tablo çizgileri |

Hesaplama ayrıntıları:

- Kontrast WCAG 2.x göreli parlaklık formülüyle hesaplanır ve yuvarlanmaz.
- Oklab / OKLCH dönüşümü Björn Ottosson'un 2020 tanımına göre yapılır.
- Koyulaştırma sırasında renk sRGB dışına çıkarsa yalnız C azaltılır. Hedef hiç sağlanamazsa sonuç `#000000` olur.
- Betik yalnız koyulaştırır. Koyu bir zeminde metin token'ları 4,5:1'e ulaşamaz; bu durumda stderr'e uyarı yazılır, çıkış kodu 0 kalır ve çıktı olduğu gibi kullanılmaz (CLI örnekleri, Örnek 6).

## AA zorunlu, AAA bilgi

| Seviye | Eşik | Dayanak | Deck'te karşılığı |
|--------|------|---------|-------------------|
| AA | Metin ≥ 4,5:1; büyük metin ≥ 3:1 | WCAG 2.2 SC 1.4.3 | Palet tüm metin token'larında 4,5:1 hedefler. `verify-deck` S9 her metin öğesini gerçek zeminiyle ölçer; eşik altı FAIL'dir. |
| AAA | Metin ≥ 7:1; büyük metin ≥ 4,5:1 | WCAG 2.2 SC 1.4.6 | Palet AAA hedeflemez. S10 yalnız bilgi verir, hiçbir zaman FAIL değildir. |

Kurallar:

- AAA için marka rengi koyulaştırılmaz. Grid Up denemesinde turuncu 7:1'e koyulaştırıldı ve kullanıcı rengin bozulduğunu söyledi (K16).
- Büyük metin: ≥ 24 px ya da ≥ 18,66 px ve kalın. Sunumda hiçbir metin 36 px'in altına inmediği için (S4) metinlerin tamamı büyük metin sayılır ve S9'un fiilî eşiği 3:1'dir. Palet yine de 4,5:1 hedefler; bu pay, token'ların başka zeminlerde kullanıldığı durumları karşılar.
- Palet yalnız `contrast` kaydındaki çiftleri güvenceye alır: `metin/zemin`, `metin-ikincil/zemin`, `vurgu-metin/zemin`, `vurgu-uzeri/vurgu-metin`. Diğer birleşimleri S9 ölçer. Örneğin `#ff671e` paletinde `vurgu-zemin` üzerindeki metinler şöyledir: `metin` 13,79:1, `metin-ikincil` 5,20:1, `vurgu-metin` 4,17:1 (büyük metin eşiği 3:1'i geçer, 4,5:1'in altındadır). Açıklama bandında metin rengi olarak `metin` tercih edilir.

Metindeki oranlar iki basamağa yuvarlanmıştır. Betik ve `verify-deck` karşılaştırmayı yuvarlamadan yapar.

## Dekor ve metin ayrımı (Grid Up örneği)

Grid Up ekibi parlak turuncuyu yalnız dekorda, koyu bir turuncuyu metinde kullandı. Palet bu ayrımı otomatik üretir ve metin tonunu ekibin elle seçtiğinden daha az koyulaştırır:

| Ton | Hex | Beyaz zeminde | OKLCH (L, h) | Kullanım |
|-----|-----|---------------|--------------|----------|
| Marka rengi (`vurgu-dekor`) | `#ff671e` | 2,91:1 | 0,698; 41,6° | Şerit, kısa çizgi, ikon |
| Ekibin elle seçtiği metin tonu | `#c64c12` | 4,73:1 | 0,574; 41,1° | Metin (Grid Up) |
| Paletin metin tonu (`vurgu-metin`) | `#cd4b00` | 4,56:1 | 0,583; 41,5° | Metin (palet) |

Kurallar:

- Metinde `vurgu-dekor` kullanılmaz. Koyu marka renklerinde iki token zaten aynıdır: `#0b1f4b` hem dekor hem metin tonudur (16,01:1).
- Paletin verdiği `vurgu-metin` elle daha fazla koyulaştırılmaz. Marka rengini AA'nın gerektirdiğinden fazla koyulaştırmak anti-hedeftir.
- Uç değerler de AA'yı sağlar: açık sarı `#ffe600` için metin tonu `#847600` (4,59:1), düşük doygunluklu gri `#808080` için `#767676` (4,54:1) olur; `#0b1f4b` değişmez.
- Dekor tonu zeminde çok açık kalabilir (`#ffe600` beyazda 1,27:1). Şerit ve süs için bu kabul edilir. Grafikte anlam taşıyan seri için WCAG 2.2 SC 1.4.11 grafik öğelerinde 3:1 ister; bu yüzden vurgulanan seri her zaman `vurgu-metin` ile çizilir (`references/charts.md`, G4). `verify-deck` bu oranı ölçmez; görsel öz-denetimde bakılır (`references/verification.md`).

## CLI örnekleri

Kullanım: `node scripts/palette.mjs --brand <hex> [--bg <hex>] [--css]`. Hex `#rrggbb` ya da `#rgb` biçimindedir. Kabukta `#` yorum başlatabileceği için değer tırnakla yazılır. Varsayılan çıktı JSON'dur. Çıkış kodu başarıda 0, geçersiz hex ya da hatalı argümanda 2'dir.

### Örnek 1: Varsayılan JSON çıktısı (Grid Up turuncusu)

```text
$ node scripts/palette.mjs --brand "#ff671e"
{
  "tokens": {
    "zemin": "#ffffff",
    "metin": "#1d2733",
    "metin-ikincil": "#5a6878",
    "vurgu-dekor": "#ff671e",
    "vurgu-metin": "#cd4b00",
    "vurgu-zemin": "#fff2ed",
    "vurgu-uzeri": "#ffffff",
    "cizgi": "#e3e7ec"
  },
  "contrast": {
    "metin/zemin": 15.105163905637115,
    "metin-ikincil/zemin": 5.697123241800535,
    "vurgu-dekor/zemin": 2.912279380034597,
    "vurgu-metin/zemin": 4.562977588366491,
    "vurgu-uzeri/vurgu-metin": 4.562977588366491
  }
}
```

### Örnek 2: `--css` çıktısı

Bu satır sunumun `:root` kuralı olarak kullanılır.

```text
$ node scripts/palette.mjs --brand "#ff671e" --css
:root{--zemin:#ffffff;--metin:#1d2733;--metin-ikincil:#5a6878;--vurgu-dekor:#ff671e;--vurgu-metin:#cd4b00;--vurgu-zemin:#fff2ed;--vurgu-uzeri:#ffffff;--cizgi:#e3e7ec}
```

### Örnek 3: Koyu marka rengi değişmez

```text
$ node scripts/palette.mjs --brand "#0b1f4b" --css
:root{--zemin:#ffffff;--metin:#1d2733;--metin-ikincil:#5a6878;--vurgu-dekor:#0b1f4b;--vurgu-metin:#0b1f4b;--vurgu-zemin:#f0f5ff;--vurgu-uzeri:#ffffff;--cizgi:#e3e7ec}
```

### Örnek 4: Açık sarı ve gri yalnız metin tonunda koyulaşır

```text
$ node scripts/palette.mjs --brand "#ffe600" --css
:root{--zemin:#ffffff;--metin:#1d2733;--metin-ikincil:#5a6878;--vurgu-dekor:#ffe600;--vurgu-metin:#847600;--vurgu-zemin:#f9f6df;--vurgu-uzeri:#ffffff;--cizgi:#e3e7ec}
$ node scripts/palette.mjs --brand "#808080" --css
:root{--zemin:#ffffff;--metin:#1d2733;--metin-ikincil:#5a6878;--vurgu-dekor:#808080;--vurgu-metin:#767676;--vurgu-zemin:#f5f5f5;--vurgu-uzeri:#ffffff;--cizgi:#e3e7ec}
```

### Örnek 5: Beyaz olmayan açık zemin

Zemin koyulaştıkça metin tonu da koyulaşır.

```text
$ node scripts/palette.mjs --brand "#ff671e" --bg "#f4f1ea" --css
:root{--zemin:#f4f1ea;--metin:#1d2733;--metin-ikincil:#5a6878;--vurgu-dekor:#ff671e;--vurgu-metin:#bf4500;--vurgu-zemin:#fff2ed;--vurgu-uzeri:#ffffff;--cizgi:#e3e7ec}
```

### Örnek 6: Koyu zemin

Betik uyarır ve çıkış kodu 0 kalır, ancak metin token'ları kullanılamaz. Açık bir zemin seçilir ya da koyu tarzda metin renkleri elle belirlenip S9 ile doğrulanır.

```text
$ node scripts/palette.mjs --brand "#ff671e" --bg "#0b1f4b" --css
Uyarı: metin/zemin kontrastı 1.31:1 (< 4,5:1). Palet yalnız koyulaştırır; açık bir zemin seç.
Uyarı: metin-ikincil/zemin kontrastı 1.31:1 (< 4,5:1). Palet yalnız koyulaştırır; açık bir zemin seç.
:root{--zemin:#0b1f4b;--metin:#000000;--metin-ikincil:#000000;--vurgu-dekor:#ff671e;--vurgu-metin:#ff671e;--vurgu-zemin:#fff2ed;--vurgu-uzeri:#000000;--cizgi:#e3e7ec}
```

### Örnek 7: Geçersiz hex (çıkış 2)

```text
$ node scripts/palette.mjs --brand "#12"
Girdi hatası: Geçersiz hex renk: "#12"
```
