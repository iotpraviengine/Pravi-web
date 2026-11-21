# Rà soát Phase 7 (T079–T081) — Fable 5.2, 21/11/2026

Codex hết hạn mức (tới 12:56) nên rà mù bằng Fable 5.2 (chỉ đọc mã commit f3be0da). Kết luận: **không có lỗi chặn**, 2 cao, 4 vừa, 3 thấp. Sửa ở commit kế tiếp.

| Mã | Mức | Nội dung | Xử lý |
|---|---|---|---|
| P7-01 | cao | Bộ lọc nhận nhóm theo loại của chính nó, `dieuKienSanPham` theo loại nhóm gốc → nhóm con "dòng/hãng" dưới gốc loại thiết bị đếm > 0 nhưng chọn ra 0 | `apLoc` xét loại nhóm gốc; unit test nhóm "dòng" |
| P7-02 | cao | `boLoc` lưu lúc ghi có thể cũ khi nguồn hết hợp lệ (tài liệu vào thùng rác, hãng đổi tên miền) → lộ qua API và bộ lọc; cập nhật một phần xóa trắng `boLoc` | Khách đọc API nhận nhóm rỗng; trang /san-pham/ đọc bằng context `docBoLoc` rồi suy lại từ hàng thông số còn hợp lệ; hook dùng `originalDoc.thongSo` khi vắng |
| P7-03 | vừa | Sửa "P20" làm ngược "P2.0" | 3 điểm khi dãy từ truy vấn trùng nguyên dãy từ liền nhau của mục; 2,8 khi chỉ khớp lúc ghép (cách tách khác); fixture thêm "P2.0" |
| P7-04 | vừa | "hãng + mã" ra 0 khi tên không chứa hãng | Nhánh nhiều từ khớp trên tên + phần phụ, điểm thấp nhất |
| P7-05 | vừa | Ca quickstart 8 qua mặc nhiên khi chưa có dữ liệu | Ca báo "bỏ qua" kèm lý do khi chưa có thông số đã đối chiếu; còn nợ: seed sản phẩm có thông số đã đối chiếu để kiểm thật |
| P7-06 | vừa | Làm mới kiểu "max" phục vụ chỉ mục cũ lần đầu; thiếu TaiLieu và xóa hãng | Tag `tim-kiem` hết hạn ngay (`expire: 0`); hook TaiLieu, ThuongHieu afterDelete. Chưa làm: bỏ qua làm mới khi chỉ lưu nháp |
| P7-07 | thấp | noindex kèm canonical trỏ trang khác; vẫn đếm nhóm khi đang lọc | Trang lọc chỉ noindex; không tính danh sách nhóm khi lọc |
| P7-08 | thấp | `role="search"` sai nghĩa; hãng lạ lọc ra 0 với chip slug thô; key trùng | Bỏ role; nhóm/hãng không có trong danh sách bị bỏ qua; key theo khóa bộ lọc |
| P7-09 | thấp | "Chưa rõ hãng" vào chỉ mục; truy vấn 1 ký tự khớp thông số hàng loạt | Loại "Chưa rõ hãng"; phần phụ chỉ xét truy vấn ≥ 2 ký tự |

Về việc không dùng plugin-search: Fable đồng ý quyết định, nhưng lý do vững hơn là **tính hợp lệ của thông số quyết định lúc đọc** (bản chép sang collection riêng sẽ lệch, đúng loại lỗi P7-02), và 654 mục quét trong bộ nhớ là đủ. tasks.md T080 đã sửa câu chữ theo hướng này.

Kiểm sau sửa (cổng 3007, DB skv_p7): unit 143 qua; e2e loc-tim + dieu-huong + thong-so-khong-lot + quyen-api: 87 qua, 24 bỏ qua (có chủ đích).
