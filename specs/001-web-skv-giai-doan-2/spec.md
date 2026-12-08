# Feature Specification: Web SKV giai đoạn 2 — thay website skv.lighting bằng bản mới

**Feature Branch**: `001-web-skv-giai-doan-2`

**Created**: 2026-11-19

**Status**: Draft

**Input**: User description: "Đem dự án làm web SKV giai đoạn 2 vào thư mục đó chạy" — dựng website mới cho
SKV Lighting thay cho bản WordPress hiện tại, lấy dự án Next.js tháng 10 (`skv-website`) làm nền, trang chủ theo
bản "từng cảnh" đã duyệt, giữ toàn bộ nội dung còn giá trị sau đợt dọn dẹp 16–17/11.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Khách từ Google vào đúng trang sản phẩm cũ (Priority: P1)

Một kỹ sư hội trường tìm "NovaStar H5" trên Google, bấm vào kết quả cũ của skv.lighting. Họ thấy ngay trang
sản phẩm mới ở đúng địa chỉ đó: ảnh thật, thông số theo tài liệu hãng, catalog PDF tải được, nút gọi, Zalo và
nhận báo giá.

**Why this priority**: sản phẩm và bài viết mang về hơn 60 nghìn lượt nhấp trong 16 tháng; mất đường dẫn cũ là mất
nguồn khách lớn nhất của SKV.

**Independent Test**: lấy danh sách URL sản phẩm đang có lượt nhấp từ Search Console, mở từng URL trên site mới:
tất cả mở được trang sản phẩm đúng, không trang nào báo lỗi.

**Acceptance Scenarios**:

1. **Given** sản phẩm còn bán có URL cũ `/novastar-h5/`, **When** khách mở URL đó, **Then** trang sản phẩm H5 hiện
   ra ở chính địa chỉ đó, có tên, ảnh, thông số, nguồn tài liệu hãng và nút liên hệ.
2. **Given** sản phẩm thuộc danh sách 23 mẫu ngừng bán trong báo cáo dọn dẹp v2 (ví dụ Kystar), **When** khách mở
   URL cũ, **Then** trình duyệt được chuyển hẳn (301) sang trang thay thế gần nghĩa nhất đã được duyệt.
3. **Given** một sản phẩm chuyển sang "Ngừng bán" sau khi site mới chạy, **When** khách mở URL của nó, **Then** trang
   vẫn mở, có nhãn "Đã ngừng kinh doanh" và gợi ý sản phẩm thay thế; chỉ chuyển 301 khi quản trị viên duyệt gỡ hẳn.
4. **Given** sản phẩm chưa có tài liệu hãng cho một thông số, **When** khách xem bảng thông số, **Then** ô đó ghi
   "chưa có tài liệu hãng" thay vì một con số không có nguồn.

---

### User Story 2 - Khách mới hiểu SKV trong 5–10 giây và liên hệ được ngay (Priority: P1)

Một chủ đầu tư mở trang chủ trên điện thoại. Trong vài giây họ biết SKV cung cấp gì (màn LED, đèn sân khấu, bộ xử
lý hình ảnh, thiết bị hiệu ứng), đã làm công trình nào, là nhà phân phối của hãng nào, và bấm gọi hoặc nhắn Zalo
hoặc gửi yêu cầu báo giá.

**Why this priority**: trang chủ là nơi khách đánh giá năng lực; bản "từng cảnh" đã được duyệt sau 3 lượt chấm
(24/32 điểm thiết kế).

**Independent Test**: mở trang chủ trên máy tính và điện thoại, làm theo 4 câu hỏi "SKV bán gì / đủ năng lực không /
đã làm gì / liên hệ thế nào" và gửi thử một yêu cầu báo giá.

**Acceptance Scenarios**:

1. **Given** khách ở bất kỳ trang nào trên điện thoại, **When** họ muốn liên hệ, **Then** nút gọi và Zalo bấm được
   trong tối đa 2 lần chạm.
2. **Given** khách điền số điện thoại hợp lệ (di động 10 số hoặc máy bàn 11 số), **When** gửi form báo giá,
   **Then** SKV nhận được yêu cầu kèm loại công trình, diện tích, thời gian cần, và khách thấy lời xác nhận.
3. ~~**Given** trình xem chặn JavaScript, **When** mở trang chủ, **Then** chữ, ảnh và cách liên hệ vẫn hiện đủ.~~
   *Không áp dụng từ 21/11 (hiến pháp 2.0.0 bỏ yêu cầu chạy khi tắt JavaScript).*

---

### User Story 3 - Khách đọc bài viết và công trình ở địa chỉ cũ (Priority: P2)

Khách vào một bài hướng dẫn hoặc bài dự án cũ từ Google hoặc từ một AI trả lời câu hỏi; bài hiện ở đúng địa chỉ cũ,
giữ nguyên nội dung, ảnh, tệp đính kèm, và có liên kết sang sản phẩm liên quan.

**Why this priority**: 522 bài được giữ sau dọn dẹp (518 "Giữ" + 4 "Cập nhật"); bài dự án là bằng chứng năng lực, được cả Google và các AI đọc.

**Independent Test**: mở danh sách bài "Giữ" và "Cập nhật" trong báo cáo dọn dẹp v2 trên site mới; mọi bài mở đúng
địa chỉ, mọi catalog PDF tải được.

**Acceptance Scenarios**:

1. **Given** bài viết được giữ, **When** mở URL cũ, **Then** bài hiện đúng tiêu đề, nội dung, ảnh và ngày đăng.
2. **Given** bài đã gộp vào bài khác, **When** mở URL cũ, **Then** được chuyển 301 sang bài đích.
3. **Given** bài có catalog PDF, **When** khách bấm tải, **Then** tệp tải được từ đúng đường dẫn cũ.

---

### User Story 4 - Nhân viên SKV tự cập nhật nội dung (Priority: P2)

Một nhân viên kinh doanh hoặc marketing đăng nhập trang quản trị, thêm một sản phẩm mới (tên, nhóm, hãng, ảnh, thông
số kèm nguồn, catalog), sửa giá trị trên trang chủ còn "Chờ sếp điền", hoặc đăng một tin công trình mới, rồi xuất bản
mà không cần người lập trình.

**Why this priority**: không tự cập nhật được thì nội dung sẽ cũ dần, và mọi thay đổi phải chờ người lập trình.

**Independent Test**: một nhân viên chưa từng dùng trang quản trị tự thêm một sản phẩm và một tin công trình theo
hướng dẫn ngắn, kết quả hiện đúng trên site.

**Acceptance Scenarios**:

1. **Given** nhân viên có tài khoản biên tập, **When** thêm sản phẩm mới và bấm xuất bản, **Then** sản phẩm hiện
   trong nhóm đúng và trang chi tiết có địa chỉ riêng.
2. **Given** nhân viên đổi địa chỉ (slug) của một trang đã xuất bản, **When** lưu, **Then** địa chỉ cũ tự chuyển 301
   sang địa chỉ mới.
3. **Given** biên tập viên muốn gỡ một trang đã xuất bản, **When** bấm "Đề nghị gỡ", **Then** trang vẫn mở cho tới khi
   quản trị viên duyệt và chọn trang đích; sau khi duyệt, trang vào thùng rác và địa chỉ cũ chuyển 301 một bước tới đích.
4. **Given** nhân viên không có quyền quản trị, **When** họ cố xóa hẳn nội dung, **Then** không làm được; chỉ quản trị
   viên xóa vĩnh viễn từ thùng rác, sau hộp xác nhận hai bước, và thao tác được ghi nhật ký.

---

### User Story 5 - Khách lọc sản phẩm theo nhóm, hãng và bước điểm ảnh (Priority: P3)

Khách vào trang sản phẩm màn LED, lọc theo trong nhà / ngoài trời, theo hãng (BOE, LedMan, Muxwave…) và theo bước
điểm ảnh để thu hẹp danh sách. (So sánh nhiều mẫu cạnh nhau không thuộc giai đoạn 2.)

**Why this priority**: giúp khách tự chọn, nhưng khách vẫn có thể gọi tư vấn nên xếp sau.

**Independent Test**: chọn bộ lọc "ngoài trời + P2.5–P4" và nhận đúng danh sách sản phẩm thỏa điều kiện.

**Acceptance Scenarios**:

1. **Given** nhóm màn LED có nhiều sản phẩm, **When** khách chọn hãng và khoảng P, **Then** chỉ còn sản phẩm khớp,
   số lượng hiển thị đúng.

---

### Edge Cases

- URL cũ có dấu tiếng Việt đã mã hóa, chữ hoa, thiếu hoặc thừa dấu "/" cuối, có tham số theo dõi (utm…) vẫn phải
  mở đúng trang hoặc đúng đích 301.
- Hai mục cũ cùng gộp vào một đích, hoặc đích 301 lại bị gỡ sau này: không được tạo chuỗi chuyển hướng nhiều bước
  hay vòng lặp.
- Danh mục rỗng nhưng còn lượt nhấp (Đèn Skylight, Đèn Tạo Hiệu Ứng) chuyển 301 về Đèn Sân Khấu.
- Sản phẩm thiếu ảnh lớn (ảnh cũ chỉ 800 px): hiện ảnh tốt nhất đang có, không phóng to làm vỡ ảnh.
- Form báo giá bị gửi rác hàng loạt; email thông báo gửi thất bại: yêu cầu không được mất.
- Khách mở trang trên máy yếu hoặc tắt chuyển động: hiệu ứng (video, 3D) tự chuyển sang ảnh tĩnh.
- Trang không tồn tại thật sự: trang 404 gợi ý tìm kiếm, nhóm sản phẩm và số hotline.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống MUST phục vụ mọi bài viết, sản phẩm, danh mục và tệp được giữ lại ở đúng đường dẫn cũ (giữ dấu
  "/" cuối như WordPress), trả đúng nội dung của mục đó; 53 catalog PDF và mọi ảnh được nội dung tham chiếu MUST có ở
  đúng đường dẫn `/wp-content/uploads/...` cũ, cùng nội dung tệp.
- **FR-002**: Hệ thống MUST chuyển hướng 301 mọi mục đã duyệt "Gỡ + 301" hoặc "Gộp" tới đích đã duyệt, một bước,
  không vòng lặp; danh sách chuyển hướng MUST quản lý được trong trang quản trị.
- **FR-003**: Mỗi sản phẩm MUST có trang chi tiết riêng gồm tên, mã, hãng, nhóm, ảnh, bảng thông số, nguồn tài liệu
  hãng cho thông số, catalog tải được, sản phẩm liên quan và các nút liên hệ.
- **FR-004**: Thông số không có tài liệu hãng MUST hiển thị "chưa có tài liệu hãng". Quy tắc này áp cho mọi nơi thông
  số có thể hiện ra: bảng thông số, mô tả, tab nội dung nhập từ WordPress, bộ lọc, dữ liệu cấu trúc (JSON-LD).
- **FR-005**: Trang chủ MUST theo bố cục bản "từng cảnh" đã duyệt, kể cả các ô "Chờ sếp điền" cho tới khi có số thật.
- **FR-006**: Mọi trang MUST có nút gọi 0968 240 789 và Zalo bấm được trên điện thoại.
- **FR-007**: Form báo giá MUST nhận số di động 10 số hoặc máy bàn 11 số, loại công trình, diện tích (chỉ số),
  thời gian cần; báo lỗi rõ cách nhập; chống gửi rác; lưu lại mọi yêu cầu và gửi thông báo cho SKV.
- **FR-008**: ~~Nội dung chính của mọi trang MUST hiện đủ khi JavaScript bị chặn.~~ *Không áp dụng từ 21/11 (người dùng bỏ nguyên tắc, hiến pháp 2.0.0).*
- **FR-009**: Nhân viên MUST thêm, sửa, ẩn, xuất bản sản phẩm, bài viết, công trình, đối tác qua trang quản trị
  không cần sửa code; đổi địa chỉ một trang đã xuất bản MUST tự tạo 301 một bước từ địa chỉ cũ (hiến pháp I, sau phát hành).
- **FR-010**: Xóa nội dung MUST đưa vào thùng rác, khôi phục được. Gỡ một trang đã xuất bản: biên tập viên đề nghị,
  quản trị viên duyệt và chọn trang đích, hệ thống tạo 301 từ địa chỉ của nó (không để địa chỉ cũ thành 404). Chỉ quản
  trị viên xóa vĩnh viễn, có xác nhận hai bước và ghi nhật ký. Quy tắc áp như nhau ở giao diện quản trị và API.
- **FR-011**: Hệ thống MUST chuyển toàn bộ dữ liệu được giữ từ WordPress (bài, sản phẩm, danh mục, ảnh, PDF,
  ngày đăng, tiêu đề và mô tả SEO) sang site mới và báo cáo số lượng đã chuyển so với báo cáo dọn dẹp v2.
  Phạm vi: chuyển hết một lần (522 bài: 518 "Giữ" + 4 "Cập nhật", và toàn bộ sản phẩm còn bán), sau đó tắt WordPress; không phục vụ
  khách từ hai hệ thống cùng lúc. Được phép có môi trường thử chặn index chạy cạnh WordPress trước ngày chuyển, và
  giữ WordPress ở chế độ chỉ đọc (không công khai) vài tuần sau ngày chuyển để quay lại nếu cần.
- **FR-012**: Hệ thống MUST tạo sơ đồ trang (sitemap) và dữ liệu cấu trúc cho sản phẩm, bài viết, doanh nghiệp.
- **FR-013**: Trang sản phẩm MUST lọc được theo nhóm, hãng, trong nhà/ngoài trời và khoảng bước điểm ảnh.
- **FR-014**: Hệ thống MUST có tìm kiếm toàn site theo tên sản phẩm, mã và tiêu đề bài.
- **FR-015**: Tài khoản quản trị MUST có 2 vai, chi tiết theo ma trận quyền duy nhất ở
  [contracts/quyen-quan-tri.md](contracts/quyen-quan-tri.md): quản trị viên và biên tập viên.
- **FR-016**: Giai đoạn 2 chỉ làm tiếng Việt đầy đủ; bản tiếng Anh và tiếng Trung (đang có trong dự án tháng 10)
  được tắt và để giai đoạn sau. Đường dẫn tiếng Anh/Trung của bản tháng 10 chưa từng chạy công khai nên không cần 301.

- **FR-017** (bổ sung 20/11): Mọi trang MUST có điều hướng tới các trang con chính. Trang con có thanh menu dùng
  chung theo cấu trúc menu chính của web WordPress (Sản phẩm, Dịch vụ, Giải pháp, Công trình, Tin tức, Về SKV,
  Liên hệ). Trên điện thoại menu mở bằng một nút. Menu MUST dùng được bằng bàn phím (yêu cầu chạy khi tắt JavaScript bỏ từ 21/11).
  Trang chủ giữ giao diện đã duyệt, nhưng các mục trên thanh trên cùng trỏ tới trang thật, không cuộn trong trang.
  Menu sửa được trong trang quản trị, và chỉ nhận đường dẫn đang sống. `/san-pham/` có danh sách nhóm sản phẩm
  ngay từ bây giờ; bộ lọc (FR-013) làm sau.

- **FR-018** (bổ sung 20/11): Cấu trúc web MUST khớp sườn web SKV mới bản 5 (`Thiết kế web SKV/hop-dinh-huong-20-11/
  Suon-web-SKV-moi-v5.xlsx`, trình sếp 21/11). Câu còn để ngỏ trong sườn đi theo phương án A (khung bấm thử cũng theo A);
  sếp chốt khác thì sửa lại. Gồm:
  - Đầu trang: logo, menu cấp 1 (Sản phẩm · Giải pháp · Dịch vụ · Dự án · Thương hiệu · Tài nguyên · Tin tức · Về SKV ·
    Liên hệ), ô tìm kiếm, hotline, nút Nhận báo giá. Chân trang: thông tin công ty, cột Sản phẩm, Giải pháp, Tài nguyên,
    Về SKV, chính sách. Menu Sản phẩm xổ nhóm lớn → nhóm nhỏ (hub), lấy từ dữ liệu nhóm.
  - Sản phẩm chia theo loại thiết bị: 6 nhóm lớn (Màn hình LED, Bộ xử lý hình ảnh & điều khiển, Linh kiện màn LED, Đèn sân
    khấu, Thiết bị hiệu ứng, Vật tư tiêu hao) → hub. Mỗi sản phẩm có một nhóm chính (breadcrumb), ban đầu lấy theo cột máy
    tự xếp ở tab Bảng 560 SP, sales/kỹ thuật sửa trong CMS. Danh mục ứng dụng cũ (LED phòng họp, hội trường…, đèn KTV)
    chuyển sang Giải pháp, giữ URL 200. Danh mục hãng thành trang thương hiệu, dòng (series) là con của hãng.
  - Trang tổng mục Giải pháp, Thương hiệu, Tài nguyên, Dịch vụ, Về SKV liệt kê trang con lấy từ dữ liệu.
  - Trang Báo giá riêng `/bao-gia/` (một form, điền sẵn theo trang nguồn); mọi nút "Nhận báo giá" trỏ về đây.
  - Tìm kiếm `/tim-kiem/` (noindex): sản phẩm trước, bài sau; không phân biệt dấu, khoảng trắng ("h 2" = "H2").
  - Khối thiếu dữ liệu thì ẩn; không đoán nội dung, thông số, tình trạng phân phối. Trang mới chưa có nội dung để ở bản nháp.

### Key Entities

- **Sản phẩm**: tên, mã, hãng, nhóm, trạng thái (còn bán / ngừng bán), ảnh, thông số (mỗi thông số có nguồn),
  catalog, đường dẫn cũ, sản phẩm liên quan.
- **Nhóm sản phẩm / danh mục**: tên, mô tả, đường dẫn cũ, nhóm cha (ví dụ Màn LED → Trong nhà → BOE BTQ).
- **Thương hiệu** (trên giao diện và trong FR-009, FR-015 gọi là "đối tác"; cùng một thực thể): tên, logo (bản cho nền tối và nền sáng), vai trò (nhà phân phối chính thức hay đại lý), có bán
  hay tạm dừng (Magnimage: để đấy nhưng chưa bán).
- **Bài viết**: tiêu đề, nội dung, ảnh, ngày đăng, chuyên mục (tin tức, hướng dẫn, dự án), tệp đính kèm, đường dẫn cũ.
- **Công trình**: tên nơi lắp, loại không gian, sản phẩm đã dùng, bước P, diện tích, năm, ảnh (số liệu chưa có thì
  để "Chờ sếp điền").
- **Tài liệu**: catalog PDF, đường dẫn cũ, sản phẩm/bài liên quan.
- **Yêu cầu báo giá**: số điện thoại, loại công trình, diện tích, thời gian cần, trang gửi, thời điểm, trạng thái xử lý.
- **Chuyển hướng**: địa chỉ cũ, địa chỉ đích (đường dẫn chuẩn), lý do (gỡ, gộp, đổi slug, Rank Math), người tạo.
- **Người quản trị**: tên, vai trò, quyền.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% URL trong danh mục URL cũ hợp nhất (gộp từ dữ liệu WordPress, báo cáo dọn dẹp v2, sitemap, Search
  Console, chuyển hướng Rank Math và danh sách PDF; không còn dòng nào chưa phân loại) trả về đúng nội dung mong đợi
  hoặc 301 một bước tới đúng đích; 0 trang lỗi 404 trong danh mục.
- **SC-002**: Sau 8 tuần chạy site mới, lượt nhấp từ Google đạt ít nhất 90% mức trung bình 8 tuần trước khi chuyển.
- **SC-003**: Trên điện thoại, nội dung chính của trang chủ và trang sản phẩm hiện trong dưới 2,5 giây ở mạng 4G. Đo bằng
  Core Web Vitals của người dùng thật trên điện thoại (Search Console/CrUX, không đủ dữ liệu thì Cloudflare Web Analytics):
  LCP p75 < 2,5 s và CLS p75 < 0,1, chu kỳ 28 ngày sau ngày chuyển. Lighthouse 4G chậm mô phỏng chỉ dùng dò hồi quy, không
  phải ngưỡng đạt (người dùng chốt 08/12, `docs/adr/0001-sc003-do-bang-core-web-vitals-thuc.md`).
- **SC-004**: Một nhân viên mới thêm xong một sản phẩm đầy đủ trong dưới 10 phút, không cần người lập trình.
- **SC-005**: 100% trang công khai (toàn bộ URL trong sitemap) không có lỗi khả năng truy cập mức AA khi kiểm tra tự
  động ở khổ điện thoại 390 px và máy tính 1440 px; mọi mẫu trang thêm khổ 1024 px.
- **SC-006**: Mọi yêu cầu báo giá gửi thành công đều được lưu và hiện ngay trong trang quản trị (không bao giờ mất);
  khi email hoạt động, SKV nhận email thông báo trong vòng 1 phút; khi email lỗi, hệ thống quét mỗi phút và thử gửi lại
  (việc đang dở của tiến trình đã chết được nhận lại sau khi khóa 2 phút hết hạn) cho tới khi thành công. Email bảo đảm
  "ít nhất một lần": trong trường hợp hiếm máy chủ thư đã nhận mà hệ thống chưa kịp ghi, thư có thể bị gửi trùng.
- **SC-007**: Không có thông số sản phẩm nào hiển thị (bảng, mô tả, tab, bộ lọc, JSON-LD) mà không có nguồn tài liệu
  hãng hoặc nhãn "chưa có tài liệu hãng".

## Clarifications

### Session 2026-11-19

- Q: Giai đoạn 2 chuyển bao nhiêu dữ liệu? → A: Chuyển hết một lần (519 bài giữ + toàn bộ sản phẩm còn bán), rồi tắt WordPress.
- Q: Trang quản trị cần những vai nào? → A: Quản trị viên + biên tập viên.
- Q: Có làm tiếng Anh, tiếng Trung không? → A: Chỉ tiếng Việt trong giai đoạn 2.
- Q: Sau khi web mới chạy, biên tập viên có được tự đổi slug không? → A: Được, hệ thống tự sinh 301 (hiến pháp 1.1.0).
- Q: Kiểm khả năng truy cập "100% trang" thế nào? → A: Quét toàn bộ trang, ở cả điện thoại và máy tính.
- Q: Bài "Gộp" / "Gỡ + 301" trong báo cáo v2 chưa có trang đích hoặc chưa được sếp duyệt (306 + 59 URL, đếm 19/11) xử lý thế nào? → A: Tạm giữ nguyên trang (nhập như bài Giữ, URL trả 200). Khi được duyệt, quản trị viên gỡ trong trang quản trị và chọn trang đích (tự sinh 301 một bước).
- Q (20/11, sau Phase 5): Web mới thiếu menu tới trang con — làm thế nào? → A: Làm menu theo menu web cũ trước Phase 6 (FR-017).
- Q (20/11): Có khớp web theo sườn trước khi sếp chốt không? → A: Khớp hết theo sườn bản 5, câu để ngỏ theo phương án A; sếp chốt khác thì chỉnh sau (FR-018).

## Assumptions

- Nền tảng ban đầu là dự án `skv-website` tháng 10 (đã chép vào thư mục thử, bản gốc giữ nguyên); file
  `content/legacy-redirects.json` hiện gộp URL quá tay và sẽ được thay bằng danh sách theo FR-001/FR-002.
- Quyết định giữ/gỡ/gộp lấy từ báo cáo dọn dẹp v2 của người dùng; ô "Còn bán?" trống nghĩa là vẫn bán.
- Số liệu thật (công trình trong video đầu trang, thời gian gọi lại, bảo hành, hậu mãi) do sếp cung cấp sau;
  trước đó giữ ô "Chờ sếp điền".
- Nơi chạy website và công cụ quản trị đã chốt ở bước lập kế hoạch ngày 19/11: VPS SKV hiện tại và Payload CMS
  (hiến pháp v1.0.1, [research.md](research.md)).
- Ảnh lớn, nét hơn sẽ do kỹ thuật chụp bổ sung; giai đoạn 2 dùng ảnh tốt nhất đang có.
- Bản WordPress hiện tại tiếp tục chạy cho tới khi site mới qua toàn bộ kiểm tra SC-001 và người dùng đồng ý chuyển.
