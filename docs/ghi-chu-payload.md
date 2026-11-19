# Ghi chú Payload (T003)

Cài ngày 19/11/2026, ghim phiên bản chính xác (`--save-exact`).

## Bộ phiên bản

| Gói | Phiên bản | Lý do |
|---|---|---|
| next, eslint-config-next | 16.4.6 | `@payloadcms/next` yêu cầu `>=16.4.5 <17.0.0`; 16.4.6 là bản 16.x mới nhất |
| react, react-dom | 19.3.1 | Bản vá cùng nhánh 19.3 của dự án tháng 10 |
| payload, @payloadcms/next, db-postgres, richtext-lexical, plugin-seo, plugin-search | 3.94.0 | Bản mới nhất; mọi gói Payload phải cùng phiên bản (`@payloadcms/next` đòi `payload: 3.94.0`) |
| graphql | ^16 | Peer dependency của payload |
| nodemailer | mới nhất | Gửi email qua SMTP hộp thư sales@ |

Không cài plugin redirects (chuyển hướng tự làm, xem research 4).

## ✅ Node trên máy (đã cập nhật 19/11 lên 24.22.3)

Payload 3.94.0 yêu cầu Node `^22.23.5 || ^24.22.3 || >=26.13.1`. Máy đang có **Node 24.22.1** (thiếu 2 bản vá). npm cài
được (chỉ cảnh báo EBADENGINE) nhưng không được hãng hỗ trợ. → **Bạn cập nhật Node lên bản 24 mới nhất** (bộ cài chính
thức nodejs.org, bản LTS 24.x) trước cổng kỹ thuật T009. Container production dùng image `node:24` mới nên không bị.

## Kết luận các điểm cần kiểm

- **Thùng rác có sẵn**: collection có tùy chọn `trash: true` — tài liệu được đánh dấu bằng trường `deletedAt` thay vì xóa
  hẳn (`payload/dist/collections/config/types.d.ts`). → **Không cần trường `daXoa` tự làm**; dùng `trash: true` cho mọi bộ
  nội dung, hook vòng đời URL (T019) bắt sự kiện đưa vào thùng rác / khôi phục qua `deletedAt`.
- **Giao diện tiếng Việt**: có `@payloadcms/translations` ngôn ngữ `vi`.
- **Job chạy định kỳ**: `jobs.autoRun` (cron trong tiến trình) — dùng được khi tự chạy server (không dùng trên serverless).
  Cấu hình gửi lại email ở T053.
- **Script cài đặt bị npm 11 chặn**: esbuild, unrs-resolver có postinstall chưa được duyệt (`allowScripts`). Bản nhị phân
  esbuild cho Windows đã có qua gói phụ `@esbuild/win32-x64`, nên chưa cần duyệt; nếu build báo lỗi esbuild thì chạy
  `npm install-scripts approve esbuild`.

## Mốc migration (rà soát Codex SKV-19, 19/11)

- Lịch sử migration được **làm lại một lần** ngày 19/11 (`20261119_034459_khoi_tao`) trước mọi triển khai. Chỉ DB thử trên máy
  từng áp migration cũ `20261119_032638_cong_ky_thuat`; DB đó đã dựng lại. DB thử nào còn bản cũ thì xóa và dựng lại
  (`docker volume rm skv-web-dev_pgdata`).
- Từ mốc này **chỉ thêm migration gia tăng** (ví dụ `20261119_043709_sua_sau_ra_soat_codex`), không sửa/xóa migration đã có.
