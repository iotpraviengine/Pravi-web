import Link from "next/link";
import {
  CONG_TY,
  DINH_HUONG,
  DOI_NGU_DAN,
  THU_NGO,
  ANH_SAN_KHAU,
} from "@/lib/noi-dung-ve-skv";

import {
  AnhThat,
  DaiThuongHieu,
  KetThuc,
  Khoi,
  LuoiNhanSu,
  MoDau,
  MuiTen,
  VanHoa,
} from "./chung";
import v from "./ve-skv.module.css";

/**
 * /ve-skv-lighting/loi-gioi-thieu/ (23/11): mở đầu, thư ngỏ của CEO (cột thư đọc được, thẻ CEO bên cạnh, chữ ký giữ
 * nguyên), sứ mệnh / tầm nhìn / giá trị cốt lõi, văn hóa, đội ngũ (11 ảnh trong <article>), thương hiệu SKV cung cấp
 * (thay tiêu đề "Đối tác" trống của trang cũ), lời mời. Chữ từ src/lib/noi-dung-ve-skv.ts, không từ CMS.
 */
export async function TrangLoiGioiThieu() {
  return (
    <main className={`container ${v.trang}`}>
      <article>
        <MoDau
          viTri={[
            { nhan: "Về SKV Lighting", href: "/ve-skv-lighting/" },
            { nhan: "Lời giới thiệu" },
          ]}
          tieuDe="Lời giới thiệu"
          dan={`${CONG_TY.tenDayDu} (SKV Lighting) thành lập năm ${CONG_TY.namThanhLap}, cung ứng và thi công màn hình LED, đèn sân khấu, thiết bị hiệu ứng chính hãng.`}
          anh={ANH_SAN_KHAU}
          chuThich="Sân khấu triển lãm NPSE Show 2026"
        />

        <section className={v.thu} aria-labelledby="thu-ngo">
          <figure className={v.thuAnh}>
            <AnhThat a={THU_NGO.anh} sizes="(min-width: 1000px) 400px, 70vw" />
            <figcaption>Mr. Hưng, CEO, Founder</figcaption>
          </figure>
          <div className={v.thuChu}>
            <h2 id="thu-ngo" className={v.h2}>
              Thư ngỏ
            </h2>
            <p className={v.thuChao}>{THU_NGO.chao}</p>
            {THU_NGO.doan.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
            <p className={v.thuKy}>
              {THU_NGO.ketThu}
              <br />
              <strong>{THU_NGO.chuKy}</strong>
            </p>
          </div>
        </section>

        <section
          className={`${v.khoi} ${v.daiNhat}`}
          aria-labelledby="dinh-huong"
        >
          <h2 id="dinh-huong" className="sr-only">
            Sứ mệnh, tầm nhìn, giá trị cốt lõi
          </h2>
          <div className={v.baCot}>
            {DINH_HUONG.map((d) => (
              <div key={d.ten}>
                <h3 className={v.h3Lon}>{d.ten}</h3>
                <p>{d.van}</p>
              </div>
            ))}
          </div>
        </section>

        <VanHoa />

        <Khoi
          id="doi-ngu"
          tieuDe="Đội ngũ nhân sự"
          dan={
            <>
              <p>{DOI_NGU_DAN}</p>
              <Link prefetch={false} href="/doi-ngu-nhan-su/" className={v.lienKetMui}>
                Trang đội ngũ <MuiTen />
              </Link>
            </>
          }
        >
          <LuoiNhanSu />
        </Khoi>

        <DaiThuongHieu />
      </article>

      <KetThuc
        tieuDe="Liên hệ tư vấn"
        van="Liên hệ để được tư vấn miễn phí về sản phẩm cũng như dịch vụ của SKV, hoặc xem các công trình SKV đã thi công."
        chinh={{
          nhan: "Nhận báo giá",
          href: "/bao-gia/?nguon=ve-skv-lighting/loi-gioi-thieu",
        }}
        phu={{ nhan: "Xem dự án", href: "/cong-trinh/" }}
      />
    </main>
  );
}
