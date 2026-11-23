import { TUYEN_DUNG, VIDEO_CONG_TY } from "@/lib/noi-dung-ve-skv";

import { AnhThat, Khoi, MuiTen, ViTri } from "./chung";
import { VideoNhung } from "./VideoNhung";
import v from "./ve-skv.module.css";

/**
 * /ve-skv-lighting/tuyen-dung/ (23/11): ảnh banner, giới thiệu, vì sao chọn SKV, lợi ích (danh sách hai cột), vị trí đang
 * tuyển (mỗi vị trí một <article> có h3), hai video công ty, liên hệ phòng nhân sự. Chữ từ src/lib/noi-dung-ve-skv.ts.
 */
export function TrangTuyenDung() {
  const td = TUYEN_DUNG;
  const thu = (vt: string) =>
    `mailto:${td.lienHe.email}?subject=${encodeURIComponent(`Ứng tuyển: ${vt}`)}`;
  return (
    <main className={`container ${v.trang}`}>
      <article>
        <header className={v.mo}>
          <ViTri
            ds={[
              { nhan: "Về SKV Lighting", href: "/ve-skv-lighting/" },
              { nhan: "Tuyển dụng" },
            ]}
          />
          <div className={v.moChu}>
            <h1 className={v.h1}>{td.tieuDe}</h1>
            <p className={v.dan}>{td.dan}</p>
            <div className={v.hanhDong}>
              <a className="btn btn-primary" href="#vi-tri">
                Xem vị trí đang tuyển
              </a>
              <a
                className="btn btn-secondary"
                href={`mailto:${td.lienHe.email}`}
              >
                Gửi CV
              </a>
            </div>
          </div>
        </header>
        <figure className={v.banner}>
          <AnhThat
            a={td.banner}
            sizes="(min-width: 1440px) 1360px, 100vw"
            uuTien
          />
        </figure>

        <Khoi id="gioi-thieu" tieuDe="Về công ty" bo="hai">
          <div className={v.chu}>
            <p className={v.chuNhan}>{td.gioiThieuTieuDe}</p>
            {td.gioiThieu.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </Khoi>

        <Khoi
          id="video-skv"
          tieuDe="SKV qua video"
          dan={<p>Tổng kết năm và tất niên của tập thể SKV.</p>}
        >
          <ul className={v.luoiVideo}>
            {VIDEO_CONG_TY.map((x) => (
              <li key={x.id}>
                <VideoNhung id={x.id} ten={x.ten} />
                <p className={v.videoTen}>{x.ten}</p>
              </li>
            ))}
          </ul>
        </Khoi>
        <section className={`${v.khoi} ${v.daiNhat}`} aria-labelledby="tai-sao">
          <h2 id="tai-sao" className={v.h2}>
            Tại sao chọn SKV?
          </h2>
          <div className={v.baCot}>
            {td.taiSao.map((x) => (
              <div key={x.ten}>
                <h3 className={v.h3}>{x.ten}</h3>
                <p>{x.van}</p>
              </div>
            ))}
          </div>
        </section>

        <Khoi id="loi-ich" tieuDe="Lợi ích khi gia nhập SKV" bo="hai">
          <dl className={v.loiIch}>
            {td.loiIch.map((x) => (
              <div key={x.ten}>
                <dt>{x.ten}</dt>
                <dd>{x.van}</dd>
              </div>
            ))}
          </dl>
        </Khoi>

        <Khoi id="vi-tri" tieuDe="Vị trí đang tuyển">
          <div className={v.viTri}>
            {td.viTri.map((x) => (
              <article key={x.ten} className={v.viTriMuc}>
                <h3 className={v.h3}>{x.ten}</h3>
                <p>{x.van}</p>
                <p className={v.viTriLk}>
                  {x.moTa ? (
                    <a href={x.moTa} className={v.lienKetMui}>
                      Xem mô tả công việc <MuiTen />
                    </a>
                  ) : null}
                  <a href={thu(x.ten)} className={v.lienKetPhu}>
                    Ứng tuyển qua email
                  </a>
                </p>
              </article>
            ))}
          </div>
        </Khoi>
      </article>

      <section className={v.ket} aria-labelledby="lien-he-tuyen-dung">
        <div className={v.ketChu}>
          <h2 id="lien-he-tuyen-dung" className={v.h2}>
            Gửi CV cho SKV
          </h2>
          <p>{td.lienHe.van}</p>
          <p className={v.ketPhu}>{td.lienHe.ket}</p>
          <div className={v.hanhDong}>
            <a className="btn btn-primary" href={`mailto:${td.lienHe.email}`}>
              Gửi CV qua email
            </a>
            <a className="btn btn-secondary" href={td.lienHe.tel}>
              Gọi phòng nhân sự
            </a>
          </div>
        </div>
        <dl className={v.ketLienHe}>
          <div>
            <dt>Email nhận CV</dt>
            <dd>
              <a href={`mailto:${td.lienHe.email}`}>{td.lienHe.email}</a>
            </dd>
          </div>
          <div>
            <dt>Phòng nhân sự</dt>
            <dd>
              <a href={td.lienHe.tel}>{td.lienHe.dienThoai}</a>
            </dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
