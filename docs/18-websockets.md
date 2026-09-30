# 18. Socket.IO + Redis adapter (WebSocket gateway)

Realtime 2 chiều qua gateway của Nest, scale ngang bằng Redis pub/sub adapter.

## Là gì & cung cấp gì

`@nestjs/websockets` (12.1.1, cài tường minh) + `@nestjs/platform-socket.io` (12.1.1) +
`socket.io` (4.8.4) + `@socket.io/redis-adapter` (8.3.0) + `ioredis` (6):
`@WebSocketGateway`, lifecycle hooks, rooms, adapter.

## Cài đặt

```bash
pnpm add @nestjs/websockets @nestjs/platform-socket.io socket.io @socket.io/redis-adapter ioredis
# dev (test client):
pnpm add -D socket.io-client
```

## Cách project này dùng

- `apps/notification-service/src/gateways/notifications.gateway.ts`:
  - `@WebSocketGateway({ namespace: '/notifications', cors: {...} })`,
  - **JWT handshake**: `handleConnection` verify `client.handshake.auth.token` (JwtService),
    fail → room `guests`; thành công → room `user:<id>`,
  - rooms theo slug qua message `subscribe`,
  - `broadcast(event, payload)` cho RMQ/Kafka handler gọi.
- Redis adapter (multi-instance):
  ```ts
  this.server.server.adapter(createAdapter(this.pub, this.sub)); // 2 client ioredis
  ```
- Gắn module: `apps/notification-service/src/notification-service.module.ts`
  (JwtModule để verify token handshake).
- Test client: script `io('http://localhost:3001/notifications', { auth: { token } })`.

## Gotchas

- **Adapter gắn trên ROOT server** (`namespace.server.adapter(...)`), không phải trên
  `Namespace` — `namespace.adapter` không phải function ở socket.io 4.8.
- `@WebSocketServer()` inject xong mới dùng được — code trong constructor sẽ undefined,
  phải đợi `afterInit`.
- `@nestjs/websockets` phải cài tường minh (platform-socket.io không re-export).
  pnpm có thể để lại **symlink lỏng** — sửa bằng `ln -s` đúng path có peer-hash trong
  `.pnpm/` (đã gặp thật).
- Handshake auth bằng `auth.token` (client-side option), không phải query string —
  tránh token lọt log.
- Chỉ 1 instance thì adapter không cần thiết, nhưng thêm từ đầu để scale không phải đổi code.

## Links

- https://docs.nestjs.com/websockets/gateways
- https://socket.io/docs/v4/
- https://github.com/socketio/socket.io-redis-adapter
