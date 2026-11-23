import type { Metadata } from "next";

import { layPayload } from "@/components/mau-trang/chung";
import { BoLoc } from "@/components/mau-trang/ve-skv/BoLoc";
import {
  AnhThat,
  KetThuc,
  MoDau,
  MuiTen,
} from "@/components/mau-trang/ve-skv/chung";
import { OKetQuaRong } from "@/components/mau-trang/ve-skv/OKetQuaRong";
import v from "@/components/mau-trang/ve-skv/ve-skv.module.css";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docDieuHuong, mucCuaTrang } from "@/lib/dieuHuong";
import { docLienHe } from "@/lib/lienHe";
import {
  ANH_MUC_TAI_NGUYEN,
  MO_TA_MUC,
  TAI_NGUYEN,
} from "@/lib/noi-dung-ve-skv";
import { siteUrl } from "@/lib/site";

import k from "./tai-nguyen.module.css";

/**
 * /tai-nguyen/ (T106, FR-018; thiết kế lại 23/11). Trang con theo menu (dữ liệu tải về, video, hỏi đáp) có ảnh, rồi thư
 * viện tài liệu PDF (giữ đường dẫn PDF cũ): mỗi tài liệu có tệp là một hàng — tên, loại, hãng, sản phẩm liên quan, phiên
 * bản nếu có, nút "Tải PDF" (một liên kết .pdf duy nhất mỗi tài liệu). Chia theo loại; tìm và lọc tại chỗ (BoLoc) — danh
 * sách đầy đủ có sẵn trong HTML, không cần JavaScript. Không hiện dung lượng, ngày (collection không có trường này).
 */
export const metadata: Metadata = {
  title: "Tài nguyên",
  description:
    "Catalogue, datasheet, hướng dẫn PDF, phần mềm, dữ liệu tải về, video và hỏi đáp về thiết bị SKV Lighting cung cấp.",
  alternates: { canonical: `${siteUrl}/tai-nguyen/` },
  other: { "skv:id": "tuyen-co-dinh:tai-nguyen" },
};

export const instant = false;

type Ten = { ten?: string | null; slug?: string | null };
type Tl = {
  id: number;
  ten: string;
  loai: string;
  tenBan?: string | null;
  hang?: Ten | number | null;
  file?: { url?: string | null } | number | null;
  sanPham?: (Ten | number)[] | null;
};

const LOAI: { giaTri: string; ten: string; nhan: string }[] = [
  { giaTri: "catalog", ten: "Catalogue", nhan: "Catalogue" },
  { giaTri: "datasheet", ten: "Datasheet, thông số hãng", nhan: "Datasheet" },
  { giaTri: "huong-dan", ten: "Hướng dẫn sử dụng", nhan: "Hướng dẫn" },
];

const laDoiTuong = (x: unknown): x is Ten =>
  Boolean(x) && typeof x === "object";

export default async function TaiNguyen() {
  const payload = await layPayload();
  // Lấy HẾT tài liệu có tệp (không giới hạn số lượng, lọc ở truy vấn — Fable S-07).
  const [r, dh, lh] = await Promise.all([
    payload.find({
      collection: "tai-lieu",
      where: { file: { exists: true } },
      pagination: false,
      limit: 0,
      depth: 1,
      sort: "ten",
      overrideAccess: false,
      select: {
        ten: true,
        loai: true,
        tenBan: true,
        hang: true,
        file: true,
        sanPham: true,
      },
      populate: {
        "thuong-hieu": { ten: true, slug: true },
        "san-pham": { ten: true, slug: true },
      },
    }),
    docDieuHuong(),
    docLienHe(),
  ]);
  const ds = (r.docs as unknown as Tl[]).filter(
    (t) => t.file && typeof t.file === "object" && t.file.url,
  );
  const tenHang = (t: Tl) => (laDoiTuong(t.hang) && t.hang.ten) || "";
  const khoi = LOAI.map((l) => ({
    ...l,
    tl: ds
      .filter((t) => t.loai === l.giaTri)
      .sort(
        (a, b) =>
          tenHang(a).localeCompare(tenHang(b), "vi") ||
          a.ten.localeCompare(b.ten, "vi"),
      ),
  })).filter((l) => l.tl.length);
  const cacHang = [...new Set(ds.map(tenHang).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "vi"),
  );
  const muc =
    mucCuaTrang(dh, "/tai-nguyen/")?.con.filter(
      (c) => c.href !== "/tai-nguyen/",
    ) ?? [];

  return (
    <main className={`container ${v.trang}`}>
      <MoDau
        viTri={[{ nhan: TAI_NGUYEN.tieuDe }]}
        tieuDe={TAI_NGUYEN.tieuDe}
        dan={TAI_NGUYEN.dan}
        ben={
          muc.length ? (
            <section className={k.trongMuc} aria-labelledby="trong-muc">
              <h2 id="trong-muc" className={k.tenNhom}>
                Trong mục này
              </h2>
              <ul className={k.muc}>
                {muc.map((c) => {
                  const a = ANH_MUC_TAI_NGUYEN[c.href];
                  return (
                    <li key={c.href}>
                      <a href={c.href} className={k.mucLk}>
                        <span className={k.mucAnh}>
                          {a ? (
                            <AnhThat
                              a={{ ...a, alt: "" }}
                              sizes="(min-width: 1000px) 200px, 30vw"
                            />
                          ) : null}
                        </span>
                        <span className={k.mucChu}>
                          <span className={k.mucTen}>
                            {c.nhan} <MuiTen />
                          </span>
                          {MO_TA_MUC[c.href] ? (
                            <span className={k.mucVan}>
                              {MO_TA_MUC[c.href]}
                            </span>
                          ) : null}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : undefined
        }
      >
        <a className="btn btn-primary" href="#thu-vien">
          Tìm tài liệu PDF
        </a>
      </MoDau>

      <section className={`${v.khoi} ${k.thuVien}`} aria-labelledby="thu-vien">
        <div className={k.dauThuVien}>
          <h2 id="thu-vien" className={v.h2}>
            Thư viện tài liệu PDF
          </h2>
          <p className={k.danThuVien}>
            Tài liệu của hãng do SKV đăng lại, mở hoặc tải trực tiếp. Tìm theo
            tên, mã sản phẩm, hoặc lọc theo loại và hãng.
          </p>
        </div>
        <div className={v.thanhLoc}>
          <BoLoc
            dich="ds-tai-lieu"
            nhan="Tìm tài liệu"
            goiY="Tên tài liệu hoặc sản phẩm (ví dụ: H2, VX1000)"
            donVi="tài liệu"
            chon={[
              {
                ten: "loai",
                nhan: "Loại",
                ds: khoi.map((l) => ({ giaTri: l.giaTri, nhan: l.nhan })),
              },
              {
                ten: "hang",
                nhan: "Hãng",
                ds: cacHang.map((h) => ({ giaTri: h, nhan: h })),
              },
            ]}
          />
        </div>
        <div id="ds-tai-lieu">
          {khoi.map((l) => (
            <section
              key={l.giaTri}
              className={k.nhom}
              data-nhom
              aria-labelledby={`tl-${l.giaTri}`}
            >
              <h2 id={`tl-${l.giaTri}`} className={k.tenNhom}>
                {l.ten}
              </h2>
              <ul className={k.ds}>
                {l.tl.map((t) => {
                  const sp = (t.sanPham ?? [])
                    .filter(laDoiTuong)
                    .filter((x) => x.ten && x.slug);
                  const hang = tenHang(t);
                  return (
                    <li
                      key={t.id}
                      className={k.hang}
                      data-muc
                      data-loai={t.loai}
                      data-hang={hang}
                      data-tu={[t.ten, hang, t.tenBan, ...sp.map((x) => x.ten)]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <div className={k.ten}>
                        <span className={k.tenTl}>{t.ten}</span>
                        <span className={k.phu}>
                          {[l.nhan, hang, t.tenBan ? `Bản ${t.tenBan}` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        {sp.length ? (
                          <span className={k.sp}>
                            Dùng cho{" "}
                            {sp.slice(0, 3).map((x, i) => (
                              <span key={x.slug}>
                                {i ? ", " : ""}
                                <a href={duongDanChuan(x.slug!)}>{x.ten}</a>
                              </span>
                            ))}
                            {sp.length > 3
                              ? ` và ${sp.length - 3} sản phẩm khác`
                              : ""}
                          </span>
                        ) : null}
                      </div>
                      <a
                        href={(t.file as { url: string }).url}
                        className={k.tai}
                        aria-label={`Tải PDF: ${t.ten}`}
                      >
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
                        </svg>
                        Tải PDF
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <OKetQuaRong tel={lh.tel} hotline={lh.hotline} />
        </div>
      </section>

      <KetThuc
        tieuDe="Cần tài liệu hay báo giá thiết bị?"
        van="Gửi tên thiết bị cho SKV: kỹ thuật gửi tài liệu nếu có, tư vấn cấu hình và báo giá."
        chinh={{ nhan: "Nhận báo giá", href: "/bao-gia/?nguon=tai-nguyen" }}
        phu={{ nhan: "Xem hỏi đáp", href: "/faq/" }}
      />
    </main>
  );
}
