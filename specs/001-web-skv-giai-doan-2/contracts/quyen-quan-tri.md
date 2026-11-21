# Contract: Quyền trong trang quản trị

Ma trận quyền **duy nhất** của dự án (spec FR-009, FR-010, FR-015 trỏ về đây). Hai vai do người dùng chốt 19/11.
Quyền áp như nhau ở giao diện `/admin`, REST/GraphQL API và Local API (truy vấn công khai không dùng `overrideAccess`).

| Việc | Khách (chưa đăng nhập) | Biên tập viên | Quản trị viên |
|---|---|---|---|
| Đọc nội dung **đã xuất bản** | ✓ | ✓ | ✓ |
| Đọc bản nháp, xem trước (preview) | ✗ | ✓ (preview cần đăng nhập) | ✓ |
| Thêm, sửa, xuất bản sản phẩm, bài viết, công trình, đối tác (thương hiệu), tài liệu | ✗ | ✓ | ✓ |
| Sửa mục chung Trang chủ, Liên hệ | ✗ | ✓ | ✓ |
| Đổi slug trang đã xuất bản (tự sinh 301 một bước) | ✗ | ✓ | ✓ |
| Gỡ trang chưa từng xuất bản (vào thùng rác) | ✗ | ✓ | ✓ |
| Gỡ trang đã xuất bản | ✗ | Chỉ **đề nghị gỡ** (ghi lý do, gợi ý đích) | ✓ Duyệt: **gộp** vào trang tương đương (301 một bước) hoặc **gỡ hẳn** (410) khi không có trang tương đương — chặn nếu còn chuyển hướng trỏ vào (bổ sung 20/11, lệch số 8 giữa sườn và thiết kế 19/11) |
| Khôi phục từ thùng rác | ✗ | ✓ (mục do mình gỡ, chưa xuất bản) | ✓ |
| Xóa vĩnh viễn | ✗ | ✗ | ✓ Xác nhận hai bước, hệ thống kiểm còn ai tham chiếu, ghi nhật ký |
| Xem danh sách chuyển hướng | ✗ | ✓ (chỉ xem) | ✓ |
| Thêm, sửa, xóa chuyển hướng thủ công | ✗ | ✗ | ✓ |
| Gửi yêu cầu báo giá | ✓ (qua `/api/bao-gia`) | — | — |
| Xem, đổi trạng thái yêu cầu báo giá | ✗ | ✓ | ✓ |
| Xuất danh sách yêu cầu báo giá | ✗ | ✗ | ✓ |
| Quản lý người dùng | ✗ | ✗ | ✓ |
| Đổi cấu hình (email gửi, khóa dịch vụ) | ✗ | ✗ | ✓ |
| Xem nhật ký thay đổi | ✗ | ✓ (nội dung) | ✓ (tất cả) |

**AI biên tập (21/11)** — tài khoản cho công cụ AI, đăng nhập bằng khóa API (`auth.useAPIKey`), không vào trang quản trị:
tạo/sửa **bản nháp** sản phẩm, nhóm, bài viết và tải ảnh lên (mọi lần lưu phải có `?draft=true`); đọc nội dung như nhân viên.
Không: xuất bản, thùng rác/khôi phục, đề nghị gỡ, cách gỡ, xóa; ghi Xác minh, tình trạng bán, model thay thế, kỹ thuật duyệt,
FAQ đã xác minh, thông số "đã đối chiếu", bỏ cờ Văn chưa duyệt; đọc yêu cầu báo giá, người dùng khác, nhật ký; sửa menu, cấu
hình, giới thiệu, liên hệ; tự sửa hồ sơ/khóa của mình. Thực thi ở `src/hooks/gioiHanAi.ts` + `soanThao`; kiểm ở
`tests/e2e/quyen-ai.spec.ts`.

- Đăng nhập bằng email + mật khẩu mạnh; khóa tạm sau 5 lần sai; Cloudflare thách thức truy cập `/admin` từ ngoài Việt Nam.
- Mọi thay đổi nội dung lưu phiên bản (ai sửa, lúc nào) để khôi phục được; nhật ký ghi thêm: đổi slug, đề nghị/duyệt
  gỡ, xóa vĩnh viễn, sửa chuyển hướng, xuất báo giá.
- Kiểm bằng test gọi thẳng API cho cả ba vai (không chỉ bấm giao diện).
