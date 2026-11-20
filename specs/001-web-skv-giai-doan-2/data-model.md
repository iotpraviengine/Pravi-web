# Data Model: Web SKV giai đoạn 2

Các bộ sưu tập (collections) và mục chung (globals) trong Payload. Tên trường viết tiếng Việt không dấu cho dễ đọc
khi sửa; nhãn hiển thị trong trang quản trị viết tiếng Việt có dấu. Cập nhật 19/11 sau rà soát chéo Claude ↔ Codex.

## Bảng tổng quát

| Bộ sưu tập | Số lượng ban đầu (dự kiến) | Nguồn nhập |
|---|---|---|
| `san-pham` | 537 (560 − 23 ngừng bán) | WooCommerce `product` |
| `nhom-san-pham` | ~67 (75 − danh mục rỗng gộp/gỡ) | `product_cat` |
| `thuong-hieu` | 12 | `content/brands.json` + thuộc tính hãng |
| `bai-viet` | 522 (518 Giữ + 4 Cập nhật — đếm lại từ báo cáo v2 ngày 19/11) | `post` |
| `chuyen-muc` | 5 | `category` |
| `trang` | ~25 | `page` (bỏ trang LAMVT) |
| `cong-trinh` | 43 + bài dự án | `content/projects` + chuyên mục 135 |
| `tai-lieu` | 53 PDF | file đính kèm bài |
| `media` | ~10.100 | `wp-content/uploads` |
| `yeu-cau-bao-gia` | 0 | form |
| `duong-dan` | ~1.430 | sinh tự động từ các bộ trên |
| `chuyen-huong` | 30 (Rank Math đợt 1) + mục Gỡ/Gộp | báo cáo dọn dẹp v2 |
| `nguoi-dung` | 2+ | tạo tay |

## Trường dùng chung

Áp cho **mọi bộ có đường dẫn công khai**: `san-pham`, `nhom-san-pham`, `bai-viet`, `chuyen-muc`, `trang`, `cong-trinh`
(khi công trình có trang riêng). Mỗi bộ có đủ các trường dưới đây; khi trích, ghi theo bộ, ví dụ `BaiViet.dichKhiGo`.

- `slug` (bắt buộc; đã chuẩn hóa; duy nhất trong bảng Đường dẫn; không trùng tuyến dành riêng)
- `wpId` (số, chỉ đọc; **định danh khi nhập lại**: nhập lần sau tìm theo `wpId` để cập nhật, không tạo bản ghi mới;
  bản ghi tạo mới trong CMS không có `wpId`)
- `cachGo` (bổ sung 20/11: `gop` = chuyển 301 tới `dichKhiGo` — mặc định; `go-han` = trả 410, chỉ quản trị viên, khi không có trang tương đương)
- `dichKhiGo` (đường dẫn chuẩn của trang thay thế; bắt buộc khi quản trị viên duyệt gỡ bản đã xuất bản với `cachGo = gop`)
- `deNghiGo` (`{ nguoiDeNghi, lyDo, dichGoiY, thoiDiem }`; biên tập viên điền khi đề nghị gỡ; trang vẫn mở cho tới khi
  quản trị viên duyệt hoặc từ chối)
- Thùng rác: dùng tùy chọn có sẵn `trash: true` của Payload (trường `deletedAt`) — kết luận T003, không cần `daXoa` tự làm
- Trạng thái xuất bản: nháp → đã xuất bản (Payload versions + drafts); mọi thay đổi lưu phiên bản

## Chi tiết

### san-pham (Sản phẩm)

- `ten` (bắt buộc), `ma` (mã model, ví dụ "H5"), + trường dùng chung
- `thuongHieu` → thuong-hieu (bắt buộc), `nhom` → nhom-san-pham (nhiều, ít nhất 1)
- `trangThai`: `con-ban` | `ngung-ban` | `chua-ban` (Magnimage) — mặc định `con-ban`
- `thayThe` → san-pham (gợi ý khi `trangThai = ngung-ban`)
- `anh`: danh sách → media (ảnh đầu là ảnh chính)
- `moTaNgan`, `noiDung` (rich text), `seo.moTa`: **không chứa thông số kỹ thuật**. Khi nhập, bảng thông số và các dòng
  dạng "tên: giá trị đơn vị" trong mô tả HTML và Custom Product Tabs được tách sang `thongSo` (`chua-doi-chieu`); các
  giá trị số + đơn vị còn sót trong câu văn, `moTaNgan` và `seo.moTa` được liệt kê vào báo cáo `thong-so-trong-van.csv`
  và sản phẩm đó mang cờ `canDuyetVan = true`: chưa duyệt văn thì trang chỉ hiện `moTaNgan` đã làm sạch, không hiện
  `noiDung`, và `seo.moTa` công khai thay bằng câu tự sinh không có số ("<tên> — <hãng>, <nhóm>. Liên hệ SKV để nhận
  tư vấn và báo giá."). Bản HTML gốc lưu ở `noiDungGoc` (ẩn, chỉ đọc).
- `thongSo`: danh sách hàng `{ nhom, ten, giaTri, donVi, nguon → tai-lieu | url, trangThai: da-doi-chieu | chua-doi-chieu }`
  - Hàng `chua-doi-chieu` KHÔNG ra bất kỳ đầu ra công khai nào (trang, bộ lọc, JSON-LD, tìm kiếm, sitemap ảnh).
  - Hàng `da-doi-chieu` MUST có `nguon`, kiểm theo **loại nguồn**: `tai-lieu` → `TaiLieu.hang` khớp `SanPham.thuongHieu`
    và `TaiLieu.loai` ∈ {datasheet, catalog, huong-dan}; `url` → tên miền thuộc `ThuongHieu.tenMienHang`. Không đạt → không
    cho xuất bản (hiến pháp II).
  - Ô không có tài liệu hãng hiển thị "chưa có tài liệu hãng".
- `boLoc`: `{ trongNhaNgoaiTroi, buocDiemAnh }` — **suy ra** từ hàng `thongSo` `da-doi-chieu` tương ứng, không nhập tay;
  không có hàng đã đối chiếu thì để trống (sản phẩm không xuất hiện khi lọc theo giá trị đó). Dùng cho FR-013.
- `catalog` → tai-lieu (nhiều), `lienQuan` → san-pham (nhiều)
- `seo`: `{ tieuDe, moTa, anhChiaSe }` (plugin SEO; nhập từ Rank Math)

### nhom-san-pham (Nhóm sản phẩm)

- `ten`, `moTa`, `cha` → nhom-san-pham, `anh`, `thuTu`, `seo` + trường dùng chung

### thuong-hieu (Thương hiệu — trên giao diện và trong spec FR-009/FR-015 gọi là "đối tác")

- `ten`, `slug`, `logoNenToi` → media, `logoNenSang` → media
- `vaiTro`: `nha-phan-phoi-chinh-thuc` | `dai-ly` | `doi-tac`
- `trongTam` (boolean — LedMan, NovaStar, BOE, PixelHue, DJPower, Muxwave), `dangBan` (Magnimage = false)
- `tenMienHang` (danh sách tên miền tài liệu chính thức của hãng, dùng kiểm `thongSo.nguon`)
- `hienTrangChu` (boolean) + `thuTu` — khối đối tác trên trang chủ đọc các thương hiệu đã xuất bản có `hienTrangChu`

### bai-viet (Bài viết)

- `tieuDe`, `ngayDang` (giữ ngày WordPress), `ngaySua`, `chuyenMuc` → chuyen-muc (nhiều) + trường dùng chung
- `anhDaiDien` → media, `noiDung` (HTML nhập đã làm sạch, liên kết nội bộ đổi sang tương đối), `tepDinhKem` → tai-lieu
- `sanPhamLienQuan` → san-pham (nhiều), `seo`

### chuyen-muc, trang

- `chuyen-muc`: `ten`, `moTa` + trường dùng chung
- `trang`: `tieuDe`, `slugDayDu` (cho 3 trang con nhiều tầng, ví dụ `ve-skv-lighting/tuyen-dung`; là `slug` dùng trong
  bảng Đường dẫn), `noiDung`, `seo` + trường dùng chung

### cong-trinh (Công trình)

- `ten` (tên nơi lắp), `loaiKhongGian` (hội trường, sân khấu, ngoài trời…), `sanPhamDaDung` → san-pham
- `buocDiemAnh`, `dienTich`, `nam` — để trống thì giao diện hiện "Chờ sếp điền"
- `anh` → media, `baiViet` → bai-viet (bài dự án gốc nếu có)
- **URL**: nếu có `baiViet` thì công trình không có trang riêng, mọi liên kết trỏ tới URL của bài đó (bảng Đường dẫn
  không có bản ghi cho công trình này); nếu không có `baiViet` thì có trang riêng với trường dùng chung và
  `DuongDan.loai = cong-trinh`.

### tai-lieu (Tài liệu)

- `ten`, `file` → media (giữ đường dẫn `/wp-content/uploads/...`), `loai`: catalog | datasheet | huong-dan
- `hang` → thuong-hieu, `sanPham` → san-pham (nhiều), `baiViet` → bai-viet (nhiều)
- `checksum` (sha256 của tệp gốc, dùng đối soát sau khi chép)

### media

- File ảnh/PDF; `duongDanCu` (đường dẫn gốc dưới `/wp-content/uploads/`, chỉ đọc), `alt` (bắt buộc với ảnh nội dung
  **tạo mới**; ảnh nhập từ WordPress thiếu alt thì lấy alt cũ, không có thì lấy tiêu đề bài/sản phẩm và đánh dấu
  `altTuDong = true` để biên tập viên sửa dần)

### yeu-cau-bao-gia (Yêu cầu báo giá)

- `soDienThoai` (bắt buộc; chuẩn hóa và bộ ví dụ hợp lệ/không hợp lệ theo [contracts/bao-gia-api.md](contracts/bao-gia-api.md))
- `loaiCongTrinh`, `khiNaoCan` (danh sách cố định ở hợp đồng API), `dienTich` (số, 0–10.000, tùy chọn)
- `trangGui` (URL trang khách đang xem), `thoiDiem`, `ipBam` (lưu băm, không lưu IP thô)
- `trangThai`: `moi` → `da-goi` → `dang-bao-gia` → `xong` | `rac`
- `email`: `{ daGui: boolean, lanThu: số, loiCuoi, dangGuiDen: thời điểm khóa, messageId }` — tác vụ nền **quét mỗi
  phút**; nhận việc bằng cách đặt `dangGuiDen` nguyên tử; khóa tự hết hạn sau 2 phút (tách khỏi nhịp quét) để việc của
  tiến trình đã chết được nhận lại. Bảo đảm thực tế: **ít nhất một lần** — nếu SMTP đã nhận thư mà tiến trình chết trước
  khi ghi `daGui`, thư có thể bị gửi trùng (mỗi lần như vậy thêm một bản); mỗi thư mang `Message-ID` cố định theo id yêu cầu để hộp thư sales@ gộp
  luồng và nhận ra bản trùng. Không bao giờ mất yêu cầu.

### duong-dan (Đường dẫn — bảng tra URL)

- `slug` (duy nhất, đã chuẩn hóa, không có `/` đầu/cuối, không trùng `src/lib/tuyenDanhRieng.ts`)
- `loai`: san-pham | bai-viet | nhom-san-pham | chuyen-muc | trang | cong-trinh
- `tro` (id tài liệu đích)
- Chỉ chứa bản **đã xuất bản**; sinh/cập nhật bởi hook vòng đời URL (xem Chuyển trạng thái).

### chuyen-huong (Chuyển hướng 301)

- `tu` (đường dẫn cũ, chuẩn hóa), `den` (**URL chuẩn dạng chuỗi**, có `/` cuối; không dùng tham chiếu tài liệu),
  `lyDo`: go | gop | doi-slug | rank-math | **xoa-han** (khi `lyDo = xoa-han` thì không có `den`; proxy trả **410**)
- `nguoiTao`, `ghiChu`
- Quy tắc: `den` không được là một `tu` khác (cấm chuỗi); `tu` không được trùng một slug đang có trong `duong-dan`
  **sau khi giao dịch hoàn tất** (kiểm ở cuối giao dịch, không kiểm từng bước).
- Giữ một bước khi đích thay đổi: xem Chuyển trạng thái.
- Không tạo vòng: khi slug B trở thành trang sống, bản ghi có `tu = B` bị xóa trong cùng giao dịch (bước 3 ở Chuyển trạng thái).

### nguoi-dung (Người dùng quản trị)

- `ten`, `email`, `vaiTro`: `quan-tri` | `bien-tap` — xem [contracts/quyen-quan-tri.md](contracts/quyen-quan-tri.md)

### nhat-ky (Nhật ký thao tác)

- `nguoi`, `thoiDiem`, `hanhDong` (doi-slug | de-nghi-go | duyet-go | tu-choi-go | xoa-vinh-vien | sua-chuyen-huong |
  xuat-bao-gia | sua-cau-hinh), `doiTuong`, `chiTiet` — chỉ thêm, không sửa/xóa

## Mục chung (globals)

- `trang-chu`: chữ đầu trang, chú thích công trình, danh sách khối sản phẩm, các ô "Chờ sếp điền"
  (gọi lại sau, bảo hành, hậu mãi), video đầu trang
- `lien-he`: hotline, Zalo, email, địa chỉ trụ sở/văn phòng, MST, mạng xã hội
- `cau-hinh` (chỉ quản trị): email nhận thông báo báo giá; khóa SMTP ở biến môi trường, không lưu trong CMS

## Chuyển trạng thái

Mọi bước dưới đây chạy trong **một giao dịch** cơ sở dữ liệu; lỗi ở bất kỳ bước nào thì quay lại toàn bộ.

- **Xuất bản lần đầu**: thêm `slug → loai, tro` vào `duong-dan`.
- **Đổi slug A → B (bản đã xuất bản)**: (1) cập nhật `duong-dan` từ A sang B; (2) viết lại mọi `chuyen-huong` có
  `den = /A/` thành `/B/`; (3) xóa bản ghi có `tu = B` nếu có (B nay là trang sống); (4) tạo `A → B` `lyDo = doi-slug`;
  (5) ghi `nhat-ky`. Ví dụ đổi ngược (A → B rồi B → A): kết quả A trả 200, `B → A`, mọi `X → A` — xem
  [contracts/duong-dan.md](contracts/duong-dan.md).
- **Chuyển bản đã xuất bản về nháp (ẩn)**: chỉ quản trị viên, và coi như gỡ (cần `dichKhiGo`) — tránh URL thành 404.
- **Đề nghị gỡ** (biên tập viên): điền `deNghiGo`; không đổi gì ở `duong-dan`.
- **Duyệt gỡ hẳn** (quản trị viên, `cachGo = go-han`): kiểm không còn `chuyen-huong` nào trỏ vào URL của trang (còn thì chặn,
  đổi đích trước); gỡ slug khỏi `duong-dan`; tạo `slug` `lyDo = xoa-han` (410); đưa vào thùng rác; ghi `nhat-ky`.
- **Duyệt gỡ** (quản trị viên, `cachGo = gop`, `dichKhiGo` bắt buộc): (1) gỡ slug khỏi `duong-dan`; (2) viết lại mọi `chuyen-huong` có
  `den` = URL của trang thành `dichKhiGo`; (3) tạo `slug → dichKhiGo` `lyDo = go`; (4) đưa vào thùng rác; (5) ghi `nhat-ky`.
- **Khôi phục từ thùng rác**: xóa bản ghi `slug → dichKhiGo`, ghi lại `duong-dan` (các bản ghi đã viết lại ở bước 2
  không tự quay về — quản trị viên sửa tay nếu cần, có cảnh báo).
- **Xóa vĩnh viễn** (quản trị viên, từ thùng rác): xác nhận hai bước, chặn nếu còn tài liệu khác tham chiếu, ghi `nhat-ky`.
- **Sản phẩm `con-ban` → `ngung-ban`**: trang vẫn mở, nhãn "Đã ngừng kinh doanh" + `thayThe`; muốn gỡ hẳn thì theo luồng
  đề nghị/duyệt gỡ ở trên.
- **Yêu cầu báo giá**: xem trường `trangThai` ở trên.
