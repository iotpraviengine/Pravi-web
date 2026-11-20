**1. Bổ sung ngay vào Phase 6**

- Thêm ca biên tập duyệt văn WordPress. Lọc `canDuyetVan`, bỏ số liệu thiếu nguồn, chuyển số liệu có nguồn sang bảng thông số, bỏ cờ rồi kiểm bản công khai. T040/T046 đã phủ nhập và ẩn dữ liệu, T077 còn thiếu thao tác duyệt. [ban-chu.txt:310–336] [tasks.md:92–98, 188–196]
- Thêm ca khôi phục **phiên bản** của bài đã sửa, và đăng dự án gắn đúng model, giữ URL bài cũ nếu có. Ca khôi phục từ thùng rác hiện chỉ kiểm vòng đời URL. Giữ nguyên kiểm 53 PDF ở T042. [ban-chu.txt:79–85, 226–254, 284–287] [tasks.md:94, 188–196]
- Ghi rõ lệch #5–#7 thuộc việc nào sau chốt: menu/quan hệ ngành, bài so sánh/trang tài liệu/firmware, mục hiển thị chính của bài cũ. Chuyển ca **nhóm chính** sang phần sau chốt cùng lệch #2. [codex-vong1.md:24, 27–29] [tasks.md:190, 209–212]

**2. Chia trước và sau 21/11**

- Làm ngay T072 phần đề nghị/duyệt/từ chối 301, T073, T075 và các ca quyền nền của T076. Workflow ghi rõ **410 chờ chốt**. T076 có thể viết trước, còn ca đạt cho 410 và xóa vĩnh viễn phụ thuộc phần triển khai tương ứng. [ban-chu.txt:379–399] [tasks.md:198, 202–206] [src/hooks/vongDoiUrl.ts:120–132]
- T074 làm trước nhãn và nhóm trường đã ổn định. T077 chạy trước các ca đổi slug, gỡ 301, thùng rác và báo giá. T078 có thể soạn phần đã chốt, bổ sung ảnh và phần còn lại sau. Giữ T110–T113 sau 21/11. Trạng thái báo giá và quyền xuất CSV đã có, kiểm cả endpoint CSV qua HTTP. [tasks.md:204–212] [src/collections/YeuCauBaoGia.ts:35–51, 71–90]

**3. Nhánh 410**

- Kiểm chuyển hướng trỏ vào **dưới cùng khóa và giao dịch**, báo URL nguồn cần đổi đích. Hook hiện chỉ gọi nhánh 301. Nhánh 410 cần ghi `den: null`, `thucThe`, nhật ký và tăng phiên bản URL. Hàm kiểm 410 hiện có từ chối nguồn còn là trang sống, nên thứ tự cập nhật phải nằm trong cùng giao dịch. [src/hooks/vongDoiUrl.ts:91–113] [src/lib/vongDoiUrl.ts:127–138, 153–170]
- Khôi phục hiện gọi `xuatBan`, nhưng `giaiPhongSlug` chặn mọi 410. Cần cho phép thao tác khôi phục của quản trị viên thu hồi **đúng 410 do chính trang đó tạo** trong cùng giao dịch. Nếu slug đã bị trang khác chiếm hoặc có chuyển hướng của chủ khác, giữ trang trong thùng rác, báo xung đột và cho chọn slug mới. [data-model.md:166–172] [src/hooks/vongDoiUrl.ts:75–78, 96–103] [src/lib/vongDoiUrl.ts:83–109]

**T072 bắt đầu được ngay với luồng 301. Bật nhánh 410 sau khi sếp chốt và quy tắc khôi phục được ghi rõ.** [tasks.md:202] [ban-chu.txt:389–391] [data-model.md:166–172]