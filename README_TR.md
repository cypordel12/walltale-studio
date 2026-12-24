# Walltale Studio — Proje Teslim Paketi

Bu klasör, MIS326 Web Programming final projesi için hazırlanmış, HTML/CSS/JavaScript tabanlı bir e-ticaret vitrini örneğidir. Site İngilizce arayüze sahiptir. Ürünler ve fiyatlar demo amaçlıdır; gerçek sipariş veya ödeme alınmaz.

## 1) Projeyi yerelde çalıştırma

1. ZIP dosyasını çıkarın.
2. Klasörü VS Code ile açın.
3. VS Code Live Server eklentisiyle `index.html` dosyasını başlatın. Alternatif olarak terminalde proje klasöründe `python -m http.server 5500` çalıştırıp `http://localhost:5500` adresini açın.
4. Tarayıcıda geliştirici araçlarının Console bölümünü kontrol ederek hata olmadığını doğrulayın.

`file://` üzerinden açmayın; ES module ve API istekleri için yerel HTTP sunucusu kullanın.

## 2) Firebase / Google Login kurulumu (teslim öncesi tamamlanmalı)

Google girişi gerçek Firebase Authentication entegrasyonuyla kodlandı. Ancak Firebase projesi sizin hesabınızda oluşturulmadığı için proje kimlik bilgileri bu pakette boş bırakılmıştır. Aşağıdaki adımları tamamlamadan Google butonu giriş yapamaz.

1. [Firebase Console](https://console.firebase.google.com/) üzerinden bir proje oluşturun.
2. Project Overview > Add app > Web seçeneğiyle web uygulaması ekleyin.
3. Authentication > Sign-in method içinden Google sağlayıcısını etkinleştirin.
4. Project settings > Your apps bölümündeki web config değerlerini `assets/js/firebase-config.js` dosyasındaki `apiKey`, `authDomain`, `projectId` ve `appId` alanlarına yazın.
5. Authentication > Settings > Authorized domains bölümüne yayın adresinizi ekleyin. Örnek: `kullaniciadi.github.io`. Yerelde test edecekseniz `localhost` alan adını ayrıca ekleyin.
6. Siteyi tekrar açıp Google sign-in akışını test edin.

Firebase web config, tarayıcı uygulamalarında kullanılan proje tanımlama bilgisidir; servis hesabı private key veya yönetici kimlik bilgisi değildir. Servis hesabı anahtarı kesinlikle bu projeye eklenmemelidir. Gerçek uygulamada Firebase Security Rules ve uygun alan adı kısıtlamaları da yapılandırılmalıdır.

## 3) GitHub Pages yayınlama

1. GitHub'da yeni bir repository oluşturun.
2. Bu klasörün içindeki dosya ve klasörleri repository kök dizinine yükleyin.
3. Repository > Settings > Pages bölümüne gidin.
4. Deploy from a branch seçin; `main` ve `/ (root)` seçerek kaydedin.
5. GitHub Pages'in verdiği `https://kullaniciadi.github.io/repository-adi/` adresini açın.
6. Bu tam domaini Firebase Authorized domains listesine ekleyin ve Google girişini yayında tekrar test edin.

Site göreli dosya yolları kullandığı için hem kullanıcı/repository alt yolunda hem kök dizinde yayınlanabilir.

## 4) Özellikler

- Home, Shop, Product Detail, Cart, About Us ve Account sayfaları.
- Responsive düzen: mobil, tablet ve masaüstü.
- JavaScript ile dinamik ürün kartları, arama, kategori/fiyat filtresi ve sıralama.
- Sepete ekleme, miktar değiştirme, ürün silme ve toplam hesaplama.
- Sepet ve favorilerin `localStorage` içinde saklanması.
- Tema seçimi (light/dark) ve kullanıcıya özel karşılama.
- E-posta ile yerel demo kayıt/giriş. Parola düz metin olarak değil, tarayıcı Web Crypto API ile türetilmiş SHA-256 özeti ve salt ile saklanır. Bu yine de gerçek üretim kimlik doğrulaması değildir; yalnızca ders demosudur.
- Google Sign-In: Firebase Authentication üzerinden, yapılandırma girildiğinde.
- Frankfurter API: TRY -> EUR ve TRY -> USD referans kurları dinamik yüklenir. Fiyat kartlarında yaklaşık EUR karşılığı, ana sayfada referans kurlar ve tarih gösterilir. API anahtarı gerekmez.
- Ürün değerlendirme bilgileri, favoriler, iletişim formu doğrulaması ve karanlık mod gibi bonus özellikler.

## 5) API kullanımı

Site, Frankfurter API v2 uç noktalarını kullanır:

- `https://api.frankfurter.dev/v2/rate/try/eur`
- `https://api.frankfurter.dev/v2/rate/try/usd`

İstekler `fetch()` ile yapılır. Dönen `rate` alanı, 1 TRY'nin hedef para birimi cinsinden referans değeridir; ürün fiyatının yaklaşık EUR karşılığını göstermek için TL fiyatı ile çarpılır. Tarih alanı da arayüzde gösterilir. Bu oranlar canlı alım-satım fiyatı değil, referans döviz kurlarıdır.

API dokümantasyonu: https://frankfurter.dev/

## 6) Marka / ürün varsayımları

- Marka: Walltale Studio
- Ürün: tekstil duvar dekorasyonu / wall tapestry
- Ölçü: 100 × 140 cm
- Kumaş: Oxford fabric
- Baskı: sublimation print
- Ürün isimleri, açıklamalar, görsel çizimleri, değerlendirmeler ve fiyatlar örnek katalog içeriğidir. Gerçek ürün/stok/fiyat olarak kabul edilmemelidir.

## 7) Önemli sınırlamalar

- Bu paket bir front-end ders projesidir; arka uç sipariş yönetimi, stok, kargo, ödeme altyapısı veya e-posta gönderimi yoktur.
- E-posta/şifre hesabı aynı tarayıcıdaki `localStorage` üzerinde demo amaçlı tutulur. Gerçek kullanıcı hesapları için sunucu tarafı güvenlik gerekir.
- Google Sign-In, Firebase yapılandırması yapılmadan çalışmaz. Bu kurulum proje sahibinin Firebase hesabında tamamlanmalıdır.
- Frankfurter servisinde geçici kesinti olursa döviz gösterimi için hata durumu gösterilir; ürünler ve sepet çalışmaya devam eder.

## 8) Sunumda anlatılabilecek kod noktaları

- `assets/js/products.js`: ürün kataloğu ve ürün sabitleri.
- `assets/js/app.js`: ürün çizimi, filtreleme, sepet, localStorage, API isteği ve tema.
- `assets/js/auth.js`: demo kayıt/giriş ve Firebase Google Auth.
- `assets/js/firebase-config.js`: Firebase web yapılandırması.
- `assets/css/styles.css`: tasarım sistemi ve responsive media queries.

## 9) Son kontrol listesi

- [ ] Firebase config değerlerini ekle.
- [ ] Google sağlayıcısını Firebase'de etkinleştir.
- [ ] `localhost` ve GitHub Pages domainini Authorized domains listesine ekle.
- [ ] Google ile giriş ve çıkış testini yerelde ve yayında yap.
- [ ] Shop aramasını, filtrelerini ve sıralamasını test et.
- [ ] Ürün detayından sepete ekle; miktarı artırıp azalt; ürünü sil.
- [ ] Sayfayı yenile ve sepetin korunduğunu doğrula.
- [ ] Mobil görünümde menüyü ve sayfaları kontrol et.
- [ ] API tarihini ve kur değerlerini kontrol et.
- [ ] GitHub Pages linkini rapora ve UBYS teslimine yaz.
- [ ] Proje kodunu sunumda açıklayabilecek şekilde gözden geçir.

**Ders notu:** Ödev yönergesi AI tarafından üretilen kodun %30'u aşması halinde ceza olabileceğini belirtiyor. Bu nedenle teslimden önce kodu satır satır inceleyin, hocanın izin verdiği ölçüde kendi düzenlemelerinizi yapın ve kullandığınız kodun nasıl çalıştığını anlayın.
