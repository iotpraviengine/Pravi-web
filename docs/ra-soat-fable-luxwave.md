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
  - Đầu trang (hero) của trang sản phẩm, trang nhóm, bài viết và form báo giá đã khớp Luxwave.
  - Phần **thân trang** chưa khớp: SKV chỉ có 3–5 khối, Luxwave có 8–15 khối. Bản đầu báo cáo đánh giá chỗ này quá nhẹ; chi tiết ở mục "Cấu trúc khối so với Luxwave".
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

## Cấu trúc khối so với Luxwave (bổ sung 21/11)

Cách so: thứ tự khối trong mã nguồn Luxwave (`CatalogSeriesDetail.tsx`, `CategoryLeafView.tsx`, `ArticleDetail.tsx`, `quote/page.tsx`) đặt cạnh thứ tự khối đo trên trang SKV đang chạy. Dấu ✓ là SKV có khối đó.

### Trang sản phẩm (`/novastar-h5/`)

| # | Luxwave | SKV |
|---|---|---|
| 1 | Breadcrumb dính dưới header | ✓ nhưng không dính |
| 2 | Hero: ảnh · hãng/loại · tên · bảng thông số chính · giá + CTA | ✓ |
| 3 | Hàng tin cậy dưới CTA (3 ý) · link datasheet / dự toán | chỉ có dòng "Phân phối chính hãng" khi có giấy |
| 4 | Mục neo | ✓ |
| 5 | **Tính năng nổi bật** (thẻ) | — |
| 6 | **Phối ghép & chọn cấu hình** | — |
| 7 | Dự toán số lượng thiết bị (công cụ) | — |
| 8 | Khối tab: Tổng quan · Thông số · Sơ đồ hệ thống · Tài liệu · Dự án | Thông số, Tài liệu, Dự án xếp chồng; "Giới thiệu" bị ẩn vì văn chưa duyệt |
| 9 | **Hỏi đáp** | chỉ khi có dữ liệu (H5: không) |
| 10 | Thường mua cùng | ✓ "Sản phẩm liên quan" |

Kết quả: thân trang SKV chỉ có Thông số → Tài liệu → Liên quan.

### Trang nhóm (`/bo-xu-ly-hinh-anh/`)

| # | Luxwave | SKV |
|---|---|---|
| 1 | Hero: tên · **đoạn dẫn** · **hộp "Khi nào chọn"** · hàng nút | tên + hàng nút; mô tả bị ẩn vì văn chưa duyệt |
| 2 | **Chứng nhận & bảo hành** | chỉ trang hãng có giấy |
| 3 | **Chọn nhanh: Nhu cầu → Nên chọn** | — |
| 4 | Nhóm khác | ✓ |
| 5 | **Thân bài dạy khách + mục lục dính, đặt TRƯỚC lưới sản phẩm** | — |
| 6 | Lưới sản phẩm | ✓ |
| 7 | Bảng so sánh · Dự án thực tế · Câu hỏi thường gặp | — (FAQ chỉ khi có dữ liệu) |
| 8 | CTA nền tối | ✓ khối "Nhận báo giá" |
| 9 | Liên quan: giải pháp + kiến thức | — |
| — | (không có) | "Chúng tôi là ai": khối riêng SKV, sếp chốt 21/11 |

### Bài viết (`/so-sanh-pixelhue-u5-va-u5-mini/`)

| # | Luxwave | SKV |
|---|---|---|
| 1 | Hero tối: nhãn · tiêu đề · đoạn dẫn · ngày · phút đọc · tác giả | ✓ |
| 2 | **Hộp "Tóm tắt"** đầu thân bài | — |
| 3 | Mục lục (rail phải; gập trên điện thoại) | ✓ (bản sửa X-09) |
| 4 | Thân bài · bảng so sánh | ✓ |
| 5 | **Góc nhìn thực tế** (kèm dải số liệu) · **Sai lầm hay gặp** | — |
| 6 | Câu hỏi thường gặp · **Nguồn tham khảo** · Thẻ tag | FAQ chỉ khi có dữ liệu; không có nguồn, không có tag |
| 7 | Sản phẩm liên quan | ✓ khi bài có gắn sản phẩm |
| 8 | **Thẻ tác giả** · **Bài trước / bài sau** · Chia sẻ | — |
| 9 | Ghi chú cuối bài (Luxwave cố ý không đặt banner bán hàng) | SKV đặt dòng "Nhận báo giá →" trong thân bài |
| 10 | Bài liên quan | chỉ khi bài có chuyên mục (bài U5: không) |

### Form báo giá

Khớp Luxwave. Dải "Phản hồi 30 phút · Miễn phí · …" được bỏ là đúng, vì đó là câu cam kết.

### Vì sao lệch

1. **Commit chỉ dựng lại lớp đầu trang và điều hướng** (hero, mục neo, Nhóm khác, thẻ bài, mục lục). Thân trang vẫn là các khối cũ của SKV.
2. **Phần lớn khối Luxwave là nội dung biên tập riêng:** tính năng nổi bật, phối ghép, khi nào chọn, nhu cầu → nên chọn, tóm tắt, góc nhìn thực tế, sai lầm hay gặp, nguồn. CMS SKV chưa có trường cho các khối này, và dữ liệu WordPress cũng không có. Mã ẩn khối rỗng nên trang ngắn đi.
3. **Văn WordPress chưa duyệt bị ẩn** (giới thiệu sản phẩm, mô tả nhóm). Làm vậy là đúng tiêu chuẩn, nhưng hero và thân trang vì thế càng trống.
4. **Vài chỗ do chọn khác:** lưới sản phẩm đặt trước nội dung; có khối "Chúng tôi là ai"; có CTA bán hàng trong bài; breadcrumb không dính.

Riêng khối tab của Luxwave (`SeriesDetailTabs`, chạy bằng state React) chỉ dựng tab đang mở vào HTML. Hiến pháp 2.0.0 (commit `e96b513`) đã bỏ nguyên tắc "chạy khi tắt JS", nên dùng tab giờ không còn trái quy tắc. Dù vậy, nếu làm tab thì vẫn nên đưa đủ mọi panel vào HTML và chỉ ẩn bằng CSS, để máy tìm kiếm đọc được bảng thông số.

### Đề xuất

- **Làm được ngay bằng code, không cần văn mới:**
  - Breadcrumb dính.
  - Link tài liệu ngay trong hero sản phẩm.
  - Trang nhóm: đặt khung thân bài và mục lục trước lưới sản phẩm, hiện khi có văn đã duyệt.
  - Bài viết: thêm thẻ tác giả và bài trước/sau; chuyển dòng "Nhận báo giá" xuống thành ghi chú cuối bài.
  - Hàng tin cậy dưới CTA: chỉ ghi điều có căn cứ (ví dụ "Kỹ thuật SKV tư vấn cấu hình"), không ghi thời gian phản hồi hay "độc quyền".
- **Cần trường CMS mới và văn đã duyệt:** tính năng nổi bật, phối ghép (sản phẩm); đoạn dẫn, khi nào chọn, nhu cầu → nên chọn (nhóm); tóm tắt, nguồn (bài). Sếp hoặc biên tập cần chọn thứ tự ưu tiên. Gợi ý bắt đầu từ nhóm bộ xử lý hình ảnh và màn hình LED phòng họp/hội trường, vì đó là các giải pháp sếp đưa lên trước.
- **Ngoài phạm vi:** công cụ dự toán số lượng thiết bị.

## Giao diện UI-UX so với Luxwave (bổ sung 21/11)

Đo trên bản đang chạy (HEAD `22d8a5d`) ở 1440 px và 390 px. Số liệu lấy bằng `getComputedStyle`; phía Luxwave đọc từ class Tailwind trong mã nguồn mẫu và ảnh `crop-lx-*`.

### U-01 · chặn · Thẻ sản phẩm vỡ: ảnh cao 800 px
- **Nơi:**
  - `src/components/AnhWp.tsx` (gắn `width`/`height` thật, ví dụ 800×800)
  - `mau-trang.module.css`, `.theAnh img` (chỉ có `max-width`/`max-height: 100%`, thiếu `height: auto`)
- **Chuyện gì:**
  - Ảnh trong thẻ giữ chiều cao 800 px và đẩy khung `aspect-ratio: 1` cao lên theo.
  - Ở 1440 px, thẻ rộng 280 px nhưng cao 916 px. Lưới nhìn thành bốn cột trắng dài, ảnh thật nằm lọt thỏm.
  - Bị cả 60/60 thẻ ở `/bo-xu-ly-hinh-anh/` và 4 thẻ "Sản phẩm liên quan" ở `/novastar-h5/`, ở cả 1440 px lẫn 390 px. Thẻ bài viết và `/san-pham/` không bị.
  - Lỗi sinh ra ở commit `e96b513` (T087 srcset, sau `74f026f`). Lúc rà buổi sáng chưa có.
- **Đề xuất:**
  - Thêm `width: auto; height: auto;` cho `.theAnh img`, và rà các chỗ khác dùng `AnhWp` trong khung có tỷ lệ cố định.
  - Thêm vào `mau-trang.spec.ts` một kiểm tra chiều cao thẻ không quá ~1,6 lần chiều rộng.

**Đã sửa (phiên chính, 21/11):**
- `.theAnh img { width: auto; height: auto; }`; thêm e2e "thẻ sản phẩm không bị ảnh kéo cao"; build lại bản 8080.
- Fable đo lại: ở `/bo-xu-ly-hinh-anh/`, `/novastar-h5/`, `/den-san-khau/`, `/man-hinh-led-hoi-truong/`, khung ảnh vuông ở cả 1440 px và 390 px.
- Lưu ý về test: ở 390 px, thẻ có tên dài cao tới 289 px trên bề rộng 163 px (gấp 1,77 lần), do chữ chứ không do ảnh. Ngưỡng "cao ≤ 1,6 × rộng" tính trên cả thẻ nên có thể báo sai. Nên kiểm khung `.theAnh` vuông thay vì kiểm cả thẻ.

### Danh sách chốt U-02..06 (Fable đề xuất)

| Mục | Làm | Ai quyết |
|---|---|---|
| U-02 | Nút theo `.btn` của SKV (viên thuốc): `.spNutChinh`, `.spNutPhu`, nút trang nhóm. Thẻ và ô nhập theo token `--radius-*: 0` (ô form đang 12 px, đổi về 0). Chip giữ viên thuốc | code, làm ngay |
| U-03 | Nền `#161617` cho khối Thông số & tài liệu (sản phẩm), khối Nhóm khác + "Chúng tôi là ai" (nhóm), khối Bài liên quan (bài). Khối kế bên giữ nền đen | code, làm ngay |
| U-04 | Ô thông số chính: cột nhãn 40%, giá trị cắt trước dấu "(" (bản đủ ở bảng thông số), `tabular-nums` | code, làm ngay |
| U-05 | Gom H1: trang danh sách, sản phẩm, báo giá ≈ 48 px; đầu bài ≈ 56 px | code, làm ngay |
| U-05b | Giữ cỡ chữ thân bài 19 px: không đổi thang chữ toàn site, vì trang chủ đã duyệt (chốt 21/11, người dùng giao Fable quyết) | không làm |
| U-06 | Dòng mô tả dự phòng dưới tên sản phẩm = "{loại} {hãng}" (không câu cam kết) khi chưa có mô tả duyệt; nút Zalo giãn hết bề ngang ở < 640 px | code, làm ngay |

### U-02 · nên sửa · Ba kiểu bo góc lẫn trên cùng một trang
- **Nơi:** `mau-trang.module.css` (`.spNutChinh`, `.spNutPhu`), `globals.css` (`.btn` 980px, token `--radius-*: 0`), `FormBaoGia.module.css` (ô nhập 12px, nút gửi 999px)
- **Chuyện gì:**
  - Nút "Nhận báo giá" ở trang sản phẩm và trang nhóm vuông (0 px).
  - Nút cùng tên trên header là viên thuốc (999 px). Chip "Nhóm khác" cũng viên thuốc.
  - Ô nhập form bo 12 px, nút gửi viên thuốc. Thẻ sản phẩm và thẻ bài vuông.
  - Luxwave nhất quán: nút bo 6 px, thẻ bo ~12 px, nút gửi và chip viên thuốc.
  - Các khối mới của commit vì thế lệch cả Luxwave lẫn hệ nút sẵn có của SKV (`.btn` viên thuốc).
- **Đề xuất:** chọn một bộ quy tắc và đặt thành token. Theo SKV: nút viên thuốc, thẻ và ô nhập cùng một mức. Áp đồng loạt cho các nút mới.

### U-03 · nên sửa · Không có dải nền phân tách các khối
- **Nơi:** cả 5 mẫu trang. Không khối nào trong `main` có nền riêng (đo: mọi `section` đều `transparent`).
- **Chuyện gì:**
  - Luxwave xen kẽ nền trắng và nền `surface-subtle` để tách khối: thông số và tài liệu, phối ghép, so sánh, dự án.
  - Trên nền đen của SKV, các khối chỉ ngăn nhau bằng một đường kẻ 1 px. Trang dài nhìn liền một mảng, khó nhận ra mình đang ở khối nào.
- **Đề xuất:** dùng màu bề mặt sẵn có của SKV (`#161617`, đang dùng cho thẻ và ô nhập) làm nền dải cho các khối xen kẽ, giữ đúng bảng màu SKV.

### U-04 · nhỏ · Ô "Thông số chính" thưa và gãy dòng
- **Nơi:** `.spThongSoChinh`
- **Chuyện gì:**
  - Mỗi hàng cao khoảng 63 px vì cột giá trị chỉ được nửa bề ngang, giá trị dài bị xuống hai dòng. Ví dụ "8192×4320@30Hz (thẻ H_1xHDMI2.1+1xDP1.4)".
  - Năm hàng chiếm 260 px.
  - Luxwave: nhãn trái hẹp, giá trị phải, mỗi hàng khoảng 40 px, số dùng `tabular-nums`.
- **Đề xuất:** cột nhãn khoảng 40%, căn số theo cột. Ở ô tóm tắt chỉ hiện phần đầu của giá trị (trước dấu ngoặc); bản đủ đã có trong bảng thông số.

### U-05 · nhỏ · Cỡ tiêu đề không thống nhất, chữ thân bài to
- **Chuyện gì:**
  - H1 có bốn cỡ cho cùng một vai trò: 64 px (nhóm, tin), 57,6 px (bài), 54,4 px (báo giá), 46,4 px (sản phẩm).
  - Chữ thân bài 19 px.
  - Luxwave: H1 36–48 px, thân 16–18 px.
  - Hệ quả: màn hình đầu chứa ít nội dung hơn hẳn. Trang nhóm phải cuộn qua tiêu đề 64 px và hàng nút mới tới sản phẩm.
- **Đề xuất:** gom H1 về hai cỡ, ví dụ trang danh sách/sản phẩm khoảng 48 px, đầu bài khoảng 56 px. Cỡ chữ thân bài để sếp quyết, vì đó là lựa chọn nhận diện của SKV.

### U-06 · nhỏ · Phần đầu trang sản phẩm hụt so với mẫu
- **Chuyện gì:**
  - Không có dòng mô tả dưới tên sản phẩm, vì mô tả ngắn chưa duyệt nên bị ẩn.
  - Không có hàng tin cậy và link tài liệu.
  - Ở 390 px, nút "Zalo tư vấn" không giãn hết bề ngang như "Nhận báo giá".
  - Luxwave ở cùng vị trí có đủ ba thứ: dòng mô tả, hàng tin cậy, link tài liệu.
- **Đề xuất:** khi chưa có văn duyệt, sinh dòng mô tả từ loại và hãng (ví dụ "Bộ xử lý hình ảnh NovaStar"). Nút phụ giãn hết bề ngang ở màn hẹp.

### Phần khớp

- Giữ bảng màu SKV: nền đen, đỏ `#c8321a` chỉ cho hành động chính.
- Font Familjen Grotesk thống nhất.
- Bố cục phần đầu trang sản phẩm (ảnh trái, thông tin phải), mục neo, hàng nút trang nhóm, thẻ bài (nhãn trên ảnh, tóm tắt 3 dòng, "Đọc tiếp"), đầu bài nền tối có thời gian đọc: đều đúng nhịp Luxwave.
- Form báo giá khớp gần như hoàn toàn: một cột, nhãn chữ hoa nhỏ, khối gập, hai ô liên hệ trực tiếp.
- Vòng focus thấy rõ. Ở 390 px không tràn ngang.

Nền tối khác với nền trắng của Luxwave là đúng quy tắc "giữ màu SKV", không tính là lệch.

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
| U-01 | `.theAnh img { width: auto; height: auto }` — AnhWp gắn width/height thật nên ảnh 800 px kéo thẻ cao ~916 px (commit 319a272). E2e `mau-trang.spec.ts` kiểm khung ảnh vuông (lệch ≤ 2 px) ở /bo-xu-ly-hinh-anh/ và /novastar-h5/, 3 cỡ |
| U-02 | `.spNutChinh`, `.spNutPhu` (và nút trang nhóm dùng chung lớp) bo `980px` như `.btn`; ô nhập, hộp tóm tắt lỗi, hộp đã gửi của FormBaoGia về `var(--radius-md)` (= 0). Chip "Nhóm khác" giữ viên thuốc |
| U-03 | Lớp `.dai` (nền `--dai-nen: #161617`, phủ hết bề ngang bằng `box-shadow` + `clip-path`, không 50vw, không tràn ngang) cho: Thông số & tài liệu, Tài liệu tải về (sản phẩm); Nhóm khác, "Chúng tôi là ai" (nhóm, dịch vụ); Bài liên quan (bài) |
| U-04 | Ô thông số chính: cột `16px 2fr 3fr` (nhãn ~40 %), giá trị cắt trước " (" (bản đủ ở bảng thông số), giữ `tabular-nums` |
| U-05 | Token `--h1-trang` (32–48 px) cho `.tenSp`, `.spTen`, H1 báo giá, `h1.headline`; `--h1-bai` (36–56 px) cho đầu bài. Đo: /novastar-h5/ 48 px ở 1440, 32 px ở 375 |
| U-05b | Không làm (Fable chốt giữ 19 px) |
| U-06 | Chưa có mô tả đã duyệt → dòng "{loại} {hãng}" dưới tên (vd "Bộ xử lý hình ảnh Novastar"), không câu cam kết; < 640 px nút Zalo giãn hết bề ngang (343/375 px) |
| U-06b | Kiểm lại (Fable): ở trang nhóm < 640 px nút hotline giãn 339 px còn "Nhận báo giá" 169 px → quy tắc giãn chỉ áp cho `.spCta .spNutPhu` (trang sản phẩm) |
