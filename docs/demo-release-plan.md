# SB Giyim demo yayın planı

Denetim, GitHub `main` dalındaki `5db694b5ffff18e9f92e29637ca5f478184fc06a` sürümünü temel alıyor. İlk yayın, kart bilgisi toplamayan ve ücret çekmeyen bir ödeme simülasyonu. Yayın kararı, veritabanı ve uygulama değişiklikleri aynı sürümde doğrulandıktan sonra verilecek.

| Sıra | Aşama | Kapsam ve geçiş ölçütü |
|---|---|---|
| 1 | Veritabanı | Boş kurulum ve mevcut şemanın yükseltilmesi, Prisma model uyumu, Auth profil trigger’ı, kısıtlı çalışma rolü, Data API profil izinleri, sepet ve ödeme kısıtları. Gerçek demo ortamında Auth ve rol doğrulaması, yayın öncesi ayrıca yapılır. |
| 2 | Backend | Checkout onayı, sunucuda sabit demo modu, sepet sahipliği ve birleştirme, sipariş ve ödeme geçişleri, tekrar deneme, 3D Secure, stok ve kupon, süresi dolan sipariş ve iade. Ödeme ile sipariş sonucu tek işlemde yazılır. Her terminal durumun atomik olarak bir kez gerçekleştiği PostgreSQL testinde kanıtlanır. Demo modunda Stripe çağrısı sıfırdır. Sunucu doğrulaması, paylaşımlı rate limit, medya dosyası imzası ve işlem logları da bu aşamada ele alınır. |
| 3 | Frontend ve mobil | Ödeme sonucunu sunucudan al, yeniden denemeyi ve sipariş görüntülemeyi tamamla. Müşteri ve admin ekranlarında demo durumu tutarlı olsun. Ürün görselleri, stok bildirimi, bülten ve iade akışlarında görünen seçenekleri gerçek işlevlerle eşleştir. 320, 375, 768 ve 1440 pikselde klavye, odak yönetimi, form hata duyuruları, taşma, kırık bağlantı ve görsel kontrolü geçsin. |
| 4 | Testler | Temiz CI’da TypeScript, lint, birim testleri, PostgreSQL entegrasyonu, üretim derlemesi ve Playwright geçsin. İki müşteri ve admin ile kayıt, oturum, sepet birleştirme, ödeme başarı/red/3D Secure/zaman aşımı, son stok, kupon, tekrarlı sonuç, cron ve iade testleri tamamlanır. |
| 5 | Genel denetim | Bağımlılıklar, kimlik ve veri erişimi, medya, hız sınırı, kullanıcı mesajları, cron, e-posta, loglar ve geri dönüş denetlenir. P0 bulgular kapanır ve demo öncesi P1 maddelerinin test sonuçları kaydedilir. |
| 6 | Demo dağıtımı | Supabase ve Vercel hedefleri, Auth dönüş adresleri, `product-images` bucket’ı, Node sürümü, ortam değişkenleri ve zamanlayıcı doğrulanır. CI’dan geçen aynı commit dağıtılır. Kontrollü demo siparişleri, cron logu ve geri dönüş senaryosu kaydedilir. |

Cihazlar arası favoriler, gerçek stok bildirimi ve bülten, taşıyıcı entegrasyonu, ayrıntılı müşteri iade operasyonu, gelişmiş medya/varyant yönetimi ve analytics sonraki sürüm kapsamındadır. Demo arayüzünde bu işlevler için doğrulanmış bir işlem sonucu gösterilir.

## Veritabanı değişiklikleri

- `20260824093757_init_schema` ve `20260902130500_enable_rls_on_all_public_tables` Git geçmişinden geri alındı. Dosyaların SHA-256 değerleri Supabase’in Prisma kayıtlarıyla birebir eşleşiyor. Sekiz eksik tablo ve bağımlılıklarına ait yeni migration, bu tablolara başvuran eski migration’lardan önce çalışır.
- Auth kullanıcılarının profilleri FK ve profil trigger’ı ile eşlenir. İki ayrıcalıklı fonksiyon Data API dışındaki şemaya taşındı ve yürütme izinleri daraltıldı. Tarayıcıdaki `authenticated` rolü yalnızca kendi profilinin `id` ve `role` alanlarını okuyabilir. Uygulama için `sb_giyim_runtime` grup rolü veritabanı yönetim izinleri veya `BYPASSRLS` almaz. Uygulama katmanı müşteri sahipliği kontrollerini sunucu işlemlerinde uygulamaya devam eder.
- Kullanıcı ve misafir sepetleri kendi kimliklerinde benzersizdir. Yeni checkout için aynı sepetin en fazla bir bekleyen siparişi ve müşteri başına benzersiz deneme anahtarı olabilir. Yeni alanlar onay zamanı ve sürümü, kargo yöntemi ve tutarı, demo senaryosu, hata nedeni ve ödeme son geçerlilik zamanını saklayabilir. Eski kayıtlar bu alanlar boşken geçerlidir.
- Stok, kupon, fiyat, miktar ve iade tutarlarına veritabanı kısıtları eklendi. Paylaşımlı istek sayacı tablosu, backend aşamasında uygulama örnekleri arasındaki ortak sınır için kullanılabilir.

## Mevcut Supabase projesi için son geçiş koşulları

Mevcut projenin şema metadatası ve yedi migration kaydı salt okunur alındı. Prova, bu yapının yerel PostgreSQL kopyasına sentetik eski profil, sepet, ürün, sipariş ve ödeme kayıtları yerleştirilerek yapıldı. Canlı satır verileri kopyalanmadı.

`20260918190000_force_rls_and_auth_fk` migration’ının özgün dosyası açık. GitHub’daki dosya boş bir yer tutucu. Supabase’in kaydettiği SHA-256 değeri `71f19141f690200d3e7baca158c589f9ad35e1519547dbb8ea9b145217dd9a99`. Yeni migration’lar gözlenen FK ve RLS etkilerini tekrar kuruyor. Mevcut hedefin geçmişi için özgün dosya doğrulanmalı. Alternatif yayın hedefi, aynı migration zinciriyle kurulan ayrı bir demo Supabase projesidir.

Mevcut hedefte geçişten önce geri yüklenebilir bir yedek doğrulanır, canlı ön kontroller tekrarlanır ve gerçek Supabase bağlantısıyla prova tamamlanır. Deploy sonrasında uygulamanın `DATABASE_URL` değeri kısıtlı, ayrı bir login rolü kullanır. Bu login `sb_giyim_runtime` grubuna üye olur. Şema geçişlerine ait `DIRECT_URL` uygulamanın normal isteklerinde kullanılmaz. Gerçek Auth oturumlarıyla profil rolü, müşteri izolasyonu ve admin erişimi doğrulanır.

## Yerel doğrulama

- Temiz PostgreSQL 17 kurulumunda 11 migration uygulandı. Mevcut Supabase şemasını temsil eden kopyada 4 eksik migration uygulandı. Her iki ortamda Prisma model farkı boş ve ikinci çalıştırmada bekleyen migration yok. Gölge veritabanında migration zinciri aynı hedefte art arda iki kez tekrarlandı.
- Her iki veritabanında Auth trigger’ı, anonim rol, iki müşteri, admin ve uygulama rolü izinleri doğrulandı. 25 uygulama tablosunda RLS açık ve bunların 9’unda FORCE RLS etkin.
- Checkout SQL testleri aynı sepette ikinci bekleyen siparişi, tekrar kullanılan deneme anahtarını, sahipsiz sepeti, negatif kargoyu, eksik onay kaydını ve ödemeyi aşan iadeyi reddetti. Kapattıktan sonra yeni deneme ve ayrı müşteri için aynı anahtar kabul edildi.
- Eski sentetik kayıtlar korundu. Kısıtlı Prisma bağlantısı ile 16 ürün ve 64 varyant içeren seed çalıştı. TypeScript, ESLint ve 181 birim testi geçti.
