# Denetimler

Her denetim bir **döküm** ile başlar: bakılacak şeylerin tamamı listelenir, sonra her satıra aynı soru sorulur.
Döküm çıkarılmadan bulgu yazılmaz, çünkü atlanan satır en çok orada saklanır. Örnekler başka oyunlardandır.

## A. Oyuncunun yapabildikleri (`yapabildikleri`)

1. **Ayar dökümü.** Her düğme, ayar, seçenek, kısayol. Kurallar O1-O5, O9.
2. **Ölçek ve kişiselleştirme.** Oyuncu bunu tek parça, grup, oda, bütün mekân ölçeklerinin hangisinde düşünür? O3, O10.
3. **Angarya.** Oyunun başında ve sonunda aynı işi yap, tıklamayı say, döngü (gün/gece/tur) sayısıyla çarp. Toplu yapma, kopyalama, personele ya da otomatiğe bırakma var mı? O8, O12, D8.
4. **Kaza ve geri alma.** Kaynak harcayan ya da silen her tık: soruluyor mu, geri dönüyor mu, neyi birlikte götürüyor? H3, H5.

## B. Oyunun anlattıkları (`anlattiklari`)

5. **Söz denetimi.** Döküm: ekranda sonuç, etki, ödül, olasılık ya da tehlike bildiren **her** yazı (ipucu, kart, hedef,
   panel, bülten, uyarı). Her biri için vaadi yerine getiren kodu bul ve üç durumda dene: başta, sınırdayken, şartı yokken.
   Doğru · yarım doğru · yanlış · artık doğru değil. "Olabilir" diyen yazının gerçek olasılığını hesapla.
6. **Eksik bilgi.** Her kaynak harcanan kararda oyuncunun bilmesi gerekeni yaz (ne işe yarar, sürekli bedeli, ne zaman öder),
   sonra ekranda hangisi var işaretle. İşe alma, satın alma, yükseltme, kredi, olay kartı ayrı ayrı.
7. **Neden-sonuç.** Her gösterge için: değişince ekranda ne oluyor, nedeni nerede yazıyor? H1, B7.
8. **İlk 10 dakika.** Geliştirici kısayolu kullanmadan, oyuncunun gördüğü başlangıç ekranından oyna. Her adımda: ne yapacağım belli mi, yanlış yere basınca ne oluyor, yeni kavram ne zaman öğretiliyor?
9. **Yazılar.** Y kuralları. Aynı kavramın adlarını topla, birden çoksa bulgudur.
10. **Okunurluk.** R kuralları. 1280×720, 1600×900 ve 1920×1080'de çek, kontrastı fotoğraftan ölç, üst üste binen panelleri ara.

## C. Kararlar (`kararlar`)

11. **Seçenek tablosu.** Döküm: seçim sunan **her** kart ve pencere. Her seçenek bir satır: bedel · tutma şansı · tutarsa ·
    tutmazsa · şartı. Sonra ara:
    - iki seçeneğin sonucu aynı mı, ya da biri ötekinden her durumda iyi mi?
    - denemenin bedeli var mı, tutmayınca öteki seçenekler hâlâ duruyor mu?
    - bedeli alınıp etkisi hiçbir yerde okunmayan seçenek var mı? (16 ile birlikte)
    - oyuncu seçmeden önce şansı ve bedeli görüyor mu?
12. **Karşılık hesabı.** Döküm: bedelli her şey (eşya, oda, yükseltme, personel, kural, bakım, kredi). Satır: bedel · dönemlik
    gider · dönemlik getiri · kaç turda/gecede öder · hangi tavanda durur. Hesap başta, ortada ve sonda ayrı yapılır.
    Tavanı bulmak için değeri artıran bütün kaynakları topla ve tavana **neyin** önce ulaştığını yaz. İyi ile kötü arasındaki
    fark (acemi/usta, ucuz/pahalı) bedel farkını çıkarıyor mu?
13. **Tek doğru yol.** Her seçim için "hangi durumda ötekini seçerim?" Cevap yoksa seçim değildir. O4.
14. **Açık arama.** Oranla alınan bedelden önce kaynağı boşaltmak, al-sat, geri al, kaydet-yükle, sırayı değiştirmek, bedelsiz denemeyi tekrarlamak. O6.
15. **Risk adaleti.** Kötü sonuç doğuran her olay: önceden görünüyor mu, şansı ne, oyuncunun elinde ne var, karşı hamle ne kadar ve her zaman mı geliyor? O11.

## D. Sayılar ve sistemler (`sayilar`)

16. **İz sürme.** Döküm: kaydedilen ya da gösterilen her değer ve her etki türü. İki sütun: **kim değiştiriyor**, **kim okuyor**.
    Okuyanı yalnız ekran olan, hiç okunmayan, yazıldığı an üstüne yazılan, bir tur/gece geriden gelen değerler bulgudur.
    Bu değeri değiştiren bütün cezalar ve ödüller de boşa gidiyor demektir, onları da listele.
17. **Kaynak akışı.** Kaynaklar ve giderler, aşama ya da mekân bazında. Biriken kaynak o an satın alınabilecek en pahalı şeyin kaç katı?
18. **Büyüme.** Sabit yazılmış her bedel, ödül, ceza ve şans: oyunun başında, ortasında ve sonunda temel kazanca oranı ne? Oran küçülüp önemsizleşiyor
    ya da ezici mi oluyor? Oyuncunun elindeki araçlar (düşüren, engelleyen) da aynı hızla büyüyor mu?

Hesap kuralı: her sayının formülü ve kod yeri yazılır. Tahmin varsa "tahmin" denir. Bot ölçümü varsa hesapla karşılaştırılır.

## E. Zaman (`zaman`)

Varsa denge/simülasyon botunu çalıştır (`references/oynatma.md`), var olan ölçümü de oku. Bot insan değildir: sıkıcılığı değil, boşluğu gösterir.

19. **Tempo.** Dönem dönem (gece/gün/bölüm) tablo: o dönemde ilk kez görülen ne var (oda, eşya, kişi, olay, hedef)? Art arda üç dönem yeni bir şey yoksa yaz. Aşama/mekân başına süre ve orada yapılacak iş sayısı.
20. **Hedef ve ödül.** Her hedef: ortalama ne zaman bitiyor, ödülü gerçekten bir şey açıyor mu yoksa zaten açık mı, son hedeften sonra kaç dönem kalıyor?
21. **Olay sıklığı.** Her olay: oyun başına kaç kez, kaç oyunda hiç, şartı yüzünden gelemeyen var mı?
22. **Oyuncu tipleri.** Dikkatli, dengeli, açgözlü, dikkatsiz: nerede kaybediyor, kaybetmeden önce uyarı var mı, toparlanabiliyor mu?

## F. Dünya (`dunya`)

23. **Mantık ve tema.** Her olay ve rakip/karakter için: burada, bu saatte, bu büyüklükteki yere bu olur mu? Kim, nereden, neden?
24. **Görsel tutarlılık.** Aynı ailenin öğeleri aynı ölçek ve üslupta mı? İç içe geçen, havada duran, duvara giren var mı?
25. **Karakter ve hikâye.** Kovulan, küsen, borçlu kalınan, yardım edilen kişi bunu sonra hatırlıyor mu? Çelişen metin var mı?

## G. Karşılaştırma ve sağlamlık (`saglamlik`)

26. **Döküman farkı.** Tasarım dökümanındaki her vaat: var · değişmiş (kararla) · yok (kararla) · yok (kararsız). Yalnız sonuncusu bulgudur.
27. **Benzer oyunlar.** En az üç oyun. Türün oyuncusunun ilk aradığı on şeyi yaz, hangisi yok?
28. **Uç durumlar.** Kasa sıfır, borç dolu, alan ağzına kadar dolu, hiç personel yok, temel nesne yok, pencere açıkken kayıt, son bölüm/gece. Takılma, eksi değer, tıklanamayan ekran ara.

## H. Görsel zevk (`gorsel`)

Döküm: her eşya, oda, mekân, karakter tipi. Her satır üç mesafeden: uzak (genel bakış), oyun mesafesi ve en yakın mesafe.
Yalnız en yakında görülen kusur en çok 2 puandır. Her satıra 1-5 puan ve bir cümle; 3'ün altı bulgu adayıdır.

29. **Tek tip tekrar.** Aynı karede birbirinin kopyası kaç şey var? Yalnız rengi mi değişiyor, biçimi, boyu, dönüşü de değişiyor mu?
30. **Detay seviyesi.** Parça say. Önemli ve sık bakılan öğe, sıradan öğeden daha mı özenli? Aynı karede çok ayrıntılı ile kutu gibi olan yan yana mı?
31. **Gerçek yerle kıyas.** Gerçeğinin ya da tür referanslarının fotoğraflarına bak (en az iki kaynak), orada olup burada olmayanları **listele**. Hangi üçü eklense yer hemen tanınır?
32. **Kullanım mantığı.** Birini oraya koy: oturabilir, açabilir, kullanabilir, geçebilir, mahrem kalabilir mi? Yan yana duran şeyler gerçekte yan yana durur mu?
33. **Yaşanmışlık.** Kullanım izi, unutulmuş eşya, işin gerektirdiği alet var mı, yoksa mağaza vitrini gibi mi?
34. **Mekânın karakteri.** Mekân ya da seviye adını gizle: görüntüden hangisi olduğu anlaşılıyor mu? Aynı öğeler ucuz ve üst düzey yerde birebir aynı mı?
35. **Karakterler.** Oran, yüz, saç, kıyafet, duruş, el. On kişilik karede kaç ayrı siluet var? Meslek ve tip uzaktan seçiliyor mu? Aynı yüz iki yerde mi?
36. **Malzeme.** Ahşap, metal, cam, kumaş, taş/porselen birbirinden ayırt ediliyor mu, yoksa hepsi aynı plastik mi?
37. **Renk ve ışık.** Göz ilk nereye gidiyor, orası önemli mi? Kaç ana renk var? Işık kaynağı görünen yerden mi geliyor? Gündüz ve gece (ya da farklı durumlar) ayrı mı?
38. **Oran ve yerleşim.** Karakter boyuna göre masa, kapı, duvar, tezgâh. Boş ve sıkışık yerler. Köşeler bitmiş mi?
39. **Her açıdan bakış.** Dört yönü de çek. Arkası düz, içi boş, kapatan ya da kesilen yer var mı?
40. **Bütünlük.** Yazı, simge, eşya, karakter ve dış çevre aynı oyuna mı ait?

Her bulguda: gerçek örneğin kaynağı, eksiklerin listesi ve **en küçük** iyileştirme. "Kötü duruyor" tek başına bulgu değildir.

## I. Canlılık (`canlilik`)

Hareket tek fotoğrafla görülmez: arka arkaya 6-12 karelik seri (film) çekilir ve kareler yan yana konup **ne değişti** diye bakılır.
Döküm: her ana etkinlik/oyun türü, her etkileşimli eşya, her rol. Satır: gerçekte burada ne olur → oyunda hangisi görünüyor.

41. **Ana etkinlik oynanıyor mu?** Her ana etkinlik için gerçek döngüyü adım adım yaz (başlangıç, hamle, bekleyiş, sonuç, tepki, toparlanma) ve her adımın karşılığını filmde ara.
42. **Eller ve eşyalar.** Kişinin eli tuttuğu şeye değiyor mu? Nesneler (alet, bardak, kart, para vb.) el değiştiriyor mu, yoksa yerinde hep aynı mı duruyor?
43. **Sonuç ve tepki.** Kazanan, kaybeden, izleyen farklı davranıyor mu? Büyük olay ortamda görülüyor mu?
44. **Personel/NPC işini yapıyor mu?** Her rolün işi görünüyor mu, işi yokken ne yapıyor? İş ile hesap aynı anda mı oluyor (sonuç anında hareket)?
45. **Bir karakterin döngüsü.** Tek kişiyi baştan sona izle: giriş, bakınma, etkileşim, ihtiyaç, sohbet, çıkış. Karakterler birbirini fark ediyor mu?
46. **Ortam.** Işık, ekran, duman, makine, sokak, kapı. Hiç kıpırdamayan büyük alan var mı? Herkes aynı anda aynı hareketi mi yapıyor?
47. **Kalabalık hissi.** Boş an ile dolu an arasında fark göze çarpıyor mu? Girişte, koridorlarda, yoğun noktalarda akış doğal mı?
48. **Ses karşılığı.** Görünen her hareketin sesi var mı, koddan döküm çıkar. Sesin güzel olup olmadığı `sor` listesine.

## Süzgeçler: bütün denetimlerden sonra, sırayla

1. **Doğrula.** Her bulgu ikinci kez, koddan ya da oynayarak. Tersini savun (`references/kanit.md`).
2. **Karar mı, hata mı?** Bilerek seçilmiş şey hata yazılmaz; etkisi `sor` listesine ya da `karar_notu`'na gider.
3. **Kök neden.** Aynı sebepten çıkanlar tek bulguda birleşir, belirtiler `ne_oluyor` içinde sayılır.
4. **Sırala.** Önem, sonra iş boyu: etkisi büyük ve işi küçük olan üste.
