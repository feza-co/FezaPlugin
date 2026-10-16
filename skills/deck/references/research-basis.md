# Araştırma dayanakları

Deck'in tasarım, grafik, kanıt ve doğrulama kurallarının dayandığı kaynaklar aşağıdadır. Her satır 2026-10-16'da birincil kaynakta doğrulandı. Bir kuralın gerekçesi gerektiğinde (kullanıcı sorusu, `SUNUM_KANIT_<proje>.md` içindeki yöntem açıklaması) bu tablo kullanılır. Tabloda ya da aşağıdaki kapsam notlarında bulunmayan bir kaynak, bir tasarım kuralının dayanağı olarak gösterilmez.

## Kanıt düzeyleri

| Düzey | Anlamı |
|-------|--------|
| Deneysel | Hakemli deney, kontrollü çalışma ya da meta-analiz |
| Standart | Standart metni ya da standart niteliğinde referans uygulama (WCAG, R `palette.colors()`) |
| Uzman | Alanında tanınmış uzman ya da kuruluş rehberi |
| Resmi | Kuruluşun ya da aracın kendi resmî dokümanı |

## Doğrulanmış dayanaklar

| Kural | Kaynak | Düzey | Deck'te karşılığı |
|-------|--------|-------|-------------------|
| İddia cümlesi başlık + görsel kanıt; daha iyi anlama (110 katılımcı, p < 0,001, d = 0,81), daha düşük algılanan bilişsel yük | Garner & Alley (2013), *Int. J. Engineering Education* 29(6):1564–1579, <http://www.writing.engr.psu.edu/ae_comprehension.pdf> | Deneysel | Başlık bir iddia cümlesidir, ≤ 2 satır (S2); her sayfa görsel kanıt taşır (`references/narrative-skeletons.md`) |
| Gereksiz öğe çıkarma 23/23 d = 0,86; tekrar etmeme 16/16 d = 0,86; bitişiklik 22/22 d = 1,10; vurgulama 24/28 d = 0,41 | Mayer & Fiorella (2014), *Cambridge Handbook of Multimedia Learning*, <https://www.cambridge.org/core/books/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/CD5B7AE1279A9AB81F8EEBB53DBEC86E> | Deneysel | Görsel öz-denetimde coherence, signaling ve contiguity soruları; tek vurgu; çıkarılan ayrıntı `aside.notes` öğesine ve konuşma notlarına gider (`references/verification.md`) |
| Her sayfa ~3 saniyede kavranmalı; izleyici yoğun metni okurken dinleyemez | Duarte (2012), HBR, <https://hbr.org/2012/10/do-your-slides-pass-the-glance-test> | Uzman | Görsel öz-denetimin "3 saniye" sorusu; düşük metin yoğunluğu (S5) |
| Okunabilir en küçük metin ≥ ekran yüksekliğinin 1/50'si (asgari, ideal değil) | Presentation Guild, 8H kuralı, <https://presentationguild.org/how-big-big-enough-the-8h-rule-reveals-all/> | Uzman | 1080 px tuvalde asgari 21,6 px; S4 eşiği (36 px) bunun üstündedir (`references/deck-thresholds.md`) |
| Metin ≥ 4,5:1, büyük metin ≥ 3:1; AAA ≥ 7:1 / 4,5:1; büyük = ≥ 18 pt ya da ≥ 14 pt kalın | WCAG 2.2 SC 1.4.3, 1.4.6, <https://www.w3.org/WAI/WCAG22/Understanding/> | Standart | S9 AA zorunlu, S10 AAA yalnız bilgi; büyük metin CSS px'te ≥ 24 px ya da ≥ 18,66 px ve kalın (`references/palette.md`) |
| Çubuk grafik sıfırdan başlar; çizgi ve nokta grafikte şart değil | Datawrapper Academy, <https://www.datawrapper.de/academy/why-our-column-and-bar-charts-start-at-zero> | Uzman | Çubuk ekseni sıfırdan başlar (`references/charts.md`) |
| Bozulmuş grafikler doğru açıklama metniyle bile yanlış okutur (N = 256) | Pandey vd. (2015), CHI, <https://doi.org/10.1145/2702123.2702608> | Deneysel | Kırpılmış eksen, açıklama metniyle telafi edilmez (`references/charts.md`) |
| Algısal doğruluk sıralaması (konum > uzunluk > açı > alan) | Cleveland & McGill (1984); Heer & Bostock (2010), CHI, <https://doi.org/10.1145/1753326.1753357> | Deneysel | Mesaj → grafik seçiminde ortak eksende konum ve uzunluk kodlaması önce gelir (`references/charts.md`) |
| Okabe–Ito: `#E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00 #CC79A7 #000000` | R `palette.colors()`, <https://search.r-project.org/R/refmans/grDevices/html/palette.html> | Standart | Çok serili grafikte Okabe–Ito; tek vurgu serisinde `vurgu-metin` (`references/charts.md`) |
| Çürütmeli iki taraflı mesaj tek taraflıdan, o da çürütmesiz iki taraflıdan daha ikna edici (107 çalışma) | O'Keefe (1999), *Communication Yearbook* 22:209–249 | Deneysel (sıralama ikincil kaynaktan) | Sınırlar sayfasında her satır: sınır → neden → cevap ya da sonraki adım; cevapsız sınır anti-hedeftir (`references/narrative-skeletons.md`) |
| Kodla sayfa üretimi daha kaliteli ve düzenlenebilir | Ge vd. (2025), AutoPresent, CVPR 2025, <https://arxiv.org/abs/2501.00912> | Deneysel | Sunum, şablondaki bileşenlerle tek dosya HTML olarak kodla yazılır (`references/components.md`) |
| HTML temsil çıkarılınca düzenleme başarısı %95,0 → %74,6; model yargıcı insanla Pearson ort. 0,71 | Zheng vd., PPTAgent, <https://arxiv.org/abs/2501.03936> | Deneysel | Üretim HTML üzerinden yapılır. Model yargısı insanla orta düzeyde uyumlu olduğundan ölçülebilir kontroller betikte (S1–S16) yapılır; görsel öz-denetim onları tamamlar |
| Otomatik sistemlerde içerik doğruluğu ve sadakati en zayıf boyut | PresentBench, <https://presentbench.github.io/> | Deneysel | "Kaynağını göster ya da çıkar": her rakam kanıt defterine bağlıdır (S12, S13; `references/evidence-ledger.md`) |
| MLH: sunum teşvik edilmez, ürün puanlanır; demo videosu ≤ 2 dk; jüri proje başına 4 dk | MLH kuralları ve Judging Plan, <https://github.com/MLH/mlh-policies/blob/main/standard-hackathon-rules.md>, <https://guide.mlh.com/general-information/judging-and-submissions/judging-plan> | Resmi | Açık hackathon iskeleti 3–6 sayfa ve demo odaklıdır (`references/narrative-skeletons.md`) |
| Slidev/Marp varsayılan PPTX'i sayfaları resim olarak gömer | <https://sli.dev/guide/exporting.html>, <https://github.com/marp-team/marp-cli> | Resmi | PPTX üretilmez (K13); çıktı tek dosya HTML ve ondan PDF'tir |
| `oklch()` geniş destekli (Mayıs 2023'ten beri); `theme-color` Baseline değil | MDN, <https://developer.mozilla.org/> | Resmi | `scripts/palette.mjs` OKLCH'de hesaplar; `theme-color` marka rengi kaynak sırasında son sıradadır ve her sitede bulunmaz (`references/jury-discovery.md`) |

## Kapsam notları

- S1–S5'in sayısal değerleri bu tablodan değil, Grid Up revize denemesinden (kendi ölçümümüz, K15) gelir: sayfa başına kelime ortalaması 83 → 45, en küçük yazı 17 → 36 px. Tablo bu değerlerin yönünü ve alt sınırını destekler.
- 7:1 eşiğinin dayanağı WCAG SC 1.4.6'dır. AVIXA'nın kontrast oranları projektör ve oda sisteminin kontrastını ölçer, içerikteki renk çiftini değil; dayanak olarak kullanılmaz.
- Hakemli dayanağı bulunmayan "6×6 kuralı" ve "sayfa başına 40–60 kelime" ile birbiriyle çelişen ikincil kaynaklardaki yatırımcı okuma süreleri dayanak olarak gösterilmez.
- `references/charts.md` dosyasındaki mesaj → grafik tablosunun kategori listesi Financial Times Visual Vocabulary'den (Uzman, <https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md>) yola çıkar. Yalnız kategori ayrımı alınır; FT'nin metni ve örnekleri kopyalanmaz. Biçim seçiminin dayanağı tablodaki Cleveland & McGill (1984) ve Heer & Bostock (2010) satırıdır.
- Tabloya yeni satır yalnız birincil kaynakta doğrulandıktan sonra, kanıt düzeyiyle birlikte eklenir.
