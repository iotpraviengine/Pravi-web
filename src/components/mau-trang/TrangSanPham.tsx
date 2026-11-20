import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { daXacMinh, phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { docCayNhom, viTriNhom } from "@/lib/cayNhom";
import { lamSachHtml } from "@/lib/lamSachHtml";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docLienHe } from "@/lib/lienHe";
import { thongSoHopLe } from "@/lib/nguonHopLe";
import { CHUA_CO_TAI_LIEU, giaTriHienThi, seoCongKhaiSanPham, thongSoTheoNhom } from "@/lib/sanPhamCongKhai";
import { absolute } from "@/lib/site";
import type { HangThongSo } from "@/lib/thongSoCongKhai";

import { anhDau, idCua, idsCua, laySanPhamCongKhai, layPayload, ngayVN, TheSanPham, type AnhCongKhai, type Ref } from "./chung";
import { KhoiHoiDap } from "./KhoiHoiDap";
import { dichCongTrinh, type CongTrinhCongKhai } from "./TrangCongTrinh";
import s from "./mau-trang.module.css";

const TEN_VAI_TRO: Record<string, string> = { sales: "Sales", "ky-thuat": "Kỹ thuật", "dau-moi-hang": "Đầu mối hãng", khac: "Người xác nhận" };

/**
 * Mẫu trang sản phẩm (T043) — hiến pháp II:
 * - Thông số chỉ từ `thongSoCongKhai` (hàng đã đối chiếu); không có hàng nào → "Chưa có tài liệu hãng".
 * - `canDuyetVan` (câu văn còn số liệu chưa duyệt) → KHÔNG hiện mô tả ngắn lẫn nội dung.
 * - Mô tả SEO và JSON-LD không mang số liệu chưa đối chiếu (moTaSeoSanPham, additionalProperty chỉ từ hàng công khai).
 * - Hãng, nhóm, tài liệu, sản phẩm liên quan, sản phẩm thay thế đọc lại với quyền khách (bỏ bản nháp, thùng rác).
 */
type DocSp = {
  id: number | string;
  ten: string;
  ma?: string | null;
  slug: string;
  thuongHieu?: Ref;
  nhom?: Ref[];
  nhomChinh?: Ref;
  xacMinh?: { nguoi?: string | null; vaiTro?: string | null; ngay?: string | null } | null;
  hoiDap?: CauHoi[] | null;
  trangThai?: "con-ban" | "ngung-ban" | string | null;
  thayThe?: Ref;
  anh?: unknown[];
  moTaNgan?: string | null;
  noiDung?: string | null;
  canDuyetVan?: boolean | null;
  thongSo?: HangThongSo[] | null;
  catalog?: Ref[];
  lienQuan?: Ref[];
  seo?: { moTa?: string | null } | null;
};

type TaiLieuCk = { id: number | string; ten: string; tenBan?: string | null; urlHang?: string | null; file?: { url?: string | null } | number | null };

export async function TrangSanPham({ doc }: { doc: Record<string, unknown> }) {
  const sp = doc as unknown as DocSp;
  const payload = await layPayload();
  const lh = await docLienHe();
  // Hàng công khai = đã đối chiếu VÀ nguồn còn hợp lệ — cùng quy tắc với API (src/lib/nguonHopLe.ts).
  const nguonKiem = await thongSoHopLe(payload, sp.thongSo, sp.thuongHieu);
  const congKhai = nguonKiem.hang;
  const idNhom = idsCua(sp.nhom);
  const idLienQuan = idsCua(sp.lienQuan).filter((x) => String(x) !== String(sp.id));

  const [hangR, nhomR, catalogR, thayTheR, lienQuanR] = await Promise.all([
    // Đọc nội bộ để biết hồ sơ phân phối và xác minh (khách không đọc được qua API); trang chỉ hiện phần được phép (T112).
    idCua(sp.thuongHieu) ? payload.find({ collection: "thuong-hieu", where: { id: { equals: idCua(sp.thuongHieu) } }, limit: 1, depth: 1, overrideAccess: true }) : null,
    idNhom.length ? payload.find({ collection: "nhom-san-pham", where: { id: { in: idNhom } }, limit: 10, depth: 0, overrideAccess: false, select: { ten: true, slug: true } }) : null,
    idsCua(sp.catalog).length ? payload.find({ collection: "tai-lieu", where: { id: { in: idsCua(sp.catalog) } }, limit: idsCua(sp.catalog).length, depth: 1, overrideAccess: false }) : null,
    sp.trangThai === "ngung-ban" && idCua(sp.thayThe) ? laySanPhamCongKhai({ id: { equals: idCua(sp.thayThe) } }, 1) : null,
    idLienQuan.length
      ? laySanPhamCongKhai({ id: { in: idLienQuan } }, 8)
      : idNhom.length
        ? laySanPhamCongKhai({ and: [{ nhom: { in: idNhom.slice(0, 1) } }, { id: { not_equals: sp.id } }] }, 4)
        : null,
  ]);

  const hang = hangR?.docs[0] as (Parameters<typeof phanPhoiHien>[0] & { ten: string; slug: string; hoSoPhanPhoi?: { phamVi?: string | null } | null }) | undefined;
  const coHang = hang && hang.slug !== "chua-ro-hang";
  const nhom = (nhomR?.docs ?? []) as unknown as { ten: string; slug: string }[];
  // FR-018: breadcrumb theo nhóm chính (Sản phẩm → nhóm lớn → hub); chưa có nhóm chính thì theo nhóm đầu như trước.
  const cay = await docCayNhom(payload);
  const idChinh = Number(idCua(sp.nhomChinh));
  const viTri: { ten: string; href: string }[] = cay.theoId.has(idChinh)
    ? [...viTriNhom(cay, idChinh), { ten: cay.theoId.get(idChinh)!.ten, href: duongDanChuan(cay.theoId.get(idChinh)!.slug) }]
    : nhom[0]
      ? [{ ten: nhom[0].ten, href: duongDanChuan(nhom[0].slug) }]
      : [];
  // Sườn T110/T112: nhãn bán và model thay thế chỉ hiện khi sales đã xác nhận; phân phối chính thức chỉ khi có giấy đã xác minh.
  const xm = daXacMinh(sp);
  const nhomHang = hang ? [...cay.theoId.values()].find((n) => n.loaiNhom === "hang" && (n.slug === hang.slug || n.slug.replace(/-mled$/, "") === hang.slug)) : undefined;
  const coPhanPhoi = hang ? phanPhoiHien(hang) : false;
  // Khung trang Sản phẩm, khối 10 "Dự án đã dùng" (sườn): công trình đã xuất bản có model này; đích là bài dự án gốc (khi
  // bài đang xuất bản) hoặc trang riêng — không có đích sống thì bỏ (không dẫn tới 404).
  const ctR = await payload.find({ collection: "cong-trinh", where: { sanPhamDaDung: { in: [sp.id] } }, limit: 6, depth: 0, sort: ["-ngay", "-id"], overrideAccess: false, select: { ten: true, diaDiem: true, nam: true, slug: true, baiViet: true, sanPhamDaDung: true, xacMinh: true } });
  // Công trình chưa xác minh: hook beforeRead đã xóa sanPhamDaDung → không nhận là "đã dùng" model này (Codex P6-02).
  const ctDs = (ctR.docs as unknown as CongTrinhCongKhai[]).filter((c) => (c.sanPhamDaDung ?? []).some((x) => String(idCua(x as never)) === String(sp.id)));
  const idsBaiCt = ctDs.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiCt = idsBaiCt.length ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBaiCt } }, limit: idsBaiCt.length, depth: 0, overrideAccess: false, select: { slug: true } }) : null;
  const baiSong = new Map(((baiCt?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const duAn = ctDs.map((c) => ({ c, dich: dichCongTrinh(c, baiSong) })).filter((x): x is { c: CongTrinhCongKhai; dich: string } => Boolean(x.dich));
  const nguon = [...new Set(congKhai.map((h) => idCua(h.nguonTaiLieu as Ref)).filter(Boolean).map(String))].map((id) => nguonKiem.taiLieu.get(id)!).filter(Boolean);
  const nguonUrl = [...new Set(congKhai.map((h) => h.nguonUrl).filter((u): u is string => Boolean(u)))];
  const catalog = ((catalogR?.docs ?? []) as unknown as TaiLieuCk[]).filter((t) => t.file && typeof t.file === "object" && t.file.url);
  const anh = (sp.anh ?? []).filter((a): a is AnhCongKhai => Boolean(a && typeof a === "object" && (a as AnhCongKhai).url));
  const chinh = anhDau(anh);
  const hienNoiDung = !sp.canDuyetVan;
  const moTa = seoCongKhaiSanPham({ ten: sp.ten, seo: sp.seo, canDuyetVan: sp.canDuyetVan, thuongHieu: hang ?? null, nhom }).moTa;
  // Alt/nhãn ảnh dùng tên sản phẩm: alt cũ của WordPress có thể mang thông số chưa đối chiếu (Codex P3-02).
  const moTaNganSach = hienNoiDung && sp.moTaNgan ? lamSachHtml(sp.moTaNgan).html : "";
  const noiDungSach = hienNoiDung && sp.noiDung ? lamSachHtml(sp.noiDung).html : "";
  const url = absolute(duongDanChuan(sp.slug));

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "Product",
            "@id": `${url}#san-pham`,
            name: sp.ten,
            url,
            description: moTa,
            ...(sp.ma ? { sku: sp.ma } : {}),
            ...(coHang ? { brand: { "@type": "Brand", name: hang!.ten } } : {}),
            ...(anh.length ? { image: anh.map((a) => absolute(a.url!)) } : {}),
            ...(congKhai.length ? { additionalProperty: congKhai.map((h) => ({ "@type": "PropertyValue", name: h.ten, value: giaTriHienThi(h) })) } : {}),
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Trang chủ", item: absolute("/") },
              ...viTri.map((v, i) => ({ "@type": "ListItem", position: i + 2, name: v.ten, item: absolute(v.href) })),
              { "@type": "ListItem", position: viTri.length + 2, name: sp.ten, item: url },
            ],
          },
        ]}
      />

      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            {viTri.map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.ten}</a>
              </li>
            ))}
            <li aria-current="page">{sp.ten}</li>
          </ol>
        </nav>

        <div className={s.boCuc}>
          <div>
            <div className={s.anhChinh}>{chinh ? <img src={chinh.url!} alt={sp.ten} fetchPriority="high" decoding="async" /> : <span className={s.chuaCo}>Chưa có ảnh</span>}</div>
            {anh.length > 1 ? (
              <div className={s.dayAnh}>
                {anh.slice(1, 9).map((a, i) => (
                  <a key={i} href={a.url!} aria-label={`Ảnh ${i + 2}: ${sp.ten}`}>
                    <img src={a.url!} alt="" loading="lazy" decoding="async" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <h1 className={s.tenSp}>{sp.ten}</h1>
            {xm && sp.trangThai === "ngung-ban" ? <p className={s.nhanNgung}>Đã ngừng kinh doanh</p> : null}
            {xm && sp.trangThai === "con-ban" ? <p className={s.nhanBan}>Đang kinh doanh</p> : null}
            <dl className={s.thongTin}>
              {coHang ? (
                <>
                  <dt>Hãng</dt>
                  <dd>{hang!.ten}</dd>
                </>
              ) : null}
              {sp.ma ? (
                <>
                  <dt>Mã</dt>
                  <dd>{sp.ma}</dd>
                </>
              ) : null}
              {nhom.length ? (
                <>
                  <dt>Nhóm</dt>
                  <dd>
                    {nhom.map((n, i) => (
                      <span key={n.slug}>
                        {i ? ", " : ""}
                        <a href={duongDanChuan(n.slug)}>{n.ten}</a>
                      </span>
                    ))}
                  </dd>
                </>
              ) : null}
            </dl>
            {moTaNganSach ? <div className="prose" data-van="mo-ta-ngan" style={{ marginTop: 24 }} dangerouslySetInnerHTML={{ __html: moTaNganSach }} /> : null}
            <div className="actions" style={{ marginTop: 28 }}>
              {/* Sườn FR-018: nút báo giá mở /bao-gia/ điền sẵn model; gọi, Zalo vẫn ngay cạnh. */}
              <a className="btn btn-primary" href={`/bao-gia/?sp=${encodeURIComponent(sp.slug)}`}>
                Nhận báo giá
              </a>
              <a className="btn btn-secondary" href={lh.tel}>
                Gọi {lh.hotline}
              </a>
              <a className="btn btn-secondary" href={lh.zaloUrl}>
                Nhắn Zalo
              </a>
            </div>
          </div>
        </div>
      </div>

      {coPhanPhoi ? (
        <section className={s.phanPhoi} aria-label="Phân phối chính hãng">
          <span>
            <strong>Phân phối chính hãng {hang!.ten}</strong>
            {hang!.hoSoPhanPhoi?.phamVi ? ` · ${hang!.hoSoPhanPhoi.phamVi}` : ""}
          </span>
          {nhomHang ? <a href={duongDanChuan(nhomHang.slug)}>Xem giấy chứng nhận và các dòng {hang!.ten} →</a> : null}
        </section>
      ) : null}

      {xm && sp.trangThai === "ngung-ban" && thayTheR?.docs[0] ? (
        <section className={s.khoi} aria-labelledby="thay-the">
          <h2 id="thay-the">Sản phẩm thay thế</h2>
          <div className={s.luoi}>
            <TheSanPham sp={thayTheR.docs[0]} />
          </div>
        </section>
      ) : null}

      <section className={s.khoiThongSo} aria-labelledby="thong-so">
        <h2 id="thong-so">Thông số kỹ thuật</h2>
        {congKhai.length ? (
          <>
            {thongSoTheoNhom(congKhai).map((g, i) => (
              <table key={i} className={s.bangThongSo}>
                {g.nhom ? <caption>{g.nhom}</caption> : null}
                <tbody>
                  {g.hang.map((h, j) => (
                    <tr key={j}>
                      <th scope="row">{h.ten}</th>
                      <td>{giaTriHienThi(h)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
            {nguon.length || nguonUrl.length ? (
              <p className={s.nguon} data-nguon="">
                Theo tài liệu hãng:{" "}
                {nguon.map((t, i) => (
                    <span key={t.id}>
                      {i ? "; " : ""}
                      {t.urlHang ? <a href={t.urlHang}>{t.ten}</a> : t.ten}
                      {t.tenBan ? ` (${t.tenBan})` : ""}
                    </span>
                  ))}
                {nguonUrl.map((u, i) => (
                  <span key={u}>
                    {i || nguon.length ? "; " : ""}
                    <a href={u}>{new URL(u).hostname}</a>
                  </span>
                ))}
                .
              </p>
            ) : null}
          </>
        ) : (
          <p className={s.chuaCo}>{CHUA_CO_TAI_LIEU}. Gọi {lh.hotline} để nhận thông số chính hãng.</p>
        )}
        {xm ? (
          <p className={s.doiChieu} data-doi-chieu="">
            Đối chiếu · Cập nhật: mã model và tình trạng bán xác nhận ngày {ngayVN(sp.xacMinh!.ngay)}
            {sp.xacMinh?.vaiTro ? ` (${TEN_VAI_TRO[sp.xacMinh.vaiTro] ?? sp.xacMinh.vaiTro}: ${sp.xacMinh.nguoi})` : ` (${sp.xacMinh?.nguoi})`}.
          </p>
        ) : null}
      </section>

      {noiDungSach ? (
        <section className={s.khoi} aria-label="Giới thiệu sản phẩm">
          <div className="prose container-narrow" data-van="noi-dung" style={{ paddingInline: 0 }} dangerouslySetInnerHTML={{ __html: noiDungSach }} />
        </section>
      ) : null}

      {catalog.length ? (
        <section className={s.khoi} aria-labelledby="tai-ve">
          <h2 id="tai-ve">Tài liệu tải về</h2>
          <ul className={s.dsTaiLieu}>
            {catalog.map((t) => (
              <li key={t.id}>
                <a href={(t.file as { url: string }).url}>{t.ten} (PDF)</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {duAn.length ? (
        <section className={s.khoi} aria-labelledby="du-an-da-dung">
          <h2 id="du-an-da-dung">Dự án đã dùng</h2>
          <ul className={s.dsTaiLieu}>
            {duAn.map(({ c, dich }) => (
              <li key={c.id}>
                <a href={dich}>{c.ten}</a>
                {[c.diaDiem, c.nam].filter(Boolean).length ? <span className="muted small"> · {[c.diaDiem, c.nam].filter(Boolean).join(" · ")}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <KhoiHoiDap ds={sp.hoiDap} />

      {lienQuanR?.docs.length ? (
        <section className={`${s.khoi} section-sm`} style={{ paddingTop: 0 }} aria-labelledby="lien-quan">
          <h2 id="lien-quan">Sản phẩm liên quan</h2>
          <div className={s.luoi}>
            {lienQuanR.docs.map((x) => (
              <TheSanPham key={x.id} sp={x} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
