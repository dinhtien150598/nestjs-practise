# docs/ — Thư viện tham khảo (tiếng Việt)

Mỗi file = 1 thư viện/tính năng bên ngoài mà project dùng. Mục tiêu: mở file là hiểu
**làm gì, cài gì, project dùng ở đâu, và những hố đã ngã rồi** (Gotchas).

## Thứ tự đọc gợi ý

1. **Nền móng**: 24 (tooling/ESM/rspack) → 01 (config) → 12 (logging)
2. **Pipeline & DB**: 02 → 03 → 04 (TypeORM) → 05 (Prisma) → 13 (cache)
3. **Auth & API**: 06 → 07 → 08 → 09 → 10 → 11
4. **Async & realtime**: 14 → 15 → 16 → 17 → 18 → 19 → 20 → 21 → 22
5. **Chất lượng & hạ tầng**: 23 (vitest) → 25 (docker) → 26 (observe)

## Bản đồ: tính năng → docs → code

| Tính năng (FEATURES.md)            | Docs               | Code tham khảo                                                               |
| ---------------------------------- | ------------------ | ---------------------------------------------------------------------------- |
| P1 Config + zod env                | 01                 | `apps/api/src/config/`                                                       |
| P1 Filters/Interceptors/Decorators | 02, 03             | `libs/common/src/`                                                           |
| P2 TypeORM blog domain             | 04                 | `libs/database/src/blog/`                                                    |
| P3 Prisma shop domain              | 05                 | `libs/database/src/shop/`, `libs/database/prisma/`                           |
| P4 Pipeline showcase               | 02, 03, 10, 11, 13 | `apps/api/src/modules/pipeline/`, `zod-demo/`                                |
| P5 Auth                            | 06, 07             | `apps/api/src/modules/auth/`                                                 |
| P6 Swagger/Health/Upload/HTTP      | 08, 09, 20, 21, 26 | `apps/api/src/setup/`, `modules/health/`, `media/`, `http-demo/`, `observe/` |
| P7 GraphQL                         | 22                 | `apps/api/src/modules/graphql/`                                              |
| P8 CQRS                            | 17, 16             | `apps/api/src/modules/posts/cqrs/`                                           |
| P9 Microservices                   | 19, 18             | `apps/api/src/micro/`, `apps/notification-service/`, `apps/gateway/`         |
| P10 Worker                         | 14, 15             | `apps/worker/src/`                                                           |
| P11 Testing                        | 23                 | `vitest.config.ts`, `apps/*/test/`, `**/*.spec.ts`                           |
| P12 Docker                         | 25                 | `docker-compose.yml`                                                         |

Quy ước chung của repo (đọc trước khi vào code): `docs/24-tooling.md`.
