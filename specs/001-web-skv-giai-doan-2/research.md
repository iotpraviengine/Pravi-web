# Research: Web SKV giai đoạn 2

Ngày: 2026-11-19 · Đặc tả: [spec.md](spec.md)

Mỗi mục ghi Quyết định / Lý do / Phương án đã cân nhắc. Hai quyết định đầu do người dùng chốt ngày 19/11.

## 1. Nơi chạy website

- **Quyết định**: chạy trên VPS SKV đang thuê (Ubuntu 24.04, Docker, sau Cloudflare proxy + Origin Certificate,
  Caddy làm cổng vào) — người dùng chọn 19/11.
- **Lý do**: VPS đã có sẵn, đã khóa bảo mật, đã có sao lưu lên Drive và sổ tay vận hành; ảnh, PDF và dữ liệu nằm trên
  máy của SKV; không tốn thêm phí tháng; Cloudflare đã đứng trước.
- **Phương án đã cân nhắc**: Vercel (README bản tháng 10) — web thương mại cần gói Pro và thuê thêm cơ sở dữ liệu,
  chỗ lưu 10.000 ảnh; bị loại.
- **Ràng buộc kèm theo**: VPS gói 4 nhân / 4 GB RAM / 35 GB đĩa, đang chạy WordPress + MariaDB + Redis.
  - Không build Next.js trên VPS (build cần ~2 GB RAM): build trên máy tính, đóng thành image Docker rồi đưa lên.
  - Trong thời gian chạy song song để kiểm tra (WordPress vẫn phục vụ khách, bản mới chạy ở tên miền phụ),
    ảnh bị nhân đôi (~5 GB) → cần nâng lên gói "Tăng Tốc 5" tạm thời hoặc dọn đĩa; quyết định trước khi nhập dữ liệu.

## 2. Công cụ quản trị nội dung

- **Quyết định**: Payload CMS 3, cài thẳng vào ứng dụng Next.js (cùng một tiến trình, trang quản trị tại `/admin`)
  — người dùng chọn 19/11.
- **Lý do**: mã nguồn mở, miễn phí; có phân quyền theo vai, bản nháp/phiên bản, trường tùy biến (bảng thông số kèm
  nguồn), tải ảnh, plugin chính thức cho SEO và tìm kiếm (chuyển hướng tự làm, xem mục 4); giao diện quản trị dịch tiếng Việt
  được. **Phiên bản**: trang cài đặt Payload chỉ hỗ trợ Next **16.4.5 trở lên (dưới 17)**; dự án đang 16.4.2 → MUST nâng Next
  trước khi cài Payload, rồi chốt cả bộ (Node, Next, React, các gói Payload) bằng peer dependencies và một bản dựng
  production chạy thật (cổng kỹ thuật T009).
- **Phương án đã cân nhắc**: Decap CMS (lưu file trong git) — yếu với 500+ sản phẩm và 10.000 ảnh, phân quyền thô;
  WordPress không giao diện (headless) — trái với quyết định "chuyển hết rồi tắt WordPress"; Strapi/Directus — phải
  chạy thêm một dịch vụ riêng, tốn RAM trên VPS 4 GB.
- **Cần kiểm lại khi cài** (chưa đối chiếu tài liệu Payload bản mới nhất): thùng rác/xóa mềm có sẵn trong phiên bản
  dùng hay phải tự làm bằng trường `daXoa`; phiên bản chính xác của plugin SEO/search tương thích Next 16.4.

## 3. Cơ sở dữ liệu

- **Quyết định**: PostgreSQL 17 chạy container riêng trên VPS, chỉ mở trong mạng Docker nội bộ; sao lưu hằng đêm
  bằng `pg_dump` theo cùng lịch và cùng nơi (Drive) với bản sao lưu WordPress hiện tại.
- **Lý do**: adapter Postgres của Payload là lựa chọn chuẩn nhất; ~1.100 tài liệu + 10.000 ảnh là nhỏ; RAM ~150 MB.
- **Phương án**: SQLite (một file, nhẹ hơn) — chấp nhận được nhưng khó cho nhiều người sửa cùng lúc và công cụ
  sao lưu/khôi phục kém quen; MongoDB — không cần thiết.

## 4. Đường dẫn cũ và cách trả trang

- **Dữ liệu đã kiểm** (từ `don-dep-web/du-lieu.json`, 16/11): 881 bài, 560 sản phẩm, 75 danh mục sản phẩm,
  5 chuyên mục bài, 28 trang — **tất cả ở cấp gốc** `skv.lighting/<slug>/` (WordPress đã bỏ tiền tố danh mục và
  `/product/`); chỉ 3 trang con có 2–3 tầng (`/ve-skv-lighting/tuyen-dung/…`).
- **Quyết định**: một bảng "Đường dẫn" (Route Registry) ánh xạ `slug → loại + id`; một tuyến bắt tất cả ở gốc
  `app/(site)/[...duongdan]` tra bảng này rồi dựng đúng mẫu trang (sản phẩm, bài, danh mục, chuyên mục, trang).
  Bỏ tiền tố ngôn ngữ `/[lang]` của bản tháng 10 vì giai đoạn 2 chỉ có tiếng Việt và URL cũ không có tiền tố.
- **Slug trùng**: 2 slug đang dùng cho hai loại cùng lúc (`man-hinh-led-dan-kinh`, `may-phun-kim-tuyen`). Một URL chỉ có
  một chủ: loại mà WordPress đang trả ở URL đó (bản quét 18/11) giữ URL; loại còn lại nhận slug mới, **không có 301**
  (URL cũ của nó chưa từng tồn tại riêng). Người dùng duyệt từng trường hợp trước khi nhập.
- **Chuẩn hóa và một bước**: dự án đã có `src/proxy.ts` (Next 16 dùng Proxy thay middleware, chạy runtime Node) — hiện
  trả 308 và rewrite sang `/vi`, sẽ viết lại. `next.config.ts` chưa có `trailingSlash` nên Next mặc định bỏ `/` cuối,
  ngược WordPress. Quyết định: `trailingSlash: true` + `skipTrailingSlashRedirect: true`, để proxy là nơi duy nhất tính
  đích cuối (tra chuyển hướng bằng khóa đã chuẩn hóa **trước**, rồi mới 301 về dạng chuẩn) — không bao giờ hai bước.
  Chi tiết ở [contracts/duong-dan.md](contracts/duong-dan.md).
- **Bảng tra trong proxy** (cần kiểm ở T009 — tài liệu Next khuyên Proxy không dựa vào biến toàn cục; phương án dự
  phòng B/C trong `docs/ghi-chu-next16.md`): không truy vấn Postgres ở mỗi yêu cầu. Proxy giữ bản chụp bảng chuyển hướng + bảng Đường
  dẫn trong bộ nhớ, mỗi tiến trình tự kiểm số phiên bản (một hàng trong Postgres, tăng sau mỗi giao dịch đổi URL) mỗi
  30 giây; nạp một lần cho nhiều yêu cầu đồng thời; khởi động lạnh chờ nạp xong; Postgres lỗi thì dùng bản cuối còn tốt,
  chưa có bản nào thì 503. Endpoint nội bộ `/api/noi-bo/lam-moi-url` chỉ giúp làm mới sớm. Kiểm với hai tiến trình.
- **404 thật**: dự án bật `cacheComponents`; nếu `notFound()` gọi sau khi đã stream, trình duyệt nhận mã 200. Trang
  `[...duongdan]` tra bảng và gọi `notFound()` trước mọi Suspense/loading; cổng kỹ thuật kiểm mã HTTP thật trên bản production.
- **Thay thế** `content/legacy-redirects.json` (gộp 1.497 URL về 79 đích — vi phạm hiến pháp I) bằng: (a) bảng Đường dẫn
  cho mục giữ; (b) bộ sưu tập Chuyển hướng tự làm trong Payload (không dùng plugin redirects) cho mục gỡ/gộp lấy từ báo cáo dọn
  dẹp v2 và 30 chuyển hướng Rank Math đã tạo ở đợt 1. Tự làm vì cần trường lý do, quy tắc chặn chuỗi, và tự viết
  lại các chuyển hướng cũ khi đích đổi slug hoặc vào thùng rác — plugin không có các quy tắc này.

## 5. Ảnh và tệp đính kèm

- **Đối soát sau khi chép** (bổ sung 19/11): kiểm kê toàn bộ `wp-content/uploads` (đường dẫn, kích thước, sha256), chép
  sang ổ dữ liệu, rồi kiểm **qua Caddy** (không qua cổng Next): đủ 53 PDF và mọi ảnh được nội dung tham chiếu, đúng
  `Content-Type`, đúng checksum. Quickstart và quét URL chạy qua Caddy chạy trên máy tính (`docker/dev.yml`).

- **Quyết định**: chép nguyên thư mục `wp-content/uploads/` sang ổ dữ liệu của web mới và để Caddy phục vụ tĩnh ở đúng
  đường dẫn cũ `/wp-content/uploads/...` (giữ 53 catalog PDF và mọi ảnh đang được Google/AI trỏ tới). Bộ sưu tập Media
  của Payload trỏ vào các file đó (không tải lại, không đổi tên). Ảnh mới tải sau này vào thư mục `/media/`.
- **Lý do**: hiến pháp I (PDF giữ đường dẫn), tránh đổi hàng nghìn URL ảnh trong nội dung bài.
- **Ảnh hiển thị**: dùng bộ tối ưu ảnh của Next (`sharp`, đã có trong dự án) tạo bản webp theo kích thước; không phóng to
  ảnh 800 px quá cỡ gốc.

## 6. Chuyển dữ liệu từ WordPress

- **Quyết định**: viết script nhập một chiều chạy được nhiều lần (idempotent), đọc từ bản sao cơ sở dữ liệu WordPress
  mới nhất (dump MariaDB đang có hằng đêm), không gọi vào web đang chạy:
  - bài + trang: tiêu đề, nội dung HTML (giữ nguyên, sửa liên kết nội bộ tuyệt đối → tương đối), ngày, chuyên mục,
    ảnh đại diện, tiêu đề/mô tả SEO từ Rank Math;
  - sản phẩm WooCommerce: tên, slug, danh mục, ảnh, mô tả, tab tùy chỉnh (Custom Product Tabs), trạng thái theo cột
    "Còn bán?";
  - bỏ: bài khử khuẩn/PRAVI, 23 sản phẩm ngừng bán, thẻ rác, tài khoản LAMVT, bảng `lbm_*`.
- **Thông số sản phẩm**: nhập thông số cũ vào trường "chưa đối chiếu" (ẩn khỏi khách); chỉ hiện ra khi biên tập viên
  gắn nguồn tài liệu hãng (hiến pháp II). Bắt đầu từ 6 hãng trọng tâm; 4 trang H-series đã có bản sửa 17/11.
  **Bổ sung 19/11**: thông số cũ còn nằm trong mô tả HTML và Custom Product Tabs — script nhập tách các bảng và dòng
  "tên: giá trị đơn vị" sang `thongSo` (chưa đối chiếu), giữ HTML gốc ở trường ẩn `noiDungGoc`. Mọi đầu ra công khai
  (trang, bộ lọc, JSON-LD, tìm kiếm) đọc thông số qua **một** hàm `thongSoCongKhai()` chỉ trả hàng đã đối chiếu. Có bài
  kiểm quét HTML trang sản phẩm chưa đối chiếu tìm mẫu số + đơn vị (nits, mm, Hz, W, cd/m²…) để bắt chỗ lọt.
- **Làm sạch HTML nhập**: xử lý shortcode WordPress (thay bằng nội dung tương đương hoặc bỏ có ghi log), bỏ script/iframe
  lạ/thuộc tính sự kiện, giữ ảnh và liên kết; liên kết nội bộ tuyệt đối → tương đối; báo cáo liên kết hỏng.
- **Nhập lại thật sự không trùng**: định danh bằng `wpId`; nghiệm thu bằng hai lượt nhập **có ghi** trên bản sao cơ sở
  dữ liệu rồi so dữ liệu (không chỉ đếm); đối chiếu riêng 4 bài "Cập nhật" lấy bản đã sửa.
- **Kiểm đếm**: sau mỗi lần nhập in bảng so với báo cáo dọn dẹp v2 (Giữ 518 / Cập nhật 4 / Gộp 298 / Gỡ 61 bài — đếm lại 19/11; sản phẩm
  còn bán = 560 − 23).

## 7. Form báo giá

- **Quyết định**: route API `/api/bao-gia` của Next: kiểm tra số (di động 10 số, máy bàn 11 số, đầu 0 hoặc 84), lưu vào
  bộ sưu tập "Yêu cầu báo giá" trong Payload **trước**, rồi mới gửi email; gửi lỗi thì đánh dấu để gửi lại, không mất yêu cầu.
  Chống rác: trường bẫy ẩn + giới hạn tần suất theo IP (Cloudflare `CF-Connecting-IP`) + Cloudflare Turnstile nếu bị spam.
- **Email**: dùng SMTP App Password của hộp thư sales@ đã lên kế hoạch cho WordPress (thay Resend của bản tháng 10 để không
  thêm dịch vụ ngoài); cấu hình bằng biến môi trường, không đưa vào git.

## 8. Giao diện và hiệu năng

- Trang chủ: chuyển bản "từng cảnh" (HTML/CSS/JS thuần trong `scrollcraft/builds/skv-trang-chu`) thành component React,
  giữ nguyên canvas/WebGL chạy phía trình duyệt; nội dung chữ và số "Chờ sếp điền" lấy từ một "global" Payload.
- Trang sản phẩm/bài: trả HTML phía máy chủ (Server Components), có bộ nhớ đệm và làm mới khi biên tập viên xuất bản
  (revalidate theo tag); trang chặn JavaScript vẫn đủ nội dung.
- Kiểm tra tự động: Playwright + axe (đã dùng cho trang chủ), kịch bản quét URL cũ, Lighthouse cho LCP/CLS.

## 9. Kiểm thử và phát hành

- **Sức chứa VPS (đo trước khi chép dữ liệu lên VPS)**: đo bản dựng production với dữ liệu thật trên máy tính (đỉnh RAM
  khi tối ưu ảnh lạnh, khi nhập, khi chạy job, khi sao lưu) và đo nền VPS hiện tại (chỉ đọc: RAM, swap, đĩa, độ trễ
  WordPress). Điều kiện dừng: tổng đỉnh RAM > 3,2 GB hoặc đĩa trống < 8 GB sau khi tính ảnh nhân đôi, WAL, bản sao lưu
  và cache ảnh → trình người dùng nâng gói trước khi tiếp.
- **Migration**: Payload dùng migration cho Postgres ở production (`payload migrate:create` trên máy tính, commit vào
  `src/migrations/`, chạy `payload migrate` khi triển khai); không dùng chế độ tự đẩy schema trên production.
- **Ngày chuyển**: khóa ghi WordPress (chế độ bảo trì cho trang quản trị) → `payload migrate` (schema trước) → nhập lần
  cuối từ dump mới → quét URL đầy đủ qua tên miền thử (tiêu chí môi trường thử: có `noindex`) → gỡ `noindex` → đổi Caddy →
  xóa cache Cloudflare → kiểm sau chuyển trên tên miền chính (HTTP, `Location`, thực thể, canonical, không `noindex`,
  robots, sitemap không còn hreflang en/zh). **Quay lui**: (1) đặt form báo giá web mới ở chế độ "gọi điện" (tắt nhận
  form, hiện hotline) — mốc khóa; (2) xuất mọi yêu cầu báo giá đến trước mốc và gửi email cho sales; (3) đổi Caddy về
  WordPress; (4) xóa cache Cloudflare, quét lại. Không có khoảng hở nào nhận yêu cầu mà không xuất.

- Môi trường thử: tên miền phụ (ví dụ `moi.skv.lighting`) trỏ vào VPS, chặn index (`noindex` + Cloudflare Access hoặc mật
  khẩu) cho tới ngày chuyển.
- Ngày chuyển: nhập lại dữ liệu lần cuối, chạy quét toàn bộ URL cũ (mục tiêu SC-001), đổi cấu hình Caddy để tên miền chính
  trỏ vào web mới; WordPress giữ ở chế độ chỉ đọc vài tuần để quay lại nếu cần. Mọi bước đổi tên miền/DNS phải được người
  dùng xác nhận (hiến pháp — quy trình).

## Còn để ngỏ (không chặn kế hoạch)

- Nâng gói VPS tạm thời hay dọn đĩa trước khi nhập ảnh (mục 1).
- Bật Cloudflare Turnstile ngay hay chỉ khi bị gửi rác (mục 7).
- ~~Hiến pháp còn 2 mục bỏ ngỏ (HOSTING, CMS)~~ — đã đóng ở hiến pháp v1.0.1 ngày 19/11.
