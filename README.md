# SB Giyim

Next.js mağaza ve yönetim paneli. İlk yayın, Supabase Auth ve PostgreSQL kullanan bir ödeme simülasyonudur. Demo akışında kart bilgisi alınmaz ve tahsilat yapılmaz.

## Windows geliştirme

Node.js 24 ve npm ile bağımlılıkları kurun. Yerel ortam dosyanızda aynı Supabase projesine ait Auth ve PostgreSQL bağlantı ayarlarını tanımlayın. `DATABASE_URL` uygulama için kısıtlı bağlantıyı, `DIRECT_URL` Prisma geçiş bağlantısını gösterir. [Günlük geliştirme ve yayın koşulları](docs/demo-release-plan.md)

```powershell
npm ci
npm run dev
```

Mağazayı `http://localhost:3000` üzerinden açın. Yazmalı Playwright ve PostgreSQL senaryoları yerel Supabase test ortamında çalıştırılır.

## Doğrulama ve görseller

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

`npm run seed:images` yerel katalog dosyalarını salt okunur denetler. Repoda bulunmayan fotoğraflar için mağazada SB yer tutucusu görünür. [Görsel aktarım ön kontrolü ve denetim](docs/system-release-audit.md) · [Doğrulama kaydı](docs/verification-log.md)
