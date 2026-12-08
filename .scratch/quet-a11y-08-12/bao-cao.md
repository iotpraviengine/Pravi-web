Status: ready-for-human

# T085 — Quét a11y toàn bộ sitemap (SC-005), 08/12/2026

Kết luận: **về code, tất cả lỗi đã sửa xong**: kiểm lại trên bản cục bộ đã sửa, 0 lỗi WCAG 2.2 AA, 0 lỗi console do code, không trang nào tràn ngang.
Còn **7 bài cũ có 11 ảnh hotlink từ trang ngoài đã chết**. Đây là lỗi nội dung, phải xóa hoặc thay ảnh trong CMS (danh sách ở mục 4).
Các bản sửa **chưa đưa lên moi**: số liệu trên moi chỉ về 0 sau khi triển khai.

## 1. Cách chạy

- Script: `scripts/quet-a11y/index.ts` (`npm run quet:a11y`). Dùng axe WCAG 2.0/2.1/2.2 A + AA, bắt lỗi console/pageerror và tràn ngang. Quét mọi URL ở 390 và 1440 px; 15 mẫu trang quét thêm ở 1024 px.
- Gốc: `https://moi.skv.lighting` (đang chạy `5321d90-thu`). Sitemap có 1.506 URL, tức 3.026 lượt quét. Chạy song song 2: ~1,1–1,4 s/lượt, tổng ~60 phút. VPS không quá tải.
- Lệnh:
  - Chạy thử: `--thu 100` (214 lượt, ~4 phút).
  - Chạy toàn bộ: `npm run quet:a11y -- --goc https://moi.skv.lighting --song-song 2`.
  - Kiểm lại trên bản đang sửa: `npm run quet:a11y -- --goc http://localhost:3016 --lay-loi-tu https://moi.skv.lighting`.
- Script đã cập nhật hôm nay:
  - Tiến độ lưu riêng theo máy chủ: `du-lieu/bao-cao/a11y-tien-do-<host>.json`.
  - Thêm `--chi-loi` và `--lay-loi-tu`. Lượt kiểm lại xuất ra `a11y-kiem-lai.csv`.
  - Trước đây `exclude(["iframe","html"])` không chặn được: lượt quét 21/11 vẫn ra lỗi bên trong trình phát YouTube. Nay loại hẳn thẻ iframe khỏi axe và tự kiểm `title` của iframe đang hiện (bỏ qua iframe 1×1 ẩn của Cloudflare).
  - Quét ở `reducedMotion: reduce`. Lý do: khối "nổi lên khi cuộn" đang mờ dở ở mép màn hình khiến axe đo tương phản sai. Chế độ này quét trạng thái cuối của trang.

## 2. Kết quả quét moi (trước khi sửa)

Có 714 lỗi trên 596/1.506 URL (`du-lieu/bao-cao/a11y-moi-0812-truoc-sua.csv`, `a11y-tom-tat.json`).

| Lỗi | Lượt | Nguyên nhân (component dùng chung) | Sửa |
|---|---|---|---|
| label-content-name-mismatch | 505 | `ThuVienAnh`: nút ảnh lớn có chữ "1/5" ở góc, nhưng tên nút lại là "(5 ảnh)" | Tên nút đổi thành "Xem ảnh lớn: …, ảnh 1/5" |
| link-in-text-block | 150 | Mẫu bài viết: `.prose a` chỉ đặt màu gạch chân, còn globals lại đặt `a { text-decoration: none }`; khối "…hoặc Liên hệ" (`p.muted`) ở /bao-gia/; liên kết Zalo trong khối trống của trang sản phẩm | Các liên kết này luôn gạch chân |
| scrollable-region-focusable | 18 | Bảng cuộn ngang `.bang-cuon` trong bài không nhận focus bằng bàn phím | Thêm `tabindex="0"`, `role="region"`, nhãn và viền focus |
| console + pageerror (React #418) | 2 | Bảng lồng bảng: regex bọc `.bang-cuon` đóng `</div>` ngay ở bảng con, làm vỡ HTML | Chỉ bọc bảng ngoài cùng (đếm độ sâu) |
| console "compute-pressure" | 3 | Khung YouTube trong bài cũ thiếu `allow` | `lamSachHtml` bổ sung `allow` (có compute-pressure) |
| definition-list | 4 | Khung chú thích ảnh WordPress `<dl id="attachment_…">` có `<br>` lẫn vào | `lamSachHtml` chuyển dl/dt/dd thành div |
| overflow-x 11 px | 2 | URL/email viết thẳng trong bài; `.prose` của mẫu bài viết thiếu `overflow-wrap` | Thêm `overflow-wrap: anywhere` |
| color-contrast | 11 | Liên kết đỏ trên hàng tiêu đề bảng nền tối (3,49:1); số lớn của banner /cong-trinh/ ở 22 px (3,33:1, chưa đủ cỡ chữ lớn); thẻ đang mờ dở do hiệu ứng cuộn | Chữ trắng gạch chân; số lớn lên 24 px; quét ở reducedMotion |
| console "Failed to load resource" | 18 | Ảnh hotlink từ trang ngoài đã chết, nằm trong bài cũ | **Nội dung**, xem mục 4 |

Commit cục bộ (chưa push, chưa đưa lên moi):

- `e108bf2` liên kết bài viết, bảng cuộn, tiêu đề bảng, số banner, nhãn nút ảnh.
- `e7ded4c` bảng lồng bảng, dl WordPress, allow cho iframe YouTube, ngắt URL dài; thêm 2 kiểm thử vào `tests/unit/lamSachHtml.test.ts`.
- `9ea3c8d` cập nhật script quét; liên kết Zalo ở khối trống.

## 3. Kiểm lại sau khi sửa

Chạy lại 668 lượt từng lỗi trên moi, đối chiếu với bản dev cục bộ `http://localhost:3016` (code sau khi sửa; `a11y-kiem-lai.csv`):

- axe: còn 1 lỗi Zalo, đã sửa ngay (`9ea3c8d`, kiểm lại cho 0) và 1 lỗi ở `/switcher/` (xem mục 5). Ngoài ra không còn lỗi axe nào.
- Không còn trang nào tràn ngang.
- console: hết lỗi do code (React #418, compute-pressure). Còn lại chỉ là nhiễu của máy cục bộ: 404 ảnh `/wp-content/…` (máy cục bộ không có thư mục ảnh WordPress), và máy chủ dev thỉnh thoảng trả 503/500. Các trang này kiểm lại riêng đều cho 0, cùng với lỗi ảnh ngoài ở mục 4.

**Cần làm khi đưa lên moi:** chạy lại toàn bộ bằng `npm run quet:a11y -- --goc https://moi.skv.lighting --lam-lai --song-song 2` (~60 phút). Kỳ vọng kết quả chỉ còn lỗi console của 7 bài ở mục 4, nếu lúc đó nội dung chưa sửa.

## 4. Không sửa được trong code: ảnh ngoài đã chết trong bài cũ (cần sửa trong CMS)

Trình duyệt báo lỗi console, người đọc thấy khung ảnh vỡ. Cách sửa: xóa ảnh, hoặc tải ảnh có quyền dùng lên thư viện rồi thay vào.

- `/top-8-man-hinh-led-quang-cao-lon-nhat-tren-the-gioi/`: 3 ảnh `media-api.advertisingvietnam.com` (tên miền không còn).
- `/ao-thuat-gia-dau-tien-bieu-dien-tuong-tac-led-cong-nghe-4d/`: `bachnientruongtho.com/…/nguyen-phuong-7.jpg` (tên miền không còn); `static.tuoitre.vn/…/-mg-9443-1497698897.jpg` (chứng chỉ lỗi).
- `/top-7-loai-hinh-su-kien-can-thiet-cho-moi-doanh-nghiep/`: `static.mnewsvn.com/uploads/28/5ba2512812dee.jpg`.
- `/top-08-xu-huong-cong-nghe-hang-dau-nganh-event-trong-tuong-lai/`: `agcdn-…netdna-ssl.com/…alphagamma….jpg` (tên miền không còn); `blogs.sap.com/…/IMG_9061.jpg` (trang gốc chặn nhúng).
- `/so-sanh-cong-nghe-trinh-chieu-man-hinh-ghep-led-va-lcd/`: `micomgroup.vn/…/man-hinh-ghep-lcd-va-led-2-1024x359.jpg`.
- `/6-loai-den-san-khau-phong-tra-nao-cung-can-co/`: `hitproduction.vn/…/phong-tra-noi-tieng-tphcm-mtv-hit-production.jpg`; `scontent.smarttourism.vn/…/phongtracamthi2_275040272.jpg` (chứng chỉ lỗi).

## 5. Ghi chú cho việc khác

- `/switcher/` trên bản cục bộ: số "(13)" của mục đang chọn (`.hangNhomSo`) màu `#6e6e73` trên nền `#f0f0f3`, chỉ đạt 4,45:1. Nền này đến từ `src/components/mau-trang/switcher.module.css`, phần đang sửa dở chưa commit của phiên khác, moi chưa có. Mình không đụng vào. Cách sửa: dùng `--text` cho số, hoặc nền sáng hơn.
- Kết quả quét 21/11 (local 8090) lưu ở `du-lieu/bao-cao/a11y-tom-tat-2111.json`.
