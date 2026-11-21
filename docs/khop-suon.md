# Khớp web theo sườn web SKV mới bản 5 (FR-018, 20/11/2026)

Nguồn: `Thiết kế web SKV/hop-dinh-huong-20-11/Suon-web-SKV-moi-v5.xlsx` (trình sếp 21/11). Người dùng quyết 20/11:
"Cứ khớp hết theo sườn, sếp chốt thì chỉnh sau". Câu còn mở trong tab Cần chốt đi theo **phương án A** (khung bấm thử
cũng dựng theo A). Sếp chốt khác thì sửa ở những chỗ ghi trong cột "Sửa ở đâu" — phần lớn là dữ liệu, không phải code.

## Đã khớp

| Sườn | Trên web thử | Sửa ở đâu khi sếp chốt khác |
|---|---|---|
| Đầu trang: logo · menu cấp 1 · ô tìm kiếm · hotline · Nhận báo giá | Trang con: hàng 1 logo, ô tìm kiếm, gọi, Zalo, Nhận báo giá; hàng 2 menu (≥ 1100 px). Điện thoại: nút Menu, ô tìm kiếm trong bảng. **Ngoại lệ trang chủ**: giữ thanh 5 mục của bản duyệt (FR-017, sườn: "trang chủ làm sau cùng"), chưa có ô tìm kiếm, nút Nhận báo giá cuộn tới form trong trang | — |
| Menu cấp 1 — **chốt 21/11: phương án B + Về SKV** | Đầu trang (cả trang chủ): Sản phẩm · Thương hiệu · Giải pháp · Dự án · Tài nguyên · Về SKV + nút Nhận báo giá. Dịch vụ, Tin tức, Liên hệ xuống chân trang (trang tổng mục vẫn liệt kê mục con). Trang chủ bỏ thanh 5 mục cũ, dùng chung menu CMS | CMS → Cấu hình trang → Điều hướng: "Menu đầu trang" và "Mục chỉ ở chân trang" |
| Chân trang: công ty, cột Sản phẩm, Giải pháp, Tài nguyên, Về SKV, chính sách, mạng xã hội | Đủ cột và 5 trang chính sách. Mạng xã hội hiện khi global Liên hệ có link (đang trống — cần danh sách kênh chính thức) | CMS → Điều hướng → Chân trang; CMS → Liên hệ → Mạng xã hội |
| Sản phẩm theo loại thiết bị: 6 nhóm lớn → hub | `/san-pham/` và menu: Màn hình LED · Bộ xử lý hình ảnh & điều khiển (mới) · Linh kiện màn LED · Đèn sân khấu · Thiết bị hiệu ứng · Vật tư tiêu hao; hub Switcher (mới). URL cũ giữ nguyên | `scripts/nhap-wordpress/suon-nhom.json` rồi `npm run nhap:wp -- --nhap suon`, hoặc sửa từng nhóm trong CMS |
| Mỗi model một nhóm chính (breadcrumb) | `SanPham.nhomChinh` cho 537 sản phẩm theo cột "máy tự xếp" của Bảng 560 SP (1 sửa tay: wpId 12465 → Cabin LED). Breadcrumb: Trang chủ › Sản phẩm › nhóm lớn › hub › model. Trang nhóm LOẠI THIẾT BỊ liệt kê theo nhóm chính (mỗi model đúng một hub — 13 switcher không còn lặp trong Bộ xử lý hình ảnh); trang hãng, ứng dụng vẫn theo danh sách nhóm | Sales/kỹ thuật sửa trường "Nhóm chính" trong CMS — bước `suon` chạy lại KHÔNG ghi đè (xem dưới), trừ khi `--ghi-de` |
| Danh mục ứng dụng cũ → Giải pháp, giữ URL 200 | 7 nhóm (LED phòng họp, hội trường, sân khấu, sự kiện, quảng cáo, karaoke-bar; đèn KTV) loại "Ứng dụng", nằm dưới Giải pháp | `suon-nhom.json` (loai) |
| Danh mục hãng → Thương hiệu; dòng là con của hãng | 17 nhóm hãng loại "Hãng", nhóm con loại "Dòng"; `/thuong-hieu/` liệt kê các hãng. Sườn có 18 hãng: **bỏ Kystar** (người dùng chốt 21/11) — `/kystar/` và 19 model Kystar đã 301 sang NovaStar từ đợt dọn 1 | `suon-nhom.json` (danh sách `hang`) |
| Trang tổng mục liệt kê trang con | `/giai-phap/`, `/thuong-hieu/`, `/dich-vu/`, `/ve-skv-lighting/`, `/tai-nguyen/`, `/tin-tuc/` hiện "Trong mục này" theo menu | Menu con trong CMS |
| Tài nguyên | `/tai-nguyen/` mới: phần mềm và dữ liệu tải về, video, hỏi đáp, catalogue PDF theo hãng (đường dẫn PDF cũ) | Menu con "Tài nguyên" |
| Báo giá riêng `/bao-gia/` (PA A) | Mới; nút Nhận báo giá ở đầu trang, trang sản phẩm (`?sp=`), cuối mọi trang nhóm và giải pháp, trang dịch vụ (`?nguon=`). URL có tham số noindex. `/lien-he/` giữ form ngắn cho việc chung + dẫn sang `/bao-gia/` | PA B: đổi link nút về `/lien-he/` |
| Tìm kiếm thông minh, noindex | `/tim-kiem/`: không phân biệt dấu, khoảng trắng; "h 2" ra NovaStar H2 trước, sản phẩm trước bài | — |
| Khối thiếu dữ liệu thì ẩn | Nhóm không có sản phẩm, mục menu trỏ trang chưa có đều không hiện | — |

## Đã chốt 21/11 (người dùng)

- **Xác minh nội dung (mục B)** theo đề xuất: sales xác nhận tình trạng bán, kỹ thuật xác nhận thông số và cấu hình dự án,
  đầu mối hãng xác nhận giấy chứng nhận; chưa xác nhận thì không hiện. Dự án chỉ công bố cấu hình, model đã lắp khi kỹ thuật
  xác nhận và khách cho phép. Còn thiếu dữ liệu: danh sách hãng SKV phân phối chính thức + ảnh giấy.
- **Menu: phương án B + Về SKV** (xem bảng trên).
- **21/11 (sếp, qua người dùng):** giao diện trang sản phẩm, nhóm, tin tức, bài viết và form báo giá **theo bố cục
  luxwave.vn** (khung Luxwave gửi SKV: `du-lieu/nguon/khung-luxwave-2026-11-21/`, chỉ lấy bố cục; màu, font SKV; không
  chép câu cam kết của Luxwave). Tạm bỏ mã model và nhãn tình trạng bán: mọi sản phẩm **đang bán** (trừ LED cũ, Kystar đã
  gỡ). **Trả 410 khi gỡ hẳn**: giữ. Form báo giá: họ tên + số điện thoại bắt buộc, nhu cầu/dự án/email không bắt buộc.
  Giải pháp: Hội trường, Phòng họp, Trường học (bài `/giai-phap-man-hinh-led-truong-hoc/`) lên trước. Bài đo người thật:
  bỏ (trang quản trị chủ yếu nối qua AI — tài khoản AI biên tập).
- Bỏ Kystar; gộp 4 URL trùng (xem dưới).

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
- **URL trùng chủ đề — ĐÃ GỘP (người dùng duyệt 21/11)**: `/du-an-thi-cong/` → `/cong-trinh/`; `/phu-kien-san-khau/` →
  `/thiet-bi-dieu-khien/`; `/den-skylight/`, `/den-chop-led/` → `/den-san-khau/` (301 một bước). Ghi ở
  `scripts/danh-muc-url/quyet-dinh.json` (chuyenHuong), bỏ khỏi `suon-nhom.json`, áp lên web thử bằng "Gộp vào trang tương
  đương". `/den-hieu-ung/` (Đèn tạo hiệu ứng) chưa đụng.
- ~~23 sản phẩm WordPress chưa nhập~~ — không phải câu chờ chốt: đó là 23 sản phẩm đã gộp ở đợt dọn 1 (17/11) — 19 model Kystar + 4 màn LED cũ — đã 301 trên web thật và trên web thử (560 − 23 = 537).

## Rà độc lập (Fable 5.2, 20/11 — Codex hết hạn mức)

13 mục (1 HIGH, 6 MEDIUM, 6 LOW), đã sửa hết:
- S-01 (chặn): chạy lại `suon` ghi đè sửa trong CMS → mỗi bản ghi lưu `suonDaAp`; chỉ ghi trường còn đúng giá trị lần trước
  đã áp, trường biên tập đã sửa thì giữ và báo `suon-giu-sua-cms`; không đổi trạng thái xuất bản. Tái hiện: đổi nhóm chính
  wpId 12465 và tên Switcher trong CMS → chạy `suon` → cả hai được giữ.
- S-02: nhóm mới nhận diện bằng `maSuon`, tìm cả thùng rác; slug đã thành chuyển hướng thì không tạo lại; lỗi tạo không dừng lệnh.
- S-03: `--ghi-de` cho `nhom`/`san-pham` tự chạy `suon` (ghi đè theo nguồn). Tái hiện: `--nhap nhom --ghi-de` → tên, cha theo sườn.
- S-04: hub loại thiết bị lọc theo nhóm chính (trang, đếm, menu, proxy cùng một quy tắc).
- S-05, S-06, S-08: bảng xổ cuộn trong màn hình, danh sách dài chia cột; Tab ra ngoài thì đóng; "Xem mục … →".
- S-07: `/tai-nguyen/` lấy hết tài liệu có tệp, chia theo loại; test P3-21 dọn tài liệu thử; 43 tài liệu thử cũ vào thùng rác.
- S-09: nhóm chưa có văn dùng mô tả tự sinh. S-10: `/bao-gia/?…` noindex. S-11: nút báo giá theo ngữ cảnh, `/lien-he/` cho việc
  chung. S-12: tài liệu này. S-13: bộ đếm `suon` chỉ đếm lần ghi thật.

## Kiểm

- `tests/e2e/dieu-huong.spec.ts`: menu, chân trang, `/san-pham/` 6 nhóm lớn, breadcrumb theo cây sườn, trang tổng mục,
  tìm kiếm "h 2", báo giá điền sẵn model, CMS từ chối link chết; chạy ở 1440/1024/390 px.
- `tests/unit/timKiem.test.ts`: chuẩn hóa và xếp hạng tìm kiếm.
- Bước `suon` chạy lại không ghi gì (70 nhóm, 536 sản phẩm "không đổi").
