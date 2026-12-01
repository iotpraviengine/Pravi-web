import type { Metadata } from "next";

import { TrangChuDayDu } from "@/components/trang-chu/TrangChuDayDu";
import { siteUrl, TEN_HIEN_THI } from "@/lib/site";

/**
 * Trang chủ — bản thử 2 đã duyệt (26/11, public/images/mau/thu2/trang-chu.html), nằm trong khung chung của trang con (đầu
 * trang, chân trang sáng). Dữ liệu:
 * - đầu trang: ảnh công trình cố định (HeroCongTrinh, 27/11) — trường video/anhDau của global TrangChu tạm không dùng;
 * - không gian: số công trình thật theo CongTrinh.loaiKhongGian, ô dẫn tới trang giải pháp đang sống (không có thì /giai-phap/);
 * - công trình: global TrangChu.congTrinh (ảnh + đường dẫn), tên và loại không gian lấy từ bản ghi CongTrinh;
 * - thiết bị: nhóm sản phẩm loại thiết bị + số sản phẩm đã xuất bản (như /san-pham/);
 * - hãng: ThuongHieu `hienTrangChu`; kiến thức: 3 bài mới nhất (trừ bài dự án, sự kiện, tin nội bộ); Zalo: global LienHe.
 * Phần nào không có dữ liệu thì không hiện. Không có nút báo giá hay nút số điện thoại (người dùng 25/11).
 */
export const instant = false;

export const metadata: Metadata = {
  title: { absolute: `${TEN_HIEN_THI} · Màn hình LED, đèn sân khấu, thiết bị hiệu ứng` },
  description: "SKV Lighting cung cấp và thi công màn hình LED, đèn sân khấu, bộ xử lý hình ảnh, thiết bị hiệu ứng cho hội trường, sân khấu và sự kiện trên toàn quốc.",
  alternates: { canonical: siteUrl },
  other: { "skv:id": "tuyen-co-dinh:trang-chu" }, // định danh cho trình quét URL (kế nhiệm trang:99, quyet-dinh.json)
};

export default async function TrangChu() {
  return <TrangChuDayDu />;
}
