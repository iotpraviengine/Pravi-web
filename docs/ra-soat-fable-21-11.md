# Rà trải nghiệm các thay đổi 21/11 (menu B, "Chúng tôi là ai", URL gộp, trang quản trị)

Bản thử http://localhost:8080 (DB thử), trình duyệt trong app, xem ở 1440, 1280, 1140, 1024 và 390 px. Chỉ rà trải nghiệm, không đọc code.
Trang quản trị dùng tài khoản biên tập thử. Không lưu gì ở Điều hướng hay Giới thiệu SKV.

## Các mục

**F-01 · nên sửa · Trang con ở 390 px: menu không có Dịch vụ, Tin tức, Liên hệ, cũng không có Nhận báo giá**
- Chuyện gì xảy ra:
  - Ở `/lap-dat-man-hinh-led/`, đầu trang chỉ có logo, số điện thoại, Zalo và nút Menu. Nút "Nhận báo giá" bị ẩn.
  - Ngăn Menu có 42 liên kết: 17 hãng được bày hết, "Về SKV" nằm ở y≈1.900. Không có Dịch vụ, Tin tức, Liên hệ hay Nhận báo giá.
  - Nút báo giá duy nhất của trang nằm ở y≈15.900 (trang cao 17.900).
  - Trang chủ ở 390 px: hàng chip cuộn ngang, "Dự án" bị cắt, "Về SKV" nằm ngoài màn hình.
- Đề xuất:
  - Cuối ngăn Menu thêm một hàng nhỏ "Dịch vụ · Tin tức · Liên hệ", lấy từ danh sách "Mục chỉ ở chân trang", kèm nút Nhận báo giá.
  - Hoặc dùng thanh đáy cố định Gọi · Zalo · Báo giá.
  - Thu gọn danh sách hãng trong ngăn, ví dụ dùng `details` lồng nhau.

**F-02 · nên sửa · Trang chủ (desktop): Dịch vụ chỉ có ở hàng chân trang**
- Chuyện gì xảy ra:
  - Trang chủ dài 6.400 px. Trong thân trang không có liên kết nào tới `/dich-vu/`.
  - Tin tức còn có lối vào qua "Tất cả tin ›", Liên hệ có form ở trang chủ. Riêng khách cần lắp đặt, thuê hay sửa màn hình thì phải kéo xuống tận đáy.
  - Chân trang trang chủ chỉ là một hàng 9 liên kết ngang nhau. Nó thiếu liên kết chính sách và Zalo, nên khác chân trang của trang con.
- Đề xuất:
  - Trang chủ thêm một dòng hoặc khối nhỏ "Dịch vụ: lắp đặt · cho thuê · sửa chữa", hoặc dùng lại khối "Chúng tôi là ai".
  - Trang chủ dùng cùng chân trang với trang con.

**F-03 · nên sửa · Chân trang của trang con bị lặp**
- Chuyện gì xảy ra:
  - Có 6 cột (Sản phẩm, Giải pháp, Dịch vụ, Tài nguyên, Tin tức, Về SKV), ngay dưới là hàng 9 liên kết lặp lại gần hết các mục đó.
  - "Liên hệ" không có cột riêng, chỉ nằm trong hàng lặp.
  - Cột Tin tức chỉ có một mục "Hoạt động nội bộ".
- Đề xuất: bỏ hàng 9 liên kết. Thêm cột "Liên hệ" gồm hotline, Zalo, địa chỉ và liên kết `/lien-he/`.

**F-04 · nên sửa · Khối "Chúng tôi là ai": liên kết không theo ngữ cảnh trang**
- Chuyện gì xảy ra:
  - "Tư vấn, thi công lắp đặt" luôn trỏ tới `/lap-dat-man-hinh-led/`, kể cả ở `/den-san-khau/` và `/lap-dat-den-san-khau/`.
  - "Cho thuê, sửa chữa" chỉ trỏ tới trang cho thuê, không tới trang sửa chữa.
- Đề xuất: chọn liên kết theo nhóm (nhóm đèn và hiệu ứng → `/lap-dat-den-san-khau/`), hoặc cho cả hai mục trỏ về `/dich-vu/`.

**F-05 · nên sửa · `/dich-vu/` và các trang dịch vụ con: nội dung lặp**
- Chuyện gì xảy ra:
  - Ở `/dich-vu/`, 4 dịch vụ được kể 4 lần liền nhau: "Danh mục dịch vụ", đoạn mô tả cũ, "Trong mục này", rồi khối "Chúng tôi là ai".
  - Ở trang dịch vụ con, khối nằm ngay sau H2 cũ "SKV – Cung cấp dịch vụ … uy tín tại Việt Nam", nói lại cùng một ý.
- Đề xuất:
  - Ẩn khối ở `/dich-vu/` (trang tổng).
  - Ở trang dịch vụ con, chỉ giữ đoạn giới thiệu và "Đã thi công cho", bỏ 3 ô "chúng tôi làm gì".

**F-06 · nhỏ · Khối "Chúng tôi là ai": các câu khẳng định chưa có liên kết làm căn cứ**
- Chuyện gì xảy ra:
  - "Đã thi công cho Bộ Y tế · Học viện Quốc phòng · Bến xe Mỹ Đình" là chữ trơn, dù `/cong-trinh/` có bài về Học viện Quốc phòng và Bến xe Mỹ Đình.
  - "Nhập khẩu chính ngạch, có bảo hành" không dẫn tới chính sách nào.
  - Trong khối không có câu kiểu "hàng đầu". Câu như vậy chỉ có ở văn cũ của trang dịch vụ ("đẳng cấp hàng đầu trên toàn quốc"), nằm ngoài phạm vi 21/11.
- Đề xuất: tên khách liên kết tới bài công trình; "có bảo hành" liên kết tới `/chinh-sach-bao-hanh-doi-tra/`.

**F-07 · nên sửa · `/den-san-khau/` (đích của `/den-skylight/` và `/den-chop-led/`): trang 1 mở đầu bằng phụ kiện**
- Chuyện gì xảy ra:
  - Sản phẩm xếp theo ABC và gồm cả nhóm con "Bàn điều khiển & phụ kiện". Vì vậy 14 ô đầu là bàn điều khiển, bộ chia DMX, chân treo, cục đẩy, chưa có cây đèn nào.
  - Trang không có chip "đèn chớp". Tìm "skylight" ra 0 kết quả.
  - Khách cũ đi từ URL skylight hay đèn chớp sẽ thấy phụ kiện trước.
- Đề xuất: xếp đèn trước phụ kiện (hoặc xếp theo nhóm con), và thêm câu dẫn ngắn ở đầu trang. `/cong-trinh/` và `/thiet-bi-dieu-khien/` thì hợp với khách cũ.

**F-08 · nhỏ · Tên gọi chưa thống nhất**
- Chuyện gì xảy ra:
  - Menu ghi "Dự án", nhưng trang có H1 "Công trình đã thi công" và breadcrumb "Công trình".
  - Chân trang ghi "Hoạt động nội bộ", trang lại có H1 "Hoạt động doanh nghiệp".
  - Breadcrumb ghi "Dịch Vụ", "Lắp Đặt Màn Hình Led" (viết hoa từng chữ).
  - `/lien-he/` không có breadcrumb.
- Đề xuất: chọn một tên cho mỗi mục và viết hoa kiểu câu.

**F-09 · nhỏ · Đầu trang của trang con ở 1440 px: "Gọi0968 240 789" dính chữ**
- Chuyện gì xảy ra: chữ "Gọi " nằm trong khối riêng nên mất dấu cách cuối.
- Đề xuất: thêm khoảng cách giữa chữ "Gọi" và số.

**F-10 · nên sửa · Quản trị › Điều hướng: hàng thu gọn không cho biết là mục nào**
- Chuyện gì xảy ra:
  - Khi thu gọn, các hàng chỉ hiện "Mục menu 01…06", "Mục chân trang 01…03", nên muốn biết hàng nào là Sản phẩm hay Về SKV phải mở từng hàng.
  - Còn nhãn kỹ thuật "Bật/tắt block". Ô "Người sửa cuối" hiện "Chưa có tiêu đề - ID: 1".
  - Lời dẫn không nói rằng mục chân trang không hiện trong menu di động, và trang chủ chỉ hiện mục cấp 1, không có menu xổ.
  - Lời dẫn của hai danh sách thì dễ hiểu.
- Đề xuất: lấy "Chữ hiển thị" làm nhãn hàng, thêm một câu về nơi mỗi danh sách hiện ra, và cho "Người sửa cuối" hiện tên người.

**F-11 · nên sửa · Quản trị › Sản phẩm: tìm theo mã model không khớp khi gõ thiếu gạch**
- Chuyện gì xảy ra:
  - Gõ "DSK2000" hay "yr380" ra "Không có kết quả", dù có sản phẩm DJPOWER DSK-2000. Gõ có gạch ("YR-380") thì ra, nhưng là khớp theo tên.
  - Trong DB thử, 0/540 sản phẩm có Mã model, nên cột này toàn "<Không có Mã model>".
  - Câu báo trống "Hoặc là không có hoặc không có gì phù hợp…" khó hiểu.
- Đề xuất:
  - Khi tìm, bỏ gạch và khoảng trắng ở cả từ khóa lẫn tên và mã.
  - Ẩn cột Mã model cho tới khi có dữ liệu.
  - Viết lại câu báo trống, ví dụ "Không thấy sản phẩm nào. Thử gõ tên hoặc mã khác."

**F-12 · nhỏ · Quản trị: biên tập viên thấy những thao tác họ không có quyền làm, và một nhãn sai**
- Chuyện gì xảy ra:
  - Hộp xác nhận xóa có ô "Bỏ qua thùng rác và xóa vĩnh viễn". Trong Rác có nút Xóa, bấm thì báo "Bạn không có quyền thực hiện lệnh này".
  - Ô Đường dẫn có dấu * (bắt buộc), dù để trống vẫn được.
  - Ngày hiện kiểu "tháng 11 21 2026, 9:29 AM".
  - Giới thiệu SKV:
    - Lời dẫn ghi "Hiện ở cuối trang nhóm sản phẩm và trang dịch vụ", nhưng khối còn hiện ở trang hãng (`/novastar/`) và trang giải pháp (`/man-hinh-led-phong-hop/`).
    - Nhãn "Con số (Chờ sếp điền)" là ghi chú nội bộ.
    - "Người sửa cuối" là ô chọn "Chọn một giá trị", trông như phải điền.
- Đề xuất:
  - Ẩn các nút xóa hẳn với vai trò biên tập. Bỏ dấu * ở ô Đường dẫn.
  - Đổi ngày sang kiểu 21/11/2026 09:29.
  - Sửa lời dẫn của Giới thiệu SKV cho đủ các loại trang, và cho "Người sửa cuối" chỉ hiện chữ.

## Phần chạy tốt

- 4 URL gộp đều chuyển 301 một bước tới trang trả 200, có hay không có gạch chéo cuối đều được, giữ nguyên query (`?trang=2`, `?utm_source=`). `/du-an-thi-cong/` → `/cong-trinh/` và `/phu-kien-san-khau/` → `/thiet-bi-dieu-khien/` hợp với khách cũ.
- Menu B đúng thứ tự ở trang chủ và trang con: Sản phẩm · Thương hiệu · Giải pháp · Dự án · Tài nguyên · Về SKV + Nhận báo giá. Dịch vụ, Tin tức, Liên hệ có ở chân trang.
- Trang chủ ở 1024–1280 px không chật. Ở 1024 và 1140 px, menu xuống hàng hai dạng chip; ở 1280 px menu nằm một hàng, còn chừa khoảng trống. Không có cuộn ngang ở cỡ nào.
- Bàn phím:
  - Có liên kết "Bỏ qua tới nội dung chính" và viền focus 2 px.
  - Enter mở menu xổ. Esc đóng menu và đưa focus về nút. Tab ra khỏi menu thì menu tự đóng (lỗi S-06 cũ đã hết).
- Breadcrumb hợp lý dù mục không có ở đầu trang: Trang chủ › Dịch vụ › Lắp đặt…, Trang chủ › Tin tức › Hoạt động….
- Khối "Chúng tôi là ai": chữ ngắn, không có số liệu. Ở chính trang đích, mục tương ứng tự bỏ liên kết (ví dụ ở `/lap-dat-man-hinh-led/`).
- Quản trị:
  - Để trống đường dẫn rồi lưu nháp thì tự ra `den-thu-fable-21-11-xoa`. "Văn chưa duyệt" không tick sẵn.
  - Bản nháp hiện "Chưa xuất bản — dùng ↗ để xem bản nháp", và xem trước chạy được.
  - Trang đã xuất bản có "Trang công khai → Mở trang /djpower-dsk-2000/ ↗", mở trong tab mới.

## Dọn dẹp

Sản phẩm thử "Đèn thử Fable 21-11 (xóa)" (id 724, chưa từng xuất bản) đang nằm trong Rác. Biên tập viên không được xóa hẳn, nên cần quản trị viên xóa. Trong Rác còn nhiều bản thử cũ khác (Thử P3-xx, "Bộ điều khiển thử Fable …").

## Đã xử lý (Claude, 21/11)

| Mục | Xử lý |
|---|---|
| F-01 | Bảng Menu điện thoại: ngay dưới ô tìm có hàng Dịch vụ · Tin tức · Liên hệ (từ "Mục chỉ ở chân trang") + nút Nhận báo giá; danh sách dài (17 hãng) chỉ hiện 8 + "Xem tất cả"; mục con 2 cột |
| F-02 | Chân trang trang chủ thêm dòng Dịch vụ (4 dịch vụ), Tin tức và các trang chính sách |
| F-03 | Chân trang trang con: bỏ hàng 9 liên kết lặp, thêm cột Liên hệ (hotline, Zalo, email, Nhận báo giá) |
| F-04 | Hai mục "Tư vấn, thi công lắp đặt", "Cho thuê, sửa chữa" trỏ `/dich-vu/` |
| F-05 | Không hiện khối ở `/dich-vu/`; trang dịch vụ con dùng bản gọn (đoạn giới thiệu + khách tiêu biểu) |
| F-06 | Chưa làm: cần URL bài công trình cho từng tên khách (dữ liệu) |
| F-07 | Trang nhóm xếp theo thứ tự nhóm con trong sườn rồi theo tên (`nhomChinh.thuTu`): Đèn sân khấu mở đầu bằng đèn |
| F-08 | "Công trình" → "Dự án" (H1, breadcrumb, tiêu đề trang danh sách); "Hoạt động nội bộ" → "Hoạt động doanh nghiệp". Chưa đổi: tiêu đề viết hoa từng chữ của trang WordPress cũ (sửa trong CMS), breadcrumb `/lien-he/` |
| F-09 | "Gọi 0968…" có khoảng cách |
| F-10 | Hàng thu gọn hiện "Chữ hiển thị — đường dẫn"; "Bật/tắt block" → "Thu gọn / mở"; lời dẫn nói rõ danh sách hiện ở đâu. Chưa đổi: "Người sửa cuối" (biên tập không đọc được hồ sơ người khác theo thiết kế quyền) |
| F-11 | Ô tìm khớp khi gõ thiếu gạch/khoảng trắng (trường ẩn `timKiem`); ẩn cột Mã model; câu báo trống dễ hiểu |
| F-12 | Ẩn ô "Bỏ qua thùng rác và xóa vĩnh viễn"; ngày dạng 21/11/2026 09:29; lời dẫn Giới thiệu SKV đủ loại trang; bỏ "(Chờ sếp điền)". Còn: dấu * ở ô Đường dẫn (ô vẫn bắt buộc trong DB, lời dẫn ghi "để trống: tự tạo"); nút Xóa trong Rác báo thiếu quyền (xóa vĩnh viễn dùng khối riêng) |
