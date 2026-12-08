# SB Giyim yayın öncesi denetimi

8 Aralık 2026. Başlangıç `main` ve `a97d989`. Çalışma ağacındaki önceki düzenlemeler korundu. Yazmalı tarayıcı, Auth, Storage ve PostgreSQL kontrolleri yalnızca `127.0.0.1:54321` ve `127.0.0.1:54322` ile çalıştırıldı.

## Bulgular

| Öncelik | Etki ve düzeltme | Doğrulama |
|---|---|---|
| P1 | Temiz klonda takip dışı WebP yolları kırık ürün görseli üretebiliyordu. Mağaza, sepet, arama ve ürün galerisi eski seed yollarını marka yer tutucusuna çeviriyor. Geçerli yönetici fotoğrafı ve kayıtlı URL korunuyor. [Görsel çözücü](../src/lib/catalog/demo-catalog-image.ts) · [Görsel bileşeni](../src/components/storefront/product-display-image.tsx) | Dosyasız üretim testi, birim testleri ve aynı 16 dosyayla yerel Storage ölçümü. |
| P1 | Katalog seed’i fotoğraf dosyaları olmadan duruyordu ve mevcut envanter miktarını başlangıç değerine döndürüyordu. Seed artık yalnızca boş galerilere yer tutucu ve yeni varyanta ilk stok kaydını ekliyor. [Seed](../prisma/seed/products.ts) | Dosyasız doğrulama ve mevcut stok koruma kontrolü. |
| P1 | Tekrarlı ve geçersiz filtre parametreleri listeleme iş akışını durdurabiliyordu. Kamuya açık sorgu parametreleri sınırlandı. Bilinmeyen kategori boş sonuç gösteriyor. [Filtreler](../src/lib/catalog/storefront-product-filters.ts) | Hatalı URL elde edilen gerçek HTTP 200 ve Vitest. |
| P1 | Arşivlenen varyant aynı sepet satırından siparişe dönüşebiliyordu. Satışta olmayan varyant sepete eklenemiyor ve rezervasyonda reddediliyor. Envanterin atomik güncellemesi liste durumunu da denetliyor. [Sipariş rezervasyonu](../src/lib/services/order-reservations.ts) · [Envanter](../src/lib/repositories/prisma/inventory.prisma.repository.ts) | PostgreSQL’de sepet satırı, stok ve kuponun korunduğu test. |
| P2 | Ürün bağlantılarının ön yüklemeleri ilk görünümde çok sayıda sorgu çalıştırıyordu. Kartlar istekleri tıklamaya kadar bekletiyor, ilk iki liste görseli yüksek öncelikli ve görsel boyutları gerçek sütun genişliğine uyuyor. Kategori ağacı bir defada okunuyor ve alt kategori çözümünde yeniden kullanılıyor. [Kart](../src/components/storefront/product-card.tsx) · [Kategori deposu](../src/lib/repositories/prisma/category.prisma.repository.ts) | Üretim Chromium ölçümleri, kategori ve filtre tarayıcı testleri. |
| P2 | Geçersiz fiyat aralığı bir sonraki adımı göstermiyordu. Form hata mesajını duyuruyor ve filtre temizleme arama ile sıralamayı koruyor. Çerez paneli mobilde daha az alan kaplıyor ve sepete öncelik veriyor. [Filtre paneli](../src/components/storefront/product-filter-sidebar.tsx) · [Çerez paneli](../src/components/storefront/cookie-banner.tsx) | 375, 768 ve 1440 px tarayıcı senaryoları. |
| P2 | Sayaç zaman damgası yuvarlandığında 60 saniyelik pencere için 61 saniye bildirilebiliyordu. Atomik sayaç sonucu pencere uzunluğuyla sınırlandı. [Sayaç](../src/lib/repositories/prisma/rate-limit.prisma.repository.ts) | İki PostgreSQL bağlantısında eşzamanlı istek ve süre sonu testi. |
| P2 | Varsayılan Next.js sekme ikonu ve referanssız şablon dosyaları izleniyordu. Başlık, altbilgi, yönetici menüsü, yer tutucu ve sekme ikonu aynı SB monogramını kullanıyor. [Monogram](../src/components/ui/sb-monogram.tsx) · [İkon rotası](../src/app/icon.tsx) | Üretimde `/icon` PNG ve `/favicon.ico` HTTP 404. |
| P2 | Eski ekran yakalama betiği kişisel bir dizine çıktı veriyor ve varsayılan uygulamayı kullanıyordu. Çıktı yok sayılan `docs/screenshots` klasörüne taşındı. Veri oluşturan betik yerel PostgreSQL, Auth ve ayrı bir test uygulaması adresi istiyor. [Ekran yakalama betiği](../scripts/capture_screenshots.ts) | Hedef denetimi kod incelemesi. Ekranlar yerel Playwright ile doğrulandı. |

Auth proxy ve sunucu eylemlerinde oturum ve rol kontrolleri, admin medya servisinde içerik doğrulama, cron yetkisi, demo ve Stripe ayrımı, sipariş idempotansı ve işlem sınırları incelendi. Hesap ve sepet oturuma özel kalıyor. CI’daki migration, şema karşılaştırması, yetki ve üretim kontrolleri korunuyor. [CI](../.github/workflows/ci.yml) · [PostgreSQL senaryoları](../tests/integration/demo-checkout.postgres.ts)

## Katalog görsel aktarım ön kontrolü

`npm run seed:images` 16 yerel dosyayı WebP içerik, çözünürlük, boyut ve SHA-256 ile denetler. `npm run seed:images -- --inspect-target` aynı proje eşleşmesini doğrular ve salt okunur PostgreSQL işlemi ile Storage GET kullanır. Eksik ürün, korunan yönetici galerisi, seed yer tutucusu, bağlanmış kayıt ve farklı Storage içeriği çıktıda ayrı görünür. Kararlı anahtar `product-images/demo-catalog/v1/<slug>.webp` biçimindedir. Yerel dosyalar, transfer paketleri ve ekran çıktıları Git dışında kalır. [Ön kontrol](../prisma/seed/images.ts) · [Supabase yükleme belgeleri](https://supabase.com/docs/guides/storage/uploads/standard-uploads)

## Üretim performansı

Her satır üç Chromium ölçümünün medyanıdır. Soğuk ölçüm yeni tarayıcı önbelleği, sıcak ölçüm aynı sayfanın yeniden yüklenmesidir. Üretim derlemeleri eşdeğer yerel veriyi kullandı. Önceki derleme yerel dosyayı, sonraki derleme aynı WebP baytlarının yerel Supabase Storage kopyasını kullandı. SQL sayısı tarayıcı ön yüklemelerinin oluşturduğu sorguları da içerir. TTFB ve LCP milisaniyedir.

| Genişlik | Sayfa | SQL soğuk / sıcak önce → sonra | TTFB soğuk / sıcak önce → sonra | LCP soğuk / sıcak önce → sonra |
|---:|---|---:|---:|---:|
| 375 | Ana sayfa | 17 / 17 → 14 / 14 | 30 / 22 → 17 / 25 | 120 / 72 → 124 / 92 |
| 375 | Katalog | 43 / 43 → 15 / 15 | 14 / 10 → 9 / 8 | 120 / 56 → 112 / 52 |
| 375 | Ürün | 17 / 17 → 14 / 14 | 18 / 11 → 12 / 16 | 128 / 44 → 140 / 52 |
| 375 | Sepet | 6 / 6 → 5 / 5 | 13 / 11 → 10 / 7 | 152 / 56 → 164 / 52 |
| 375 | Hesap | 14 / 14 → 13 / 13 | 33 / 32 → 36 / 31 | 216 / 84 → 232 / 84 |
| 1440 | Ana sayfa | 19 / 19 → 15 / 15 | 18 / 17 → 16 / 14 | 132 / 80 → 140 / 76 |
| 1440 | Katalog | 55 / 55 → 15 / 15 | 8 / 9 → 9 / 9 | 120 / 72 → 152 / 68 |
| 1440 | Ürün | 23 / 23 → 18 / 17 | 16 / 13 → 14 / 11 | 140 / 56 → 160 / 64 |
| 1440 | Sepet | 15 / 15 → 11 / 11 | 9 / 8 → 7 / 6 | 148 / 56 → 140 / 48 |
| 1440 | Hesap | 20 / 20 → 17 / 16 | 38 / 27 → 29 / 33 | 164 / 72 → 196 / 84 |

375 px’de LCP öğesi iki derlemede de Çocuk Kapitone Yelek fotoğrafıydı. Kaynak boyutu 8.188 bayttan 7.144 bayta, ağ başlangıç beklemesi 24 ms’den 13 ms’ye ve indirme sonrası çizim beklemesi 87 ms’den 82 ms’ye indi. Katalog CLS medyanı sıfırdı. Ürün detayı ve bazı soğuk masaüstü yüklemelerinde LCP arttı. Önceki 548 ms gözlemi geliştirme sunucusunda alınmıştı. [LCP ölçüm bileşenleri](https://web.dev/articles/optimize-lcp)

## Açık yayın koşulları

- Bulutta 11 migration’ın 7’si uygulanmış. `checkout_cart_id`, kısıtlı çalışma rolü ve `product-images` eksik. `20260918190000_force_rls_and_auth_fk` checksum uyuşmazlığı sürüyor. Bulut Storage’a yükleme ve oturumlu bulut checkout doğrulaması yapılmadı. [Demo yayın planı](demo-release-plan.md)
- Güncel `npm audit` toplam 15 bildirim verdi. İki kritik bildirim Vitest ve tinypool geliştirme zincirinde. Üretim ağacında Prisma CLI zincirinde dört yüksek bildirim var.
- 10 dakikalık cron sıklığı ve Auth dönüş izin listesi gerçek yayın hedefinde doğrulanacak. [Yayın koşulları](demo-release-plan.md)

## GitHub kapsamı

`origin/main...HEAD` karşılaştırması 0 / 0. Gönderilmeyi bekleyen commit ve WebP ekleyen ara commit yok. Stage’de yalnızca beş şablon SVG’sinin ve eski favicon’un silinmesi var. Yerel kopyaları `.local-assets/next-template/` içinde saklanıyor.

16 WebP, yerel aktarım kaynakları, ekran görüntüleri ve test/derleme çıktıları yok sayılıyor. `.env` ve `.env.local` yerelde. Migration, seed, CI, lock dosyası ve gerekli dokümantasyon takip kapsamında. Aşağıdaki 130 yol, mevcut çalışma ağacıyla HEAD arasındaki fark ve yeni kaynak dosyalarıdır.

```text
M  .gitignore
M  AGENTS.md
M  docs/demo-release-plan.md
A  docs/system-release-audit.md
M  docs/verification-log.md
M  next.config.ts
M  package-lock.json
M  package.json
M  playwright.config.ts
A  prisma/seed/images.ts
M  prisma/seed/index.ts
M  prisma/seed/products.ts
D  public/file.svg
D  public/globe.svg
D  public/next.svg
D  public/vercel.svg
D  public/window.svg
M  scripts/capture_screenshots.ts
M  src/app/(admin)/admin/(dashboard)/products/[id]/edit/page.tsx
M  src/app/(admin)/admin/(dashboard)/products/new/page.tsx
M  src/app/(admin)/admin/login/page.tsx
M  src/app/(storefront)/(auth)/forgot-password/page.tsx
M  src/app/(storefront)/(auth)/login/page.tsx
M  src/app/(storefront)/(auth)/register/page.tsx
M  src/app/(storefront)/(auth)/reset-password/page.tsx
M  src/app/(storefront)/account/addresses/page.tsx
M  src/app/(storefront)/account/layout.tsx
M  src/app/(storefront)/account/loading.tsx
M  src/app/(storefront)/account/orders/page.tsx
M  src/app/(storefront)/account/page.tsx
M  src/app/(storefront)/account/privacy/page.tsx
M  src/app/(storefront)/account/profile/page.tsx
A  src/app/(storefront)/cart/loading.tsx
M  src/app/(storefront)/category/[slug]/page.tsx
M  src/app/(storefront)/error.tsx
M  src/app/(storefront)/layout.tsx
D  src/app/(storefront)/loading.tsx
M  src/app/(storefront)/page.tsx
M  src/app/(storefront)/pages/[slug]/page.tsx
A  src/app/(storefront)/products/(listing)/loading.tsx
A  src/app/(storefront)/products/(listing)/page.tsx
M  src/app/(storefront)/products/[id]/page.tsx
D  src/app/(storefront)/products/loading.tsx
D  src/app/(storefront)/products/page.tsx
M  src/app/api/cron/expire-pending-orders/route.ts
M  src/app/api/webhooks/stripe/route.ts
M  src/app/auth/callback/route.ts
D  src/app/favicon.ico
A  src/app/icon.tsx
M  src/app/layout.tsx
M  src/app/robots.ts
M  src/app/sitemap.ts
M  src/components/admin/admin-sidebar.tsx
M  src/components/admin/product-form.tsx
M  src/components/storefront/cart-drawer.tsx
M  src/components/storefront/cart-page-view.tsx
M  src/components/storefront/cookie-banner.tsx
M  src/components/storefront/demo-payment-panel.tsx
M  src/components/storefront/favorites-view.tsx
M  src/components/storefront/product-card.tsx
M  src/components/storefront/product-detail-view.tsx
A  src/components/storefront/product-display-image.tsx
M  src/components/storefront/product-filter-sidebar.tsx
M  src/components/storefront/product-media-gallery.tsx
M  src/components/storefront/product-placeholder.tsx
M  src/components/storefront/quick-view-modal.tsx
M  src/components/storefront/search/mobile-search-modal.tsx
M  src/components/storefront/search/search-autocomplete-dropdown.tsx
M  src/components/storefront/storefront-footer.tsx
M  src/components/storefront/storefront-navbar.tsx
A  src/components/ui/sb-monogram.tsx
M  src/lib/actions/admin.auth.actions.ts
M  src/lib/actions/admin.media.actions.ts
M  src/lib/actions/admin.order.actions.ts
M  src/lib/actions/admin.product.actions.ts
M  src/lib/actions/storefront.auth.actions.ts
M  src/lib/actions/storefront.cart.actions.ts
M  src/lib/actions/storefront.checkout.actions.ts
M  src/lib/actions/storefront.coupon.actions.ts
M  src/lib/actions/storefront.review.actions.ts
M  src/lib/cart/cart-session.ts
A  src/lib/catalog/demo-catalog-image.ts
A  src/lib/catalog/storefront-product-filters.ts
M  src/lib/email/resend/resend.email.provider.ts
A  src/lib/hooks/use-hydrated.ts
M  src/lib/repositories/interfaces/address.repository.interface.ts
M  src/lib/repositories/interfaces/demo-checkout.repository.interface.ts
M  src/lib/repositories/interfaces/inventory.repository.interface.ts
M  src/lib/repositories/interfaces/order.repository.interface.ts
M  src/lib/repositories/interfaces/types.ts
M  src/lib/repositories/prisma/address.prisma.repository.ts
M  src/lib/repositories/prisma/cart.prisma.repository.ts
M  src/lib/repositories/prisma/category.prisma.repository.ts
M  src/lib/repositories/prisma/demo-checkout.prisma.repository.ts
M  src/lib/repositories/prisma/inventory.prisma.repository.ts
M  src/lib/repositories/prisma/order.prisma.repository.ts
M  src/lib/repositories/prisma/product.prisma.repository.ts
A  src/lib/repositories/prisma/rate-limit.prisma.repository.ts
M  src/lib/repositories/prisma/variant.prisma.repository.ts
M  src/lib/security/rate-limiter.ts
M  src/lib/services/cart.service.ts
M  src/lib/services/category.service.ts
A  src/lib/services/customer-account.server.ts
A  src/lib/services/customer-account.service.ts
M  src/lib/services/order-reservations.ts
M  src/lib/services/payment/demo-checkout.service.ts
M  src/lib/services/product_image.service.ts
M  src/lib/services/product.service.ts
A  src/lib/services/storefront-catalog.server.ts
A  src/lib/site-origin.ts
A  src/lib/storage/product-image-limits.ts
A  src/lib/storage/product-image.ts
M  src/lib/storage/supabase-storage.ts
A  src/lib/supabase/storefront-user.ts
M  src/lib/validations/cms.validation.ts
M  src/lib/validations/order.validation.ts
M  src/lib/validations/validator.ts
M  src/proxy.ts
M  tests/e2e/demo-frontend.local.spec.ts
M  tests/e2e/storefront-smoke.spec.ts
M  tests/integration/database-access.sql
M  tests/integration/demo-checkout.postgres.ts
M  tests/unit/routes/cron_route_security.test.ts
M  tests/unit/security/action_rate_limiting.test.ts
A  tests/unit/security/product_image.test.ts
A  tests/unit/security/release_auth.test.ts
A  tests/unit/services/customer-account.test.ts
A  tests/unit/services/demo-catalog-image.test.ts
A  tests/unit/services/storefront-product-filters.test.ts
M  tsconfig.json
```
