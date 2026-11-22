import type { Metadata } from "next";
import Link from "next/link";

import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";
import { siteUrl } from "@/lib/site";

import s from "./so-do-trang.module.css";

export const metadata: Metadata = {
  title: "Sơ đồ trang",
  description: "Sơ đồ trang web SKV Lighting: sản phẩm, giải pháp, thương hiệu, dịch vụ, tin tức, tài nguyên, chính sách.",
  alternates: { canonical: `${siteUrl}/so-do-trang/` },
  other: { "skv:id": "tuyen-co-dinh:so-do-trang" },
};

/**
 * Sơ đồ trang cho người đọc (người dùng 22/11: chân trang phải có dòng Sơ đồ trang). Lấy từ global Điều hướng giống menu và
 * chân trang, nên chỉ có trang đang sống; nhóm sản phẩm hiện cả cấp con. Bản cho máy tìm kiếm vẫn là /sitemap.xml.
 */
export default async function SoDoTrang() {
  const dh = await docDieuHuong();
  const tatCa = tatCaMuc(dh).filter((m) => m.href);
  // Mục có trang con thành nhóm riêng; mục đơn (Dự án, Liên hệ…) gom vào "Trang khác" cho khỏi trống ô.
  const nhom = tatCa.filter((m) => m.con.length);
  const chinh = [
    { nhan: "Trang chủ", href: "/" },
    ...tatCa.filter((m) => !m.con.length).map((m) => ({ nhan: m.nhan, href: m.href! })),
    { nhan: "Nhận báo giá", href: "/bao-gia/" },
    { nhan: "Tìm kiếm", href: "/tim-kiem/" },
  ];
  return (
    <main className={`container ${s.trang}`}>
      <h1 className="headline center">Sơ đồ trang</h1>
      <p className={`lead center ${s.dan}`}>Mọi mục trên web SKV Lighting, xếp theo nhóm.</p>
      <div className={s.luoi}>
        {nhom.map((m) => (
          <section key={m.href} className={s.nhom} aria-labelledby={`sd-${m.href!.replace(/\W/g, "")}`}>
            <h2 id={`sd-${m.href!.replace(/\W/g, "")}`}>
              <Link href={m.href!} prefetch={false}>
                {m.nhan}
              </Link>
            </h2>
            <ul>
                {m.con.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href} prefetch={false}>
                      {c.nhan}
                    </Link>
                    {c.con.length ? (
                      <ul>
                        {c.con.map((x) => (
                          <li key={x.href}>
                            <Link href={x.href} prefetch={false}>
                              {x.nhan}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
            </ul>
          </section>
        ))}
        <section className={s.nhom} aria-labelledby="sd-khac">
          <h2 id="sd-khac">Trang khác</h2>
          <ul>
            {chinh.map((c) => (
              <li key={c.href}>
                <Link href={c.href} prefetch={false}>
                  {c.nhan}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {dh.chanTrang.length ? (
          <section className={s.nhom} aria-labelledby="sd-chinh-sach">
            <h2 id="sd-chinh-sach">Chính sách</h2>
            <ul>
              {dh.chanTrang.map((c) => (
                <li key={c.href}>
                  <Link href={c.href} prefetch={false}>
                    {c.nhan}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  );
}
