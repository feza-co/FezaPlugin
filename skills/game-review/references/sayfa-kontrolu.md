# Rapor sayfasının kontrolü

Sayfa web olduğu için FezaPlugin'in bütün sayısal HCI ölçütlerinden (E1-E29) geçer. Node.js kuruluysa
skill içindeki `scripts/verify-ui.mjs` betiğiyle doğrula:

```bash
node scripts/verify-ui.mjs Builds/inceleme/<ad>/index.html --out Builds/inceleme/<ad>/kontrol
```

`FAIL` çıkan ölçüt şablonda (`scripts/rapor.py`) düzeltilir, üretilen HTML dosyasında değil. Koyu tema
bilerek yoktur, sayfa hep beyazdır.

Gözle bakılacaklar (1280 ve 390 px):
- Her fotoğraf açılıyor, işaret doğru yerde, büyütünce sorun okunuyor.
- Başlık tek başına okununca sorun anlaşılıyor.
- Süzgeçler doğru sayıda bulgu gösteriyor, boş sonuçta ne yapılacağı yazıyor.
- Cevaplar sayfa yenilenince duruyor, kopyalanıyor.

Bilinen yanılma: bulgu başlığında iki nokta (`:`) varsa doğrulayıcı o başlığı göremez ve E28'e "seviye atlaması" yazar.
Başlıklarda iki nokta kullanma.

Bilinen yanılma: E7, soldaki uzun dizinden sağdaki ilk bulguya geçişi "yukarı sıçrama" sayar. İki sütunlu sayfada sıra
doğrudur (önce dizin, sonra bulgular). E7'de yalnız `a` → `button.buyut` yazıyorsa düzeltme gerekmez.
