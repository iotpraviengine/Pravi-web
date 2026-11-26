# Rà trang chủ ở giao diện điện thoại (Fable, 26/11)

Xem ngày 26/11/2026 tại http://localhost:8080/ (bản build commit e835110), trình duyệt trong app giả lập điện thoại 390×844 và 360×740 (DPR 2, có cảm ứng), cuộn hết trang, mở menu, đi bàn phím; có đọc `src/app/(site)/page.tsx`, `trang-chu.module.css`, `VideoDauTrang.tsx`. Không sửa mã.

Số đo chung ở 390 px: trang cao 6.068 px (khoảng 7,2 màn hình), không tràn ngang (`scrollWidth` = 390; ở 360 cũng = 360), CLS = 0, tổng tải khoảng 1,5 MB sau khi cuộn hết, 47 yêu cầu.

## Các mục

**D-01 · nên sửa · Đầu trang: video ngang bị phóng to, mờ, và lặp sau 3,4 giây**
- Nơi: `.hero` / `.nen` (`trang-chu.module.css:134-150, 498-503`), tệp `public/trang-chu/dau-trang-m.mp4`.
- Chuyện gì:
  - Video điện thoại là 1280×720 nằm ngang, đặt `object-fit: cover` trong khung dọc 390×670. Chỉ còn thấy khoảng 1/3 bề ngang khung hình, và mỗi điểm ảnh video bị kéo ra khoảng 2 điểm ảnh màn hình (DPR 2), gần 3 ở máy DPR 3. Nhìn tận mắt: hình mềm, mất nét, đúng thứ mà trang bán màn hình LED không nên có.
  - Video dài 3,44 giây rồi lặp (đo bằng ffprobe), nhìn như ảnh GIF.
  - Một phần ba phía trên khung là trần thạch cao và đèn; màn hình LED chỉ chiếm phần giữa.
  - Tệp nặng 1,0 MB cho 3,4 giây (2,4 Mb/giây).
- Đề xuất: xuất riêng bản dọc 720×1280 (cắt từ nguồn gốc, không phóng), dài 8 đến 12 giây, khoảng 1 MB; chọn khung để màn LED chiếm 2/3 chiều cao. Nếu nguồn không đủ nét cho bản dọc thì trên điện thoại dùng ảnh tĩnh nét thay video.

**D-02 · nên sửa · "Bạn làm cho không gian nào?": 5 trên 7 ảnh thiếu nét, ảnh "Phòng họp" là cảnh đang thi công**
- Nơi: `.kg img`, `public/trang-chu/khong-gian/*.webp`, `page.tsx:240`.
- Chuyện gì:
  - Ô hiển thị 258×322 px (72% bề ngang). Năm ảnh (phòng họp, sân khấu sự kiện, trường học, quảng cáo ngoài trời, thể thao) chỉ có 336×420 px, tức 1,3 điểm ảnh cho mỗi px CSS; máy DPR 2 đến 3 cần 516 đến 774 px. Nhìn tận mắt ô "Phòng họp" bị nhòe.
  - Ảnh "Phòng họp" là thợ mặc áo ba lỗ ngồi trên giàn giáo, dây treo lòng thòng, màn chưa lắp xong. Đây là ô thứ hai khách thấy sau đầu trang.
- Đề xuất: xuất lại 7 ảnh ở 800×1000 (như `hoi-truong.webp` 900×1126, 47 KB), thêm `srcset`. Đổi ảnh "Phòng họp" sang ảnh phòng đã bàn giao (ví dụ công trình Bộ Y tế).

**D-03 · nên sửa (thành chặn nếu chưa có giấy) · Câu "Phân phối chính hãng NovaStar, độc quyền BOE" viết cứng trong mã**
- Nơi: `page.tsx:204` (đầu trang), `page.tsx:323-324` (khối hãng), `page.tsx:390` ("gửi lại trong ngày làm việc").
- Chuyện gì:
  - Hai câu này là chữ cứng, hiện ra bất kể trường `xacMinh` của hãng NovaStar và BOE có ngày xác minh hay không. Trong `src` không có tệp `.tsx` nào gọi `daXacMinh(`.
  - Tôi không đọc được trạng thái xác minh (trường chỉ mở cho người đăng nhập), nên chưa biết giấy đã được ghi nhận chưa.
  - "Gửi lại trong ngày làm việc" là một lời cam kết thời hạn. Câu này có trong bản mẫu duyệt 26/11, nhưng tôi không thấy căn cứ nào khác.
- Đề xuất: chỉ dựng hai câu "chính hãng / độc quyền" khi hãng tương ứng có `xacMinh.ngay` và `xacMinh.nguoi`; không có thì dùng câu trung tính ("Thiết bị NovaStar, BOE…"). Xin sales xác nhận câu "trong ngày làm việc" hoặc bỏ thời hạn.

**D-04 · nên sửa · Đầu trang: đoạn mô tả trắng nằm trên vùng video sáng**
- Nơi: `.heroDan` (16 px, `rgba(255,255,255,.85)`), `.hero::after` (`trang-chu.module.css:151-157`).
- Chuyện gì: lớp phủ tối chạy chéo 20° và về 0 ở 52%, nên phía sau dòng "Phân phối chính hãng NovaStar…" vẫn là nước xanh ngọc và cỏ xanh lá rất sáng. Nhìn ảnh chụp ước tương phản khoảng 2:1 đến 2,5:1 (chuẩn 4,5:1). Mức này đổi theo từng khung hình video; tôi chưa đo từng khung.
- Đề xuất: ở ≤ 639 px dùng lớp phủ dọc từ dưới lên (0 ở 45% chiều cao, 0,6 đến 0,65 ở đáy) và cho đoạn mô tả màu trắng đủ 100%.

**D-05 · nên sửa · Khối hãng: logo to nhỏ lệch nhau, nặng**
- Nơi: `.pp ul`, `.pp img` (`trang-chu.module.css:363-394`), `public/images/brands/logos/*-light.png`.
- Chuyện gì:
  - Kích thước hiện: NovaStar 160×30, BOE 90×40, Pixelhue 33×30, Magnimage 120×11, Gloshine 120×14. Logo chữ dài chỉ cao 11 đến 14 px, gần như không đọc được; Pixelhue lại bé tí.
  - NovaStar rộng 160 px trong ô chỉ 139 px, tràn sang sát BOE.
  - 10 tệp PNG nặng tổng khoảng 370 KB (Magnimage 2611×240, 66 KB) để hiện ở bề ngang ≤ 160 px.
- Đề xuất: ở điện thoại giới hạn theo diện tích nhìn (ví dụ `max-height: 34px; max-width: 110px`, logo chữ dài cho `max-width: 130px` và cao tối thiểu 18 px); hãng chính `max-width: 130px`. Xuất lại logo ở bề ngang 320 px (WebP hoặc SVG), còn khoảng 5 KB mỗi cái.

**D-06 · nên sửa · "Thiết bị SKV cung cấp": 6 ô ảnh 6 kiểu, ô đầu lặp lại ảnh đầu trang**
- Nơi: `.tb`, `ANH_NHOM` (`page.tsx:53-60`).
- Chuyện gì:
  - Ô "Màn hình LED" dùng lại đúng `hoi-truong-poster.webp` của đầu trang (cảnh rùa biển), tệp 1920×1080, 97 KB cho ô 171×171.
  - Sáu ảnh không cùng kiểu: ảnh công trình, ảnh máy trên bàn văn phòng, ảnh linh kiện, ảnh sân khấu màu tím trông như ảnh kho (tôi chưa xác minh nguồn `images/home/stage-light.webp`), máy khói nền đen, can dung dịch nền trắng. Xếp lưới 2 cột nhìn chắp vá.
- Đề xuất: chọn một kiểu cho cả sáu (ảnh sản phẩm nền sáng đồng nhất, hoặc ảnh thiết bị tại công trình SKV); ô "Màn hình LED" đổi ảnh khác đầu trang; xuất 400×400.

**D-07 · nên sửa · Chân trang: chữ 13 px, vùng bấm dưới 44 px, số điện thoại không bấm được**
- Nơi: `footer` (`ChanTrang.module.css`).
- Chuyện gì:
  - 12 phần tử chữ 13 px (dòng công ty, địa chỉ, liên kết chính sách).
  - Vùng bấm: 6 liên kết chính sách cao 36 px; "Zalo" 28×40; email 104×27.
  - Cả trang không có liên kết `tel:` nào. "Điện thoại 0968 240 789" là chữ thường 13 px.
- Đề xuất: chữ chân trang lên 14 px; liên kết chính sách, Zalo, email đặt `min-height: 44px`. Việc cho số điện thoại ở chân trang thành `tel:` cần người dùng quyết, vì quyết định 25/11 là không có nút số điện thoại ở trang chủ.

**D-08 · nhỏ · Năm khối liền nhau cùng một khuôn**
- Nơi: `.dauPhan` + `.lkDo` ở các khối 2 đến 6.
- Chuyện gì: khối nào cũng là tiêu đề 28 px, một dòng xám, một liên kết đỏ có mũi tên, rồi lưới. Trên điện thoại liên kết đỏ rơi xuống dưới tiêu đề, lặp 5 lần ("Tất cả giải pháp", "Xem tất cả công trình", "Tất cả sản phẩm", "Thương hiệu SKV phân phối", "Tài nguyên"). Đây là chỗ trang trông giống làm sẵn nhất.
- Đề xuất: ở ≤ 639 px chuyển liên kết "xem tất cả" xuống sau danh sách (chỗ khách đọc xong); bỏ dòng xám ở khối nào tiêu đề đã đủ nghĩa.

**D-09 · nhỏ · Hai nút Zalo cùng lúc ở màn hình đầu**
- Nơi: đầu trang (chữ "Zalo" 51×44) và nút nổi `.YIPhJG_noi` (48×48, cố định góc phải dưới).
- Chuyện gì: màn hình đầu có chữ "Zalo" ở đầu trang và bong bóng xanh "Zalo" ở góc; cả trang có 4 lối Zalo. Bong bóng xanh là màu lạ duy nhất trên trang và đè lên mép phải của danh sách công trình khi cuộn.
- Đề xuất: ở trang chủ chỉ hiện bong bóng sau khi cuộn qua đầu trang, hoặc bỏ chữ "Zalo" trên đầu trang ở điện thoại.

**D-10 · nhỏ · Tên công trình bị cắt mất địa điểm; ảnh bài viết bị cắt**
- Nơi: `.theCt b` (cắt 2 dòng), `.tin .oAnh` (16:10, `cover`).
- Chuyện gì: "Hệ thống 7 màn hình LED tại khách sạn 5 sao Sea Stars Hạ…" và "100 m² màn hình LED P2 indoor tại Trung tâm Văn hóa tỉnh…" mất đúng phần tên nơi. Ảnh bài "Trình tự lắp đặt…" tỉ lệ 420×171 bị cắt thành ô 136×85, sơ đồ không còn đọc được.
- Đề xuất: ở điện thoại cho tên công trình 3 dòng, hoặc dùng tên ngắn riêng cho trang chủ; ảnh bài dùng `object-fit: contain` trên nền `--bg-alt` khi ảnh là sơ đồ.

**D-11 · nhỏ · Ảnh đầu trang chưa được ưu tiên tải**
- Nơi: `<video poster>` (`VideoDauTrang.tsx`), `<head>`.
- Chuyện gì: phần tử LCP là video (ảnh poster 1920×1080, 97 KB). Trang không có `preload` cho ảnh này và không có bản nhỏ cho điện thoại. LCP đo trên máy là 476 ms, không nói được gì về mạng 4G. Máy chủ thử trả `Cache-Control: public, max-age=0` cho tệp trong `public/`; tôi chưa kiểm máy chủ thật.
- Đề xuất: thêm `<link rel="preload" as="image" fetchpriority="high">` cho poster, có bản dọc 780×1340 cho `(max-width: 639px)`.

**D-12 · nhỏ · Ở 360 px hàng nút đầu trang rớt thành hai dòng**
- Nơi: `.heroKhung` (`padding-right: calc(var(--gutter) + 56px)`), `.hanh`.
- Chuyện gì: vì chừa 72 px bên phải cho nút dừng video, "Xem công trình" và "Sản phẩm" không còn cùng hàng; "Sản phẩm" xuống dòng dưới, ngang với nút dừng. Tiêu đề "Bạn làm cho không gian nào?" cũng thành 2 dòng.
- Đề xuất: chỉ chừa lề phải cho hàng `.hanh` (không cho cả khối chữ), hoặc đưa nút dừng lên góc phải trên của video.

## Phần chạy tốt

- Không tràn ngang ở 390 và 360 px; CLS = 0.
- Menu: nút 90×44, các mục cao 56 px, có ô tìm kiếm, có Dịch vụ và Liên hệ; Escape đóng menu và trả focus về nút Menu.
- Bàn phím: vòng focus cam 2,7 px thấy rõ ở mọi phần tử đã đi qua (15 phần tử đầu); có liên kết "Bỏ qua tới nội dung chính"; nút Dừng/Phát video 44×44 có nhãn.
- Danh sách công trình dạng ảnh trái, chữ phải gọn; hàng vuốt không gian có bắt điểm, ô kế tiếp ló 28% nên biết là vuốt được.
- Chữ thân 16 đến 17 px; màu chữ phụ `#6e6e73` và đỏ `#d23a1f` trên nền trắng đều qua 4,5:1; nút chính cao 52 px, liên kết mũi tên cao 44 px.
- Số liệu (539 sản phẩm, 12 công trình…) đếm từ dữ liệu thật, không viết cứng.

## Chưa kiểm được

- `prefers-reduced-motion`: không bật được trong trình duyệt thử; chỉ đọc mã (video dừng, giữ poster; có luật CSS tắt chuyển động).
- Bản mẫu duyệt 26/11: chỉ đọc được chữ và CSS của `thu2/trang-chu.html` (nằm ở repo `thu-speckit-sd`; máy chủ 8080 trả trang 404), chưa so bằng mắt cạnh nhau. Tệp `Trang-chu-SKV-ban-duyet.html` trong thư mục thiết kế là bản 17/11, cũ hơn.
- Máy thật, mạng 4G, trình đọc màn hình, trạng thái xác minh giấy phân phối.
- Trang không có chuyển động theo cuộn (0 phần tử dùng `animation-timeline`), nên không có khối nào trống hay mờ khi cuộn.

## Nhận xét chung

Trên điện thoại trang dùng được và sạch: không vỡ, không tràn, menu và bàn phím ổn, thứ tự khối hợp lý (không gian, công trình, thiết bị, hãng, kiến thức, Zalo). Nhưng trang chưa đạt mức "đẹp", và lý do chính là ảnh chứ không phải bố cục: video đầu trang mờ và lặp 3,4 giây, ảnh không gian thiếu nét với một ảnh đang thi công, lưới thiết bị chắp vá, logo hãng lệch cỡ. Với một công ty bán màn hình, hình mờ ở màn hình đầu tiên là thứ làm trang trông rẻ nhất. Thứ làm trang giống làm sẵn là năm khối cùng một khuôn tiêu đề, dòng xám, liên kết đỏ. Phần đẹp là phông chữ, khoảng trắng, danh sách công trình có tên và năm thật, và khối kết nền tối có ảnh kỹ thuật SKV đang lắp màn. Sửa D-01, D-02 và D-06 (đều là xuất lại ảnh và video) sẽ đổi cảm giác nhiều nhất.
