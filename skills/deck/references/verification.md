# Sunum Doğrulaması

Doğrulama üç katmanlıdır:

1. **Betik:** `scripts/verify-deck.mjs` S1–S16 eşiklerini Chromium'da ölçer.
2. **HCI katmanı:** her metin öğesinin gerçek zeminiyle kontrastı (S9) ve axe-core taraması (S16).
3. **Görsel öz-denetim:** sayfa görüntülerine bakılarak araştırma tabanlı sorular sorulur.

Eşikler `references/deck-thresholds.md` dosyasındadır ve gevşetilmez.

## Doğrulama sırası

Komutlar proje kökünde çalıştırılır; `scripts/` bu skill'in klasörüdür. `<zaman>`, oturum boyunca aynı kalan `YYYYMMDD-HHMMSS` değeridir. Rapor ve sayfa görüntüleri aynı ara klasöre (`.feza/deck/<zaman>/`) yazılır; bu klasör teslim edilmez.

| Adım | Komut ya da iş | Çıktı | Geçme koşulu |
|------|----------------|-------|--------------|
| 1 · Defter | `node scripts/ledger.mjs SUNUM_KANIT_<proje>.md` | Alan kuralı hataları | Çıkış 0 |
| 2 · Betik | `node scripts/verify-deck.mjs SUNUM_<proje>.html --kanit SUNUM_KANIT_<proje>.md --out .feza/deck/<zaman>/` | `report.json` ve kısa tablo | Çıkış 0 (S10 yalnız bilgi) |
| 3 · Render | `node scripts/render.mjs SUNUM_<proje>.html --pdf SUNUM_<proje>.pdf --png .feza/deck/<zaman>/` | PDF, `sayfa-NN.png`, stdout'ta JSON | Çıkış 0: `pdfPages` = `pages`, `fontsEmbedded` `true` |
| 4 · Görsel öz-denetim | Her `sayfa-NN.png` okunur, aşağıdaki sorular sorulur | Bulgu listesi | Tüm sorular "evet" |

Notlar:

- `verify-deck` defteri yalnız ayrıştırır ve S13'te kimlikleri karşılaştırır. Köken, tarih ve zorunlu alan kurallarını adım 1'deki `ledger.mjs` denetler.
- `--kanit` her zaman verilir. Verilmezse S13 `ok: null` olur; teslimde S12 ve S13'ün geçmesi gerekir (`references/quality-gate.md`).
- `--json` verilirse stdout'a kısa tablo yerine `report.json` içeriği yazılır.
- PNG'ler varsayılan olarak 0,5 ölçekte (960 × 540) üretilir. Hiza ve ok ucu gibi ayrıntılar için `--scale 1` ile 1920 × 1080 üretilir.

`render.mjs` bulguları:

| Bulgu | Neden | Düzeltme |
|-------|-------|----------|
| Çıkış 1, `pdfPages` ≠ `pages` | Bir sayfa tuvale sığmıyor ya da sayfa sonu eksik | `@page{size:1920px 1080px;margin:0}` ve her `.slide` için 1920 × 1080 px; S6'daki "sayfa boyutu" satırı düzeltilir |
| Çıkış 1, `fontsEmbedded: false` | PDF'te gömülmemiş font | Sistem font yığını kullanılır; web fontu ve dış font dosyası kullanılmaz |
| `fontsEmbedded: null` | Kontrol edilemedi (nesne akışı ya da metinsiz PDF) | Bilgi; bulgu değildir |
| Çıkış 2, "Gizli .slide var" | `display:none`, `visibility:hidden` ya da boyutsuz sayfa | Gizli sayfa kullanılmaz; yedek sayfalar ekler bölümünde görünür sayfa olarak durur |

### Çıkış kodları

| Betik | 0 | 1 | 2 |
|-------|---|---|---|
| `scripts/ledger.mjs` | Defter geçerli | Alan kuralı hatası | Dosya ya da defter yok, JSON bozuk |
| `scripts/verify-deck.mjs` | Tümü geçti | En az bir FAIL | Araç yok, dosya yok, `.slide` yok, defter ayrıştırılamadı ya da argüman hatalı |
| `scripts/render.mjs` | Başarılı | PDF sayfa sayısı farklı ya da gömülmemiş font | Dosya yok, `.slide` yok, gizli `.slide`, argüman hatalı ya da Chromium yok |

### Sonuçların kaydı

`report.json` sonuçları `SUNUM_KANIT_<proje>.md` dosyasının "Doğrulama sonuçları" bölümüne (Bölüm 5) tablo olarak yazılır: Kod, Sonuç (`OK`, `FAIL`, `BİLGİ`, `N/A`), Değer, Eşik. S10 `BİLGİ` olarak ve öğe sayısıyla yazılır. `axe.belirsiz` sayısı da eklenir; bu düğümlere elle bakılır.

### Çıkış 2: otomatik kontrol çalışmadı

Çıkış 2'de stderr'in ilk satırı okunur:

| stderr | Anlamı | Yapılacak |
|--------|--------|-----------|
| `Girdi hatası: …` | Dosya yolu yanlış, `.slide` yok, defter ayrıştırılamadı ya da argüman hatalı | Girdi düzeltilir ve adım yeniden çalıştırılır. Defter hatasında `ledger.mjs` çıktısına bakılır. Bu durum araç eksikliği değildir. |
| `Otomatik kontrol çalışmadı: … bulunamadı.` ya da `… Chromium bulunamadı ya da başlatılamadı.` | Playwright, axe-core ya da Chromium önbellekte yok ya da başlamadı | Aşağıdaki adımlar |
| `Otomatik kontrol çalışmadı: doğrulama tamamlanamadı.` | Beklenmeyen hata (`Ayrıntı / detail` satırı) | Ayrıntıya göre girdi düzeltilir; düzelmezse aşağıdaki adımlar |

Araç çalışmadığında:

1. `node scripts/deps.mjs --check` ile eksik olan görülür.
2. `FEZA_SUNUM_NO_INSTALL=1` tanımlı değilse betikler eksik bağımlılığı önbelleğe kendileri kurmayı dener. Hata bu denemeden sonra geldiyse `node scripts/deps.mjs --install` bir kez çalıştırılır. Değişken tanımlıysa kurulum denenmez; kullanıcı kurulumu kapatmıştır.
3. Linux'ta mesaj eksik sistem kütüphanesi için `sudo` ile bir komut öneriyorsa komut çalıştırılmaz, kullanıcıya iletilir.
4. Araç yine çalışmıyorsa kullanıcıya "Otomatik kontrol çalışmadı" uyarısı, mesajın ilk satırıyla birlikte iletilir ve aşağıdaki elle kontrol listesi uygulanır.
5. Bölüm 5'e "Otomatik kontrol çalışmadı" ve nedeni yazılır. Elle bakılan kodlar "geçti (elle)" ya da "FAIL (elle)", bakılamayanlar "kontrol edilemedi" olarak işaretlenir. Ölçülmeyen hiçbir kod `OK` yazılmaz.
6. "Bilinen Boşluklar" tablosuna bir satır eklenir: boşluk "S1–S16 otomatik doğrulaması çalışmadı", neden açık (stderr'in ilk satırı), önerilen çözüm (`node scripts/deps.mjs --install`, ardından adım 2–4). Chromium yoksa PDF de üretilemez; bu eksik aynı satırda belirtilir.

Elle kontrol listesi (Chromium gerektirmez):

| Kod | Elle kontrol | Kesinlik |
|-----|--------------|----------|
| S1, S3, S4 | `<style>` ve `style` niteliklerindeki her `font-size`: `.h1` ≥ 72 px, rolsüz metin ≥ 48 px, `data-rol` taşıyan metin ≥ 36 px. Şablon sınıflarının boyutları değiştirilmemiş olmalı. SVG `<text>` için `font-size` × (çizim genişliği / `viewBox` genişliği) ≥ 36. | Kısmi: kalıtım, `em` ve `%` birimleri gözden kaçabilir |
| S2 | Satır sayısı render olmadan ölçülemez. Her başlığın tek ve kısa bir iddia cümlesi olduğuna bakılır. | Kontrol edilemedi |
| S5 | Her `.slide` içindeki görünür kelimeler (`aside.notes` hariç) sayılır; ≤ 60. | Tam (elle sayım) |
| S6, S7, S8 | Yerleşim render olmadan ölçülemez. | Kontrol edilemedi |
| S9 | Metin renkleri yalnız palet token'larıdır ve `scripts/palette.mjs` çıktısındaki `contrast` çiftleriyle kullanılır (bu betik Chromium gerektirmez). `opacity` ve yarı saydam metin rengi yoktur. | Kısmi: görsel üstündeki metin ölçülemez |
| S10 | Atlanır (bilgi). | — |
| S11 | `text-transform` aranır; sonuç 0 olmalı. | Tam |
| S12 | Görünür metindeki her rakamın kendisinde ya da atasında boş olmayan `data-kanit` ya da `data-rakam-muaf` bulunur. | Kısmi (elle tarama) |
| S13 | Tüm `data-kanit` kimlikleri (virgülle ayrılmış) defterdeki `id` listesinde bulunur; defter `scripts/ledger.mjs` ile doğrulanır. | Tam |
| S14 | `src=`, `srcset=`, `href=` (`<a>` hariç), `url(` ve `@import` aranır; her değer `data:` ya da `#` ile başlar. | Tam |
| S15 | `TBD`, `lorem`, `ipsum`, `XXX`, `???`, `{{` büyük/küçük harf duyarsız aranır. | Tam |
| S16 | `<html lang="tr">`, boş olmayan `<title>`, her `<img>`'de `alt`, `role="img"` taşıyan `<svg>`'de `<title>` ya da `aria-label`, `<ul>` ve `<ol>` altında yalnız `<li>`, `aria-hidden="true"` içinde odaklanabilir öğe yok. | Kısmi: axe kurallarının bir alt kümesi |

## S kodlarının düzeltme yolları

Her bulgu `report.json` içinde `results.<kod>.detay` dizisindedir:

- `sayfa`: 1'den başlayan `.slide` sırası; 0, sayfa dışındaki öğedir (ör. `<head>` içindeki `<link>`).
- `oge`: `etiket#kimlik.sınıf "metnin başı"` biçiminde öğe tanımı.
- `deger`: ölçülen değer.

Öğe `SUNUM_<proje>.html` içinde bulunup düzeltilir, ardından adım 2 yeniden çalıştırılır.

Ortak kurallar:

- İçerik sığmıyorsa yazı küçültülmez, içerik azaltılır. Çıkarılan ayrıntı `aside.notes` öğesine ve `SUNUM_KANIT_<proje>.md` konuşma notlarına (Bölüm 6) gider.
- Bileşen sınıflarının boyutları (`references/components.md`) satır içi `font-size` ile ezilmez.
- Kontrol; öğeyi gizleyerek, metni görsele ya da path'e çevirerek veya muaf nitelik ekleyerek atlatılmaz.

| Kod | Tipik neden | Düzeltme yolu |
|-----|-------------|---------------|
| S1 | `.h1` içinde satır içi `font-size` ya da daha küçük yazılı bir `<span>`; başlığı sığdırmak için küçültme | Satır içi boyut kaldırılır; `.h1` 72 px kalır. Başlık sığmıyorsa cümle kısaltılır (S2). |
| S2 | Başlık iki satırı aşıyor | İddia cümlesi kısaltılır; ayrıntı `.alt` alt cümlesine ya da notlara taşınır. Yazı boyutu, harf aralığı ve başlık genişliği küçültülmez. İkinci satırın sonunda pay bırakılır: Segoe UI olmayan makinede yedek font (ör. DejaVu Sans) yaklaşık %10–15 daha geniştir ve satırı daha erken kırar. |
| S3 | Gövde metni 48 px'in altında; sığdırmak için küçültülmüş kart ya da tablo hücresi | Metin bir gövde bileşenine (`.alt`, `.kart`, `.adim`, `.band-zemin`, `.band-vurgu`, `.tablo` hücresi) alınır. Sığmıyorsa kelime azaltılır ya da sayfa ikiye bölünür. `data-rol` yalnız öğe gerçekten etiket, dipnot ya da altbilgiyse eklenir. |
| S4 | Köken etiketi, açıklama ya da grafik yazısı 36 px'in altında; SVG `viewBox` genişliği çizim genişliğinden büyük | Rollü metin `.kicker`, `.ev`, `.cap` ya da `.foot` ile 36 px yazılır. SVG'de ölçülen boyut, `font-size` ile SVG'nin ekrandaki ölçeğinin çarpımıdır: `viewBox` genişliği çizim genişliğine eşitlenir (ölçek 1) ya da `font-size` büyütülür. `<g transform="scale(…)">` ile küçülen yazı da düşer. `<text>` path'e çevrilmez (`references/charts.md`). |
| S5 | Sayfa birden çok mesaj taşıyor; madde listesi; uzun tablo | Sayfa tek mesaja indirilir; ayrıntı `aside.notes`'a taşınır (sayılmaz). İki mesaj varsa iki sayfa yapılır. Tablo 2 sütun ve en fazla 4 satırdır (`.tablo`). |
| S6 | Mutlak konumlu öğe (`.motif`, ok, etiket) tuval dışında; negatif kenar boşluğu; `.slide` 1920 × 1080'den farklı | Detaydaki yön ve px kadar konum düzeltilir. "sayfa boyutu" satırında `.slide` için `width:1920px;height:1080px;box-sizing:border-box` kullanılır; `content-box`'ta 12 px sol şerit ve iç boşluk genişliğe eklenir. Taşan içerik azaltılır. |
| S7 | Sabit yükseklikli kutuda (`.kart`, bant, tablo hücresi) fazla metin; bölünmeyen uzun dizi (URL, komut) | Metin kısaltılır ya da sabit yükseklik kaldırılıp yerleşime bırakılır. `overflow:hidden` çözüm değildir: S7, `overflow` ≠ `visible` olan kutuda dikey taşmayı da sayar. Uzun URL ya da komut kısaltılır ya da notlara alınır. |
| S8 | Mutlak konumlu açıklama etiketi ya da ok metni başka bir metnin üstünde; SVG'de iki `<text>` aynı konumda | Mutlak konum yerine akış, `grid` ya da `flex` ve `gap` kullanılır. `.ekran` açıklamaları görselin yanına yerleştirilir. SVG'de `<text>` öğeleri arasında en az bir yazı yüksekliği kadar `x` / `y` farkı bırakılır. |
| S9 | Metin rengi palet dışında; `vurgu-dekor` metinde; `opacity` ya da yarı saydam renk; görsel üstünde metin | Detaydaki iki renk (metin pikseli / zemin pikseli) ve eşik okunur. Metin rengi `--metin`, `--metin-ikincil` ya da `--vurgu-metin` olur; `--vurgu-metin` zeminde `--vurgu-uzeri` kullanılır. `opacity` ile soldurma kaldırılır; görsel üstündeki metne düz zemin verilir. Zemin değiştiyse palet yeni zeminle yeniden türetilir: `node scripts/palette.mjs --brand "<hex>" --bg "<zemin>" --css` (`references/palette.md`). Marka rengi elle koyulaştırılmaz. |
| S10 | Bilgi | Düzeltme gerekmez. AAA için marka rengi koyulaştırılmaz (K16); öğe sayısı Bölüm 5'e bilgi olarak yazılır. |
| S11 | CSS `text-transform` | Kural kaldırılır; üst etiket doğrudan büyük harfle yazılır. Türkçe "İ" ve "I" elle doğru yazılır; CSS dönüşümü dil ayarına göre yanlış harf üretebilir. |
| S12 | Rakam `data-kanit` taşımayan bir öğede; boş `data-kanit=""` | Rakamı taşıyan öğeye ya da kapsayan bileşene defterdeki kimlik eklenir: `data-kanit="K3"` (birden çok kimlik için `K3,K4`). Defterde karşılığı yoksa önce deftere kayıt eklenir (`references/evidence-ledger.md`) ya da rakam çıkarılır: kaynağını göster ya da çıkar. `data-rakam-muaf` yalnız sayfa numarası, kaynak satırı ve rakam içeren ad (standart, sürüm, model: `<span data-rakam-muaf>IEC 104</span>`) içindir; bir iddia rakamını defterden kaçırmak için kullanılmaz (`references/evidence-ledger.md`). |
| S13 | Kimlik yazım hatası (`K03`, `k3`); deftere eklenmemiş kayıt; defter verilmemiş (`ok: null`) | Kimlik defterdeki `id` ile aynı yazılır ya da deftere kayıt eklenir. `ok: null` ise komut `--kanit SUNUM_KANIT_<proje>.md` ile yeniden çalıştırılır. |
| S14 | Dış görsel adresi; göreli dosya yolu (`img/ekran.png`); `<link rel="stylesheet">`; web fontu `@import` | Görsel base64 `data:` URI olarak gömülür; CSS `<style>` içine alınır; web fontu kaldırılır (sistem font yığını). İç bağlantı (`#kimlik`) ve `<a href>` serbesttir. Base64 için: `node -e "process.stdout.write('data:image/png;base64,' + require('fs').readFileSync(process.argv[1]).toString('base64'))" .feza/deck/<zaman>/ekran-1.png` |
| S15 | Doldurulmamış şablon değişkeni (`{{`); bilinmeyen değer yerine `???` ya da `TBD`; örnek metin | Gerçek içerik yazılır ya da öğe kaldırılır. Bilinmeyen değer sayfada gösterilmez; `SUNUM_KANIT_<proje>.md` "Bilinen Boşluklar" bölümüne yazılır. |
| S16 | axe kuralı; detayda kural kimliği ve seçici yer alır | `image-alt`: her `<img>`'e kanıtı anlatan `alt` (süs görseline `alt=""`). `svg-img-alt`: `role="img"` taşıyan `<svg>`'ye `<title>` ya da `aria-label`. `html-has-lang`: `<html lang="tr">`. `document-title`: boş olmayan `<title>`. `list`: `<ul>` ve `<ol>` altında yalnız `<li>`. `aria-hidden-focus`: `aria-hidden="true"` içindeki bağlantı ya da odaklanabilir öğe kaldırılır. `axe.belirsiz` > 0 ise o düğümlere elle bakılır. |

## Görsel öz-denetim

Her `.feza/deck/<zaman>/sayfa-NN.png` görüntü olarak okunur ve aşağıdaki sorular sorulur. 9. soru PNG'de değil, HTML kaynağında `.slide` içindeki öğe sırasına bakılarak yanıtlanır. Dayanakların kaynakları `references/research-basis.md` dosyasındadır.

| # | Soru | Dayanak | "Hayır" ise |
|---|------|---------|-------------|
| 1 | Ana mesaj 3 saniyede anlaşılıyor mu? | Duarte (2012), bakış testi | Başlık iddia cümlesine çevrilir; sayfadaki öğe sayısı azaltılır |
| 2 | Sayfa tek bir mesaj mı taşıyor? | Garner & Alley (2013), iddia başlığı + görsel kanıt | İkinci mesaj ayrı sayfaya ya da notlara taşınır |
| 3 | Vurgu tek ve doğru yerde mi? | Mayer & Fiorella (2014), vurgulama (signaling) | Vurgu rengi yalnız ana rakama ya da anlatılan seriye bırakılır |
| 4 | Etiket görselin yanında mı? | Mayer & Fiorella (2014), bitişiklik (contiguity) | Gösterge kutusu yerine doğrudan etiket; açıklama görselin yanına alınır |
| 5 | Sayfa gereksiz süsten arınmış mı? | Mayer & Fiorella (2014), gereksiz öğe çıkarma (coherence) | Bilgi taşımayan ikon, gölge ve desen çıkarılır; `.motif` yalnız kapak ve kapanışta kalır |
| 6 | Çizgiler ve oklar hizalı mı? | — | Koordinatlar düzeltilir; ok ucu hedef öğeye değer |
| 7 | Boş alan dengeli mi? | — | Öğeler ortak hizalara oturtulur; tek tarafa yığılma giderilir |
| 8 | Her metin bloğunun son satırında en az iki kelime var mı? | — | Cümle kısaltılır ya da son iki kelime `&nbsp;` ile bağlanır |
| 9 | Okuma sırası doğru mu? | Ekran okuyucu ve PDF metin çıkarımı DOM sırasını kullanır | DOM sırası üst etiket → başlık → içerik → köken etiketi → kaynak olacak biçimde düzenlenir; görsel sıra DOM ile aynı olur |

Grafik içeren sayfalarda `references/charts.md` kurallarına da bakılır: çubuk grafik sıfırdan başlar, tek vurgu serisi vardır ve anlam taşıyan seri zeminde en az 3:1 kontrastla çizilir.

## Revizyon turu kuralı

- İlk doğrulama (adım 1–4) tur sayılmaz. Bulgular düzeltilip adım 1–4'ün tamamı yeniden çalıştırıldığında bir tur tamamlanır. En fazla 2 tur yapılır.
- Bir turda bulguların hepsi birlikte düzeltilir. Tek bir düzeltme yeni bulgu doğurabileceği için (kısaltılan başlık yerleşimi değiştirir) tur sonunda yalnız düşen kod değil, bütün adımlar yeniden çalıştırılır.
- `verify-deck` ve `render` çıkış 0 verdiğinde ve görsel öz-denetimin tüm soruları "evet" olduğunda döngü erken biter.
- 2. turdan sonra kapanmayan her konu `SUNUM_KANIT_<proje>.md` "Bilinen Boşluklar" tablosuna yazılır: boşluk (kod ve sayfa), neden açık, önerilen çözüm. S10 dışındaki bir FAIL kalite kapısında engelleyicidir; kalırsa Bölüm 5'te gerekçesiyle FAIL olarak yazılır, `OK` gösterilmez.
- Eşikler gevşetilmez: `scripts/verify-deck.mjs` içindeki `THRESHOLDS` ve `references/deck-thresholds.md` değiştirilmez.
- Bu kural sunumun doğrulama döngüsü içindir. `SUNUM_KANIT_<proje>.md` dosyasının kalite kapısı turları `references/quality-gate.md` dosyasındadır.
