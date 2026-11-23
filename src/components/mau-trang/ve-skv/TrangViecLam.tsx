import Link from "next/link";
import { TUYEN_DUNG, VIEC_THIET_KE } from "@/lib/noi-dung-ve-skv";

import { ViTri } from "./chung";
import v from "./ve-skv.module.css";

/** /ve-skv-lighting/tuyen-dung/thiet-ke-do-hoa/ (23/11): mô tả công việc — cột chữ đọc, cột bên cố định có cách ứng tuyển. */
export function TrangViecLam() {
  const vl = VIEC_THIET_KE;
  const lh = TUYEN_DUNG.lienHe;
  const muc: { id: string; ten: string; ds: string[] }[] = [
    { id: "mo-ta", ten: "Mô tả công việc", ds: vl.moTa },
    { id: "yeu-cau", ten: "Yêu cầu công việc", ds: vl.yeuCau },
    { id: "che-do", ten: "Chế độ đãi ngộ", ds: vl.cheDo },
  ];
  const thu = `mailto:${lh.email}?subject=${encodeURIComponent(`Ứng tuyển: ${vl.tieuDe}`)}`;
  return (
    <main className={`container ${v.trang}`}>
      <article>
        <header className={v.mo}>
          <ViTri
            ds={[
              { nhan: "Về SKV Lighting", href: "/ve-skv-lighting/" },
              { nhan: "Tuyển dụng", href: "/ve-skv-lighting/tuyen-dung/" },
              { nhan: vl.tieuDe },
            ]}
          />
          <div className={v.moChu}>
            <h1 className={v.h1}>{vl.tieuDe}</h1>
            <p className={v.dan}>{vl.dan}</p>
          </div>
        </header>
        <div className={v.viec}>
          <div className={v.viecChu}>
            {muc.map((m) => (
              <section key={m.id} aria-labelledby={m.id} className={v.viecMuc}>
                <h2 id={m.id} className={v.h2Nho}>
                  {m.ten}
                </h2>
                <ul className={v.dsCham}>
                  {m.ds.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <aside className={v.viecBen} aria-labelledby="ung-tuyen">
            <h2 id="ung-tuyen" className={v.h2Nho}>
              Ứng tuyển ngay
            </h2>
            <p>{vl.ungTuyen}</p>
            <dl className={v.viecLienHe}>
              <div>
                <dt>CV gửi về</dt>
                <dd>
                  <a href={thu}>{lh.email}</a>
                </dd>
              </div>
              <div>
                <dt>Phòng nhân sự</dt>
                <dd>
                  <a href={lh.tel}>{lh.dienThoai}</a>
                </dd>
              </div>
              <div>
                <dt>Địa chỉ</dt>
                <dd>{vl.diaChi}</dd>
              </div>
            </dl>
            <a className="btn btn-primary" href={thu}>
              Gửi CV qua email
            </a>
          </aside>
        </div>
      </article>
      <p className={v.quayLai}>
        <Link prefetch={false} href="/ve-skv-lighting/tuyen-dung/">← Các vị trí khác đang tuyển</Link>
      </p>
    </main>
  );
}
