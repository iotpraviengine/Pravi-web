import Link from "next/link";

import { linkZalo, type LienHeDuLieu } from "@/globals/LienHe";
import type { DieuHuongHienThi, LkHienThi, MucHienThi } from "@/lib/dieuHuong";
import { TEN_HIEN_THI } from "@/lib/site";

import { ChanTrangDong } from "./ChanTrangDong";

/**
 * Chân trang dùng chung, đúng markup mẫu GUDRIX 2 (`footer.chan-moi.trang` trong mau-3-phong-cach/g2-giai-phap.html, CSS ở
 * src/app/(site)/g2/g2-menu.css): cột thương hiệu + ba cột liên kết (Sản phẩm · Khám phá · Về SKV), khối thông tin doanh nghiệp,
 * hàng bản quyền/chính sách. Liên kết lấy từ global Điều hướng (chỉ hiện khi trang đang sống); các trang ngoài menu đầu trang
 * (Tài nguyên, Về SKV, Dịch vụ, Tuyển dụng…) vẫn có đường vào ở đây. Không có thanh "Bản mẫu bố cục" (công cụ của bản mẫu).
 */
const GIOI_THIEU = "Bộ xử lý hình ảnh, linh kiện màn LED, đèn sân khấu và thiết bị hiệu ứng cho hội trường, sân khấu, sự kiện.";

const tatCa = (dh: DieuHuongHienThi) => [...dh.muc, ...dh.mucChan];
const mucTheo = (dh: DieuHuongHienThi, href: string): MucHienThi | undefined => tatCa(dh).find((m) => m.href === href);
/** Liên kết cấp chính nếu trang đang sống (có trong Điều hướng); `nhan` là chữ hiển thị ở chân trang. */
const chinh = (dh: DieuHuongHienThi, href: string, nhan: string): LkHienThi | null => (mucTheo(dh, href)?.href ? { nhan, href } : null);

/** Các trang con của một mục (trước đây nằm trong menu xổ "Tài nguyên", "Về SKV"), bỏ những trang đã có chỗ khác. */
const conCua = (m: MucHienThi | undefined, bo: string[]): LkHienThi[] => (m?.con ?? []).filter((c) => !bo.includes(c.href)).map((c) => ({ nhan: c.nhan, href: c.href }));

/** Biểu tượng mạng xã hội: bốn biểu tượng nét mảnh của mẫu (Zalo, email, YouTube, TikTok); kênh khác (Facebook…) cùng cỡ, nét đầy. */
function BieuMxh({ ten }: { ten: string }) {
  const t = ten.toLowerCase();
  if (t === "zalo")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.6 1.3 4.9 3.4 6.5L4.8 21l3.3-1.7c1.2.4 2.5.6 3.9.6 5.5 0 10-3.9 10-8.7S17.5 3 12 3Z" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M7.5 9.5h3l-3 4h3M13 9.5v4M15.5 9.5v4h2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (t === "email")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  if (t.includes("youtube"))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="m10 9 5 3-5 3Z" fill="currentColor" />
      </svg>
    );
  if (t.includes("tiktok"))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  if (t.includes("facebook"))
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 8.5V7c0-.8.5-1 1-1h2V3h-3c-2.8 0-4 1.8-4 4.2v1.3H8V12h2v9h4v-9h2.6l.4-3.5z" fill="currentColor" stroke="none" />
      </svg>
    );
  return <b aria-hidden="true">{ten.slice(0, 2)}</b>;
}

function Cot({ ten, href, ds, id }: { ten: string; href?: string | null; ds: (LkHienThi | null)[]; id: string }) {
  const co = ds.filter((x): x is LkHienThi => Boolean(x));
  if (!co.length) return null;
  return (
    <div>
      <h3>
        <button type="button" aria-expanded="true" aria-controls={id}>
          {ten}
        </button>
      </h3>
      <ul id={id}>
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
    </div>
  );
}

export function ChanTrang({ lh, dh }: { lh: LienHeDuLieu; dh: DieuHuongHienThi; toi?: boolean }) {
  const sp = mucTheo(dh, "/san-pham/");
  const ve = mucTheo(dh, "/ve-skv-lighting/");
  const tn = mucTheo(dh, "/tai-nguyen/");
  const tuyenDung = ve?.con.find((c) => /tuyen-dung/.test(c.href));
  const mxh = (lh.mangXaHoi ?? []).filter((m) => /^https:\/\//.test(m.url));

  return (
    <footer className="chan-moi trang">
      <div className="tren">
        <div>
          <Link className="ten" href="/" prefetch={false}>
            {/* eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/ */}
            <img src="/images/brand/skv-logo-chinh-thuc.svg" alt="" width={46} height={29} loading="lazy" decoding="async" />
            {TEN_HIEN_THI}
          </Link>
          <p className="mo-ta">{GIOI_THIEU}</p>
          <p className="nhan-mxh">Liên hệ với SKV</p>
          <div className="mxh">
            <a href={linkZalo(lh.zalo)} target="_blank" rel="noopener" aria-label="Zalo">
              <BieuMxh ten="Zalo" />
            </a>
            {lh.email ? (
              <a href={`mailto:${lh.email}`} aria-label={`Email ${lh.email}`}>
                <BieuMxh ten="Email" />
              </a>
            ) : null}
            {mxh.map((m) => (
              <a key={m.url} href={m.url} rel="me noopener" target="_blank" aria-label={m.ten}>
                <BieuMxh ten={m.ten} />
              </a>
            ))}
          </div>
        </div>

        <Cot id="chan-ds-0" ten="Sản phẩm" href={sp?.href} ds={(sp?.con ?? []).map((c) => ({ nhan: c.nhan, href: c.href }))} />
        <Cot
          id="chan-ds-1"
          ten="Khám phá"
          ds={[
            chinh(dh, "/giai-phap/", "Giải pháp"),
            chinh(dh, "/thuong-hieu/", "Thương hiệu"),
            chinh(dh, "/cong-trinh/", "Dự án"),
            // Tin tức nằm trong menu đầu trang (không còn là mục con của Tài nguyên): luôn có lối vào ở chân trang.
            { nhan: "Tin tức", href: "/tin-tuc/" },
            chinh(dh, "/tai-nguyen/", "Tài nguyên"),
            ...conCua(tn, ["/tin-tuc/"]),
          ]}
        />
        <Cot
          id="chan-ds-2"
          ten="Về SKV"
          ds={[
            chinh(dh, "/ve-skv-lighting/", "Giới thiệu"),
            ...conCua(ve, ["/ve-skv-lighting/tuyen-dung/"]),
            chinh(dh, "/dich-vu/", "Dịch vụ"),
            tuyenDung ? { nhan: "Tuyển dụng", href: tuyenDung.href } : null,
            chinh(dh, "/lien-he/", "Liên hệ"),
          ]}
        />
      </div>

      <div className="cty">
        <p>
          {TEN_HIEN_THI} (SKV Lighting) là thương hiệu của <b>{lh.congTy ?? "SKV Lighting"}</b>
          {lh.mst ? <> · Mã số thuế {lh.mst}</> : null}
          {/* 25/11 (người dùng): số điện thoại chỉ còn dạng chữ trong thông tin doanh nghiệp, không còn nút gọi. */}
          {lh.hotline ? <> · Điện thoại {lh.hotline}</> : null}
        </p>
        {lh.truSo ? <p>Trụ sở: {lh.truSo}</p> : null}
        {lh.vanPhong ? <p>Văn phòng: {lh.vanPhong}</p> : null}
      </div>

      <div className="day">
        <span>© {TEN_HIEN_THI}</span>
        {dh.chanTrang.map((c) => (
          <a key={c.href} href={c.href}>
            {c.nhan}
          </a>
        ))}
        <Link href="/so-do-trang/" prefetch={false}>
          Sơ đồ trang
        </Link>
      </div>
      <ChanTrangDong />
    </footer>
  );
}
