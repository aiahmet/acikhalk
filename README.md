# AçıkHak v0.2

AçıkHak, kamu hizmeti bilgilerini yalnızca resmi kaynak parçalarına dayanarak yanıtlayan, atıf doğrulamalı bir RAG asistanıdır.

v0.2 ile sistem; kaynak ingestion, admin inceleme, retrieval kalitesi, citation doğrulaması, privacy kontrolü ve observability açısından sertleştirildi.

## v0.2 Öne Çıkanlar

- URL ingestion pipeline (`pending/fetching/extracting/chunking/embedding/completed/failed`)
- Doküman lifecycle (`draft/reviewed/active/outdated/disabled`)
- Active-only retrieval + threshold + dedupe + source çeşitliliği + context bütçesi
- Retrieval debug çıktısı (score, chunk index, preview, refusal reason)
- Citation validator (chunkId zorunlu, URL/quote doğrulama, fallback citation builder)
- Refusal logic v2 (pre ve post generation)
- Source freshness check (`ok/changed/failed/removed`) + citation freshness badge
- Admin privacy config (`off/warn/redact/block`, no-retention, logging mode)
- Eval dashboard (`/admin/evals`) + `evalRuns` kayıtları
- Observability metrikleri (question/answer/refusal/error/failure oranları)
- Genişletilmiş test seti (43 test)

## Teknoloji

- Next.js App Router
- Clerk
- Convex + Vector Search
- OpenRouter
- Tailwind CSS
- Vitest

## Kurulum

1. Bağımlılıkları yükleyin:

```bash
npm install
```

2. Ortam değişkenlerini hazırlayın:

```bash
cp .env.example .env.local
```

3. En az şu değişkenleri doldurun:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `CLERK_JWT_ISSUER_DOMAIN`
- `NEXT_PUBLIC_CONVEX_URL`
- `CONVEX_DEPLOYMENT`
- `OPENROUTER_API_KEY`
- `NEXT_PUBLIC_ADMIN_EMAILS`

4. Convex geliştirme:

```bash
npm run convex:dev
```

5. Uygulama:

```bash
npm run dev
```

## Yönetim Ekranları

- `/admin`
  - kaynak ekleme/devre dışı bırakma
  - manual + URL ingestion
  - doküman lifecycle yönetimi
  - chunk önizleme, ingestion logları, retrieval test
  - freshness check, privacy config, observability
- `/admin/evals`
  - eval suite çalıştırma
  - geçmiş eval run metrikleri
  - run JSON export

## Doğrulama

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Mevcut durum:

- 43 test, tamamı geçiyor
- TypeScript hatası yok
- Build hatası yok

