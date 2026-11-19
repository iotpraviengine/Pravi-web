# Rà soát code Phase 1–2: Claude ↔ Codex (19/11/2026)

Codex (chỉ đọc, phiên `01a1f207-e679-7823-b442-cd57e3636fc0`) rà độc lập toàn bộ code Phase 1–2, không xem nhận định của
Claude. Claude tái hiện từng phát hiện trên hệ thống thật (bản production qua Caddy) trước khi sửa. Sáu lượt trao đổi.

## Kết quả

- Lượt 1: 24 phát hiện (7 CRITICAL/HIGH về quyền và URL). **10/10 phát hiện kiểm được đều tái hiện đúng** —
  `tests/e2e/ra-soat-codex.spec.ts` (giữ làm bài kiểm hồi quy).
- Lượt 2: thống nhất hướng sửa (khóa giao dịch toàn cục, chủ sở hữu chuyển hướng, kế nhiệm tuyến cố định cần người dùng
  duyệt, mốc migration, slug cũ có ký tự đặc biệt…).
- Lượt 3–5: Codex kiểm các bản sửa và bắt thêm lỗi do chính bản sửa gây ra (khóa lấy quá muộn có thể deadlock; cờ "từng
  xuất bản" không đáng tin; Caddy `respond` chạy sau `handle`; soft 404 khi slug đổi giữa lúc proxy kiểm và lúc trang
  dựng; xóa vĩnh viễn thiếu xác nhận).
- Lượt 6: **Không còn mục chặn Phase 3.**

## Thay đổi chính

| Vùng | Sửa |
|---|---|
| Quyền | Chỉ quản trị/script tin cậy tạo tài khoản (Caddy chặn first-register); khách không đọc thùng rác và trường nội bộ; khôi phục theo lịch sử phiên bản; xóa vĩnh viễn tạm khóa tới T073 |
| Giao dịch URL | `pg_advisory_xact_lock` lấy ở `beforeOperation` (sau khi mở giao dịch, trước mọi đọc/ghi hàng) cho mọi bộ nội dung và Chuyển hướng |
| Lõi URL | Đích phải là trang sống; chuyển hướng có chủ sở hữu (`thucThe`) — xuất bản không đè 410 hay chuyển hướng của thực thể khác; nguồn không là tuyến hệ thống; slug mới ASCII, slug WordPress cũ giữ qua `slugCu`; đích không query |
| Proxy | Hỏi số phiên bản mỗi yêu cầu; không xác định được → 503; trang lỗi viết sẵn; timeout; Map; điều hướng RSC cùng quyết định |
| Trang | `/api/noi-bo/trang` đọc chuyển hướng + đường dẫn + phiên bản trong **một snapshot REPEATABLE READ**; proxy gắn header `x-skv-trang` (luôn ghi đè) với mã phiên bản bất biến; trang dựng đúng phiên bản đó |
| Script | Danh mục URL bắt buộc bản chụp sitemap + Rank Math có ngày, kiểm lại mọi 301 trên kết quả cuối; quét URL khớp `skv:id` chính xác; đối soát băm từng tệp; chế độ chưa làm trả mã lỗi |

## Rủi ro còn lại (đã chấp nhận, Codex đồng ý)

Nếu lần đọc phiên bản thứ hai (trong trang) thất bại vì DB gián đoạn **sau khi** Next đã gửi header, với `cacheComponents`
trang có thể trả HTTP 200 kèm giao diện lỗi. Lỗi không bị biến thành "không tìm thấy". Chỉ đóng hẳn được nếu chuyển cả
nội dung qua proxy (giới hạn kích thước header) hoặc tắt `cacheComponents`.

## Còn mở (không chặn)

- SKV-18 hiệu năng khi nhiều alias/tiến trình — đo ở Phase 3 với dữ liệu thật.
- Kiểm tham chiếu và xác nhận hai bước khi xóa vĩnh viễn — T073.
- 17 quyết định URL chờ người dùng duyệt (`scripts/danh-muc-url/quyet-dinh.json`): 13 URL web thật đang 301 (Rank Math),
  `/author/hungskv/`, kế nhiệm `/san-pham/` `/lien-he/` `/tin-tuc/`.
