# Quickstart: chạy thử và kiểm tra web SKV giai đoạn 2

Các kịch bản để chứng minh bản dựng đạt đặc tả. Mỗi kịch bản ghi lệnh, kết quả mong đợi và tiêu chí nó kiểm.
Cập nhật 19/11 sau rà soát chéo Claude ↔ Codex: mọi phép quét URL/PDF chạy **qua Caddy** (`http://localhost:8080`),
không qua cổng Next 3000, vì production phục vụ uploads bằng Caddy.

## 0. Chuẩn bị (máy tính)

```bash
npm install                        # cần có trước T001 (đọc tài liệu Next trong node_modules)
cp .env.example .env.local         # điền DATABASE_URL, PAYLOAD_SECRET, SMTP_* — không đưa vào git
docker compose -f docker/dev.yml up -d   # Postgres + Caddy (Caddy: /wp-content/uploads tĩnh, còn lại → :3000)
npx payload migrate
npm run build && npm run start     # kiểm trên bản production, không chỉ next dev
```

Tạo tài khoản quản trị đầu tiên ở `/admin` (mật khẩu do người dùng tự đặt, không ghi vào tài liệu).

## 1. Cổng kỹ thuật (T009) — chạy trước mọi thứ khác

Trên bản production: `/` 200; `/admin` đăng nhập được; REST Payload trả dữ liệu; `/api/bao-gia` nhận POST; một tuyến cố
định 200; một slug một tầng và một slug nhiều tầng 200; `/Slug-Hoa` → đúng một 301 tới `/slug-hoa/`; URL bịa → **mã
HTTP 404** (kiểm bằng `curl -sI`, không nhìn chữ trên trang). Kết quả ghi `docs/cong-ky-thuat.md`.

## 2. Nhập dữ liệu WordPress (FR-011)

```bash
npm run nhap:wp -- --dump du-lieu/nguon/skv-wp.sql.gz --uploads du-lieu/nguon/uploads
npm run nhap:wp -- --dump ... --chi-dem
npm run nhap:wp:so-sanh            # chạy hai lượt nhập CÓ GHI trên bản sao DB, so dữ liệu từng bản ghi
```

Mong đợi: bảng đếm khớp báo cáo dọn dẹp v2 — sản phẩm còn bán 537, bài 522 (Giữ 518 + Cập nhật 4), chuyên mục 5;
lượt hai không đổi bản ghi nào; 4 bài Cập nhật là bản đã sửa; báo cáo shortcode/liên kết hỏng không còn mục chưa xử lý.

## 3. Danh mục URL hợp nhất và quét (hiến pháp I, FR-001, FR-002, SC-001)

```bash
npm run danh-muc-url               # → du-lieu/url-cu.csv; DỪNG nếu còn dòng chưa phân loại
npm run quet:url -- --danh-sach du-lieu/url-cu.csv --goc http://localhost:8080 --moi-truong thu --kiem-tuyen-co-dinh
```

Mong đợi: 100 % URL Giữ/Cập nhật → 200, đúng thực thể (`<meta name="skv:id">`), canonical đúng, **có** `noindex` (máy
tính và môi trường thử luôn chặn index; chỉ tên miền chính sau ngày chuyển mới quét `--moi-truong chinh`, kỳ vọng không `noindex`);
100 % Gỡ/Gộp → đúng một 301 tới đích trả 200; 0 chuỗi; biến thể (không "/", chữ hoa) của 50 URL ngẫu nhiên → một 301
tới URL trả 200; biến thể `?utm_source=x` → 200 với canonical sạch; không URL Giữ nào bị tuyến cố định che.

## 4. Uploads và PDF (hiến pháp I, FR-001)

```bash
npm run doi-soat-uploads -- --goc http://localhost:8080
```

Mong đợi: đủ 53 PDF ở đường dẫn gốc, đúng `Content-Type`, đúng sha256; mọi ảnh được nội dung tham chiếu trả 200.

## 5. Thông số chỉ từ tài liệu hãng (hiến pháp II, FR-003, FR-004, SC-007)

- Sản phẩm chỉ có thông số `chua-doi-chieu`: HTML trang, bộ lọc, JSON-LD, kết quả tìm kiếm không chứa mẫu số + đơn vị
  (`npm run test:e2e -- thong-so-khong-lot`).
- Trong `/admin`, đặt một hàng thành `da-doi-chieu` với nguồn không phải tài liệu hãng → nút Xuất bản báo lỗi.
- Sản phẩm không có tài liệu hãng hiện "chưa có tài liệu hãng".

## 6. Biên tập viên sửa nội dung, vòng đời URL, phân quyền (FR-009, FR-010, FR-015, SC-004)

- Đăng nhập vai biên tập: thêm một sản phẩm đầy đủ (bấm giờ, mục tiêu < 10 phút với người chưa dùng), đăng một công
  trình, sửa một đối tác rồi thấy trên trang chủ, sửa mục chung Trang chủ.
- Đổi slug A → B: A trả 301 một bước tới B; chuyển hướng cũ X → A thành X → B; đổi ngược B → A không tạo vòng.
- Biên tập viên bấm "Đề nghị gỡ" trang đã xuất bản: trang vẫn mở; quản trị viên duyệt + chọn đích → URL 301 tới đích;
  hoặc chọn **gỡ hẳn** khi không có trang tương đương → URL trả 410 (bị chặn nếu còn chuyển hướng trỏ vào).
- Yêu cầu báo giá: biên tập viên đổi trạng thái Mới → Đã gọi → Đang báo giá → Xong / Rác; chỉ quản trị viên xuất danh sách.
- `npm run test:e2e -- quyen-api`: gọi thẳng REST/GraphQL bằng khách, biên tập, quản trị theo
  [contracts/quyen-quan-tri.md](contracts/quyen-quan-tri.md) (khách không đọc được nháp và báo giá; biên tập không sửa
  được chuyển hướng, không xóa vĩnh viễn; preview cần đăng nhập).
- Thay đổi lên trang trong ≤ 1 phút **sau khi cache đã nóng** (mở trang trước, sửa, đo).

## 7. Form báo giá (FR-007, SC-006)

```bash
npm run test:e2e -- bao-gia
```

Theo [contracts/bao-gia-api.md](contracts/bao-gia-api.md): bảng ví dụ hợp lệ/không hợp lệ; số đúng → 200 và bản ghi hiện
ngay trong `/admin`; email tới trong 1 phút khi SMTP hoạt động; ngắt SMTP → vẫn 200, bật lại thì được gửi ở lượt quét kế
tiếp sau khi bản ghi đủ điều kiện nhận lại; **khởi động lại container giữa chừng** → không mất yêu cầu (có thể gửi trùng nếu
SMTP đã nhận trước khi DB ghi); trường bẫy → không lưu; lần thứ 6 trong 10 phút → 429; tắt JavaScript → lỗi cạnh
ô hoặc trang "đã nhận".

## 8. Tìm và lọc sản phẩm (FR-013, FR-014)

Tìm "H5", "P2.5", "máy khói" → kết quả đúng ở top 3 (dữ liệu kiểm ghi trong `tests/fixtures/tim-kiem.json`). Lọc "Màn hình
LED" + "ngoài trời" + 3–6 mm → chỉ sản phẩm thỏa cả ba (giá trị lọc suy từ thông số đã đối chiếu); URL lọc chia sẻ được.

## 9. Truy cập, hiệu năng (hiến pháp V, SC-003, SC-005)

```bash
npm run quet:a11y -- --thu 100     # đo thử 100 trang để ước thời gian
npm run quet:a11y                  # toàn bộ URL trong sitemap ở 390 và 1440 px + mọi mẫu trang ở 1024 px; chạy tiếp được
npm run test:lighthouse            # dò hồi quy (12 trang, 4G chậm mô phỏng) — KHÔNG phải ngưỡng SC-003 (ADR 0001); đo local qua HTTPS/HTTP2
# Ngưỡng SC-003: Core Web Vitals người dùng thật trên điện thoại, LCP p75 < 2,5 s, CLS p75 < 0,1 (Search Console, sau ngày chuyển — T097)
npx playwright test tests/e2e/mau-trang.spec.ts   # mọi mẫu trang: H1, nội dung, liên hệ, không tràn; sitemap, robots, llms.txt, JSON-LD, 404
# (bỏ `npm run test:nojs` từ 21/11 — hiến pháp 2.0.0 không còn yêu cầu chạy khi tắt JavaScript)
```

Mong đợi quét a11y: 0 lỗi WCAG 2.2 AA, 0 lỗi console, không tràn ngang, ở mọi URL.

## 10. Trang chủ theo bản đã duyệt (hiến pháp IV, FR-005)

Chụp trang chủ ở 1440, 1024 và 390 px, so với bản duyệt ghi trong `docs/dau-vao.md` (một file chuẩn duy nhất): cùng bố
cục, chữ, cảnh soi điểm ảnh 3D (và ảnh thay thế khi không có WebGL / giảm chuyển động).

## 11. Sức chứa VPS, môi trường thử, diễn tập ngày chuyển (SC-001 lần cuối; SC-002 đo 8 tuần sau)

- Đo sức chứa theo research 9 trước khi chép dữ liệu lên VPS; vượt điều kiện dừng → hỏi người dùng nâng gói.
- Trên `moi.skv.lighting` (noindex): khôi phục bản sao lưu Postgres + uploads vào máy trắng, chạy lại kịch bản 3 (với
  `--goc https://moi.skv.lighting --moi-truong thu`, kỳ vọng có `noindex`), 4, 9.
- Diễn tập ngày chuyển và quay lui trên môi trường thử, ghi thời gian từng bước.
- Mọi bước đổi DNS/Caddy trên máy thật chờ người dùng xác nhận; sao lưu trước khi đổi.
- Sau khi chuyển: xóa cache Cloudflare các URL liên quan, rồi chạy lại kịch bản 3 trên tên miền chính **qua Cloudflare**
  với `--goc https://skv.lighting --moi-truong chinh` (kỳ vọng không `noindex`); kiểm sitemap không còn hreflang en/zh,
  robots chặn `/admin`; xóa cache Cloudflare các URL đổi; theo dõi Search Console hằng tuần trong 8 tuần.
