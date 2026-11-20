# Rà soát code Phase 5: Claude ↔ Codex (20/11/2026)

Codex (chỉ đọc, phiên `01a1f7b3-a58e-7b73-a2b5-febbbc0666c0`) rà độc lập code Phase 5: bài viết, chuyên mục, trang, công trình,
bộ nhập WordPress cho nội dung, chuyển hướng Rank Math, mẫu trang và trình quét URL. Claude dựng lại từng phát hiện trên hệ thống
thật trước khi sửa. Lượt 3 chỉ kiểm các mục chặn, vì hạn mức Codex có hạn.
Lượt 3: Codex xác nhận P5-12 và P5-13 đạt, còn ba lỗi nhỏ ở P5-11, P5-15 và P5-16. Claude sửa cả ba và tái hiện từng ca
trên máy (mục "Lượt 3" bên dưới), không mở thêm vòng Codex. Lý do: hạn mức Codex có hạn, và cả ba sửa đều kiểm được trực tiếp.

Hồi quy: `tests/e2e/bai-viet.spec.ts`, `tests/unit/shortcode.test.ts`, `tests/unit/phienBan.test.ts`,
`tests/unit/taiNguyenHtml.test.ts`, nhập hai lượt `--so-sanh` và quét `--pham-vi bai-viet --kiem-tai-nguyen`.

## Phát hiện và cách sửa

| Mã | Mức | Vấn đề | Sửa |
|---|---|---|---|
| P5-01 | HIGH | Payload giữ tối đa 100 phiên bản. Lưu nháp nhiều lần làm mất bản `published` trong lịch sử, nên URL công khai trả 404 | `PHIEN_BAN_CO_URL = { drafts: true, maxPerDoc: 0 }` cho cả bảy collection có URL. Test `phienBan.test.ts` |
| P5-02/11 | HIGH | Bộ nhập nhận bài, trang và khối có mật khẩu. So sánh `post_password=''` trong collation `utf8mb4_unicode_ci` coi một dấu cách là rỗng | Chọn bằng `OCTET_LENGTH(post_password)=0`; khối chỉ lấy khi `publish` và không có mật khẩu. Bài có mật khẩu bị giữ và ghi báo cáo. Nếu bài đã công khai từ trước → `*-loi-co-mat-khau-da-cong-khai`, bộ nhập thoát mã 1 |
| P5-03 | HIGH | Ảnh và PDF trong bài trả 404. Trình quét không kiểm tài nguyên | Tải đúng tệp được tham chiếu (người dùng duyệt). Gắn PDF vào bài. Quét `--kiem-tai-nguyen` GET mọi tài nguyên trong `<article>` |
| P5-04 | MEDIUM | Shortcode mở rộng thất bại bị bỏ trống mà `html.csv` vẫn ghi "đã xử lý" | `moRongCoGhi` trả `thatBai` (→ "chưa xử lý", thoát 1) và `daBo` (tệp đã xóa khỏi WordPress). Quyết định cho từng mục ghi ở `BO_CO_QUYET_DINH` |
| P5-05/13 | MEDIUM | `--ghi-de` với cùng đầu vào vẫn tạo phiên bản. Payload bỏ qua `undefined` nên phép so sánh báo khác ở mọi lượt | So sánh sau chuẩn hóa (`giongNhau`) và chỉ ghi khi khác. `--ghi-de` đổi `undefined` → `null`; cập nhật thường bỏ trường `undefined`. `--so-sanh` kiểm cả `updatedAt` và số phiên bản |
| P5-06 | MEDIUM | `--ghi-de` dừng giữa chừng khi gặp mục trong thùng rác | Bỏ qua mục có `deletedAt` và đếm số mục bỏ qua |
| P5-07 | MEDIUM | Bốn bài "Cập nhật" vẫn là bản WordPress cũ | Người dùng duyệt "Giữ tạm bản cũ" (20/11). Quyết định ghi ở `docs/ket-qua-nhap.md` |
| P5-08 | MEDIUM | Lịch sử nội dung thiếu người sửa | `truongNguoiSua` + hook `ghiNguoiSuaBo`, ghi cả khi khôi phục. Khách không đọc được |
| P5-09 | LOW | JSON-LD trang 2 trở đi khai URL trang đầu | JSON-LD dùng URL chuẩn có `?trang=N` |
| P5-10 | LOW | Đề mục nhảy `h1` → `h3` | Thẻ bài và công trình dùng `h2` |
| P5-12 | MEDIUM | Làm sạch HTML lần hai mất chữ `[xyz]` | `lamSachHtml` (lưu, dựng trang) không xử lý shortcode và idempotent. `lamSachHtmlNhap` chỉ dùng trong bộ nhập. Regex shortcode chặt hơn; nội dung trong iframe bị bỏ |
| P5-14 | MEDIUM | Playlist `playlist?list=…` không mở rộng | Parse URL, lấy `list` từ `searchParams` |
| P5-15 | MEDIUM | Chạy lại trình tải làm mất danh sách 404; ngân sách byte vượt được khi chạy bốn luồng | Danh sách bền `du-lieu/nguon/tep-404-web-cu.json`: mục cũ luôn được kiểm lại và chỉ bỏ khi web cũ trả tệp. Ngân sách chung, giữ chỗ theo Content-Length; vượt ngân sách hoặc có lỗi → thoát 1 |
| P5-16 | MEDIUM | E2E sửa trực tiếp bài đã nhập | Bài nháp riêng `e2e-tac-gia-<ts>`, đưa vào thùng rác cuối test |
| P5-17 | LOW | Trình quét bỏ qua `srcset`, `poster` và URL có query | Một bộ trích chung `src/lib/taiNguyenHtml.ts` cho trình tải, bộ nhập và trình quét. Ảnh thẻ sản phẩm báo riêng |

## Lượt 3: sửa và tái hiện trên máy

| Mã | Codex còn thấy | Sửa | Kiểm |
|---|---|---|---|
| P5-11 | Phát hiện bản đã công khai chỉ tăng bộ đếm, nhập vẫn chạy tiếp; truy vấn không lọc `_status` | `chanNeuCoMatKhauDaCongKhai` chạy ở `index.ts` TRƯỚC mọi lần ghi. Chỉ tính bản `published` chưa vào thùng rác. Nếu có → in danh sách và dừng (mã 1); quản trị viên gỡ URL theo vòng đời URL rồi nhập lại | Đặt mật khẩu một dấu cách cho `/phan-mem-ledset/` trên bản sao MariaDB → bộ nhập in "DỪNG trước khi ghi", thoát 1; `updated_at` và số phiên bản không đổi. Đã trả mật khẩu về rỗng |
| P5-15 | Thiếu Content-Length thì giữ chỗ 0 byte, đọc hết rồi vẫn ghi tệp dù đã vượt ngân sách | Đọc theo luồng, cộng từng khối vào ngân sách chung; vượt → hủy, không ghi tệp. `TAI_GOC` / `TAI_GIOI_HAN_MB` chỉ dùng khi thử | Máy chủ giả không gửi Content-Length, tệp 300 KB, ngân sách 1 MB → ghi 3 tệp (900 KB), dừng, thoát 1. Danh sách 404 trả về nguyên trạng |
| P5-16 | Bước dọn PATCH `?draft=true` nên bản chính không vào thùng rác; không kiểm mã phản hồi | PATCH không kèm `draft`, kiểm 200 và kiểm `deletedAt` qua `?trash=true`. Cùng lỗi ở bốn bước dọn của `ra-soat-codex-p3.spec.ts` cũng đã sửa. `scripts/don-fixture-e2e.ts` đưa 81 sản phẩm thử và 2 bài thử còn sót vào thùng rác (xóa mềm, chỉ DB thử) | Sau khi chạy lại hai spec: sản phẩm thử 85/85, bài thử 3/3 đã vào thùng rác |

## Kết quả kiểm tra lượt cuối

- Unit 105/105. E2E toàn bộ 140 qua, 0 lỗi. Sau lượt 3 chạy lại `bai-viet.spec.ts` và `ra-soat-codex-p3.spec.ts`: 23 qua.
- Nhập hai lượt `--so-sanh --ghi-de` (sau lượt 3): 15.609 bản ghi không khác (bản ghi, `updatedAt`, số phiên bản). `html.csv` không còn mục chưa xử lý, thoát 0.
- Quét bài viết (có kiểm tài nguyên) 1.099/1.099; quét sản phẩm 883/883.

## Việc còn lại trước triển khai

- 174 ảnh thẻ sản phẩm liên quan chưa có. Cần chép đủ thư mục uploads (~5 GB, chưa duyệt tải).
- Dump WordPress mới (các thay đổi của dot2, Skylight), sau đó chạy lại trình tải và bộ nhập.
- Nghiệm thu trên VPS: T075 (email) và T088 (Cloudflare, X-Forwarded-For).
