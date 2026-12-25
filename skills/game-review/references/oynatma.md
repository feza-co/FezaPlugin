# Oyunu oynatmak ve fotoğraf çekmek

`scripts/birlestir.py` ve `scripts/rapor.py` oyun motorundan bağımsızdır: PNG ekran görüntüleri, kare
serileri (`<ad>_00.png` ...) ve `bulgular.json` ile çalışır. Görüntüleri üç yoldan biriyle toplayabilirsin:

1. **Otomatik adım oynatıcı (Unity / motor adaptörü):** Projede JSON adım dosyası okuyan bir editör
   veya test oynatıcısı varsa `scripts/oyna.py` ile sıraya girerek çalıştırılır.
2. **Denge / simülasyon botu:** Projede headless simülasyon komutu varsa `scripts/oyna.py --is <Metot>`
   veya projenin kendi CLI komutuyla çalıştırılır.
3. **Masaüstü ya da tarayıcı yakalama:** Otomatik oynatıcı yoksa oyun normal açılıp oynanır (web
   oyunlarında tarayıcı otomasyonu kullanılabilir), ekran görüntüleri çıktı klasörüne PNG olarak
   kaydedilir. Rapor adımı değişmez.

## Unity batch runner (`scripts/oyna.py`)

Unity projelerinde aynı proje klasöründe tek Unity oturumu çalışabildiği için `scripts/oyna.py`
dosya tabanlı FIFO sıra kilidiyle bekler, işi çalıştırır ve sorunlu adımları raporlar. Unity doğrudan
çağrılmaz, açık bir Unity oturumu kapatılmaz.

```bash
mkdir -p Builds/inceleme/full/kararlar
python -X utf8 scripts/oyna.py --method MyGame.EditorTools.ReviewWalk.Run Builds/inceleme/full/kararlar/adim1.json
```

Başka bir Unity editör işi (ör. denge/simülasyon botu):

```bash
python -X utf8 scripts/oyna.py --is MyGame.EditorTools.BalanceReport.Batch -quit -runs 10 -bot balanced
```

### Ortam değişkenleri ve bayraklar

| Ayar | Ne işe yarar |
|---|---|
| `UNITY_EXE` | Unity çalıştırılabilir dosyasının tam yolu. Verilmezse Unity Hub standart kurulum dizinlerinde en güncel sürüm aranır |
| `GAME_REVIEW_METHOD` / `--method` | Adım dosyasını okuyan Unity editör metodu (`Namespace.Class.Method`). Adım JSON içindeki `"method"` alanı da kullanılabilir |
| `GAME_REVIEW_OUT` / `--out-root` | İnceleme çıktı ve kilit klasörü kökü (varsayılan: `Builds/inceleme`) |
| `GAME_REVIEW_TIMEOUT` | Tek Unity çalıştırması için saniye cinsinden üst sınır (varsayılan: `520`) |

Proje klasöründen çalıştır. Sıra beklerken on dakikayı bulabileceği için komutu arka planda ya da
uzun zaman aşımıyla başlat. Çok fotoğraflı işi birden çok adım dosyasına böl.

## Referans adım dosyası sözleşmesi

Bir Unity (veya özel motor) oynatıcı adaptörü aşağıdaki JSON biçimini okuyup
`<out-root>/<output>/cekim-<adım-adı>.json` dosyasını ve `*.png` görüntülerini ürettiğinde
`scripts/oyna.py` ve `scripts/rapor.py` ile doğrudan birlikte çalışır:

```json
{
  "output": "tur1/kararlar",
  "steps": [
    {"op": "size", "width": 1600, "height": 900},
    {"op": "texts"},
    {"op": "shot", "name": "ekran", "mark": "Settings"},
    {"op": "film", "name": "hareket", "count": 6, "value": 15}
  ]
}
```

- `cekim-<adım-adı>.json` içindeki her adım kaydı `step`, `op`, `problem`, `detail` ve isteğe bağlı
  `mark` (`[sol%, üst%, en%, boy%]`) alanlarını taşır. **Her turdan sonra `problem` dolu mu bak.**
- `film` adımı `<name>_00.png` ... biçiminde ardışık kareler kaydeder; `rapor.py` bunları 3 sütunlu
  önizleme şeridine ve tıklandığında oynayan hareketli WebP'ye dönüştürür.

## Çekim ipuçları

- İlk 10 dakika denetiminde geliştirici atlama kısayollarını kullanma; oyuncunun gördüğü başlangıçtan ilerle.
- Sayı sayaçları ya da bildirim kutuları animasyonla değişiyorsa çekimden önce yeterince kare bekle.
- Yakın çekimlerde arayüz öğeleri görüntüyü kapatıyorsa arayüzü gizleyip çek.
- Film karelerini incelerken 6 kareyi tek 3×2 önizleme görselinde yan yana dizip **ne değişti** diye kontrol et.
- Otomatik oynatıcı fare hissini ve sesi denemez: sürükleme hissi, imleç, ses kalitesi ve akıcılık `sor` listesine yazılır.
