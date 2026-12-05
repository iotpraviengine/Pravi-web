import s from "./BannerThuongHieu.module.css";

/**
 * Dải thương hiệu SKV Group ở đầu các trang tổng (Sản phẩm, Giải pháp, Dự án, Tin tức) — phương án 1 "sáng, gọn" (mẫu duyệt
 * .scratch/banner-thuong-hieu/, 05/12). Giống nhau ở mọi trang; tên trang và đường dẫn của từng trang giữ trong mã (sr-only)
 * cho trình đọc màn hình và máy tìm kiếm. Ảnh: thiết bị thật (public/trang-chu/nhom/*) tách nền trắng, không vẽ lại.
 * Thông điệp khớp phạm vi đang ghi trên web (cung cấp, tư vấn, thi công); không số năm/số công trình/danh xưng.
 */
export function BannerThuongHieu() {
  return (
    <section className={s.bth} aria-label="SKV Group">
      <div className={s.trong}>
        <div className={s.chu}>
          <p className={s.tieu}>
            Giải pháp màn hình LED &amp; thiết bị sân khấu
          </p>
          <p className={s.ho}>
            <span>Tư vấn</span>
            <span className={s.cham} aria-hidden="true">
              ·
            </span>
            <span>Cung cấp</span>
            <span className={s.cham} aria-hidden="true">
              ·
            </span>
            <span>Thi công</span>
          </p>
        </div>
        <div className={s.hinh} aria-hidden="true">
          <span className={s.vong} />
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ trong public/, giữ trọn hình thiết bị */}
          <img
            className={s.den}
            src="/images/banner/den-san-khau.webp"
            width={183}
            height={300}
            alt=""
            decoding="async"
            fetchPriority="low"
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ trong public/, giữ trọn hình thiết bị */}
          <img
            className={s.led}
            src="/images/banner/man-hinh-led.webp"
            width={446}
            height={240}
            alt=""
            decoding="async"
          />
        </div>
      </div>
    </section>
  );
}
