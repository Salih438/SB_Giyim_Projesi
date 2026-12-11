# Demo katalog genişletmesi

Genişletme 34 ayrı ürün ekler. Her üründe tek renk ve dört beden bulunur. Mevcut ürün kimliği `seed-<slug>`, SKU biçimi `SB-<SLUG>-<BEDEN>` ve fiyat birimi kuruş kullanılır. Ürün başına açıklama, kategori, renk ve beden başına ilk stok katalog tanımındadır. [Katalog tanımı](../prisma/seed/catalog-expansion-data.ts)

| Ana kategori | Başlangıç | Yeni ürün | Toplam |
|---|---:|---:|---:|
| Erkek | 6 | 12 | 18 |
| Kadın | 6 | 12 | 18 |
| Çocuk | 4 | 10 | 14 |
| **Toplam** | **16** | **34** | **50** |

Yeni kayıtlar 136 varyant, 136 stok satırı, 1.980 başlangıç adedi ve 34 ana görsel yer tutucusu içerir. Seed mevcut kimlikleri korur, çakışan adları ve SKU’ları raporlar ve yeni kayıtları tek işlemde ekler.

## PowerShell komutları

```powershell
npm run seed:catalog:expand
npm run seed:catalog:expand -- --photos
```

İlk komut ürün ve dosya ön kontrolünü çalıştırır. İkinci komut mevcut Storage nesnelerini de salt okunur kontrol eder. Yerel Supabase test hedefi açıkken `--apply-local` yeni kayıtları ekler. `--apply-local --photos` ayrıca yerel Storage’a yükler, içerik eşleşmesini doğrular ve yalnızca yönetici tarafından değiştirilmemiş seed kaydını bağlar. Uygulama rolü, `DATABASE_URL`, `DIRECT_URL` ve Auth adresi yazmadan önce doğrulanır.

## Fotoğraf dosyaları

34 ürün ayrı ImageGen çağrılarıyla üretildi. Ortak çekim tarifi 4:5 dikey kadraj, `#f0e8de` açık nötr fon, sol üstten yumuşak stüdyo ışığı, doğal kumaş dokusu ve tamamı kadrajda tek giysi. İnsan, askı, aksesuar, yazı ve filigran kullanılmadı. Ürün başına renk ve kesim tarifi `photoSubject` alanındadır. [Çekim tarifleri](../prisma/seed/catalog-expansion-data.ts)

Dosyalar `public/images/demo-catalog/<slug>.webp` konumunda, 960 × 1200 çözünürlükte ve Git dışında tutulur. Sabit Storage anahtarı `product-images/demo-catalog/v1/<slug>.webp` biçimindedir. Doğrulanmış URL bulunana kadar uygulama SB yer tutucusunu gösterir. [Storage yükleme davranışı](https://supabase.com/docs/guides/storage/uploads/standard-uploads)

## Yerel uygulama ve bulut ön kontrolü

Yerel PostgreSQL `127.0.0.1:54322` ve Supabase `127.0.0.1:54321` üzerinde ilk çalıştırma 34 ürün, 136 varyant, 136 stok kaydı ve 34 ana görsel ekledi. İlk 16 ürünün veritabanı kayıtları ve kaynak WebP checksum’ları karşılaştırmada aynı kaldı. Yeni 34 görselin Storage içeriği yerel dosyayla SHA-256 düzeyinde eşleşti. İkinci çalıştırma yeni kayıt eklemedi ve değiştirilmiş stok ile yönetici galerisini korudu.

Bulut ön kontrolü 16 aktif üründen 50’ye çıkış planında ad, kimlik veya SKU çakışması bulmadı. 34 kaynak dosyanın tamamı hazır, buluta yüklenen dosya sayısı sıfır. Açık yayın koşulları dört migration, tarihsel checksum farkı, `sb_giyim_runtime` rolünün eksikliği, mevcut bağlantının `BYPASSRLS` yetkisi ve `product-images` bucket’ının eksikliğidir.

TypeScript, ESLint, 221 Vitest testi ve üretim derlemesi geçti. Chromium’da 375 ve 1440 px genişliklerde ilk sayfa 12 ürün ve 12 görsel istedi. Son sayfa 2 ürün gösterdi. Kategori geçişleri, arama, fiyat sıralaması, renk gösterimi ve görsel hatasında SB yer tutucusu doğrulandı.
