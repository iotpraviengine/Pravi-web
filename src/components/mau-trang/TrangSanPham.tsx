import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { docCayNhom, viTriNhom } from "@/lib/cayNhom";
import { anhDapUng } from "@/lib/anhWp";
import { lamSachHtml } from "@/lib/lamSachHtml";
import { tieuDeVideo } from "@/lib/tieuDeVideo";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docLienHe } from "@/lib/lienHe";
import { thongSoHopLe } from "@/lib/nguonHopLe";
import { CHUA_CO_TAI_LIEU, giaTriHienThi, seoCongKhaiSanPham } from "@/lib/sanPhamCongKhai";
import { absolute } from "@/lib/site";
import { urlThuocHang, type HangThongSo } from "@/lib/thongSoCongKhai";

import { idCua, idsCua, laySanPhamCongKhai, layPayload, TheSanPham, type AnhCongKhai, type Ref } from "./chung";
import { chuanHoaNoiDungCu } from "@/lib/noiDungCu";

import { KhoiHoiDap } from "./KhoiHoiDap";
import { MoRong } from "./MoRong";
import { NutBaoGia } from "./NutBaoGia";
import { ThuVienAnh, type AnhTv } from "./ThuVienAnh";
import { KhoiBaiLienQuan } from "./KhoiLienQuan";
import { dichCongTrinh, type CongTrinhCongKhai } from "./TrangCongTrinh";
import s from "./mau-trang.module.css";
import m from "./nhom.module.css";
import { CotDanhMuc } from "./CotDanhMuc";
import { logoHang } from "@/lib/logoHang";

/**
 * Mẫu trang sản phẩm (T043) — hiến pháp II:
 * - Thông số chỉ từ `thongSoCongKhai` (hàng đã đối chiếu); không có hàng nào → "Chưa có tài liệu hãng".
 * - `canDuyetVan` (câu văn còn số liệu chưa duyệt) → KHÔNG hiện mô tả ngắn lẫn nội dung.
 * - Mô tả SEO và JSON-LD không mang số liệu chưa đối chiếu (moTaSeoSanPham, additionalProperty chỉ từ hàng công khai).
 * - Hãng, nhóm, tài liệu, sản phẩm liên quan, sản phẩm thay thế đọc lại với quyền khách (bỏ bản nháp, thùng rác).
 * - Thứ tự theo form trang sản phẩm trong bản trình sếp (slide 7, người dùng nhắc 23/11): tiêu đề, ảnh, tóm tắt, Nhận báo giá,
 *   rồi Điểm chính · Thông số kỹ thuật · Video · Tài liệu, phần mềm · Dùng kèm với · Dự án đã dùng · Phân phối chính hãng ·
 *   Câu hỏi thường gặp. Mục nào chưa có thông tin thì ẩn (trừ Thông số: luôn có, trống thì báo chưa có tài liệu hãng).
 */
/** Bỏ dòng trùng (cùng tên + giá trị) — dữ liệu web cũ hay lặp. */
const khongTrung = <T extends { ten: string; giaTri: string }>(ds: T[]) => {
  const da = new Set<string>();
  return ds.filter((h) => {
    const k = `${h.ten.trim().toLowerCase()}|${h.giaTri.trim().toLowerCase()}`;
    if (da.has(k)) return false;
    da.add(k);
    return true;
  });
};
const YT = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|shorts\/|v\/)|youtu\.be\/)([\w-]{11})/g;
/** Bỏ phần trong ngoặc của tên nhóm ("Bộ xử lý (VC, VX, H…)" → "bộ xử lý") để ghép câu tóm tắt. */
const tenTrongCau = (t: string) => {
  const g = t.replace(/\s*\(.*?\)\s*/g, " ").trim();
  return /^[A-Z]{2}/.test(g) ? g : g.charAt(0).toLowerCase() + g.slice(1);
};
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
  dungKem?: Ref[];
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

  const idDungKem = idsCua(sp.dungKem).filter((x) => String(x) !== String(sp.id));
  const [hangR, nhomR, catalogR, thayTheR, lienQuanR, dungKemR, tlHangR, gocR] = await Promise.all([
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
    idDungKem.length ? laySanPhamCongKhai({ id: { in: idDungKem } }, 8) : null,
    // Tài liệu hãng gắn với sản phẩm (datasheet, catalog… có đường dẫn trên web hãng) — mục "Tài liệu, phần mềm".
    payload.find({ collection: "tai-lieu", where: { sanPham: { in: [sp.id] } }, limit: 20, depth: 1, overrideAccess: false, select: { ten: true, tenBan: true, urlHang: true, file: true, hang: true } }),
    // Dữ liệu của SKV (web cũ) đọc nội bộ: video YouTube trong HTML gốc, mô tả/nội dung chưa duyệt, thông số chưa đối chiếu.
    // Người dùng 23/11: "cứ đưa dữ liệu sản phẩm từ bên SKV sang, không để trống" — hiện khi chưa có bản đã duyệt/đối chiếu.
    payload
      .findByID({ collection: "san-pham", id: sp.id, depth: 0, overrideAccess: true, select: { noiDungGoc: true, moTaNgan: true, noiDung: true, thongSo: true } })
      .catch(() => null),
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
  const tenMienHang = ((hang as { tenMienHang?: { tenMien?: string }[] } | undefined)?.tenMienHang ?? []).map((t) => t.tenMien ?? "").filter(Boolean);
  const daCoTl = new Set(catalog.map((t) => String(t.id)));
  const tlHang = ((tlHangR?.docs ?? []) as unknown as (TaiLieuCk & { hang?: Ref })[]).filter(
    (t) => !daCoTl.has(String(t.id)) && String(idCua(t.hang)) === String(idCua(sp.thuongHieu)) && urlThuocHang(t.urlHang, tenMienHang),
  );
  const video = [...new Set([...String((gocR as { noiDungGoc?: string | null } | null)?.noiDungGoc ?? "").matchAll(YT)].map((m) => m[1]))].slice(0, 3);
  const ungDung = idNhom.map((id) => cay.theoId.get(Number(id))).filter((n) => n?.loaiNhom === "ung-dung").map((n) => tenTrongCau(n!.ten));
  // Tóm tắt khi chưa có mô tả đã duyệt: chỉ ghép từ dữ kiện chắc chắn (loại thiết bị, hãng, nhóm ứng dụng), không số liệu.
  const loai = viTri.length ? tenTrongCau(viTri[viTri.length - 1].ten) : "";
  const tomTat = loai
    ? `${sp.ten} là ${loai}${coHang ? ` của hãng ${hang!.ten}` : ""}.${ungDung.length ? ` Dùng cho ${ungDung.slice(0, 4).join(", ")}.` : ""}`
    : "";
  // Fable X-04: ô "thông số chính" như Luxwave — bỏ dòng Model/Mã (sếp tạm bỏ mã model), ưu tiên thông số quyết định mua
  // (pixel pitch, độ sáng, tần số quét, độ phân giải, công suất…), còn lại theo thứ tự bảng; tối đa 5 dòng.
  const UU_TIEN = [/pixel|khoảng cách điểm|pitch/i, /độ sáng|brightness|nits/i, /tần số quét|refresh/i, /độ phân giải|resolution|tải điểm ảnh|load capacity/i, /công suất|power/i, /cổng|input|đầu vào|khe/i, /ip\d|chống nước/i];
  const thuHang = (ten: string) => {
    const k = UU_TIEN.findIndex((r) => r.test(ten));
    return k === -1 ? UU_TIEN.length : k;
  };
  const thongSoChinh = khongTrung(congKhai.length ? congKhai : (gocR as { thongSo?: HangThongSo[] | null } | null)?.thongSo?.filter((h) => h.ten && h.giaTri && !/^(giá|price|thương hiệu|xuất xứ|bảo hành)\b/i.test(h.ten.trim())) ?? [])
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => !/^(model|mã|mã model|tên sản phẩm)$/i.test(h.ten.trim()))
    .sort((a, b) => thuHang(a.h.ten) - thuHang(b.h.ten) || a.i - b.i)
    .slice(0, 5)
    .map(({ h }) => h);
  const anh = (sp.anh ?? []).filter((a): a is AnhCongKhai => Boolean(a && typeof a === "object" && (a as AnhCongKhai).url));
  const hienNoiDung = !sp.canDuyetVan;
  const moTa = seoCongKhaiSanPham({ ten: sp.ten, seo: sp.seo, canDuyetVan: sp.canDuyetVan, thuongHieu: hang ?? null, nhom }).moTa;
  // Alt/nhãn ảnh dùng tên sản phẩm: alt cũ của WordPress có thể mang thông số chưa đối chiếu (Codex P3-02).
  const goc = gocR as { moTaNgan?: string | null; noiDung?: string | null; thongSo?: HangThongSo[] | null } | null;
  const moTaNganNguon = hienNoiDung ? sp.moTaNgan : goc?.moTaNgan;
  const noiDungNguon = hienNoiDung ? sp.noiDung : goc?.noiDung;
  const coChu = (h: string) => h.replace(/<[^>]+>/g, "").replace(/&nbsp;|\s/g, "").length > 0;
  const moTaNganLam = moTaNganNguon ? lamSachHtml(moTaNganNguon).html : "";
  // Câu rao kiểu "Liên hệ ngay để có giá tốt!" không phải tóm tắt — khi đó dùng câu ghép từ dữ kiện.
  const chuMoTa = moTaNganLam.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const moTaNganSach = hienNoiDung ? (chuMoTa ? moTaNganLam : "") : chuMoTa.length >= 40 && !/^liên hệ/i.test(chuMoTa) ? moTaNganLam : "";
  // Nội dung đặt dưới mục "Giới thiệu" (h2): tiêu đề bên trong hạ một bậc (h1/h2 → h3…) để dàn ý trang không nhảy cấp.
  // Văn SKV chưa duyệt: bỏ bảng (thông số đã có ở mục Thông số kỹ thuật, bảng cũ hay lệch tài liệu hãng).
  const noiDungLam = noiDungNguon ? lamSachHtml(noiDungNguon).html : "";
  // Chuẩn hoá nội dung cũ (23/11): bỏ link thô, dòng rao, khối quảng cáo cuối bài, bảng thông số cũ (khi chưa duyệt);
  // đoạn mở đầu đủ nghĩa lên làm mô tả ngắn (khi chưa có mô tả đã duyệt). Dữ liệu trong CSDL giữ nguyên.
  const chuan = coChu(noiDungLam) ? chuanHoaNoiDungCu(noiDungLam, { boBang: !hienNoiDung, layDoanDau: !moTaNganSach }) : { html: "", doanDau: "" };
  const noiDungSach = chuan.html;
  // Chưa có hàng đối chiếu tài liệu hãng → hiện thông số SKV đã đăng (ghi rõ nguồn là SKV, chưa đối chiếu).
  // Bỏ dòng tiêu đề bảng lẫn vào dữ liệu cũ ("Hạng mục | Thông số") và dòng giá.
  const thongSoSkv = congKhai.length
    ? []
    : khongTrung(
        (goc?.thongSo ?? []).filter((h) => h.ten && h.giaTri && !/^(giá|price)\b/i.test(h.ten.trim()) && !/^(hạng mục|thông số( kỹ thuật)?|specifications?)$/i.test(h.ten.trim())),
      );
  const bangHien = congKhai.length ? congKhai : thongSoSkv;
  // Gom theo nhóm thông số (thongSoTheoNhom chỉ nhận hàng đã đối chiếu; bảng SKV cũng cần gom nên gom tại đây).
  const nhomBang: { nhom: string | null; hang: HangThongSo[] }[] = [];
  for (const h of bangHien) {
    const n = h.nhom?.trim() || null;
    const cuoi = nhomBang[nhomBang.length - 1];
    if (cuoi && cuoi.nhom === n) cuoi.hang.push(h);
    else nhomBang.push({ nhom: n, hang: [h] });
  }
  // Bảng dài: hiện trước 8 dòng (theo thứ tự tài liệu), phần còn lại trong "Xem đầy đủ thông số".
  const SO_DONG_DAU = 8;
  const bangDau: typeof nhomBang = [];
  const bangSau: typeof nhomBang = [];
  let daDem = 0;
  for (const g of nhomBang) {
    const truoc = g.hang.slice(0, Math.max(0, SO_DONG_DAU - daDem));
    const sau = g.hang.slice(truoc.length);
    if (truoc.length) bangDau.push({ nhom: g.nhom, hang: truoc });
    if (sau.length) bangSau.push({ nhom: truoc.length ? null : g.nhom, hang: sau });
    daDem += truoc.length;
  }
  const soDongSau = bangSau.reduce((t, g) => t + g.hang.length, 0);
  // Thư viện ảnh (tối đa 12 ảnh): srcset WordPress cho ảnh chính, cỡ nhỏ nhất làm thumbnail.
  const anhTv: AnhTv[] = await Promise.all(
    anh.slice(0, 12).map(async (a) => {
      const d = await anhDapUng(a.url!);
      // Thumbnail hiện 64px: lấy cỡ nhỏ nhất ≥ 128px (nét trên màn hình 2x), không có thì dùng ảnh chính.
      const ban = (d.srcSet ?? "")
        .split(",")
        .map((x) => x.trim().split(/\s+/))
        .map(([u, w]) => ({ u, w: parseInt(w ?? "", 10) || 0 }))
        .filter((x) => x.u && x.w >= 128)
        .sort((x, y) => x.w - y.w);
      const nho = ban[0]?.u || d.src;
      return { ...d, nho };
    }),
  );
  const tenVideo = await Promise.all(video.map((id) => tieuDeVideo(id)));
  // 25/11 (bố cục kiểu Nam Long AV): cột phải — cây danh mục mở nhánh của nhóm chính, ô hãng, ô báo giá.
  const nhanhGoc = cay.theoId.has(idChinh) ? (cay.chuoiCha(idChinh)[0] ?? cay.theoId.get(idChinh)) : undefined;
  const idMo = nhanhGoc?.loaiNhom === "loai-thiet-bi" ? nhanhGoc.id : null;
  const logoSp = coHang ? logoHang(hang!.slug, (hang as { logoNenToi?: unknown }).logoNenToi) : null;
  const url = absolute(duongDanChuan(sp.slug));

  return (
    <main className={`container ${s.spTrang}`}>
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
            {anhTv.length ? <ThuVienAnh anh={anhTv} ten={sp.ten} /> : <div className={s.anhChinh}><span className={s.chuaCo}>Chưa có ảnh</span></div>}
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
            {moTaNganSach ? (
              <div className={s.spTagline} data-van="mo-ta-ngan" dangerouslySetInnerHTML={{ __html: moTaNganSach }} />
            ) : chuan.doanDau || tomTat ? (
              <p className={s.spTagline} data-tom-tat="">
                {chuan.doanDau || tomTat}
              </p>
            ) : null}
            {thongSoChinh.length ? (
              <ul className={s.spThongSoChinh} aria-label="Thông số chính" data-thong-so-chinh="">
                {thongSoChinh.slice(0, 4).map((h, i) => (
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
          </div>
        </div>
      </div>

      <div className={m.boCuc}>
      <div className={m.spChinh}>
      {/* Mục neo: chỉ các mục có nội dung, đúng thứ tự form. */}
      <nav className={s.spMucLuc} aria-label="Mục lục sản phẩm">
        <ul>
          {(
            [
              noiDungSach ? ["#gioi-thieu", "Tổng quan"] : null,
              ["#thong-so", "Thông số"],
              video.length ? ["#video", "Video"] : null,
              catalog.length || tlHang.length ? ["#tai-ve", "Tài liệu"] : null,
              dungKemR?.docs.length ? ["#dung-kem", "Dùng kèm"] : null,
              duAn.length ? ["#du-an-da-dung", "Dự án"] : null,
            ].filter(Boolean) as [string, string][]
          ).map(([href, nhan]) => (
            <li key={href}>
              <a href={href}>{nhan}</a>
            </li>
          ))}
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

      {noiDungSach ? (
        <section className={s.khoi} aria-labelledby="gioi-thieu">
          <h2 id="gioi-thieu">Tổng quan {sp.ten}</h2>
          <MoRong nhan="tổng quan">
            <div className="prose" data-van="noi-dung" dangerouslySetInnerHTML={{ __html: noiDungSach }} />
          </MoRong>
        </section>
      ) : null}

      <section className={`${s.khoiThongSo} ${m.oThongSo}`} aria-labelledby="thong-so">
        <h2 id="thong-so">Thông số kỹ thuật {sp.ten}</h2>
        {bangHien.length ? (
          <>
            {bangDau.map((g, i) => (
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
            {soDongSau ? (
              <details className={s.bangDayDu}>
                <summary>
                  Xem đầy đủ thông số <span>({soDongSau} dòng nữa)</span>
                </summary>
                {bangSau.map((g, i) => (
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
              </details>
            ) : null}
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
            {thongSoSkv.length ? (
              <p className={s.nguon} data-nguon="skv">
                Thông số do SKV Lighting tổng hợp, chưa đối chiếu tài liệu hãng. Cần thông số chính xác cho dự án, hãy{" "}
                <a href={`/bao-gia/?sp=${encodeURIComponent(sp.slug)}`}>gửi yêu cầu báo giá</a>.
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

      {/* Video và tài liệu (23/11): đặt cạnh nhau khi cả hai đều có (xếp dọc trên điện thoại); thẻ video 16:9 có nút phát và
          tên video lấy từ YouTube; tài liệu là danh sách gọn có nút mở/tải. */}
      {video.length || catalog.length || tlHang.length ? (
        <div className={`${s.khoi} ${s.vdTl} ${video.length && (catalog.length || tlHang.length) ? s.vdTlHai : ""}`}>
          {video.length ? (
            <section aria-labelledby="video">
              <h2 id="video" className={s.tieuDeTrai}>
                Video
              </h2>
              <ul className={s.dsVideo2}>
                {video.map((id, k) => (
                  <li key={id}>
                    <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener" className={s.theVideo}>
                      <span className={s.anhVideo}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh bìa YouTube */}
                        <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} width={480} height={360} alt="" loading="lazy" decoding="async" />
                        <span className={s.nutPhat} aria-hidden="true">
                          <svg viewBox="0 0 24 24">
                            <path d="M8 5.5v13l10.5-6.5z" />
                          </svg>
                        </span>
                      </span>
                      <span className={s.tenVideo}>{tenVideo[k] ?? `Video ${sp.ten}${video.length > 1 ? ` (${k + 1})` : ""}`}</span>
                      <span className={s.nguonVideo}>YouTube</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {catalog.length || tlHang.length ? (
            <section aria-labelledby="tai-ve">
              <h2 id="tai-ve" className={s.tieuDeTrai}>
                Tài liệu, phần mềm
              </h2>
              <ul className={s.dsTaiLieu2}>
                {catalog.map((t) => (
                  <li key={t.id}>
                    <span className={s.tenTl}>
                      {t.ten}
                      <span>PDF{t.tenBan ? ` · ${t.tenBan}` : ""}</span>
                    </span>
                    <a href={(t.file as { url: string }).url} className={s.nutTl} download>
                      Tải về
                    </a>
                  </li>
                ))}
                {tlHang.map((t) => (
                  <li key={t.id}>
                    <span className={s.tenTl}>
                      {t.ten}
                      <span>Trên web hãng{t.tenBan ? ` · ${t.tenBan}` : ""}</span>
                    </span>
                    <a href={t.urlHang!} className={s.nutTl} target="_blank" rel="noopener">
                      Mở
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}

      {dungKemR?.docs.length ? (
        <section className={s.khoi} aria-labelledby="dung-kem">
          <h2 id="dung-kem">Dùng kèm với</h2>
          <div className={`${s.luoi} ${m.luoiSp}`}>
            {dungKemR.docs.slice(0, dungKemR.docs.length >= 6 ? 6 : Math.min(dungKemR.docs.length, 3)).map((x) => (
              <TheSanPham key={x.id} sp={x} />
            ))}
          </div>
        </section>
      ) : null}

      {duAn.length ? (
        <section className={s.khoi} aria-labelledby="du-an-da-dung">
          <h2 id="du-an-da-dung">Dự án đã dùng {sp.ten}</h2>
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

      {coPhanPhoi ? (
        <section className={s.khoi} aria-labelledby="phan-phoi">
          <h2 id="phan-phoi">Phân phối chính hãng</h2>
          <p className={s.dongDan}>
            SKV Lighting phân phối chính hãng {hang!.ten}
            {hang!.hoSoPhanPhoi?.phamVi ? ` (${hang!.hoSoPhanPhoi.phamVi})` : ""}.{" "}
            {nhomHang ? <a href={duongDanChuan(nhomHang.slug)}>Xem giấy chứng nhận trên trang {hang!.ten}</a> : null}
          </p>
        </section>
      ) : null}

      <KhoiHoiDap ds={sp.hoiDap} />
      </div>
      <CotDanhMuc
        cay={cay}
        idMo={idMo}
        idDangXem={cay.theoId.has(idChinh) ? idChinh : null}
        nguon={`sp=${encodeURIComponent(sp.slug)}`}
        lh={lh}
        giua={
          coHang && nhomHang ? (
            <a className={m.oHangSp} href={duongDanChuan(nhomHang.slug)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- logo hãng tĩnh */}
              {logoSp ? <img src={logoSp} alt={hang!.ten} loading="lazy" decoding="async" /> : <strong>{hang!.ten}</strong>}
              <span>Xem sản phẩm {hang!.ten} →</span>
            </a>
          ) : null
        }
      />
      </div>

      <KhoiBaiLienQuan spIds={[Number(sp.id)]} id="bai-lien-quan" tieuDe="Bài viết liên quan" />

      {lienQuanR?.docs.length ? (
        <section className={s.khoi} aria-labelledby="lien-quan">
          <h2 id="lien-quan">Sản phẩm liên quan</h2>
          <div className={s.luoi}>
            {lienQuanR.docs.slice(0, 4).map((x) => (
              <TheSanPham key={x.id} sp={x} />
            ))}
          </div>
        </section>
      ) : null}

      <NutBaoGia nguon={sp.slug} sanPham loiMoi={`Cần tư vấn cấu hình hoặc báo giá ${sp.ten}? Gửi yêu cầu, kỹ thuật SKV gọi lại.`} />
    </main>
  );
}
