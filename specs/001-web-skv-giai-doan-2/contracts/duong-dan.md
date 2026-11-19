# Contract: Đường dẫn công khai

Giao kèo giữa web mới và mọi đường dẫn khách/Google/AI đang dùng. Cập nhật 19/11 sau rà soát chéo Claude ↔ Codex.

## Nguyên tắc

- **Một lần phân giải, một phản hồi.** Mỗi yêu cầu được tính ra đích cuối cùng trước khi trả lời: hoặc 200 (đúng nội
  dung), hoặc **một** 301 tới URL chuẩn cuối cùng, hoặc 404. Không bao giờ 301 tới một URL lại 301 tiếp.
- **URL chuẩn** = chữ thường, **có dấu "/" cuối** (như WordPress), riêng tệp có đuôi (`.pdf`, `.jpg`…) thì không thêm
  "/". Tham số theo dõi (`utm_*`, `fbclid`, `gclid`) **không** gây chuyển hướng: trang trả 200 kèm canonical không có tham
  số (như WordPress đang làm), nên một `Location` có tham số theo dõi vẫn trả 200 ngay.
- **Một nơi sở hữu chuyển hướng**: `src/proxy.ts`. Tắt tự chuyển slash của Next (`skipTrailingSlashRedirect: true`,
  `trailingSlash: true`) để Next không 308 trước khi proxy tính đích cuối, và bật `skipProxyUrlNormalize: true` để proxy
  thấy URL gốc (nếu không, Next thêm "/" trước khi proxy chạy); proxy cho qua yêu cầu RSC. Xem `docs/ghi-chu-next16.md`. Caddy và Cloudflare không có quy tắc
  chuyển hướng riêng cho trang (trừ http → https ở Cloudflare).

## Thứ tự xử lý `GET /<path>`

1. **Tệp tĩnh** `/wp-content/uploads/**` và `/media/**`: Caddy trả file gốc, `Cache-Control` dài; không có → 404. Không
   qua Next.
2. **Tuyến hệ thống** bỏ qua proxy: `/admin/**`, `/api/**`, `/_next/**`, `/favicon.ico`, `/robots.txt`,
   `/sitemap.xml`, `/llms.txt`, tệp có đuôi.
3. **Tính khóa tra**: giải mã `%xx` (lỗi giải mã → 404), chữ thường, bỏ `/` đầu/cuối, bỏ `utm_*`, `fbclid`, `gclid`.
4. **Tra bảng Đã gỡ hẳn** theo khóa → có: **410 Gone** (trang báo "Nội dung này đã gỡ", có hotline và ô tìm kiếm). Dùng cho
   mục người dùng duyệt **xóa hẳn, không có trang thay thế** — hiện là 6 bài khử khuẩn/PRAVI, đã trả 410 trên web thật từ
   đợt dọn 1 (17/11). Dừng.
5. **Tra chuyển hướng** theo khóa → có: **301 tới `den`** (đã là URL chuẩn cuối, xem quy tắc một bước), giữ nguyên tham
   số theo dõi gốc. Dừng.
6. **Tra bảng Đường dẫn** theo khóa → có:
   - nếu đường dẫn nhận vào khác URL chuẩn (chữ hoa, thiếu "/", `%xx` khác dạng) → **301 tới URL chuẩn**, giữ nguyên
     query; dừng;
   - nếu đúng URL chuẩn → để trang `[...duongdan]` dựng theo `loai` → **200**.
7. **Tuyến cố định** của web mới (bảng dưới): như bước 6 (301 về dạng chuẩn nếu cần, rồi 200).
8. Không khớp → **404 thật** (mã HTTP 404, không phải trang 200 có chữ "không tìm thấy").

Bảng chuyển hướng và bảng Đường dẫn được proxy đọc từ một **bản chụp trong bộ nhớ** (xem research 4): mỗi tiến trình
tự làm mới theo số phiên bản (kiểm mỗi 30 giây) và nạp lại một lần khi nhiều yêu cầu đến cùng lúc; lúc khởi động
lạnh chờ nạp xong mới trả lời; Postgres lỗi thì dùng bản chụp cuối cùng còn tốt, nếu chưa có bản nào thì trả 503
(không trả 404 nhầm).

## Tuyến cố định và tuyến dành riêng

| Đường dẫn | Nội dung |
|---|---|
| `/` | Trang chủ (bản "từng cảnh") |
| `/san-pham/` | Tất cả nhóm sản phẩm + bộ lọc |
| `/tin-tuc/` | Danh sách bài (phân trang `?trang=2`) |
| `/cong-trinh/` | Danh sách công trình |
| `/lien-he/` | Liên hệ + form báo giá |
| `/lien-he/da-nhan/` | Trang "đã nhận yêu cầu" cho form không JavaScript |
| `/tim-kiem/?q=` | Kết quả tìm kiếm |
| `/admin`, `/api` | Trang quản trị Payload, API — **dành riêng**, không slug nào được dùng |

- Danh sách tuyến cố định + dành riêng nằm ở một chỗ (`src/lib/tuyenDanhRieng.ts`); bảng Đường dẫn không nhận slug
  trùng danh sách này.
- Nếu một tuyến cố định trùng **bất kỳ** URL Giữ/Cập nhật nào trong danh mục URL cũ (không chỉ URL có lượt nhấp), URL cũ
  thắng: tuyến cố định đổi tên trước khi nghiệm thu, hoặc trang cũ đó được dựng ở chính địa chỉ ấy.

## Slug trùng giữa hai loại nội dung

Một URL chỉ có **một** chủ. Với 2 slug đang trùng (`man-hinh-led-dan-kinh`, `may-phun-kim-tuyen`): bên mà WordPress đang
trả ở URL đó (theo bản quét 18/11) giữ URL; bên kia nhận slug mới và **không có 301** (URL cũ của nó chưa từng tồn tại
riêng). Danh sách quyết định cho từng slug trùng được người dùng duyệt trước khi nhập (`du-lieu/xung-dot-slug.csv`).

## Quy tắc một bước

- `ChuyenHuong.den` luôn là URL chuẩn dạng chuỗi, và không được là `tu` của bản ghi khác.
- Khi một trang đổi slug A → B, hoặc được gỡ với đích D: trong cùng một giao dịch, (1) cập nhật bảng Đường dẫn,
  (2) viết lại mọi bản ghi có `den = A` thành B (hoặc D), (3) xóa bản ghi nào có `tu` = slug mới B (vì B nay là trang
  sống), (4) tạo bản ghi A → B (hoặc A → D).
- Ví dụ đổi ngược: đang có `A → B` và `X → B` (X từng trỏ A, đã viết lại). Đổi B về A: bảng Đường dẫn có A; `X → A`,
  bản ghi `A → B` bị xóa (bước 3), tạo `B → A`. Kết quả: **A trả 200, B → A, X → A**, không vòng, không chuỗi.

## Bảo đảm (kiểm bằng `scripts/quet-url` qua Caddy, không chỉ qua cổng Next)

- Mọi URL Giữ/Cập nhật trong danh mục hợp nhất → 200, **đúng thực thể** (thẻ `<meta name="skv:id">` khớp), canonical =
  chính URL chuẩn; trên tên miền chính không có `noindex` (trên môi trường thử thì `noindex` là bắt buộc — công cụ quét
  có cờ `--moi-truong thu|chinh` để đổi tiêu chí này).
- Mọi URL Gỡ/Gộp → đúng một 301 tới đúng đích, đích trả 200.
- Mọi URL "xóa hẳn" (6 bài khử khuẩn) → 410.
- Biến thể (chữ hoa, thiếu "/") của 50 URL ngẫu nhiên → đúng một 301 tới URL trả 200; biến thể có `utm_*` → 200,
  canonical không có tham số; URL Gỡ/Gộp có `utm_*` → một 301 tới đích (giữ tham số), đích trả 200.
- 53 PDF → 200, đúng `Content-Type`, đúng checksum so với tệp gốc.
- URL không tồn tại → mã 404.
- Sau đổi slug, ngày chuyển hoặc quay lui trên tên miền chính: **xóa cache Cloudflare** cho các URL liên quan trước, rồi
  quét lại qua Cloudflare (không chỉ máy chủ gốc) mới kết luận; thử cả lúc cache vừa nóng lại.
