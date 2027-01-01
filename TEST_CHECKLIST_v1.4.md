# v1.4.0-rc.2 — Kullanıcı kabul testi
**Dev:** https://dev.pz-online-decoration-tool.pages.dev/  
**Durum:** Üretime alınmadan önce gerçek oyun medyasıyla doğrulanacak test sürümü. Sağ üstte 1.4.0-rc.2 görünmeli. Özellikle eski JSON dosyalarının bir kopyasını sakla. v1.5'in sunucudan otomatik medya yüklemesi bu sürümde yok.

İşaretleme: [x] başarılı, başarısızsa tarayıcı/sürüm, PZ sürümü, konum/koordinat, Z, sprite adı ve tekrar adımlarını kaydet. Debug (6) ile sprite verisini kopyalayabilirsin. Issue'ya gerçek oyun dosyası veya kişisel klasör yolu ekleme.

## RC.2 — 1 Ocak 2027 kullanıcı geri bildirimi (öncelikli)
- [ ] Doğru media klasörünü yükle: Media loaded successfully penceresi ve OK; Load World Location aktif.
- [ ] Oyun medyası olmayan bir klasörü seç: Media loading failed penceresi, hata açıklaması ve Choose another folder seçeneği. İndeksleme hatası da ayrı hata penceresi vermeli.
- [ ] Geçerli texture-only klasör: Media partially loaded penceresi, dünya yükleme kapalı. İptal edilen dosya seçimi hata sayılmamalı.
- [ ] Picker ile Map of USA ve Office Desk seç. Aynı tam nesne yalnız bir kez, tek tile seçimi küçük Pick individual tile düğmesi olarak görünmeli. Eksik nesne önerileri açılır bölümde olmalı.
- [ ] İçe aktarılan odada walls_interior_detailing_01_49 (ve karşı yönündeki trim) ön duvarla beraber gizleniyor; arka/perpendicular trim kalıyor.
- [ ] Oluşturduğun odada walls_exterior_house_02_67 ön köşe sütunu gizleniyor; arka köşe ve odadan çıkınca sütun görünür.
- [ ] Duvar çizgi ve köşe düzeltmelerini hem imported hem elle yerleştirilen odalarda kontrol et. Trim ve ince sütun tek başına odanın geometrisini kapatmamalı.
- [ ] Building yalnız yapısal tile'ları içeriyor; Tiles aynı varlık kütüphanesinin tüm sprite'larını gösteriyor.
 
## 1 — Media & dünya importu (kritik)
- [ ] Yeni sekmede, ilk ziyarette Getting Started ve Windows/macOS yönergeleri doğru çalışıyor.
- [ ] Doğru `media` klasörünü seç. İndeksleme ilerliyor, sprite sayısı geliyor, Load World Location aktif oluyor.
- [ ] Yanlış/boş klasörü seç. Açıklayıcı hata al; mevcut başarılı oturum varsa erken doğrulama hatasında kullanılabilir kalmalı.
- [ ] Yalnızca texture dosyası içeren klasör: nesne yerleştirilebiliyor, dünya yükleme devre dışı ve eksik harita dosyaları açıklanıyor.
- [ ] Chrome/Edge'de sayfayı yenile; izin varsa kayıtlı klasör yeniden bağlanıyor, yoksa kullanıcıdan izin isteniyor. Forget Saved Folder ve izin iptali sonrası yeniden seçim yapabiliyorsun.
- [ ] Firefox/macOS tarayıcısında standart klasör seçicisi çalışıyor. Kalıcı izin özelliği desteklenmeyebilir.
- [ ] World Map Picker üzerinde zoom/pan, Use Location; koordinat ile aynı konumu yükle.
- [ ] Building, Area (64×64 ve 128×128), Cell: mevcut konum, bilinen çok katlı bina, boş alan ve hatalı koordinat testleri. Sprite eksikliği/hatalar açıklanmalı.
- [ ] Game sürümü değiştiyse farklı media klasörü seç; eski katalog/texture karışmamalı.

## 2 — Asset Catalog / Arama
- [ ] Furniture, Building, Tiles sekmeleri ve kategori seçicileri çalışıyor.
- [ ] Building altında Walls, Doors, Windows, Floors, Stairs, Roofs, Ceilings; her biri uygun örnekleri içeriyor. Halı Furniture, duvar süsleri Decor / Overlay, Grime ayrı.
- [ ] `sofa` ve `couch`, `refrigerator` ve `fridge`, birden çok kelime, özel isim ve Debug ile alınmış tile ID sorgularını dene.
- [ ] Arama ve filtreler uzun listede kaydırırken sabit; sayfalama ve sayılar yeni aramaya göre sıfırlanıyor. Hızlı ardışık sorgularda eski sonuç seçilemiyor.
- [ ] Available only seçiliyken eksik görünümü olan ama en az bir tam görünümü olan objeler çıkıyor; hiç tam görünümü olmayanlar çıkmıyor.
- [ ] Aramayı temizle ve kategori değiştir; seçili nesnenin Inspector bilgisi ve önizlemesi tutarlı.

## 3 — Sprite yerleştirme ve Draw order (kritik)
- [ ] İçe aktarılmış bir binada zemini, duvarı, mobilyayı ve dekoru aynı karede incele (Picker/Debug).
- [ ] Mobilya bulunan kareye yeni zemin ekle: mobilya üstte kalmalı; duvar/kapı/pencere eklendiğinde mevcut objeler korunmalı.
- [ ] Aynı kareye tekil sprite'ı farklı H değerlerinde yerleştir; H0 ve yüksek konum farkı, gölge/çizim durumu tutarlı.
- [ ] Draw order (7) ile kareye tıkla. Üstte görünen ilk sırada; ↑ ve ↓ ile değiştir, tuvalde sonuç değişmeli; Reset to automatic eski otomatik sırayı getirmeli.
- [ ] Filtrelenmiş nesneler Draw order listesinde erişilebilir; Picker ve Erase yalnızca görünür nesneleri, Debug tüm nesneleri listeliyor.
- [ ] Sıra değişikliğini ve silmeyi Undo/Redo ile ayrı ayrı geri al. Aynı isimli birden fazla sprite varsa ilgili örneği silince diğerleri kalmalı.
- [ ] Pencil, Rectangle ve çok parçalı eşya yerleştirme; eksik veya alan dışı parçalar olduğunda nesne yarım yerleşmemeli. Rectangle çok parçalı eşya için açıklama veriyor.
- [ ] Z0 ve Z1'de ayrı düzenle; üst kata geçince alt kat görünümü korunmalı, değişiklik yanlış kata uygulanmamalı.

## 4 — Picker / Alternative appearance
- [ ] Katalogdan tekil ve çok parçalı mobilya seç, R ve Shift+R ile tam görünümler arasında gezin.
- [ ] İçe aktarılmış tekil kapı/pencere/mobilyayı Picker ile seç. Doğrulanmış alternatifler varsa Inspector numaralı butonları ve R çalışmalı; güvenilir eşleşme yoksa raw sprite korunmalı.
- [ ] Tam bir 2+ kareli mobilyayı farklı parçalarından seç; doğru görünüm önerilmeli. Bir parçayı silip tekrar seç: eksik ayak izi otomatik tam nesneye dönüşmemeli; raw seçim ve katalog önerisi ayrı.
- [ ] Benzer birden çok nesnenin üst üste olduğu karede seçim listesi; kaynak, görünüm ve yerleştirme yüksekliği doğru. Yeni yerleştirme H0 ile başlar.
- [ ] Rotasyon önizlemesi ile yerleştirilen görünüm aynı; harita sınırındaki geçersiz önizleme ve eksik görünüm doğru bildiriliyor.

## 5 — Dynamic Room Filter (kritik)
- [ ] Toggle kapalıyken tüm mevcut View Filters normal.
- [ ] İçe aktarılmış odada Pencil ile gez: sadece izometrik ön sınırdaki duvar/kapı/pencereler gizleniyor; arka, yan ve bitişik odanın ilgisiz sprite'ları kalıyor.
- [ ] Aynı karede iki farklı yönlü duvar, kapı/pencere ve mobilya: ilgisiz sprite gizlenmemeli. Tek birleşik köşe sprite'ı tamamen gizlenebilir; yön metadatası bilinmeyen sprite'larda imported-room fallback sınırlıdır.
- [ ] İki odada sırayla imleci gezdir; dışarı çıkınca, pan/Picker/Erase/Draw order moduna geçince veya kapatınca tüm gizlenenler geri geliyor.
- [ ] Boş alanda yön bilgisi bulunan duvarlarla küçük kapalı oda oluştur; iç/dış ayrımı. Bir duvarı silip açınca açık alanda rastgele duvarlar gizlenmemeli.
- [ ] Furniture placement sırasında filtre çalışıyor. Kat değiştirirken ve yeni harita/JSON açarken eski gizleme kalmıyor.
- [ ] Filtreyle gizlenmiş nesneler JSON'a kayıplı yazılmıyor; tekrar açınca tüm sprite verileri bulunuyor.

## 6 — JSON, performans, genel kontroller
- [ ] v1.3 JSON kopyasını aç; imported base, kullanıcı düzenlemeleri, H ve Z korunuyor.
- [ ] v1.4 JSON kaydet, yenile ve aynı medyayla aç. Manuel Draw order, yerleşim, View Filters ve yükseklikler korunuyor. Yeni JSON schema v5; eski sürüme geri dönersen manuel sıra bilgisi kaybolabilir.
- [ ] Geçersiz/bozuk JSON hata veriyor; mevcut açık harita silinmiyor.
- [ ] 64×64 ve 128×128 alanlarda pan, zoom, yükselti, seçim, arama ve çok katlı çizim; Performance Stats ile önceki sürümle FPS/frame time kıyasla. Low/Medium/High denenmeli.
- [ ] Dark/light, panel aç/kapa, Getting Started, Feedback, Support ve Debug/Audit dev üzerinde çalışıyor.
- [ ] Üretim sitesi pzdecorator.org halen 1.3.0; dev kabulü sonrası ayrı yayın kararı.

## Otomatik testler
```bash
tsc -p tsconfig.json
node tests/core-regression.cjs
node tests/catalog-regression.cjs
node tests/editor-regression.cjs
PZ_TEST_MODULES=/tmp/pz-tools node tests/browser-smoke.cjs
```
Son komut için test bağımlılıkları: `npm install --prefix /tmp/pz-tools puppeteer-core @sparticuz/chromium`. Testler sentetik sprite/oda/medya fixture'ları kullanır, gerçek PZ dosyalarını veya macOS/Firefox gerçek ortamını doğrulamaz. Gerçek oyun verisi sınıflandırma, görünüm eşleştirmesi ve performans sonuçları kullanıcı kabulünün parçasıdır.
