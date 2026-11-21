import Link from "next/link";

import { conSoDaXacMinh } from "@/globals/GioiThieuSKV";
import { hrefSong } from "@/lib/dichSong";
import { docGioiThieu } from "@/lib/gioiThieu";

import s from "./mau-trang.module.css";

/**
 * Khối "Chúng tôi là ai" (global gioi-thieu-skv). Liên kết chỉ hiện khi trỏ tới trang đang sống (không dẫn tới 404);
 * con số trống thì không hiện.
 */
export async function KhoiChungToiLaAi({ trangHienTai, gon = false }: { trangHienTai?: string; gon?: boolean } = {}) {
  const { gt, song } = await docGioiThieu();
  if (!gt.doan) return null;
  const conSo = (gt.conSo ?? []).filter(conSoDaXacMinh); // chỉ con số đã xác nhận (Codex R-02)
  const lienKet = hrefSong(gt.lienKet, song);
  return (
    <section className={`${s.khoi} ${s.chungToi} ${s.dai}`} aria-labelledby="chung-toi-la-ai">
      <h2 id="chung-toi-la-ai">{gt.tieuDe || "Chúng tôi là ai"}</h2>
      <p className={s.chungToiDoan}>{gt.doan}</p>
      {conSo.length ? (
        <dl className={s.chungToiSo}>
          {conSo.map((c) => (
            <div key={c.nhan}>
              <dt>{c.nhan}</dt>
              <dd>{c.so}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {/* Fable F-05: trang dịch vụ con đã tự nói SKV làm gì → bản gọn bỏ 3 ô "chúng tôi làm gì". */}
      {!gon && gt.viecLam?.length ? (
        <ul className={s.chungToiViec}>
          {gt.viecLam.map((v) => {
            const dich = hrefSong(v.url, song);
            const href = dich && dich !== trangHienTai ? dich : null; // không tự dẫn về chính trang đang xem
            return (
              <li key={v.ten}>
                <h3>{href ? <Link href={href}>{v.ten}</Link> : v.ten}</h3>
                {v.moTa ? <p>{v.moTa}</p> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {gt.daThiCongCho ? (
        <p className={s.chungToiKhach}>
          <span>Đã thi công cho</span> {gt.daThiCongCho}
        </p>
      ) : null}
      {lienKet ? (
        <p>
          <Link href={lienKet}>Tìm hiểu về SKV →</Link>
        </p>
      ) : null}
    </section>
  );
}
