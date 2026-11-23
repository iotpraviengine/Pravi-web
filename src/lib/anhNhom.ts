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

