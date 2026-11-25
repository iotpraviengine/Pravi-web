// Dùng chung cho trang /san-pham/ và menu Sản phẩm ở đầu trang (23/11).
/**
 * Ảnh đại diện từng nhóm lớn (theo slug): ảnh thật đã dùng trên trang chủ bản duyệt (công trình, sân khấu, máy) và một ảnh
 * cắt từ ảnh sản phẩm DJPOWER cho Vật tư tiêu hao (tạm, nên thay bằng ảnh chụp thật). `vat`: ảnh vật trên nền trắng, hiện
 * trọn (contain); `anh`: ảnh cảnh, phủ kín khung (cover). Nhóm mới chưa có ảnh thì hiện ô tên nhóm, không vỡ bố cục.
 */
export const ANH_NHOM: Record<string, { src: string; w: number; h: number; kieu: "anh" | "vat"; viTri?: string }> = {
  "man-hinh-led": { src: "/trang-chu/hoi-truong-poster.webp", w: 1920, h: 1080, kieu: "anh", viTri: "50% 45%" },
  "bo-xu-ly-hinh-anh-va-dieu-khien": { src: "/trang-chu/q8.webp", w: 486, h: 321, kieu: "vat" },
  "phu-kien-man-led": { src: "/trang-chu/ct/7.webp", w: 560, h: 420, kieu: "anh", viTri: "50% 40%" },
  "den-san-khau": { src: "/trang-chu/san-khau.webp", w: 800, h: 600, kieu: "anh", viTri: "50% 22%" },
  "thiet-bi-hieu-ung-san-khau": { src: "/trang-chu/hieu-ung-poster.webp", w: 2360, h: 1080, kieu: "anh", viTri: "50% 50%" },
  "thiet-bi-phu-tro": { src: "/trang-chu/vat-tu-dung-dich.webp", w: 640, h: 560, kieu: "vat" },
};


/**
 * Ảnh thật cho ô nhóm con ở trang /san-pham/ (25/11): ảnh công trình, sân khấu, máy SKV đã có trong dự án (không phải banner
 * sản phẩm có chữ). Nhóm con chưa có ảnh phù hợp thì trang dùng ảnh sản phẩm đầu tiên của nhóm (banner SKV) — danh sách
 * thiếu ảnh: Switcher, Card nhận, Nguồn LED, Đèn par LED, Đèn follow, Đèn laser, Bàn điều khiển & phụ kiện, Máy bắn kim tuyến,
 * Máy phun lửa, Máy phun CO2, Máy phun pháo điện, Dung dịch tạo bong bóng, Dung dịch tạo khói, Dung dịch tạo tuyết, Gas phun lửa, Giấy bắn kim
 * tuyến, Thuốc pháo điện.
 */
export const ANH_NHOM_CON: Record<string, { src: string; w: number; h: number; kieu: "anh" | "vat"; viTri?: string }> = {
  "man-hinh-led-trong-nha": { src: "/trang-chu/hoi-truong-poster.webp", w: 1920, h: 1080, kieu: "anh", viTri: "50% 45%" },
  "man-hinh-led-ngoai-troi": { src: "/images/solutions/quang-cao-ngoai-troi.webp", w: 800, h: 449, kieu: "anh", viTri: "50% 40%" },
  "man-hinh-led-trong-suot": { src: "/images/projects/skv-cung-cap-100m2-man-hinh-led-luoi-p3-91-outdoor-cho-saigonled/0.webp", w: 750, h: 514, kieu: "anh" },
  "bo-xu-ly-hinh-anh": { src: "/trang-chu/q8.webp", w: 486, h: 321, kieu: "vat" },
  "module-led": { src: "/images/projects/skv-cung-cap-40m2-cabin-led-gob-p3-076-cho-doi-tac-saigonled/0.webp", w: 800, h: 600, kieu: "anh" },
  "cabin-led": { src: "/images/projects/skv-cung-cap-40m2-cabin-led-gob-p3-076-cho-doi-tac-saigonled/3.webp", w: 800, h: 600, kieu: "anh" },
  "den-moving-head": { src: "/trang-chu/san-khau-den.webp", w: 1600, h: 1191, kieu: "anh", viTri: "50% 30%" },
  "den-chieu-logo": { src: "/images/projects/skv-lighting-thiet-ke-va-cung-cap-den-chieu-logo-cho-doi-tac/0.webp", w: 1400, h: 934, kieu: "anh" },
  "may-tao-khoi": { src: "/images/home/effects.webp", w: 1024, h: 768, kieu: "anh" },
  "may-phun-tuyet": { src: "/trang-chu/may-tuyet.webp", w: 1100, h: 807, kieu: "vat" },
  "may-phun-bong-bong": { src: "/trang-chu/may-bong-bong.webp", w: 398, h: 315, kieu: "vat" },
};
