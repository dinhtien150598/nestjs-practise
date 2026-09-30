# 21. Multer + StreamableFile (upload / download)

Upload multipart validate kỹ, download stream không tốn RAM.

## Là gì & cung cấp gì

`multer` (2.4) qua `@nestjs/platform-express` (`FileInterceptor`), `StreamableFile` của
`@nestjs/common` để stream response, `useStaticAssets` phục vụ file tĩnh.

## Cài đặt

```bash
pnpm add multer
pnpm add -D @types/multer
```

## Cách project này dùng

- `apps/api/src/modules/media/media.controller.ts` —
  `@UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 5MB } }))`;
  controller auth bằng JWT (upload không `@IsPublic`), download `@IsPublic()`.
- `apps/api/src/modules/media/media.service.ts`:
  - validate **sau buffer**: size, extension whitelist;
  - tên file server-side `randomUUID()` + ext — không tin tên client;
  - download `new StreamableFile(createReadStream(path), { disposition })` + content-type theo ext;
  - chặn path traversal (`filename` chứa `/` hay `..` → 400).
- Static: `apps/api/src/main.ts` — `app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads/' })`.
- Thử nhanh: `curl -F "file=@a.png" -H "Authorization: Bearer ..." localhost:3000/media/upload`.

## Gotchas

- memoryStorage giữ cả file trong RAM — hợp file nhỏ có validate; file lớn thì diskStorage
  hoặc streaming lên S3 (đổi storage engine, không đổi controller).
- Extension phải lowercase trước whitelist (`PNG` khác `png`).
- **Express 5 route param = 1 segment**: `:filename` không match `a/b.txt`; route dạng
  `:owner/:name` cho path nhiều khúc (đã dính ở http-demo).
- `@UploadedFile()` có thể undefined khi field name sai — check trước khi dùng, trả 400 rõ ràng.
- `uploads/` ở repo root, đã gitignore — container/multi-stage cần volume hoặc object storage.
- Khi dùng `@Res({ passthrough: true })` set Content-Type rồi trả `StreamableFile` —
  không dùng `@Header()` cho giá trị động (nó là static metadata).

## Links

- https://docs.nestjs.com/techniques/file-upload
- https://github.com/expressjs/multer/blob/master/docs/README-ko.md (storage engines)
