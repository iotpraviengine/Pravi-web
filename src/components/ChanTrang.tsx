import Link from "next/link";

import { linkZalo, soTel, type LienHeDuLieu } from "@/globals/LienHe";
import { chuCau } from "@/lib/chuCau";
import { laHangMucThuongHieu, thuTuHang } from "@/lib/hangChinhThuc";
import type { DieuHuongHienThi, LkHienThi, MucHienThi } from "@/lib/dieuHuong";

import { ChanTrangDong } from "./ChanTrangDong";
import s from "./ChanTrang.module.css";

/**
 * Chân trang dùng chung (trang chủ + trang con) — thiết kế lại 23/11: nền than đậm, chữ sáng dịu, cam đỏ tiết chế.
 * Ba phần: (1) điều hướng 3 cột + cột Liên hệ (hotline nổi bật, điện thoại, Zalo, email, Nhận báo giá — đều bấm được);
 * (2) thông tin doanh nghiệp (tên công ty, MST, trụ sở, văn phòng — đúng dữ liệu global Liên hệ); (3) bản quyền, chính
 * sách, Sơ đồ trang. Nhóm điều hướng lấy từ global Điều hướng (sửa menu trong CMS thì chân trang theo). Điện thoại: nhóm
 * điều hướng thu gọn được (ChanTrangDong), cột Liên hệ lên đầu. Không JavaScript: mọi nhóm mở sẵn.
 */
const SO_HANG = 6; // số thương hiệu ưu tiên hiện ở chân trang (theo thứ tự mục Thương hiệu của sườn)
const SO_GIAI_PHAP = 6;

type Nhom = { ten: string; href: string | null; ds: LkHienThi[]; tatCa?: { nhan: string; href: string }; tenRieng?: boolean };

const tim = (dh: DieuHuongHienThi, href: string): MucHienThi | undefined => [...dh.muc, ...dh.mucChan].find((m) => m.href === href);
const lk = (m?: MucHienThi) => (m ? m.con.map((c) => ({ nhan: c.nhan, href: c.href })) : []);

function KhoiNhom({ n, id }: { n: Nhom; id: string }) {
  if (!n.ds.length && !n.href) return null;
  return (
    <details className={s.nhom} open data-chan-nhom>
      <summary className={s.tieuDe} id={id}>
        {n.ten}
        <svg className={s.mui} viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </summary>
      <ul aria-labelledby={id}>
        {n.ds.map((x) => (
          <li key={x.href}>
            <a href={x.href}>{n.tenRieng ? x.nhan : chuCau(x.nhan)}</a>
          </li>
        ))}
        {n.tatCa ? (
          <li>
            <a href={n.tatCa.href} className={s.xemHet}>
              {n.tatCa.nhan}
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h9.5M8.5 4 12.5 8l-4 4" />
              </svg>
            </a>
          </li>
        ) : null}
      </ul>
    </details>
  );
}

export function ChanTrang({ lh, dh }: { lh: LienHeDuLieu; dh: DieuHuongHienThi; toi?: boolean }) {
  const sp = tim(dh, "/san-pham/");
  const th = tim(dh, "/thuong-hieu/");
  const gp = tim(dh, "/giai-phap/");
  const dv = tim(dh, "/dich-vu/");
  const tn = tim(dh, "/tai-nguyen/");
  const ve = tim(dh, "/ve-skv-lighting/");
  const duAn = tim(dh, "/cong-trinh/");
  const tin = tim(dh, "/tin-tuc/");
  const lienHeTrang = tim(dh, "/lien-he/");

  const hang = lk(th)
    .filter((h) => laHangMucThuongHieu(h.href.replace(/^\/|\/$/g, "")))
    .sort((a, b) => thuTuHang(a.href.replace(/^\/|\/$/g, "")) - thuTuHang(b.href.replace(/^\/|\/$/g, "")));
  const giaiPhap = lk(gp);

  const cot: Nhom[][] = [
    [
      { ten: "Sản phẩm", href: sp?.href ?? "/san-pham/", ds: lk(sp), tatCa: { nhan: "Toàn bộ sản phẩm", href: sp?.href ?? "/san-pham/" } },
      ...(th ? [{ ten: "Thương hiệu", tenRieng: true, href: th.href, ds: hang.slice(0, SO_HANG), tatCa: th.href ? { nhan: `Tất cả ${lk(th).length} thương hiệu`, href: th.href } : undefined }] : []),
    ],
    [
      ...(gp
        ? [{ ten: "Giải pháp", href: gp.href, ds: giaiPhap.slice(0, SO_GIAI_PHAP), tatCa: gp.href && giaiPhap.length > SO_GIAI_PHAP ? { nhan: "Tất cả giải pháp", href: gp.href } : undefined }]
        : []),
      ...(dv ? [{ ten: "Dịch vụ", href: dv.href, ds: lk(dv) }] : []),
    ],
    [
      ...(tn ? [{ ten: "Tài nguyên", href: tn.href, ds: lk(tn) }] : []),
      {
        ten: "Về SKV",
        href: ve?.href ?? null,
        ds: [
          ...(ve?.href ? [{ nhan: "Giới thiệu SKV Lighting", href: ve.href }] : []),
          ...lk(ve),
          ...(duAn?.href ? [{ nhan: "Dự án đã làm", href: duAn.href }] : []),
          ...(tin?.href ? [{ nhan: "Tin tức", href: tin.href }] : []),
          ...lk(tin),
        ].filter((x, i, a) => a.findIndex((y) => y.href === x.href) === i),
      },
    ],
  ];

  const tel = soTel(lh.hotline);
  const mxh = (lh.mangXaHoi ?? []).filter((m) => /^https:\/\//.test(m.url));

  return (
    <footer className={s.chan}>
      <div className={s.tren}>
        <section className={s.lienHe} aria-labelledby="chan-lien-he">
          <h2 id="chan-lien-he" className={s.tieuDeLh}>
            Liên hệ và hỗ trợ
          </h2>
          <a href={tel} className={s.hotline}>
            <span className={s.nhanNho}>Hotline tư vấn, báo giá</span>
            <span className={s.soLon}>{lh.hotline}</span>
          </a>
          <ul className={s.kenh}>
            {lh.dienThoai ? (
              <li>
                <a href={soTel(lh.dienThoai)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
                  </svg>
                  <span>
                    <span className={s.nhanNho}>Điện thoại văn phòng</span>
                    {lh.dienThoai}
                  </span>
                </a>
              </li>
            ) : null}
            <li>
              <a href={linkZalo(lh.zalo)} target="_blank" rel="noopener">
                <span className={s.oZalo} aria-hidden="true">
                  Zalo
                </span>
                <span>
                  <span className={s.nhanNho}>Nhắn Zalo</span>
                  {lh.zalo.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3")}
                </span>
              </a>
            </li>
            {lh.email ? (
              <li>
                <a href={`mailto:${lh.email}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3.5 6.5h17v11h-17z" fill="none" />
                    <path d="m4 7 8 6 8-6" fill="none" />
                  </svg>
                  <span>
                    <span className={s.nhanNho}>Email</span>
                    {lh.email}
                  </span>
                </a>
              </li>
            ) : null}
          </ul>
          <Link href="/bao-gia/" className={s.nutBaoGia}>
            Nhận báo giá
          </Link>
          {lienHeTrang?.href ? (
            <a href={lienHeTrang.href} className={s.xemHet}>
              Trang liên hệ
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h9.5M8.5 4 12.5 8l-4 4" />
              </svg>
            </a>
          ) : null}
        </section>

        <nav className={s.dieuHuong} aria-label="Chân trang">
          {cot.map((c, i) => (
            <div key={i} className={s.cot}>
              {c.map((n) => (
                <KhoiNhom key={n.ten} n={n} id={`chan-${n.ten.replace(/\s+/g, "-").toLowerCase()}`} />
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className={s.giua}>
        <div className={s.congTy}>
          <p className={s.tenCty}>
            SKV Lighting là thương hiệu của <strong>{lh.congTy ?? "SKV Lighting"}</strong>
          </p>
          <dl className={s.ttCty}>
            {lh.mst ? (
              <div>
                <dt>Mã số thuế</dt>
                <dd>{lh.mst}</dd>
              </div>
            ) : null}
            {lh.truSo ? (
              <div>
                <dt>Trụ sở</dt>
                <dd>{lh.truSo}</dd>
              </div>
            ) : null}
            {lh.vanPhong ? (
              <div>
                <dt>Văn phòng</dt>
                <dd>{lh.vanPhong}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        {mxh.length ? (
          <ul className={s.mxh} aria-label="Mạng xã hội">
            {mxh.map((m) => (
              <li key={m.url}>
                <a href={m.url} rel="me noopener" target="_blank">
                  {m.ten}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className={s.duoi}>
        <p className={s.banQuyen}>© SKV Lighting</p>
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
