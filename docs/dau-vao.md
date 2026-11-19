# Kiểm kê đầu vào (T002)

Kiểm ngày 19/11/2026. Bản chụp chỉ đọc nằm ở `du-lieu/nguon/` (thư mục này không đưa vào git). Bản gốc không bị sửa.

| Đầu vào | Bản gốc | Bản chụp | Ngày | Ghi chú |
|---|---|---|---|---|
| Báo cáo dọn dẹp v2 | `Dựng mô phỏng\don-dep-web\Bao-cao-don-dep-web-SKV-dep-v2.xlsx` | `du-lieu/nguon/Bao-cao-don-dep-web-SKV-dep-v2.xlsx` (sha256 DA78CD5A…) | 16/11 | Chỉ đọc; không ghi đè bản gốc |
| Dữ liệu kiểm kê WordPress | `don-dep-web\du-lieu.json` | `du-lieu/nguon/du-lieu.json` (51660CD0…) | 16/11 | 881 bài, 560 sản phẩm, 75 danh mục, 28 trang |
| Search Console | `don-dep-web\gsc.json` | `du-lieu/nguon/gsc.json` (FBF96028…) | 16/11 | 998 URL, `[lượt nhấp, lượt hiển thị]`, 16 tháng |
| Đợt dọn 1 đã áp trên web thật | `don-dep-web\dot1.json` | `du-lieu/nguon/dot1.json` (188F0EF6…) | 17/11 | 24 bản ghi **301** (23 sản phẩm + 1 danh mục) và 6 bài **410** (bài khử khuẩn) |
| Dump WordPress | `Downloads\skvligh1_skv (1).sql.gz` | `du-lieu/nguon/skv-wp-2026-11-16.sql.gz` (28F2D405…) | 16/11 9:00 | **Trước** đợt dọn 1–2 (17/11). Đủ để viết và thử script nhập; lần nhập thật cần dump mới (◆ lấy bản sao lưu đêm từ VPS) |
| `wp-content/uploads` | Chỉ có trên VPS và bản sao lưu Drive | — | — | **Chưa có trên máy** (~5 GB). Cần từ Phase 3 (T042) — ◆ hỏi bạn trước khi tải về |
| Sitemap WordPress | skv.lighting/sitemap_index.xml (công khai) | — | — | Lấy khi chạy T028 |
| 30 chuyển hướng Rank Math | Trong DB WordPress (bảng Rank Math) | Trong dump | — | T066 đọc từ dump; đối chiếu với `dot1.json` |
| Danh sách 53 PDF | Suy từ dump (`wp_posts` loại attachment `.pdf`) | — | — | T028/T030 |
| Trang chủ bản duyệt | Nguồn để chuyển sang React: `Thiết kế web SKV\scrollcraft\builds\skv-trang-chu\canh-rieng.html` + `canh.css`, `trang.css`, `canh.js`, `hoi-truong-3d.js`, `assets/`, `vendor/` | — | 18/11 (v17) | **Chuẩn so sánh duy nhất** khi nghiệm thu: `Thiết kế web SKV\Trang-chu-SKV-tung-canh.html` (bản một file đóng gói từ cùng nguồn) |

## Phát hiện cần bạn quyết (◆)

1. ✅ **Đã chốt 19/11** (người dùng: "bảo xóa bài khử khuẩn") — giữ **410**, loại `xoa-han`. **Mã 410 cho bài khử khuẩn.** Đợt dọn 1 trên web thật đã trả **410 (đã gỡ hẳn)** cho 6 bài khử khuẩn/PRAVI, không phải
   301. Hợp đồng đường dẫn hiện chỉ có 200 / 301 / 404. Đề xuất: web mới giữ đúng **410** cho các URL đó (Google đã thấy
   410; đổi sang 404 hay 301 là thay đổi không cần thiết) — thêm loại `go-410` vào bảng Chuyển hướng và danh mục URL.
2. **Dump mới sau đợt dọn.** Lần nhập thật (và ngày chuyển) cần dump sau 17/11; lấy từ bản sao lưu đêm trên VPS.
3. **Thư mục ảnh ~5 GB.** Cần tải từ VPS hoặc Drive về máy trước T042.
4. ✅ **Đã chốt 19/11** — bài Gộp / Gỡ + 301 chưa có đích hoặc chưa duyệt (371 URL): **tạm giữ nguyên trang**. Danh mục URL (`npm run danh-muc-url`) ghi chúng là `giu` kèm ghi chú "Tạm giữ".
5. ✅ **Đã duyệt 19/11** (người dùng: "Duyệt cả 4") — 2 slug trùng và 2 trang từ khóa sản phẩm, đề xuất trong `scripts/danh-muc-url/quyet-dinh.json`. Trên web thật hiện nay WordPress trả trang sản phẩm ở `/man-hinh-led-dan-kinh/` và trang danh mục ở `/may-phun-kim-tuyen/` (đã kiểm 19/11), nên hai bài viết trùng slug chưa từng mở được ở địa chỉ đó → đổi slug, không cần 301.
6. ✅ **Đã duyệt 19/11** (người dùng: "Duyệt cả 17") — 13 URL theo đúng web thật (Rank Math đang 301), trang tác giả → tin tức, tuyến mới kế nhiệm 3 trang cũ cùng mục đích. Danh mục URL: **1.684 URL, 0 mục chặn**; 2 chuyển hướng được rút về một bước, khớp web thật.

## Bổ sung 19/11 (Phase 3)

- `du-lieu/nguon/doi-chieu-H-series/`: bản chụp chỉ đọc của `Dựng mô phỏng\don-dep-web\doi-chieu-H-series\` (đối chiếu NovaStar H2/H5/H9/H15 ngày 17/11). Bước nhập `da-soat` (T041) đọc `ban-moi-4-trang.json` và kiểm phiên bản tài liệu trong `H*.md`.
- `du-lieu/bao-cao/thong-so-trong-van.csv`: do bước nhập `san-pham` sinh ra (số liệu còn trong câu văn, cho người duyệt văn và test T046).
- `du-lieu/nguon/pdf-web-2026-11-19/`: 53 PDF tải từ skv.lighting ngày 19/11 (52,9 MB, người dùng đồng ý), giữ cấu trúc thư mục uploads; đã chép vào `du-lieu/uploads` bằng `doi-soat-uploads --chep`. Ảnh (~5 GB) chưa tải.
