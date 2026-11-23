import Link from "next/link";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docGioiThieu } from "@/lib/gioiThieu";
import { docLienHe } from "@/lib/lienHe";
import { HANG_MUC_THUONG_HIEU } from "@/lib/hangChinhThuc";
import {
  ANH_CONG_TRINH,
  ANH_DOI_NGU,
  ANH_GIAN_HANG,
  CONG_TY,
  MO_TA_MUC,
  THU_NGO,
  TONG_MUC,
  TUYEN_DUNG,
} from "@/lib/noi-dung-ve-skv";

import { layBaiCongKhai, layPayload, ngayVN, type AnhCongKhai } from "../chung";
import {
  AnhThat,
  DaiThuongHieu,
  DongDan,
  KetThuc,
  Khoi,
  MoDau,
  MuiTen,
} from "./chung";
import v from "./ve-skv.module.css";

/** /ve-skv-lighting/ — trang tổng mục Về SKV (23/11). Chữ từ src/lib/noi-dung-ve-skv.ts, không từ CMS. */
export async function TrangVeSkv() {
  const payload = await layPayload();
  const [lh, { gt }, cm] = await Promise.all([
    docLienHe(),
    docGioiThieu(),
    payload.find({
      collection: "chuyen-muc",
      where: { slug: { equals: "hoat-dong-doanh-nghiep" } },
      limit: 1,
      depth: 0,
      overrideAccess: false,
      select: { slug: true },
    }),
  ]);
  const idMuc = (cm.docs[0] as { id?: number } | undefined)?.id;
  const bai =
    idMuc !== undefined
      ? (await layBaiCongKhai({ chuyenMuc: { in: [idMuc] } }, 3)).docs
      : [];
  const anhBai = (x: unknown) =>
    x && typeof x === "object" && (x as AnhCongKhai).url
      ? (x as AnhCongKhai).url!
      : null;
  const anhHoatDong = bai.map((b) => anhBai(b.anhDaiDien)).find(Boolean);

  const dong = [
    {
      href: "/ve-skv-lighting/loi-gioi-thieu/",
      ten: "Lời giới thiệu",
      van: MO_TA_MUC["/ve-skv-lighting/loi-gioi-thieu/"],
      anh: THU_NGO.anh,
      viTriAnh: "50% 20%",
    },
    {
      href: "/doi-ngu-nhan-su/",
      ten: "Đội ngũ",
      van: MO_TA_MUC["/doi-ngu-nhan-su/"],
      anh: ANH_GIAN_HANG,
    },
    {
      href: "/ve-skv-lighting/tuyen-dung/",
      ten: "Tuyển dụng",
      van: MO_TA_MUC["/ve-skv-lighting/tuyen-dung/"],
      anh: TUYEN_DUNG.banner,
      viTriAnh: "100% 50%",
    },
    ...(idMuc !== undefined
      ? [
          {
            href: "/hoat-dong-doanh-nghiep/",
            ten: "Hoạt động doanh nghiệp",
            van: "Tin nội bộ, sự kiện và hoạt động của SKV",
            anh: anhHoatDong
              ? { src: anhHoatDong, w: 800, h: 450, alt: "" }
              : ANH_GIAN_HANG,
          },
        ]
      : []),
    {
      href: "/cong-trinh/",
      ten: "Dự án",
      van: "Công trình màn hình LED, đèn và sân khấu SKV đã thi công",
      anh: ANH_CONG_TRINH,
    },
  ];
  const khach = gt.daThiCongCho?.trim();

  return (
    <main className={`container ${v.trang}`}>
      <MoDau
        viTri={[{ nhan: TONG_MUC.tieuDe }]}
        tieuDe={TONG_MUC.tieuDe}
        dan={TONG_MUC.dan}
        anh={ANH_DOI_NGU}
        chuThich="Đội ngũ SKV tại gian hàng triển lãm"
      >
        <Link prefetch={false} className="btn btn-primary" href="/bao-gia/?nguon=ve-skv-lighting">
          Nhận báo giá
        </Link>
        <Link prefetch={false} className="btn btn-secondary" href="/cong-trinh/">
          Xem dự án
        </Link>
      </MoDau>

      <dl className={v.su} aria-label="Thông tin công ty">
        <div>
          <dt>Thành lập</dt>
          <dd>{CONG_TY.namThanhLap}</dd>
        </div>
        <div>
          <dt>Mã số thuế</dt>
          <dd>{lh.mst || "0108234451"}</dd>
        </div>
        <div>
          <dt>Thương hiệu cung cấp</dt>
          <dd>{HANG_MUC_THUONG_HIEU.length} hãng</dd>
        </div>
        <div>
          <dt>Trụ sở</dt>
          <dd>Hà Đông, Hà Nội</dd>
        </div>
      </dl>

      <Khoi id="skv-lam-gi" tieuDe="SKV Lighting làm gì" bo="hai">
        <div className={v.chu}>
          {TONG_MUC.doan.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          {khach ? (
            <p className={v.khach}>
              <strong>Đã thi công cho:</strong> {khach}
            </p>
          ) : null}
        </div>
      </Khoi>

      <Khoi id="tim-hieu" tieuDe="Tìm hiểu về SKV">
        <DongDan ds={dong} />
      </Khoi>

      <DaiThuongHieu />

      {bai.length ? (
        <Khoi
          id="hoat-dong"
          tieuDe="Hoạt động gần đây"
          dan={
            <Link prefetch={false} href="/hoat-dong-doanh-nghiep/" className={v.lienKetMui}>
              Xem tất cả hoạt động <MuiTen />
            </Link>
          }
        >
          <ul className={v.bai}>
            {bai.map((b) => {
              const a = anhBai(b.anhDaiDien);
              return (
                <li key={b.id}>
                  <a href={duongDanChuan(b.slug)} className={v.baiLk}>
                    <span className={v.baiAnh}>
                      {a ? (
                        <AnhThat
                          a={{ src: a, w: 800, h: 450, alt: "" }}
                          sizes="(min-width: 1000px) 440px, 100vw"
                        />
                      ) : null}
                    </span>
                    <span className={v.baiTen}>{b.tieuDe}</span>
                    {b.ngayDang ? (
                      <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time>
                    ) : null}
                  </a>
                </li>
              );
            })}
          </ul>
        </Khoi>
      ) : null}

      <KetThuc
        tieuDe="Cần tư vấn thiết bị hay thi công?"
        van="Gửi nhu cầu, kỹ thuật SKV khảo sát và báo giá. Hoặc xem các công trình SKV đã làm."
        chinh={{
          nhan: "Nhận báo giá",
          href: "/bao-gia/?nguon=ve-skv-lighting",
        }}
        phu={{ nhan: "Xem dự án", href: "/cong-trinh/" }}
      />
    </main>
  );
}
