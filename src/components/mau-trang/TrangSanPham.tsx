
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { Fragment, type CSSProperties } from "react";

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
import { tag } from "@/lib/revalidate";
import { absolute } from "@/lib/site";
import { urlThuocHang, type HangThongSo } from "@/lib/thongSoCongKhai";

import { idCua, idsCua, laySanPhamCongKhai, layPayload, type AnhCongKhai, type Ref, type TheSp } from "./chung";
import { chuanHoaNoiDungCu } from "@/lib/noiDungCu";

import { KhoiHoiDap } from "./KhoiHoiDap";
import { MoRong } from "./MoRong";
import { NutChepBaoGia } from "./NutChepBaoGia";
import { AnhSpG2, type AnhSp as AnhTv } from "./AnhSpG2";
import { VideoSp } from "./VideoSp";
import { CuonSp } from "./CuonSp";
import { HienDanG2 } from "./HienDanG2";
import { layDongPhu } from "./dong-phu-sp";
import "@/app/(site)/g2/trang-san-pham.css";
import { KhoiBaiLienQuan } from "./KhoiLienQuan";
import { dichCongTrinh, type CongTrinhCongKhai } from "./TrangCongTrinh";
import g from "./g2.module.css";
import { TheSpG2 } from "./TheSpG2";

/**
 * Mẫu trang sản phẩm (T043) — hiến pháp II:
 * - Thông số chỉ từ `thongSoCongKhai` (hàng đã đối chiếu); không có hàng nào → "Chưa có tài liệu hãng".
 * - `canDuyetVan` (câu văn còn số liệu chưa duyệt) → KHÔNG hiện mô tả ngắn lẫn nội dung.
 * - Mô tả SEO và JSON-LD không mang số liệu chưa đối chiếu (moTaSeoSanPham, additionalProperty chỉ từ hàng công khai).
 * - Hãng, nhóm, tài liệu, sản phẩm liên quan, sản phẩm thay thế đọc lại với quyền khách (bỏ bản nháp, thùng rác).
 * - Bố cục theo mẫu chi tiết đã duyệt 26/11 (public/images/mau/thu2/h2.html): đầu trang ảnh trái / hãng, tên, tóm tắt, ô
 *   thông số chính, nút phải · thanh mục bám · Đặc điểm nổi bật · Giới thiệu (cột đọc + ô tư vấn) · Thông số kỹ thuật (nhóm
 *   trái, bảng phải, ô tìm) · dải Video · Catalogue và tài liệu · Dự án · Hỏi đáp · Dùng kèm · Liên quan · hàng kết.
 *   Mục nào chưa có dữ liệu thì ẩn (trừ Thông số: luôn có, trống thì báo chưa có tài liệu hãng). Không có chữ viết riêng cho
 *   một máy: chú thích ảnh, câu mô tả video, phụ đề thẻ dùng kèm của bản mẫu không có trường CMS nên không dựng.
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
  diemNoiBat?: { id?: string | null; tieuDe: string; moTa?: string | null; nguonTaiLieu?: Ref }[] | null;
  thongSoNoiBat?: { id?: string | null; ten: string; giaTri: string; nguonTaiLieu?: Ref }[] | null;
  catalog?: Ref[];
  lienQuan?: Ref[];
  dungKem?: Ref[];
  baoGia?: { maBaoGia?: string | null; ngan?: string | null; dayDu?: string | null } | null;
  seo?: { moTa?: string | null } | null;
};

type TaiLieuCk = { id: number | string; ten: string; tenBan?: string | null; urlHang?: string | null; file?: { url?: string | null } | number | null };

/**
 * Trang sản phẩm có bộ nhớ đệm (T087, 08/12): trước đây mỗi lượt tải chạy ~10 lượt truy vấn nối tiếp (TTFB 0,5–0,9 s trên moi).
 * Khóa đệm là nội dung phiên bản đã xuất bản (`doc`, bất biến theo mã phiên bản — layTrang.ts), nên sửa sản phẩm ra phiên bản
 * mới = khóa mới. Dữ liệu liên quan (hãng, nhóm, công trình, bài, tài liệu, sản phẩm cùng nhóm) làm mới theo tag `tim-kiem`
 * — mọi lần lưu nội dung có URL, hãng, tài liệu đều gọi `lamMoi(tag.timKiem)` (hết hạn ngay) — và tối đa vài phút (cacheLife).
 */
export async function TrangSanPham({ doc }: { doc: Record<string, unknown> }) {
  "use cache";
  cacheTag(tag.timKiem, tag.global("lien-he"));
  cacheLife("minutes");
  return <TrangSanPhamTho doc={doc} />;
}

async function TrangSanPhamTho({ doc }: { doc: Record<string, unknown> }) {
  const sp = doc as unknown as DocSp;
  const payload = await layPayload();
  const lh = await docLienHe();
  // Hàng công khai = đã đối chiếu VÀ nguồn còn hợp lệ — cùng quy tắc với API (src/lib/nguonHopLe.ts).
  const nguonKiem = await thongSoHopLe(payload, sp.thongSo, sp.thuongHieu);
  const congKhai = nguonKiem.hang;
  // Đặc điểm nổi bật: chỉ ô có nguồn tài liệu hãng còn hợp lệ — kiểm bằng đúng quy tắc của bảng thông số.
  const ddGoc = (sp.diemNoiBat ?? []).filter((d) => d?.tieuDe?.trim());
  const ddKiem = ddGoc.length
    ? await thongSoHopLe(payload, ddGoc.map((d, i) => ({ ten: d.tieuDe, giaTri: String(i), nguonTaiLieu: d.nguonTaiLieu as HangThongSo["nguonTaiLieu"], trangThai: "da-doi-chieu" as const })), sp.thuongHieu)
    : null;
  const diemNoiBat = (ddKiem?.hang ?? []).map((h) => ddGoc[Number(h.giaTri)]).filter(Boolean);
  // Thông số nổi bật chọn tay (bảng "Thông số chính" trên điện thoại): cùng quy tắc nguồn với bảng thông số.
  const tsnbGoc = (sp.thongSoNoiBat ?? [])
    .filter((h) => h?.ten?.trim() && h?.giaTri?.trim())
    .map((h) => ({ ten: h.ten.trim(), giaTri: h.giaTri.trim(), nguonTaiLieu: h.nguonTaiLieu as HangThongSo["nguonTaiLieu"], trangThai: "da-doi-chieu" as const }));
  const tsnbKq = tsnbGoc.length ? await thongSoHopLe(payload, tsnbGoc, sp.thuongHieu) : null;
  const thongSoNoiBat = tsnbKq?.hang ?? [];
  // Nguồn của bảng "Thông số chính" chọn tay: tài liệu hãng của hàng đầu tiên còn hợp lệ.
  const idTlTsnb = thongSoNoiBat[0] ? String(typeof thongSoNoiBat[0].nguonTaiLieu === "object" && thongSoNoiBat[0].nguonTaiLieu ? (thongSoNoiBat[0].nguonTaiLieu as { id: number | string }).id : thongSoNoiBat[0].nguonTaiLieu) : "";
  const tlTsnb = idTlTsnb ? tsnbKq?.taiLieu.get(idTlTsnb) : undefined;
  const idNhom = idsCua(sp.nhom);
  const idLienQuan = idsCua(sp.lienQuan).filter((x) => String(x) !== String(sp.id));

  const idDungKem = idsCua(sp.dungKem).filter((x) => String(x) !== String(sp.id));
  const [hangR, nhomR, catalogR, thayTheR, lienQuanR, dungKemR, tlHangR, gocR] = await Promise.all([
    // Đọc nội bộ để biết hồ sơ phân phối và xác minh (khách không đọc được qua API); trang chỉ hiện phần được phép (T112).
    idCua(sp.thuongHieu) ? payload.find({ collection: "thuong-hieu", where: { id: { equals: idCua(sp.thuongHieu) } }, limit: 1, depth: 1, overrideAccess: true }) : null,
    idNhom.length ? payload.find({ collection: "nhom-san-pham", where: { id: { in: idNhom } }, limit: 10, depth: 0, overrideAccess: false, select: { ten: true, slug: true } }) : null,
    idsCua(sp.catalog).length ? payload.find({ collection: "tai-lieu", where: { id: { in: idsCua(sp.catalog) } }, limit: idsCua(sp.catalog).length, depth: 1, overrideAccess: false }) : null,
    sp.trangThai === "ngung-ban" && idCua(sp.thayThe) ? laySanPhamCongKhai({ id: { equals: idCua(sp.thayThe) } }, 1) : null,
    // Fable 02/12: danh sách chọn tay (nhập từ web cũ) có thể khác loại (bộ chuyển quang cạnh bộ xử lý) → chỉ giữ sản phẩm
    // cùng nhóm; còn dưới 2 thì lấy theo nhóm (xem lqChonTay bên dưới).
    idLienQuan.length && idCua(sp.nhomChinh)
      ? laySanPhamCongKhai({ and: [{ id: { in: idLienQuan } }, { nhomChinh: { equals: idCua(sp.nhomChinh) } }] }, 8)
      : idLienQuan.length
      ? laySanPhamCongKhai({ id: { in: idLienQuan } }, 8)
      : idCua(sp.nhomChinh)
        ? laySanPhamCongKhai({ and: [{ nhomChinh: { equals: idCua(sp.nhomChinh) } }, { id: { not_equals: sp.id } }] }, 6)
        : idNhom.length
        ? laySanPhamCongKhai({ and: [{ nhom: { in: idNhom.slice(0, 1) } }, { id: { not_equals: sp.id } }] }, 6)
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
  // Mạnh duyệt 01/12 (bảng 4 ô theo loại thiết bị, căn cứ báo giá thật): thứ tự = thứ tự ưu tiên; thiếu dòng nào thì lấy dòng kế
  // tiếp trong danh sách, rồi tới các dòng còn lại của bảng. Nhóm khớp đầu tiên thắng — bộ chuyển quang trước bộ xử lý (cùng
  // nằm dưới "Bộ xử lý hình ảnh"), cabin trước module.
  const ngoaiTroi = /ngoài trời|outdoor/.test(chuoiLoai);
  const BO_THEO_NHOM: [RegExp, RegExp[]][] = [
    [/chuyển đổi quang|fiber converter|\bcvt/, [/khoảng cách truyền|transmission distance/i, /chế độ quang|đơn mode|đa mode|single.?mode|multi.?mode|loại (sợi|cáp) quang/i, /cổng (ethernet|mạng)/i, /cổng quang/i, /bước sóng/i]],
    [/card nhận|receiving/, [/sức tải|khả năng tải|tải tối đa|độ phân giải tối đa/i, /hub75|cổng hub/i, /nhóm dữ liệu|rgb song song/i, /gam màu|độ sâu màu|color depth/i, /điện áp/i]],
    [/xử lý|splicer|processor|bộ điều khiển màn|video wall/, [/tải tối đa|khả năng tải|dung lượng tải|sức tải|load capacity/i, /số cổng (ethernet )?ra|cổng (đầu )?ra|cổng mạng|cổng output/i, /số cổng vào|cổng (đầu )?vào|^đầu vào|số đầu vào|cổng input/i, /tổng số lớp|số lớp|lớp hiển thị|lớp hình|layer/i, /chiều rộng|chiều cao|độ phân giải (ra|đầu ra|output)/i, /thẻ (vào|ra) tối đa|card (input|output) tối đa/i, /preset/i]],
    [/nguồn led|bộ nguồn|power supply|g-energy/, [/điện áp ra|output voltage/i, /công suất/i, /điện áp vào|input voltage/i, /tản nhiệt|làm mát|cooling/i, /dòng ra|output current/i]],
    [/cabin|tủ led/, [/pitch|khoảng cách điểm|bước điểm/i, /công nghệ|loại led|đóng gói|chip led/i, /kích thước (tủ|cabin|tấm)/i, /^độ sáng|brightness|nits/i, /tần số quét|refresh/i]],
    [/module/, [/pitch|khoảng cách điểm|bước điểm/i, /kích thước module/i, /độ phân giải module/i, ngoaiTroi ? /ip\d|chống nước|cấp bảo vệ/i : /^độ sáng|brightness|nits/i, ngoaiTroi ? /^độ sáng|brightness|nits/i : /ip\d|chống nước|cấp bảo vệ/i]],
    [/màn hình led|màn led/, [/pitch|khoảng cách điểm/i, /^độ sáng|brightness|nits/i, /tần số quét|refresh/i, /ip\d|chống nước|cấp bảo vệ/i, /kích thước (tủ|cabin|module)/i, /góc nhìn/i]],
    [/khói|haze|tuyết|bong bóng|lửa|pháo|hiệu ứng/, [/công suất tiêu thụ|^công suất/i, /lưu lượng|output|khối lượng khói/i, /dung tích|bình chứa/i, /khoảng cách phun|độ cao phun/i, /thời gian (làm nóng|gia nhiệt)/i, /điều khiển|dmx/i]],
    [/đèn|light|laser|par|moving/, [/^công suất|công suất (đèn|led|tiêu thụ)/i, /nguồn sáng|bóng led|laser/i, /góc (chiếu|beam)/i, /ip\d|chống nước|cấp bảo vệ/i, /điều khiển|dmx|kênh/i]],
  ];
  const UU_TIEN = BO_THEO_NHOM.find(([r]) => r.test(chuoiLoai))?.[1] ?? [/pixel|khoảng cách điểm|pitch/i, /độ sáng|brightness|nits/i, /tần số quét|refresh/i, /độ phân giải|resolution|tải điểm ảnh|load capacity/i, /công suất|power/i, /ip\d|chống nước/i];
  const thuHang = (ten: string) => {
    const k = UU_TIEN.findIndex((r) => r.test(ten));
    return k === -1 ? UU_TIEN.length : k;
  };
  const nhanSach = (t: string) => t.trim().replace(/\s*:\s*$/, "");
  // Giá trị trong ô: phần trước "(" hoặc " – (" (phần giải thích để ở bảng đầy đủ), ví dụ "10.4 triệu pixel – (W-H) 16.384" → "10.4 triệu
  // pixel"; khoảng giá trị "DC 3,8V – 5,5V" giữ nguyên.
  // Fable 02/12: "Số cổng ra tối đa" thuộc nhóm thẻ ra video (HDMI/DVI…) — ghi rõ để không nhầm với cổng LED.
  const nhanO = (h: { ten: string; nhom?: string | null }) => (/video/i.test(h.nhom ?? "") && /cổng ra/i.test(h.ten) && !/video/i.test(h.ten) ? h.ten.replace(/cổng ra/i, "cổng ra video") : h.ten);
  const giaTriO = (h: HangThongSo) => giaTriHienThi(h).replace(/\s*(\s[–-]\s*)?\(.*$/, "").trim() || giaTriHienThi(h);
  const daNhan = new Set<string>();
  // Rà 28/11: hai ô cùng một số ("2.5mm" và "2,5mm") chỉ giữ một — so giá trị đã chuẩn hoá (dấu thập phân, khoảng trắng, hoa thường).
  const daGiaTri = new Set<string>();
  const giaTriChuan = (h: HangThongSo) => giaTriHienThi(h).toLowerCase().replace(/,/g, ".").replace(/\s+/g, "");
  const daLoai = new Set<number>(); // mỗi loại thông số (một dòng trong danh sách ưu tiên) chỉ lấy một ô
  // Ô thông số chính chỉ lấy hàng đã đối chiếu tài liệu hãng (rà soát 07/12 mục 3), không lấy thongSo SKV chưa đối chiếu.
  const thongSoChinh = khongTrung(congKhai.filter((h) => h.ten && h.giaTri && !/^(giá|price|thương hiệu|xuất xứ|bảo hành)\b/i.test(h.ten.trim())))
    .map((h, i) => ({ h: { ...h, ten: nhanSach(h.ten) }, i }))
    .filter(({ h }) => !/^(model|mẫu|mã|mã model|mã sản phẩm|tên sản phẩm|hãng|thương hiệu)$/i.test(h.ten))
    .filter(({ h }) => giaTriO(h).length <= 28 && h.ten.length <= 40)
    .sort((a, b) => thuHang(a.h.ten) - thuHang(b.h.ten) || a.i - b.i)
    .filter(({ h }) => {
      const k = h.ten.toLowerCase();
      const loaiTs = thuHang(h.ten);
      const v = giaTriChuan(h);
      if (daNhan.has(k) || daGiaTri.has(v) || (loaiTs < UU_TIEN.length && daLoai.has(loaiTs))) return false;
      daNhan.add(k);
      daGiaTri.add(v);
      daLoai.add(loaiTs);
      return true;
    })
    .slice(0, 6)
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
  // Rà soát 07/12 mục 3 (hiến pháp: thông số chỉ từ tài liệu hãng): KHÔNG còn hiện thông số SKV tổng hợp chưa đối chiếu.
  // Chưa có hàng đối chiếu tài liệu hãng → bảng trống, hiện "Chưa có tài liệu hãng" (CHUA_CO_TAI_LIEU). Dữ liệu `thongSo` giữ nguyên.
  const thongSoSkv: HangThongSo[] = [];
  const bangHien = congKhai.length ? congKhai : thongSoSkv;
  // Rà trình bày 01/12 (Mạnh): bảng ngắn (≤ 6 dòng) hiện ĐỦ ngay cạnh phần giới thiệu, thay 4 ô thông số chính — không lặp lại
  // thành bảng riêng phía dưới. Dữ liệu, đơn vị, điều kiện giữ nguyên (giaTriHienThi, không cắt ngoặc).
  const coCard = bangHien.some((h) => /^kiến trúc$/i.test(h.ten.trim()) && /cắm rút|modular/i.test(h.giaTri));
  // Gom theo nhóm thông số (thongSoTheoNhom chỉ nhận hàng đã đối chiếu; bảng SKV cũng cần gom nên gom tại đây).
  // Mẫu 26/11: mỗi nhóm một hàng — gom mọi dòng cùng tên nhóm (dữ liệu cũ hay xen kẽ nhóm), giữ thứ tự xuất hiện đầu.
  // Tên nhóm trùng tiêu đề phần ("Thông số kỹ thuật") coi như không có nhóm; chỉ một nhóm thì hiện bảng liền, không tên.
  const nhomBang: { nhom: string | null; hang: HangThongSo[] }[] = [];
  for (const h of bangHien) {
    const t = h.nhom?.trim() || null;
    // Tên nhóm chỉ là số ("1", "2" — dữ liệu web cũ) không có nghĩa: coi như không có nhóm (rà 28/11).
    const n = t && !/^thông số( kỹ thuật)?$/i.test(t) && !/^[\d\s.]+$/.test(t) ? t : null;
    const co = nhomBang.find((g) => (g.nhom ?? "").toLowerCase() === (n ?? "").toLowerCase());
    if (co) co.hang.push(h);
    else nhomBang.push({ nhom: n, hang: [h] });
  }
  if (nhomBang.length === 1) nhomBang[0].nhom = null;
  // 02/12 (Mạnh): mỗi nhóm thông số là một mục đóng/mở riêng — mặc định mở nhóm có tên đầu tiên (thường "Tổng quan"), các nhóm
  // khác thu gọn; bỏ cách chia "hiện trước vài nhóm + Xem đầy đủ". Bảng không chia nhóm hiện hết, không giấu dòng nào.
  const soNhomTen = nhomBang.filter((g) => g.nhom).length;
  const coTimTs = bangHien.length > 12 || soNhomTen >= 2;
  // Gợi ý ô tìm theo loại thiết bị (nhóm khớp đầu tiên thắng, cùng chuỗi loại với bảng 4 ô ở trên).
  const goiYTim =
    ([
      [/chuyển đổi quang|fiber converter|\bcvt/, "Tìm thông số: cổng quang, khoảng cách, bước sóng…"],
      [/card nhận|receiving/, "Tìm thông số: tải tối đa, HUB75, độ sâu màu…"],
      [/xử lý|splicer|processor|bộ điều khiển màn|video wall/, "Tìm thông số: HDMI, Output, layer…"],
      [/nguồn led|bộ nguồn|power supply|g-energy/, "Tìm thông số: điện áp, công suất, dòng ra…"],
      [/cabin|tủ led|module|màn hình led|màn led/, "Tìm thông số: pitch, độ sáng, tần số quét…"],
      [/khói|haze|tuyết|bong bóng|lửa|pháo|hiệu ứng/, "Tìm thông số: công suất, dung tích, DMX…"],
      [/đèn|light|laser|par|moving/, "Tìm thông số: công suất, góc chiếu, DMX…"],
    ] as [RegExp, string][]).find(([r]) => r.test(chuoiLoai))?.[1] ?? "Tìm thông số: công suất, kích thước…";
  // Thư viện ảnh (tối đa 12 ảnh): srcset WordPress cho ảnh chính, cỡ nhỏ nhất làm thumbnail.
  // Thứ tự ảnh đúng như trường "anh" trong CMS (người dùng 28/11: ảnh tổng hợp có tên model + thông số đứng đầu, quản trị viên
  // kéo thả đổi thứ tự). Không tự xếp lại theo màu ảnh lúc hiển thị (bỏ quy tắc "banner cam xuống cuối" 26/11).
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
  const url = absolute(duongDanChuan(sp.slug));
  const baoGia = `/bao-gia/?sp=${encodeURIComponent(sp.slug)}`;
  // Thẻ sản phẩm dưới cùng: bỏ thẻ không có ảnh (ô xám trống làm dải trông dở dang).
  const coAnhThe = (x: { anh?: unknown }) => Array.isArray(x.anh) && x.anh.some((a) => a && typeof a === "object" && (a as { url?: string }).url);
  // Tối đa 6 thẻ (điện thoại: một hàng vuốt ngang); máy tính vẫn hiện 4 thẻ đầu (CSS ẩn thẻ 5–6).
  // Máy tính giữ đúng 4 thẻ như trước; thẻ thêm (tới 6) chỉ hiện ở hàng vuốt trên màn hẹp (lớp chiHep).
  // 30/11: giữ đúng thứ tự "Dùng kèm với" trong CMS (danh sách theo thuật toán báo giá xen kẽ card → nguồn → bộ xử lý để 4 thẻ
  // máy tính có đủ loại); truy vấn trả theo thứ tự mặc định nên xếp lại theo id.
  const dkTheoId = new Map((dungKemR?.docs ?? []).map((x) => [String(x.id), x]));
  const dkCo = idDungKem.map((i) => dkTheoId.get(String(i))).filter((x): x is NonNullable<typeof x> => Boolean(x)).filter(coAnhThe);
  const dungKem = dkCo.slice(0, 6);
  // Vai trò của từng thiết bị dùng kèm = nhóm chính của nó (Card nhận, Cabin LED…) — không suy tương thích từ hãng.
  const vaiTroDk = new Map<string, string>();
  if (dungKem.length) {
    const r = await payload.find({ collection: "san-pham", where: { id: { in: dungKem.map((x) => x.id) } }, limit: dungKem.length, depth: 1, overrideAccess: false, select: { nhomChinh: true } });
    for (const d of r.docs as unknown as { id: number | string; nhomChinh?: { ten?: string } | number | null }[]) {
      const ten = d.nhomChinh && typeof d.nhomChinh === "object" ? d.nhomChinh.ten : null;
      if (ten) vaiTroDk.set(String(d.id), ten);
    }
  }
  // Liên quan theo nhóm (không chọn tay): trước đây lấy 4 rồi lọc ảnh — máy tính giữ đúng các thẻ đó, thẻ thêm xếp sau.
  const lqChonTay = idLienQuan.length > 0 && (lienQuanR?.docs.length ?? 0) >= 2;
  // Cùng nhóm chính (vd "Bộ xử lý hình ảnh"), không theo nhóm lớn — nhóm lớn gồm cả bộ chuyển quang, switcher.
  const lqNhom = lqChonTay || !idLienQuan.length || !idCua(sp.nhomChinh)
    ? (lienQuanR?.docs ?? [])
    : (await laySanPhamCongKhai({ and: [{ nhomChinh: { equals: idCua(sp.nhomChinh) } }, { id: { not_equals: sp.id } }] }, 6)).docs;
  // Không chọn tay: cùng hãng + cùng nhóm chính lên trước (vd H2 → các bộ xử lý NovaStar), rồi mới tới hãng khác.
  const lqCungHang = !lqChonTay && idCua(sp.thuongHieu) && idCua(sp.nhomChinh)
    ? (await laySanPhamCongKhai({ and: [{ nhomChinh: { equals: idCua(sp.nhomChinh) } }, { thuongHieu: { equals: idCua(sp.thuongHieu) } }, { id: { not_equals: sp.id } }] }, 24)).docs
    : [];
  // Cùng dòng máy trước (chữ cái đầu mã model: H2 → H5, H9, H15…), giữ thứ tự tên trong mỗi nhóm.
  const dongMay = sp.ten.match(/\b([A-Z]{1,3})-?\d/)?.[1];
  if (dongMay) {
    const cungDong = (x: { ten: string }) => new RegExp(`\\b${dongMay}-?\\d`).test(x.ten);
    lqCungHang.sort((a, b) => Number(cungDong(b)) - Number(cungDong(a)));
  }
  const lqDocs = [...lqCungHang, ...lqNhom.filter((x) => !lqCungHang.some((c) => String(c.id) === String(x.id)))];
  const lqMay = (lqChonTay ? lqDocs : lqDocs.slice(0, 4)).filter(coAnhThe).slice(0, 4);
  const lqThem = (lqChonTay ? lqDocs.filter(coAnhThe).slice(4) : lqDocs.slice(4).filter(coAnhThe)).slice(0, 6 - lqMay.length);
  const lienQuan = [...lqMay, ...lqThem];
  // Bảng "Thông số chính" (chỉ hiện trên màn hẹp, thay các ô số lớn): dòng chọn tay có nguồn, không có thì dùng bộ tự chọn.
  const bangChinh = thongSoNoiBat.length
    ? thongSoNoiBat.map((h) => ({ ten: nhanO(h as { ten: string; nhom?: string | null }), giaTri: h.giaTri }))
    : thongSoChinh.length >= 2
      ? thongSoChinh.map((h) => ({ ten: nhanO(h), giaTri: giaTriHienThi(h) }))
      : [];
  const coTaiLieu = catalog.length + tlHang.length > 0;
  // Tài liệu: một hàng mỗi tệp — nhãn loại tệp theo đuôi đường dẫn, không đoán.
  const duoiTep = (u: string) => (/\.(pdf|zip|rar|exe|dwg|docx?|xlsx?)(?:$|[?#])/i.exec(u)?.[1] ?? "").toUpperCase();
  const taiLieu = [
    ...catalog.map((t) => {
      const u = (t.file as { url: string }).url;
      const d = duoiTep(u) || "PDF";
      return { id: String(t.id), ten: t.ten, phu: [d, t.tenBan].filter(Boolean).join(" · "), href: u, nhan: `Tải ${d}`, taiVe: true, nhanTep: d };
    }),
    ...tlHang.map((t) => {
      const d = duoiTep(t.urlHang!);
      return { id: String(t.id), ten: t.ten, phu: [`Trên web ${coHang ? hang!.ten : "hãng"}`, t.tenBan].filter(Boolean).join(" · "), href: t.urlHang!, nhan: d ? `Mở ${d}` : "Mở trang", taiVe: false, nhanTep: d || "WEB" };
    }),
  ];
  // Ô giá trị: giá trị có nhiều ý tách bằng xuống dòng (dữ liệu nhập sẵn như vậy, ví dụ danh sách card) thì hiện thành danh sách
  // chữ gọn trong ô và dòng đó xếp nhãn trên, giá trị dưới trên điện thoại; giá trị một ý giữ nguyên chữ.
  // Dữ liệu cũ (H5/H9/H15, nhập từ tài liệu hãng) ngăn ý bằng " · ": từ 3 ý trở lên cũng hiện thành danh sách; 2 ý giữ một dòng.
  const yGiaTri = (h: HangThongSo) => {
    const ds = giaTriHienThi(h).split(/\n+/).map((x) => x.trim()).filter(Boolean);
    if (ds.length === 1) {
      const cham = ds[0].split(" · ").map((x) => x.trim()).filter(Boolean);
      if (cham.length >= 3) return cham;
    }
    return ds;
  };
  const dongTs = (h: HangThongSo, j: number) => {
    const ds = yGiaTri(h);
    return (
      <tr key={j} data-ds={ds.length > 1 ? "" : undefined}>
        <th scope="row">{h.ten.trim().replace(/\s*:\s*$/, "")}</th>
        <td>
          {ds.length > 1 ? (
            <ul className={ds.length >= 8 ? "ds-gt ds-gt-nhieu" : "ds-gt"}>
              {ds.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          ) : (
            giaTriHienThi(h)
          )}
        </td>
      </tr>
    );
  };
  // Ô số lớn của mẫu (.so-nhanh): giá trị ngắn từ thông số chính đã đối chiếu; không đủ thì dùng bảng "thông số nổi bật" chọn tay.
  const soNhanh = (thongSoChinh.length >= 2 ? thongSoChinh.map((h) => ({ ten: nhanO(h), giaTri: giaTriO(h) })) : bangChinh.filter((h) => h.giaTri.length <= 28)).slice(0, 4);
  const theDungKem = dungKem.slice(0, 4);
  const theLienQuan = lienQuan.slice(0, 4);
  const dongPhuThe = await layDongPhu([...theDungKem, ...theLienQuan].map((x) => x.id));
  const theSp = (x: TheSp, i: number, vaiTro?: string) => {
    const h = x.thuongHieu && typeof x.thuongHieu === "object" ? (x.thuongHieu as { ten?: string; slug?: string }) : null;
    const tenHang = h && h.slug !== "chua-ro-hang" && h.ten ? h.ten : null;
    const phu = vaiTro ? (tenHang ? tenHang + " · " + vaiTro : vaiTro) : (dongPhuThe.get(String(x.id)) ?? undefined);
    return <TheSpG2 key={x.id} sp={x} chiSo={i} phu={phu} />;
  };
  const loaiCuoi = viTri.length ? viTri[viTri.length - 1] : null;
  const mui = (
    <svg className="mui" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
  const nutZalo = (nhan: string) => (
    <a className="nut-zalo" href={lh.zaloUrl}>
      <span className="cham-zalo" aria-hidden="true">
        Zalo
      </span>
      {nhan}
    </a>
  );

  return (
    <main data-g2="ct-sp">
      <HienDanG2 />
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
            ...(congKhai.length ? { additionalProperty: congKhai.map((h) => ({ "@type": "PropertyValue", name: h.ten, value: yGiaTri(h).join("; ") })) } : {}),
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

      {/* Mẫu g2-chi-tiet-san-pham.html: khối đầu trắng — đường dẫn, ảnh trái (7fr), thông tin phải (5fr). */}
      <section className="khoi trang" data-khoi-dau="" aria-labelledby="t">
        {/* Hộp liên hệ ở nút nổi (28/11) đọc mốc này để chọn sẵn loại sản phẩm + tên sản phẩm trong form "Để lại số". */}
        <span hidden data-tu-van-loai={viTri.find((v) => v.href !== "/san-pham/")?.ten ?? ""} data-tu-van-sp={sp.ten} />
        <nav className="duong" aria-label="Đường dẫn">
          <Link href="/" prefetch={false}>
            Trang chủ
          </Link>
          {viTri.map((v) => (
            <Fragment key={v.href}>
              <span aria-hidden="true">/</span>
              <a href={v.href}>{v.ten}</a>
            </Fragment>
          ))}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{sp.ten}</span>
        </nav>
        <div className="sp-chinh">
          <div className="bo-anh" data-hien="">
            {anhTv.length ? (
              <AnhSpG2 anh={anhTv} ten={sp.ten} />
            ) : (
              <div className="anh-lon khong-anh">
                <span>Chưa có ảnh</span>
              </div>
            )}
          </div>
          <div className="sp-chu" data-hien="" style={{ "--i": 1 } as CSSProperties}>
            {coHang ? (
              <p className="nhan">{nhomHang ? <a href={duongDanChuan(nhomHang.slug)}>{hang!.ten}</a> : hang!.ten}</p>
            ) : loaiCuoi ? (
              <p className="nhan">
                <a href={loaiCuoi.href}>{loaiCuoi.ten}</a>
              </p>
            ) : null}
            <h1 id="t">{sp.ten}</h1>
            {sp.trangThai === "ngung-ban" ? <p className="nguon ngung">Đã ngừng kinh doanh</p> : null}
            {moTaNganSach ? (
              <div className="dan" style={{ marginTop: 18 }} data-van="mo-ta-ngan" dangerouslySetInnerHTML={{ __html: moTaNganSach }} />
            ) : chuan.doanDau || tomTat ? (
              <p className="dan" style={{ marginTop: 18 }} data-tom-tat="">
                {chuan.doanDau || tomTat}
              </p>
            ) : null}
            {soNhanh.length >= 2 ? (
              <dl className="so-nhanh" data-thong-so-chinh="">
                {soNhanh.map((h, i) => (
                  <div key={i}>
                    <dt>{h.ten}</dt>
                    <dd>{h.giaTri}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {/* Astra D07 (14/12): một nút chính hỏi giá qua Zalo; báo giá bằng form, thông số, tài liệu thành liên kết phụ bên dưới. */}
            <div className="hanh-dong" data-sp-moc="">
              {nutZalo("Nhận báo giá qua Zalo")}
            </div>
            <p className="lien-phu">
              <a href={baoGia}>Yêu cầu báo giá {mui}</a>
              <a href="#ts">Thông số {mui}</a>
              {coTaiLieu ? (
                <a href="#tl">
                  {catalog.length ? "Tải catalogue" : "Xem tài liệu"} {mui}
                </a>
              ) : null}
            </p>
            {coCard && bangHien.length ? (
              <div className="di-kem">
                <h2>Lưu ý cấu hình</h2>
                <p>Mức tối đa khi lắp đủ card tương ứng; card chọn theo cấu hình từng công trình.</p>
              </div>
            ) : null}
            {bangHien.length ? (
              <p className="nguon">
                {thongSoNoiBat.length >= 2 && tlTsnb
                  ? `Thông số chính theo tài liệu ${tlTsnb.ten}${tlTsnb.tenBan && /^v?\d/i.test(tlTsnb.tenBan) ? `, ${tlTsnb.tenBan}` : ""}`
                  : congKhai.length && nguon[0]
                    ? `Thông số theo tài liệu ${coHang ? hang!.ten : "hãng"}${nguon[0].tenBan && /^v?\d/i.test(nguon[0].tenBan) ? `, ${nguon[0].tenBan}` : ""}`
                    : congKhai.length
                      ? "Thông số theo tài liệu hãng"
                      : "Thông số SKV tổng hợp, chưa đối chiếu tài liệu hãng"}
              </p>
            ) : null}
            {coPhanPhoi ? (
              <p className="nguon">
                {`SKV Lighting là ${nhanPhanPhoi} ${hang!.ten}`}
                {coGiayPp && nhomHang ? (
                  <>
                    {" · "}
                    <a href={duongDanChuan(nhomHang.slug)}>giấy chứng nhận</a>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {sp.trangThai === "ngung-ban" && thayTheR?.docs[0] ? (
        <section className="khoi sang" aria-labelledby="thay-the">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Đã ngừng kinh doanh</p>
              <h2 id="thay-the">Sản phẩm thay thế</h2>
            </div>
          </div>
          <div className="luoi-the bon">{theSp(thayTheR.docs[0], 0)}</div>
        </section>
      ) : null}

      {/* Đặc điểm nổi bật (điểm nổi bật có nguồn tài liệu hãng hợp lệ): dữ liệu thật, đặt trước thông số. */}
      {diemNoiBat.length ? (
        <section className="khoi trang dac-diem" id="dac-diem" aria-labelledby="dd">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Tính năng</p>
              <h2 id="dd">Đặc điểm nổi bật</h2>
            </div>
          </div>
          <ul className="ds-dd">
            {diemNoiBat.map((d, i) => (
              <li key={d.id ?? i} data-hien="" style={{ "--i": i % 3 } as CSSProperties}>
                <h3>{d.tieuDe}</h3>
                {d.moTa?.trim() ? <p>{d.moTa}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {noiDungSach ? (
        <section className="khoi trang gioi-thieu" id="gioi-thieu" aria-labelledby="gt">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Giới thiệu</p>
              <h2 id="gt">Giới thiệu {sp.ten}</h2>
            </div>
          </div>
          <div className="gt-doc" data-hien="">
            <MoRong nhan="giới thiệu" cao={460}>
              <div className="prose" data-van="noi-dung" dangerouslySetInnerHTML={{ __html: noiDungSach }} />
            </MoRong>
          </div>
        </section>
      ) : null}

      <section className="khoi sang ts" id="ts" aria-labelledby="tsh">
        <div data-hien="">
          <p className="nhan">Thông số</p>
          <h2 id="tsh">Thông số kỹ thuật</h2>
          {bangHien.length && (nguon.length || nguonUrl.length) ? (
            <p className="nguon" data-nguon="">
              {bangHien.length} dòng theo tài liệu hãng:{" "}
              {nguon.map((t, i) => (
                <span key={t.id}>
                  {i ? "; " : ""}
                  {t.urlHang ? <a href={t.urlHang}>{t.ten}</a> : t.ten}
                  {t.tenBan ? (/^v?\d/i.test(t.tenBan) ? `, bản ${t.tenBan}` : ` (${t.tenBan})`) : ""}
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
            <p className="nguon" data-nguon="skv">
              Thông số do SKV Lighting tổng hợp, chưa đối chiếu tài liệu hãng. Cần số chính xác cho dự án, hãy <a href={lh.zaloUrl}>nhắn Zalo cho SKV</a>.
            </p>
          ) : null}
          {/* 30/11: chép thông số sang phần mềm báo giá (trường "Thông số cho báo giá"); trống thì không hiện. */}
          {sp.baoGia?.dayDu?.trim() ? <NutChepBaoGia ngan={sp.baoGia.ngan ?? ""} dayDu={sp.baoGia.dayDu} /> : null}
        </div>
        <div className="ts-bang" data-hien="" data-ts-khoi="" style={{ "--i": 1 } as CSSProperties}>
          {bangHien.length ? (
            <>
              {coTimTs ? (
                <label className="tim-ts">
                  <span className="sr-only">Tìm trong thông số</span>
                  <input type="search" placeholder={goiYTim} data-loc-ts="" autoComplete="off" />
                </label>
              ) : null}
              <p className="dem-tim" data-loc-dem="" aria-live="polite" />
              <p className="ts-trong" data-ts-trong="" hidden>
                Không tìm thấy thông số phù hợp.{" "}
                <button type="button" data-xoa-tim="">
                  Xóa tìm kiếm
                </button>
              </p>
              {nhomBang.map((g, k) => (
                <div key={k} data-nhom-ts="">
                  {g.nhom ? <h3>{g.nhom}</h3> : null}
                  <table className="bang">
                    {g.nhom ? null : <caption className="sr-only">Thông số kỹ thuật {sp.ten}</caption>}
                    <tbody>{g.hang.map(dongTs)}</tbody>
                  </table>
                </div>
              ))}
            </>
          ) : (
            <p className="ts-trong">
              {CHUA_CO_TAI_LIEU}. <a href={lh.zaloUrl}>Nhắn Zalo cho SKV</a> để nhận thông số chính hãng.
            </p>
          )}
        </div>
      </section>

      {coTaiLieu ? (
        <section className="khoi trang tai-lieu" id="tl" aria-labelledby="tl-h">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Cho kỹ thuật viên</p>
              <h2 id="tl-h">{catalog.length ? "Catalogue và tài liệu" : "Tài liệu và phần mềm"}</h2>
            </div>
          </div>
          <ul className="ds-tl">
            {taiLieu.map((t) => (
              <li key={t.id}>
                <div>
                  <b>{t.ten}</b>
                  <span>{t.phu}</span>
                </div>
                <a className="nut-vien" href={t.href} {...(t.taiVe ? { download: "" } : { target: "_blank", rel: "noopener" })}>
                  {t.nhan} {mui}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {video.length ? (
        <section className="khoi trang video-sp" id="video" aria-labelledby="vd">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Video</p>
              <h2 id="vd">Video {sp.ten}</h2>
            </div>
            <a className="nut-vien" href={`https://www.youtube.com/watch?v=${video[0]}`} target="_blank" rel="noopener">
              Xem trên YouTube {mui}
            </a>
          </div>
          <div className="vid-luoi" data-hien="">
            <VideoSp id={video[0]} ten={tenVideo[0] ?? `Video ${sp.ten}`} lop="vid-sp" lopNut="nut-phat" />
            {video.length > 1 ? (
              <ul className="vid-khac" aria-label="Video khác">
                {video.slice(1).map((id, k) => (
                  <li key={id}>
                    <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener">
                      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh bìa YouTube */}
                      <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} width={96} height={54} alt="" loading="lazy" decoding="async" />
                      <span>{tenVideo[k + 1] ?? `Video ${sp.ten} (${k + 2})`}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      {duAn.length ? (
        <section className="khoi trang tai-lieu" id="du-an-da-dung" aria-labelledby="da">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Công trình</p>
              <h2 id="da">Dự án đã dùng</h2>
            </div>
          </div>
          <ul className="ds-tl">
            {duAn.map(({ c, dich }) => (
              <li key={c.id}>
                <div>
                  <b>{c.ten}</b>
                  {[c.diaDiem, c.nam].filter(Boolean).length ? <span>{[c.diaDiem, c.nam].filter(Boolean).join(" · ")}</span> : null}
                </div>
                <a className="nut-vien" href={dich}>
                  Xem dự án {mui}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className={`khoi sang ${g.bao}`}>
        <KhoiHoiDap ds={sp.hoiDap} />
      </div>

      {theDungKem.length ? (
        <section className="khoi sang" id="dung-kem" aria-labelledby="dk">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Dùng kèm</p>
              <h2 id="dk">Dùng kèm với</h2>
              <p className="dan">Thiết bị dùng cùng trong một cấu hình màn LED; chọn loại và số lượng theo màn của từng công trình.</p>
            </div>
          </div>
          <div className="luoi-the bon">{theDungKem.map((x, i) => theSp(x, i, vaiTroDk.get(String(x.id))))}</div>
        </section>
      ) : null}

      {theLienQuan.length ? (
        <section className="khoi sang" aria-labelledby="cn">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Cùng nhóm</p>
              <h2 id="cn">Lựa chọn khác cùng loại</h2>
            </div>
            {loaiCuoi ? (
              <a className="nut-vien" href={loaiCuoi.href}>
                Xem cả nhóm {mui}
              </a>
            ) : null}
          </div>
          <div className="luoi-the bon">{theLienQuan.map((x, i) => theSp(x, i))}</div>
        </section>
      ) : null}

      <div className={`khoi sang ${g.bao}`}>
        <KhoiBaiLienQuan spIds={[Number(sp.id)]} id="bai-lien-quan" tieuDe="Bài viết liên quan" />
      </div>

      {/* Khối cuối theo mẫu (lh-gon): nền trắng, nút Nhắn Zalo cam. */}
      <section className="khoi trang lh-gon" aria-labelledby="lh">
        <div data-hien="">
          <p className="nhan">Nhắn Zalo cho SKV</p>
          <h2 id="lh">Hỏi SKV về {sp.ten}</h2>
          <p className="dan">Hỏi giá, hàng có sẵn, hoặc nhờ kỹ thuật SKV xem {sp.ten} có hợp với cấu hình của bạn.</p>
        </div>
        <div data-hien="" style={{ "--i": 1 } as CSSProperties}>
          <ol className="gui-gon">
            <li>Kích thước và độ phân giải màn</li>
            <li>Số nguồn vào và loại cổng</li>
            <li>Thời gian cần hàng</li>
          </ol>
          {nutZalo(`Hỏi SKV về ${sp.ten}`)}
        </div>
      </section>
      <CuonSp />
    </main>
  );
}
