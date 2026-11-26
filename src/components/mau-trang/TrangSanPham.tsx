import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { docCayNhom, viTriNhom } from "@/lib/cayNhom";
import { anhDapUng, laBannerCam } from "@/lib/anhWp";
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
import { ThuVienAnh, type AnhTv } from "./ThuVienAnh";
import { CuonSp } from "./CuonSp";
import { KhoiBaiLienQuan } from "./KhoiLienQuan";
import { dichCongTrinh, type CongTrinhCongKhai } from "./TrangCongTrinh";
import sp2 from "./trang-sp.module.css";
import s from "./mau-trang.module.css";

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
  // Người dùng 26/11: bỏ điều kiện giấy chứng nhận đã xác minh cho dòng phân phối — hãng đặt vai trò "nhà phân phối chính thức"
  // là hiện. Ảnh giấy / link giấy vẫn chỉ hiện khi có giấy đã xác minh (phanPhoiHien).
  const coGiayPp = hang ? phanPhoiHien(hang) : false;
  const hangX = hang as { vaiTro?: string | null; huyHieu?: string | null } | undefined;
  const coPhanPhoi = coGiayPp || hangX?.vaiTro === "nha-phan-phoi-chinh-thuc";
  const nhanPhanPhoi = (hangX?.huyHieu?.trim() || "Nhà phân phối chính hãng").replace(/^./, (c) => c.toLowerCase());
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
  // Ô "thông số chính" (critique 26/11, P1): chọn theo nhóm sản phẩm — mỗi loại thiết bị có bộ thông số quyết định mua riêng;
  // không khớp nhóm nào thì dùng danh sách chung. Bỏ dòng trùng nhãn, bỏ dấu ":" cuối nhãn, giá trị dài để ở bảng.
  const chuoiLoai = `${viTri.map((v) => v.ten).join(" ")} ${sp.ten}`.toLowerCase();
  const BO_THEO_NHOM: [RegExp, RegExp[]][] = [
    [/xử lý|splicer|processor|bộ điều khiển màn|video wall/, [/tải|load capacity|điểm ảnh/i, /thẻ vào tối đa/i, /thẻ ra tối đa/i, /tổng số lớp|^số lớp|lớp hiển thị/i, /số cổng vào|đầu vào tối đa|độ phân giải vào|độ phân giải tối đa/i, /preset/i]],
    [/card nhận|receiving/, [/sức tải|độ phân giải tối đa/i, /nhóm dữ liệu|rgb song song/i, /điện áp/i, /kích thước/i]],
    [/màn hình led|module|cabin|tủ led|màn led/, [/pitch|khoảng cách điểm/i, /độ sáng|brightness|nits/i, /tần số quét|refresh/i, /ip\d|chống nước|cấp bảo vệ/i, /kích thước (tủ|cabin|module)/i, /góc nhìn/i]],
    [/khói|haze|tuyết|bong bóng|lửa|pháo|hiệu ứng/, [/công suất tiêu thụ|^công suất/i, /lưu lượng|output|khối lượng khói/i, /dung tích|bình chứa/i, /khoảng cách phun|độ cao phun/i, /thời gian (làm nóng|gia nhiệt)/i, /điều khiển|dmx/i]],
    [/đèn|light|laser|par|moving/, [/^công suất|công suất (đèn|led|tiêu thụ)/i, /nguồn sáng|bóng led|laser/i, /góc (chiếu|beam)/i, /ip\d|chống nước|cấp bảo vệ/i, /điều khiển|dmx|kênh/i]],
  ];
  const UU_TIEN = BO_THEO_NHOM.find(([r]) => r.test(chuoiLoai))?.[1] ?? [/pixel|khoảng cách điểm|pitch/i, /độ sáng|brightness|nits/i, /tần số quét|refresh/i, /độ phân giải|resolution|tải điểm ảnh|load capacity/i, /công suất|power/i, /ip\d|chống nước/i];
  const thuHang = (ten: string) => {
    const k = UU_TIEN.findIndex((r) => r.test(ten));
    return k === -1 ? UU_TIEN.length : k;
  };
  const nhanSach = (t: string) => t.trim().replace(/\s*:\s*$/, "");
  const daNhan = new Set<string>();
  const daLoai = new Set<number>(); // mỗi loại thông số (một dòng trong danh sách ưu tiên) chỉ lấy một ô
  const thongSoChinh = khongTrung(congKhai.length ? congKhai : (gocR as { thongSo?: HangThongSo[] | null } | null)?.thongSo?.filter((h) => h.ten && h.giaTri && !/^(giá|price|thương hiệu|xuất xứ|bảo hành)\b/i.test(h.ten.trim())) ?? [])
    .map((h, i) => ({ h: { ...h, ten: nhanSach(h.ten) }, i }))
    .filter(({ h }) => !/^(model|mã|mã model|tên sản phẩm|hãng|thương hiệu)$/i.test(h.ten))
    .filter(({ h }) => (giaTriHienThi(h).replace(/\s*\(.*$/, "") || giaTriHienThi(h)).length <= 28 && h.ten.length <= 40)
    .sort((a, b) => thuHang(a.h.ten) - thuHang(b.h.ten) || a.i - b.i)
    .filter(({ h }) => {
      const k = h.ten.toLowerCase();
      const loaiTs = thuHang(h.ten);
      if (daNhan.has(k) || (loaiTs < UU_TIEN.length && daLoai.has(loaiTs))) return false;
      daNhan.add(k);
      daLoai.add(loaiTs);
      return true;
    })
    .slice(0, 4)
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
  // Khung chung 26/11: ảnh mở đầu bài cũ thường trùng ảnh đầu thư viện — bỏ để phần Tổng quan vào thẳng chữ.
  const noiDungBo = chuan.html.replace(/^\s*(?:<p[^>]*>\s*)?(?:<figure[^>]*>[\s\S]*?<\/figure>|(?:<a[^>]*>\s*)?<img[^>]*>(?:\s*<\/a>)?)(?:\s*<\/p>)?/, "");
  // Critique 26/11 (P2): bỏ câu rao kiểu "Bạn quan tâm… Hãy cùng SKV tìm hiểu qua bài viết dưới đây", tiêu đề đầu bài chỉ
  // lặp tên máy, và gạch đầu dòng chỉ có nhãn (vd "Khoảng cách chiếu:" không giá trị). Dữ liệu trong CSDL giữ nguyên.
  const chuThuan = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const noiDungSach = noiDungBo
    .replace(/^\s*<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i, (m, t) => (chuThuan(t).toLowerCase() === sp.ten.trim().toLowerCase() ? "" : m))
    .replace(/<p[^>]*>(?:(?!<\/p>)[\s\S])*?<\/p>/gi, (m) => (/(bạn (đang )?quan tâm|hãy cùng (skv )?tìm hiểu|qua bài viết (dưới đây|này)|liên hệ ngay)/i.test(chuThuan(m)) ? "" : m))
    .replace(/<li[^>]*>(?:(?!<\/li>)[\s\S])*?<\/li>/gi, (m) => (/:\s*$/.test(chuThuan(m)) || !chuThuan(m) ? "" : m));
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
  // Ảnh chụp sạch lên trước, banner cam xuống cuối (critique 26/11, P2); không có ảnh sạch thì giữ thứ tự cũ.
  const coBanner = await Promise.all(anh.map((a) => laBannerCam(a.url!)));
  const anhXep = coBanner.some((b) => !b) ? [...anh.filter((_, i) => !coBanner[i]), ...anh.filter((_, i) => coBanner[i])] : anh;
  const anhTv: AnhTv[] = await Promise.all(
    anhXep.slice(0, 12).map(async (a) => {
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
  const url = absolute(duongDanChuan(sp.slug));
  // Mục lục cột phải (khung chi tiết 26/11): chỉ các phần có nội dung, theo thứ tự trang.
  // Thẻ sản phẩm dưới cùng: bỏ thẻ không có ảnh (ô xám trống làm dải trông dở dang).
  const coAnhThe = (x: { anh?: unknown }) => Array.isArray(x.anh) && x.anh.some((a) => a && typeof a === "object" && (a as { url?: string }).url);
  const mucLucSp = (
    [
      ["#thong-so", "Thông số"],
      noiDungSach ? ["#gioi-thieu", "Giới thiệu"] : null,
      video.length || catalog.length || tlHang.length ? ["#tai-ve", video.length && (catalog.length || tlHang.length) ? "Tài liệu, video" : video.length ? "Video" : "Tài liệu"] : null,
      duAn.length ? ["#du-an-da-dung", "Dự án"] : null,
      dungKemR?.docs.some(coAnhThe) ? ["#dung-kem", "Dùng kèm"] : null,
    ].filter(Boolean) as [string, string][]
  );

  return (
    <main className={sp2.trang}>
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

      {/* Khung sản phẩm chung 26/11 (bản 2): đầu trang nền xám — ảnh lớn trái; tên, loại/hãng, mô tả ngắn, thông số chính, nút báo giá phải. */}
      <div className={sp2.dau} data-sp-dau="">
        <div className={`container ${sp2.lopTruoc}`}>
          <nav aria-label="Vị trí trang">
            <ol className="breadcrumb">
              <li>
                <Link href="/" prefetch={false}>
                  Trang chủ
                </Link>
              </li>
              {viTri.map((v) => (
                <li key={v.href}>
                  <a href={v.href}>{v.ten}</a>
                </li>
              ))}
              <li aria-current="page">{sp.ten}</li>
            </ol>
          </nav>
          <div className={sp2.dauLuoi}>
            <div className={sp2.anh} data-lop="anh">{anhTv.length ? <ThuVienAnh anh={anhTv} ten={sp.ten} /> : <div className={s.anhChinh}><span className={s.chuaCo}>Chưa có ảnh</span></div>}</div>
            <div className={sp2.thongTin} data-lop="chu">
              <h1 className={sp2.ten}>{sp.ten}</h1>
              {viTri.length || coHang ? (
                <p className={sp2.meta}>
                  {viTri.length ? <a href={viTri[viTri.length - 1].href}>{viTri[viTri.length - 1].ten}</a> : null}
                  {coHang && viTri.length ? <span aria-hidden="true"> · </span> : null}
                  {coHang ? nhomHang ? <a href={duongDanChuan(nhomHang.slug)}>{hang!.ten}</a> : <span>{hang!.ten}</span> : null}
                </p>
              ) : null}
              {sp.trangThai === "ngung-ban" ? <p className={sp2.ngung}>Đã ngừng kinh doanh</p> : null}
              {moTaNganSach ? (
                <div className={sp2.dan} data-van="mo-ta-ngan" dangerouslySetInnerHTML={{ __html: moTaNganSach }} />
              ) : chuan.doanDau || tomTat ? (
                <p className={sp2.dan} data-tom-tat="">
                  {chuan.doanDau || tomTat}
                </p>
              ) : null}
              {thongSoChinh.length >= 2 ? (
                <ul className={sp2.chinh} aria-label="Thông số chính" data-thong-so-chinh="">
                  {thongSoChinh.slice(0, 4).map((h, i) => (
                    <li key={i}>
                      <span data-k="ten">{h.ten}</span>
                      <b data-k="gia-tri">{giaTriHienThi(h).replace(/\s*\(.*$/, "") || giaTriHienThi(h)}</b>
                    </li>
                  ))}
                </ul>
              ) : null}
              {bangHien.length ? (
                <p className={sp2.nguonDau}>
                  <a href="#thong-so">
                    {congKhai.length && nguon[0]
                      ? `Thông số theo tài liệu ${coHang ? hang!.ten : "hãng"}${nguon[0].tenBan && /^v?\d/i.test(nguon[0].tenBan) ? `, ${nguon[0].tenBan}` : ""}`
                      : congKhai.length
                        ? "Thông số theo tài liệu hãng"
                        : "Thông số SKV tổng hợp, chưa đối chiếu tài liệu hãng"}
                  </a>
                </p>
              ) : null}
              <div className={sp2.hanhDong} data-sp-moc="">
                {/* 25/11 (người dùng): không số hotline; nút chính "Nhận báo giá" mở /bao-gia/ điền sẵn model. */}
                <a className={sp2.nut} href={`/bao-gia/?sp=${encodeURIComponent(sp.slug)}`}>
                  Nhận báo giá <span aria-hidden="true">→</span>
                </a>
                {bangHien.length ? (
                  <a className={sp2.lk} href="#thong-so">
                    Xem thông số
                  </a>
                ) : null}
              </div>
              {coPhanPhoi ? (
                <p className={sp2.phanPhoi}>
                  <span>
                    SKV Lighting là {nhanPhanPhoi} {hang!.ten}
                    {coGiayPp && nhomHang ? (
                      <>
                        {" · "}
                        <a href={duongDanChuan(nhomHang.slug)}>giấy chứng nhận</a>
                      </>
                    ) : null}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Thanh mục bám: thay cột mục lục bên phải; luôn có đường tới báo giá khi cuộn. */}
      {mucLucSp.length > 1 ? (
        <nav className={sp2.thanh} aria-label="Trên trang" data-sp-thanh="">
          <div className="container">
            <span className={sp2.thanhTen}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ sản phẩm */}
              {anhTv[0] ? <img src={anhTv[0].nho} alt="" width={36} height={36} loading="lazy" decoding="async" /> : null}
              <b>{sp.ten}</b>
            </span>
            <ul>
              {mucLucSp.map(([href, nhan]) => (
                <li key={href}>
                  <a href={href}>{nhan}</a>
                </li>
              ))}
            </ul>
            <a className={sp2.nutNho} href={`/bao-gia/?sp=${encodeURIComponent(sp.slug)}`}>
              <span className={sp2.chuDai}>Nhận báo giá</span>
              <span className={sp2.chuNgan} aria-hidden="true">Báo giá</span>
            </a>
          </div>
        </nav>
      ) : null}

      <CuonSp />
      <div className="container">
        {sp.trangThai === "ngung-ban" && thayTheR?.docs[0] ? (
          <section data-hien="" className={sp2.phan} aria-labelledby="thay-the">
            <h2 id="thay-the">Sản phẩm thay thế</h2>
            <div className={`${sp2.noi} ${sp2.luoi4}`}>
              <TheSanPham sp={thayTheR.docs[0]} />
            </div>
          </section>
        ) : null}

        <section data-hien="" className={sp2.phan} id="thong-so-muc" aria-labelledby="thong-so">
          <div className={sp2.dauPhan}>
          <h2 id="thong-so">Thông số kỹ thuật</h2>
          {bangHien.length && (nguon.length || nguonUrl.length) ? (
            <p className={sp2.ghi} data-nguon="">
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
          {bangHien.length && thongSoSkv.length ? (
            <p className={sp2.ghi} data-nguon="skv">
              Thông số do SKV Lighting tổng hợp, chưa đối chiếu tài liệu hãng. Cần số chính xác cho dự án, hãy <a href={lh.zaloUrl}>nhắn Zalo cho SKV</a>.
            </p>
          ) : null}
          </div>
          <div className={sp2.noi}>
            {bangHien.length > 12 ? (
              <div className={sp2.timTs}>
                <label>
                  <span className="sr-only">Tìm trong thông số</span>
                  <input type="search" placeholder="Tìm trong thông số, ví dụ: công suất, IP, DMX" data-loc-ts="" autoComplete="off" />
                </label>
                <span data-loc-dem="" aria-live="polite" />
              </div>
            ) : null}
            {bangHien.length ? (
              <>
                {bangDau.map((g, i) => (
                  <table key={i} className={sp2.bang}>
                    {g.nhom ? <caption>{g.nhom}</caption> : null}
                    <tbody>
                      {g.hang.map((h, j) => (
                        <tr key={j}>
                          <th scope="row">{h.ten.trim().replace(/\s*:\s*$/, "")}</th>
                          <td>{giaTriHienThi(h)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ))}
                {soDongSau ? (
                  <details className={sp2.them}>
                    <summary>Xem đầy đủ thông số ({soDongSau} dòng nữa)</summary>
                    {bangSau.map((g, i) => (
                      <table key={i} className={sp2.bang}>
                        {g.nhom ? <caption>{g.nhom}</caption> : null}
                        <tbody>
                          {g.hang.map((h, j) => (
                            <tr key={j}>
                              <th scope="row">{h.ten.trim().replace(/\s*:\s*$/, "")}</th>
                              <td>{giaTriHienThi(h)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ))}
                  </details>
                ) : null}
              </>
            ) : (
              <p className={sp2.trong}>
                {CHUA_CO_TAI_LIEU}. <a href={lh.zaloUrl}>Nhắn Zalo cho SKV</a> để nhận thông số chính hãng.
              </p>
            )}
          </div>
        </section>

        {noiDungSach ? (
          <section data-hien="" className={sp2.phan} id="gioi-thieu-muc" aria-labelledby="gioi-thieu">
            <h2 id="gioi-thieu">Giới thiệu</h2>
            <div className={`${sp2.noi} ${sp2.doc}`}>
              <MoRong nhan="giới thiệu">
                <div className="prose" data-van="noi-dung" dangerouslySetInnerHTML={{ __html: noiDungSach }} />
              </MoRong>
            </div>
          </section>
        ) : null}

        {video.length || catalog.length || tlHang.length ? (
          <section data-hien="" className={sp2.phan} id="tai-ve-muc" aria-labelledby="tai-ve">
            <h2 id="tai-ve">{video.length && (catalog.length || tlHang.length) ? "Tài liệu và video" : video.length ? "Video" : "Tài liệu, phần mềm"}</h2>
            <ul className={`${sp2.noi} ${sp2.luoiTai}`}>
              {video.map((id, k) => (
                <li key={id} id={k === 0 ? "video" : undefined}>
                  <a className={sp2.vid} href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener">
                    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh bìa YouTube */}
                    <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} width={320} height={180} alt="" loading="lazy" decoding="async" />
                    <b>{tenVideo[k] ?? `Video ${sp.ten}${video.length > 1 ? ` (${k + 1})` : ""}`}</b>
                  </a>
                </li>
              ))}
              {catalog.map((t) => (
                <li key={t.id}>
                  <a href={(t.file as { url: string }).url} download>
                    <b>{t.ten}</b>
                    <span>PDF{t.tenBan ? ` · ${t.tenBan}` : ""} · Tải về</span>
                  </a>
                </li>
              ))}
              {tlHang.map((t) => (
                <li key={t.id}>
                  <a href={t.urlHang!} target="_blank" rel="noopener">
                    <b>{t.ten}</b>
                    <span>Trên web hãng{t.tenBan ? ` · ${t.tenBan}` : ""}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {duAn.length ? (
          <section data-hien="" className={sp2.phan} id="du-an-muc" aria-labelledby="du-an-da-dung">
            <h2 id="du-an-da-dung">Dự án đã dùng</h2>
            <ul className={`${sp2.noi} ${sp2.duAn}`}>
              {duAn.map(({ c, dich }) => (
                <li key={c.id}>
                  <a href={dich}>{c.ten}</a>
                  {[c.diaDiem, c.nam].filter(Boolean).length ? <span>{[c.diaDiem, c.nam].filter(Boolean).join(" · ")}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <KhoiHoiDap ds={sp.hoiDap} />

        {dungKemR?.docs.some(coAnhThe) ? (
          <section data-hien="" className={sp2.phan} id="dung-kem-muc" aria-labelledby="dung-kem">
            <h2 id="dung-kem">Dùng kèm với</h2>
            <div className={`${sp2.noi} ${sp2.luoi4}`}>
              {dungKemR.docs.filter(coAnhThe).slice(0, 4).map((x) => (
                <TheSanPham key={x.id} sp={x} />
              ))}
            </div>
          </section>
        ) : null}

        {lienQuanR?.docs.some(coAnhThe) ? (
          <section data-hien="" className={sp2.phan} aria-labelledby="lien-quan">
            <h2 id="lien-quan">Sản phẩm liên quan</h2>
            <div className={`${sp2.noi} ${sp2.luoi4}`}>
              {lienQuanR.docs.filter(coAnhThe).slice(0, 4).map((x) => (
                <TheSanPham key={x.id} sp={x} />
              ))}
            </div>
          </section>
        ) : null}

        <KhoiBaiLienQuan spIds={[Number(sp.id)]} id="bai-lien-quan" tieuDe="Bài viết liên quan" />

        {/* Hàng kết (critique 26/11, P2): trang khép lại bằng chính sản phẩm và bước tiếp theo, không trôi vào khoảng trắng. */}
        <aside className={sp2.ket} aria-label="Bước tiếp theo">
          <div>
            <p className={sp2.ketTen}>{sp.ten}</p>
            <p className={sp2.ketDan}>Gửi kích thước màn, không gian hoặc số lượng cần dùng, SKV đề xuất cấu hình và báo giá.</p>
          </div>
          <div className={sp2.hanhDong}>
            <a className={sp2.nut} href={`/bao-gia/?sp=${encodeURIComponent(sp.slug)}`}>
              Nhận báo giá <span aria-hidden="true">→</span>
            </a>
            <a className={sp2.lk} href={lh.zaloUrl}>
              Hoặc nhắn Zalo
            </a>
          </div>
        </aside>
      </div>

    </main>
  );
}
