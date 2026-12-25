---
name: game-review
description: >
  Oyunu gerçekten oynayıp ekran görüntüsü alarak HCI kurallarının oyuna uyarlanmış haliyle 48
  denetimden geçirir ve her bulguyu fotoğrafı, filmi, tablosu veya grafiği, nedeni ve önerisiyle
  gösteren tek dosyalık beyaz temalı bir HTML sayfası üretir. Oyuncuya fazla, eksik ya da yanlış
  ölçekte verilmiş kontrolleri, sonucu olmayan seçimleri, okunurluk, görsel zevk ve canlılık
  eksiklerini bulur. Tetikleyici: "game-review", "/feza-game-review:game-review", "/game-review",
  "oyunu incele", "oyunu değerlendir", "oyunda saçma ne var", "bu ayar gerekli mi", "oyun HCI".
  Yalnız kod hatası aramak için kullanılmaz.
allowed-tools: Read, Write, Edit, Glob, Grep, Bash, AskUserQuestion, WebSearch, WebFetch
---

# game-review

Kaynak: FezaPlugin `feza-hci` (`heuristic-eval`, `hci-review`, `cognitive-load`, `color-audit`,
`usability-eval-plan`), oyuna çevrilmiş hali.

**Temel fark:** HCI'da iş kolay ve çabuk bitsin istenir. Oyunda zorluğun bir kısmı eğlencenin kendisidir.
Her bulguda önce zorluğun nereden geldiğini ayır:

- **Arayüzden geliyorsa** (aramak, tekrar tıklamak, anlamamak): HCI kuralı aynen geçerlidir, zorluğu kaldır.
- **Oyunun kararından geliyorsa** (risk, kıt kaynak, seçim): kolaylaştırma. Adil mi, önceden belli mi, sonucu var mı, ona bak.

## Tetikleyici

- "game-review", "/feza-game-review:game-review", "/game-review"
- "oyunu incele", "oyunu değerlendir", "oyunda saçma ne var"
- "bu ayar gerekli mi", "oyun HCI"

## Skill klasörü ve betikler

`references/` ve `scripts/` bu `SKILL.md` dosyasının bulunduğu skill klasörüne göredir.
Proje kökünden çalıştırırken `scripts/` yerine skill klasörünün mutlak yolunu tırnak içinde yaz:
`python -X utf8 "<skill-klasörü>/scripts/rapor.py" Builds/inceleme/<ad>/bulgular.json`.
Aşağıdaki adımlarda komutlar kısa biçimiyle (`scripts/<betik>`) gösterilir.

## Kullanım

48 denetim, 9 grup: `references/denetimler.md`. Önce o dosya okunur.

| Komut | Gruplar |
|---|---|
| `/feza-game-review:game-review <grup>` | Tek grup: `yapabildikleri`, `anlattiklari`, `kararlar`, `sayilar`, `zaman`, `dunya`, `saglamlik`, `gorsel`, `canlilik` |
| `/feza-game-review:game-review <konu>` | O konuya değen bütün gruplar (ör. `inşa`, `personel`, `olaylar`, `ekonomi`) |
| `/feza-game-review:game-review full` | Hepsi, tek sayfada |

**Full:** gruplar ayrı ayrı gezilir, her biri kendi klasörüne yazar (`Builds/inceleme/<ad>/<grup>/bulgular.json`).
Alt ajan kullanılacaksa dört işe böl: A+B, C+D, E+F+G, H+I (ya da 2-5 denetimlik küçük parçalara).
Motor tek oturum istiyorsa (ör. Unity editörü) bütün ajanlar `scripts/oyna.py` ile sıraya girer.
Sonunda `scripts/birlestir.py` ile birleştir ve dört süzgeci **bütün liste üstünde** yeniden çalıştır.
Verilmeyen kapsamda en çok merak edilen grubu seçme; hangi grubu istediğini sor.

## Adımlar

### 1. Neyin oyunu olduğunu öğren
Projenin tasarım dökümanını (GDD, `README.md`, `docs/`), ekip kararlarını (rafa kaldırılanlar ve bilinçli
tercihler) ve bilinen eksikler listesini (açık issue'lar, `EKSIKLER` / roadmap dosyaları) oku. Önceki
inceleme cevapları varsa `references/ornekler.md` ile projedeki inceleme günlüğünü (`Builds/inceleme/ornekler.md`)
de oku.

Üç cümle yaz: oyuncu kim, ne hissetmeli, bu bölümde hangi kararı vermeli. Her satır bu üç cümleye göre tartılır.

### 2. Dökümü çıkar
Seçilen her denetimin dökümü `references/denetimler.md` içinde yazar. Aşağıdaki, 1. denetimin (ayarlar) dökümüdür.

Kapsamdaki **her** oyuncu kontrolünü koddan tek tek listele: her düğme, ayar, seçenek, kısayol. "Özelleştirilebiliyor"
diye toplama; eşyanın beş ayarı varsa beş satır yaz. Aynı ayar onlarca öğede varsa tek satırda, hangilerinde
olduğunu yazarak topla. Oyuncunun açık modda göremediği geliştirici kontrolünü yazma.

Her satır için sütunlar: kontrol · değer aralığı · ölçeği (tek parça, grup, oda, bütün mekân, bütün oyun) ·
oyunda neyi değiştiriyor (kaynak, müşteri/NPC, risk, yalnız görünüş, hiçbir şey) · nereden anlaşılıyor.
"Neyi değiştiriyor" sütunu tahmin edilmez, değeri okuyan kod bulunur.

### 3. Süz
Her satırı `references/kurallar.md` içindeki **O kurallarından** (oyuna özel) geçir, sonra ekranları H, D, B, R, Y, A
kurallarından. Bir satır birden çok kuraldan kalabilir, en ağırını başa yaz.

Ardından **olmayana** bak: tasarım dökümanının vaat edip oyunun vermediği, benzer oyunlarda oyuncunun ilk aradığı,
bir ölçekte olup diğerinde olmayan kontroller. En az üç benzer oyunla karşılaştır; emin olmadığın oyun bilgisini
ara ya da "emin değilim" diye yaz.

### 4. Oyna
Şüphelileri oyunda dene: `references/oynatma.md`. Fotoğraf bu sırada, sorunun yaşandığı anda çekilir. Kural:

- Göze görünen her bulgunun **en az bir** fotoğrafı oynarken çekilmiştir ve sorun fotoğrafta görünür, yeri işaretlidir.
- Sayı ve kural bulgusunda kanıt tablo ya da grafiktir; oyuncunun gördüğü ekran varsa fotoğrafı da eklenir.
- Hareket bulgusunda kanıt filmdir (kare serisi).
- Değişen bir şeyi anlatıyorsan önce ve sonra çek. Sayı değişiyorsa iki sayı da fotoğrafta okunsun.
- Çektiğin her fotoğrafa bak. Sorunu göstermeyen fotoğrafı yeniden çek.
- Kodda sorun gibi duran şey oynarken çıkmıyorsa bulgu değildir, sil.

### 5. Tart
`references/kanit.md`: önem puanı, kanıt şartı, ikinci geçiş, kararlarla çakışma. Her bulguya tek karar ver:

| Karar | Ne zaman |
|---|---|
| **Kaldır** | Kontrol oyuncuda olmamalı ya da hiçbir şeye yaramıyor |
| **Sadeleştir** | İşe yarıyor ama gereğinden çok adım, seçenek ya da ayar var |
| **Derinleştir** | Oyuncunun oynamak istediği yer, ama kontrol kaba ya da sonucu zayıf |
| **Ekle** | Beklenen şey hiç yok |
| **Düzelt** | Tasarım doğru, uygulaması ya da anlatımı bozuk |

Bulgu sayısı için alt sınır yoktur. Zayıf bulgu ekleyip listeyi şişirme: on sağlam bulgu, otuz karışıktan iyidir.

### 6. Raporu yaz ve doğrula
`references/bulgular.md` biçiminde `Builds/inceleme/<ad>/bulgular.json` yaz. Birden çok grup varsa önce birleştir:

```bash
python -X utf8 scripts/birlestir.py Builds/inceleme/<ad>
```

Sonra raporu üret:

```bash
python -X utf8 scripts/rapor.py Builds/inceleme/<ad>/bulgular.json
```

Aynı klasöre tek dosyalık `index.html` çıkar. HTML elle yazılmaz ya da düzeltilmez; hata varsa veri ya da
şablon düzeltilip yeniden üretilir.

Üretilen `index.html` sayfasını `references/sayfa-kontrolu.md` ile doğrula (`node scripts/verify-ui.mjs`)
ve tarayıcıda gözle bak. Teslimden önce bulguların tamamını `references/quality-gate.md` prosedürüyle
(**feza-game-review — Oyun İncelemesi** kriter seti) ve `references/kanit.md` ikinci geçiş kuralıyla gözden
geçir; puan ve revizyon notları kullanıcıya gösterilmez.

### 7. Söyle
Kullanıcıya sayfanın yolunu gönder, bulgu sayısı ve önem dağılımını yaz, en önemli üç bulguyu birer cümleyle
özetle; bakılmayanları ve emin olmadıklarını ayrıca belirt.

## Öğrenme
Kullanıcı bir bulguya "yanlış" ya da "doğru" derse projenin inceleme günlüğüne (`Builds/inceleme/ornekler.md`;
yoksa `references/ornekler.md` biçiminde oluştur) nedeniyle tek satır ekle ve sonraki incelemede önce bu
dosyayı oku.

## Sınırlar
- İnceleme oyunun kodunu değiştirmez. Düzeltme ayrı bir iştir, kullanıcı isterse yapılır.
- "Eğlenceli mi", "tatmin ediyor mu" sorularına cevap verme. Onları `sor` listesine insan için yaz.
- Ekibin rafa kaldırdığı şey yeniden önerilmez. Bilinen eksikler (eksikler listesi, açık kayıt) yeniden doğrulanır ve
  `karar_notu` "zaten listede" diye yazılır; full incelemede atlanmaz, liste eksik kalmasın.
- Kullanıcının sohbette verdiği örnekleri "buldum" diye sunma. Örnek sana ulaştıysa bunu `bakilmadi` içinde söyle.
- Oyun incelemesi tek dosya HTML + JSON çıktısı üretir (`references/output-conventions.md` istisnası);
  Markdown teslim formatı yalnızca kullanıcı ayrıca yazılı rapor isterse uygulanır.
