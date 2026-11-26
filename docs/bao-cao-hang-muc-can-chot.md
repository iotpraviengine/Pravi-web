# Các hạng mục cần chốt để hoàn thiện website SKV

*Lập ngày 26/11/2026 · Dựa trên bản thử mới nhất (máy nội bộ, commit a436869), mã nguồn, bản mẫu và các quyết định đã ghi lại.*

## Mục tiêu

Chốt **cấu trúc, giao diện và nội dung chính trước sáng thứ Hai 30/11**. Sau đó áp mẫu đã duyệt cho toàn bộ trang, rà lại và chốt bản cuối trong tuần 30/11–4/12.

Website đã có đủ các loại trang, và dữ liệu cũ đã được chuyển sang: 537 sản phẩm, 43 công trình, 862 bài viết, 571 tài liệu. Việc còn lại chủ yếu là **duyệt** (giao diện, thông tin công ty, các câu cam kết) và **bổ sung nội dung**, không phải xây mới.

**Cách đọc tình trạng:**

| Ký hiệu | Nghĩa |
|---|---|
| ✅ Đã duyệt | Có ghi lại người duyệt và ngày duyệt |
| 🟡 Chờ duyệt | Đã làm xong nhưng chưa ai duyệt |
| 🔧 Cần sửa | Đội triển khai tự xử lý |
| ⛔ Thiếu | Thiếu nội dung, hoặc thiếu thông tin cần xác nhận |

Đã có code **không** có nghĩa là đã được duyệt.

---

## 1. Việc cần sếp chốt trước (ưu tiên cao, cần trước 30/11)

| # | Hạng mục | Thực tế hiện nay | Đề xuất chốt | Sếp cần duyệt / cung cấp |
|---|---|---|---|---|
| Q1 | **Thông tin công ty** ở chân trang và trang Liên hệ | 🟡 Đang hiện: tên công ty, MST 0108234451, trụ sở Hà Đông, văn phòng Vinhomes Ocean Park 3, hotline 0968 240 789, email info@. Chưa thấy ai xác nhận. Trang Liên hệ có thêm số bàn 024 6686 3633. Trang Hướng dẫn mua hàng có số 0902 163 816 không thấy ở chỗ nào khác. | Dùng một bộ thông tin duy nhất cho toàn site. | Xác nhận tên pháp lý, MST, địa chỉ, các số điện thoại được công bố, email, giờ làm việc. Gửi danh sách mạng xã hội chính thức (hiện đang trống). |
| Q2 | **Câu "phân phối chính hãng / độc quyền"** | 🟡 Trang chủ đã bỏ chữ "độc quyền BOE". Trang Thương hiệu vẫn còn câu "MLED Technology ủy quyền phân phối chính thức và **độc quyền** tại Việt Nam". Chưa có ảnh giấy chứng nhận nào được xác minh. | Chỉ ghi "phân phối chính hãng" cho các hãng có giấy. Bỏ chữ "độc quyền" ở mọi nơi, trừ khi có giấy ghi rõ. | Danh sách hãng SKV phân phối chính thức, kèm ảnh giấy (phạm vi, thời hạn). |
| Q3 | **Menu đầu trang** | 🟡 7 mục: Sản phẩm (có cả Thương hiệu), Giải pháp, Dự án, Tài nguyên (gồm Tin tức), Về SKV, Dịch vụ, Liên hệ, cùng nút Zalo. Đã khớp theo sườn v5, nhưng cột "Sếp chọn" trong sườn còn trống. | Giữ nguyên 7 mục như hiện tại. | Đồng ý giữ, hoặc đổi tên/thứ tự. |
| Q4 | **Nút "Nhận báo giá"** | ⚠ Chưa nhất quán. Trang chủ, giải pháp, bài viết, công trình: không có nút. Trang sản phẩm và cột phải trang nhóm: **đã đặt lại** nút (25/11), và mẫu trang sản phẩm H2 được duyệt 26/11 cũng có nút. Không còn nút gọi điện ở đâu. | Phương án A: giữ nút báo giá **chỉ** ở trang sản phẩm và trang nhóm, nơi khách đang chọn thiết bị. Còn lại dùng Zalo. Phương án B: gỡ hết. | Chọn A hoặc B. |
| Q5 | **Năng lực và số liệu công bố** | 🟡 Trang Về SKV đang ghi "Thành lập 2018", "11 hãng". Trang Đội ngũ dùng ảnh và chức danh năm 2021. Trang chủ: "Gửi lại trong ngày làm việc". Chính sách: "bảo hành 12–24 tháng", "cam kết sản phẩm chính hãng". | Chỉ công bố những con số có người xác nhận. Câu nào chưa xác nhận thì bỏ. | Xác nhận từng con số hoặc câu cam kết trong Phụ lục C. Gửi ảnh đội ngũ mới (nếu có). |
| Q6 | **Giao diện trang chủ** | ✅ Bản mẫu duyệt 26/11: hero là video công trình, không có dải thống kê đen. Bản điện thoại sửa theo yêu cầu 26/11: video thành khung 16:9, bỏ mảng đen, trang gọn còn ~4.000 px. 🟡 Bản điện thoại sau khi sửa chưa được duyệt lại. | Chốt bản hiện tại cho cả máy tính và điện thoại. | Xem trang chủ trên điện thoại và máy tính, rồi Đồng ý / Cần chỉnh. |
| Q7 | **Ảnh dùng trên trang chủ** | ⛔ Ảnh ô "Phòng họp" là cảnh thợ đang thi công. 5/7 ảnh ô không gian nhỏ, kém nét trên điện thoại. Video đầu trang chỉ dài 3,4 giây. | Thay bằng ảnh bàn giao đẹp, cỡ lớn. Có thể dùng thêm một video dọc dài 8–12 giây. | Cung cấp hoặc chọn ảnh và video từ kho công trình. |
| Q8 | **Bài viết theo mẫu Luxwave** | 🟡 Mẫu đã có đủ khối: trả lời nhanh, lưu ý, FAQ, nguồn tham khảo, tác giả, bài liên quan. Khối nào thiếu dữ liệu thì tự ẩn, không để khung trống. Nhưng **0/862 bài** có dữ liệu cho các khối này. Cả 862 bài đều đang xếp là "tin tức". | Duyệt mẫu bằng **một bài viết mẫu đầy đủ** (đội làm). Từ đó viết bài mới theo form CMS chung. Bài cũ bổ sung dần. | Duyệt bài mẫu. Giao người viết hoặc duyệt nội dung chuyên môn. |
| Q9 | **Người duyệt dữ liệu và ngày chuyển web** | ⛔ Chưa có ai được giao: duyệt thông số (kỹ thuật), tình trạng bán (sales), giấy hãng; nhận yêu cầu báo giá ở hộp sales@; ký cho chuyển web. | Giao mỗi việc cho một người cụ thể. | Giao tên người phụ trách và chọn ngày chuyển web. |

Câu hỏi thêm cho sếp, **không cần chốt trước 30/11**, có thể quyết sau khi ra mắt: có công bố khoảng giá trên trang giải pháp không; có làm khối hỗ trợ kỹ thuật NovaStar/PixelHue không; có làm tiếng Anh, công cụ tính, hỏi đáp AI không.

## 2. Bảng theo loại trang

Đường dẫn ghi theo bản thử. Bản mới nhất hiện mới chạy trên máy nội bộ. Đội sẽ cập nhật lên **moi.skv.lighting** để sếp xem trước khi họp duyệt.

| Loại trang | Xem tại | Tình trạng | Đề xuất chốt | Cần sếp | Ưu tiên |
|---|---|---|---|---|---|
| Giao diện chung (logo, màu, font, đầu trang, chân trang, điện thoại) | mọi trang | 🟡 Nền sáng, font Familjen Grotesk, đỏ SKV. Đầu trang một hàng, đã bỏ số hotline. Chân trang gọn theo kiểu Apple, có nút Zalo nổi. Đã có bộ luật giao diện (DESIGN.md), máy tự kiểm 10 trang ở 3 cỡ màn. | Chốt làm chuẩn chung cho mọi trang. | Đồng ý / Cần chỉnh | Cao |
| Trang chủ | `/` | Xem Q6, Q7 | | Q6, Q7 | Cao |
| Về SKV, Lời giới thiệu, Đội ngũ | `/ve-skv-lighting/`, `/ve-skv-lighting/loi-gioi-thieu/`, `/doi-ngu-nhan-su/` | 🟡 Đã có. Chữ viết sẵn trong code. Số liệu và ảnh cần xác nhận. | Giữ cấu trúc, cập nhật số liệu và ảnh. | Q5 | Cao |
| Dịch vụ | `/dich-vu/` | 🔧 Nội dung cũ, có lỗi chính tả. | Đội sửa chính tả. Nội dung dịch vụ cần sales xem lại. | Người xem lại nội dung | TB |
| Tổng Sản phẩm | `/san-pham/` | ✅ Lấy moi.skv.lighting/san-pham/ làm chuẩn (26/11). Đã bỏ số cạnh tiêu đề nhóm, giữ số ở nhóm con, ô nhóm con là khung trắng. | Như hiện tại. | — | Xong |
| Nhóm sản phẩm | `/man-hinh-led/`, `/den-san-khau/` | 🟡 Theo bố cục luxwave.vn (sếp 21/11), có bộ lọc, hãng, cách chọn, bài viết. Trang dài trên điện thoại (10.000–14.000 px). 🔧 Nhóm "Bộ xử lý hình ảnh" đang lẫn **2 sản phẩm thử nghiệm**. | Duyệt một trang nhóm mẫu. Đội gỡ 2 sản phẩm thử. | Đồng ý mẫu | Cao |
| Chi tiết sản phẩm | `/novastar-vc16-pro/`, `/novastar-h5/` | ✅ Mẫu H2 duyệt 26/11. Điện thoại: bảng "Thông số chính", các mục gập lại. ⛔ Văn mô tả cũ của 537 sản phẩm chưa được duyệt (số liệu không có nguồn). | Áp mẫu H2 cho toàn bộ sản phẩm (đã áp). Kỹ thuật duyệt thông số dần, ưu tiên hãng chính. | Q4, Q9 | Cao |
| Giải pháp: tổng và chi tiết | `/giai-phap/`, `/man-hinh-led-hoi-truong/` | 🟡 8 không gian, Hội trường, Phòng họp, Trường học lên trước (sếp 21/11). Trang chi tiết có sản phẩm, cấu hình, sai lầm thường gặp, quy trình 5 bước. Chưa có nút liên hệ trong phần nội dung. ⛔ Mới có 1 cấu hình mẫu mỗi trang. | Duyệt trang Hội trường làm mẫu. Thêm nút Zalo cuối trang. | Đồng ý mẫu; số cấu hình mẫu cho mỗi giải pháp | Cao |
| Dự án/Công trình | `/cong-trinh/` và trang chi tiết | 🟡 43 công trình. 🔧 Trang chi tiết đang dùng mẫu bài viết, chưa có ô "thiết bị đã dùng". | Duyệt danh sách. Chi tiết công trình thêm ô thiết bị. | Đồng ý mẫu | TB |
| Tin tức, chuyên mục | `/tin-tuc/` | 🟡 862 bài, 25 bài mỗi trang. Chỉ có 3 chuyên mục, chưa phân loại bài. | Giữ nguyên để ra mắt. Phân loại sang Kiến thức / Dự án sau. | — | Thấp |
| Chi tiết bài viết | `/cach-lua-chon-den-beam-spot-wash/` | Xem Q8. Nhãn chữ đã nâng lên 13 px, tương phản đã sửa (26/11). | Duyệt bài mẫu đầy đủ. | Q8 | Cao |
| Tài nguyên: tài liệu, tải về, video, hỏi đáp | `/tai-nguyen/`, `/download-3/`, `/video/`, `/faq/` | 🟡 571 tài liệu, có lọc theo loại và hãng. Video ít (1 danh sách phát, 3 video). Hỏi đáp 11 câu. 🔧 Tiêu đề trang `/faq/` sai. Có tên hãng bị lặp. | Giữ nguyên. Đội sửa lỗi. Bổ sung video sau. | — | TB |
| Tuyển dụng | `/ve-skv-lighting/tuyen-dung/` | 🟡 3 vị trí, chỉ 1 vị trí có trang chi tiết. 🔧 Tiêu đề trang sai. | HR cập nhật vị trí còn tuyển. | Danh sách vị trí đang tuyển | TB |
| Liên hệ, báo giá | `/lien-he/`, `/bao-gia/` | 🟡 Form chỉ bắt buộc họ tên và số điện thoại (sếp 21/11). Đơn gửi vào hộp sales@, nhưng người giữ hộp chưa xác nhận đã nhận được. | Như hiện tại. | Q1, Q9 | Cao |
| Tìm kiếm, sơ đồ trang, trang 404 | `/tim-kiem/`, `/so-do-trang/` | 🔧 Tìm kiếm chạy được. Trang 404 thiếu đầu và chân trang. Sơ đồ trang ghi 17 thương hiệu, lệch với 11. | Đội sửa. | — | TB |
| Chính sách (bảo hành, giao hàng, thanh toán, bảo mật, hướng dẫn mua hàng) | `/chinh-sach-bao-hanh-doi-tra/` … | 🟡 Có nội dung cũ, ngắn (60–800 chữ), có câu cam kết. Có số điện thoại lạ. 🔧 Mỗi trang lặp 2 tiêu đề H1. | Giữ để ra mắt sau khi sếp duyệt câu cam kết. | Q1, Q5 | Cao |

## 3. Đội triển khai tự xử lý (không cần sếp quyết)

Gỡ 2 sản phẩm thử nghiệm đang công khai. Sửa trang 404, tiêu đề trùng và tiêu đề sai, lỗi chính tả trang Dịch vụ. Sửa liên kết sai dạng trong thân bài và số đếm lệch ở sơ đồ trang. Thêm nút Zalo cuối trang giải pháp. Thêm ô thiết bị cho trang công trình. Làm một bài viết mẫu đầy đủ khối Luxwave. Rút ngắn trang nhóm trên điện thoại. Rà liên kết, ảnh, thông số. Mỗi lần sửa giao diện đều chạy bộ chụp tự động. Danh sách chi tiết ở Phụ lục A.

## 4. Lịch chốt và triển khai

| Ngày | Việc | Ai |
|---|---|---|
| **T6 27/11** | Gửi báo cáo. Đội cập nhật bản mới lên moi.skv.lighting. Bắt đầu sửa các lỗi ở mục 3. | Đội |
| **T6 27/11 – CN 29/11** | Sếp đọc và đánh dấu Q1–Q9. Gửi thông tin công ty, danh sách hãng kèm giấy, ảnh. | Sếp |
| **T2 30/11** | Họp duyệt khoảng 1 giờ: xem mẫu máy tính và điện thoại của 8 loại trang (trang chủ, nhóm SP, chi tiết SP, giải pháp, công trình, bài viết, tài nguyên, liên hệ). Chốt cấu trúc và nội dung chính. | Sếp + đội |
| **T3 1/12 – T4 2/12** | Áp hàng loạt các mẫu đã duyệt. Nhập thông tin đã xác nhận, ảnh mới, bài mẫu. Gỡ những câu chưa xác nhận. | Đội |
| **T5 3/12** | Rà toàn bộ: nội dung, ảnh, thông số hãng chính, tài liệu, liên kết, form, bản điện thoại. Chạy kiểm tự động. | Đội + kỹ thuật + sales |
| **T6 4/12** | Chốt bản cuối. Chuẩn bị máy chủ, sao lưu, kế hoạch quay về web cũ. Sếp chọn ngày chuyển web. | Sếp + đội |

**Điều kiện để kịp:**
1. Sếp trả lời Q1–Q5 và Q9 trước sáng thứ Hai 30/11.
2. Có đủ thông tin công ty và danh sách hãng có giấy. Nếu chưa có giấy, web chỉ ghi "phân phối" theo vai trò của hãng, không ghi "độc quyền".
3. Có người xác nhận hộp sales@ nhận được đơn.

**Có thể hoàn thiện sau khi ra mắt mà không ảnh hưởng:**
- Bổ sung khối Luxwave cho 862 bài cũ, phân loại bài sang Kiến thức / Dự án.
- Khoảng 20 trang giải pháp mới, bài so sánh, thuật ngữ.
- Duyệt văn mô tả cũ của từng sản phẩm. Trong lúc chờ duyệt, phần này vẫn đang ẩn.
- Thêm video, khối hỗ trợ kỹ thuật hãng, tiếng Anh, công cụ tính.

## 5. Phiếu duyệt (sếp đánh dấu)

| # | Quyết định | Đồng ý | Cần chỉnh (ghi rõ) |
|---|---|---|---|
| 1 | Bộ thông tin công ty trong Phụ lục C (tên, MST, địa chỉ, số điện thoại, email) là đúng và được công bố | ☐ | ☐ |
| 2 | Bỏ chữ "độc quyền" ở mọi nơi. Chỉ ghi "phân phối chính hãng" cho hãng có giấy (sếp gửi danh sách) | ☐ | ☐ |
| 3 | Giữ menu 7 mục như hiện tại | ☐ | ☐ |
| 4 | Nút "Nhận báo giá": chỉ ở trang sản phẩm và trang nhóm (A) / gỡ hết (B) | ☐ A ☐ B | ☐ |
| 5 | Các con số và câu cam kết trong Phụ lục C: giữ những câu được tích, bỏ phần còn lại | ☐ | ☐ |
| 6 | Trang chủ bản hiện tại (video công trình, máy tính và điện thoại) | ☐ | ☐ |
| 7 | Thay ảnh trang chủ bằng ảnh bàn giao, sếp hoặc đội chọn từ kho | ☐ | ☐ |
| 8 | Bài viết theo mẫu Luxwave, duyệt bằng một bài mẫu đầy đủ, bài cũ bổ sung sau | ☐ | ☐ |
| 9 | Người phụ trách: kỹ thuật ____ · sales ____ · giấy hãng ____ · hộp sales@ ____ · ký chuyển web ____ | ☐ | ☐ |
| 10 | Lịch: họp duyệt mẫu T2 30/11, chốt bản cuối T6 4/12 | ☐ | ☐ |

---

## Phụ lục A. Lỗi và việc kỹ thuật (đội tự xử lý)

1. Hai sản phẩm thử nghiệm đang công khai: `/e2e-sp-mwslfvy3/`, `/e2e-sp-mwsla0j6/`. Có trong sitemap và trong nhóm Bộ xử lý hình ảnh. Trang chủ vì vậy đếm 539 sản phẩm thay vì 537.
2. Trang 404 không có đầu trang, chân trang và nút Zalo.
3. Lặp 2 tiêu đề H1: `/dich-vu/` và 5 trang chính sách. Tiêu đề SEO sai ở `/faq/` và trang tuyển dụng ("Giới Thiệu Về SKV Lighting").
4. Lỗi chính tả `/dich-vu/` ("khác hàng", "con mang đến"). Trang tải phụ kiện lặp tên hãng LEMASS, LEDMAN.
5. Liên kết sai dạng trong thân bài, dù vẫn tới đúng trang qua chuyển hướng: `/man-hinh-led/-ngoai-troi/`, `/man-hinh-led//`, `/den-san-khau/den-follow/`, …
6. Trang chủ: ô "Nhà hàng, tiệc cưới" trỏ về trang giải pháp chung. Ô "Thể thao" trỏ về một bài viết cũ. Mục "Kiến thức" dẫn tới trang Tài nguyên.
7. Trang công trình chi tiết dùng mẫu bài viết, chưa có ô thiết bị. Trang giải pháp chưa có nút liên hệ cuối nội dung.
8. Trang nhóm và Tin tức rất dài trên điện thoại (10.000–25.000 px). Cần rút gọn theo luật DESIGN.md.
9. Đã kiểm: 76 liên kết ở menu và chân trang, cùng 1.503 liên kết trên 21 trang chính: không có liên kết hỏng (404/410). Không trang nào tràn ngang ở 360–390 px. Bộ chụp tự động qua 30/30.
10. Còn mở về kỹ thuật: chạy Lighthouse và quét truy cập toàn site, các bước dựng máy chủ, GA4 vào GTM (cần quyền quản trị GTM).

## Phụ lục B. Nhật ký quyết định đã ghi lại

| Ngày | Người chốt | Nội dung |
|---|---|---|
| 19/11 | Người dùng | Duyệt các quyết định giữ hoặc chuyển URL cũ |
| 20/11 | Người dùng | Giữ tên sản phẩm như WordPress. Khớp theo sườn v5, sếp chốt thì chỉnh sau |
| 21/11 | Người dùng | Chưa xác nhận thì không hiện. Sales xác nhận tình trạng bán, kỹ thuật xác nhận thông số, đầu mối hãng xác nhận giấy |
| 21/11 | Sếp, qua người dùng | Trang sản phẩm, nhóm, tin, bài viết, form theo bố cục luxwave.vn. Tạm bỏ mã model và nhãn tình trạng bán. Form chỉ bắt buộc họ tên và số điện thoại. Giải pháp: Hội trường, Phòng họp, Trường học lên trước. Hãng chính: NovaStar, PixelHue, BOE |
| 21/11 | Người dùng | Bỏ số điện thoại ở đầu trang. Trang con nền sáng. Bỏ hãng Kystar |
| 22–23/11 | Người dùng | Chân trang kiểu Apple, nút Zalo nổi. Tin tức nằm trong mục Tài nguyên |
| 25/11 | Người dùng | Thương hiệu nằm trong menu Sản phẩm. Gỡ mọi nút số điện thoại. Đặt lại nút báo giá ở trang sản phẩm và trang nhóm |
| 26/11 | Người dùng | Trang chủ theo bản mẫu duyệt (video công trình). Trang sản phẩm theo mẫu H2. `/san-pham/` bỏ số cạnh tiêu đề nhóm. Bản điện thoại gọn. Bỏ "độc quyền BOE". Dòng "phân phối" hiện theo vai trò của hãng, ảnh giấy chỉ hiện khi đã xác minh |

Trong sườn v5, tab "Cần chốt" có 30 câu, cột "Sếp chọn" **vẫn còn trống**. Tài liệu chuyển web ghi giao diện trang chủ, các trang tổng và bài viết là "chưa chốt".

## Phụ lục C. Thông tin và câu cam kết đang hiện trên web, cần xác nhận

| Nội dung | Đang hiện ở đâu | Giữ? |
|---|---|---|
| Công ty Cổ phần Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia · MST 0108234451 | Chân trang, Liên hệ | ☐ |
| Trụ sở: Số 2, ngách 20, ngõ 77 Phố Lụa, Vạn Phúc, Hà Đông, Hà Nội | Chân trang, Liên hệ | ☐ |
| Văn phòng: Vinhomes Ocean Park 3, Hưng Yên | Chân trang | ☐ |
| Hotline / Zalo 0968 240 789 · số bàn 024 6686 3633 | Chân trang, Liên hệ, Báo giá | ☐ |
| Số 0902 163 816 | Chỉ ở Hướng dẫn mua hàng | ☐ |
| Email info@skv.lighting · nhận báo giá sales@skv.lighting | Chân trang, form | ☐ |
| "Thành lập 2018", "11 hãng" | Về SKV | ☐ |
| Ảnh và chức danh đội ngũ năm 2021 | Đội ngũ | ☐ |
| "Phân phối chính hãng NovaStar, BOE" | Trang chủ | ☐ |
| "MLED Technology ủy quyền phân phối chính thức và độc quyền tại Việt Nam" | Thương hiệu | ☐ |
| "Gửi lại trong ngày làm việc" | Trang chủ (khối cuối) | ☐ |
| "Cam kết sản phẩm chính hãng, bảo hành 12–24 tháng" | Chính sách bảo hành | ☐ |
| Nội dung giao hàng, thanh toán, bảo mật, hướng dẫn mua hàng (bản cũ) | 4 trang chính sách | ☐ |
