# Hướng dẫn biên tập web SKV

Dành cho biên tập viên và quản trị viên. Viết theo 12 luồng trong `Workflow-van-hanh-web-SKV.pdf` (sườn web SKV mới,
20/11/2026). Phần ghi **(chờ chốt)** đang làm theo đề xuất của sườn, có thể đổi sau buổi sếp chốt.

Đăng nhập: `https://<tên miền>/admin`. Hai vai: **biên tập viên** (soạn, sửa, xuất bản, đề nghị gỡ, cập nhật yêu cầu báo
giá) và **quản trị viên** (thêm: duyệt gỡ, chuyển hướng, xuất danh sách báo giá, người dùng, cấu hình).

Ba quy tắc chung:

1. **Chưa xác minh thì không hiện.** Thông số, nhãn còn bán, giấy hãng, câu hỏi đáp đều cần người xác nhận (sales, kỹ
   thuật, đầu mối hãng). Họ không cần tài khoản: họ xác nhận, bạn ghi lại tên, ngày, căn cứ.
2. **Sửa phần đã xác minh thì xác minh lại.** Hệ thống tự xóa ngày xác minh khi bạn sửa phần đó mà không ghi ngày mới.
3. **Không xóa trang đang có người vào.** Muốn gỡ: đề nghị gỡ, quản trị viên duyệt và chọn trang thay thế.

![Bảng điều khiển](anh-huong-dan/01-bang-dieu-khien.jpg)

## 1. Đăng hoặc sửa sản phẩm

![Thêm sản phẩm](anh-huong-dan/02-them-san-pham.jpg)

1. **Nội dung → Sản phẩm.** Trước tiên gõ **mã model** (hoặc tên) vào ô tìm ở đầu danh sách xem đã có chưa (tránh trùng),
   rồi bấm **Tạo mới**.
2. Điền **Tên sản phẩm** (tên đầy đủ theo hãng), **Mã model**, **Hãng**, **Nhóm sản phẩm** (có thể nhiều nhóm) và **Nhóm
   chính** ở thanh bên phải — màn hình nhỏ thì ở cuối trang (nhóm loại thiết bị nhỏ nhất, ví dụ "Module LED" — dùng cho
   đường dẫn vị trí). **Ảnh** → *Chọn từ thư viện* (hoặc kéo thả tệp).
   **Đường dẫn** (thanh bên): để trống thì hệ thống tự tạo từ tên khi lưu (ví dụ "Bộ xử lý H5" → `bo-xu-ly-h5`); muốn khác
   thì gõ chữ thường không dấu, gạch ngang.
3. **Mô tả, nội dung không ghi thông số.** Số liệu (công suất, độ phân giải…) đưa vào **Bảng thông số**, mỗi dòng chọn
   **nguồn**: tài liệu hãng (PDF đã đối soát) hoặc đường dẫn trên trang hãng. Dòng chưa đối chiếu không hiện cho khách,
   trang ghi "chưa có tài liệu hãng".
   Mô tả không có số liệu thì hiện ngay khi xuất bản. Có chữ số (kể cả mã model): lúc tạo mới, hệ thống tự tick **Văn chưa
   duyệt** (thanh bên) và giấu mô tả — kiểm lại, bỏ số liệu không nguồn rồi bỏ tick (xem mục 8); lúc sửa, hệ thống báo con số
   còn sót và chưa cho lưu.
4. Bấm **Lưu bản nháp**, rồi **Xem trước**: biểu tượng **↗** cạnh nút *Lưu bản nháp*, mở trang `/xem-truoc/…` (chỉ nhân viên
   xem được).
5. **Xuất bản.** Trang có ngay địa chỉ `https://<tên miền>/<Đường dẫn>/`, hiện ở nhóm, menu, tìm kiếm (tìm kiếm
   cập nhật trong ≤ 1 phút). Mở nhanh: thanh bên, khối **Trang công khai → Mở trang /…/ ↗**.

**Tình trạng kinh doanh (đã chốt 21/11):** mặc định "Chưa xác minh" — trang không hiện nhãn bán. Khi sales xác nhận: chọn "Còn
bán" hoặc "Ngừng bán" (kèm **Sản phẩm thay thế**), rồi ghi nhóm **Xác minh** ở thanh bên (người, vai trò, ngày, căn cứ).
Trang khi đó hiện nhãn và dòng "Đối chiếu · Cập nhật". Đổi mã model / tình trạng / model thay thế mà không ghi ngày mới →
xác minh bị xóa, nhãn ẩn cho tới khi xác minh lại.

![Sửa sản phẩm](anh-huong-dan/03-sua-san-pham.jpg)

## 2. Thêm hãng, cập nhật giấy chứng nhận (đã chốt 21/11; chờ danh sách hãng và ảnh giấy)

![Thương hiệu](anh-huong-dan/07-thuong-hieu.jpg)

1. **Nội dung → Thương hiệu (đối tác).** Làm trang hãng trước, rồi mới đến sản phẩm của hãng.
2. Nhóm **Hồ sơ phân phối**: trạng thái (chưa xác minh / đang chờ giấy / phân phối chính thức có giấy / chỉ bán lại), đơn vị
   cấp, phạm vi, hiệu lực từ – đến, **ảnh bản gốc giấy chứng nhận**.
3. Đầu mối hãng xác nhận → ghi nhóm **Xác minh**. Chỉ khi "có giấy" + đã xác minh + còn hiệu lực, trang hãng hiện khối
   "Phân phối chính hãng" kèm ảnh giấy, và trang sản phẩm của hãng hiện dòng "Phân phối chính hãng". Giấy hết hạn → tự ẩn.

## 3. Viết bài, bài so sánh

1. **Nội dung → Bài viết.** Chọn **Loại bài** (tin sản phẩm, tin đối ngoại, sự kiện, nội bộ, kiến thức, so sánh, dự án) và
   **Mục hiển thị chính** (nơi bài hiện chính; các chuyên mục khác chỉ dẫn link về).
2. Đầu bài 2–3 câu tóm tắt. Viết cho người đọc trôi chảy, không nhồi từ khóa. Gắn **Sản phẩm liên quan**.
3. Điền **Người viết**, **Kỹ thuật duyệt**, **Ngày cập nhật nội dung** (khác ngày lưu): hiện dưới tiêu đề và trong dữ liệu
   cho Google.

## 4. Hỏi đáp (FAQ) (đã chốt 21/11)

![Hỏi đáp](anh-huong-dan/08-hoi-dap.jpg)

Có ở sản phẩm, nhóm, bài, trang, công trình, hãng. **Thêm: Câu hỏi** → câu hỏi + câu trả lời (lấy từ câu khách hỏi thật qua
điện thoại, Zalo). Sales duyệt câu thương mại, kỹ thuật duyệt câu kỹ thuật → tick **Đã xác minh**, điền người + ngày. Chỉ câu
đã xác minh hiện trên web. Sửa câu đã xác minh mà không ghi ngày mới → câu đó tự bỏ xác minh.

## 5. Đăng dự án

![Đăng công trình](anh-huong-dan/06-dang-cong-trinh.jpg)

1. **Nội dung → Công trình.** Nhận ảnh, hồ sơ bàn giao từ đội dự án.
2. Gắn **Sản phẩm đã dùng** (đúng model đã lắp). Nếu đã có bài dự án cũ, chọn **Bài viết dự án** — trang dự án dùng đường dẫn
   bài đó.
3. Kỹ thuật xác nhận cấu hình thực tế; đầu mối dự án xác nhận khách cho phép công bố → ghi **Xác minh** (đã chốt 21/11). Chưa xác minh thì trang dự án ẩn cấu hình và model đã lắp.
4. Xuất bản: trang của từng model tự hiện khối "Dự án đã dùng".

## 6. Tài liệu, phần mềm, firmware

**Nội dung → Tài liệu.** Lấy tệp từ nguồn chính thức của hãng; kỹ thuật duyệt phiên bản, ngày, model áp dụng → ghi
**Xác minh**. 53 PDF cũ giữ nguyên đường dẫn. Trang HTML riêng cho từng PDF, trang phần mềm/firmware: chưa làm (chờ chốt,
T114).

## 7. Khoảng giá trên trang giải pháp (chờ chốt)

Chưa có trường khoảng giá: sếp quyết có công bố hay không. Không công bố thì khối giá không hiện.

## 8. Duyệt văn WordPress cũ

Sản phẩm, nhóm nhập từ WordPress có văn chứa số liệu được đánh dấu **Văn chưa duyệt** (thanh bên): khách chỉ thấy tóm tắt đã
làm sạch và mô tả tìm kiếm tự sinh. Duyệt: bỏ số liệu không nguồn khỏi mô tả, chuyển số liệu có nguồn sang Bảng thông số, bỏ
tick **Văn chưa duyệt** rồi xuất bản. Còn số liệu thì hệ thống từ chối bỏ tick và nói rõ con số nào.

## 9. Yêu cầu báo giá

![Yêu cầu báo giá](anh-huong-dan/04-yeu-cau-bao-gia.jpg)

Khách gửi từ `/bao-gia/` (từ trang sản phẩm: điền sẵn model, hỏi số lượng; từ trang giải pháp, dịch vụ: hỏi diện tích, môi
trường, khu vực, tiến độ) hoặc trang chủ, Liên hệ. Hệ thống lưu trước, báo khách "đã nhận", gửi email cho sales (lỗi thì tự
gửi lại). **Khách hàng → Yêu cầu báo giá:** đổi **Trạng thái** Mới → Đã gọi → Đang báo giá → Xong (hoặc Rác nếu spam), ghi
**Ghi chú xử lý**. Chỉ quản trị viên **Xuất CSV** (mỗi lần xuất có nhật ký).

## 10. Đổi đường dẫn, gỡ trang

- **Đổi đường dẫn** trang đã xuất bản: sửa ô **Đường dẫn** → địa chỉ cũ tự chuyển thẳng (301 một bước) tới địa chỉ mới.
- **Đề nghị gỡ** (biên tập viên): nhóm **Đề nghị gỡ trang** → lý do + trang thay thế gợi ý → bấm **Xuất bản** để
  gửi. Trang vẫn mở. Đề nghị hiện ở khối "Đề nghị gỡ đang chờ" trên bảng điều khiển. Biên tập viên không tự đưa trang đã
  xuất bản vào thùng rác được (hệ thống báo lỗi) — kể cả khi **xuất bản nhầm hay sản phẩm thử**: gửi đề nghị gỡ, ghi rõ lý
  do, quản trị viên gỡ. Bản nháp chưa từng xuất bản thì tự xóa được (⋮ → Xóa).
- **Duyệt gỡ** (quản trị viên): mở trang → **Cách gỡ**: "Gộp vào trang tương đương" (điền **Trang đích**, chuyển 301) hoặc
  "Gỡ hẳn" (trả 410 khi không có trang thay thế — chờ chốt; bị chặn nếu còn chuyển hướng trỏ vào) → đưa vào thùng rác.
  **Từ chối:** xóa trống ô Lý do.
- **Khôi phục** từ thùng rác: trang sống lại đúng địa chỉ cũ (biên tập viên chỉ khôi phục được mục mình gỡ, chưa xuất bản).
- **Xóa vĩnh viễn** (quản trị viên): mở mục trong **Rác** → khối **Xóa vĩnh viễn…** ở thanh bên → gõ lại đường dẫn → xác
  nhận. Bị chặn nếu còn nội dung khác liên kết tới. Không khôi phục được; có nhật ký.

## 11. Menu và chân trang

![Menu](anh-huong-dan/05-menu-dieu-huong.jpg)

**Cấu hình trang → Điều hướng (menu).** Hai danh sách: **Menu đầu trang** (dùng cho cả trang chủ và trang con) và **Mục chỉ ở chân trang** (đã chốt phương án B: Dịch vụ, Tin tức, Liên hệ). Mục cấp 1, menu con nhập tay hoặc **tự động** (Sản phẩm: nhóm lớn → nhóm nhỏ;
Giải pháp: nhóm ứng dụng; Thương hiệu: nhóm hãng). Chỉ nhận đường dẫn trong web đang có; trang bị gỡ thì mục tự ẩn.
**Chân trang: chính sách** — các trang chính sách. **Cấu hình trang → Giới thiệu SKV (Chúng tôi là ai)**: khối ở cuối trang nhóm sản phẩm và trang dịch vụ (đoạn giới thiệu, việc SKV làm, khách tiêu biểu, con số). Chỉ điền con số đã xác nhận; ô trống thì không hiện. Trang tổng mục (Dịch vụ, Về SKV…) liệt kê đúng menu con của mục đó.

## 12. Rà định kỳ hằng quý (chờ chốt người phụ trách)

Giấy chứng nhận sắp hết hạn (đầu mối hãng), firmware mới (kỹ thuật), model ngừng bán và khoảng giá (sales), FAQ còn đúng
không (sales, kỹ thuật), trang lỗi và lượt nhấp giảm (quản trị viên). Ngoài lịch: cập nhật ngay khi giấy hết hiệu lực, hãng
thu hồi firmware hoặc sales báo ngừng bán.

## 13. Tài khoản cho AI (quản trị viên)

Dùng khi một công cụ AI (viết bài, viết mô tả sản phẩm…) cần nhập nội dung vào web. **Không đưa mật khẩu người thật cho AI.**

1. **Hệ thống → Người dùng → Tạo mới**: email riêng (ví dụ `ai-viet-bai@skv.lighting`), mật khẩu ngẫu nhiên dài (không ai cần
   dùng), **Vai trò: AI biên tập**. Mỗi công cụ AI một tài khoản.
2. Tick **Kích hoạt API Key** → hệ thống sinh khóa (nút **Tạo API Key mới** để đổi khóa, khóa cũ mất hiệu lực). Chép khóa vào cấu hình của công cụ AI (tệp `.env` của công cụ), **không gửi qua
   chat, email**. Công cụ gửi kèm mỗi yêu cầu: `Authorization: nguoi-dung API-Key <khóa>`.
3. AI biên tập **chỉ soạn nháp** (mọi lần lưu phải kèm `?draft=true`) ở Sản phẩm, Nhóm sản phẩm, Bài viết, và tải ảnh lên. AI
   **không** xuất bản, không đưa vào thùng rác, không đề nghị gỡ, không ghi phần xác minh (nhóm Xác minh, tình trạng bán, kỹ
   thuật duyệt, câu hỏi đáp đã xác minh, thông số "đã đối chiếu"), không bỏ tick **Văn chưa duyệt**, không đọc yêu cầu báo giá,
   người dùng khác, menu, cấu hình, không vào trang quản trị. Máy chủ từ chối mọi yêu cầu vượt quyền.
4. Bản nháp AI soạn hiện trong danh sách như bản nháp thường, lịch sử phiên bản ghi người sửa là tài khoản AI. Biên tập viên
   xem trước, sửa, rồi bấm **Xuất bản**.
5. Lộ khóa hoặc thôi dùng công cụ: mở tài khoản AI → bỏ tick **Kích hoạt API Key** (khóa mất hiệu lực ngay) hoặc xóa tài khoản.
