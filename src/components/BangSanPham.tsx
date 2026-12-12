import Link from "next/link";

import { chuCau } from "@/lib/chuCau";
import type { MucHienThi } from "@/lib/dieuHuong";

/**
 * Bảng xổ "Sản phẩm" ở đầu trang (Mạnh 12/12: "để lại cái Sản phẩm sổ xuống giống như cũ"). Dựng lại bảng của menu cũ
 * (MenuChinh trước b5b2b20, 30/11–05/12): cột logo hãng hẹp bên trái (tiêu đề "Thương hiệu" tới /thuong-hieu/, ô logo nền trắng
 * viền mảnh, rê chuột viền cam) + các nhóm sản phẩm chữ đậm chảy theo cột, nhóm con ngay dưới. CSS: src/app/(site)/g2/menu-san-pham.css.
 * Hành vi (rê chuột mở có trễ, bấm mũi tên, Esc, bấm ra ngoài) ở MenuDong.
 */

/** Logo hãng bản nền sáng (public/images/menu/logo-sang/). Hãng chưa có logo thì hiện tên. */
const LOGO: Record<string, string> = {
  novastar: "novastar",
  "g-energy": "g-energy",
  pixelhue: "pixelhue",
  "boe-mled": "boe",
  ledman: "ledman",
  djpower: "djpower",
  muxwave: "muxwave",
  gloshine: "gloshine",
  "yellow-river": "yellow-river",
  magnimage: "magnimage",
  filmbase: "filmbase",
};
const slugCua = (href: string) => href.replace(/^\/|\/$/g, "");

export type DuLieuSp = { sp: MucHienThi; hang?: MucHienThi };

const Mui = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
  </svg>
);

function LuoiLogo({ hang }: { hang: MucHienThi }) {
  return (
    <ul className="bsp-logo">
      {hang.con.map((c) => {
        const logo = LOGO[slugCua(c.href)];
        return (
          <li key={c.href}>
            <a href={c.href} aria-label={c.nhan} title={c.nhan}>
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/
                <img src={`/images/menu/logo-sang/${logo}.webp`} alt="" loading="lazy" decoding="async" />
              ) : (
                <span>{c.nhan}</span>
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Mục "Sản phẩm" trên hàng menu: tên tới trang tổng, mũi tên bên cạnh mở bảng (máy tính) hoặc danh sách (điện thoại). */
export function MucSanPham({ id, lan, children }: { id: string; lan?: boolean; children?: React.ReactNode }) {
  return (
    <div className="bsp-muc" data-muc-sp="">
      <Link href="/san-pham/" prefetch={false} data-muc="">
        {lan ? (
          <span className="lan">
            <i>Sản phẩm</i>
            <i aria-hidden="true">Sản phẩm</i>
          </span>
        ) : (
          "Sản phẩm"
        )}
      </Link>
      <button type="button" className="bsp-mo" aria-expanded="false" aria-controls={id} data-mo-sp="">
        <span className="sr-only">Mở danh sách Sản phẩm</span>
        <Mui />
      </button>
      {children}
    </div>
  );
}

/** Bảng xổ máy tính (neo theo thanh đầu trang, rộng bằng thanh). */
export function BangSanPham({ id, du }: { id: string; du: DuLieuSp }) {
  const nhom = du.sp.conMenu ?? du.sp.con;
  return (
    <div className="bsp-bang" id={id} data-bang-sp="" hidden>
      <div className={du.hang?.con.length ? "bsp-khung" : undefined}>
        {du.hang?.con.length ? (
          <div className="bsp-hang">
            {du.hang.href ? (
              <a href={du.hang.href} className="bsp-tieu">
                {du.hang.nhan}
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              </a>
            ) : (
              <p className="bsp-tieu">{du.hang.nhan}</p>
            )}
            <LuoiLogo hang={du.hang} />
          </div>
        ) : null}
        <ul className="bsp-nhom">
          {nhom.map((c) => (
            <li key={c.href}>
              <a href={c.href} className="bsp-dau-nhom">
                {c.nhan}
              </a>
              {c.con.length ? (
                <ul>
                  {c.con.map((x) => (
                    <li key={x.href}>
                      <a href={x.href}>{chuCau(x.nhan)}</a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Danh sách mở trong menu điện thoại, ngay dưới mục Sản phẩm: các nhóm (nhóm con đóng/mở riêng) rồi lưới logo hãng. */
export function DsSanPhamDiDong({ id, du }: { id: string; du: DuLieuSp }) {
  const nhom = du.sp.conMenu ?? du.sp.con;
  return (
    <div className="bsp-dd" id={id} data-dd-sp="" hidden>
      <ul className="bsp-dd-nhom">
        {nhom.map((c) => (
          <li key={c.href}>
            <a href={c.href}>{c.nhan}</a>
            {c.con.length ? (
              <details>
                <summary>
                  <span className="sr-only">Mở danh sách {c.nhan}</span>
                  <Mui />
                </summary>
                <ul>
                  {c.con.map((x) => (
                    <li key={x.href}>
                      <a href={x.href}>{chuCau(x.nhan)}</a>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </li>
        ))}
      </ul>
      {du.hang?.con.length ? (
        <div className="bsp-dd-hang">
          {du.hang.href ? <a href={du.hang.href} className="bsp-tieu">{du.hang.nhan}</a> : <p className="bsp-tieu">{du.hang.nhan}</p>}
          <LuoiLogo hang={du.hang} />
        </div>
      ) : null}
    </div>
  );
}
