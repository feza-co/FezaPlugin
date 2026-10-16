# Örnek Kanıt Defteri

Bu dosya, `assets/deck-template.html` şablonundaki örnek rakamların kanıt defteridir. Senaryo kurgusaldır: bir yemekhane mutfağı için günlük tabak sayısı tahmini. Şablondaki her rakam, `data-kanit` niteliğiyle aşağıdaki K1–K6 kayıtlarından birine bağlıdır; sayfa numaraları `data-rakam-muaf` taşır.

Defter, altı köken türünün her birinden bir örnek içerir. Biçim, `SUNUM_KANIT_<proje>.md` dosyasının "Kanıt Defteri" bölümüyle aynıdır: tablo okur içindir, ilk `json` bloğu makine içindir. Doğrulama:

```bash
node scripts/ledger.mjs references/ornek-kanit.md
```

## Kanıt Defteri

| Kimlik | İddia | Değer | Köken | Sunumdaki etiket | Sayfa |
|--------|-------|-------|-------|------------------|------:|
| K1 | Bir haftalık tahminin hesaplanma süresi | 0,4 sn | `olcum` | ▸ ölçüm · 2026-10-09 | 5 |
| K2 | Tahminle pişirilseydi artan tabaktaki azalma | %48 | `test-senaryosu` | ▸ test senaryomuzda | 4, 8 |
| K3 | Gerçek sayının tahmin aralığında kaldığı gün payı | %91 | `simulasyon` | ▸ simülasyon | 8 |
| K4 | Mutfak başına ilk kurulum süresi | ≤2 saat | `tasarim-hedefi` | ▸ tasarım hedefi | 8 |
| K5 | Mutfak başına günde atılan yemek | ≈40 kg | `tahmin` | ▸ kaba tahmin | 2 |
| K6 | Üretimin servis edilmeden atılan payı | %21 | `dis-kaynak` | Kaynak: Örnek Kurum atık raporu s. 18, 2026-03-31 | 2 |

```json
[
  {
    "id": "K1",
    "iddia": "Bir haftalık tahminin hesaplanma süresi",
    "deger": "0,4",
    "birim": "sn",
    "koken": "olcum",
    "kaynak_turu": "komut",
    "yol_veya_komut": "node bench/tahmin-suresi.mjs --tekrar 20",
    "tarih": "2026-10-09",
    "commit": "a1b2c3d",
    "ortam": "Windows 11, Node 20",
    "not": "20 tekrarın ortancası"
  },
  {
    "id": "K2",
    "iddia": "Tahminle pişirilseydi artan tabaktaki azalma",
    "deger": "48",
    "birim": "%",
    "koken": "test-senaryosu",
    "kaynak_turu": "komut",
    "yol_veya_komut": "python model/geri_test.py --donem onceki --hafta 5",
    "tarih": "2026-10-09",
    "commit": "a1b2c3d",
    "ortam": "Python 3.11",
    "not": "geçen dönemin 5 haftalık verisiyle geriye dönük test; haftalık artık 1.150 tabaktan 598 tabağa (gün ortalamaları sayfa 4'teki grafikte)"
  },
  {
    "id": "K3",
    "iddia": "Gerçek sayının tahmin aralığında kaldığı gün payı",
    "deger": "91",
    "birim": "%",
    "koken": "simulasyon",
    "kaynak_turu": "komut",
    "yol_veya_komut": "python model/simule.py --gun 500",
    "tarih": "2026-10-10",
    "commit": "a1b2c3d",
    "ortam": "Python 3.11",
    "not": "500 sentetik günün 455'inde gerçek sayı düşük–yüksek aralığın içinde"
  },
  {
    "id": "K4",
    "iddia": "Mutfak başına ilk kurulum süresi",
    "deger": "≤2",
    "birim": "saat",
    "koken": "tasarim-hedefi",
    "kaynak_turu": "dosya",
    "yol_veya_komut": "docs/kurulum.md",
    "tarih": "2026-10-12",
    "not": "hedeftir, mutfakta ölçülmedi"
  },
  {
    "id": "K5",
    "iddia": "Mutfak başına günde atılan yemek",
    "deger": "≈40",
    "birim": "kg",
    "koken": "tahmin",
    "kaynak_turu": "dosya",
    "yol_veya_komut": "docs/varsayimlar.md",
    "tarih": "2026-10-12",
    "not": "mutfak ekibiyle görüşmeye dayalı kaba tahmin"
  },
  {
    "id": "K6",
    "iddia": "Üretimin servis edilmeden atılan payı",
    "deger": "21",
    "birim": "%",
    "koken": "dis-kaynak",
    "kaynak_turu": "dis-kaynak",
    "yol_veya_komut": "Örnek Kurum atık raporu s. 18",
    "tarih": "2026-03-31"
  }
]
```

Köken etiketi, kaydın `koken` alanından türetilir ve rakamın hemen altındaki `.ev` öğesine yazılır. `dis-kaynak` kaydında etiket kaynak satırıdır: "Kaynak: {yol_veya_komut}, {tarih}".

Sayfa başlığı ölçülmemiş bir niteliği gerçekleşmiş gibi söylemez. K4 bir hedef olduğu için sayfa 8'in başlığı "kısa kurulum hedefi" der; sayfa 9'daki sınırlar tablosu da aynı kaydı "yalnız hedef" diye anar.

## Bilinen Boşluklar

- K2 tek bir geriye dönük testten alınmıştır; canlı serviste ölçülmüş bir sonuç değildir.
- K3 simülasyon sonucudur; gerçek mutfakta tekrarlanmamıştır.
- K4 bir tasarım hedefidir; ilk kurulumda süre ölçülecektir.
- K5 mutfak ekibiyle görüşmeye dayalı kaba tahmindir; pilotta tartımla ölçülecektir.
