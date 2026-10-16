# Sunum Eşikleri (S1–S16)

Sunum tuvali 1920 × 1080 CSS px'tir. Eşikler `scripts/verify-deck.mjs` tarafından Chromium'da, bu boyuttaki görünümde ölçülür. Eşikler gevşetilmez; her kodun düzeltme yolu `references/verification.md` dosyasındadır.

## Eşik tablosu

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

Tanımlar:

- **Sayfa:** her `.slide` öğesi; numara belge sırasıyla 1'den başlar.
- **Metin öğesi:** boş olmayan doğrudan metni olan, görünür ve `aside.notes` dışında kalan öğe. SVG `<text>` ve `<tspan>` dahildir.
- **Rol:** öğenin kendisindeki ya da en yakın atasındaki `data-rol` değeri. Bu üç değer dışındaki roller gövde (S3) sayılır.
- **Kalın:** hesaplanan yazı ağırlığı ≥ 700.
- **Kontrast:** WCAG 2.x göreli parlaklık formülüyle hesaplanır ve yuvarlanmadan eşikle karşılaştırılır.

Dayanak: Grid Up'ın 11 ana sayfası bu eşiklerle yeniden düzenlendi. Sayfa başına kelime ortalaması 83'ten 45'e indi, en küçük yazı 17 px'ten 36 px'e çıktı, AA kontrastta ihlal kalmadı; kullanıcı sonucu daha iyi buldu. 36 px'lik alt sınır, okunabilir en küçük metin için verilen 1080 / 50 = 21,6 px asgari değerin üstündedir. Kaynaklar `references/research-basis.md` dosyasındadır.

## Makine okunur blok

Aşağıdaki blok, `scripts/verify-deck.mjs` içinde `// THRESHOLDS-BEGIN` ile `// THRESHOLDS-END` arasındaki `THRESHOLDS` nesnesiyle birebir aynıdır. Repo testi iki değeri karşılaştırır; biri değişirse öteki de aynı değişiklikle güncellenir.

| Anahtar | Anlamı |
|---------|--------|
| `S1`, `S3`, `S4` | En küçük yazı boyutu (px) |
| `S2` | En fazla satır sayısı |
| `S5` | Sayfa başına en fazla kelime |
| `S7`, `S8` | Ölçüm toleransı (px); izin verilen öğe sayısı 0'dır |
| `S9`, `S10` | `normal`: normal metin oranı; `buyuk`: büyük metin oranı |

S6, S11, S12, S13, S14, S15 ve S16 sayım kontrolleridir; eşikleri sabit 0'dır ve bu blokta yer almaz.

```json
{"S1":72,"S2":2,"S3":48,"S4":36,"S5":60,"S7":2,"S8":2,"S9":{"normal":4.5,"buyuk":3},"S10":{"normal":7,"buyuk":4.5}}
```
