# Kết quả tập dượt bài đo nhân viên mới (Fable, 20/11/2026)

Người đo: AI (Opus 5.5) đóng vai nhân viên chưa từng dùng trang quản trị. Chỉ đọc `bai-do-nhan-vien-moi.md` và
`huong-dan-bien-tap.md`, không đọc mã. Bản thử `http://localhost:8080/admin`, tài khoản **biên tập viên thử**, khung trình
duyệt 800×600.

Sản phẩm thử: "Bộ xử lý thử Fable", `THU-FABLE-01`, Novastar, nhóm và nhóm chính "Bộ xử lý hình ảnh", ảnh có sẵn trong thư
viện, 3 dòng thông số nguồn "Catalog Novastar VC Series", trạng thái "Đã đối chiếu tài liệu hãng".

Ảnh chụp các chỗ vướng (ngoài repo):
`C:\Users\Admin\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_442464d7-5bd8-47b5-9436-3aedc819fced\anh-bai-do-fable\`

## Thời gian theo bước

| Bước | Bắt đầu | Kết thúc | AI mất | Người mới, ước tính | Ghi chú |
|---|---|---|---|---|---|
| 1. Đăng nhập | 22:24:30 | 22:24:53 | 0:23 | 0:45 | Trơn tru |
| 2. Kiểm trùng hãng + mã | 22:24:53 | 22:25:31 | 0:38 | 1:30–2:00 | Ô tìm chỉ tìm theo tên, phải dùng Bộ lọc (V4) |
| 3. Tạo sản phẩm | 22:25:31 | 22:26:43 | 1:12 | 3:00 | Nhóm chính nằm cuối trang, 3 nhóm tên gần giống nhau |
| 4. 3 dòng thông số | 22:26:43 | 22:27:37 | 0:54 | 3:00–4:00 | Rõ ràng, chỉ nhiều thao tác |
| 5. Lưu nháp → Xem trước → Xuất bản | 22:27:37 | 22:29:22 | 1:45 | 2:00, **hoặc kẹt** | Xem trước lỗi máy chủ khi Đường dẫn trống (V1), mất ~1 phút |
| 6. Mở trang công khai | 22:29:22 | 22:29:42 | 0:20 | 1:00–3:00 | Không có nút mở trang, phải đoán địa chỉ (V3) |
| **Tổng** | | | **5:12** | **≈ 11–14 phút** | |
| Dọn: đưa vào thùng rác | 22:29:42 | 22:31:38 | 1:56 | | Biên tập viên bị chặn; đã gửi đề nghị gỡ (V5) |

Trang công khai `/bo-xu-ly-thu-fable/` đạt đủ bước 6: tên, 3 dòng thông số, dòng "Theo tài liệu hãng: Catalog Novastar VC
Series." dưới bảng, nút **Nhận báo giá** (trỏ tới `/bao-gia/?sp=bo-xu-ly-thu-fable`).

## Chỗ vướng

| # | Mức | Nơi xảy ra | Chuyện gì | Đề xuất |
|---|---|---|---|---|
| V1 | **chặn** | Sửa sản phẩm → ô **Đường dẫn** (cuối trang) và nút xem trước | Ô có dấu `*` nhưng hướng dẫn không nhắc, không tự sinh từ tên. **Lưu bản nháp** vẫn qua khi ô trống. Bấm xem trước thì ra trang tiếng Anh "This page couldn't load", lặp lại 2 lần (ảnh 06). Bấm Reload thì mất tham số, báo "Đường dẫn xem trước thiếu loại nội dung hoặc mã" (ảnh 07), làm người dùng hiểu sai lỗi. Console: React error #441. Điền đường dẫn rồi lưu lại thì xem trước chạy (ảnh 08). | Tự sinh đường dẫn từ tên (hoặc bắt buộc ngay khi lưu nháp). Trang xem trước báo bằng tiếng Việt: "Chưa có Đường dẫn, điền ô Đường dẫn rồi lưu lại". Thêm vào hướng dẫn mục 1, bước 2: "điền **Đường dẫn** (chữ thường không dấu, ví dụ `novastar-h5`)". |
| V2 | **chậm** (lỗi lặng) | Ô tick **Văn chưa duyệt** (cuối trang) | Sản phẩm **mới tạo** cũng bị tick sẵn (ảnh 04). Mô tả ngắn đã gõ không hiện ở xem trước lẫn trang công khai. Hướng dẫn chỉ nhắc ô này ở mục 8 (văn WordPress cũ), nên người mới không bỏ tick. Bài đo không kiểm mô tả nên vẫn "đạt", nhưng thực tế mọi sản phẩm mới sẽ mất mô tả. | Mặc định bỏ tick với sản phẩm tạo mới, chỉ tick cho dữ liệu nhập. Nếu giữ thì thêm vào mục 1: "sản phẩm mới: bỏ tick **Văn chưa duyệt**". |
| V3 | **chậm** | Sau khi **Xuất bản tài liệu** | Không có nút "Xem trang" công khai. Menu `⋮` chỉ có Tạo mới / Tạo bản sao / Xóa / Ẩn tài liệu (ảnh 09). Hướng dẫn chỉ nói "trang có ngay một đường dẫn", không nói địa chỉ là gì. Phải đoán `/<đường dẫn>/`. | Thêm nút/ liên kết "Mở trang công khai" khi đã xuất bản. Hướng dẫn: "Địa chỉ trang = `https://<tên miền>/<Đường dẫn>/`". |
| V4 | **chậm** | Danh sách **Sản phẩm** → ô tìm "Tìm với Tên sản phẩm" | Hướng dẫn bảo tìm theo hãng + mã model, nhưng ô tìm chỉ tìm tên (ảnh 01). Phải mở **Bộ lọc → Thêm bộ lọc → Mã model → bằng**, người mới khó tự tìm. Cột Hãng của phần lớn sản phẩm cũ là "Chưa rõ hãng", nên lọc theo hãng không tin được. | Cho ô tìm tìm cả Mã model. Hoặc hướng dẫn ghi rõ: "Bộ lọc → Thêm bộ lọc → chọn Mã model → gõ mã". |
| V5 | **chậm** | Dọn dữ liệu: `⋮` → **Xóa** / **Ẩn tài liệu** | Biên tập viên không đưa được trang đã xuất bản vào rác, cũng không ngừng xuất bản được. Báo lỗi: "Biên tập viên chỉ được đề nghị gỡ trang đã xuất bản; quản trị viên duyệt và chọn trang đích" (ảnh 12). Báo lỗi rõ, đúng quy tắc 3. Nhưng hướng dẫn không nói phải bấm nút nào sau khi điền **Đề nghị gỡ trang**. Tôi đoán bấm **Xuất bản tài liệu** thì được: đề nghị hiện trên bảng điều khiển (ảnh 14). | Mục 10 thêm: "điền Lý do → bấm **Xuất bản tài liệu**". Nên có câu cho trường hợp "xuất bản nhầm / sản phẩm thử". |
| V6 | nhỏ | Hộp **Xác nhận xóa** | Biên tập viên vẫn thấy ô "Bỏ qua thùng rác và xóa vĩnh viễn" (ảnh 11), trong khi hướng dẫn nói chỉ quản trị viên được xóa vĩnh viễn. Chưa thử xem có bị chặn không. | Ẩn ô này với biên tập viên. |
| V7 | nhỏ | Xem trước | Nút xem trước chỉ là biểu tượng ↗, rê chuột không có chữ (ảnh 05). Hướng dẫn gọi là "nút **Xem trước**". | Thêm chữ "Xem trước" cạnh biểu tượng, hoặc sửa hướng dẫn: "biểu tượng ↗ bên trái nút Lưu bản nháp". |
| V8 | nhỏ | **Nhóm sản phẩm** / **Nhóm chính** | Gõ "xử lý" ra 3 lựa chọn: "Bộ xử lý hình ảnh", "… & điều khiển", "… Novastar" (ảnh 02). Không biết nhóm nào là cha, nhóm nào là con. | Hiện đường dẫn nhóm trong lựa chọn (ví dụ "Bộ xử lý hình ảnh & điều khiển › Bộ xử lý hình ảnh"). |
| V9 | nhỏ | **Nhóm chính** | Hướng dẫn ghi "ở thanh bên". Ở màn hình hẹp (≤ 800 px) thanh bên rơi xuống cuối trang, dưới Hỏi đáp. | Hướng dẫn: "ở thanh bên phải (màn hình nhỏ: cuối trang)". |
| V10 | nhỏ | **Ảnh (ảnh đầu là ảnh chính)** → **Chọn từ thư viện** | Hướng dẫn không nhắc bước chọn ảnh dù bài đo cần ảnh. Trong hộp thư viện, các dòng xen kẽ nền trắng, chữ mờ, khó đọc (ảnh 03). | Mục 1, bước 2 thêm: "**Ảnh** → Chọn từ thư viện (hoặc kéo thả tệp)". Sửa màu dòng xen kẽ trong hộp chọn ảnh. |
| V11 | nhỏ | Nhãn chung | "Xuất bản **tài liệu**" và "Ẩn **tài liệu**" (hộp xác nhận lại ghi "ngưng xuất bản") dễ lẫn với mục **Tài liệu** (PDF). Ngày hiện "tháng 11 20 2026, 10:27 PM". "Nội dung (HTML, …)" làm người không biết HTML ngại. Trong dòng thông số, ô "Nhóm" dễ hiểu nhầm là nhóm sản phẩm. Mã model không có dấu `*` dù bài đo bắt buộc. | Đổi thành "Xuất bản", "Ngừng xuất bản"; ngày dạng 20/11/2026 22:27; "Nhóm thông số (tùy chọn)"; cân nhắc bắt buộc Mã model. |

Phần chạy tốt: nhãn bảng thông số ("Chỉ hàng ĐÃ ĐỐI CHIẾU … mới hiện cho khách", "Chưa đối chiếu (ẩn với khách)"), chọn
nguồn tài liệu bằng gõ "nova", thông báo lưu/xuất bản, dải "Bản xem trước … Quay lại sửa", trang công khai đúng.

Chưa kiểm: xuất bản khi **Đường dẫn** trống thì bị từ chối hay tự sinh.

## Kết luận

- AI làm xong 6 bước trong **5 phút 12 giây**, trong đó gần 1 phút mất ở lỗi xem trước (V1). AI gõ, chọn gần như tức thì và
  đoán được địa chỉ trang. Một người mới thật cần khoảng **11–14 phút**.
- Với giao diện và hướng dẫn hiện tại, **người mới khó đạt < 10 phút**. V1 có thể làm họ kẹt hẳn ở bước 5: trang lỗi tiếng
  Anh, Reload thì báo sai lý do, hướng dẫn không nhắc ô Đường dẫn. V3 và V4 làm chậm thêm 2–4 phút.
- Nên sửa trước buổi đo thật: **V1, V2, V3, V4** (sửa nhãn hoặc thêm 3–4 dòng vào mục 1 của hướng dẫn), và thêm câu ở mục 10
  cho V5. Sửa xong thì ước tính người mới làm trong 7–9 phút.

## Đã sửa (Claude, 20/11)

- V1: Đường dẫn để trống tự tạo từ tên khi lưu (cả bản nháp); trang xem trước báo tiếng Việt nếu vẫn thiếu; hướng dẫn mục 1.
- V2: sản phẩm và nhóm tạo mới không tick sẵn **Văn chưa duyệt**; hệ thống tự tick khi văn có số liệu; hướng dẫn mục 1.
- V3: khối **Trang công khai → Mở trang /…/ ↗** ở thanh bên (đọc từ bảng Đường dẫn); hướng dẫn ghi địa chỉ trang.
- V4: ô tìm sản phẩm tìm cả **Mã model**; cột Mã model trong danh sách.
- V5: hướng dẫn mục 10 ghi bấm **Xuất bản tài liệu** để gửi đề nghị gỡ, trường hợp xuất bản nhầm / sản phẩm thử.
- V6–V11 chưa sửa.

## Dữ liệu thử còn lại

Sản phẩm `/bo-xu-ly-thu-fable/` (Bộ xử lý thử Fable, id 666) **vẫn đang xuất bản**: tài khoản biên tập viên không đưa được
vào thùng rác. Đã gửi **Đề nghị gỡ trang** (lý do "sản phẩm thử… xin đưa vào thùng rác"). Đề nghị hiện ở khối "Đề nghị gỡ
đang chờ (1)" trên bảng điều khiển. Quản trị viên cần duyệt gỡ và đưa vào rác. Không dùng tài khoản quản trị.
→ Claude đã gỡ bằng tài khoản quản trị thử (gộp 301 về `/bo-xu-ly-hinh-anh/`, vào thùng rác).
