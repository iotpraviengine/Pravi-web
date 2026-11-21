import Link from "next/link";

import { AnhWp } from "@/components/AnhWp";
import { JsonLd } from "@/components/JsonLd";
import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { docCayNhom, viTriNhom } from "@/lib/cayNhom";
import { lamSachHtml } from "@/lib/lamSachHtml";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docLienHe } from "@/lib/lienHe";
import { thongSoHopLe } from "@/lib/nguonHopLe";
import { CHUA_CO_TAI_LIEU, giaTriHienThi, seoCongKhaiSanPham, thongSoTheoNhom } from "@/lib/sanPhamCongKhai";
import { absolute } from "@/lib/site";
import type { HangThongSo } from "@/lib/thongSoCongKhai";

import { anhDau, idCua, idsCua, laySanPhamCongKhai, layPayload, TheSanPham, type AnhCongKhai, type Ref } from "./chung";
import { KhoiHoiDap } from "./KhoiHoiDap";
import { KhoiBaiLienQuan } from "./KhoiLienQuan";
import { dichCongTrinh, type CongTrinhCongKhai } from "./TrangCongTrinh";
import s from "./mau-trang.module.css";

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
  // Sếp chốt 21/11: tạm bỏ nhãn tình trạng bán và mã model trên trang (mọi sản phẩm đang bán); chỉ hiện "Đã ngừng kinh
  // doanh" cho sản phẩm ngừng bán. Phân phối chính thức vẫn chỉ hiện khi có giấy đã xác minh.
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
  // Fable X-04: ô "thông số chính" như Luxwave — bỏ dòng Model/Mã (sếp tạm bỏ mã model), ưu tiên thông số quyết định mua
  // (pixel pitch, độ sáng, tần số quét, độ phân giải, công suất…), còn lại theo thứ tự bảng; tối đa 5 dòng.
  const UU_TIEN = [/pixel|khoảng cách điểm|pitch/i, /độ sáng|brightness|nits/i, /tần số quét|refresh/i, /độ phân giải|resolution|tải điểm ảnh|load capacity/i, /công suất|power/i, /cổng|input|đầu vào|khe/i, /ip\d|chống nước/i];
  const thuHang = (ten: string) => {
    const k = UU_TIEN.findIndex((r) => r.test(ten));
    return k === -1 ? UU_TIEN.length : k;
  };
  const thongSoChinh = congKhai
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => !/^(model|mã|mã model|tên sản phẩm)$/i.test(h.ten.trim()))
    .sort((a, b) => thuHang(a.h.ten) - thuHang(b.h.ten) || a.i - b.i)
    .slice(0, 5)
    .map(({ h }) => h);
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
              <Link href="/" prefetch={false}>Trang chủ</Link>
            </li>
            {viTri.map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.ten}</a>
              </li>
            ))}
            <li aria-current="page">{sp.ten}</li>
          </ol>
        </nav>

        {/* Bố cục theo trang sản phẩm luxwave.vn (sếp chốt 21/11): ảnh trái · thông tin + báo giá phải. Màu, font SKV. */}
        <div className={s.spHero}>
          <div className={s.spAnh}>
            <div className={s.anhChinh}>{chinh ? <AnhWp src={chinh.url!} alt={sp.ten} sizes="(min-width: 1024px) 520px, calc(100vw - 64px)" uuTien /> : <span className={s.chuaCo}>Chưa có ảnh</span>}</div>
            {anh.length > 1 ? (
              <div className={s.dayAnh}>
                {anh.slice(1, 9).map((a, i) => (
                  <a key={i} href={a.url!} aria-label={`Ảnh ${i + 2}: ${sp.ten}`}>
                    <AnhWp src={a.url!} alt="" sizes="80px" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div className={s.spThongTin}>
            <h1 className={s.spTen}>{sp.ten}</h1>
            {/* Loại · hãng ngay dưới tên (không làm nhãn nhỏ viết hoa phía trên — /impeccable cấm eyebrow).
                Fable U-06: chưa có mô tả đã duyệt thì dòng này là phần giới thiệu duy nhất, không câu cam kết. */}
            {viTri.length || coHang ? (
              <p className={s.spMeta}>
                {viTri.length ? <a href={viTri[viTri.length - 1].href}>{viTri[viTri.length - 1].ten}</a> : null}
                {coHang && viTri.length ? <span aria-hidden="true"> · </span> : null}
                {coHang ? nhomHang ? <a href={duongDanChuan(nhomHang.slug)}>{hang!.ten}</a> : <span>{hang!.ten}</span> : null}
              </p>
            ) : null}
            {sp.trangThai === "ngung-ban" ? <p className={s.nhanNgung}>Đã ngừng kinh doanh</p> : null}
            {moTaNganSach ? <div className={s.spTagline} data-van="mo-ta-ngan" dangerouslySetInnerHTML={{ __html: moTaNganSach }} /> : null}

            {thongSoChinh.length ? (
              <ul className={s.spThongSoChinh} aria-label="Thông số chính" data-thong-so-chinh="">
                {thongSoChinh.map((h, i) => (
                  <li key={i}>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="m3 8.5 3 3 7-7" />
                    </svg>
                    <span className={s.spThongSoTen} data-k="ten">{h.ten}</span>
                    <span className={s.spThongSoGiaTri} data-k="gia-tri">{giaTriHienThi(h).replace(/\s*\(.*$/, "") || giaTriHienThi(h)}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <p className={s.spGia}>
              <strong>Giá:</strong> liên hệ để nhận báo giá theo cấu hình và số lượng.
            </p>
            <div className={s.spCta}>
              {/* Sườn FR-018: nút báo giá mở /bao-gia/ điền sẵn model; Zalo ngay cạnh. */}
              <a className={s.spNutChinh} href={`/bao-gia/?sp=${encodeURIComponent(sp.slug)}`}>
                Nhận báo giá <span aria-hidden="true">→</span>
              </a>
              <a className={s.spNutPhu} href={lh.zaloUrl}>
                Zalo tư vấn
              </a>
            </div>
            <p className={s.spHotline}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M5.6 9.3a11.7 11.7 0 0 0 5.1 5.1l1.7-1.7c.2-.2.5-.3.8-.2.9.3 1.8.5 2.8.5.4 0 .8.3.8.8v2.7c0 .4-.4.8-.8.8A13.3 13.3 0 0 1 2.7 4.1c0-.4.4-.8.8-.8h2.7c.5 0 .8.4.8.8 0 1 .2 1.9.5 2.8.1.3 0 .6-.2.8z" />
              </svg>
              Hotline <a href={lh.tel}>{lh.hotline}</a>
            </p>
            {coPhanPhoi ? (
              <p className={s.spTinCay}>
                Phân phối chính hãng {hang!.ten}
                {hang!.hoSoPhanPhoi?.phamVi ? ` · ${hang!.hoSoPhanPhoi.phamVi}` : ""}
                {nhomHang ? <a href={duongDanChuan(nhomHang.slug)}> · Xem giấy chứng nhận</a> : null}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mục neo như trang Luxwave — chỉ hiện các phần có nội dung. */}
      <nav className={s.spMucLuc} aria-label="Mục lục sản phẩm">
        <ul>
          <li>
            <a href="#thong-so">Thông số</a>
          </li>
          {noiDungSach ? (
            <li>
              <a href="#gioi-thieu">Giới thiệu</a>
            </li>
          ) : null}
          {catalog.length ? (
            <li>
              <a href="#tai-ve">Tài liệu</a>
            </li>
          ) : null}
          {duAn.length ? (
            <li>
              <a href="#du-an-da-dung">Dự án</a>
            </li>
          ) : null}
          {lienQuanR?.docs.length ? (
            <li>
              <a href="#lien-quan">Liên quan</a>
            </li>
          ) : null}
        </ul>
      </nav>

      {sp.trangThai === "ngung-ban" && thayTheR?.docs[0] ? (
        <section className={s.khoi} aria-labelledby="thay-the">
          <h2 id="thay-the">Sản phẩm thay thế</h2>
          <div className={s.luoi}>
            <TheSanPham sp={thayTheR.docs[0]} />
          </div>
        </section>
      ) : null}

      <section className={`${s.khoiThongSo} ${s.dai}`} aria-labelledby="thong-so">
        <h2 id="thong-so">Thông số kỹ thuật {sp.ten}</h2>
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
          // Rà /impeccable 21/11: trạng thái trống là một ô gọn có nút gọi, không còn dòng chữ 14 px giữa dải nền rộng.
          <div className={s.chuaCoTL}>
            <p>{CHUA_CO_TAI_LIEU}. Gọi {lh.hotline} để nhận thông số chính hãng.</p>
            <a className={s.spNutPhu} href={lh.tel}>
              Gọi {lh.hotline}
            </a>
          </div>
        )}
      </section>

      {noiDungSach ? (
        <section className={s.khoi} id="gioi-thieu" aria-label="Giới thiệu sản phẩm">
          <div className="prose container-narrow" data-van="noi-dung" style={{ paddingInline: 0 }} dangerouslySetInnerHTML={{ __html: noiDungSach }} />
        </section>
      ) : null}

      {catalog.length ? (
        <section className={`${s.khoi} ${s.dai}`} aria-labelledby="tai-ve">
          <h2 id="tai-ve">Tài liệu và phần mềm</h2>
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

      <KhoiBaiLienQuan spIds={[Number(sp.id)]} id="bai-lien-quan" tieuDe="Bài viết liên quan" />

      {lienQuanR?.docs.length ? (
        <section className={s.khoi} aria-labelledby="lien-quan">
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
