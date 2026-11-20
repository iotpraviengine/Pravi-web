# Kết quả nhập WordPress — Phase 5 (T064–T071), 20/11/2026

Nguồn: bản sao DB WordPress `du-lieu/nguon/skv-wp-2026-11-16.sql.gz` (MariaDB tạm), danh mục URL `du-lieu/url-cu.csv`
(sinh lại 20/11 bằng `npm run danh-muc-url`, 1.684 dòng), `content/projects/*.md` (bản web tháng 10).

```
npm run nhap:wp -- --nhap chuyen-muc,trang,bai-viet,cong-trinh,chuyen-huong-bai,tai-lieu-bai
npm run nhap:wp:so-sanh -- --nhap chuyen-muc,trang,bai-viet,cong-trinh,chuyen-huong-bai,tai-lieu-bai --ghi-de   # T070
npm run quet:url -- --pham-vi bai-viet --goc http://localhost:8080 --moi-truong thu --kiem-tuyen-co-dinh     # T071
```

## Số lượng

| Loại | Nhập | Ghi chú |
|---|---|---|
| Chuyên mục | 4 | Hoạt động doanh nghiệp, Dự án thi công, Giải pháp, Tin tức khác. "Tin Tức" (/tin-tuc/) là tuyến cố định mới (kế nhiệm đã duyệt) |
| Trang | 25 | Trang chủ, /san-pham/, /lien-he/ là tuyến cố định; trang LAMVT không có trong danh mục |
| Bài viết | 863 | 511 Giữ + 348 Gộp/Gỡ tạm giữ (chưa đích/chưa duyệt, quyết định 19/11) + 4 Cập nhật; 339 bài có "Sản phẩm liên quan" |
| Công trình | 43 | Cả 43 gắn bài dự án cùng slug → không có trang riêng; bước điểm ảnh chỉ điền khi khớp tiêu đề; diện tích, năm để "Chờ sếp điền" |
| Chuyển hướng | 48 Rank Math + 1 alias mới; 45 đã có (Phase 3) | Đích cuối một bước theo danh mục |
| 410 | 6 | Bài khử khuẩn/PRAVI (đợt dọn 1) |

## Nghiệm thu

- **T070 — hai lượt có ghi:** lượt 2 (`--ghi-de`) so với lượt 1: **không khác bản ghi nào** trong 15.609 mục (lần chạy sau lượt 3 rà soát) — nội dung
  từng bản ghi (chuyên mục, trang, bài, công trình, chuyển hướng, đường dẫn, tài liệu, media), `updatedAt` và tổng số phiên
  bản (Codex P5-05: bộ nhập không ghi khi dữ liệu không đổi; làm sạch HTML là phép bất biến — bỏ chữ rác trong iframe).
- **html.csv:** 0 dòng "chưa xử lý"; mỗi lần mở rộng shortcode thất bại được ghi theo tài liệu và làm lệnh nhập thoát mã 1
  (Codex P5-04). Shortcode Flatsome mang nội dung được chuyển thành HTML trước khi làm sạch
  (`scripts/nhap-wordpress/shortcode.ts`): `[block]` (khối dùng lại — chỉ khối đã xuất bản, không mật khẩu), `[gallery]`/
  `[ux_gallery]`/`[ux_image]`/`[ux_banner]`/`[ux_image_box]` (ảnh thật; thiếu `_wp_attached_file` thì dùng guid),
  `[ux_video]`/`[embedyt]` (YouTube, cả playlist), `[button]` (liên kết), `[accordion-item]`/`[tab]`/`[title]` (tiêu đề).
  Bỏ có quyết định: giỏ hàng/thanh toán WooCommerce, contact-form-7 (thay bằng form báo giá), danh sách động của theme
  (`ux_products`, `blog_posts`, `ux_pages`), đồng hồ đếm ngược, nút mạng xã hội/chia sẻ, logo, menu bên, `[l]` (trong mã
  Google Tag Manager dán tay), ảnh trỏ attachment đã bị xóa khỏi WordPress (trang 552, bài 7791). Chữ trong ngoặc vuông như
  "[Fine Grayscale]" giữ nguyên.
- **Bài/trang có mật khẩu, khối nháp:** không nhập (Codex P5-02/P5-11; so theo số byte vì collation coi " " = ""); dump hiện tại
  không có mục nào trong danh mục giữ. Nếu dump mới đặt mật khẩu cho một bài/trang đang công khai ở web mới, bộ nhập **dừng
  trước mọi lần ghi** (mã 1) và in danh sách; quản trị viên gỡ URL theo vòng đời URL rồi nhập lại.
- **Tài nguyên (Codex P5-03, người dùng duyệt 20/11 "tải đúng tệp được dùng"):** `npx tsx scripts/tai-uploads-tham-chieu.ts`
  tải 4.581 tệp (506 MB) bài/trang tham chiếu từ skv.lighting vào `du-lieu/uploads` (gồm `ledset-manuals.pdf` và hơn 140
  PDF của các trang "Tải dữ liệu…"). 36 tệp đã **404 sẵn trên web cũ** (danh sách bền `du-lieu/nguon/tep-404-web-cu.json`, báo cáo `du-lieu/bao-cao/tai-uploads.csv`) → bộ nhập bỏ
  tham chiếu (`tepHong.ts`: 36 ảnh trong 26 tài liệu, 1 liên kết giữ chữ, 2 ảnh đại diện không gắn), ghi trong html.csv.
- **T071 — quét qua Caddy:** `--pham-vi bai-viet --kiem-tuyen-co-dinh --kiem-tai-nguyen` (GET mọi ảnh/PDF trong nội dung
  bài/trang): **1.099/1.099 đạt** (định danh `skv:id`, canonical, noindex ở bản thử, 301 một bước, 410, tài nguyên 200).
  Phạm vi sản phẩm vẫn 883/883.

## Quyết định của người dùng (20/11)

- **4 bài "Cập nhật"** (`hieu-ung-tuyet-bay-va-den-laser…`, `huong-dan-cach-ve-sinh-man-hinh-led-don-tet`,
  `may-phun-tuyet-noel…`, `man-hinh-led-gob-nang-cap-do-ben…`): chưa có bản đã sửa → **giữ tạm bản WordPress**, nhân viên
  sửa trong CMS. Nghiệm thu T065 tính theo quyết định này (Codex P5-07).
- **Trang chủ kế nhiệm `trang:99`** bằng trang chủ bản "từng cảnh" (FR-005): **xác nhận** (quyet-dinh.json, 20/11).
- **T067:** `ledset-manuals.pdf` phục vụ như tệp thường ở đúng đường dẫn cũ (không thuộc 53 TaiLieu catalog sản phẩm).

## Việc còn mở

1. **Ảnh sản phẩm** (thẻ "Sản phẩm liên quan", trang sản phẩm) vẫn trỏ thư mục uploads đầy đủ (~5 GB, chưa duyệt tải) —
   kiểm ở phạm vi sản phẩm khi chép uploads lúc triển khai.
2. **Dump 16/11** chưa có thay đổi đợt dọn 2 trên web thật (17/11, `don-dep-web\dot2*`): cần dump mới khi chốt nhập thật
   (đã ghi ở việc "đối chiếu Skylight").
