# Codex nhận xét bản rà trang chủ điện thoại của Fable (26/11)

Phản biện cho docs/ra-soat-fable-trang-chu-dien-thoai.md. Codex CLI 0.167, chế độ chỉ đọc.

Đã đối chiếu mã, bản mẫu 26/11, đọc kích thước tài sản và xem ảnh phòng họp. **Chưa kiểm** trình duyệt, máy thật, 4G, tương phản từng khung video hay trạng thái giấy trong CMS; không sửa tệp, không chạy build/migration/e2e.

Quy ước đường dẫn: `P` = `src/app/(site)/page.tsx`; `C` = `src/app/(site)/trang-chu.module.css`; các tên component bên dưới thuộc `src/components/`.

### 1. Phản biện D-01…D-12

| Mục | Kết luận · mức đề nghị | Lý do và dẫn chứng |
|---|---|---|
| D-01 | **Đồng ý · nên sửa** | Tự đọc MP4 xác nhận **1280×720, 3,44 giây, 1.045.002 byte**; `cover` trong khung dọc cắt mạnh hình (`C:143–149,498–502`), nhưng độ mờ khi phát **chưa kiểm**, và thời lượng 8–12 giây chỉ là lựa chọn biên tập. |
| D-02 | **Đồng ý · nên sửa** | Tự đọc xác nhận đúng năm ảnh **336×420**, mã không có `srcset` (`P:240`), và ảnh phòng họp thực sự có người trên giàn giáo; nên chọn ảnh bàn giao rồi xuất cỡ phù hợp, không phóng lớn nguồn nhỏ. |
| D-03 | **Đồng ý một phần · nâng thành chặn** | Câu chính hãng/độc quyền hiện vô điều kiện (`P:204,323–324`); đề xuất chỉ kiểm người/ngày còn thiếu trạng thái có giấy và hiệu lực mà `phanPhoiHien()` đã kiểm (`fields/xacMinh.ts:133–138`), còn giấy thực tế **chưa kiểm**. |
| D-04 | **Đồng ý một phần · giữ nên sửa** | Gradient chéo và chữ trắng 85% đúng mã (`C:155,173–177`), nhưng tỷ lệ 2:1–2,5:1 **chưa kiểm**; lớp phủ đề xuất cũng cần đo trên các khung sáng trước khi kết luận đạt. |
| D-05 | **Đồng ý một phần · nên sửa** | Giới hạn logo 120/160 px có thể vượt ô hai cột (`C:375–391,542–543`), nhưng kích thước hiển thị từng logo **chưa kiểm**; không ép đồng thời chiều cao tối thiểu và chiều rộng tối đa khiến logo dài bị méo. |
| D-06 | **Đồng ý một phần · hạ xuống nhỏ** | Ô LED dùng cùng đường dẫn với poster mặc định (`P:54,183`), nhưng cách chọn sáu ảnh cũng có trong bản mẫu duyệt; đây là cải tiến thẩm mỹ, chưa đủ căn cứ gọi là lỗi triển khai. |
| D-07 | **Đồng ý một phần · giữ nên sửa** | CSS xác nhận chữ doanh nghiệp/chính sách 13 px và một số vùng chạm nhỏ (`ChanTrang.module.css:108–121,193–224`); số điện thoại dạng chữ là đúng quyết định 25/11 (`ChanTrang.tsx:137–138`), không đưa `tel:` vào việc sửa. |
| D-08 | **Không đồng ý · không xếp lỗi** | Không có năm khối giống hệt: hãng dùng `.pp`, kiến thức không có dòng xám (`P:321–330,349–355`), còn khuôn tiêu đề lặp đã có trong bản mẫu duyệt. |
| D-09 | **Đồng ý một phần · giữ nhỏ** | Layout đặt Zalo đầu trang và nút nổi đồng thời, nút nổi luôn cố định (`layout.tsx`, `NutNoi.module.css:2–8`); việc che công trình **chưa kiểm**, và màu xanh Zalo tự nó chưa phải lỗi nhận diện SKV. |
| D-10 | **Đồng ý một phần · giữ nhỏ** | Mã xác nhận tên bị giới hạn hai dòng và ảnh dùng `cover` (`C:123–126,292–296,405–406`), nhưng các chuỗi bị cắt cụ thể **chưa kiểm**; `contain` giữ đủ sơ đồ chứ không làm sơ đồ nhỏ dễ đọc. |
| D-11 | **Đồng ý một phần · giữ nhỏ** | Component dùng một poster và không khai báo ưu tiên ảnh (`trang-chu/VideoDauTrang.tsx:55–57`); lợi ích preload trên 4G **chưa kiểm**, nên đo trước để tránh tải thêm poster không được dùng. |
| D-12 | **Đồng ý một phần · giữ nhỏ** | Toàn khối chữ bị chừa thêm 56 px bên phải (`C:513–515`), nhưng xuống dòng ở 360 px **chưa kiểm** và không tự động là lỗi; tiêu đề hai dòng vẫn hợp lệ. |

### 2. Fable bỏ sót

- **Nhỏ · `ChanTrang.tsx:51–52` ·** Liên kết “Sản phẩm” nằm trong nút thu gọn, nên chạm tên sẽ điều hướng thay vì mở nhóm · Tách liên kết và điều khiển mở nhóm, giữ thao tác bàn phím; hành vi thực tế **chưa kiểm**.
- **Nhỏ · `C:547–555,59–60` ·** Chế độ giảm chuyển động bỏ nhiều hiệu ứng nhưng vẫn giữ nút co `scale(.97)` khi nhấn · Bỏ cả phép biến đổi này trong media query giảm chuyển động.

### 3. Năm việc sửa đầu

1. D-03: chặn nhãn thương mại bằng hồ sơ có giấy, đã xác minh, còn hiệu lực; kiểm căn cứ cam kết phản hồi.
2. D-01: chọn nguồn video dọc đủ nét hoặc ảnh tĩnh phù hợp.
3. D-04: đo và bảo đảm tương phản chữ trên video/poster.
4. D-02: thay ảnh phòng họp, bổ sung ảnh đủ độ phân giải.
5. D-05: giới hạn logo theo ô thực tế, giữ tỷ lệ và tối ưu dung lượng.