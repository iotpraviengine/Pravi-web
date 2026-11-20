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

- **T070 — hai lượt có ghi:** lượt 2 (`--ghi-de`) so với lượt 1: **không khác bản ghi nào** trong 7.572 bản ghi (chuyên mục,
  trang, bài, công trình, chuyển hướng, đường dẫn, tài liệu, media; bỏ trường thời gian).
- **html.csv:** 0 dòng "chưa xử lý". Shortcode Flatsome mang nội dung được chuyển thành HTML trước khi làm sạch
  (`scripts/nhap-wordpress/shortcode.ts`): `[block]` (khối dùng lại), `[gallery]`/`[ux_gallery]`/`[ux_image]`/`[ux_banner]`/
  `[ux_image_box]` (ảnh thật), `[ux_video]`/`[embedyt]` (YouTube), `[button]` (liên kết), `[accordion-item]`/`[tab]`/`[title]`
  (tiêu đề). Bỏ có quyết định: giỏ hàng/thanh toán WooCommerce, contact-form-7 (thay bằng form báo giá), danh sách động
  của theme (`ux_products`, `blog_posts`, `ux_pages`), đồng hồ đếm ngược, nút mạng xã hội/chia sẻ, logo, menu bên, `[l]`
  (nằm trong mã Google Tag Manager dán tay). Chữ trong ngoặc vuông như "[Fine Grayscale]" giữ nguyên.
- **T071 — quét qua Caddy:** phạm vi bài/trang/chuyên mục/công trình/410/alias + tuyến /tin-tuc/, /cong-trinh/, trang chủ:
  **1.099/1.099 đạt** (định danh `skv:id`, canonical, noindex ở bản thử, 301 một bước, 410). Phạm vi sản phẩm vẫn 883/883.

## Việc còn mở

1. **4 bài "Cập nhật"** (`hieu-ung-tuyet-bay-va-den-laser…`, `huong-dan-cach-ve-sinh-man-hinh-led-don-tet`,
   `may-phun-tuyet-noel…`, `man-hinh-led-gob-nang-cap-do-ben…`): báo cáo dọn dẹp chỉ đánh dấu cần cập nhật, **chưa có bản đã
   sửa** → đã nhập bản WordPress; nhân viên sửa trong CMS.
2. **PDF gắn bài (T067):** chỉ một bài (`/phan-mem-ledset/`) có liên kết PDF (`ledset-manuals.pdf`) và tệp này **không thuộc
   53 PDF** giữ lại (53 tệp là catalog sản phẩm, đã gắn sản phẩm ở T042) → không gắn được tài liệu nào. Liên kết sẽ chạy khi
   chép toàn bộ thư mục uploads (~5 GB, chưa duyệt tải); nếu không chép thì cần thêm tệp này vào danh sách giữ.
3. **Trang chủ kế nhiệm `trang:99`:** ghi vào `scripts/danh-muc-url/quyet-dinh.json` ngày 20/11 theo FR-005 (trang chủ bản
   "từng cảnh" đã duyệt) để trình quét đối chiếu đúng — cần người dùng xác nhận.
4. **Ảnh bài/trang** trỏ `/wp-content/uploads/…`: trên máy thử chưa có tệp (chỉ có 53 PDF) nên ảnh 404 tới khi chép uploads.
5. **Dump 16/11** chưa có thay đổi đợt dọn 2 trên web thật (17/11, `don-dep-web\dot2*`): cần dump mới khi chốt nhập thật
   (đã ghi ở việc "đối chiếu Skylight").
