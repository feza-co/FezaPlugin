---
name: deck
description: >
  Hackathon ve jüri sunumu üretir: proje reposundan ve dokümanlardan kanıt toplar, jüriden (marka rengi, sektör dili,
  jürinin kendi rakamları) tarz türetir, okunurluk ve erişilebilirlik eşiklerine uyan tek dosya HTML ve PDF sunum ile
  kanıt defterini (SUNUM_KANIT_<proje>.md) yazar; DEMO_SCRIPT_<proje>.md varsa akışı oradan alır.
  Tetikleyici: "sunum hazırla", "sunumhazirla", "deck", "pitch deck", "hackathon sunumu", "/feza-sunum:deck".
allowed-tools: Read, Write, Edit, Glob, Grep, Bash, AskUserQuestion, WebSearch, WebFetch
---

# Deck — Hackathon ve Jüri Sunumu

Proje reposundan jüriye özel, kanıtlı ve kendi kendini doğrulayan bir sunum üretir: tek dosya HTML (`SUNUM_<proje>.html`), ondan basılan PDF (`SUNUM_<proje>.pdf`) ve her rakamın kaynağını tutan kanıt dosyası (`SUNUM_KANIT_<proje>.md`). Tarz tek bir kalıba bağlı değildir; renk, sektör dili ve açılış rakamları jüriden türetilir, her sayfa okunurluk ve erişilebilirlik eşiklerinden (S1–S16) geçer.

`/feza-toolkit:demo-script` ile ilişki: o skill'in çıktısı `DEMO_SCRIPT_<proje>.md` varsa akış, bölüm süreleri ve canlı demonun yeri oradan okunur. Deck bu dosyayı yeniden üretmez ve değiştirmez; soru-cevap bankası yazmaz.

## Tetikleyici

- "sunum hazırla", "sunumhazirla"
- "deck", "pitch deck", "hackathon sunumu"
- "build a presentation", "hackathon deck"
- "/feza-sunum:deck"

## Adım 0 — Bağlamı Topla

Bu adımda soru sorulmaz ve projenin hiçbir komutu çalıştırılmaz. Dosyalar okunur; yalnız skill'in kendi işleri (`deps.mjs`, ara klasörün oluşturulması) ve 0.1'deki salt okuma komutları çalışır.

### 0.1 Skill klasörü ve çalışma dizini

| Konu | Kural |
|------|-------|
| Skill klasörü | Bu `SKILL.md` dosyasının bulunduğu klasördür; `scripts/`, `assets/` ve `references/` bu klasöre göredir. Klasörün yolu çağrıda verilmediyse Glob ile `**/deck/scripts/verify-deck.mjs` aranır; arama kökleri sırayla proje kökündeki `.claude/` ve `.agents/`, ardından ev dizinindeki `.claude/plugins`, `.claude/skills`, `.agents/skills`, `.cursor`, `.gemini/extensions` ve `.copilot/skills` klasörleridir. Eşleşen dosyanın `scripts/` klasörünü içeren klasör, `assets/deck-template.html` dosyasını da içeriyorsa skill klasörüdür. |
| Çalışma dizini | Proje köküdür. Bütün komutlar burada çalışır; `SUNUM_<proje>.*` ve `.feza/deck/<zaman>/` yolları proje köküne göre yazılır. |
| Komut yazımı | Bu belgede komutlar `node scripts/<betik>.mjs …` biçiminde kısaltılır. Çalıştırırken `scripts/` yerine skill klasörünün mutlak yolu tırnak içinde yazılır: `node "<skill-klasörü>/scripts/verify-deck.mjs" SUNUM_<proje>.html --kanit SUNUM_KANIT_<proje>.md`. Yollar boşluk ve Türkçe karakter içerebilir. Adım 4'teki onay listesi kısaltmayı değil, çalıştırılacak tam metni (tırnaklı mutlak yol dahil) gösterir. |
| Zaman aşımı | `deps.mjs --install` ve Chromium açan betikler (`profile.mjs`, `shoot.mjs`, `verify-deck.mjs`, `render.mjs`) 600000 ms zaman aşımıyla çalıştırılır. Araç eksikse bu betiklerin ilk çağrısı önce npm paketlerini ve Chromium'u indirir; bu birkaç dakika sürebilir. |
| Salt okuma komutları | Onay gerektirmez, her adımda çalışabilir: `date`, `git rev-parse`, `git log`, okunan dosyalar için `stat`, sürüm sorgusu (`node --version`, `python --version`). Projenin kodunu çalıştıran ya da projede dosya yazan her komut (test, benchmark, sunucu, proje kurulumu, proje betiği) yalnız Adım 4'teki onay listesiyle çalışır. |
| Şablon ve betikler | `assets/deck-template.html` skill klasöründen okunur. Betikler ve şablon projeye kopyalanmaz; projeye bağımlılık (`node_modules`, `package.json` değişikliği) eklenmez. |
| Bağımlılıklar | Betikler `playwright` 1.64.1 (Apache-2.0), `@axe-core/playwright` 4.14.0 (MPL-2.0) ve `pdfjs-dist` 6.4.299'u (Apache-2.0) proje klasörüne değil, önbelleğe kurar. Önbellek kökü `FEZA_SUNUM_CACHE`; yoksa Windows `%LOCALAPPDATA%\feza-sunum`, macOS `~/Library/Caches/feza-sunum`, Linux `${XDG_CACHE_HOME:-~/.cache}/feza-sunum`. npm paketleri `<kök>/node/`, tarayıcılar `<kök>/ms-playwright/` altındadır. `FEZA_SUNUM_NO_INSTALL=1` ise kurulum denenmez. |

### 0.2 Ortak değerler

| Değer | Kural |
|-------|-------|
| `<proje>` | `references/output-conventions.md` "Dosya Adlandırma": `package.json` / `pyproject.toml` / `Cargo.toml` `name` alanı → `BRIEF.md` ilk başlığı → klasör adı; kebab-case, Türkçe karakter sadeleştirilir. |
| `<zaman>` | Adım 0'da bir kez alınan yerel saat, `YYYYMMDD-HHMMSS` (`date +%Y%m%d-%H%M%S`; PowerShell'de `Get-Date -Format yyyyMMdd-HHmmss`). Oturum boyunca değişmez. Değer alınınca klasör `mkdir -p ".feza/deck/<zaman>"` ile oluşturulur; bu skill'in işidir, proje komutu değildir. Bütün ara dosyalar (`report.json`, `sayfa-NN.png`, ekran görüntüleri, `profil/`, `komut-N.log`) bu klasöre yazılır; klasör teslim değildir. |
| Dil | `references/input-discovery.md` Adım E; `<html lang>` sunumun dilidir (`tr` ya da `en`). Her dilde birebir kalanlar: `## 2 Kanıt Defteri` başlığı (çevrilmez, parantezli karşılık eklenmez; `ledger.mjs` başka başlığı bulmaz), `json` alan adları, `koken` ve `kaynak_turu` değerleri ve `deger` alanının `tr-TR` sayı biçimi. İngilizce sunumda sayfadaki rakam aynı değerin `Intl.NumberFormat('en-US')` biçimidir (`172.5`) ve köken etiketleri şöyle yazılır: `olcum` "▸ measured · {tarih}", `test-senaryosu` "▸ in our test scenario", `simulasyon` "▸ simulation", `tasarim-hedefi` "▸ design target", `tahmin` "▸ rough estimate", `dis-kaynak` "Source: {yol_veya_komut}, {tarih}". |

### 0.3 Okunacaklar

Okuma sırası `references/input-discovery.md` Adım A–B'dir. Deck'in ana girdisi proje reposudur.

| # | Kaynak | Ne alınır |
|--:|--------|-----------|
| 1 | README, `docs/`, `BRIEF.md` ve diğer brief dosyaları | Projenin tek cümlesi, problem, kullanıcı, mimari, belgelenmiş rakamlar |
| 2 | `package.json`, `pyproject.toml`, `Cargo.toml`, Makefile, CI iş akışları | Proje adı; çalıştırma, test ve benchmark komutları (Adım 4 için aday; çalıştırılmaz) |
| 3 | Test ve benchmark betikleri, kayıtlı raporlar (coverage, benchmark çıktısı, CI kaydı) | Rakam adayları ve kaynak dosyaları |
| 4 | Repodaki ekran görüntüleri ve görseller | `.ekran` adayları; kişisel veri içerenler kullanılmaz |
| 5 | FezaPlugin çıktıları (`SCOPE_*.md`, `SRS_*.md`, `PERSONAS_*.md`, `TEST_PLAN_*.md`, `ESTIMATES_*.md`, `RISK_REGISTER_*.md` vb.) | Problem, persona, sınır ve risk; bu dosyalardaki rakamlar yalnız adaydır, gösterdikleri kaynaktan doğrulanır |
| 6 | `DEMO_SCRIPT_<proje>.md` | Bölüm süreleri, canlı demonun yeri, "Soyle" ve "Kanit" satırları (`references/narrative-skeletons.md` Bölüm 4) |
| 7 | Şartname, puanlama tablosu, yarışma duyurusu, referans sunum (PDF ya da HTML) | Yarışma kartı (Adım 1), rubrik (Adım 2), tarz profili (Adım 3) |
| 8 | Önceki `SUNUM_KANIT_<proje>.md` | Defter kayıtları aday olarak okunur; her kayıt kaynağından yeniden doğrulanır |

Kurallar:

- `references/input-discovery.md` Adım C'deki brief sorusu sorulmaz; projeyi anlatan metin yoksa Adım 1'deki kural uygulanır.
- Dokümanlarda bulunan her rakam not edilir: değer, birim, dosya yolu, tarih. Defter Adım 4'te kurulur.
- Doğrulama araçlarının durumu `node scripts/deps.mjs --check` ile okunur. Bu komut kurulum yapmaz. Çıkış kodu yalnız üç npm paketine bakar (0 hazır, 2 eksik); Chromium `Tarayıcılar (bilgi)` satırında yalnız bilgi olarak yazılır ve çıkış kodunu değiştirmez.
- Çıkış 2 ise ya da `Tarayıcılar (bilgi)` satırı `yok` gösteriyorsa ve `FEZA_SUNUM_NO_INSTALL=1` tanımlı değilse kullanıcıya tek satırla bildirilir (doğrulama araçları önbelleğe kuruluyor, birkaç dakika sürebilir) ve `node scripts/deps.mjs --install` 600000 ms zaman aşımıyla bir kez çalıştırılır. Kurulum başarısız olur ya da zaman aşımına uğrarsa akış sürer; araç gerektiren adımda Adım 7'deki çıkış 2 yolu izlenir. Değişken tanımlıysa kurulum denenmez ve eksik araçta aynı yol izlenir.

## Adım 1 — Yarışma kartı

Yarışma kartı beş alandır. Dosyadan okunabilen alan sorulmaz. Bilinmeyen alanlardan önceliği en yüksek en fazla 3'ü tek `AskUserQuestion` çağrısında sorulur (tek seçimli, önerilen seçenek ilk sırada). Bütün alanlar biliniyorsa soru sorulmaz.

| Öncelik | Alan | Soru (yalnız bilinmiyorsa) | Seçenekler | Cevap yoksa ya da "Skip" |
|--------:|------|----------------------------|------------|--------------------------|
| 1 | Yarışma tipi | "Sunum hangi tür yarışma için?" | Sponsorlu / kurumsal hackathon · Açık hackathon (MLH / Devpost) · Demo day / girişim | Varsayım: sponsorlu / kurumsal |
| 2 | Süre | "Sahnede toplam kaç dakikan var? Canlı demo ve soru-cevap bu sürenin içindeyse Other ile belirt." | 4 dk · 6 dk · 10 dk · 15 dk | `DEMO_SCRIPT_<proje>.md` süresi; o da yoksa Varsayım: 10 dk |
| 3 | Jüri ya da sponsor | "Jüri ya da sponsor kurum hangisi? Şartname ya da puanlama tablosu varsa yolunu ya da adresini de yaz." | Kurumu yazacağım (Other ile ad ve şartname) · Jüri belirsiz | Jüri belirsiz: tarz jüri bileşimi olmadan önerilir; renk Adım 2'deki kurala göre alınır |
| — | Şartname ya da puanlama tablosu | Ayrı sorulmaz; repodan ve 3. sorunun cevabından okunur | — | Ana sayfalar sponsor problemine bağlanır; rubrik yoksa "Bilinen Boşluklar" |
| — | Teslim biçimi | Ayrı sorulmaz; şartnameden okunur | — | Varsayım: PDF (HTML her zaman üretilir). Yalnız PPTX kabul ediliyorsa PDF teslimi önerilir ve durum "Bilinen Boşluklar"a yazılır |

Kurallar:

- Kartta 3'ten az bilinmeyen alan varsa ve repoda projeyi anlatan metin yoksa, boş kalan soru hakkıyla "Projeyi tek cümleyle anlatır mısın?" sorulur. Hak kalmazsa proje cümlesi koddan çıkarılır ve `Varsayım:` etiketiyle yazılır.
- Varsayım kullanılan her alan kanıt dosyasında `Varsayım:` etiketi taşır.
- Cevapta verilen referans sunum ve şartname Adım 2 ve 3'te kullanılır.
- Kart, `SUNUM_KANIT_<proje>.md` Bölüm 1'e (Sunum özeti) yazılır.

## Adım 2 — Jüri keşfi ve palet

`references/jury-discovery.md` bölüm sırasıyla uygulanır; web araması `WebSearch` ve `WebFetch` ile yapılır. Her bulgu jüri kartına (`SUNUM_KANIT_<proje>.md` Bölüm 4) `Alan | Değer | Kaynak | Tarih` satırı olarak yazılır. Kaynağı ve tarihi olmayan bulgu sunumda kullanılmaz.

| Sıra | İş | Çıktı |
|-----:|----|-------|
| 1 | Organizatör kuralları: süre, teslim biçimi, rubrik, sponsor problemi, jüri bileşimi, marka kiti | Kart doğrulanır. Belge kullanıcının cevabıyla çelişirse cevap uygulanır ve çelişki karta not edilir. Rubrik maddeleri Adım 5 için listelenir. |
| 2 | Marka rengi: resmî marka kiti > logo SVG renkleri > `<meta name="theme-color">` ve rol adı taşıyan CSS değişkenleri | Hex değeri, kaynak, erişim tarihi |
| 3 | Palet: `node scripts/palette.mjs --brand "<hex>" --css` | Tek satır `:root{…}` (8 token); Adım 6'da şablonun `:root` satırının yerine konur |
| 4 | Kontrast kaydı: `node scripts/palette.mjs --brand "<hex>"` | JSON `contrast`: `vurgu-metin/zemin` ≥ 4,5:1; `vurgu-dekor/zemin` yalnız bilgi |
| 5 | Font | Sistem font yığını; lisanslı marka fontu yalnız adıyla karta yazılır, indirilmez ve gömülmez |
| 6 | Sektör dili: düzenleyiciler, standartlar, sistem adları, performans göstergeleri | Terim ve kaynağı; projede gerçekten kullanılmayan terim sunuma girmez |
| 7 | Jürinin kendi rakamları: faaliyet ve sürdürülebilirlik raporu, basın bülteni, halka açık şirkette KAP | `dis-kaynak` kayıt adayları: yayın adı ve sayfası ya da URL, yayın tarihi |
| 8 | Logo | Yalnız marka kiti ya da kullanıcının bildirdiği izin varsa; değiştirilmeden, yalnız kapak ve kapanışta |

Kurallar:

- Hex değeri kabukta tırnakla yazılır (`#` yorum başlatabilir). `palette.mjs` çıkış 2, geçersiz hex ya da hatalı argümandır.
- Marka rengi dekorda aynen kalır. Metin tonu `palette.mjs`'in verdiği `vurgu-metin` değeridir ve elle daha fazla koyulaştırılmaz; AAA için koyulaştırma yapılmaz (`references/palette.md`).
- Jüri belirsizse renk projenin kendi CSS değişkenlerinden ya da `theme-color` etiketinden alınır ve karta "renk jüriden türetilemedi" notu düşülür.
- Marka rengi sorusu (`references/jury-discovery.md` sonundaki tek soru) yalnız web erişimi yoksa ya da renk kaynaklarının hiçbiri sonuç vermezse sorulur.
- Web erişimi yoksa sektör dili ve jüri rakamları yalnız yerel belgelerden toplanır; bulunamayanlar "Bilinen Boşluklar"a yazılır.

## Adım 3 — Tarz

`references/style-catalog.md` uygulanır. Sabit katman (tuval, eşikler, font, kontrast, kanıt kuralları) hiçbir tarzda değişmez; tarz yalnız türetilen katmanı (zemin, yerleşim, bileşen ağırlığı) belirler.

| Durum | İş |
|-------|----|
| Referans sunum var (PDF ya da HTML) | `node scripts/profile.mjs "<ref>" --out .feza/deck/<zaman>/profil` çalıştırılır; `profil.json` ve `sayfa-NN.png` üretilir. Görüntüler Read ile okunur (grafik payı, ızgara, zemin). Öneri, `references/style-catalog.md` içindeki `profil.json` → tarz eşleme tablosundan gelir. Referansın küçük yazısı ve yoğunluğu kopyalanmaz. |
| Referans PPTX, Keynote ya da ODP | Doğrudan okunmaz (çıkış 2). Tarz jüriden önerilir; tarz sorusunun metnine "Referansı PDF olarak dışa aktarırsan stil profili çıkarılır" notu eklenir. |
| `profile.mjs` çıkış 2 (araç yok, bozuk ya da şifreli PDF) | Tarz yalnız jüriden önerilir. |
| Referans yok | Öneri jüri bileşiminden gelir; jüri belirsizse kanıt odaklı kurumsal tarz önerilir. |

Kurallar:

- Tarzların önerilme koşulları defterdeki kayıtlara bakar. Defter Adım 4'te kurulduğu için bu adımda Adım 0'da dokümanlardan toplanan rakam adayları kullanılır.
- Koyu teknik keynote yalnız teslim basılı değilse ve `node scripts/palette.mjs --brand "<hex>" --bg "#0f1720"` çıktısında `contrast["vurgu-dekor/zemin"]` ≥ 4,5:1 ise önerilir. Koyu zemin token'ları `references/style-catalog.md` tablosundan elle yazılır; son söz S9'undur.

Soru (1, önizlemeli): tarz, referans profili olsa bile her seferinde tek `AskUserQuestion` çağrısında tek soruyla sorulur (`references/style-catalog.md` "Tarz sorusu şablonu").

| Parça | İçerik |
|-------|--------|
| Soru | "Sunum hangi tarzda olsun? Renkler <kurum> rengi <hex> üzerinden türetildi." |
| Header | "Tarz" |
| Seçenekler | Önerilen tarz ilk sırada, etiketi "(önerilen)" ile biter; ardından önerilme koşulunu sağlayan 1–2 alternatif |
| `description` | Tarzın bu jüriye neden uyduğu ve riski, tek cümle |
| `preview` | Katalogdaki önizleme metni; `<…>` ile gösterilen yerler bu sunumun içeriğiyle doldurulur (ilk içerik sayfasının başlığı, bir rakam adayı ve köken etiketi, palet token'ları). Araç önizlemeyi desteklemiyorsa ilk satırı `description` sonuna eklenir. |
| Other | Kullanıcının kendi tarifi yalnız türetilen katmanı değiştirir |

Cevap, tarz kararı olarak kanıt dosyasının Bölüm 1'ine yazılır.

## Adım 4 — Kanıt defteri

`references/evidence-ledger.md` uygulanır. Temel kural: kaynağını göster ya da çıkar. Sunumda defterde karşılığı olmayan rakam bulunmaz.

Defter, proje kökündeki `SUNUM_KANIT_<proje>.md` çalışma sürümünün `## 2 Kanıt Defteri` bölümüdür: önce okur tablosu, ardından bölümün ilk `json` kod bloğu (kayıt dizisi). Alanlar `id` (`^K[0-9]+$`, tekil), `iddia`, `deger` (Türkçe sayı biçiminde metin), `birim`, `koken`, `kaynak_turu`, `yol_veya_komut`, `tarih` (`YYYY-MM-DD`), `commit`, `ortam`, `not`; zorunluluk ve köken değerleri `references/evidence-ledger.md` Bölüm 1–2'de, altı kökenli tam örnek `references/ornek-kanit.md` dosyasındadır.

| Sıra | İş |
|-----:|----|
| 1 | Dokümanlardaki rakamlar defterlenir: `kaynak_turu: dosya`, `yol_veya_komut` repo kökünden göreli yol, `tarih` dosyanın tarihi (`git log -1 --format=%cs -- <dosya>`; sonuç boşsa ya da dosya commit edilmemiş değişiklik taşıyorsa `stat` ile değişiklik günü). Jüri rakamları `dis-kaynak` kaydıdır (Adım 2). `DEMO_SCRIPT_<proje>.md` ya da başka bir metindeki rakam kendi başına kanıt değildir; gösterdiği dosyadan ya da komuttan doğrulanır. |
| 2 | Eksikler çıkarılır: yarışma tipine göre iskeletin (`references/narrative-skeletons.md`) kanıt sayfalarında rakamı olmayan iddialar. Ayrıntılı sayfa planı Adım 5'te kurulur. |
| 3 | Komut listesi yalnız projenin belgelediği komutlardan kurulur: README, Makefile, `package.json` betikleri, `pyproject.toml`, CI iş akışı. Komut uydurulmaz; belgelenmiş komut yoksa eksik "Bilinen Boşluklar"a yazılır. Ekran görüntüsü satırları ve ekran için uygulamayı açan sunucu komutu da listeye girer. `commit` ve `ortam` alanları 0.1'deki salt okuma komutlarıyla onaysız doldurulur; bu komutlar listeye girmez. |
| 4 | Liste gösterilir ve tek `AskUserQuestion` ile onay alınır. |
| 5 | Yalnız onaylanan komutlar çalıştırılır; sonuçlar defterlenir. |
| 6 | Onaylanmayan ya da sonuç vermeyen komutun rakamı sunuma girmez; eksik "Bilinen Boşluklar"a yazılır. |

Liste biçimi:

| N | Komut | Ne ölçer | Süre tahmini | Yan etki |
|--:|-------|----------|--------------|----------|
| 1 | `<projenin belgelenmiş test komutu>` | Geçen test sayısı (X/Y) | README ya da CI kaydından | Yazdığı klasörler, açtığı port, ağ erişimi; bilinmiyorsa "bilinmiyor" |
| 2 | `<projenin belgelenmiş çalıştırma komutu>` (arka planda) | Ekran görüntüsü için uygulamayı açar | — | Port açar; görüntüler alınınca, en geç 10 dakikada durdurulur |
| 3 | `node "<skill-klasörü>/scripts/shoot.mjs" <url> --out .feza/deck/<zaman>/ekran-1.png --viewport 1140x780 --mask "<css>"` | Ana ekranın görüntüsü | < 1 dk | PNG yazar; maske kişisel veriyi kapatır |

`N`, komutun log dosyasının numarasıdır. Komut sütunu çalıştırılacak tam metindir: `<skill-klasörü>` yerine mutlak yol yazılır, kısaltma kullanılmaz. Çalışma dizini proje kökü değilse komut sütununda belirtilir. On dakikayı aşması beklenen komut yerine daha dar bir sürümü (tek senaryo, tek test dosyası) önerilir.

Onay sorusu: "Kanıt için bu komutları çalıştırayım mı? Yalnız bazılarını çalıştırmak için Other ile numaraları yaz (ör. `1,3`)." Seçenekler "Hepsini çalıştır" ve "Hiçbirini çalıştırma"dır. Eksik yoksa soru sorulmaz. Onaydan sonra listeye komut eklenmez; sonradan gereken rakam sunuma girmez ve "Bilinen Boşluklar"a yazılır.

Çalıştırma güvenliği:

| Kural | Uygulama |
|-------|----------|
| Yalnız onaylı komut | Listedeki metin birebir çalıştırılır; argüman, dizin ve sıra değişmez. Eklenen tek şey çıktı yönlendirmesidir: `<komut> > .feza/deck/<zaman>/komut-N.log 2>&1` (klasör Adım 0'da oluşturuldu). Tek istisna `shoot.mjs` maskeleridir: eşleşmeyen `--mask` seçicisi düzeltilir ya da yeni `--mask` eklenir; maske yalnız içerik gizlediği için yeni onay gerekmez. |
| 10 dk zaman aşımı | Komut başına 600000 ms. Aşılırsa süreç durdurulur, rakam alınmaz, durum log'a ve "Bilinen Boşluklar"a yazılır. Sunucu komutu arka planda başlatılır, görüntüler alınınca ve en geç 10 dakikada durdurulur. |
| Sıfırdan farklı çıkış | Rakam yalnız çıktıda açıkça yazıyorsa alınır (ör. "12 passed, 2 failed" → 12/14); başarısızlık sayfada gizlenmez. |
| Defter kaydı | `kaynak_turu: komut`, `yol_veya_komut` onaylanan komut, `tarih` çalıştırma günü; `commit` ve `ortam` doldurulur, `not` log dosyasını anar. |
| Gizli bilgi | Log'dan yalnız rakam ve sayım alınır; parola, token ve kişisel veri deftere, sunuma ve notlara girmez. |

Ekran görüntüsü (`references/evidence-ledger.md` Bölüm 6):

```bash
node scripts/shoot.mjs <url> --out .feza/deck/<zaman>/ekran-N.png --viewport 1140x780 --mask "<css>" [--selector "<css>"] [--wait <ms>] [--full]
```

- `.ekran` bileşeni için `--viewport 1140x780` verilir (görsel oranı 760 × 520). `--mask` birden çok kez verilebilir; `--full` ile `--selector` birlikte verilemez.
- Ekran örnek veriyle (seed, fixture, kurgusal kayıt) açılır. Kişisel veri gösteren her öğe `--mask` ile kapatılır. Eşleşmeyen maske çıkış 2'dir ve maskesiz görüntü yazılmaz; seçici düzeltilir ve görüntü yeniden alınır (onaylı komuttaki tek izinli değişiklik, yukarıdaki istisna).
- PNG Read ile okunur. Maskelenmemiş kişisel veri görülürse onaylı komuta yeni `--mask` eklenir ve görüntü yeniden alınır.
- Çıkış 2 (adrese ulaşılamadı, seçici bulunamadı, Chromium yok): repodaki mevcut ekran görüntüleri kişisel veri içermiyorsa kullanılır; uygun görüntü yoksa ekran sayfası eke iner ya da çıkarılır ve eksik "Bilinen Boşluklar"a yazılır.

Defter yazıldıktan sonra doğrulanır: `node scripts/ledger.mjs SUNUM_KANIT_<proje>.md`. Çıkış 0 geçerli; 1 kural ihlali (her hata `Kayıt N (Kx): …`), kayıtlar düzeltilir; 2 dosya, başlık ya da `json` bloğu yok ya da JSON bozuk, konum ve JSON düzeltilir.

## Adım 5 — İskelet

`references/narrative-skeletons.md` uygulanır.

| Konu | Kural |
|------|-------|
| İskelet | Sponsorlu / kurumsal hackathon 8–12 ana sayfa + ek; açık hackathon 3–6; demo day / girişim 10–12 (yalnız kullanıcı açıkça isterse) |
| Sayfa sayısı | Sahnede yaklaşık 1 sayfa/dakika. Toplam süreden canlı demo ve soru-cevap düşülür, sonuç iskeletin aralığına çekilir; kısaltma sırası Bölüm 5'tedir. Ekler sayılmaz. Açık hackathonda MLH kuralı: demo videosu ≤ 2 dk, jüri proje başına 4 dk. |
| `DEMO_SCRIPT_<proje>.md` | Bölüm → sayfa eşlemesi (Bölüm 4). Sayfa sırası iskeletten; içerik ipucu, süre ve canlı demonun yeri DEMO_SCRIPT'ten gelir. "Soyle" satırları `aside.notes` öğesine ve konuşma notlarına alınır. Soru-cevap bankası sunuma taşınmaz; yalnız eklerdeki yedek soru sayfalarını seçmek için kullanılır. |
| Sayfa kuralları | Başlık bir iddia cümlesidir (≤ 2 satır); her sayfa tek mesaj ve görsel kanıt taşır; rakamın yanında köken etiketi bulunur; çıkarılan ayrıntı notlara gider. |
| Sınırlar sayfası | Her satır: sınır → neden → cevap ya da sonraki adım. Sayfa başına en çok 3 sınır; fazlası ikinci sayfaya, tam liste kanıt dosyası Bölüm 3'e. Yeri iskelete göre (sponsorluda eklerin ilk sayfası). |
| Jüri bağı | Her ana sayfa bir rubrik maddesine ya da sponsor problemine bağlanır; eşleme kanıt dosyası Bölüm 4'e yazılır. |

Çıktı, sayfa planıdır (bellekte tutulur; içeriği kanıt dosyasının Bölüm 1, 4 ve 6'sına geçer):

| No | Sayfa türü | İddia başlığı (≤ 2 satır) | Görsel kanıt (bileşen) | Kanıt (K) | Rubrik maddesi ya da sponsor problemi | Süre |
|---:|------------|---------------------------|------------------------|-----------|---------------------------------------|------|

## Adım 6 — Üretim

Sunum `assets/deck-template.html` şablonundan tek dosya HTML olarak kurulur. Bileşenler ve `data-rol` / `data-kanit` / `data-rakam-muaf` kullanımı `references/components.md`, grafikler `references/charts.md`, renk token'ları `references/palette.md` dosyasındadır.

| Sıra | İş |
|-----:|----|
| 1 | Şablon skill klasöründen okunur ve proje köküne `SUNUM_<proje>.html` olarak yazılır. Şablonun açıklama yorumu ve dokuz örnek sayfası kaldırılır; örnek rakamlar (`references/ornek-kanit.md`, K1–K6) projenin defterine girmez. |
| 2 | `:root` satırı Adım 2'deki `--css` çıktısıyla (koyu tarzda elle yazılan token'larla) değiştirilir. `<title>` sunumun adı, `<html lang>` sunumun dili olur. |
| 3 | Her sayfa Adım 5'teki plana göre bileşenlerden kurulur. Bileşen sınıflarının boyutları satır içi `font-size` ile ezilmez; tarz boyutu büyütebilir, küçültemez. |
| 4 | Görseller gömülür (aşağıda). |
| 5 | Kanıt dosyasının çalışma sürümü aşağıdaki iskeletle tamamlanır. |

Sayfa kuralları:

| Kural | Uygulama |
|-------|----------|
| Başlık | `.h1` iddia cümlesidir, konu adı değil; en çok 2 satır. Segoe UI olmayan makinede yedek font daha geniştir; satır sonunda pay bırakılır. |
| Tek mesaj | Her sayfa tek mesaj ve bir görsel kanıt taşır: rakam kutusu, grafik, ekran, adım dizisi ya da tablo. |
| Kelime | Sayfa başına ≤ 60 (`aside.notes` hariç). Çıkarılan ayrıntı `aside.notes` öğesine ve kanıt dosyası Bölüm 6'ya gider. |
| Rakam | Her rakam, defter kimliğini taşıyan en küçük kapsayıcıdadır (`data-kanit="K3"`, birden çok kimlik için `K3,K4`) ve yanında `.ev` köken etiketi bulunur (kalıplar `references/evidence-ledger.md` Bölüm 2). Değer defterdeki `deger` ve `birim` ile aynı yazılır (`Intl.NumberFormat('tr-TR')`; İngilizce sunumda biçim ve köken etiketi 0.2 "Dil" satırındadır). |
| Muaf | `data-rakam-muaf` yalnız sayfa numarası, kaynak satırı ve rakam içeren ad (`IEC 104`, `Python 3.11`) içindir; bir iddiayı defterden kaçırmak için kullanılmaz. |
| Renk | Yalnız palet token'ları; metinde `--vurgu-dekor` kullanılmaz. Çok serili grafikte Okabe–Ito (`references/charts.md`). |
| Büyük harf | Kaynakta elle yazılır (Türkçe "İ" ve "I" doğru); `text-transform` kullanılmaz. |
| Grafik | Satır içi SVG; gerçek `<text>`, ekranda ≥ 36 px; çubuk sıfırdan başlar; doğrudan etiket; tek vurgu serisi `--vurgu-metin`; `<svg role="img">` ilk çocuk olarak `<title>` taşır. |
| Ekran | `.ekran` + `.cap` "Arayüzden görüntü · örnek veri"; her `<img>` kanıtı anlatan `alt` taşır. |
| Okuma sırası | DOM: üst etiket → başlık → içerik → köken etiketi → kaynak → altbilgi → notlar. |
| Motif ve logo | `.motif` kapakta ve kapanışta aynıdır; logo yalnız Adım 2'deki kurala göre, `<img>` ve `data:` URI ile. |
| Tek dosya | Dış ya da göreli kaynak, web fontu ve gizli `.slide` yoktur; animasyon ve sayfa geçiş efekti kullanılmaz. |

Görsel gömme: base64 metni sohbete yazdırılmaz. Görsel önce yer tutucuyla yazılır (`<img src="{{ekran-1}}" alt="…">`; gömülmeden kalırsa S14 yakalar), metin son hâlini aldıktan sonra dosyada değiştirilir:

```bash
node -e "const f=require('fs'),[h,y,p]=process.argv.slice(1);f.writeFileSync(h,f.readFileSync(h,'utf8').split(y).join('data:image/png;base64,'+f.readFileSync(p).toString('base64')))" SUNUM_<proje>.html "{{ekran-1}}" .feza/deck/<zaman>/ekran-1.png
```

Kanıt dosyası iskeleti (`references/output-conventions.md` teslim formatı; şablon `references/delivery-format.md`):

```markdown
# <Proje adı> — Sunum Kanıt Dosyası
(kapak tablosu; Özet ve Abstract; İçindekiler)

## 1 Sunum özeti
Dosyalar · yarışma kartı (Adım 1) · tarz kararı (Adım 3) · ana sayfa ve ek sayısı · süre

## 2 Kanıt Defteri
| Kimlik | İddia | Değer | Köken | Sunumdaki etiket | Sayfa |
(ardından json kayıt dizisi)

## 3 Sınırlar ve cevapları
| # | Sınır | Neden | Cevap ya da sonraki adım | Kanıt | Sayfa |

## 4 Jüri kartı ve kaynakları
| Alan | Değer | Kaynak | Tarih |  ve  rubrik maddesi ya da sponsor problemi → sayfa

## 5 Doğrulama sonuçları
| Kod | Sonuç (OK, FAIL, BİLGİ, N/A) | Değer | Eşik |  ve  render özeti, görsel öz-denetim

## 6 Sayfa başına konuşma notları
Sayfa no · not (aside.notes ile aynı; çıkarılan ayrıntılar dahil)

## Kaynakça

## Bilinen Boşluklar
| # | Boşluk | Neden açık | Önerilen çözüm |
```

## Adım 7 — Doğrulama

Doğrulama üç katmanlıdır: betik (S1–S16), HCI katmanı (S9 gerçek zeminle kontrast, S16 axe-core) ve görsel öz-denetim. Eşikler `references/deck-thresholds.md`, düzeltme yolları ve öz-denetim soruları `references/verification.md` dosyasındadır.

| Adım | Komut ya da iş | Geçme koşulu |
|------|----------------|--------------|
| 1 · Defter | `node scripts/ledger.mjs SUNUM_KANIT_<proje>.md` | Çıkış 0 |
| 2 · Betik | `node scripts/verify-deck.mjs SUNUM_<proje>.html --kanit SUNUM_KANIT_<proje>.md --out .feza/deck/<zaman>/` | Çıkış 0; S10 yalnız bilgi |
| 3 · Render | `node scripts/render.mjs SUNUM_<proje>.html --pdf SUNUM_<proje>.pdf --png .feza/deck/<zaman>/` | Çıkış 0; stdout JSON'da `pdfPages` = `pages`, `fontsEmbedded` `true` (`null` yalnız bilgi) |
| 4 · Görsel öz-denetim | Son `render.mjs` çıktısındaki `pngs` dizisinin dosyaları (yalnız onlar) Read ile görüntü olarak okunur ve `references/verification.md`'deki 9 soru sorulur (9. soru HTML'deki DOM sırasıyla yanıtlanır). `render.mjs` eski görüntüleri silmez; sayfa azaldıysa klasörde kalan fazla `sayfa-NN.png` okunmaz. Ayrıntı için `render.mjs` `--scale 1` ile 1920 × 1080 üretilir. | Tüm sorular "evet" |

Kurallar:

- `--kanit` her zaman verilir; teslimde S12 ve S13 geçmelidir. `--json` verilirse stdout'a kısa tablo yerine `report.json` yazılır.
- Çıkış 1'de bulgular `report.json` içindeki `results.<kod>.detay` dizisindedir (`sayfa`, `oge`, `deger`). Öğe düzeltilir; yol `references/verification.md` "S kodlarının düzeltme yolları" tablosundadır. Sığmayan içerik küçültülmez, azaltılır. Kontrol; öğeyi gizleyerek, metni görsele ya da path'e çevirerek veya muaf nitelik ekleyerek atlatılmaz.
- Revizyon turu: ilk doğrulama tur sayılmaz. Bir turda bulguların hepsi birlikte düzeltilir ve 1–4. adımların tamamı yeniden çalıştırılır. En fazla 2 tur yapılır; tüm adımlar geçince döngü erken biter.
- 2. turdan sonra kapanmayan her konu "Bilinen Boşluklar"a yazılır: boşluk (kod ve sayfa), neden açık, önerilen çözüm. S10 dışındaki FAIL Bölüm 5'te gerekçesiyle FAIL yazılır, `OK` gösterilmez.
- Sonuçlar Bölüm 5'e tablo olarak yazılır: Kod, Sonuç, Değer, Eşik. S10 `BİLGİ` ve öğe sayısıyla yazılır; `axe.belirsiz` sayısı eklenir ve bu düğümlere elle bakılır.

### Çıkış 2: otomatik kontrol çalışmadı

stderr'in ilk satırı okunur:

| stderr | Yapılacak |
|--------|-----------|
| `Girdi hatası: …` (`verify-deck.mjs`) | Girdi (dosya yolu, `.slide`, defter, argüman) düzeltilir ve adım yeniden çalıştırılır. Bu durum araç eksikliği değildir; defter hatasında `ledger.mjs` çıktısına bakılır. |
| `Otomatik kontrol çalışmadı: … bulunamadı.` ya da `… Chromium bulunamadı ya da başlatılamadı.`; betik çıkış kodu vermeden zaman aşımıyla kesildi (kurulum yarıda kaldı) | Araç yok: aşağıdaki sıra izlenir. |
| `Otomatik kontrol çalışmadı: doğrulama tamamlanamadı.` | Beklenmeyen hata. stderr'in üçüncü satırı (`Ayrıntı / detail: …`) okunur; ayrıntı sunumu işaret ediyorsa (ör. ağır bir sayfada gezinme zaman aşımı) önce sunum düzeltilir ve adım yeniden çalıştırılır. Düzelmezse aşağıdaki sıra izlenir. |
| `render.mjs`'in `Otomatik kontrol çalışmadı` ile başlamayan satırı: girdi ya da argüman hatası (`Dosya bulunamadı: …`, `Sunumda hiç .slide öğesi yok: …`, `Gizli .slide var: …`) ya da `Render başarısız / render failed: …` | `references/verification.md` "`render.mjs` bulguları" tablosuna göre girdi düzeltilir (gizli sayfa kullanılmaz) ve adım yeniden çalıştırılır. `Render başarısız` ayrıntısı sunumu işaret etmiyorsa aşağıdaki sıra izlenir. |

1. `node scripts/deps.mjs --check` ile eksik olan görülür.
2. `FEZA_SUNUM_NO_INSTALL=1` tanımlı değilse `node scripts/deps.mjs --install` bir kez çalıştırılır ve adım yeniden denenir. Değişken tanımlıysa kurulum denenmez; kullanıcı kurulumu kapatmıştır.
3. Linux'ta mesaj eksik sistem kütüphanesi için `sudo` ile bir komut öneriyorsa komut çalıştırılmaz, kullanıcıya iletilir.
4. Araç yine çalışmıyorsa kullanıcıya "Otomatik kontrol çalışmadı" uyarısı, stderr'in ilk satırıyla birlikte verilir ve `references/verification.md`'deki elle kontrol listesi (Chromium gerektirmez) uygulanır.
5. Bölüm 5'e "Otomatik kontrol çalışmadı" ve nedeni yazılır. Elle bakılan kodlar "geçti (elle)" ya da "FAIL (elle)", bakılamayanlar (S2, S6, S7, S8) "kontrol edilemedi" olarak işaretlenir; ölçülmeyen hiçbir kod `OK` yazılmaz.
6. "Bilinen Boşluklar"a satır eklenir: boşluk "S1–S16 otomatik doğrulaması çalışmadı", neden açık (stderr'in ilk satırı), önerilen çözüm (`node scripts/deps.mjs --install`, ardından Adım 7). `render.mjs` de çalışmadıysa PDF üretilemediği ve görsel öz-denetim yapılamadığı aynı satırda belirtilir.

## Kalite Kapısı ve Teslim Formatı (yazmadan önce)

Üretim akışı: **taslak → gizli puanlama → revizyon → teslim**.

1. `SUNUM_KANIT_<proje>.md` dokümanını yukarıdaki adımlarla tam hâliyle **taslak** olarak üret; teslim sürümünü henüz yazma. Adım 4–7'de proje kökündeki dosya, betiklerin okuduğu çalışma sürümüdür.
2. Taslağı `references/quality-gate.md` prosedürüyle **feza-sunum — Sunum** kriter setine göre 100 üzerinden puanla (eşik 85; engelleyiciler dahil: verify-deck FAIL (S10 hariç) ya da defterde karşılığı olmayan rakam). Kanıt bağlılığı ve doğrulama sonuçları kriterleri sunumun kendisine ve Adım 7 raporuna bakılarak puanlanır.
3. Eşik geçilmediyse ya da engelleyici varsa bulgulara göre revize et ve yeniden puanla (en fazla 2 tur); revizyon sunumu ya da defteri değiştirdiyse Adım 7'nin 1–3. adımlarını yeniden çalıştır. Kapanmayan içerik eksiklerini "Bilinen Boşluklar"a yaz.
4. Son sürümü `references/output-conventions.md` teslim formatında yaz (kapak, özet, içindekiler, kaynakça, Bilinen Boşluklar; ayrıntılı şablon: `references/delivery-format.md`). Kullanıcı sade format isterse üst bilgi bloğu kullanılır.
5. Puan, kriter tablosu ve revizyon notları kullanıcıya **gösterilmez**, dosyaya yazılmaz; kullanıcı raporu kalite puanı içermez.

## Adım 8 — Yaz

| Dosya | Konum | Kural |
|-------|-------|-------|
| `SUNUM_<proje>.html` | Proje kökü | Adım 7'de doğrulanan son sürüm |
| `SUNUM_<proje>.pdf` | Proje kökü | Son HTML'den `render.mjs` ile basılır; HTML son render'dan sonra değiştiyse Adım 7'nin 2–3. adımları yeniden çalıştırılır |
| `SUNUM_KANIT_<proje>.md` | Proje kökü | Kalite kapısından geçen son sürüm; teslim formatında. Teslim sürümü yazılınca Adım 7'nin 1–2. adımları bu dosyayla bir kez daha çalıştırılır; sonuç Adım 7'dekinden farklıysa (ör. `ledger.mjs` çıkış 2) `## 2 Kanıt Defteri` başlığı ve `json` bloğu düzeltilir |
| Ara dosyalar | `.feza/deck/<zaman>/` | `report.json`, `sayfa-NN.png`, `ekran-N.png`, `profil/`, `komut-N.log`; teslim değildir. Kullanıcıya `.feza/` klasörünü `.gitignore`'a eklemesi önerilir (dosya skill tarafından değiştirilmez). |

## Adım 9 — Rapor

Sohbette 5 satırı geçmeyen rapor (`references/output-conventions.md` "Kullanıcıya Rapor"):

| # | Satır | İçerik |
|--:|-------|--------|
| 1 | Dosyalar | Üç dosyanın Markdown bağlantısı |
| 2 | Sayfa sayısı ve süre | Ana sayfa + ek sayısı, süre; sayfa başına süre 1 dakikanın altına indiyse belirtilir |
| 3 | Doğrulama özeti | verify-deck sonucu (S10 bilgi sayısıyla), PDF sayfa sayısı ve gömülü font, görsel öz-denetim; çalışmadıysa "Otomatik kontrol çalışmadı" |
| 4 | Bilinen boşluklar | Bilinen boşluk sayısı |
| 5 | Öneri | `DEMO_SCRIPT_<proje>.md` yoksa konuşma akışı ve soru-cevap bankası için `/feza-toolkit:demo-script`; varsa sunumun gösterileceği makinede Adım 7'nin 2–4. adımlarını yinelemek |

Rapor kalite puanı, kriter skoru ya da revizyon sayısı içermez.

## Sınırlar

- Soru üst sınırı 3 + 1 + 1: Adım 1'de tek `AskUserQuestion` çağrısında en fazla 3, Adım 3'te 1 (önizlemeli tarz sorusu), Adım 4'te 1 (komut listesi onayı). Adım 2'deki marka rengi sorusu yalnız web erişimi yoksa ya da renk kaynakları sonuç vermezse eklenir. Brief sorusu sorulmaz; aynı soru iki kez sorulmaz.
- Projede onaysız komut çalıştırılmaz: projenin komutları (test, benchmark, sunucu, `npm install` gibi proje kurulumu) ve ekran görüntüleri yalnız Adım 4'te gösterilip onaylanan metinle çalışır (tek istisna, kişisel veriyi kapatmak için `--mask` seçicisinin düzeltilmesi ya da eklenmesi); onaydan sonra listeye komut eklenmez; `sudo` gerektiren komut çalıştırılmaz. Skill'in kendi betikleri (palet, defter, doğrulama, render, profil, bağımlılık önbelleği) ve 0.1'deki salt okuma komutları onay sorusu gerektirmez; skill yalnız proje kökündeki üç çıktıya, `.feza/deck/<zaman>/` klasörüne ve önbelleğe yazar.
- Defterde olmayan rakam sunumda yer almaz: kaynağını göster ya da çıkar. `data-rakam-muaf` bir iddiayı defterden kaçırmak için kullanılmaz; köken daha güçlü görünen etiketle yazılmaz.
- PPTX üretilmez; yalnız PPTX kabul eden yarışmada PDF teslimi önerilir ve durum "Bilinen Boşluklar"a yazılır.
- Soru-cevap bankası üretilmez; `DEMO_SCRIPT_<proje>.md` yeniden üretilmez ve değiştirilmez. Bu iş `/feza-toolkit:demo-script`'indir.
- Eşikler gevşetilmez: `references/deck-thresholds.md` ve `verify-deck.mjs` içindeki `THRESHOLDS` değiştirilmez; kontrol gizleme, path'e çevirme ya da muaf nitelikle atlatılmaz.
- Marka rengi AA'nın gerektirdiğinden fazla koyulaştırılmaz; AAA yalnız bilgidir.
- Video, animasyon ve sayfa geçiş efekti üretilmez; marka fontu indirilip gömülmez; logo yalnız marka kiti ya da izinle kullanılır.
- Gerçek kullanıcı verisi içeren ekran sunuma girmez; kişisel veri maskelenir.
- Doğrulamada en fazla 2 revizyon turu yapılır; kapanmayan konu "Bilinen Boşluklar"a yazılır.
- Betikler ve şablon projeye kopyalanmaz; projeye bağımlılık eklenmez.
