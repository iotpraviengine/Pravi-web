# Rà Codex — Phase 6 phần còn lại (20/11/2026)

Phạm vi: T074, T077, T078, T110–T114 (chưa commit lúc rà). Codex rà mù, chỉ đọc.

| Mã | Mức | Vấn đề | Đã sửa |
|---|---|---|---|
| P6-01 | Cao | Khách đọc `/api/thuong-hieu` thấy hồ sơ phân phối chưa xác minh | Nhóm `hoSoPhanPhoi` chỉ người đăng nhập đọc; trang công khai đọc bằng overrideAccess và chỉ hiện khi `phanPhoiHien()`. E2E `quan-tri.spec.ts` |
| P6-02 | Cao | Công trình chưa xác minh vẫn công bố cấu hình, model đã lắp; trang model hiện "Dự án đã dùng" | `anCongTrinhChuaXacMinh()`: hook beforeRead (khách) + mẫu trang công trình ẩn bước điểm ảnh, diện tích, sản phẩm đã dùng; khối "Dự án đã dùng" chỉ nhận công trình đã xác minh. Unit + E2E |
| P6-03 | Cao | Chạy lùi rồi chạy lại migration lỗi enum đã tồn tại | `ADD VALUE IF NOT EXISTS`; đã chạy thử trên DB thử (bỏ qua, không lỗi) |
| P6-04 | Vừa | Nhãn phân phối hiện trước ngày giấy có hiệu lực | `phanPhoiHien` kiểm cả `hieuLucTu`. Unit |
| P6-05 | Vừa | Không JavaScript thì form báo giá bỏ qua trường bắt buộc | `noValidate` chỉ bật sau khi JS chạy (`useSyncExternalStore`) |

Quy tắc mới (chờ sếp chốt cùng T110): công trình chưa xác minh vẫn có trang (bài cũ đã công khai), nhưng phần cấu hình và
model đã lắp chỉ hiện khi kỹ thuật/đầu mối dự án đã xác nhận.
