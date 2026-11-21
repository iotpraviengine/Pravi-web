# Rà Codex — tài khoản "AI biên tập" (21/11/2026)

Tính năng: tài khoản cho công cụ AI, đăng nhập bằng khóa API, chỉ soạn nháp (xem `docs/huong-dan-bien-tap.md` mục 13,
`contracts/quyen-quan-tri.md`). Codex rà mù 1 lượt + 1 lượt kiểm lại (phiên `01a1fc1e-f4d7-7470-b07d-c9caa722f19a`).

| Mã | Mức | Vấn đề | Xử lý | Lượt 2 |
|---|---|---|---|---|
| (Claude) | Cao | Khôi phục phiên bản dùng quyền "sửa" → AI đưa được bản cũ đã xuất bản lên trang sống | Chặn `restoreVersion` với AI | Codex xác nhận |
| A-01 | Nghiêm trọng | Cờ `unpublishAllLocales` / autosave đi kèm lưu nháp có thể ghi đè phiên bản đang phục vụ URL | Chặn mọi cờ xuất bản, hạ xuất bản, autosave ở `beforeOperation` | Đã đóng |
| A-02 | Cao | Xóa hàng FAQ đã xác minh / thông số đã đối chiếu, hoặc bỏ dấu, không bị đối chiếu | Mọi hàng bảo vệ của bản gốc phải còn đúng một lần, giữ nguyên | Đã đóng |
| A-03 | Vừa | `canDuyetVan: null` xóa được cờ đang bật | Cờ đang bật thì giá trị gửi lên phải là `true` | Đã đóng |
| A-04 | Vừa | AI tạo được Media nằm sẵn trong thùng rác | `aiTaoMedia` chặn `deletedAt` khi tạo | Đã đóng |
| A-05 | Vừa | Đọc rồi gửi lại nguyên bản ghi bị chặn nhầm (`deletedAt: null`, đề nghị gỡ sẵn có, thứ tự khóa) | So sánh chuẩn hóa (sắp khóa, quan hệ → id, bỏ rỗng); chỉ từ chối thay đổi thật | — (test đạt) |
| A-06 | Thấp (giữ) | Lưu bản đã duyệt mà văn còn số liệu bị từ chối | Quy tắc cũ cho mọi vai trò, an toàn — không đổi | — |
| Lượt 2 | Vừa | `trangThai: null` được coi tương đương mặc định nhưng null vẫn ghi xuống | Khi tương đương, lưu đúng giá trị gốc / mặc định | Test đạt |

Kiểm: `tests/e2e/quyen-ai.spec.ts` (4 ca, tài khoản + khóa ngẫu nhiên mỗi lần chạy, dọn ở cuối).
