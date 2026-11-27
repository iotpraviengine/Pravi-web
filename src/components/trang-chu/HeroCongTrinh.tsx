import Link from "next/link";

import s from "@/app/(site)/trang-chu.module.css";

import h from "./HeroCongTrinh.module.css";

/**
 * Đầu trang chủ bằng ảnh công trình thật (người dùng duyệt 27/11, thay hero video): phòng họp lớn Bắc Ninh, màn BOE GOB P1.25.
 * Ảnh đã làm sạch người và đồ thi công, giữ nguyên kích thước công trình (bản gốc: Dựng mô phỏng/anh-duyet/anh-man-led-hoan-chinh/
 * 01-bac-ninh-phong-hop-hai-cau_lam-sach-v2.jpg). Vùng cắt riêng cho máy tính (> 640px) và điện thoại.
 * ≥ 1200px: chữ nằm trên mảng tường gỗ bên phải màn; < 1200px: chữ xuống dưới ảnh (xem HeroCongTrinh.module.css).
 * "Xem công trình" → /cong-trinh/ (chưa có bài riêng cho công trình này). Không nút báo giá, không số điện thoại.
 */
export function HeroCongTrinh() {
  return (
    <section className={h.hero} aria-labelledby="tc-h1">
      <picture className={h.anh}>
        <source media="(max-width: 640px)" srcSet="/trang-chu/hero/phong-hop-bac-ninh-dt.webp" />
        <source media="(max-width: 1600px)" srcSet="/trang-chu/hero/phong-hop-bac-ninh-1440.webp" />
        <img
          src="/trang-chu/hero/phong-hop-bac-ninh.webp"
          alt="Màn hình LED BOE GOB P1.25 trong phòng họp lớn tại Bắc Ninh do SKV lắp đặt"
          width={2400}
          height={1395}
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <div className={h.chu}>
        <div>
          <h1 id="tc-h1" className={h.h1}>
            Màn hình LED cho mọi không gian
          </h1>
          <p className={h.phu}>Tư vấn · Cung cấp · Lắp đặt</p>
        </div>
        <div className={h.hanh}>
          <Link className={`${s.nut} ${h.nutChinh}`} href="/cong-trinh/" prefetch={false}>
            Xem công trình
          </Link>
          <Link className={`${s.lk} ${h.lkPhu}`} href="/san-pham/" prefetch={false}>
            Sản phẩm
          </Link>
        </div>
        <p className={h.ghi}>Phòng họp lớn · BOE GOB P1.25 · Bắc Ninh</p>
      </div>
    </section>
  );
}
