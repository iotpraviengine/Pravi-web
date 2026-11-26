# Số liệu Search Console trước ngày chuyển (T094, mốc SC-002)

Nguồn: tệp xuất Search Console của skv.lighting, "Hiệu suất trên Tìm kiếm", loại Web, **7 ngày 17/11–23/11/2026**, người dùng
gửi 26/11. Bản gốc (CSV) lưu ở `docs/so-lieu-gsc-20261126/`. Kế hoạch ban đầu cần 8 tuần; 7 ngày là mốc tạm, nên xuất thêm
bản 3 tháng ngay trước ngày chuyển để so cho chắc (dao động theo tuần lớn: 122–197 lượt nhấp/ngày).

## Tổng

| Chỉ số | 7 ngày | Trung bình/ngày |
|---|---|---|
| Lượt nhấp | 1.115 | 159 |
| Lượt hiển thị | 34.311 | 4.902 |
| CTR | 3,25 % | |
| Vị trí trung bình | khoảng 6,1 | |

Theo ngày (nhấp / hiển thị): 17/11 196/5.650 · 18/11 197/5.722 · 19/11 162/5.379 · 20/11 143/4.461 · 21/11 122/3.750 ·
22/11 167/4.771 · 23/11 128/4.578. Thiết bị: máy tính 580 nhấp, điện thoại 532, máy tính bảng 3. Việt Nam 1.041/1.115 nhấp.

**Ngưỡng báo động sau chuyển (T097):** tuần nào lượt nhấp < 80 % mốc, tức **dưới khoảng 890 lượt/tuần**, thì báo người dùng.

## Trang nhiều lượt nhấp nhất (7 ngày)

| Nhấp | Hiển thị | Vị trí | Trang |
|---|---|---|---|
| 61 | 665 | 3,1 | /may-phun-tuyet/ |
| 36 | 378 | 3,6 | /5-phan-mem-dieu-khien-man-hinh-led-pho-bien/ |
| 29 | 1.678 | 3,1 | /led-7-doan-la-gi/ |
| 23 | 196 | 4,0 | /dung-dich-tao-tuyet/ |
| 22 | 723 | 5,7 | /den-san-khau/ |
| 22 | 300 | 8,0 | /may-phun-bong-bong/ |
| 22 | 93 | 6,3 | /cho-thue-may-phun-tuyet-gia-re-tai-ha-noi/ |
| 19 | 515 | 4,7 | /phan-mem-resolume-arena/ |
| 18 | 132 | 4,7 | /novastar-vc6-pro/ |
| 17 | 430 | 5,6 | /den-chieu-logo/ |
| 17 | 147 | 5,4 | /may-phun-phao-dien/ |
| 16 | 296 | 5,6 | /den-karaoke-ktv/ |
| 13 | 462 | 5,9 | /giay-ban-kim-tuyen/ |
| 13 | 115 | 4,7 | /wp-content/uploads/2024/07/Thong-so-card-nhan-Novastar-DH7512-S-V1.1.1.pdf |
| 12 | 341 | 5,1 | / |

Truy vấn đầu: "máy phun tuyết" (15 nhấp, vị trí 1,4), "máy phun tuyết nhân tạo", "vc6 pro", "máy tạo tuyết", "led 7 đoạn",
"đèn sân khấu", "skv lighting", "vmix".

## Đối chiếu với web mới (26/11)

1.000 trang có hiển thị nhiều nhất, kiểm trên moi.skv.lighting (sau chuyển hướng):

- 988 trang trả 200, chiếm **1.122/1.130 lượt nhấp (99,3 %)**.
- 12 trang 404, trong đó 11 là đường dẫn danh mục WooCommerce cũ `/danh-muc-san-pham/…/<tên>/` (WordPress tự chuyển về
  `/<tên>/`) → đã thêm quy tắc tương tự vào web mới (proxy.ts, 26/11). Còn 1 trang `/man-hinh-led-cob-showroom-trung-bay/`
  web cũ cũng 404.
- Kiểm lại sau khi đổi ảnh 5cf5282-thu (11:51): 11/12 trang giờ 200; còn `/man-hinh-led-cob-showroom-trung-bay/` (web cũ cũng 404). Phủ **1.129/1.130 lượt nhấp**.
