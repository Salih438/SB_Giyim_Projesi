# Demo yayın geçiş provası

**Karar: BEKLET.** Mevcut Supabase Cloud projesi için özgün tarihsel SQL ve satır verisi içeren bir yedeğin izole geri yükleme kanıtı eksik. Denetlenen dal `main`, yerel HEAD ve `origin/main` `4e413611b703346e9841b639e1885d8e888f9c13`. 50 ürünlük aday çalışma ağacındaki katalog genişletmesini de içeriyor. GitHub CI yalnızca commit’teki sürüm için başarılı. [CI koşusu](https://github.com/Salih438/SB_Giyim_Projesi/actions/runs/48030170827)

## Bağlantı hedefleri

| Çalıştırma | PostgreSQL | Auth ve Storage |
|---|---|---|
| Normal Next.js ve seed | `aws-0-eu-central-1.pooler.supabase.com:6543` | `eyjwpyzhbnzrjugwctuw.supabase.co:443` |
| Prisma CLI `migrate status` | `aws-0-eu-central-1.pooler.supabase.com:5432` | — |
| Yerel uygulama ve entegrasyon testleri | `127.0.0.1:54322` | `127.0.0.1:54321` |
| Boş şema provası | `127.0.0.1:55432` | En küçük Auth SQL fikstürü |
| Geri yüklenmiş şema ve sentetik veri provası | `127.0.0.1:55433` | En küçük Auth SQL fikstürü |

Normal Next.js ve Prisma çalıştırmaları, ilgili PowerShell işlem değişkenlerini devralıyor. Bulut proje referansı `eyjwpyzhbnzrjugwctuw`. Bulut `migrate status` bekleyen migration bulunduğundan 1 döndürdü. Doğrudan SQL, 16 aktif ürün ve mevcut bağlantıda `BYPASSRLS` ile runtime grup üyeliğinin yokluğunu doğruladı. `checkout_cart_id` ve bu sütuna ait indeksler, `rate_limit_buckets`, `sb_giyim_runtime` ve `product-images` bucket’ı mevcut değildi. Auth API ayar uç noktası erişilebilir. Yayın geri dönüş izin listesi ve barındırılan e-posta teslimi bu kontrolden doğrulanamaz.

### Bulutta uygulanan yedi migration

- `20260824093757_init_schema`
- `20260902120700_add_shipping_addresses_reviews_coupons`
- `20260902125500_add_order_coupon_fields`
- `20260902130500_enable_rls_on_all_public_tables`
- `20260911140000_add_shipping_snapshot_and_coupon_usage`
- `20260918190000_force_rls_and_auth_fk`
- `20261017120000_enable_missing_rls`

### Bulutta bekleyen dört migration

- `20260902130000_restore_schema_prerequisites`
- `20261128000100_reconcile_runtime_access`
- `20261128000200_add_rate_limits`
- `20261130090000_prepare_demo_checkout`

## Özgün SQL araması

Bulutun kayıtlı değeri `71f19141f690200d3e7baca158c589f9ad35e1519547dbb8ea9b145217dd9a99`. SQL aramasında 19 yerel ref, 13 farklı reflog commit’i, dosyanın tam Git geçmişi, GitHub’daki iki dal, etiket listesi ve PR #1’in head ve merge ref’leri kontrol edildi. Yerel Git’te 1 MiB’a kadar olan 1.141 blob içinde eşleşme bulunmadı. Çalışma alanı, erişilebilir kullanıcı klasörlerindeki proje yedekleri ve VS Code yerel geçmişi de arandı. İndirilen katalog ZIP’i bir katalog paketi içeriyor. Satır verisi içeren geri yüklenebilir veritabanı yedeği bulunmadı.

| Aday ve kaynak | `Get-FileHash -Algorithm SHA256` | Sonuç |
|---|---|---|
| Çalışma ağacı, `cb63ff4`, `4e41361` ve `52b4f2b` commit’lerinde `migration.sql` | `2828a76a8d1ef17905776548e19eb7aff31ea6c1dd7d5d71e9c4eaf68e21bf49` | Tek Git blob’u. İçeriği `-- empty migration`. |
| PR #1 merge commit’i `bcd609c` | `2828a76a8d1ef17905776548e19eb7aff31ea6c1dd7d5d71e9c4eaf68e21bf49` | Aynı blob. GitHub’ın base64 verisi bayt olarak kaydedildi. |
| `force_rls.js`, `cb63ff4` geçmişi | `42bfa996b3765f3b79e03f36167b739038933696533142680180cf06722727aa` | Tarihsel yardımcı JavaScript dosyası. |

`20260824093757_init_schema` ve `20260902130500_enable_rls_on_all_public_tables` için çalışma kopyasındaki CRLF baytları farklı. `git archive` içinden alınan özgün Git baytları sırasıyla `f56315b66d5c61087485c7b2d20e1eb9d78804a0c1a3f73e0be61c69534a94ca` ve `a963c089d9ffafd4826def3c725d4b5fb29d5c7b576b5a70ace34297c8e0d05d` ile bulut kayıtlarını birebir karşılıyor. Üçüncü dosyanın eşleşmemesi Git blob’unda da sürüyor. [Tarihsel dosya](../prisma/migrations/20260918190000_force_rls_and_auth_fk/migration.sql) · [PR merge adayı](https://github.com/Salih438/SB_Giyim_Projesi/blob/bcd609c94f3ff88afda99dadf1759eac7608e4d7/prisma/migrations/20260918190000_force_rls_and_auth_fk/migration.sql)

## Migration provaları

| Hedef | Sonuç | Kanıt |
|---|---|---|
| Boş PostgreSQL 17 | 11/11 geçti | Prisma 6.19.3 `migrate deploy` ve `migrate status` başarılı. `migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code` fark bulmadı. Repo SQL testleri ve FK, zorunlu RLS, GRANT, profil trigger’ı, checkout kısıtları ve indeksleri geçti. |
| Bulut şema ve ACL tanımlarıyla kurulan sentetik PostgreSQL 17 | 7→11 geçti | Başlangıç yedi kaydı izole kopyada Prisma ile kuruldu. Dört olağan migration uygulandı, `status` güncel ve şema farkı boş. Sentetik eski sipariş, ödeme, sepet, ürün varyantı stoku ve kupon satırlarının parmak izleri aynı. Gerçek kısıtlı PostgreSQL login’i `BYPASSRLS` olmadan çalıştı. |
| Satır verisi bulunan gerçek yedeğin geri yüklenmesi | Engellendi | Buluttan yalnızca `pg_dump --schema-only --schema=public` ile SQL tanımları ve ACL alındı. Gerçek Auth ve Storage verisi geri yüklenmedi. |

Standart SQL fikstürü `anon` için `public` şemasının ada göre erişilebilir olmasını varsayıyor. Bulut ACL’sindeki `anon` şema erişimi daha dar. Sentetik kopyada aynı izinler, tabloların OID’leriyle çalışan bir fikstür kopyasında doğrulandı. Geçiş SQL’leri, repo fikstürü ve mevcut bulut migration kaydı değişmedi. Veritabanı testleri gerçek Supabase Auth kullanılan ayrı yerel ortamda çalıştı. [Geçiş SQL’leri](../prisma/migrations) · [İzin testleri](../tests/integration/database-access.sql)

## Derleme ve tarayıcı sonuçları

Temiz yayın adayında `npm ci`, Prisma generate, 34 ek ürün tanımı ve üretim derlemesi doğrulandı. Adayda yerel `.env` ve WebP dosyası yoktu. Yerel test kataloğunda 50 aktif ürün, Storage’a bağlı 34 ana görsel ve 16 eski yerel yol kaydı vardı. Temiz aday, test edilen Storage görselini yükledi ve eski yerel yol için SB yer tutucusunu gösterdi. Üç tarayıcıda örnek sayfalarda başarısız görsel isteği veya sayfa JavaScript hatası görülmedi. Önceki yarım kalmış koşunun iki sentetik katalog ürünü, kimlik ve fikstür alanları doğrulandıktan sonra yerelde arşivlendi.

Chromium Playwright paketi **24/25**. Supabase Auth kullanılan üretim derlemesinde iki ayrı sentetik müşteri `/account` ve `/account/orders` sayfalarında yalnızca kendi siparişini gördü. 375, 768 ve 1440 px’de Chromium, Firefox ve WebKit taşma göstermedi. **320 px’de katalog sayfalaması yatay taşıyor.** Chromium ve Firefox 325 px, WebKit 322 px ölçüldü. Taşan öğe `Sonraki` düğmesi. Kabul ölçütü, 50 ürünlü katalogda üç tarayıcıda da `scrollWidth <= 320` iken ileri ve geri sayfalama ile klavye odağının çalışması. [Sayfalama bileşeni](../src/components/storefront/product-pagination.tsx#L82) · [Playwright taşma testi](../tests/e2e/storefront-smoke.spec.ts#L123)

Üretim HTTP 404, canonical, robots.txt ve sitemap kontrolleri geçti. Aşağıdaki değerler yerel Chromium’da üç soğuk tarayıcı bağlamı ve üç sıcak yeniden yüklemenin medyanı. Sunucu önbelleği sıfırlanmadı. Katalog ilk sayfada 12 ürün gösterdi. 375 px’de Chromium 12, Firefox 6, WebKit 8 görsel istedi. Chromium’da ürün detayı ön isteği sıfırdı.

| Sayfa | 375 px LCP soğuk / sıcak | 1440 px LCP soğuk / sıcak |
|---|---:|---:|
| Katalog | 132 / 56 ms | 132 / 76 ms |
| Fırfır Yakalı Poplin Bluz | 144 / 56 ms | 168 / 76 ms |
| Kuşaklı Trençkot, görsel yer tutuculu | 180 / 52 ms | 172 / 84 ms |

375 px katalog LCP öğesi Çocuk Çizgili Uzun Kol Tişört görseli. Önceki 212→548 ms gözleminin 548 ms değeri geliştirme sunucusunda kaydedildi. Aynı türdeki önceki 16 ürünlük üretim ölçümü 112 / 52 ms idi. Karşılaştırmada katalog ve LCP görseli de değişti. [Önceki üretim ölçümü](system-release-audit.md#performans)

## Üretim bağımlılıkları

Tam npm denetiminde 15 bildirim, `npm audit --omit=dev` ile 4 yüksek bildirim ve sıfır kritik bildirim bulundu. Zincir `prisma@6.19.3 → @prisma/config@6.19.3 → deepmerge-ts@7.1.5 ve effect@3.21.0`. İki doğrudan duyuru işlemci tüketimi ve işlem kesintisi riski taşıyor. Temiz üretim derlemesindeki 49 `.nft.json` çalışma zamanı izi bu dört paketi içermedi. Repo kullanımı Prisma CLI ve CI adımlarında. Önce ayrı bir dalda Prisma’nın düzeltilmiş sürümü ve generate, migration, derleme doğrulanmalı. Yayındaki paketlemede CLI’ın yalnızca yetkili derleme veya geçiş ortamında kurulması da değerlendirilebilir. [deepmerge-ts duyurusu](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) · [Effect duyurusu](https://github.com/advisories/GHSA-7589-6fvf-x4pw)

## Yayın sırası

1. Mevcut bulut için önce özgün SQL’in tam SHA-256 eşleşmesini ve yetkili bir PostgreSQL/Auth yedeğinin ayrı hedefe geri yüklenmesini kanıtla. Gerçek yedekle dört migration, şema farkı, veri eşleşmesi ve kısıtlı rol kontrollerini tekrarla. Storage nesnelerinin ayrı kopyasını alıp örnek nesne geri yükleme ve SHA eşleşmesini doğrula. [Supabase yedek kapsamı](https://supabase.com/docs/guides/platform/backups)
2. Ayrı demo hedefi seçilirse önce boş migration zinciri ve kısıtlı uygulama login’ini doğrula. `npm run seed:catalog:expand -- --photos` ile eklemeleri salt okunur planla. Mevcut yazma komutu loopback’e kilitli. Onaylanacak hedefe özel aktarımda 16 temel ürünü ve 34 ek ürünü ürün kimliği ve SKU’ya göre doğrula. `product-images/demo-catalog/v1/<slug>.webp` altında 50 nesneyi yükledikten sonra içerik eşleşmesini kontrol edip görsel kayıtlarını bağla. İkinci çalıştırmada yeni ürün, varyant veya stok satırı oluşmamalı ve yönetici galerileri korunmalı. [Katalog ve Storage planı](demo-catalog-expansion.md)
3. Yayın hedefinin 10 dakikalık yetkili cron’unu, Auth dönüş izin listesini, SMTP teslimini ve gerekli ortam değişkenlerini doğrula. Vercel bağlantısı tekrar 403 döndürdü. Plan, barındırılan preview ve Auth e-postası açık. Hobby cron aralığı bu yapılandırmayı karşılamıyor. [Vercel cron sınırları](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) · [Supabase Auth SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
4. Mevcut hedef için uygulama komutları, başarı kontrolleri ve geri dönüş sırası ilk adım kanıtlandığında onaya sunulabilir. O sırada önceki uygulama sürümünü hazır tut, yeni yazımları durdur ve geri dönüş gerekirse uygulama ile veritabanı ve Storage’ı aynı doğrulanmış yayın öncesi noktaya al. Bu turda üretim geçişi başlatılmadı.
