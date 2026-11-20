# Rà độc lập `git diff 60ad090 928a36d` (Caddy, FR-017, FR-018) — 20/11/2026

Chỉ đọc: không sửa repo, không chạy `nhap:wp`, không chạy e2e. Tái hiện bằng GET qua http://localhost:8080 và trình duyệt trong app.
Mục đánh "suy từ code" là chưa chạy được vì việc đó cần ghi DB.

## HIGH

S-01 · HIGH — Chạy lại bước `suon` xóa mất sửa của biên tập và sales trong CMS
- Vấn đề: bước 3 luôn ghi `nhomChinh = JSON` và thêm lại nhóm đó vào `nhom` (`scripts/nhap-wordpress/suon.ts:94-99`). Bước 2 luôn ghi lại `ten/cha/loaiNhom/thuTu` theo `suon-nhom.json` (`suon.ts:58-74`); với nhóm không có wpId, nó còn ép `_status: "published"` (`suon.ts:73`). Việc này trái với nguyên tắc P3-07 ("nội dung nhóm là của biên tập"), mà bước `nhom` vẫn đang theo (`sanPham.ts:116-117`). Nó cũng trái với `docs/khop-suon.md`, nơi ghi cả hai cách: "Sales/kỹ thuật sửa trường Nhóm chính trong CMS" và "sửa json rồi chạy lại".
- Tái hiện (suy từ code): trong CMS đổi Nhóm chính của wpId 12465 sang Module LED, đổi tên nhóm "Switcher" và chuyển nó về bản nháp. Chạy `npm run nhap:wp -- --nhap suon`: cả ba thay đổi bị ghi đè, Switcher lại xuất bản.
- Gợi ý: chỉ ghi khi giá trị đang lưu còn trống hoặc vẫn bằng giá trị lần `suon` trước (lưu dấu, ví dụ trường ẩn `suonDaAp`). Không đổi `_status` của nhóm đã có. In danh sách xung đột thay vì ghi.

## MEDIUM

S-02 · MEDIUM — Nhóm `moi` bị tạo lại sau khi đã gỡ hoặc đổi slug → dừng cả lệnh nhập, hoặc sinh bản ghi trùng
- Vấn đề: `tatCaNhom` tìm mà không có `trash: true` và khóa theo slug (`suon.ts:24-25, 40-50`). Bước 1 không có try/catch.
- Tái hiện (suy từ code): quản trị gỡ `/switcher/` (301 đi nơi khác) hoặc đổi slug thành `bo-chuyen-mach`, rồi chạy `--nhap suon`. `payload.create({slug:"switcher"})` gặp `giaiPhongSlug` chặn, vì slug đang là chuyển hướng của thực thể khác (`src/lib/vongDoiUrl.ts:118`). Ngoại lệ không được bắt nên lệnh dừng trước bước 3. Nếu nhóm nằm trong thùng rác mà chưa từng xuất bản thì không có lỗi, nhưng sinh bản ghi "switcher" thứ hai.
- Gợi ý: nhận diện nhóm mới bằng một mã cố định (không dùng slug). Tìm với `trash: true` và tra cả `chuyen_huong`. Nhóm đã gỡ hoặc đổi slug thì bỏ qua và đếm `suon-bo-qua-da-go`. Bọc try/catch như bước 3.

S-03 · MEDIUM — `--ghi-de` cho `nhom`/`san-pham` mà không kèm `suon` làm vỡ cây sườn; `index.ts` không chặn
- Vấn đề: ghi đè đưa `ten` về tên WordPress và `cha` về cha WordPress (`sanPham.ts:101-117`), đưa `san-pham.nhom` về danh mục WordPress. Riêng `nhomChinh` thì giữ nguyên. `scripts/nhap-wordpress/index.ts:101` chỉ chạy `suon` khi có trong `--nhap`.
- Tái hiện (suy từ code): `npm run nhap:wp -- --nhap nhom,san-pham --ghi-de` → "Linh kiện màn LED" trở lại tên "Phụ kiện màn LED". 13 switcher không còn trong `nhom` của `/switcher/`, nên nhóm có 0 sản phẩm và biến khỏi menu và `/san-pham/`. Breadcrumb của 13 model đó vẫn trỏ Switcher. Chạy thêm `suon` sau đó thì khôi phục đúng (đã soát code).
- Gợi ý: khi có `--ghi-de` và có bước `nhom` hoặc `san-pham` thì tự gọi `apSuon` ở cuối, hoặc dừng với thông báo "thêm suon".

S-04 · MEDIUM — Hub "Bộ xử lý hình ảnh" vẫn chứa cả 13 switcher, lệch sườn
- Vấn đề: sườn ghi Switcher là hub mới vì "hiện đang lẫn trong Bộ xử lý hình ảnh", và mỗi model chỉ có 1 nhóm chính. Code chỉ THÊM nhóm chính vào `nhom` (`suon.ts:98`), không gỡ hub anh em cùng loại. Trang nhóm và các bộ đếm đếm theo `nhom` (`src/lib/cayNhom.ts:66-67`, `TrangNhomSanPham.tsx:28`, `route.ts:69`). `docs/khop-suon.md` không nhắc chuyện này.
- Tái hiện: GET `/san-pham/` ra Bộ xử lý 80 + Switcher 13 + Card nhận 26 = 119, trong khi nhóm lớn có 106. Duyệt hết các trang: cả 13 sản phẩm của `/switcher/` (ví dụ `/pixelhue-f4/`, `/pixelhue-f8/`) đều có trong `/bo-xu-ly-hinh-anh/`.
- Gợi ý: hub loại thiết bị lọc theo `nhomChinh ∈ conChau(hub)`, còn nhóm hãng, ứng dụng và nhóm lớn giữ theo `nhom`. Sửa ở cả TrangNhomSanPham, `demSanPham`, `nhomCoHang` và câu SQL đếm của proxy để `?trang=` không lệch.

S-05 · MEDIUM — Menu xổ "Thương hiệu" dài hơn màn hình và không cuộn được
- Vấn đề: đầu trang `position: sticky`, `.bang` không có `max-height` hay `overflow` (`src/components/MenuChinh.module.css`, khoảng dòng 60-73). Bảng 17 hãng có đáy ở y=917 px, cuộn trang vẫn ở nguyên chỗ đó.
- Tái hiện: ở 1440×900 (cỡ e2e đang chạy), mở "Thương hiệu" thì "Yellow River" nằm ngoài màn hình, không bấm được. Ở 1120×800 cũng vậy; máy 1366×768 còn mất nhiều hơn. e2e chỉ kiểm mã 200, không kiểm việc thấy được.
- Gợi ý: `.bang { max-height: calc(100dvh - <cao đầu trang>); overflow-y: auto }`, hoặc chia cột cho danh sách hãng như bảng Sản phẩm.

S-06 · MEDIUM — Menu xổ không đóng khi focus rời đi nên che phần tử đang focus (WCAG 2.4.11, AA)
- Vấn đề: `MenuDong.tsx` chỉ đóng menu khi bấm ra ngoài hoặc Esc, không xử lý focusout.
- Tái hiện: ở 1440×900 mở "Sản phẩm" rồi Tab qua hết các mục. Focus tới breadcrumb "Trang chủ" (122,169) khi bảng vẫn mở (40–1385 × 104–709), nên liên kết đang focus bị che hoàn toàn.
- Gợi ý: thêm `focusout` trên từng `details`: nếu `relatedTarget` nằm ngoài `details` thì đóng nó.

S-07 · MEDIUM — `/tai-nguyen/` lặng lẽ bỏ mất PDF thật
- Vấn đề: `src/app/(site)/tai-nguyen/page.tsx:29` dùng `limit: 200, sort: "ten"`, sau đó mới lọc mục có tệp.
- Tái hiện: DB thử có 210 tài liệu, 74 có tệp, nhưng trang hiện 64. Thiếu 10 PDF xếp sau cùng theo tên, ví dụ "VC24 All in One Controller Specifications", "catalog may phun khoi 3000W SKV FG3000". Dữ liệu rác của e2e ("Căn cứ thử mw…") còn hiện công khai ở nhóm "Khác" và chiếm chỗ trong giới hạn. Khối mang tên "Catalogue PDF" nhưng có cả 39 datasheet.
- Gợi ý: `where: { file: { exists: true } }, pagination: false`. Tách nhóm theo `loai` hoặc đổi tên khối thành "Tài liệu PDF". e2e phải dọn bản ghi thử của mình (hoặc không dùng tài liệu đã xuất bản công khai).

## LOW

S-08 · LOW — "Tất cả về skv →"
- `src/components/MenuChinh.tsx:58` dùng `m.nhan.toLowerCase()`, nên tên SKV thành chữ thường. Tái hiện: liên kết `/ve-skv-lighting/` trong menu xổ "Về SKV". Gợi ý: hạ chữ đầu trừ từ viết hoa toàn bộ, hoặc dùng "Xem tất cả →".

S-09 · LOW — Hai nhóm mới không có meta description
- `suon.ts:49` tạo nhóm với `canDuyetVan: false` và không có `moTa/seo`. Khi đó `[...duongdan]/page.tsx:46-48` trả `moTa` null. Tái hiện: `/switcher/` và `/bo-xu-ly-hinh-anh-va-dieu-khien/` không có `<meta name="description">`, trong khi `/card-led/` có. Gợi ý: tạo với `canDuyetVan: true` để dùng câu tự sinh, hoặc dùng câu tự sinh khi `moTa` rỗng.

S-10 · LOW — `/bao-gia/?sp=…` sinh 537 URL có tham số mà Google bò được
- Mọi trang sản phẩm đều có liên kết tới đây (`TrangSanPham.tsx:178`). Trang chỉ có canonical, không có noindex. Tab "Cho máy đọc" yêu cầu URL có tham số lạ thì noindex. Gợi ý: dùng `generateMetadata` trả `robots: {index:false, follow:true}` khi có `sp` hoặc `nguon`.

S-11 · LOW — Ngữ cảnh báo giá theo phương án A mới làm một nửa, docs không nhắc
- `?nguon=` chỉ có ở `/san-pham/`. Trang giải pháp, nhóm ứng dụng, dịch vụ và công trình không có nút `/bao-gia/?nguon=…`, trong khi sườn ghi "từ trang giải pháp: điền sẵn ứng dụng".
- `/lien-he/` vẫn có khối "Nhận báo giá" với form (`lien-he/page.tsx:24-28`), trái với PA A ("Liên hệ cho việc chung").
- Trang chủ giữ thanh trên cùng 5 mục, không có ô tìm kiếm, nút "Nhận báo giá" cuộn tới form trong trang. FR-017 cho phép giữ giao diện trang chủ, nhưng hàng "Đầu trang" ở `docs/khop-suon.md` nên ghi rõ ngoại lệ này.

S-12 · LOW — `docs/khop-suon.md` và `tasks.md` lệch sườn hoặc lệch code ở mấy chỗ nhỏ
- Sườn liệt kê 18 hãng có Kystar ("Giữ URL danh mục hãng"). Web có 17 vì `url-cu.csv` để `kystar` là "go". Docs không nhắc.
- Sườn chân trang có "mạng xã hội". Chân trang không có, nhưng docs ghi "Đủ".
- `tasks.md` T103 ghi `du-lieu/nguon/suon-nhom.json`; tệp thật nằm ở `scripts/nhap-wordpress/suon-nhom.json` và `nhom-chinh-sp.json`.

S-13 · LOW — Bộ đếm của `suon` báo "sửa" cả khi không ghi gì
- `suon.ts:66` so `!==`, nên `undefined` khác `null`; `suon.ts:74` đếm `suon-nhom-sua` cả khi `luuCoUrl` bỏ qua vì bản nháp hoặc thùng rác. Câu "chạy lại không ghi gì" chỉ đúng khi đọc thêm dòng `nhom-san-pham-khong-doi`. Gợi ý: so bằng `giongNhau` và lấy kết quả trả về của `luuCoUrl` để đếm.

---
Có mục chặn trước Phase 6: CÓ, một mục là S-01. Phase 6 cho nhân viên tự sửa nội dung, trong khi chạy lại `suon` (đúng cách docs hướng dẫn khi sếp chốt khác ngày 21/11) sẽ lặng lẽ xóa những sửa đó. S-02 → S-07 nên sửa trong đợt này nhưng không chặn. Mục 2 trong đề bài (đếm trang nhóm ở proxy so với trang nhóm): không thấy lệch, trang cuối trả 200 và trang kế trả 404 ở 6 nhóm.

---
Đã sửa cả 13 mục ngày 20/11 — cách sửa và tái hiện: docs/khop-suon.md, mục "Rà độc lập".
