import Link from "next/link";

import { linkZalo, soTel, type LienHeDuLieu } from "@/globals/LienHe";
import type { DieuHuongHienThi, LkHienThi, MucHienThi } from "@/lib/dieuHuong";
import { TEN_HIEN_THI } from "@/lib/site";

import { ChanTrangDong } from "./ChanTrangDong";
import s from "./ChanTrang.module.css";

/**
 * Chân trang dùng chung — tinh giản 23/11: bốn cột (SKV Lighting + liên hệ · Sản phẩm · Khám phá · Về SKV), dưới là thông
 * tin doanh nghiệp và hàng bản quyền/chính sách. Hotline xuất hiện một lần; danh sách hãng và giải pháp chi tiết nằm ở
 * trang tương ứng. Liên kết lấy từ global Điều hướng (chỉ hiện khi trang đang sống). Điện thoại: cột thương hiệu + liên hệ
 * lên đầu, ba nhóm điều hướng thu gọn được (ChanTrangDong). Không JavaScript: mọi nhóm mở sẵn.
 */
const GIOI_THIEU = "Màn hình LED, bộ xử lý hình ảnh, đèn sân khấu và thiết bị hiệu ứng cho hội trường, sân khấu, sự kiện.";

const tatCa = (dh: DieuHuongHienThi) => [...dh.muc, ...dh.mucChan];
const mucTheo = (dh: DieuHuongHienThi, href: string): MucHienThi | undefined => tatCa(dh).find((m) => m.href === href);
/** Liên kết cấp chính nếu trang đang sống (có trong Điều hướng); `nhan` là chữ hiển thị ở chân trang. */
const chinh = (dh: DieuHuongHienThi, href: string, nhan: string): LkHienThi | null => (mucTheo(dh, href)?.href ? { nhan, href } : null);

/** Biểu tượng mạng xã hội theo tên kênh; kênh lạ hiện chữ. */
function BieuMxh({ ten }: { ten: string }) {
  const t = ten.toLowerCase();
  if (t.includes("facebook"))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 8.5V7c0-.8.5-1 1-1h2V3h-3c-2.8 0-4 1.8-4 4.2v1.3H8V12h2v9h4v-9h2.6l.4-3.5z" fill="currentColor" stroke="none" />
      </svg>
    );
  if (t.includes("youtube"))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z" fill="currentColor" stroke="none" />
      </svg>
    );
  if (t.includes("tiktok"))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M16.5 3c.3 2.2 1.6 3.6 3.9 3.8v3.3c-1.4.1-2.7-.3-3.9-1v6.1c0 3.4-2.6 5.8-5.9 5.8a5.8 5.8 0 0 1-1-11.5v3.4a2.5 2.5 0 1 0 2.4 2.5V3z" fill="currentColor" stroke="none" />
      </svg>
    );
  if (t === "zalo")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.6 1.4 4.9 3.6 6.5L5 21l3.6-1.8c1.1.3 2.2.5 3.4.5 5.5 0 10-3.8 10-8.5S17.5 3 12 3zM8.7 8.3h6.6v1.5l-4.4 4.6h4.4v1.4H8.7v-1.5l4.4-4.6H8.7z" fill="currentColor" stroke="none" fillRule="evenodd" />
      </svg>
    );
  if (t === "email")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return <span className={s.mxhChu}>{ten}</span>;
}

function Nhom({ ten, href, ds, id }: { ten: string; href?: string | null; ds: (LkHienThi | null)[]; id: string }) {
  const co = ds.filter((x): x is LkHienThi => Boolean(x));
  if (!co.length) return null;
  return (
    <details className={s.nhom} open data-chan-nhom>
      {/* Tiêu đề nhóm chỉ là chữ: liên kết nằm trong <summary> là phần tử bấm lồng nhau (axe nested-interactive) và trên
          điện thoại chạm vào tên sẽ chuyển trang thay vì mở nhóm. Liên kết trang nhóm thành mục đầu của danh sách (26/11). */}
      <summary className={s.tieuDe} id={id}>
        {ten}
        <svg className={s.mui} viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </summary>
      <ul aria-labelledby={id}>
        {href ? (
          <li>
            <a href={href}>Tất cả {ten.toLocaleLowerCase("vi")}</a>
          </li>
        ) : null}
        {co.map((x) => (
          <li key={x.href}>
            <a href={x.href}>{x.nhan}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function ChanTrang({ lh, dh }: { lh: LienHeDuLieu; dh: DieuHuongHienThi; toi?: boolean }) {
  const sp = mucTheo(dh, "/san-pham/");
  const ve = mucTheo(dh, "/ve-skv-lighting/");
  const tuyenDung = ve?.con.find((c) => /tuyen-dung/.test(c.href));
  const mxh = (lh.mangXaHoi ?? []).filter((m) => /^https:\/\//.test(m.url));

  return (
    <footer className={s.chan}>
      <div className={s.tren}>
        <section className={s.thuongHieu} aria-label={TEN_HIEN_THI}>
          <Link href="/" prefetch={false} className={s.logo}>
            {/* eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/ */}
            <img src="/images/brand/skv-logo-trang.svg" width={1487} height={925} alt="" loading="lazy" decoding="async" />
            <span>{TEN_HIEN_THI}</span>
          </Link>
          <p className={s.cau}>{GIOI_THIEU}</p>
          {/* Một hàng biểu tượng tròn (người dùng 28/11): Zalo, email, rồi các kênh mạng xã hội trong CMS. */}
          <ul className={s.mxh} aria-label="Liên hệ và mạng xã hội">
            <li>
              <a href={linkZalo(lh.zalo)} target="_blank" rel="noopener" aria-label="Zalo" title="Zalo">
                <BieuMxh ten="Zalo" />
              </a>
            </li>
            {lh.email ? (
              <li>
                <a href={`mailto:${lh.email}`} aria-label={`Email ${lh.email}`} title={lh.email}>
                  <BieuMxh ten="Email" />
                </a>
              </li>
            ) : null}
            {mxh.map((m) => (
              <li key={m.url}>
                <a href={m.url} rel="me noopener" target="_blank" aria-label={m.ten} title={m.ten}>
                  <BieuMxh ten={m.ten} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <nav className={s.dieuHuong} aria-label="Chân trang">
          <Nhom ten="Sản phẩm" href={sp?.href} ds={(sp?.con ?? []).map((c) => ({ nhan: c.nhan, href: c.href }))} id="chan-san-pham" />
          <Nhom
            ten="Khám phá"
            ds={[
              chinh(dh, "/giai-phap/", "Giải pháp"),
              chinh(dh, "/thuong-hieu/", "Thương hiệu"),
              chinh(dh, "/cong-trinh/", "Dự án"),
              chinh(dh, "/tai-nguyen/", "Tài nguyên"),
              chinh(dh, "/tin-tuc/", "Tin tức"),
            ]}
            id="chan-kham-pha"
          />
          <Nhom
            ten="Về SKV"
            ds={[
              chinh(dh, "/ve-skv-lighting/", "Giới thiệu"),
              chinh(dh, "/dich-vu/", "Dịch vụ"),
              tuyenDung ? { nhan: "Tuyển dụng", href: tuyenDung.href } : null,
              chinh(dh, "/lien-he/", "Liên hệ"),
            ]}
            id="chan-ve-skv"
          />
        </nav>
      </div>

      <div className={s.congTy}>
        <p>
          <strong>{lh.congTy ?? "SKV Lighting"}</strong>
          {lh.mst ? <span> · Mã số thuế {lh.mst}</span> : null}
          {/* 25/11 (người dùng): số điện thoại chỉ còn dạng chữ trong thông tin doanh nghiệp, không còn nút gọi. */}
          {lh.hotline ? <span> · Điện thoại {lh.hotline}</span> : null}
        </p>
        {lh.truSo ? <p>Trụ sở: {lh.truSo}</p> : null}
        {lh.vanPhong ? <p>Văn phòng: {lh.vanPhong}</p> : null}
      </div>

      <div className={s.duoi}>
        <p className={s.banQuyen}>© {TEN_HIEN_THI}</p>
        <nav aria-label="Chính sách và sơ đồ trang">
          <ul className={s.chinhSach}>
            {dh.chanTrang.map((c) => (
              <li key={c.href}>
                <a href={c.href}>{c.nhan}</a>
              </li>
            ))}
            <li>
              <Link href="/so-do-trang/" prefetch={false}>
                Sơ đồ trang
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <ChanTrangDong />
    </footer>
  );
}
