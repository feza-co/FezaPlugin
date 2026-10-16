# SUNUM_KANIT_ornek

Test fixture'ı: `ledger.mjs`, `render.mjs` ve `verify-deck.mjs` testlerinde kullanılan örnek kanıt defteri. Değerler kurgusaldır.

## Kanıt Defteri

| Kimlik | İddia | Değer | Köken | Kaynak | Tarih |
|--------|-------|-------|-------|--------|-------|
| K1 | Sabit eşikten önce uyarı | 172,5 saat | test-senaryosu | `python sim/run.py --senaryo S1` | 2026-10-09 |
| K2 | Arızaların yıllık payı | %44 | dis-kaynak | Örnek Kurum Faaliyet Raporu 2025, s. 12 | 2026-03-31 |

```json
[
  {
    "id": "K1",
    "iddia": "Sabit eşikten önce uyarı",
    "deger": "172,5",
    "birim": "saat",
    "koken": "test-senaryosu",
    "kaynak_turu": "komut",
    "yol_veya_komut": "python sim/run.py --senaryo S1",
    "tarih": "2026-10-09",
    "commit": "a1b2c3d",
    "ortam": "Python 3.11",
    "not": "tek senaryo"
  },
  {
    "id": "K2",
    "iddia": "Arızaların yıllık payı",
    "deger": "44",
    "birim": "%",
    "koken": "dis-kaynak",
    "kaynak_turu": "dis-kaynak",
    "yol_veya_komut": "Örnek Kurum Faaliyet Raporu 2025, s. 12",
    "tarih": "2026-03-31"
  }
]
```

## Bilinen Boşluklar

- K1 tek senaryodan alınmıştır.
