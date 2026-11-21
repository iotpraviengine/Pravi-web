# Rà Codex — thay đổi 21/11 (`1d5be7a..63071f2`)

Codex rà mù, chỉ đọc, một lượt (hạn mức có hạn). Fable rà trải nghiệm song song: `docs/ra-soat-fable-21-11.md`.

| Mã | Mức | Vấn đề | Xử lý |
|---|---|---|---|
| R-01 | Cao | Văn tạo mới có số liệu mà bộ dò chưa biết đơn vị (ví dụ "3000 lm") hiện ngay cho khách, vì cờ "Văn chưa duyệt" giờ mặc định tắt | Tạo mới: văn có chữ số bất kỳ thì tự bật cờ chờ duyệt (`coChuSo`); bộ dò thêm `lm`, `lux`. Văn không có số vẫn hiện ngay (giữ sửa V2). Unit test |
| R-02 | Cao | Khối "Chúng tôi là ai": biên tập gõ "999+ dự án" là khách thấy ngay; đoạn giới thiệu nhận số liệu không nguồn | Con số cần căn cứ + người + ngày xác nhận mới hiện (API và trang); sửa số mà không ghi ngày mới → ẩn. Chữ giới thiệu còn số liệu → không cho lưu. Unit test |
| R-03 | Vừa | DB đã lưu menu A thì nâng cấp vẫn để Dịch vụ, Tin tức, Liên hệ ở đầu trang | Migration `20261121_022748`: chuyển ba mục (kèm mục con) xuống "Mục chỉ ở chân trang" khi chân trang còn trống. Đã chạy thử trên DB giả lập A rồi hoàn tác |
| R-04 | Vừa | Trang chủ còn lưu "Xem tất cả dự án" → `/du-an-thi-cong/` (đã 301) nên nút biến mất | Migration cập nhật giá trị đã lưu; giá trị dự phòng trong trang chủ đổi sang `/cong-trinh/` |
| R-05 | Vừa | Bấm Xuất bản khi Đường dẫn trống: trình duyệt chặn trước khi hook tự tạo slug chạy | Ô Đường dẫn có kiểm riêng: trống mà đã có Tên thì cho gửi; máy chủ tự tạo slug trước khi lưu |
| R-06 | Thấp (chấp nhận) | Đổi slug/gỡ trang được khối giới thiệu liên kết tới: liên kết có thể cũ tối đa 1 phút (bộ nhớ đệm) | Giống menu (đã chấp nhận ≤ 1 phút); liên kết cũ vẫn 301 một bước tới đích mới. Không sửa |

Cùng đợt: sửa V8 (ô chọn nhóm hiện "Nhóm cha › Nhóm", trường `tenDayDu` tự tính) và V11 (nút "Xuất bản" / "Ngừng xuất bản",
ngày dạng 20/11/2026 22:27, ô "Nhóm thông số").
