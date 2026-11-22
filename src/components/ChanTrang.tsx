import Link from "next/link";

import { linkZalo, soTel, type LienHeDuLieu } from "@/globals/LienHe";
import { tatCaMuc, type DieuHuongHienThi, type MucHienThi } from "@/lib/dieuHuong";

import s from "./ChanTrang.module.css";

/**
 * Chân trang dùng chung cho trang chủ (nền tối) và trang con (nền sáng). Người dùng 22/11: "chân trang của Apple gọn như này",
 * cần dòng Sơ đồ trang.
 * - Bố cục theo chân trang Apple: 5 cột, mỗi cột có một hoặc vài nhóm, nhóm nào cũng có tiêu đề (bấm được, tới trang tổng mục).
 * - Dưới các cột: một dòng liên hệ, thông tin công ty, rồi hàng cuối gồm bản quyền, chính sách và Sơ đồ trang.
 * - Nhóm lấy từ global Điều hướng (đầu trang + chân trang), nên sửa menu trong CMS thì chân trang theo. Mục chưa xếp cột
 *   nào thì vào cột cuối, không bị mất.
 */
const COT: string[][] = [
  ["/san-pham/"],
  ["/giai-phap/"],
  ["/thuong-hieu/"],
  ["/dich-vu/", "/tin-tuc/", "/cong-trinh/"],
  ["/tai-nguyen/", "/ve-skv-lighting/", "/lien-he/"],
];
/** Nhóm dài hơn thì cắt và thêm dòng "Xem tất cả" (Sơ đồ trang có đủ). */
const TOI_DA = 11;

type Nhom = MucHienThi & { href: string };

export function ChanTrang({ lh, dh, toi = false }: { lh: LienHeDuLieu; dh: DieuHuongHienThi; toi?: boolean }) {
  const nhom = tatCaMuc(dh).filter((m): m is Nhom => Boolean(m.href));
  const daXep = new Set(COT.flat());
  const cot = COT.map((ds) => ds.map((h) => nhom.find((m) => m.href === h)).filter((m): m is Nhom => Boolean(m)));
  const conLai = nhom.filter((m) => !daXep.has(m.href));
  if (conLai.length) cot[cot.length - 1].push(...conLai);
  const tel = soTel(lh.hotline);
  const mxh = (lh.mangXaHoi ?? []).filter((m) => /^https:\/\//.test(m.url));
  const diaChi = [lh.truSo ? `Trụ sở: ${lh.truSo}` : "", lh.vanPhong ? `Văn phòng: ${lh.vanPhong}` : ""].filter(Boolean).join(" · ");

  return (
    <footer className={`${s.chan} ${toi ? s.toi : ""}`}>
      <nav className={s.luoi} aria-label="Chân trang">
        {cot
          .filter((c) => c.length)
          .map((c) => (
            <div className={s.cot} key={c[0].href}>
              {c.map((m) => (
                <div className={s.nhom} key={m.href}>
                  <h2 className={s.tieuDe}>
                    <a href={m.href}>{m.nhan}</a>
                  </h2>
                  {m.con.length ? (
                    <ul>
                      {m.con.slice(0, TOI_DA).map((x) => (
                        <li key={x.href}>
                          <a href={x.href}>{x.nhan}</a>
                        </li>
                      ))}
                      {m.con.length > TOI_DA ? (
                        <li>
                          <a href={m.href} className={s.xemHet}>
                            Xem tất cả
                          </a>
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
      </nav>

      <p className={s.lienHe}>
        Cần tư vấn? Gọi <a href={tel}>{lh.hotline}</a>
        {lh.dienThoai ? (
          <>
            {" "}
            hoặc <a href={soTel(lh.dienThoai)}>{lh.dienThoai}</a>
          </>
        ) : null}
        , nhắn <a href={linkZalo(lh.zalo)}>Zalo</a>, gửi mail tới <a href={`mailto:${lh.email}`}>{lh.email}</a> hoặc{" "}
        <Link href="/bao-gia/">nhận báo giá</Link>.
      </p>

      <div className={s.duoi}>
        <div className={s.congTy}>
          {lh.congTy ? (
            <p>
              SKV Lighting là thương hiệu của {lh.congTy}
              {lh.mst ? ` · Mã số thuế ${lh.mst}` : ""}
            </p>
          ) : null}
          {diaChi ? <p>{diaChi}</p> : null}
        </div>
        <div className={s.hangCuoi}>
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
          {mxh.length ? (
            <ul className={s.mxh} aria-label="Mạng xã hội">
              {mxh.map((m) => (
                <li key={m.url}>
                  <a href={m.url} rel="me noopener">
                    {m.ten}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
