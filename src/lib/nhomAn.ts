/**
 * Nhóm lớn không bày như "sản phẩm" (Mạnh chốt 28/11: "kho sản phẩm giờ không để phần màn hình led trong đó vì đó không phải
 * sản phẩm"). Không có trong ô Nhóm của /san-pham/, không có trong menu Sản phẩm (đầu trang, chân trang). Trang nhóm vẫn còn
 * (đường dẫn cũ giữ nguyên) cho tới khi có trang gom.
 */
export const NHOM_AN = new Set(["man-hinh-led"]);

/**
 * Nhóm CON không bày như sản phẩm (rà soát 07/12, Mạnh chọn sửa: "Màn LED trong suốt & poster" là màn hoàn chỉnh, trái quyết
 * định 28/11 chỉ giữ module/cabin trong kho). Cây nhóm (`docCayNhom`) bỏ nhóm này khỏi `con()` và `conChau()` của nhóm cha, nên
 * không lên menu, không vào ô Loại / số đếm của Linh kiện màn LED, sản phẩm không vào /san-pham/. Dữ liệu sản phẩm và trang nhóm
 * (đường dẫn) giữ nguyên.
 */
export const NHOM_CON_AN = new Set(["man-led-trong-suot-poster"]);
