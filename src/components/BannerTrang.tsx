import Link from "next/link";

import { dinhDangSo } from "@/lib/dinhDangSo";

import s from "./BannerTrang.module.css";

/**
 * Banner riêng cho 3 trang tổng Sản phẩm / Giải pháp / Dự án (mẫu duyệt .scratch/banner-3-trang/, Mạnh chốt 05/12).
 * - H1 của trang nằm trong banner (mỗi trang một H1); không đường dẫn hiện, không khối tiêu đề lặp bên dưới.
 * - Chung một hệ: nền kem, chữ trái, hình phải có mép trái cong theo elip logo + nét cam (--brand). Không logo SKV thứ hai.
 * - Điện thoại: Sản phẩm giữ một thiết bị bên phải; Giải pháp, Dự án một cột (chữ trên, ảnh ngang 2,35:1 dưới, không elip).
 * - Số thương hiệu / số dự án do trang truyền vào, đếm từ dữ liệu; không gõ cứng.
 * Ảnh: public/images/banner/* (thiết bị tách nền trắng, ảnh công trình SKV đã bàn giao cắt sẵn), logo hãng bản nền sáng thu nhỏ.
 */
type Props =
  | { loai: "san-pham"; soHang: number }
  | { loai: "giai-phap" }
  | { loai: "du-an"; soDuAn: number };

const HANG = [
  { ten: "NovaStar", f: "novastar", w: 258 },
  { ten: "Pixelhue", f: "pixelhue", w: 53 },
  { ten: "BOE", f: "boe", w: 107 },
  { ten: "DJPOWER", f: "djpower", w: 94 },
  { ten: "Ledman", f: "ledman", w: 114 },
];

export function BannerTrang(p: Props) {
  return (
    <section className={`${s.bn} ${s[p.loai]}`} aria-labelledby="tieu-de-trang">
      <div className={s.trong}>
        <div className={s.chu}>{chu(p)}</div>
        <div className={s.hinh} aria-hidden="true">
          <span className={s.net} />
          {hinh(p.loai)}
        </div>
      </div>
    </section>
  );
}

function chu(p: Props) {
  if (p.loai === "san-pham") {
    const khac = p.soHang - HANG.length;
    return (
      <>
        <h1 id="tieu-de-trang" className={s.tieu}>
          Thiết bị cho màn LED và sân khấu
        </h1>
        <p className={s.hang}>
          <span className={s.hangLogo}>
            {HANG.map((h) => (
              // eslint-disable-next-line @next/next/no-img-element -- logo nhỏ trong public/, cao 14–19 px
              <img key={h.f} src={`/images/banner/hang/${h.f}.webp`} width={h.w} height={48} alt={h.ten} data-hang={h.f} decoding="async" />
            ))}
          </span>
          {khac > 0 ? <span className={s.hangThem}>và {dinhDangSo(khac)} thương hiệu khác</span> : null}
        </p>
        <p className={s.phuDt}>Màn LED · Bộ xử lý · Đèn · Hiệu ứng</p>
      </>
    );
  }
  if (p.loai === "giai-phap") {
    return (
      <>
        <h1 id="tieu-de-trang" className={s.tieu}>
          Giải pháp cho từng không gian
        </h1>
        <p className={s.phu}>Chọn màn LED, ánh sáng và bộ xử lý phù hợp với nhu cầu sử dụng.</p>
        <p className={s.cta}>
          <Link href="/lien-he/" prefetch={false}>
            Tư vấn cấu hình cùng SKV <span aria-hidden="true">→</span>
          </Link>
        </p>
      </>
    );
  }
  return (
    <>
      <h1 id="tieu-de-trang" className={s.tieu}>
        Dự án thực tế của SKV
      </h1>
      <p className={s.so}>
        <span className={s.soLon}>{dinhDangSo(p.soDuAn)}</span> dự án đã thực hiện tại hội trường, phòng họp và nhà{" "}thi{" "}đấu.
      </p>
    </>
  );
}

function hinh(loai: Props["loai"]) {
  if (loai === "san-pham") {
    return (
      <div className={`${s.cat} ${s.catSp}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ trong public/, giữ trọn hình thiết bị */}
        <img className={s.den} src="/images/banner/den-san-khau.webp" width={183} height={300} alt="" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element -- như trên */}
        <img className={s.led} src="/images/banner/man-hinh-led.webp" width={446} height={240} alt="" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element -- như trên */}
        <img className={s.bxl} src="/images/banner/bo-xu-ly.webp" width={300} height={119} alt="" decoding="async" />
      </div>
    );
  }
  const a =
    loai === "giai-phap"
      ? { src: "/images/banner/giai-phap-viet-yen.webp", w: 800, h: 510, nhan: "Màn LED và giàn đèn sân khấu" }
      : { src: "/images/banner/du-an-hoc-vien-chinh-sach.webp", w: 800, h: 480, nhan: "Học viện Chính sách và Phát triển" };
  return (
    <figure className={`${s.cat} ${s.catAnh}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh banner cắt sẵn trong public/ */}
      <img src={a.src} width={a.w} height={a.h} alt="" fetchPriority="high" />
      <figcaption>{a.nhan}</figcaption>
    </figure>
  );
}
