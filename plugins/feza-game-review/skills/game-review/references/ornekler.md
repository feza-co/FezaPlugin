# Önceki inceleme cevapları (öğrenme günlüğü)

Her incelemeden önce okunur. Kullanıcı bir bulguya "doğru", "yanlış" ya da ek not vererek yanıt
döndüğünde buraya (veya proje içindeki `Builds/inceleme/ornekler.md` dosyasına) tek satır eklenir;
sonraki incelemelerde eşik, kapsam ve tasarım zevki buna göre kalibre edilir.

Proje bazlı geri bildirimleri eklenti önbelleği yerine proje klasöründeki
`Builds/inceleme/ornekler.md` dosyasında tutmak, eklenti güncellendiğinde geçmişin kaybolmasını
önler.

## Kayıt biçimi

```markdown
## <Kapsam>, <tarih> (sürüm <commit>)
<N> bulgunun <M> tanesi doğru bulundu.

- DOĞRU, <id>: <kısa özet veya kullanıcının eklediği tercih>
- YANLIŞ, <id>: <neden yanlış bulunduğu; sonraki incelemede tekrar edilmez>
- NOT, <id>: <istenilen yön ya da istisna>
```

İlk kullanıcı yanıtı geldiğinde proje günlüğünü bu biçimle başlat.
