# Khớp web theo sườn web SKV mới bản 5 (FR-018, 20/11/2026)

Nguồn: `Thiết kế web SKV/hop-dinh-huong-20-11/Suon-web-SKV-moi-v5.xlsx` (trình sếp 21/11). Người dùng quyết 20/11:
"Cứ khớp hết theo sườn, sếp chốt thì chỉnh sau". Câu còn mở trong tab Cần chốt đi theo **phương án A** (khung bấm thử
cũng dựng theo A). Sếp chốt khác thì sửa ở những chỗ ghi trong cột "Sửa ở đâu" — phần lớn là dữ liệu, không phải code.

## Đã khớp

| Sườn | Trên web thử | Sửa ở đâu khi sếp chốt khác |
|---|---|---|
| Đầu trang: logo · menu cấp 1 · ô tìm kiếm · hotline · Nhận báo giá | Hàng 1: logo, ô tìm kiếm, gọi, Zalo, Nhận báo giá. Hàng 2 menu (≥ 1100 px). Điện thoại: nút Menu, ô tìm kiếm trong bảng | — |
| Menu cấp 1 (PA A): Sản phẩm · Giải pháp · Dịch vụ · Dự án · Thương hiệu · Tài nguyên · Tin tức · Về SKV · Liên hệ | Đúng 9 mục. Menu Sản phẩm xổ nhóm lớn → nhóm nhỏ (lấy từ dữ liệu) | CMS → Cấu hình trang → Điều hướng (menu). PA B: xóa bớt mục |
| Chân trang: công ty, cột Sản phẩm, Giải pháp, Tài nguyên, Về SKV, chính sách | Đủ; 5 trang chính sách ở hàng riêng | CMS → Điều hướng → Chân trang |
| Sản phẩm theo loại thiết bị: 6 nhóm lớn → hub | `/san-pham/` và menu: Màn hình LED · Bộ xử lý hình ảnh & điều khiển (mới) · Linh kiện màn LED · Đèn sân khấu · Thiết bị hiệu ứng · Vật tư tiêu hao; hub Switcher (mới). URL cũ giữ nguyên | `scripts/nhap-wordpress/suon-nhom.json` rồi `npm run nhap:wp -- --nhap suon`, hoặc sửa từng nhóm trong CMS |
| Mỗi model một nhóm chính (breadcrumb) | `SanPham.nhomChinh` cho 537 sản phẩm theo cột "máy tự xếp" của Bảng 560 SP (1 sửa tay: wpId 12465 → Cabin LED). Breadcrumb: Trang chủ › Sản phẩm › nhóm lớn › hub › model | Sales/kỹ thuật sửa trường "Nhóm chính" trong CMS, hoặc `nhom-chinh-sp.json` |
| Danh mục ứng dụng cũ → Giải pháp, giữ URL 200 | 7 nhóm (LED phòng họp, hội trường, sân khấu, sự kiện, quảng cáo, karaoke-bar; đèn KTV) loại "Ứng dụng", nằm dưới Giải pháp | `suon-nhom.json` (loai) |
| Danh mục hãng → Thương hiệu; dòng là con của hãng | 17 nhóm hãng loại "Hãng", nhóm con loại "Dòng"; `/thuong-hieu/` liệt kê các hãng | `suon-nhom.json` (danh sách `hang`) |
| Trang tổng mục liệt kê trang con | `/giai-phap/`, `/thuong-hieu/`, `/dich-vu/`, `/ve-skv-lighting/`, `/tai-nguyen/`, `/tin-tuc/` hiện "Trong mục này" theo menu | Menu con trong CMS |
| Tài nguyên | `/tai-nguyen/` mới: phần mềm và dữ liệu tải về, video, hỏi đáp, catalogue PDF theo hãng (đường dẫn PDF cũ) | Menu con "Tài nguyên" |
| Báo giá riêng `/bao-gia/` (PA A) | Mới; nút Nhận báo giá ở đầu trang, `/san-pham/` và trang sản phẩm trỏ về đây; `?sp=` hiện tên model và ghi URL model cho sales | PA B: đổi link nút về `/lien-he/` |
| Tìm kiếm thông minh, noindex | `/tim-kiem/`: không phân biệt dấu, khoảng trắng; "h 2" ra NovaStar H2 trước, sản phẩm trước bài | — |
| Khối thiếu dữ liệu thì ẩn | Nhóm không có sản phẩm, mục menu trỏ trang chưa có đều không hiện | — |

## Chưa làm — chờ dữ liệu hoặc sếp chốt (không đoán)

- **Nội dung mới**: khoảng 20 trang giải pháp (nội dung, cấu hình mẫu, khoảng giá), Kiến thức, So sánh, Thuật ngữ, Tin đối
  ngoại, Sự kiện & triển lãm, Năng lực – chứng nhận, Tư vấn khảo sát, Bảo trì. Chưa có bài nên chưa tạo trang (tránh trang
  rỗng); menu tự hiện khi trang được đăng.
- **Trang thương hiệu đầy đủ** (tình trạng xác minh, giấy chứng nhận, hỗ trợ kỹ thuật): cần danh sách hãng SKV phân phối
  chính thức và ảnh giấy (tab Cần chốt). Trang hãng hiện là trang nhóm hãng cũ (danh sách sản phẩm).
- **Form báo giá theo sườn** (tên, mô tả bắt buộc; số lượng/diện tích/tiến độ theo ngữ cảnh): cần sửa hợp đồng
  `contracts/bao-gia-api.md`, collection YeuCauBaoGia và email. Hiện dùng form đang chạy + ngữ cảnh qua "Trang khách đang xem".
- **FAQ đã xác minh, trường xác minh (người viết, kỹ thuật duyệt, ngày)**: cần thêm trường vào các collection; chỉ hiện khi
  sales/kỹ thuật đã xác minh (Bước tiếp 5c).
- **Trang tài liệu HTML cho từng PDF**, trang phần mềm/firmware, bộ lọc sản phẩm (T079), lọc dự án.
- **URL trùng chủ đề**: `/du-an-thi-cong/` (chuyên mục cũ) và `/cong-trinh/` (danh sách mới, menu "Dự án" trỏ vào đây);
  `/phu-kien-san-khau/` gộp vào hub "Bàn điều khiển & phụ kiện sân khấu"; danh mục rỗng Skylight, Đèn tạo hiệu ứng, Chớp
  LED — ghi vào bảng URL cũ → đích, chỉ 301 khi sếp duyệt.
- 23 sản phẩm WordPress chưa nhập (Bảng 560 SP có 560, web thử 537): quyết từng URL.

## Kiểm

- `tests/e2e/dieu-huong.spec.ts`: menu, chân trang, `/san-pham/` 6 nhóm lớn, breadcrumb theo cây sườn, trang tổng mục,
  tìm kiếm "h 2", báo giá điền sẵn model, CMS từ chối link chết; chạy ở 1440/1024/390 px.
- `tests/unit/timKiem.test.ts`: chuẩn hóa và xếp hạng tìm kiếm.
- Bước `suon` chạy lại không ghi gì (70 nhóm, 536 sản phẩm "không đổi").
