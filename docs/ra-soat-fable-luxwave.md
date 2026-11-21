# Rà soát độc lập commit 74f026f: giao diện theo luxwave.vn (Fable, 21/11)

Phạm vi gồm diff commit `74f026f` (bỏ `du-lieu/`) và bản chạy thử `http://localhost:8080` ở hai khổ 1440 px và 390 px. Các trang đã xem:

- `/novastar-h5/`, `/den-blinder-2x100w/` (sản phẩm không có thông số)
- `/den-san-khau/`, `/bo-xu-ly-hinh-anh/`
- `/tin-tuc/`, `/so-sanh-pixelhue-u5-va-u5-mini/`
- `/bao-gia/?sp=novastar-h5`, `/lien-he/`

Không sửa mã, không commit. Không chạy migration, bộ nhập hay e2e. Form chỉ gửi với số điện thoại sai: một lần qua trình duyệt (đã chặn `fetch`) và một lần POST không JS, trả 422.

## Phát hiện

### X-01 · nên sửa · Họ tên chỉ bắt buộc ở phía trình duyệt
- **Nơi:** `src/lib/kiemSoDienThoai.ts` (`kiemBaoGia`), `src/lib/formBaoGiaHtml.ts` (`trangFormLoi`)
- **Chuyện gì:**
  - `kiemBaoGia` không kiểm `hoTen`.
  - Trang lỗi dành cho trường hợp tắt JS có ô Họ tên không `required` và không dấu *, còn form thì `novalidate`.
  - Đã thử POST không JS với họ tên trống và số sai. Trang lỗi chỉ báo số điện thoại và email, không báo họ tên.
  - Khách sửa số rồi gửi lại thì yêu cầu được lưu mà không có họ tên. Gọi API JSON trực tiếp cũng lọt.
- **Đề xuất:** kiểm `hoTen` trong `kiemBaoGia` và thêm test. `trangFormLoi` cần đánh dấu ô Họ tên là bắt buộc.

### X-02 · nên sửa · Mục lục "Trên trang" hiện nguyên chuỗi `&amp;`
- **Nơi:** `src/components/mau-trang/TrangBaiViet.tsx`, chỗ tạo `ten` cho mục lục
- **Chuyện gì:**
  - Chỗ này chỉ bỏ thẻ HTML và `&nbsp;`, không giải mã thực thể HTML.
  - 33 thẻ H2 trong 862 bài có thực thể. Ví dụ `/so-sanh-pixelhue-u5-va-u5-mini/` hiện "2. Thiết kế &amp; kích thước".
  - Neo cũng thành `thiet-ke-amp-kich-thuoc`.
  - `tomTatSach` và `boThe` (trong `chung.tsx`) dùng cùng cách làm.
- **Đề xuất:** giải mã thực thể (dùng thư viện `entities`, có sẵn qua sanitize-html) trước khi đưa vào `ten` và `taoSlug`.

### X-03 · nên sửa · Đầu bài nền tối gây tràn ngang 8 px trên máy tính
- **Nơi:** `mau-trang.module.css`, khối `.baiDau` (`margin-inline: calc(50% - 50vw)`)
- **Chuyện gì:**
  - `50vw` tính cả bề rộng thanh cuộn dọc.
  - Ở 1440 px đo được `scrollWidth` 1433 > `clientWidth` 1425.
  - Trên Windows, mọi trang bài viết đều có thêm thanh cuộn ngang.
  - Ở 390 px không bị.
- **Đề xuất:** đưa khối đầu bài ra ngoài `.container` để phủ cả bề ngang, hoặc đặt `overflow-x: clip` cho `main`.

### X-04 · nên sửa · Ô "Thông số chính" chọn 5 dòng đầu một cách máy móc
- **Nơi:** `TrangSanPham.tsx`, `congKhai.slice(0, 5)`
- **Chuyện gì:**
  - H5 hiện các dòng "Model · Chiều cao · Khe thẻ vào · Khe thẻ ra · Khe thẻ xem trước".
  - Dòng "Model" đưa lại mã model, đúng thứ sếp vừa yêu cầu bỏ.
  - Các dòng còn lại không phải thông số quyết định mua. Luxwave chọn pixel pitch, độ sáng, tần số quét.
- **Đề xuất:** loại các hàng tên "Model"/"Mã" khỏi ô này. Cho biên tập đánh dấu thông số chính, hoặc dùng danh sách tên ưu tiên theo nhóm.

### X-05 · nhỏ · JSON-LD Product vẫn phát `sku`
- **Nơi:** `TrangSanPham.tsx`, dòng `...(sp.ma ? { sku: sp.ma } : {})`
- **Chuyện gì:**
  - Trang đã bỏ mã model nhưng dữ liệu cấu trúc vẫn giữ.
  - Hiện chưa sản phẩm công khai nào có `ma`, nên chưa lộ ra ngoài.
  - Khi biên tập điền mã, dữ liệu cấu trúc sẽ lệch với nội dung hiển thị.
- **Đề xuất:** bỏ `sku` cùng đợt này, hoặc ghi rõ quyết định giữ lại.

### X-06 · nên sửa · `/tin-tuc/` lệch bố cục Luxwave ở phần đầu
- **Nơi:** `src/app/(site)/tin-tuc/page.tsx` (nav "Chuyên mục", có từ Phase 5), `TrangChuyenMuc.tsx`
- **Chuyện gì:**
  - Nav chuyên mục nằm trên breadcrumb.
  - Nav dùng class `btn btn--ghost`, class này chỉ có trong CSS trang chủ. Kết quả là 3 dòng chữ cam rời rạc.
  - Ngay dưới lại có khối "Trong mục này" với đúng 1 mục.
  - Nhãn "TIN TỨC" lặp lại nguyên H1 "Tin tức".
  - Mẫu Luxwave chỉ có nhãn, tiêu đề, đoạn dẫn, rồi tới lưới thẻ.
- **Đề xuất:**
  - Bỏ nav trên đầu, hoặc chuyển thành hàng nút dưới đoạn dẫn (giống "Nhóm khác").
  - Viết H1 hoặc đoạn dẫn riêng cho trang tin.

### X-07 · nhỏ · Mọi thẻ bài đều mang nhãn "Tin tức"
- **Nơi:** `chung.tsx` (`NHAN_LOAI_BAI`), dữ liệu `loaiBai` nhập từ WordPress
- **Chuyện gì:**
  - Cả 60 thẻ ở trang 1 đều ghi "Tin tức", kể cả bài so sánh và bài kiến thức.
  - Bài so sánh còn ra JSON-LD loại `NewsArticle`.
- **Đề xuất:** điền `loaiBai` theo chuyên mục khi nhập, hoặc ẩn nhãn khi trường này trống.

### X-08 · nhỏ · Neo H2 xóa mất id cũ
- **Nơi:** `TrangBaiViet.tsx`, regex thay thẻ `<h2>`
- **Chuyện gì:**
  - 43 bài có id dạng `ftoc-heading-3`, do plugin mục lục WordPress sinh ra.
  - Link chia sẻ có `#ftoc-heading-…` sẽ không nhảy tới đúng chỗ.
  - Đã quét: không có link nội bộ nào dùng các id này.
  - `daDung` chỉ theo dõi id của H2, nên id mới vẫn có thể trùng với id khác trong bài.
- **Đề xuất:** giữ id cũ nếu H2 đã có, chỉ sinh id khi thiếu. Gom mọi `id=` trong bài vào `daDung`.
- **Về XSS:** không thấy lỗ hổng. sanitize-html chạy trước và chỉ cho H2 giữ `id`. Id mới do `taoSlug` sinh, chỉ gồm `[a-z0-9-]`. Phần bên trong H2 giữ nguyên bản đã làm sạch.

### X-09 · nhỏ · Không có mục lục trên điện thoại
- **Nơi:** CSS `.baiMucLuc` (`display: none` ở khổ hẹp)
- **Chuyện gì:** bài 22 phút đọc mà ở 390 px không có lối tắt nào tới các mục.
- **Đề xuất:** thêm khối `<details>` "Trên trang" thu gọn, đặt dưới đầu bài ở khổ hẹp. Khối này chạy được khi tắt JS.

### X-10 · nhỏ · Văn ở form báo giá gần như dịch lại câu của Luxwave
- **Nơi:** `bao-gia/page.tsx`, `FormBaoGia.tsx`
- **Chuyện gì:** ba đoạn bám rất sát câu chữ Luxwave:
  - "Form ngắn để SKV có đủ thông tin… nhanh và chính xác hơn form dài"
  - "Càng cụ thể… Viết ngắn cũng được…"
  - "Gửi đồng nghĩa với việc…"

  Đây không phải câu cam kết, nhưng trái quy tắc "chỉ lấy bố cục".
- **Đề xuất:** viết lại bằng giọng SKV.

### X-11 · nhỏ · "Nhóm khác" tốn thêm một truy vấn cho mỗi nhóm cùng cấp
- **Nơi:** `TrangNhomSanPham.tsx` (`cungCap` gọi `demSanPham` cho từng nhóm)
- **Chuyện gì:** mỗi lần dựng trang tốn thêm N truy vấn. Hiện nhóm có 3 nhóm cùng cấp nên chưa sao; nhóm nhiều con sẽ chậm.
- **Đề xuất:** đếm gộp trong một truy vấn, hoặc cache theo cây nhóm.

### X-12 · nhỏ · Dữ liệu nhóm chính nhìn thấy sai
- **Nơi:** dữ liệu nhóm chính
- **Chuyện gì:**
  - "Bộ điều khiển Led Matrix Art Net DMX" đứng đầu `/bo-xu-ly-hinh-anh/`.
  - "Đèn Blinder 2x100W" mang nhãn "Đèn Par LED".
  - `nhom-chinh-sp.json` chuyển sản phẩm 8783 và 8793 từ "LED cũ" sang "trong suốt". Chưa kiểm được đó có đúng là màn hình trong suốt không, vì `wpId` không truy vấn được qua API công khai.
- **Đề xuất:** sales/kỹ thuật duyệt lại nhóm chính của các sản phẩm này.

## Trả lời câu hỏi

- **Còn lệch bố cục Luxwave đáng kể:**
  - Phần đầu `/tin-tuc/` (X-06) và ô thông số chính (X-04).
  - Trang sản phẩm, trang nhóm, form báo giá và đầu bài viết đã khớp khung Luxwave.
  - Phần còn thiếu so với Luxwave là nội dung (khối "Khi nào chọn", bảng "Nhu cầu → Nên chọn", hộp "Tóm tắt"), không phải lỗi bố cục.
- **Vỡ hoặc tràn ở 390 px:** không thấy trên 8 trang đã đo (`scrollWidth` = 390). Hàng "Nhóm khác" và mục neo sản phẩm cuộn ngang trong khung riêng, đúng ý đồ. Chỗ tràn duy nhất là ở 1440 px (X-03).
- **Bàn phím:**
  - Có thể gõ Họ tên, Tab sang số điện thoại, Enter để gửi.
  - Hộp tóm tắt lỗi hiện ra và được focus. Ô sai có `aria-invalid` và `aria-describedby`.
  - Các `<summary>` dùng được bằng bàn phím. Vòng focus toàn cục thấy rõ trên nền tối.
  - Neo `#thong-so` không bị header dính che (`scroll-padding-top` 68 px).
- **Tắt JS:**
  - Form do máy chủ dựng không có `novalidate`; hai ô Họ tên và số điện thoại có `required`; các `<details>` mở được.
  - Trang lỗi 422 hiện đúng lỗi số điện thoại và email, nhưng hở ở ô họ tên (X-01).
  - Ảnh nhỏ sản phẩm là link tới ảnh gốc, không cần JS.
- **Lỗi số điện thoại sai:** thông báo "Số chưa đúng. Nhập số di động 10 số (ví dụ 0912 345 678) hoặc số bàn có mã vùng." hiện ở hộp tóm tắt và ngay dưới ô. Không có request nào bị gửi đi.

## Phần chạy tốt

- `emailKhach` đi đủ đường:
  - route `TRUONG` → `kiemBaoGia` (giới hạn 200 ký tự, bỏ ký tự điều khiển, kiểm dạng email, chặn CR/LF)
  - → lưu DB → email gửi sales (`guiLaiEmail.noiDungThu`) → file xuất CSV (có chống chèn công thức).
- Không thấy văn chưa duyệt bị lộ:
  - Mô tả nhóm vẫn gated theo `canDuyetVan`.
  - Ô thông số chính chỉ lấy `thongSoCongKhai`.
  - Dòng "Phân phối chính hãng" chỉ hiện khi có giấy đã xác minh.
  - Không chép các câu cam kết của Luxwave ("30 phút", "miễn phí", "độc quyền").
- Link: mọi link nội bộ trong `main` của `/den-san-khau/`, `/bo-xu-ly-hinh-anh/` và `/lien-he/` đều trả 200. Ảnh trang sản phẩm không có link chết. Menu Giải pháp đúng thứ tự Hội trường, Phòng họp, Trường học, và cả 8 link trả 200.
- JSON-LD:
  - `Article`/`NewsArticle` và `BreadcrumbList` không đổi.
  - `Product` mất dòng đối chiếu nhưng không mất trường nào (riêng `sku`, xem X-05).
- `scripts/nhap-wordpress/sanPham.ts`:
  - `suonQuyetCha` xét đúng khóa `cha` trong `suonDaAp`, kể cả trường hợp `cha: null` (nhóm ứng dụng không có cha).
  - Chế độ `ghiDe` vẫn để bước `suon` áp lại sau.
- `scripts/danh-muc-url/index.ts`:
  - Quy tắc 410/451 kiểu "exact" chỉ được bỏ qua khi URL đã có quyết định `xoa-han`, và vẫn được ghi nguồn.
  - Các quy tắc 410 khác vẫn vào danh sách "cần xem tay".
- Ba chuyển hướng mới trong `quyet-dinh.json` (`man-hinh-led-cu`, `den-hieu-ung`, bài Kystar) khớp với việc đã bỏ hai nhóm này khỏi `suon-nhom.json`.

## Ngoài phạm vi commit (để ghi nhận)

Mô tả SEO tự sinh của sản phẩm và nhóm ghi "… do SKV Lighting phân phối, tư vấn và lắp đặt" cả khi chưa có giấy phân phối. Nằm ở `sanPhamCongKhai.ts` và `[...duongdan]/page.tsx`. Nên đối chiếu lại với quy tắc "không tự đặt cam kết".

## Đã xử lý (Claude, 21/11)

| Mục | Xử lý |
|---|---|
| X-01 | `kiemBaoGia`: form có ô họ tên (Báo giá, Liên hệ) mà để trống → lỗi ở máy chủ (gọi API thẳng cũng không lọt); form trang chủ (bản duyệt, không có ô này) không đổi. Trang lỗi 422 không JS: ô Họ tên có * và `required`. Unit test |
| X-02 | Mục lục, đoạn dẫn, tóm tắt thẻ bài giải mã thực thể (`chuThuong`, node-html-parser) — "Thiết kế & kích thước" |
| X-03 | `main` của trang bài `overflow-x: clip` — đầu bài tràn khung không còn tạo thanh cuộn ngang |
| X-04 | Ô thông số chính bỏ dòng Model/Mã, ưu tiên pixel pitch, độ sáng, tần số quét, độ phân giải, công suất, cổng, IP |
| X-05 | Bỏ `sku` khỏi JSON-LD Product (theo quyết định tạm bỏ mã model) |
| X-06 | `/tin-tuc/`: bỏ dải nút cũ trên breadcrumb; nhãn "SKV Lighting", đoạn dẫn riêng, hàng "Chuyên mục" dưới đoạn dẫn, bỏ "Trong mục này" |
| X-07 | Nhãn trên thẻ bài chỉ hiện khi biên tập đã chọn loại khác "tin-tuc" (bài WordPress đều mang loại mặc định). Còn lại: phân loại 862 bài cũ (T114) |
| X-08 | Giữ id H2 sẵn có (`ftoc-heading-…`); id mới tránh mọi id trong bài |
| X-09 | Điện thoại: khối gập "Trên trang (N mục)" dưới đầu bài, chạy khi tắt JS |
| X-10 | Viết lại đoạn dẫn trang báo giá, gợi ý ô nhu cầu, dòng chính sách bằng giọng SKV |
| X-11 | Chưa làm (3 nhóm cùng cấp, chưa chậm) — gộp đếm khi nhóm nhiều con |
| X-12 | Chuyển sales/kỹ thuật duyệt nhóm chính (Art-Net DMX đứng đầu bộ xử lý, Blinder trong Par LED); 8783/8793 là "Màn hình LED P3.91 indoor/outdoor trong suốt" (tên + danh mục WordPress) |
| Ngoài phạm vi | Mô tả SEO tự sinh "… do SKV Lighting phân phối…" — đối chiếu với quy tắc cam kết ở đợt sau |
