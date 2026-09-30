# 26. @nestjs/observe (observability — experimental)

Instrument của Nest: metrics/tracing/logs hội tụ về OpenTelemetry.

## Là gì & cung cấp gì

`@nestjs/observe` (0.3.3, **0.x — experimental**): `ObserveInstrument` truyền vào
`NestFactory.create(AppModule, { instrument })` — tự thu span/metric quanh bootstrap,
request lifecycle, provider init. Bản scaffold `nest new` có flag `--observe`.

## Cài đặt

```bash
pnpm add @nestjs/observe
```

## Trạng thái trong project

**Chưa bật.** Đã cài dependency (xem package.json) nhưng api bootstrap chưa truyền
`instrument` — hành vi 0.x còn thay đổi, không muốn nó chặn cam kết "0 warning, boot sạch".
Đây là mục optional trong FEATURES.md.

## Muốn bật thử (khung chung)

```ts
// main.ts
import { ObserveInstrument } from '@nestjs/observe';

const app = await NestFactory.create(AppModule, {
  instrument: new ObserveInstrument({
    /* exporter: console / OTLP endpoint */
  }),
});
```

Lưu ý: cấu hình chính xác từng option lấy từ README của package tại thời điểm dùng —
API 0.x chưa ổn định, đừng copy mù từ bài viết cũ.

## Gotchas

- 0.x = breaking change bất kỳ lúc nào; pin chính xác version khi bật.
- Instrument thêm span quanh mọi lifecycle — log sẽ "nhiều lên"; tách exporter theo môi trường
  (dev: console, prod: OTLP collector).
- Nếu bật mà build/boot phát warning mới → coi như vi phạm cam kết zero-warning của repo:
  bật ở branch riêng trước.
- Dự phòng thay thế đã được dùng trong project: pino (docs/12) cho logs + terminus
  (docs/09) cho health — đủ cho phần lớn nhu cầu trước khi cần tracing đầy đủ.

## Links

- https://github.com/nestjs/nest (thư mục packages/observe)
- https://opentelemetry.io/docs/languages/js/
