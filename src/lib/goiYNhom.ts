/**
 * Nhóm sản phẩm lớn gợi ý trên trang 404/410 (T084): viết sẵn, không đọc DB (trang lỗi phải chạy cả khi DB lỗi).
 * Dùng chung cho trang lỗi viết sẵn của proxy và trang /khong-tim-thay/. Rà soát 07/12: không có Màn hình LED (NHOM_AN,
 * Mạnh chốt 28/11), nhãn đúng như menu Sản phẩm.
 */
export const GOI_Y_NHOM: [string, string][] = [
  ["Bộ xử lý hình ảnh & điều khiển", "/bo-xu-ly-hinh-anh-va-dieu-khien/"],
  ["Phụ kiện màn LED", "/phu-kien-man-led/"],
  ["Đèn sân khấu", "/den-san-khau/"],
  ["Thiết bị hiệu ứng", "/thiet-bi-hieu-ung-san-khau/"],
  ["Vật tư tiêu hao", "/thiet-bi-phu-tro/"],
];
