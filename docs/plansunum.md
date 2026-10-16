# Sunum Skill'i (deck) — Tasarım ve Uygulama Planı

> **Ajanlar için:** ZORUNLU ALT SKILL: Görev görev uygulamak için superpowers:subagent-driven-development (önerilen) ya da superpowers:executing-plans kullanın. Adımlar `- [ ]` onay kutusuyla izlenir.

**Hedef:** `feza-sunum` paketine, hackathon ekipleri için proje reposundan jüriye özel, kanıtlı ve kendi kendini doğrulayan bir sunum (tek dosya HTML + PDF) üreten `deck` skill'ini eklemek.

**Mimari:** Tek skill (`deck`). Akış `SKILL.md` ve `references/` altında anlatılır. Ölçülebilir işler `scripts/` altındaki Node ESM betiklerinde yapılır: önbellek, palet, render, kanıt defteri, doğrulama, ekran görüntüsü ve referans profili. Sunum, `assets/deck-template.html` bileşen kütüphanesinden tek dosya HTML olarak yazılır. Chromium (Playwright) ile PDF'e çevrilir ve S1–S16 eşikleriyle doğrulanır. Ardından Claude sayfa görüntülerine bakarak görsel öz-denetim yapar.

**Teknoloji:** Node.js ≥ 20 ESM (yalnız standart modüller + çalışma anında önbelleğe kurulan `playwright@1.64.1`, `@axe-core/playwright@4.14.0`, `pdfjs-dist@6.4.299`), `node:test`, Python 3.10+ (repo betikleri), GitHub Actions.

**Spec:** Bu belgenin A bölümü (tasarım). Dayanaklar: kullanıcıyla netleştirilen kararlar (A.3), doğrulanmış araştırma (Ek 1), Grid Up katı eşik denemesi (A.7).

> **Yazım notu:** Bu belgede `feza-sunum` paketinin tam komutu eğik çizgisiz yazılır (`feza-sunum:deck`). `scripts/validate.py`, kayıtlı olmayan bir paketin eğik çizgili komutunu geçersiz çapraz bağlantı sayar. Paket Görev 1'de kaydedilene kadar repodaki hiçbir Markdown dosyasında eğik çizgiyle başlayan `feza-sunum:` biçimi kullanılmaz.

---

## Global Kısıtlar

- Skill yolu: `plugins/feza-sunum/skills/deck/`; skill adı `deck`; paket adı `feza-sunum`.
- Skill kendi klasörüne kapalı: `../`, `shared/` ya da başka skill klasörüne yol yok; uzun içerik `references/`, betikler düz `scripts/`, şablon `assets/`.
- Frontmatter anahtarları yalnız: `name`, `description`, `allowed-tools`, `license`, `compatibility`, `metadata`. `SKILL.md` < 500 satır. `description` 1–1024 karakter.
- Betikler: Node standart kütüphanesi + çalışma anında önbelleğe kurulan bağımlılık. Repoya `node_modules` girmez. Çıkış kodları: `0` başarılı, `1` bulgu var, `2` araç yok ya da girdi hatalı.
- Betikler CI'daki `node --check` adımından geçmek için Node 20 sözdizimiyle yazılır.
- Önbellek kökü: `FEZA_SUNUM_CACHE`; yoksa Windows `%LOCALAPPDATA%\feza-sunum`, macOS `~/Library/Caches/feza-sunum`, Linux `${XDG_CACHE_HOME:-~/.cache}/feza-sunum`. npm paketleri `<kök>/node/`, tarayıcılar `<kök>/ms-playwright/`. `FEZA_SUNUM_NO_INSTALL=1` ise kurulum denenmez.
- Sabit sürümler: `playwright` 1.64.1, `@axe-core/playwright` 4.14.0, `pdfjs-dist` 6.4.299.
- Sunum tuvali 1920 × 1080 CSS px; `@page{size:1920px 1080px;margin:0}`; Chromium PDF sayfası 1440 × 810 pt.
- Eşikler: başlık ≥ 72 px, başlık ≤ 2 satır, gövde ≥ 48 px, rollü metin ve grafik yazısı ≥ 36 px, sayfa başına ≤ 60 kelime, metin kontrastı ≥ 4,5:1 (büyük metin ≥ 3:1), AAA 7:1 yalnız bilgi.
- Marka rengi korunur: metin tonu yalnız AA'yı sağlayana kadar koyulaştırılır; dekor tonu marka rengidir.
- Çıktılar proje kökünde: `SUNUM_<proje>.html`, `SUNUM_<proje>.pdf`, `SUNUM_KANIT_<proje>.md`; ara dosyalar `.feza/deck/<YYYYMMDD-HHMMSS>/`.
- PPTX üretilmez. Soru-cevap bankası üretilmez (`/feza-toolkit:demo-script`'in işi).
- Kullanıcıya sormadan projede komut çalıştırılmaz.
- Repodaki yasaklı terimler (`scripts/validate.py` `_BANNED_FRAGMENTS`) hiçbir dosyada geçmez; sunum sayfası için "sayfa" ya da "slide" yazılır.
- Commit mesajları İngilizce, emir kipinde, ≤ 72 karakter; hiçbir AI atıf satırı içermez.
- Her görevden sonra: `python scripts/sync.py`, `python scripts/sync.py --check`, `python scripts/validate.py` hatasız.

## İnceleme Odağı

1. **Boşluk ve Türkçe karakter içeren proje yolu** (örn. `C:\Users\…\projects\işarama`, `çalışma klasörü`): `render`, `verify-deck`, `shoot` ve `profile` dosya URL'sini doğru kurmalı ve sorunsuz çalışmalı. Test: Görev 5'te sunum `çalışma klasörü` adlı geçici dizine kopyalanıp render edilir.
2. **Segoe UI olmayan makine** (Linux, macOS): font yığınındaki yedek fontla satır kırılımı değişir; şablon yine de S1–S16'dan geçmeli. Test: Görev 10'daki şablon testi CI'da Ubuntu'da (Segoe UI yok) koşar.
3. **Marka renginin uç değerleri:** çok açık sarı `#ffe600`, çok koyu lacivert `#0b1f4b`, doygunluğu düşük gri `#808080`. Palet her durumda sonlanmalı ve AA'yı sağlamalı; koyu renk değiştirilmemeli. Test: Görev 4.
4. **Rakamı olmayan ya da kanıt dosyası verilmeyen sunum** (testi olmayan yeni proje): S12 geçer, S13 `ok: null`, çıkış 0. Test: Görev 7 `rakamsiz.html`.
5. **Üç satıra taşan uzun Türkçe başlık:** S2 FAIL ile yakalanmalı. Test: Görev 7 `s2.html`.

---

## A. Tasarım

### A.1 Amaç

Hackathon ekipleri için proje reposundan jüriye özel, gerçek bir sunum dosyası üretilir. Sunum şu niteliklere sahip olmalı:

- göze iyi gelen ama bilişsel yükü düşük,
- HCI ve erişilebilirlik kurallarına uyan,
- grafikleri düzgün,
- her rakamı kanıtlı, her sınırı açık.

Tarz tek bir kalıba bağlı değildir, **jüriden türetilir**:

- **renk:** jüri ya da sponsorun kurumsal rengi,
- **dil:** jürinin sektör dili,
- **açılış:** jürinin kendi yayımladığı rakamlar.

Referans örnek, kullanıcının ekibinin hazırladığı Grid Up Hackathon 2026 final sunumudur. Bu sunumda elektrik dağıtım şirketinin turuncusu, sektörün terimleri (SCADA, IEC 104, EPDK, SAİDİ/SAİFİ) ve şirketin 2026 rakamları kullanıldı.

### A.2 Hedefler, hedef olmayanlar, anti-hedefler

#### Hedefler

1. Kanıtı önce dokümanlardan toplamak. Eksik kalırsa kullanıcı onayıyla projeyi çalıştırıp rakam ve ekran görüntüsü almak.
2. Jüriye özel bir tarz önermek ve her seferinde tarz onayı almak.
3. Katı eşiklere uyan, kendi kendini doğrulayan bir sunum üretmek. Doğrulama üç katmanlı: betik, HCI katmanı ve görsel öz-denetim.
4. `DEMO_SCRIPT_<proje>.md` varsa onun akışını ve süresini kullanmak; yoksa akışı kendisi kurmak.

#### Hedef olmayanlar

- PPTX üretimi.
- Soru-cevap bankası (deck yalnız `/feza-toolkit:demo-script`'i önerir).
- Video, animasyon, sayfa geçiş efekti.
- Marka fontunu indirip gömmek (sistem font yığını kullanılır).

#### Anti-hedefler

Teknik olarak çalışsa da aşağıdakiler başarısızlık sayılır:

- Defterde karşılığı olmayan tek bir rakam.
- Cevapsız bırakılmış sınır ("sınırlarımız var" deyip ne yapılacağını söylememek).
- Marka rengini AA'nın gerektirdiğinden fazla koyulaştırmak.
- Kullanıcıya sormadan projede komut çalıştırmak.
- Her yarışmada aynı görünen generic sunum.

### A.3 Kullanıcı kararları (2026-10-16)

| # | Karar |
|---|-------|
| K1 | Paket `feza-sunum`, skill `deck`, tam komut `feza-sunum:deck`. Aynı pakete `video` skill'i geliyor (`docs/planvideo.md`). |
| K2 | `description` tetikleyicileri: "sunum hazırla", "sunumhazirla", "deck", "pitch deck". |
| K3 | `demo-script` tekrarlanmaz; `DEMO_SCRIPT_<proje>.md` girdi olarak okunur. |
| K5 | Skill tek bir generic tarza bağlı değil; tarz her seferinde sorulur. |
| K6 | Tarz jüriden türetilir (renk, sektör dili, jürinin kendi verisi). |
| K7 | Göze iyi gelen, düşük bilişsel yük, HCI'a uygun, düzgün grafik, benchmark / metrik / sınırlar net. |
| K8 | Ana kullanım hackathon; ana girdi proje reposu. |
| K9 | Kanıt önce dokümanlardan, yoksa projeyi çalıştırarak alınır. |
| K10 | Projeyi çalıştırmadan önce komut listesi gösterilip onay alınır. |
| K13 | Format: tek dosya HTML + ondan PDF; PPTX yok. |
| K15 | Katı eşikler (A.7). Grid Up revize denemesi "daha iyi" bulundu. |
| K16 | Marka rengi korunur. Metin kontrastı WCAG AA zorunlu, AAA yalnız bilgi. Turuncuyu 7:1'e koyulaştırmak rengi bozdu. |
| K17 | Doğrulamada HCI katmanı: her metin öğesinin gerçek zeminle kontrastı, axe-core, alt metin, araştırma tabanlı gözle denetim. |

### A.4 Akış

| Adım | Ne yapar | Kullanıcıya soru |
|------|----------|------------------|
| 0 · Bağlam | `references/input-discovery.md` sırasıyla okur. Repodan: README, `docs/`, `package.json` / `pyproject.toml`, test ve benchmark betikleri, çalıştırma komutları, mevcut ekran görüntüleri. FezaPlugin çıktılarını okur. `DEMO_SCRIPT_<proje>.md` varsa akış ve süre oradan alınır. | Yok |
| 1 · Yarışma kartı | Yarışma tipi (sponsorlu hackathon / açık hackathon / demo day), süre, jüri ya da sponsor, şartname ya da puanlama tablosu, teslim biçimi. | En fazla 3 soru, tek `AskUserQuestion` çağrısında; dosyadan okunabilen sorulmaz |
| 2 · Jüri keşfi | `references/jury-discovery.md`: organizatör kuralları → marka rengi → sektör dili → jürinin kendi rakamları (kaynak + tarih). Palet `scripts/palette.mjs` ile türetilir. | Web erişimi yoksa marka rengi sorulur |
| 3 · Tarz | `references/style-catalog.md`: türetilmiş öneri + katalogdan 1–2 alternatif. Referans sunum verilirse `scripts/profile.mjs` ile stil profili çıkarılır. | 1 soru (önizlemeli) |
| 4 · Kanıt defteri | `references/evidence-ledger.md`: önce dokümanlar. Eksikler için komut listesi gösterilir, onay alınır, sonra çalıştırılır. Ekran görüntüsü `scripts/shoot.mjs` ile alınır, kişisel veri maskelenir. | Komut listesi onayı (1 soru) |
| 5 · İskelet | `references/narrative-skeletons.md`: yarışma tipine göre sayfa sırası, sayfa kuralları, sınırlar sayfası. | Yok |
| 6 · Üretim | `assets/deck-template.html` + `references/components.md` + `references/charts.md`. Tek dosya HTML; görseller base64 olarak gömülür. | Yok |
| 7 · Doğrulama | `scripts/verify-deck.mjs` (S1–S16) → `scripts/render.mjs` (PDF + sayfa PNG) → görsel öz-denetim (`references/verification.md`). En fazla 2 revizyon turu. | Yok |
| 8 · Kalite kapısı + yaz | `SUNUM_KANIT_<proje>.md` gizli kalite kapısından geçer; üç dosya proje köküne yazılır. | Yok |
| 9 · Rapor | 5 satır: dosyalar, sayfa sayısı ve süre, doğrulama özeti, bilinen boşluk sayısı, öneri (`DEMO_SCRIPT` yoksa `/feza-toolkit:demo-script`). | Yok |

### A.5 Çıktılar

| Dosya | İçerik |
|-------|--------|
| `SUNUM_<proje>.html` | Tek dosya sunum; 1920 × 1080 tuval; dış bağımlılık yok (S14) |
| `SUNUM_<proje>.pdf` | Aynı sunumun Chromium baskısı (`scripts/render.mjs`) |
| `SUNUM_KANIT_<proje>.md` | FezaPlugin teslim formatında. Bölümler: 1 Sunum özeti (dosyalar, yarışma kartı, tarz kararı); 2 Kanıt Defteri (tablo + `json` blok); 3 Sınırlar ve cevapları; 4 Jüri kartı ve kaynakları; 5 Doğrulama sonuçları (S tablosu); 6 Sayfa başına konuşma notları (çıkarılan ayrıntılar dahil); Kaynakça; Bilinen Boşluklar |
| `.feza/deck/<YYYYMMDD-HHMMSS>/` | Ara dosyalar: `report.json`, `sayfa-NN.png`, ekran görüntüleri, `profil.json`, `komut-N.log` (teslim değildir) |

### A.6 Palet kuralları (`scripts/palette.mjs`)

Girdi: marka rengi (hex) ve zemin (varsayılan `#ffffff`). Kontrast, WCAG 2.x göreli parlaklık formülüyle hesaplanır ve yuvarlanmaz.

| Token | Kural |
|-------|-------|
| `zemin` | Girdi zemin |
| `metin` | `#1d2733`; zeminde < 4,5:1 ise OKLCH L düşürülür |
| `metin-ikincil` | `#5a6878`; zeminde < 4,5:1 ise OKLCH L düşürülür |
| `vurgu-dekor` | Marka rengi aynen (şerit, kısa çizgi, ikon, grafikte vurgulanan seri) |
| `vurgu-metin` | Marka rengi zeminde ≥ 4,5:1 ise aynen. Değilse OKLCH'de C ve h korunur, L 0,005 adımlarla düşürülür; **ilk** ≥ 4,5:1 değerde durulur |
| `vurgu-zemin` | OKLCH L = 0,97, C = min(C, 0,03), aynı h (açıklama bantları) |
| `vurgu-uzeri` | `#ffffff`, eğer `vurgu-metin` üzerinde ≥ 4,5:1; değilse `metin` |
| `cizgi` | `#e3e7ec` |

Örnek: Grid Up'ta ekip parlak turuncu `#ff671e` (beyaz zeminde 2,86:1) rengini yalnız dekorda, koyu turuncu `#c64c12` (4,73:1) rengini metinde kullandı. Palet bu ayrımı otomatik üretir.

### A.7 Eşikler (S kodları; 1920 × 1080 CSS px)

| Kod | Kriter | Eşik | Mod |
|-----|--------|------|-----|
| S1 | `.h1` başlık yazı boyutu | ≥ 72 px | otomatik |
| S2 | `.h1` başlık satır sayısı | ≤ 2 | otomatik |
| S3 | Rolsüz metin (gövde) yazı boyutu | ≥ 48 px | otomatik |
| S4 | Rollü metin (`data-rol` = `etiket`, `dipnot`, `altbilgi`) ve grafik `<text>` yazı boyutu | ≥ 36 px | otomatik |
| S5 | Sayfa başına kelime (`aside.notes` hariç) | ≤ 60 | otomatik |
| S6 | Tuval dışına çıkan öğe | 0 | otomatik |
| S7 | Taşan kutu (scroll > client + 2 px) | 0 | otomatik |
| S8 | Çakışan metin kutusu (farklı bloklar, iki eksende kesişim > 2 px) | 0 | otomatik |
| S9 | Metin kontrastı, gerçek zeminle | ≥ 4,5:1; büyük metin (≥ 24 px ya da ≥ 18,66 px ve kalın) ≥ 3:1 | otomatik |
| S10 | Gelişmiş kontrast (AAA) | ≥ 7:1, büyük metinde ≥ 4,5:1; yalnız bilgi, hiçbir zaman FAIL değil | bilgi |
| S11 | `text-transform: uppercase` ya da `lowercase` | 0 öğe | otomatik |
| S12 | Kanıtsız rakam (rakam içeren metnin atasında `data-kanit` ya da `data-rakam-muaf` yok) | 0 | otomatik |
| S13 | `data-kanit` kimliğinin defterde olması | 0 eksik; defter verilmezse `ok: null` | otomatik |
| S14 | Dış ya da göreli kaynak (`src`, `href` (`<a>` hariç), CSS `url()` ve `@import` içinde `data:` ya da `#` olmayan değer) | 0 | otomatik |
| S15 | Yer tutucu metin (`TBD`, `lorem`, `ipsum`, `XXX`, `???`, `{{`) | 0 | otomatik |
| S16 | axe-core serious + critical ihlal (`color-contrast` hariç, S9 kapsar) | 0 | otomatik |

Revize denemesinin sonuçları:

- Grid Up'ın 11 ana sayfası bu eşiklerle yeniden düzenlendi. Sayfa başına kelime ortalaması 83'ten 45'e indi, en küçük yazı 17 px'ten 36 px'e çıktı.
- AA kontrastta ihlal kalmadı. Bu sonuç axe-core taraması ve öğe başına kendi kontrast ölçümüyle doğrulandı.
- axe, Grid Up'ta metinlerin çoğunda zemini belirleyemedi. Bunun nedeni sol şeridi çizen `.slide::before` öğesiydi. Bu yüzden S9 kendi ölçümümüzdür ve şablonda şerit `border-left` ile çizilir.

### A.8 Kanıt defteri

`SUNUM_KANIT_<proje>.md` içinde `## Kanıt Defteri` başlığının altındaki ilk `json` kod bloğu bir dizidir:

```json
[{ "id": "K1", "iddia": "Sabit eşikten önce uyarı", "deger": "172,5", "birim": "saat",
   "koken": "test-senaryosu", "kaynak_turu": "komut", "yol_veya_komut": "python sim/run.py --senaryo S1",
   "tarih": "2026-10-09", "commit": "a1b2c3d", "ortam": "Windows 11, Python 3.11", "not": "tek senaryo" }]
```

| Alan | Kural |
|------|-------|
| `id` | `^K[0-9]+$`, tekil |
| `iddia`, `deger`, `koken`, `kaynak_turu`, `yol_veya_komut`, `tarih` | Zorunlu, boş değil |
| `koken` | `olcum`, `test-senaryosu`, `simulasyon`, `tasarim-hedefi`, `tahmin`, `dis-kaynak` |
| `kaynak_turu` | `dosya`, `komut`, `dis-kaynak` |
| `tarih` | `YYYY-MM-DD` |
| `birim`, `commit`, `ortam`, `not` | İsteğe bağlı |

Sunumdaki köken etiketleri:

| `koken` | Etiket |
|---------|--------|
| `olcum` | "▸ ölçüm · {tarih}" |
| `test-senaryosu` | "▸ test senaryomuzda" |
| `simulasyon` | "▸ simülasyon" |
| `tasarim-hedefi` | "▸ tasarım hedefi" |
| `tahmin` | "▸ kaba tahmin" |
| `dis-kaynak` | "Kaynak: {yol_veya_komut}, {tarih}" |

Sunumda her rakam, `data-kanit="K1"` (birden çok kimlik için `K1,K2`) taşıyan bir öğenin içinde durur. Sayfa numarası ve kaynak satırı `data-rakam-muaf` taşır.

### A.9 Anlatı iskeletleri

| Tip | Sayfa | Sıra |
|-----|------:|------|
| Sponsorlu / kurumsal hackathon (Grid Up) | 8–12 + ek | kapak (iddia + motif) → jürinin kendi rakamları → problem (somut senaryo) → çözümün özü (kanıt grafiği) → nasıl çalışır (3 adım) → kullanıcı ne görür (ekran) → neden biz (rozetli 3–4 sayfa) → mevcut yaklaşımlardan fark → kapanış (talep + pilot + demoya geçiş) → ekler (sınırlar, yöntem, kaynaklar, yedek soru sayfaları) |
| Açık hackathon (MLH / Devpost) | 3–6 | ne yaptık (tek cümle) → canlı demo → nasıl çalışır → çalıştığının kanıtı → sonraki adım |
| Demo day / girişim (yalnız istenirse) | 10–12 | problem → çözüm → neden şimdi → pazar → ürün → çekiş → iş modeli → rekabet → ekip → talep |

Sayfa kuralları:

- Başlık bir iddia cümlesidir (≤ 2 satır). Her sayfa tek bir mesaj taşır ve görsel kanıt içerir.
- Rakamın yanında köken etiketi bulunur. Kaynak satırı `data-rakam-muaf` taşır.
- Çıkarılan ayrıntı sayfanın `aside.notes` öğesine ve kanıt dosyasındaki konuşma notlarına gider.
- Sınırlar sayfasında her satır şu sırayı izler: sınır → neden → cevap ya da sonraki adım.

Süre ve sayfa ilişkisi:

- Sahnede yaklaşık 1 sayfa/dakika hesaplanır.
- Açık hackathon için MLH kuralı geçerli: demo videosu ≤ 2 dk, jüri proje başına 4 dk planlar.

### A.10 Bileşen kütüphanesi (`assets/deck-template.html`)

Kütüphane, Grid Up revize CSS'inden türetilir ve şu kurallara uyar:

- Sol şerit `.slide{border-left:12px solid var(--vurgu-dekor)}` ile çizilir; `::before` örtüsü kullanılmaz.
- Renkler palet token'larından alınır.
- Altbilgide yalnız sayfa numarası bulunur.
- Font yığını: `"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`.

| Sınıf | Rol | Boyut |
|-------|-----|-------|
| `.kicker` (`data-rol="etiket"`) | Üst etiket; büyük harfle yazılır, CSS dönüşümü yok | 36 px, kalın, harf aralığı .1em, `--vurgu-metin` |
| `.h1` | İddia başlığı | 72 px, kalın, ≤ 2 satır |
| `.alt` | Alt cümle | 48 px |
| `.stat`, `.bignum` | Dev rakam kutusu: rakam + kısa çizgi + açıklama + `.ev` | rakam 104–140 px, açıklama 48 px |
| `.ev` (`data-rol="dipnot"`) | Köken etiketi "▸ …" | 36 px, `--metin-ikincil` |
| `.band-zemin`, `.band-vurgu` | Açıklama bandı, vurgu bandı | 48 px |
| `.kart`, `.adim` | İki kart, üç adım | 48 px |
| `.tablo` | Karşılaştırma tablosu (2 sütun, ≤ 4 satır) | başlık 36 px, hücre 48 px |
| `.rozetler`, `.rozet.on` | "Neden biz" ilerleme rozetleri | 36 px |
| `.grafik` | Satır içi SVG grafik; `<text>` öğeleri path'e çevrilmez | grafik yazısı ≥ 36 px |
| `.ekran` + `.cap` (`data-rol="dipnot"`) | Açıklamalı ekran görüntüsü, "Arayüzden görüntü · örnek veri" | 36 px |
| `.motif` | Konuya özel SVG motif; kapak ve kapanışta tekrar edilir | — |
| `.foot` (`data-rol="altbilgi"`, `data-rakam-muaf`) | Sayfa numarası | 36 px |
| `aside.notes` | Konuşma notu, çıkarılan ayrıntı; gizli | — |

### A.11 Doğrulama

1. `node scripts/verify-deck.mjs SUNUM_<proje>.html --kanit SUNUM_KANIT_<proje>.md`: S1–S16 kontrol edilir. FAIL varsa sunum düzeltilir ve kontrol tekrarlanır.
2. `node scripts/render.mjs SUNUM_<proje>.html --pdf SUNUM_<proje>.pdf --png .feza/deck/<zaman>/`: PDF ve sayfa PNG'leri üretilir, gömülü font kontrol edilir.
3. Görsel öz-denetim: her PNG okunur ve şu sorular sorulur:
   - 3 saniyede ana mesaj anlaşılıyor mu (Duarte)?
   - Sayfa tek bir mesaj mı taşıyor?
   - Vurgu tek ve doğru yerde mi (signaling)?
   - Etiket görselin yanında mı (contiguity)?
   - Gereksiz süs var mı (coherence)?
   - Çizgiler ve oklar hizalı mı?
   - Boş alan dengeli mi?
   - Satır sonunda tek kelime kalıyor mu?
   - Okuma sırası doğru mu? DOM sırası görsel sırayla aynı olmalı: üst etiket → başlık → içerik → köken etiketi → kaynak. Ekran okuyucu ve PDF metin çıkarımı bu sırayı kullanır.
4. En fazla 2 revizyon turu yapılır. Kapanmayan konu `SUNUM_KANIT_` dosyasının "Bilinen Boşluklar" bölümüne yazılır.

### A.12 Kalite kapısı kriter seti (`shared/quality-gate.md`)

| Kriter | Ağırlık | 1 | 3 | 5 |
|--------|---------|---|---|---|
| Kanıt bağlılığı (sunumdaki her rakam defterde; köken, dosya ya da komut, tarih) | %30 | Defter yok ya da rakamların < %50'si bağlı | %50–99 bağlı | %100 bağlı, S12 ve S13 geçer |
| Doğrulama sonuçları (verify-deck S1–S16) | %20 | Rapor yok | FAIL var ama gerekçeli | FAIL yok |
| Sınırlar ve cevapları | %15 | Sınır yok | Sınır var, cevap yok | Her sınırın cevabı ya da sonraki adımı var |
| Jüri uyumu (yarışma kartı, rubrik ya da sponsor problemi eşlemesi, kaynaklı jüri verisi) | %15 | Yok | Kısmen | Her ana sayfa bir rubrik maddesine ya da sponsor problemine bağlı |
| Bilinen Boşluklar | %10 | Bölüm yok | Etiketli | Gerekçeli + önerilen çözümlü |
| Teslim formatı | %10 | Eksik | Kısmen | Tam |

### A.13 video oturumuyla koordinasyon

| Konu | Kural |
|------|-------|
| İskelet (3 manifest, paket README, marketplace girişleri) | Önce birleşen kurar. İkinci oturum rebase edip yalnız kendi satırlarını ekler. |
| `PACKAGES` | Yalnız var olan skill yazılır (`validate.py` olmayan skill'i hata sayar). deck önce birleşirse `["deck"]`, video kendi skill'iyle `["video", "deck"]` yapar. `docs/planvideo.md` T1.2 bu kurala göre düzeltilmeli. |
| `shared/output-conventions.md` | İstisna paragrafı iki skill'i birlikte anar. Her oturum dosya adı tablosuna kendi satırını ekler. |
| `shared/quality-gate.md` | Ayrı kriter setleri: `feza-sunum — Sunum` (`SUNUM_KANIT_`) ve `feza-sunum — Video raporu` (`VIDEO_`). |
| Önbellek | Aynı kök ve aynı `playwright` sürümü (1.64.1). |
| CI | `.github/workflows/sunum.yml`: deck kendi işini (`deck`) ekler; dosya yoksa oluşturur. |
| `VERSION` | Birleşme anında 2.3.0 ise 2.4.0 yapılır. video daha önce 2.4.0'a çektiyse ve sürüm yayımlanmadıysa dokunulmaz. |

---

## B. Uygulama

### Başlamadan önce

- [ ] **Adım 1: Ayrı çalışma kopyası aç**

```bash
git -C C:/Users/tuna9/projects/FezaPlugin fetch origin
git -C C:/Users/tuna9/projects/FezaPlugin worktree add ../FezaPlugin-deck -b feat/feza-sunum-deck origin/main
```

Beklenen: `../FezaPlugin-deck` oluşur, dal `feat/feza-sunum-deck`. Bundan sonraki tüm yollar bu kopyaya göredir.

- [ ] **Adım 2: Taban çizgisini doğrula**

Komut: `python scripts/sync.py --check && python scripts/validate.py`
Beklenen: `sync --check: OK` ve `validate: 0 error(s)`.

- [ ] **Adım 3: Paketin durumunu belirle**

Komut: `ls plugins/feza-sunum 2>/dev/null; grep -n "feza-sunum" scripts/validate.py`
Beklenen: Paket yoksa Görev 1 olduğu gibi uygulanır. Paket varsa (video önce birleşmiş) Görev 1'in "paket varsa" kolu uygulanır.

### Dosya haritası

| Dosya | Sorumluluk | Görev |
|-------|------------|-------|
| `plugins/feza-sunum/.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`, `.cursor-plugin/plugin.json` | Paket manifestleri | 1 |
| `plugins/feza-sunum/README.md` | Paket README: skill tablosu, kurulum, bağımlılıklar ve lisansları | 1, 14 |
| `plugins/feza-sunum/skills/deck/SKILL.md` | Skill akışı (< 500 satır) | 1, 12 |
| `plugins/feza-sunum/skills/deck/scripts/deps.mjs` | Önbellek kökü, bağımlılık yükleme ve kurma, Chromium başlatma | 3 |
| `plugins/feza-sunum/skills/deck/scripts/palette.mjs` | Marka renginden palet token'ları, kontrast | 4 |
| `plugins/feza-sunum/skills/deck/scripts/render.mjs` | HTML → PDF + sayfa PNG, gömülü font kontrolü | 5 |
| `plugins/feza-sunum/skills/deck/scripts/ledger.mjs` | Kanıt defteri ayrıştırma ve doğrulama | 6 |
| `plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs` | S1–S16 doğrulama, `report.json` | 7 |
| `plugins/feza-sunum/skills/deck/scripts/shoot.mjs` | Çalışan uygulamadan maskeli ekran görüntüsü | 8 |
| `plugins/feza-sunum/skills/deck/scripts/profile.mjs` | Referans sunumdan (PDF/HTML) stil profili | 9 |
| `plugins/feza-sunum/skills/deck/assets/deck-template.html` | Bileşen kütüphanesi + örnek sayfalar | 10 |
| `plugins/feza-sunum/skills/deck/references/*.md` | 11 referans dosyası (Görev 11) | 11 |
| `tests/sunum/deck/*.test.mjs`, `tests/sunum/deck/fixtures/*` | `node:test` testleri ve fixture'lar | 3–11 |
| `.github/workflows/sunum.yml` | CI `deck` işi | 13 |
| `scripts/validate.py`, üç marketplace dosyası, `shared/*.md`, README'ler, `docs/*.md`, help skill, CHANGELOG, VERSION | Entegrasyon | 1, 2, 14 |

### Görev sırası

| Görev | Bağımlı olduğu | Boyut |
|------:|----------------|-------|
| 1 Paket iskeleti ve kayıt | — | S |
| 2 Paylaşılan kurallar | 1 | S |
| 3 deps.mjs | 1 | M |
| 4 palette.mjs | 1 | M |
| 5 render.mjs | 3 | M |
| 6 ledger.mjs | 1 | S |
| 7 verify-deck.mjs | 3, 6 | L |
| 8 shoot.mjs | 3 | S |
| 9 profile.mjs | 3, 5 | M |
| 10 Şablon | 4, 5, 7 | M |
| 11 references/ | 4, 6, 7, 10 | M |
| 12 SKILL.md | 11 | M |
| 13 CI | 7 | S |
| 14 Dokümantasyon, sayılar, sürüm | 12 | S |
| 15 Kabul | 14 | M |

---

### Görev 1: Paket iskeleti ve kayıt

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/.claude-plugin/plugin.json`, `plugins/feza-sunum/.codex-plugin/plugin.json`, `plugins/feza-sunum/.cursor-plugin/plugin.json`, `plugins/feza-sunum/README.md`, `plugins/feza-sunum/skills/deck/SKILL.md`
- Değiştir: `scripts/validate.py` (`PACKAGES`), `.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`, `.cursor-plugin/marketplace.json`
- Üretilen (sync): `plugins/feza-sunum/skills/deck/references/{output-conventions,delivery-format,input-discovery,quality-gate}.md`, `skills/deck/**`

**Arayüzler:**

- Üretir: paket adı `feza-sunum`, skill klasörü `plugins/feza-sunum/skills/deck/`. Sonraki görevler bu klasöre dosya ekler.

- [ ] **Adım 1: Doğrulayıcının yeni paketi beklediğini gör (başarısız test)**

`scripts/validate.py` içinde `PACKAGES` sözlüğüne `"feza-sunum": ["deck"]` ekle. Paket varsa (video önce birleşmiş) listeyi `["video", "deck"]` yap.

Komut: `python scripts/validate.py`
Beklenen: FAIL. Çıktıda `missing package directory plugins/feza-sunum` (ya da paket varsa `missing skill feza-sunum/deck`) ve marketplace uyuşmazlığı satırları görünür.

- [ ] **Adım 2: Manifestleri yaz** (paket varsa bu adımı atla)

Üç dosyada da ortak alanlar:

- `"name": "feza-sunum"`
- `"version"`: `VERSION` dosyasındaki değer
- `"description": "Presentation skills for hackathons and juries: deck builds a jury-specific, evidence-backed HTML and PDF presentation from a project repository."`
- `"author": {"name": "Feza"}`
- `"homepage": "https://github.com/feza-co/FezaPlugin/tree/main/plugins/feza-sunum"`
- `"repository": "https://github.com/feza-co/FezaPlugin"`
- `"license": "MIT"`
- `"keywords": ["presentation", "deck", "pitch-deck", "hackathon", "evidence", "accessibility", "agent-skills"]`

Dosyaya özgü alanlar:

- `.claude-plugin`: ek olarak `"displayName": "FezaPlugin Sunum"`; `skills` alanı yok.
- `.codex-plugin` ve `.cursor-plugin`: ek olarak `"skills": "./skills/"`.

Biçim `plugins/feza-toolkit/` manifestleriyle aynıdır (2 boşluk girinti, sonda yeni satır).

- [ ] **Adım 3: Marketplace girişlerini ekle** (paket varsa yalnız açıklamalara deck'i ekle)

`.claude-plugin/marketplace.json` → `plugins` dizisinin sonuna:

```json
{
  "name": "feza-sunum",
  "source": "./plugins/feza-sunum",
  "description": "Presentation skills for hackathons and juries: deck builds a jury-specific, evidence-backed HTML and PDF presentation from a project repository.",
  "category": "productivity",
  "keywords": ["presentation", "deck", "pitch-deck", "hackathon"],
  "homepage": "https://github.com/feza-co/FezaPlugin/tree/main/plugins/feza-sunum",
  "license": "MIT"
}
```

Diğer iki dosya:

- `.agents/plugins/marketplace.json`: `{"name": "feza-sunum", "source": {"source": "local", "path": "./plugins/feza-sunum"}, "policy": {"installation": "AVAILABLE", "authentication": "ON_INSTALL"}, "category": "Productivity"}`.
- `.cursor-plugin/marketplace.json`: `{"name": "feza-sunum", "source": "feza-sunum", "description": "<yukarıdaki açıklama>"}`.

Hiçbir girişe `version` alanı eklenmez.

- [ ] **Adım 4: Paket README ve SKILL.md iskeleti**

`plugins/feza-sunum/README.md`, `plugins/feza-toolkit/README.md` düzeninde yazılır: başlık, tek paragraf açıklama, `## Skills` tablosu (tek satır: `deck`), `## Installation`. Görev 14'te genişletilir.

`plugins/feza-sunum/skills/deck/SKILL.md` frontmatter'ı (gövde Görev 12'de yazılır; şimdilik `# Deck` başlığı ve tetikleyici listesi):

```yaml
---
name: deck
description: >
  Hackathon ve jüri sunumu üretir: proje reposundan ve dokümanlardan kanıt toplar, jüriden (marka rengi, sektör dili,
  jürinin kendi rakamları) tarz türetir, okunurluk ve erişilebilirlik eşiklerine uyan tek dosya HTML ve PDF sunum ile
  kanıt defterini (SUNUM_KANIT_<proje>.md) yazar; DEMO_SCRIPT_<proje>.md varsa akışı oradan alır.
  Tetikleyici: "sunum hazırla", "sunumhazirla", "deck", "pitch deck", "hackathon sunumu", "<eğik çizgi>feza-sunum:deck".
allowed-tools: Read, Write, Edit, Glob, Grep, Bash, AskUserQuestion, WebSearch, WebFetch
---
```

`<eğik çizgi>` yerine gerçek `/` yazılır. SKILL.md bir skill dosyasıdır ve `PACKAGES` güncellendiği için çapraz bağlantı geçerlidir.

- [ ] **Adım 5: Üretilen dosyaları oluştur ve doğrula**

Komutlar:

```bash
python scripts/sync.py
python scripts/sync.py --check
python scripts/validate.py
```

Beklenen: `sync` dört paylaşılan referansı ve `skills/deck/` aynasını yaratır; `--check` OK; `validate: 0 error(s)`.

- [ ] **Adım 6: Commit**

```bash
git add plugins/feza-sunum scripts/validate.py .claude-plugin/marketplace.json .agents/plugins/marketplace.json .cursor-plugin/marketplace.json skills/deck
git commit -m "Add feza-sunum package skeleton with the deck skill"
```

---

### Görev 2: Paylaşılan kurallar

**Dosyalar:**

- Değiştir: `shared/output-conventions.md`, `shared/quality-gate.md`
- Üretilen (sync): tüm skill'lerdeki `references/output-conventions.md` ve `references/quality-gate.md` kopyaları

- [ ] **Adım 1: output-conventions'ı güncelle**

- "Dosya Adlandırma" tablosuna satır: `` | `deck` | `SUNUM_<proje>.html`, `SUNUM_<proje>.pdf`, `SUNUM_KANIT_<proje>.md` | ``
- `<paket>` ad alanları cümlesine `feza-sunum` eklenir (video eklediyse atla).
- "Konum" bölümünün sonuna paragraf (video aynı paragrafı eklediyse yalnız eksik ifadeyi tamamla):

  > `feza-sunum` paketinin görsel çıktıları (sunum HTML/PDF, video) Markdown ve "diyagram üretilmez" kuralının dışındadır; bunlara eşlik eden `SUNUM_KANIT_` ve `VIDEO_` raporları bu belgedeki kurallara uyar. Ara çalışma dosyaları proje kökünde `.feza/` altında tutulur.

- [ ] **Adım 2: quality-gate'i güncelle**

- Bölüm 3 tablosuna satır: `` | feza-sunum — Sunum | `SUNUM_KANIT_` ile başlayanlar | ``
- Bölüm 3'e `### feza-sunum — Sunum (kanıt defteri ve sunum raporu)` başlığı altında A.12'deki tablo, aynen.
- Bölüm 4 engelleyicilerine madde: `- feza-sunum sunum çıktılarında verify-deck FAIL (S10 hariç) ya da defterde karşılığı olmayan rakam.`
- E1–E29 satırlarına dokunulmaz.

- [ ] **Adım 3: Dağıt ve doğrula**

Komut: `python scripts/sync.py && python scripts/sync.py --check && python scripts/validate.py`
Beklenen: sync her skill'deki iki kopyayı günceller; `--check` OK; `validate` 0 hata (eşik kontrolü E satırlarını değişmemiş bulur).

- [ ] **Adım 4: Commit**

```bash
git add shared plugins skills
git commit -m "Add feza-sunum output names and the presentation criteria set"
```

---

### Görev 3: Önbellek ve bağımlılıklar (`deps.mjs`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/scripts/deps.mjs`
- Test: `tests/sunum/deck/deps.test.mjs`, `tests/sunum/deck/yardimci.mjs`

**Arayüzler:**

- Üretir (`deps.mjs`):
  - `export const PINS = { 'playwright': '1.64.1', '@axe-core/playwright': '4.14.0', 'pdfjs-dist': '6.4.299' }`
  - `export function cacheRoot(env = process.env, platform = process.platform, home = os.homedir()): string`
  - `export class ToolMissingError extends Error {}` (CLI'lar bunu çıkış kodu 2'ye çevirir)
  - `export async function loadDeps(names: string[], { install = process.env.FEZA_SUNUM_NO_INSTALL !== '1' } = {}): Promise<Record<string, any>>`. Anahtar paket adıdır. `@axe-core/playwright` için `AxeBuilder` dışa aktarımı döner.
  - `export async function launchChromium(): Promise<import('playwright').Browser>`
  - CLI: `node scripts/deps.mjs --check | --install`
- Üretir (`yardimci.mjs`, testler için): `export async function tarayiciGerekli(t): Promise<boolean>`. Chromium başlatılamazsa `FEZA_SUNUM_DECK_STRICT=1` iken hata fırlatır, değilse `t.skip('Chromium yok')` çağırıp `false` döner.

- [ ] **Adım 1: Başarısız testleri yaz** (`tests/sunum/deck/deps.test.mjs`)

```js
test('FEZA_SUNUM_CACHE önceliklidir', () => {
  assert.equal(cacheRoot({ FEZA_SUNUM_CACHE: '/x' }, 'linux', '/home/a'), '/x');
});
test('Windows varsayılanı', () => {
  assert.equal(cacheRoot({ LOCALAPPDATA: 'C:\\L' }, 'win32', 'C:\\Users\\a'), 'C:\\L\\feza-sunum');
});
test('macOS varsayılanı', () => {
  assert.equal(cacheRoot({}, 'darwin', '/Users/a'), '/Users/a/Library/Caches/feza-sunum');
});
test('Linux XDG ve varsayılan', () => {
  assert.equal(cacheRoot({ XDG_CACHE_HOME: '/xdg' }, 'linux', '/home/a'), '/xdg/feza-sunum');
  assert.equal(cacheRoot({}, 'linux', '/home/a'), '/home/a/.cache/feza-sunum');
});
test('kurulum kapalı ve önbellek boşken ToolMissingError', async () => {
  // FEZA_SUNUM_CACHE = boş geçici dizin, install:false
  await assert.rejects(loadDeps(['playwright'], { install: false }), ToolMissingError);
});
test('CLI --check boş önbellekte 2 döner', () => {
  // spawnSync(process.execPath, [DEPS, '--check'], { env: { ...process.env, FEZA_SUNUM_CACHE: tmp, FEZA_SUNUM_NO_INSTALL: '1' } })
  assert.equal(r.status, 2);
});
```

- [ ] **Adım 2: Testlerin başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/deps.test.mjs`
Beklenen: FAIL, `Cannot find module …/deps.mjs`.

- [ ] **Adım 3: `deps.mjs`'yi uygula**

Kararlar:

- `cacheRoot` birleştirmede `platform === 'win32' ? path.win32 : path.posix` kullanır.
- `loadDeps` ilk olarak `process.env.PLAYWRIGHT_BROWSERS_PATH ??= <kök>/ms-playwright` atar. Ardından `createRequire(<kök>/node/package.json)` ile çözer.
- Paket eksikse ve `install` açıksa sırasıyla:
  1. `<kök>/node/package.json` yazılır: `{"name":"feza-sunum-deps","private":true}`.
  2. `npm install --prefix <kök>/node --no-save --silent <ad>@<PINS[ad]>…` çalıştırılır (Windows'ta `npm.cmd`).
- `launchChromium`, `chromium.launch()` "Executable doesn't exist" hatası verirse ve kurulum açıksa `npx --prefix <kök>/node playwright install chromium` çalıştırıp bir kez yeniden dener.
- Aynı düzen `plugins/feza-hci/skills/hci-execute/scripts/verify-ui.mjs` içindeki `cacheDir`, `installDeps`, `loadDeps`, `launchChromium` fonksiyonlarında var. O dosyadan okunarak yeniden yazılır, kopyalanmaz (skill'ler arası betik paylaşımı yalnız `CROSS_SKILL_SCRIPTS` ile olur ve paket önbelleği farklıdır).
- CLI: `--check` sabit sürümleri çözmeyi dener, bulunanları yazdırır ve hepsi varsa 0, yoksa 2 ile çıkar. `--install` tümünü kurar, ardından Chromium'u kurar ve 0 ya da 2 ile çıkar.

- [ ] **Adım 4: Testlerin geçtiğini gör**

Komut: `node --test tests/sunum/deck/deps.test.mjs`
Beklenen: 6 test PASS.

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/scripts/deps.mjs tests/sunum/deck/deps.test.mjs tests/sunum/deck/yardimci.mjs
git commit -m "Add deck dependency loader with a shared feza-sunum cache"
```

---

### Görev 4: Palet (`palette.mjs`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/scripts/palette.mjs`
- Test: `tests/sunum/deck/palette.test.mjs`

**Arayüzler:**

- Üretir:
  - `export function parseHex(hex: string): {r: number, g: number, b: number}`; geçersizse `TypeError`.
  - `export function contrastRatio(a: string, b: string): number`
  - `export function toOklch(hex: string): {l: number, c: number, h: number}`
  - `export function fromOklch(o: {l, c, h}): string`. sRGB dışındaysa önce C düşürülür, sonra sınırlanır; çıktı küçük harf `#rrggbb`.
  - `export function darkenToContrast(hex: string, bg: string, target: number): string`
  - `export function derivePalette({ brand, bg = '#ffffff' }): { tokens: Record<'zemin'|'metin'|'metin-ikincil'|'vurgu-dekor'|'vurgu-metin'|'vurgu-zemin'|'vurgu-uzeri'|'cizgi', string>, contrast: Record<string, number> }`
  - CLI: `node scripts/palette.mjs --brand <hex> [--bg <hex>] [--css]`. Varsayılan çıktı JSON'dur. `--css` ile `:root{--zemin:…;--metin:…;…}` yazdırılır. Çıkış 0; geçersiz hex 2.

- [ ] **Adım 1: Başarısız testleri yaz**

```js
test('Grid Up renkleri ölçülen kontrastı verir', () => {
  assert.ok(Math.abs(contrastRatio('#1d2733', '#ffffff') - 15.11) < 0.01);
  assert.ok(Math.abs(contrastRatio('#c64c12', '#ffffff') - 4.73) < 0.01);
  assert.ok(Math.abs(contrastRatio('#5a6878', '#ffffff') - 5.70) < 0.01);
});
test('OKLCH gidiş-dönüş', () => {
  assert.equal(fromOklch(toOklch('#c64c12')), '#c64c12');
});
test('parlak turuncu: dekor korunur, metin tonu en az koyulaştırılır', () => {
  const { tokens } = derivePalette({ brand: '#ff671e' });
  assert.equal(tokens['vurgu-dekor'], '#ff671e');
  const k = contrastRatio(tokens['vurgu-metin'], '#ffffff');
  assert.ok(k >= 4.5 && k < 4.75);
  assert.ok(Math.abs(toOklch(tokens['vurgu-metin']).h - toOklch('#ff671e').h) <= 3);
});
test('koyu marka rengi değişmez', () => {
  const { tokens } = derivePalette({ brand: '#0b1f4b' });
  assert.equal(tokens['vurgu-metin'], '#0b1f4b');
  assert.equal(tokens['vurgu-uzeri'], '#ffffff');
});
test('açık sarı ve gri sonlanır ve AA sağlar', () => {
  for (const brand of ['#ffe600', '#808080']) {
    const { tokens } = derivePalette({ brand });
    assert.ok(contrastRatio(tokens['vurgu-metin'], '#ffffff') >= 4.5);
  }
});
test('tüm metin token’ları zeminde ≥ 4.5', () => {
  const { tokens } = derivePalette({ brand: '#ff671e' });
  for (const k of ['metin', 'metin-ikincil', 'vurgu-metin']) assert.ok(contrastRatio(tokens[k], tokens.zemin) >= 4.5);
  assert.ok(contrastRatio(tokens['vurgu-uzeri'], tokens['vurgu-metin']) >= 4.5);
});
test('geçersiz hex için CLI 2 döner', () => {
  // spawnSync(node, [PALETTE, '--brand', '#12'])
  assert.equal(r.status, 2);
});
```

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/palette.test.mjs`
Beklenen: FAIL, modül yok.

- [ ] **Adım 3: Uygula**

Kararlar:

- Oklab dönüşümü Björn Ottosson'un 2020 tanımına göre yapılır (MDN `oklch()` sayfasının atıf verdiği kaynak). sRGB doğrusallaştırması WCAG formülüyle aynıdır.
- `darkenToContrast` içinde L 0,005 adımlarla düşer. C ve h sabittir; gamut dışına çıkılırsa yalnız C azaltılır. Hedef hiç tutmazsa `#000000` döner.
- Token kuralları A.6 tablosundadır.

- [ ] **Adım 4: Geçtiğini gör**

Komut: `node --test tests/sunum/deck/palette.test.mjs`
Beklenen: 7 test PASS.

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/scripts/palette.mjs tests/sunum/deck/palette.test.mjs
git commit -m "Add brand palette derivation with minimal AA darkening"
```

---

### Görev 5: Render (`render.mjs`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/scripts/render.mjs`
- Test: `tests/sunum/deck/render.test.mjs`
- Fixture: `tests/sunum/deck/fixtures/gecer.html`. İki `.slide` sayfa içerir ve S1–S16'nın hepsini geçer. Rakamlar `data-kanit="K1"` ve `data-kanit="K2"` taşır. Görev 7 de bu fixture'ı kullanır.

**Arayüzler:**

- Tüketir: `launchChromium()` (Görev 3).
- Üretir:
  - `export async function renderDeck(htmlPath: string, { pdf = null, pngDir = null, scale = 0.5 } = {}): Promise<{ pages: number, pdf: string|null, pngs: string[], fontsEmbedded: boolean|null }>`
  - CLI: `node scripts/render.mjs <deck.html> [--pdf <out.pdf>] [--png <dir>] [--scale <0.25-2>]`. Çıkış 0. Dosya yoksa, hiç `.slide` yoksa ya da Chromium yoksa çıkış 2.

- [ ] **Adım 1: Başarısız testleri yaz**

```js
test('iki sayfalık PDF ve PNG', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await renderDeck(GECER, { pdf: join(tmp, 'a.pdf'), pngDir: tmp, scale: 0.5 });
  assert.equal(r.pages, 2);
  const pdf = readFileSync(r.pdf);
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal((pdf.toString('latin1').match(/\/MediaBox \[0 0 1440 810\]/g) || []).length, 2);
  assert.equal(r.fontsEmbedded, true);
  assert.deepEqual(pngBoyutu(r.pngs[0]), { w: 960, h: 540 }); // IHDR baytlarından
});
test('boşluk ve Türkçe karakterli yol', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // GECER, mkdtemp altında "çalışma klasörü/sunum.html" olarak kopyalanır
  const r = await renderDeck(kopya, { pdf: join(dirname(kopya), 'b.pdf') });
  assert.equal(r.pages, 2);
});
test('olmayan dosya için CLI 2 döner', () => {
  assert.equal(spawnSync(process.execPath, [RENDER, 'yok.html']).status, 2);
});
```

`pngBoyutu(dosya)` test yardımcısıdır ve `tests/sunum/deck/yardimci.mjs` içinde yer alır: PNG'nin 16–23. baytlarından genişlik ve yüksekliği okur.

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/render.test.mjs`
Beklenen: FAIL, modül yok.

- [ ] **Adım 3: Uygula**

Kararlar:

- Bağlam: `viewport {1920, 1080}`, `deviceScaleFactor: scale`. Sayfa `pathToFileURL(resolve(htmlPath))` ile açılır ve `document.fonts.ready` beklenir.
- PDF: `page.pdf({ preferCSSPageSize: true, printBackground: true })`.
- PNG: her `.slide` için `locator('.slide').nth(i).screenshot({ path: <pngDir>/sayfa-NN.png })` alınır.
- `fontsEmbedded`: PDF baytlarında `/Type /FontDescriptor` sayısı `/FontFile2`, `/FontFile3` ve `/FontFile` (ardından boşluk) toplamına eşitse `true` olur. `/ObjStm` varsa `null` olur. Chromium PDF'lerinde nesne sözlükleri sıkıştırılmaz; Grid Up revize PDF'inde 3 tanımlayıcı ve 3 `/FontFile2` sayıldı.

- [ ] **Adım 4: Geçtiğini gör**

Komut: `node --test tests/sunum/deck/render.test.mjs`
Beklenen: 3 test PASS.

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/scripts/render.mjs tests/sunum/deck/render.test.mjs tests/sunum/deck/fixtures/gecer.html
git commit -m "Add deck renderer for PDF and page images"
```

---

### Görev 6: Kanıt defteri (`ledger.mjs`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/scripts/ledger.mjs`
- Test: `tests/sunum/deck/ledger.test.mjs`
- Fixture: `tests/sunum/deck/fixtures/kanit-ornek.md` (`## Kanıt Defteri` + `json` blok; K1 `test-senaryosu`, K2 `dis-kaynak`)

**Arayüzler:**

- Üretir:
  - `export class LedgerError extends Error {}`
  - `export function parseLedger(markdown: string): Array<Entry>`. `^##\s+Kanıt Defteri\s*$` satırından sonraki ilk ` ```json ` bloğunu `JSON.parse` eder. Başlık ya da blok yoksa `LedgerError` fırlatır.
  - `export function validateLedger(entries: Array<Entry>): string[]`. Hata metinlerini döndürür; boş dizi geçerli demektir. Kurallar A.8 tablosundadır.
  - `export const KOKEN_ETIKETLERI: Record<string, string>` (A.8 etiket tablosu)
  - CLI: `node scripts/ledger.mjs <SUNUM_KANIT.md>`. Geçerliyse 0, `validateLedger` hata döndürürse 1, dosya ya da defter yoksa 2.

- [ ] **Adım 1: Başarısız testleri yaz**

```js
test('örnek defter ayrışır ve geçerlidir', () => {
  const e = parseLedger(readFileSync(ORNEK, 'utf8'));
  assert.deepEqual(e.map(x => x.id), ['K1', 'K2']);
  assert.deepEqual(validateLedger(e), []);
});
test('tekrarlanan id, bilinmeyen köken ve bozuk tarih yakalanır', () => {
  const hatalar = validateLedger([
    { id: 'K1', iddia: 'a', deger: '1', koken: 'olcum', kaynak_turu: 'komut', yol_veya_komut: 'x', tarih: '2026-10-16' },
    { id: 'K1', iddia: 'b', deger: '2', koken: 'uydurma', kaynak_turu: 'komut', yol_veya_komut: 'x', tarih: '16.10.2026' },
  ]);
  assert.equal(hatalar.length, 3);
});
test('defter yoksa LedgerError', () => {
  assert.throws(() => parseLedger('# Başlık\n'), LedgerError);
});
test('CLI çıkış kodları', () => {
  assert.equal(spawnSync(process.execPath, [LEDGER, ORNEK]).status, 0);
  assert.equal(spawnSync(process.execPath, [LEDGER, 'yok.md']).status, 2);
});
```

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/ledger.test.mjs`
Beklenen: FAIL, modül yok.

- [ ] **Adım 3: Uygula**

`ledger.mjs` yalnız standart modül kullanır, bağımlılık yoktur.

- [ ] **Adım 4: Geçtiğini gör**

Komut: `node --test tests/sunum/deck/ledger.test.mjs`
Beklenen: 4 test PASS.

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/scripts/ledger.mjs tests/sunum/deck/ledger.test.mjs tests/sunum/deck/fixtures/kanit-ornek.md
git commit -m "Add evidence ledger parser and validator"
```

---

### Görev 7: Doğrulama (`verify-deck.mjs`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs`
- Test: `tests/sunum/deck/verify.test.mjs`, `tests/sunum/deck/expected.json`
- Fixture'lar (`tests/sunum/deck/fixtures/`): `rakamsiz.html` ve her kod için bir başarısız örnek. Her biri tek `.slide` içerir, yalnız kendi kodunu düşürür ve tüm görseller `data:` URI'dir:
  - `s1.html`: 64 px başlık
  - `s2.html`: üç satırlık başlık
  - `s3.html`: 40 px gövde
  - `s4.html`: 30 px `data-rol="dipnot"`
  - `s5.html`: 70 kelime
  - `s6.html`: tuvalden taşan kutu
  - `s7.html`: `overflow:hidden` içinde taşan metin
  - `s8.html`: üst üste binen iki metin kutusu
  - `s9.html`: 48 px `#9a9a9a` metin, 2,8:1
  - `s11.html`: `text-transform: uppercase`
  - `s12.html`: `data-kanit` olmadan "%44"
  - `s13.html`: `data-kanit="K99"`
  - `s14.html`: `https://` görsel
  - `s15.html`: "TBD"
  - `s16.html`: `alt`'sız `<img>`

**Arayüzler:**

- Tüketir: `launchChromium`, `loadDeps(['@axe-core/playwright'])` (Görev 3); `parseLedger` (Görev 6).
- Üretir:
  - `// THRESHOLDS-BEGIN` … `// THRESHOLDS-END` arasında `export const THRESHOLDS = {"S1":72,"S2":2,"S3":48,"S4":36,"S5":60,"S7":2,"S8":2,"S9":{"normal":4.5,"buyuk":3},"S10":{"normal":7,"buyuk":4.5}};`. Değer geçerli JSON olmalı; Görev 11'de `deck-thresholds.md` ile karşılaştırılır.
  - `export async function verifyDeck(htmlPath: string, { kanit = null, outDir = null } = {}): Promise<Report>`. `Report` şu alanları taşır:
    - `ok: boolean`
    - `dosya: string`
    - `tarih: string`
    - `results: Record<'S1'…'S16', { ok: true|false|null, value: number|string, threshold: number|object|null, method: 'otomatik'|'bilgi', detay: Array<{ sayfa: number, oge: string, deger: string|number }> }>`
    - `axe: { ihlal: number, belirsiz: number }`

    `ok`, `ok === false` olan sonuç yoksa `true` olur; `null` başarısız sayılmaz.
  - CLI: `node scripts/verify-deck.mjs <deck.html> [--kanit <md>] [--out <dir>] [--json]`. `report.json` dosyasını `--out` dizinine (varsayılan `.feza/deck/<YYYYMMDD-HHMMSS>/`) yazar. Hepsi geçerse çıkış 0, FAIL varsa 1, araç yoksa ya da girdi hatalıysa 2.

- [ ] **Adım 1: Beklentileri ve başarısız testi yaz**

`expected.json`:

```json
{
  "gecer.html": { "kanit": "kanit-ornek.md", "exit": 0, "fail": [] },
  "rakamsiz.html": { "exit": 0, "fail": [], "null": ["S13"] },
  "s1.html": { "exit": 1, "fail": ["S1"] },
  "s2.html": { "exit": 1, "fail": ["S2"] },
  "s3.html": { "exit": 1, "fail": ["S3"] },
  "s4.html": { "exit": 1, "fail": ["S4"] },
  "s5.html": { "exit": 1, "fail": ["S5"] },
  "s6.html": { "exit": 1, "fail": ["S6"] },
  "s7.html": { "exit": 1, "fail": ["S7"] },
  "s8.html": { "exit": 1, "fail": ["S8"] },
  "s9.html": { "exit": 1, "fail": ["S9"] },
  "s11.html": { "exit": 1, "fail": ["S11"] },
  "s12.html": { "exit": 1, "fail": ["S12"] },
  "s13.html": { "kanit": "kanit-ornek.md", "exit": 1, "fail": ["S13"] },
  "s14.html": { "exit": 1, "fail": ["S14"] },
  "s15.html": { "exit": 1, "fail": ["S15"] },
  "s16.html": { "exit": 1, "fail": ["S16"] }
}
```

`verify.test.mjs` her girdi için CLI'ı çalıştırır (`spawnSync`) ve üç şeyi kontrol eder:

- çıkış kodu beklenene eşit,
- `report.json`'daki `ok === false` kodlarının kümesi `fail` listesine birebir eşit,
- `null` listesi verilmişse o kodlar `ok === null`.

Ek test: `THRESHOLDS` bloğu `JSON.parse` ile okunabilir. Bir fixture'ın ikinci bir kodu kaçınılmaz olarak düşürmesi halinde beklentiye o kod da yazılır ve `"note"` alanında gerekçelendirilir.

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/verify.test.mjs`
Beklenen: FAIL, modül yok.

- [ ] **Adım 3: Uygula**

Ölçüm kararları (tümü `page.evaluate` içinde):

| Kod | Ölçüm |
|-----|-------|
| Ortak | Sayfa `.slide` öğesidir; sayfa numarası belge sırasıyla 1'den başlar. Metin öğesi, boş olmayan doğrudan metin düğümü olan, `aside.notes` içinde olmayan ve görünür olan öğedir; SVG `<text>`/`<tspan>` dahildir. Rol, öğenin kendisinde ya da en yakın atasındaki `data-rol` değeridir. |
| S1 | Her `.h1` için hesaplanan `font-size` ≥ 72 |
| S2 | `round(yükseklik / satır yüksekliği)`; `line-height: normal` ise 1,2 × font-size |
| S3 | Rolü olmayan, `.h1` olmayan ve SVG dışındaki metin ≥ 48 |
| S4 | Rolü `etiket`, `dipnot` ya da `altbilgi` olan metin ve SVG metni ≥ 36. SVG metninde `font-size × (svg.getBoundingClientRect().width / svg.viewBox.baseVal.width)` kullanılır; viewBox yoksa çarpan 1. |
| S5 | `.slide`'ın `innerText`'i (`aside.notes` çıkarılarak) boşluklardan bölünür; en az bir harf ya da rakam içeren parçalar sayılır |
| S6 | Her öğenin dikdörtgeni sayfa dikdörtgeninin içinde (1 px tolerans) |
| S7 | Satır içi olmayan öğede `scrollWidth > clientWidth + 2` ya da (`overflow` ≠ `visible` ve `scrollHeight > clientHeight + 2`). Grid Up `#check` kuralıyla aynıdır. |
| S8 | Aynı sayfadaki yaprak metin öğesi çiftleri. Biri diğerini DOM'da içermiyorsa ve dikdörtgenleri iki eksende de > 2 px kesişiyorsa FAIL. |
| S9 | Metin rengi, atalarda ilk `background-color` alfası > 0 olan zemine karşı ölçülür (yoksa `#ffffff`); metin alfası < 1 ise zemine karıştırılır. Büyük metin ≥ 24 px ya da (≥ 18,66 px ve ağırlık ≥ 700) |
| S10 | S9 ile aynı ölçüm, AAA eşikleri; eşik altında öğe varsa `ok: null` ve `value` = öğe sayısı, yoksa `ok: true` |
| S11 | Hesaplanan `text-transform` ∈ {`uppercase`, `lowercase`} olan öğe |
| S12 | Doğrudan metinde `/\p{Nd}/u` geçen öğe; `closest('[data-kanit],[data-rakam-muaf]')` varsa atlanır |
| S13 | `data-kanit` değerleri `,` ile bölünür. `--kanit` yoksa ve kimlik varsa `ok: null`; hiç kimlik yoksa `ok: true`; defterde olmayan kimlik FAIL |
| S14 | `img`, `source`, `video`, `audio`, `iframe`, `object`, `embed`, `script` için `src` ya da `data`; `link` için `href`; satır içi stil ve stil sayfalarındaki `url(...)` ve `@import`. Değer `data:` ya da `#` ile başlamıyorsa FAIL. `<a href>` hariç. |
| S15 | Görünür metinde `/\b(TBD\|lorem\|ipsum\|XXX)\b\|\?\?\?\|\{\{/i` (bkz. tablonun altındaki not) |
| S16 | `new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).disableRules(['color-contrast']).analyze()`; `impact` ∈ {`serious`, `critical`} ihlal sayısı = 0. `axe.belirsiz` = `incomplete` düğüm sayısı |

Not: S15 satırındaki ters eğik çizgili dikey çizgiler yalnız Markdown tablosu için kaçırılmıştır; betikte düz dikey çizgi (alternatif) kullanılır.

- [ ] **Adım 4: Geçtiğini gör**

Komut: `node --test tests/sunum/deck/verify.test.mjs`
Beklenen: 17 fixture ve `THRESHOLDS` testi PASS.

- [ ] **Adım 5: Grid Up revize denemesiyle çapraz kontrol (elle)**

Komut: `node plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs C:/Users/tuna9/projects/FezaPlugin/.claude/sunum/gridup-revize/revize.html`
Beklenen sonuçlar:

- S1–S5, S8 ve S9 geçer.
- S12 FAIL olur, çünkü deneme `data-kanit` kullanmıyor. Bu beklenen bir sonuçtur.
- S16'da serious veya critical ihlal yoktur.

Not: Bu dosya yalnız yerel makinededir ve teste girmez.

- [ ] **Adım 6: Commit**

```bash
git add plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs tests/sunum/deck
git commit -m "Add deck verification for readability, contrast and evidence"
```

---

### Görev 8: Ekran görüntüsü (`shoot.mjs`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/scripts/shoot.mjs`
- Test: `tests/sunum/deck/shoot.test.mjs`
- Fixture: `tests/sunum/deck/fixtures/uygulama.html`. Mutlak konumlu `.kisisel` kutusunu içerir (`left:100px; top:100px; width:400px; height:80px`). İçindeki metin kurgusal ad ve telefondur.

**Arayüzler:**

- Tüketir: `launchChromium` (Görev 3).
- Üretir:
  - `export async function shoot(url: string, { out, viewport = '1440x900', masks = [], selector = null, waitMs = 0, fullPage = false }): Promise<{ out: string, width: number, height: number }>`
  - CLI: `node scripts/shoot.mjs <url> --out <png> [--viewport WxH] [--mask <css>]... [--selector <css>] [--wait <ms>] [--full]`. Çıkış 0. Adrese ulaşılamazsa, gezinme hata verirse, seçici bulunamazsa ya da Chromium yoksa çıkış 2.

- [ ] **Adım 1: Başarısız testleri yaz**

```js
test('maske kişisel veriyi kapatır', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  // node:http ile fixtures/ dizini 127.0.0.1:0 üzerinde sunulur
  const r = await shoot(`${base}/uygulama.html`, { out: png, viewport: '800x600', masks: ['.kisisel'] });
  assert.deepEqual(await pikselRengi(png, 300, 140), [255, 0, 255]); // deviceScaleFactor 2 → (300,140) css = (600,280) px
});
test('ulaşılamayan adres için CLI 2 döner', () => {
  assert.equal(spawnSync(process.execPath, [SHOOT, 'http://127.0.0.1:9/', '--out', png]).status, 2);
});
```

`pikselRengi` yardımcısı, PNG'yi Playwright sayfasında `<canvas>`'a çizer ve `getImageData` ile pikseli okur (`yardimci.mjs`).

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/shoot.test.mjs`
Beklenen: FAIL, modül yok.

- [ ] **Adım 3: Uygula**

Kararlar:

- Bağlam `deviceScaleFactor: 2` ile açılır; 1920 tuvalde keskinlik için.
- `page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })`, ardından `waitForTimeout(waitMs)`.
- `screenshot({ path: out, mask: masks.map(s => page.locator(s)), maskColor: '#FF00FF', fullPage })`. `selector` verilirse `locator(selector).screenshot(...)` kullanılır.

- [ ] **Adım 4: Geçtiğini gör**

Komut: `node --test tests/sunum/deck/shoot.test.mjs`
Beklenen: 2 test PASS.

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/scripts/shoot.mjs tests/sunum/deck/shoot.test.mjs tests/sunum/deck/fixtures/uygulama.html tests/sunum/deck/yardimci.mjs
git commit -m "Add masked app screenshots for deck evidence"
```

---

### Görev 9: Referans profili (`profile.mjs`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/scripts/profile.mjs`
- Test: `tests/sunum/deck/profile.test.mjs`

**Arayüzler:**

- Tüketir: `launchChromium`, `loadDeps(['pdfjs-dist'])` (Görev 3); `renderDeck` (Görev 5, yalnız testte).
- Üretir:
  - `export async function profileReference(input: string, { outDir }): Promise<Profile>`. `Profile` şu alanları taşır:
    - `kaynak: string`
    - `tur: 'pdf'|'html'`
    - `sayfa: number`
    - `tuval: { w: number, h: number }`
    - `yazi: Array<{ px: number, kelime: number }>`, `px` azalan sırada
    - `kelime_sayfa: number[]`
    - `fontlar: string[]`
    - `renkler: Array<{ hex: string, pay: number }>`, en fazla 8 renk; `pay` 0–1 arası

    Fonksiyon `<outDir>/profil.json` ve `<outDir>/sayfa-NN.png` dosyalarını yazar.
  - CLI: `node scripts/profile.mjs <ref.pdf|ref.html> --out <dir>`. Çıkış 0. Desteklenmeyen uzantı, okunamayan dosya ya da araç yoksa çıkış 2 (PPTX için mesaj: "PPTX'i PDF olarak dışa aktarın").

- [ ] **Adım 1: Başarısız testleri yaz**

```js
test('HTML referansı ölçülür', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const p = await profileReference(GECER, { outDir: tmp });
  assert.equal(p.tur, 'html'); assert.equal(p.sayfa, 2);
  assert.deepEqual(p.tuval, { w: 1920, h: 1080 });
  assert.ok(p.yazi.some(y => y.px === 72) && p.yazi.some(y => y.px === 48));
  assert.ok(p.renkler.length > 0 && p.fontlar.length > 0);
});
test('PDF referansı ölçülür', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const { pdf } = await renderDeck(GECER, { pdf: join(tmp, 'ref.pdf') });
  const p = await profileReference(pdf, { outDir: join(tmp, 'pdf') });
  assert.equal(p.tur, 'pdf'); assert.equal(p.sayfa, 2);
  assert.deepEqual(p.tuval, { w: 1920, h: 1080 });
  assert.ok(p.yazi.some(y => Math.abs(y.px - 72) <= 1));
});
test('pptx için CLI 2 döner', () => {
  assert.equal(spawnSync(process.execPath, [PROFILE, 'a.pptx', '--out', tmp]).status, 2);
});
```

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/profile.test.mjs`
Beklenen: FAIL, modül yok.

- [ ] **Adım 3: Uygula**

Kararlar:

- **HTML:** 1920 × 1080'de açılır. Sayfalar `.slide` öğeleridir; hiç yoksa bütün belge tek sayfa sayılır. Yazı boyutu ve font hesaplanan stilden alınır.
- **PDF:** `node:http` ile geçici bir statik sunucu açılır (rastgele port). Sunucu PDF dosyasını ve önbellekteki `pdfjs-dist/build/` dizinini sunar; ES modülleri `file://` üzerinden yüklenmediği için gereklidir. Sayfa içinde `pdf.mjs` ile her PDF sayfası, genişliği 1920 px olacak ölçekte `<canvas>`'a çizilir.
- **PDF metni:** `getTextContent()` öğelerinin `px` değeri `Math.hypot(transform[0], transform[1]) × 1920 / sayfaGenişliğiPt` olarak hesaplanır, tam sayıya yuvarlanır. Fontlar `styles[fontName].fontFamily` alanından okunur.
- **Renkler:** her sayfa görüntüsü tarayıcıda `<canvas>`'a çizilir. Kanallar 16'nın katlarına nicemlenir, en sık 8 kova bulunur ve her kovanın ortalama hex değeri verilir.

- [ ] **Adım 4: Geçtiğini gör**

Komut: `node --test tests/sunum/deck/profile.test.mjs`
Beklenen: 3 test PASS.

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/scripts/profile.mjs tests/sunum/deck/profile.test.mjs
git commit -m "Add reference deck style profiling for PDF and HTML"
```

---

### Görev 10: Şablon (`assets/deck-template.html`)

**Dosyalar:**

- Oluştur: `plugins/feza-sunum/skills/deck/assets/deck-template.html`, `plugins/feza-sunum/skills/deck/references/ornek-kanit.md`
- Test: `tests/sunum/deck/template.test.mjs`

**Arayüzler:**

- Tüketir: `derivePalette` (Görev 4) çıktısı. Şablonun `:root` token'ları `node scripts/palette.mjs --brand #ff671e --css` çıktısıdır. `verifyDeck` (Görev 7) ve `renderDeck` (Görev 5).
- Üretir: A.10'daki sınıflar ve örnek sayfalar. Görev 11 `components.md`'de bu sınıfları belgeler, Görev 12 de bu şablona atıf verir.

- [ ] **Adım 1: Başarısız testi yaz**

```js
test('şablon tüm eşikleri geçer', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await verifyDeck(SABLON, { kanit: ORNEK_KANIT });
  assert.equal(r.ok, true);
  for (const [kod, s] of Object.entries(r.results)) assert.notEqual(s.ok, false, kod);
});
test('şablon render edilir ve fontlar gömülüdür', async (t) => {
  if (!(await tarayiciGerekli(t))) return;
  const r = await renderDeck(SABLON, { pdf: join(tmp, 's.pdf') });
  assert.equal(r.pages, 9); assert.equal(r.fontsEmbedded, true);
});
test('şablonda ::before ile sayfa örtüsü yok', () => {
  assert.doesNotMatch(readFileSync(SABLON, 'utf8'), /\.slide::before/);
});
```

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/template.test.mjs`
Beklenen: FAIL, dosya yok.

- [ ] **Adım 3: Şablonu yaz**

İçerik kuralları:

- 9 örnek sayfa: kapak, rakam kutuları, iki kart, grafik (satır içi SVG, `<text>`), üç adım, açıklamalı ekran (küçük nötr `data:` PNG), karşılaştırma tablosu, rozetli "neden biz", kapanış + sınırlar.
- Örnek metinler nötrdür; marka adı yoktur. Rakamlar `ornek-kanit.md`'deki K1–K6'ya bağlıdır.
- `@page{size:1920px 1080px;margin:0}` kullanılır.
- Sol şerit `border-left: 12px solid var(--vurgu-dekor)` ile çizilir.
- Başta bir HTML yorumu yer alır: token'ların hangi komutla üretildiği ve bileşenlerin `references/components.md`'de anlatıldığı.
- `references/ornek-kanit.md`, A.8 biçiminde K1–K6 içerir ve altı köken türünün her birinden bir örnek taşır.

- [ ] **Adım 4: Geçtiğini gör**

Komut: `node --test tests/sunum/deck/template.test.mjs`
Beklenen: 3 test PASS (CI'da Ubuntu'da da; İnceleme Odağı 2).

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/assets plugins/feza-sunum/skills/deck/references/ornek-kanit.md tests/sunum/deck/template.test.mjs
git commit -m "Add deck component template that passes all deck checks"
```

---

### Görev 11: Referanslar (`references/`)

**Dosyalar (oluştur, `plugins/feza-sunum/skills/deck/references/`):**

| Dosya | Zorunlu bölümler |
|-------|------------------|
| `jury-discovery.md` | 1 Organizatör kuralları (süre, teslim biçimi, rubrik, marka kiti). 2 Marka rengi kaynak sırası: marka kiti > logo SVG renkleri > `<meta name="theme-color">` ve CSS değişkenleri. 3 `palette.mjs` kullanımı. 4 Font (lisanslıysa sistem yığını). 5 Sektör dili (düzenleyiciler, standartlar, sistem adları; Grid Up örneği). 6 Jürinin kendi rakamları (faaliyet / sürdürülebilirlik raporu, basın bülteni, halka açık şirketlerde KAP; kaynak + tarih). 7 Logo kuralı (marka kiti ya da izin; değiştirilmeden; yalnız kapak/kapanış; "Bu hukuki tavsiye değildir."). Web erişimi yoksa sorulacak tek soru. |
| `style-catalog.md` | Sabit katman kuralları; türetilen katman; 5 tarz tablosu (kanıt odaklı kurumsal [varsayılan], koyu teknik keynote, editoryal ızgara, cesur girişim, veri gazeteciliği); büyük kelime minimalizminin yalnız açılış/kapanışta kullanımı; `profil.json` → tarz eşleme kuralları; tarz sorusu şablonu (önizleme metinleri) |
| `palette.md` | A.6 tablosu; AA zorunlu, AAA bilgi; dekor/metin ayrımı (Grid Up örneği); CLI örnekleri |
| `narrative-skeletons.md` | A.9 iskeletleri ve sayfa kuralları; sınırlar sayfası şablonu; `DEMO_SCRIPT_<proje>.md` bölüm → sayfa eşlemesi; süre → sayfa sayısı |
| `evidence-ledger.md` | A.8 şeması ve etiketleri; "kaynağını göster ya da çıkar" kuralı; komut onayı akışı (liste biçimi: komut, ne ölçer, süre tahmini, yan etki); çalıştırma güvenliği (yalnız onaylı komut, 10 dk zaman aşımı, çıktı `.feza/deck/<zaman>/komut-N.log`); ekran görüntüsü (`shoot.mjs`, maske, "örnek veri" etiketi) |
| `components.md` | A.10 tablosu, her bileşenin HTML parçacığı, `data-rol` / `data-kanit` / `data-rakam-muaf` kullanımı |
| `charts.md` | Mesaj → grafik tablosu (FT Visual Vocabulary kategorilerinden kendi tablomuz; FT içeriği kopyalanmaz); kurallar: çubuk grafik sıfırdan başlar, doğrudan etiket, tek vurgu serisi, çok seride Okabe–Ito, `<text>` ≥ 36 px, `Intl.NumberFormat('tr-TR')`; SVG iskeleti |
| `verification.md` | Doğrulama sırası (A.11), S kodlarının düzeltme yolları, görsel öz-denetim soruları, revizyon turu kuralı |
| `deck-thresholds.md` | A.7 tablosu + ` ```json ` makine okunur blok (verify-deck `THRESHOLDS` ile birebir) |
| `research-basis.md` | Ek 1 tablosu (doğrulanmış kaynaklar, kanıt düzeyi) |

`ornek-kanit.md` Görev 10'da yazılmıştı.

- [ ] **Adım 1: Eşik eşitliği testini yaz** (`tests/sunum/deck/thresholds.test.mjs`)

```js
test('deck-thresholds.md json bloğu verify-deck THRESHOLDS ile aynı', () => {
  const md = readFileSync(THRESHOLDS_MD, 'utf8');
  const blok = md.slice(md.indexOf('```json') + 7, md.indexOf('```', md.indexOf('```json') + 7));
  assert.deepEqual(JSON.parse(blok), THRESHOLDS);
});
```

- [ ] **Adım 2: Başarısız olduğunu gör**

Komut: `node --test tests/sunum/deck/thresholds.test.mjs`
Beklenen: FAIL, dosya yok.

- [ ] **Adım 3: Dosyaları yaz**

Kararlar:

- Her dosya yalnız tablodaki bölümleri içerir. Dayanaklar bu belgenin A bölümü ve Ek 1'dir.
- Resmî ve teknik ton kullanılır; emoji yok.
- Dosyalar içinde birbirlerine `references/<ad>.md` biçiminde atıf yapılır.

- [ ] **Adım 4: Doğrula**

Komut: `node --test tests/sunum/deck/thresholds.test.mjs && python scripts/sync.py && python scripts/validate.py`
Beklenen: test PASS; validate 0 hata (atıf verilen her `references/` dosyası var, yasaklı terim yok).

- [ ] **Adım 5: Commit**

```bash
git add plugins/feza-sunum/skills/deck/references tests/sunum/deck/thresholds.test.mjs skills/deck
git commit -m "Add deck reference guides for jury, style, evidence and checks"
```

---

### Görev 12: `SKILL.md` gövdesi

**Dosyalar:**

- Değiştir: `plugins/feza-sunum/skills/deck/SKILL.md`

**Arayüzler:**

- Tüketir: Görev 3–11'deki betik CLI'ları ve referans adları (birebir).

- [ ] **Adım 1: Gövdeyi yaz** (`docs/skill-authoring.md` gövde yapısı, Türkçe)

| Bölüm | İçerik |
|-------|--------|
| Başlık + amaç | 2–3 cümle; `demo-script` ile ilişki (K3) |
| Tetikleyici | K2 + İngilizce: "build a presentation", "hackathon deck" |
| Adım 0 — Bağlamı Topla | A.4 satır 0; `references/input-discovery.md` |
| Adım 1 — Yarışma kartı | Soru tablosu (en fazla 3, tek `AskUserQuestion`); bilinenler sorulmaz |
| Adım 2 — Jüri keşfi ve palet | `references/jury-discovery.md`, `node scripts/palette.mjs --brand <hex> --css` |
| Adım 3 — Tarz | `references/style-catalog.md`; referans varsa `node scripts/profile.mjs <ref> --out .feza/deck/<zaman>/profil` ve PNG'lere bakış; 1 soru (önizlemeli) |
| Adım 4 — Kanıt defteri | `references/evidence-ledger.md`; komut listesi + onay (1 soru); `node scripts/shoot.mjs …`; `node scripts/ledger.mjs` |
| Adım 5 — İskelet | `references/narrative-skeletons.md` |
| Adım 6 — Üretim | `assets/deck-template.html`, `references/components.md`, `references/charts.md`, `references/palette.md` |
| Adım 7 — Doğrulama | `node scripts/verify-deck.mjs SUNUM_<proje>.html --kanit SUNUM_KANIT_<proje>.md`, `node scripts/render.mjs … --pdf … --png …`, görsel öz-denetim (`references/verification.md`); en fazla 2 tur; çıkış 2 olursa ne yapılacağı ("Otomatik kontrol çalışmadı" uyarısı + elle kontrol listesi) |
| Kalite Kapısı ve Teslim Formatı | `plugins/feza-toolkit/skills/demo-script/SKILL.md`'deki Türkçe metin uyarlanır; kriter seti "feza-sunum — Sunum" |
| Adım 8 — Yaz | Üç dosya, proje kökü; ara dosyalar `.feza/deck/` |
| Adım 9 — Rapor | 5 satır (A.4) |
| Sınırlar | Soru üst sınırı (3 + 1 + 1); onaysız komut yok; defterde olmayan rakam yok; PPTX yok; soru-cevap bankası yok; eşikler (`references/deck-thresholds.md`) gevşetilmez |

- [ ] **Adım 2: Doğrula**

Komutlar:

```bash
python scripts/sync.py
python scripts/validate.py
wc -l plugins/feza-sunum/skills/deck/SKILL.md
```

Beklenen: validate 0 hata, 0 uyarı (`script-refs` ve `references` kontrolleri her atfı bulur); satır sayısı < 500.

- [ ] **Adım 3: Commit**

```bash
git add plugins/feza-sunum/skills/deck/SKILL.md skills/deck
git commit -m "Write the deck skill workflow"
```

---

### Görev 13: CI

**Dosyalar:**

- Oluştur ya da değiştir: `.github/workflows/sunum.yml`. video oturumu oluşturduysa yalnız `deck` işi eklenir.

- [ ] **Adım 1: `deck` işini yaz**

Tetikleyiciler: `push` (`main`), `pull_request`; yollar `plugins/feza-sunum/**`, `tests/sunum/**`, `.github/workflows/sunum.yml`; `workflow_dispatch`. İş:

```yaml
  deck:
    name: deck tests
    runs-on: ubuntu-latest
    env:
      FEZA_SUNUM_CACHE: ${{ github.workspace }}/.cache/feza-sunum
      FEZA_SUNUM_NO_INSTALL: "1"
      FEZA_SUNUM_DECK_STRICT: "1"
      PLAYWRIGHT_BROWSERS_PATH: ${{ github.workspace }}/.cache/feza-sunum/ms-playwright
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
      - name: Install deck dependencies into the feza-sunum cache
        run: |
          set -euo pipefail
          mkdir -p "$FEZA_SUNUM_CACHE/node"
          printf '{"name":"feza-sunum-deps","private":true}' > "$FEZA_SUNUM_CACHE/node/package.json"
          npm install --prefix "$FEZA_SUNUM_CACHE/node" --no-save playwright@1.64.1 @axe-core/playwright@4.14.0 pdfjs-dist@6.4.299
          npx --prefix "$FEZA_SUNUM_CACHE/node" playwright install --with-deps chromium
      - name: Run deck tests
        run: node --test tests/sunum/deck/
```

- [ ] **Adım 2: Yerelde aynı komutu çalıştır**

Komut: `FEZA_SUNUM_DECK_STRICT=1 node --test tests/sunum/deck/`
Beklenen: tüm testler PASS, hiçbiri atlanmaz.

- [ ] **Adım 3: Commit**

```bash
git add .github/workflows/sunum.yml
git commit -m "Run deck tests in CI"
```

---

### Görev 14: Dokümantasyon, sayılar, sürüm

**Dosyalar (değiştir):**

| Dosya | Değişiklik |
|-------|------------|
| `README.md` | "Packages" tablosuna `feza-sunum` satırı (skill sayısı, odak: "Presentations for hackathons and juries: jury-specific, evidence-backed HTML and PDF decks from a project repository"); "Skills" altında `### feza-sunum` tablosu: komut, ne yaptığı, çıktı (`SUNUM_<project>.html`, `.pdf`, `SUNUM_KANIT_<project>.md`) |
| `README.tr.md` | Aynı iki değişiklik, Türkçe |
| `docs/architecture.md` | Packages tablosuna `feza-sunum` satırı; sync şemasındaki `plugin.json x 15` → paket sayısı × 3 |
| `docs/installation.md` | "five packages" → güncel paket sayısı; paket tablosuna satır; Claude Code kurulum listesine `/plugin install feza-sunum@feza`; "all 40 skills" → güncel skill sayısı |
| `plugins/feza-toolkit/skills/help/SKILL.md` | Skill/paket sayıları (satır 12 ve "Mevcut Skill Tablosu" başlığı); Paketler tablosuna satır; `### feza-sunum — Sunum` bölümü (komut, kısa açıklama, dayanak: "Assertion-evidence (Garner & Alley 2013), WCAG 2.2") |
| `.claude-plugin/marketplace.json`, `.cursor-plugin/marketplace.json`, `gemini-extension.json` | `description` içindeki skill sayısı ve "presentation" alanı |
| `plugins/feza-sunum/README.md` | Tam paket README: skill tablosu, kurulum (Claude Code, Codex, Cursor), "Dependencies" (A.13 sürümleri ve lisansları: Apache-2.0, MPL-2.0, Apache-2.0), önbellek konumu, `FEZA_SUNUM_NO_INSTALL`, çıktılar |
| `CHANGELOG.md` | `## [Unreleased]` → `### Added` altında İngilizce madde: `feza-sunum` paketi ve `deck` skill'inin özeti (girdi, tarz türetme, kanıt defteri, S1–S16 doğrulama, çıktılar) |
| `VERSION` | 2.3.0 ise 2.4.0 (A.13 kuralı) |

Sayılar, birleşme anındaki gerçek durumdan hesaplanır: `python -c "import scripts.validate as v; print(sum(map(len, v.PACKAGES.values())), len(v.PACKAGES))"` (repo kökünden).

- [ ] **Adım 1: Değişiklikleri yap**

`git grep -nE "\b40 (skill|documentation)|five packages|5 paket"` çıktısındaki her satır gözden geçirilir. `full-package` için "beş paket" ifadesi doğru kalır, çünkü full-package yalnız belge paketlerini çağırır.

- [ ] **Adım 2: Doğrula**

Komutlar:

```bash
python scripts/sync.py
python scripts/sync.py --check
python scripts/validate.py
npx --yes markdownlint-cli2@0.18.1 --config .markdownlint-cli2.yaml "*.md" "docs/**/*.md" "plugins/*/README.md"
```

Beklenen:

- sync, sürüm alanlarını ve README rozetlerini günceller.
- `--check` OK verir.
- validate 0 hata verir; çapraz bağlantı kontrolü artık eğik çizgili `feza-sunum:deck` komutunu geçerli sayar.
- markdownlint 0 hata verir.

- [ ] **Adım 3: Commit**

```bash
git add -A README.md README.tr.md docs plugins .claude-plugin .cursor-plugin gemini-extension.json CHANGELOG.md VERSION skills
git commit -m "Document the feza-sunum package and bump the minor version"
```

---

### Görev 15: Kabul

Bu görev kod üretmez. Skill'in gerçek kullanımda beklentiyi karşıladığını doğrular.

- [ ] **Adım 1: Temiz önbellekle kurulum**

Komutlar:

```bash
FEZA_SUNUM_CACHE=$(mktemp -d) FEZA_SUNUM_NO_INSTALL=1 node plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs tests/sunum/deck/fixtures/gecer.html; echo $?
FEZA_SUNUM_CACHE=$(mktemp -d) node plugins/feza-sunum/skills/deck/scripts/verify-deck.mjs tests/sunum/deck/fixtures/gecer.html --kanit tests/sunum/deck/fixtures/kanit-ornek.md; echo $?
```

Beklenen: İlk komut `2` döner ve "Otomatik kontrol çalışmadı: Playwright bulunamadı" anlamında açık bir mesaj verir. İkinci komut bağımlılıkları kurar ve `0` döner.

- [ ] **Adım 2: Grid Up ile uçtan uca deneme**

Grid Up projesinin bir kopyasında (`gridUp` klasörünün kendisi değil) yeni bir Claude Code oturumu açılır: `claude --plugin-dir <worktree>/plugins/feza-sunum`. Eğik çizgili `feza-sunum:deck` komutu çalıştırılır.

Cevaplar:

- Yarışma: sponsorlu hackathon, 10 dk.
- Jüri: ADM ve GDZ Elektrik Dağıtım (Aydem grubu).
- Teslim: PDF.

Kabul ölçütleri:

| # | Ölçüt |
|---|-------|
| 1 | Proje kökünde `SUNUM_<proje>.html`, `SUNUM_<proje>.pdf`, `SUNUM_KANIT_<proje>.md` var |
| 2 | `verify-deck` çıkış 0; S10 yalnız bilgi |
| 3 | Önerilen tarzda dekor rengi jürinin turuncusu; metin turuncusu AA'yı sağlıyor ve marka tonuna yakın (A.6) |
| 4 | Sunumdaki her rakam defterde; köken etiketleri görünür |
| 5 | Komutlar onaysız çalıştırılmadı; onay sorusu komut listesini gösterdi |
| 6 | Sınırlar sayfasındaki her sınırın cevabı ya da sonraki adımı var |
| 7 | Kullanıcı, sonucu `.claude/sunum/gridup-revize/karsilastirma.html` ile yan yana koyup onaylar |

- [ ] **Adım 3: Açık hackathon iskeleti**

Küçük bir açık kaynak repoda (örn. testleri olan bir CLI aracı) aynı komut "açık hackathon, 3 dk" cevabıyla çalıştırılır.
Beklenen: 3–6 sayfa; test sonuçları `olcum` kökeniyle defterde; `verify-deck` çıkış 0.

- [ ] **Adım 4: Birleştirme hazırlığı**

Komutlar:

```bash
python scripts/sync.py --check
python scripts/validate.py
node --test tests/sunum/deck/
```

Beklenen: hepsi hatasız. Ardından PR açılır; açıklamada A.13 koordinasyon tablosunun durumu yazılır (video'nun hangi dosyaları zaten değiştirdiği).

---

## Ek 1. Doğrulanmış araştırma dayanakları

Her satır birincil kaynakta doğrulandı (2026-10-16).

| Kural | Kaynak | Düzey |
|-------|--------|-------|
| İddia cümlesi başlık + görsel kanıt; daha iyi anlama (110 katılımcı, p < 0,001, d = 0,81), daha düşük algılanan bilişsel yük | Garner & Alley (2013), *Int. J. Engineering Education* 29(6):1564–1579, <http://www.writing.engr.psu.edu/ae_comprehension.pdf> | Deneysel |
| Gereksiz öğe çıkarma 23/23 d = 0,86; tekrar etmeme 16/16 d = 0,86; bitişiklik 22/22 d = 1,10; vurgulama 24/28 d = 0,41 | Mayer & Fiorella (2014), *Cambridge Handbook of Multimedia Learning* | Deneysel |
| Her sayfa ~3 saniyede kavranmalı; izleyici yoğun metni okurken dinleyemez | Duarte (2012), HBR, <https://hbr.org/2012/10/do-your-slides-pass-the-glance-test> | Uzman |
| Okunabilir en küçük metin ≥ ekran yüksekliğinin 1/50'si (asgari, ideal değil) | Presentation Guild, 8H kuralı, <https://presentationguild.org/how-big-big-enough-the-8h-rule-reveals-all/> | Uzman |
| Metin ≥ 4,5:1, büyük metin ≥ 3:1; AAA ≥ 7:1 / 4,5:1; büyük = ≥ 18 pt ya da ≥ 14 pt kalın | WCAG 2.2 SC 1.4.3, 1.4.6, <https://www.w3.org/WAI/WCAG22/Understanding/> | Standart |
| Çubuk grafik sıfırdan başlar; çizgi ve nokta grafikte şart değil | Datawrapper Academy, <https://www.datawrapper.de/academy/why-our-column-and-bar-charts-start-at-zero> | Uzman |
| Bozulmuş grafikler doğru açıklama metniyle bile yanlış okutur (N = 256) | Pandey vd. (2015), CHI, <https://doi.org/10.1145/2702123.2702608> | Deneysel |
| Algısal doğruluk sıralaması (konum > uzunluk > açı > alan) | Cleveland & McGill (1984); Heer & Bostock (2010), CHI, <https://doi.org/10.1145/1753326.1753357> | Deneysel |
| Okabe–Ito: `#E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00 #CC79A7 #000000` | R `palette.colors()`, <https://search.r-project.org/R/refmans/grDevices/html/palette.html> | Standart |
| Çürütmeli iki taraflı mesaj tek taraflıdan, o da çürütmesiz iki taraflıdan daha ikna edici (107 çalışma) | O'Keefe (1999), *Communication Yearbook* 22 | Deneysel (sıralama ikincil kaynaktan) |
| Kodla sayfa üretimi daha kaliteli ve düzenlenebilir | Ge vd. (2025), AutoPresent, CVPR 2025, <https://arxiv.org/abs/2501.00912> | Deneysel |
| HTML temsil çıkarılınca düzenleme başarısı %95,0 → %74,6; model yargıcı insanla Pearson ort. 0,71 | Zheng vd., PPTAgent, <https://arxiv.org/abs/2501.03936> | Deneysel |
| Otomatik sistemlerde içerik doğruluğu ve sadakati en zayıf boyut | PresentBench, <https://presentbench.github.io/> | Deneysel |
| MLH: sunum teşvik edilmez, ürün puanlanır; demo videosu ≤ 2 dk; jüri proje başına 4 dk | MLH kuralları ve Judging Plan, <https://github.com/MLH/mlh-policies/blob/main/standard-hackathon-rules.md> | Resmi |
| Slidev/Marp varsayılan PPTX'i sayfaları resim olarak gömer | <https://sli.dev/guide/exporting.html>, <https://github.com/marp-team/marp-cli> | Resmi |
| `oklch()` geniş destekli (Mayıs 2023'ten beri); `theme-color` Baseline değil | MDN | Resmi |
