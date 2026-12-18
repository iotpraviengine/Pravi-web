/* eslint-disable @next/next/no-html-link-for-pages -- liên kết nội bộ dùng thẻ a thường (không prefetch), như phần còn lại của khung hub */
import type { CSSProperties } from "react";

import { JsonLd } from "@/components/JsonLd";
import { thamChieuToChuc } from "@/lib/duLieuCauTruc";
import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";
import { cauHoiCongKhai, type CauHoi } from "@/fields/xacMinh";
import { tenHangHienThi } from "@/components/tenHangHienThi";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { lamSachHtml } from "@/lib/lamSachHtml";
import { ganLienKetSanPhamVaoBai } from "@/lib/lienKetSanPhamMayChu";
import { chuanHoaNoiDungCu } from "@/lib/noiDungCu";
import { anhDapUng } from "@/lib/anhWp";
import { absolute } from "@/lib/site";
import { taoSlug } from "@/lib/taoSlug";

import { anhDau, chuThuong, idsCua, layBaiCongKhai, laySanPhamCongKhai, layPayload, ngayVN, NHAN_LOAI_BAI, type AnhCongKhai, type Ref, type TheBai } from "./chung";
import { coHoSo, HoSoCongTrinh, type CongTrinhHoSo } from "./HoSoCongTrinh";
import { DuongDan, KhoiDauMo, KhungHub, LienHeGon, Mui } from "@/components/khung-hub/KhungHub";
import { TheTin } from "@/components/khung-hub/TheKhung";
import { nhanKhongGian } from "./TrangCongTrinh";

type LuuY = { id?: string; loai: "luu-y" | "canh-bao" | "meo" | "khuyen-nghi"; tieuDe?: string | null; noiDung: string };
type Nguon = { id?: string; ten: string; url: string; loai?: string | null; ghiChu?: string | null };
type Bai = {
  id: number | string;
  tieuDe: string;
  slug: string;
  ngayDang?: string | null;
  ngaySua?: string | null;
  tomTat?: string | null;
  noiDung?: string | null;
  anhDaiDien?: unknown;
  chuThichAnh?: string | null;
  chuyenMuc?: Ref[] | null;
  mucChinh?: Ref;
  loaiBai?: string | null;
  nguoiViet?: string | null;
  kyThuatDuyet?: string | null;
  ngayCapNhatNoiDung?: string | null;
  tepDinhKem?: Ref[] | null;
  sanPhamLienQuan?: Ref[] | null;
  traLoiNhanh?: { doan?: string | null; yChinh?: { id?: string; y: string }[] | null } | null;
  khoiLuuY?: LuuY[] | null;
  nguonThamKhao?: Nguon[] | null;
  baiLienQuan?: Ref[] | null;
  hoiDap?: CauHoi[] | null;
  keuGoi?: { tieuDe?: string | null; moTa?: string | null; nhanLienKet?: string | null; lienKet?: string | null } | null;
};

const NHAN_LUU_Y: Record<LuuY["loai"], string> = { "luu-y": "Lưu ý", "canh-bao": "Cảnh báo", meo: "Mẹo", "khuyen-nghi": "Khuyến nghị" };
const NHAN_NGUON: Record<string, string> = { datasheet: "Datasheet", "nha-san-xuat": "Nhà sản xuất", "tieu-chuan": "Tiêu chuẩn", "nghien-cuu": "Nghiên cứu", "tin-tuc": "Tin tức" };
const chuCai = (ten: string) =>
  ten
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((t) => t[0]!.toUpperCase())
    .join("");

/** Thẻ không có thẻ đóng — bỏ qua khi đếm cặp thẻ. */
const THE_RONG = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
const canBangThe = (h: string) => {
  let mo = 0;
  for (const m of h.matchAll(/<(\/)?([a-z][a-z0-9]*)\b[^>]*?(\/)?>/gi)) {
    if (THE_RONG.test(m[2]) || m[3]) continue;
    mo += m[1] ? -1 : 1;
    if (mo < 0) return false;
  }
  return mo === 0;
};
const CHI_ANH = /^(?:<a\b[^>]*>\s*)?<img\b[^>]*>(?:\s*<\/a>)?$/i;
const RIA = /^(?:\s|&nbsp;|<br\s*\/?>)+|(?:\s|&nbsp;|<br\s*\/?>)+$/gi;
/**
 * Bài soạn kiểu WordPress lưu một <p> chứa nhiều đoạn cách nhau bằng dòng trống, ảnh nằm lẫn trong chữ → trình duyệt
 * dồn thành một khối, ảnh dính sát chữ. Chỉ ở khâu hiển thị (không sửa CSDL): tách mỗi đoạn thành <p> riêng, ảnh đứng
 * riêng thành <figure class="anh-bai">, bỏ khoảng trắng/&nbsp;/<br> đầu và cuối đoạn. Thẻ mở vắt qua dòng trống thì giữ nguyên.
 */
function tachDoan(html: string) {
  return html.replace(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/gi, (goc, thuocTinh: string | undefined, ben: string) => {
    const manh = ben
      .split(/(?:\r?\n[ \t]*){2,}/)
      .map((x) => x.replace(RIA, ""))
      .filter(Boolean);
    if (!manh.length) return "";
    if (!manh.every(canBangThe)) return goc;
    return manh.map((x) => (CHI_ANH.test(x) ? `<figure class="anh-bai">${x}</figure>` : `<p${thuocTinh ?? ""}>${x}</p>`)).join("\n");
  });
}

/** Nhãn loại bài ở đầu trang chi tiết (02/12): bài hướng dẫn không mang nhãn chuyên mục chung "Tin tức khác". */
const NHAN_LOAI_CHI_TIET: Record<string, string> = { "kien-thuc": "Kiến thức kỹ thuật", "so-sanh": "So sánh" };
const CAT = /\s*(?:…|\.{3})\s*$/;
const RONG0 = new RegExp("[\\u200B-\\u200D\\uFEFF]", "g");
const RONG1 = new RegExp("[\\u200B-\\u200D\\uFEFF]");
/** So khớp bỏ qua khoảng trắng và ký tự rộng 0 (bài WordPress hay lẫn U+200B quanh chữ đậm). */
const chuan = (x: string) => x.replace(RONG0, "").replace(/\s+/g, "").toLowerCase();
/** Phần của `dau` còn lại sau khi đi hết các ký tự (đã chuẩn hóa) của `goc`. */
const sauTienTo = (dau: string, goc: string) => {
  const n = chuan(goc).length;
  let dem = 0;
  let i = 0;
  while (i < dau.length && dem < n) {
    if (!/\s/.test(dau[i]!) && !RONG1.test(dau[i]!)) dem++;
    i++;
  }
  return dau.slice(i).trim();
};
const CAU = /(?<=[.!?])\s+/;
/** Tối đa `soCau` câu trọn vẹn từ đầu đoạn, tổng không quá `toiDa` ký tự (luôn lấy ít nhất một câu). */
const cauTron = (x: string, toiDa: number, soCau = 3) => {
  let ra = "";
  let n = 0;
  for (const c of x.split(CAU)) {
    if (ra && ((ra + " " + c).length > toiDa || n >= soCau)) break;
    ra = (ra + " " + c).trim();
    n++;
  }
  return ra;
};
/** Tên tệp ảnh bỏ hậu tố cỡ WordPress (-800x450, -scaled) để so ảnh lặp. */
const tenTep = (u: string) => (u.split(/[?#]/)[0]!.split("/").pop() ?? "").toLowerCase().replace(/-(?:\d+x\d+|scaled)(?=\.\w+$)/, "");
const thoatHtml = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/**
 * Đoạn dẫn dưới tiêu đề (02/12). Mô tả ngắn nhập từ WordPress bị cắt ở 217 ký tự + "…" (scripts/nhap-wordpress tomTatTu, dùng cho thẻ
 * danh sách) → trang chi tiết hiện "Mỗi nguồn…". Khi mô tả bị cắt và là phần đầu của đoạn mở bài:
 * - đoạn mở bài ≤ 3 câu, ≤ 420 ký tự: đoạn dẫn = cả đoạn (giữ liên kết, chữ đậm), bỏ đoạn đó khỏi thân bài;
 * - dài hơn: đoạn dẫn = tối đa 3 câu trọn vẹn (~400 ký tự), phần câu còn lại ở lại đầu thân bài (chữ thuần).
 * Mô tả đủ câu trùng nguyên đoạn mở bài: chỉ bỏ bản lặp trong thân bài. Không bịa thêm chữ.
 */
function tachDoanDan(tomTat: string, html: string): { dan: string; danHtml?: string; html: string } {
  const bi = CAT.test(tomTat);
  const goc = tomTat.replace(CAT, "").replace(RONG0, "").replace(/\s+/g, " ").trim();
  const m = html.match(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/i);
  const dau = m ? chuThuong(m[1]).replace(RONG0, "") : "";
  const trung = Boolean(dau && goc && chuan(dau).startsWith(chuan(goc)));
  if (!bi) {
    if (!trung) return { dan: goc, html };
    // Mô tả đủ câu là phần đầu đoạn mở bài: bỏ phần trùng, giữ các câu còn lại (chữ thuần) ở đầu thân bài.
    const con = sauTienTo(dau, goc);
    return { dan: goc, html: html.replace(m![0], con ? `<p>${thoatHtml(con)}</p>` : "") };
  }
  if (trung) {
    const cau = dau.split(CAU);
    if (cau.length <= 3 && dau.length <= 420) {
      // Chỉ giữ thẻ chữ trong đoạn dẫn (nội dung đã qua lamSachHtml).
      const danHtml = m![1].replace(/<(?!\/?(?:a|strong|b|em|i)[\s>])[^>]*>/gi, "").trim();
      return { dan: dau, danHtml, html: html.replace(m![0], "") };
    }
    const dan = cauTron(dau, 400);
    const con = dau.slice(dan.length).trim();
    return { dan, html: html.replace(m![0], con ? `<p>${thoatHtml(con)}</p>` : "") };
  }
  // Không khớp đoạn nào: giữ các câu trọn vẹn của mô tả, bỏ mẩu câu cụt cuối.
  const tron = goc.match(/^[\s\S]*[.!?](?=\s|$)/)?.[0];
  return { dan: tron ?? goc, html };
}

/**
 * Mẫu bài viết chung (26/11) — chuyển từ khung bài viết Luxwave (ArticleDetail.tsx, thứ tự khối khóa):
 * breadcrumb → hero (chuyên mục, tiêu đề, mô tả ngắn, ngày/tác giả) → thân bài [nội dung | mục lục 14rem]:
 * trả lời nhanh → mục lục điện thoại → ảnh đầu bài → nội dung → khối lưu ý → FAQ → nguồn → tài liệu, sản phẩm →
 * chia sẻ → tác giả → bài trước/sau → bài liên quan (nền xám).
 * Mọi khối tùy chọn: trống dữ liệu thì không hiện cả tiêu đề. Bài cũ (chỉ có nội dung HTML) vẫn hiển thị đúng.
 * Dữ liệu liên quan (chuyên mục, tệp, sản phẩm, bài) đọc với quyền KHÁCH — bản nháp/thùng rác không lọt ra trang.
 */
/** Bài của 3 công trình khác cùng loại không gian (mới nhất trước), chỉ bài đang xuất bản. */
async function baiCongTrinhCung(payload: Awaited<ReturnType<typeof layPayload>>, ct: { id: number; loaiKhongGian?: string | null }, idBai: number | string): Promise<TheBai[]> {
  if (!ct.loaiKhongGian) return [];
  const r = await payload.find({
    collection: "cong-trinh",
    where: { and: [{ loaiKhongGian: { equals: ct.loaiKhongGian } }, { id: { not_equals: ct.id } }, { baiViet: { exists: true } }] },
    sort: ["-ngay", "-id"],
    limit: 8,
    overrideAccess: false,
    depth: 1,
    select: { baiViet: true, anh: true },
  });
  // Ảnh thẻ = ảnh bìa của công trình (ảnh dự án chuẩn hoá), không có thì ảnh đại diện bài.
  const cts = (r.docs as unknown as { baiViet?: number | string | { id: number | string } | null; anh?: unknown }[]).map((c) => ({
    bai: c.baiViet && typeof c.baiViet === "object" ? c.baiViet.id : c.baiViet,
    anh: anhDau(c.anh),
  }));
  const ids = cts.map((c) => c.bai).filter((x): x is number | string => x !== null && x !== undefined && String(x) !== String(idBai));
  if (!ids.length) return [];
  const bai = (await layBaiCongKhai({ id: { in: ids } }, 8)).docs;
  return ids
    .map((i) => {
      const x = bai.find((y) => String(y.id) === String(i));
      const a = cts.find((c) => String(c.bai) === String(i))?.anh;
      return x && a ? { ...x, anhDaiDien: a } : x;
    })
    .filter((x): x is TheBai => Boolean(x))
    .slice(0, 3);
}

export async function TrangBaiViet({ doc }: { doc: Record<string, unknown> }) {
  const b = doc as unknown as Bai;
  const payload = await layPayload();
  const idsCm = [...new Set([...idsCua([b.mucChinh]), ...idsCua(b.chuyenMuc)])];
  const idsTep = idsCua(b.tepDinhKem);
  const idsSp = idsCua(b.sanPhamLienQuan);
  const idsLq = idsCua(b.baiLienQuan).filter((x) => String(x) !== String(b.id));
  const [cmR, tepR, spR, lqChonR] = await Promise.all([
    idsCm.length ? payload.find({ collection: "chuyen-muc", where: { id: { in: idsCm } }, limit: 10, depth: 0, overrideAccess: false, select: { ten: true, slug: true } }) : null,
    idsTep.length ? payload.find({ collection: "tai-lieu", where: { id: { in: idsTep } }, limit: 50, depth: 1, overrideAccess: false, select: { ten: true, file: true } }) : null,
    idsSp.length ? laySanPhamCongKhai({ id: { in: idsSp } }, 12) : null,
    idsLq.length ? layBaiCongKhai({ id: { in: idsLq } }, 6) : null,
  ]);
  // Bài là trang chi tiết của một công trình (CongTrinh.baiViet, rà 28/11): vị trí "Trang chủ › Dự án", nhãn "Dự án · không gian ·
  // năm", bài liên quan = công trình cùng loại không gian — không hiện như Tin tức.
  const ctR = await payload.find({
    collection: "cong-trinh",
    where: { baiViet: { equals: b.id } },
    limit: 1,
    depth: 1,
    overrideAccess: false,
    select: {
      ten: true, diaDiem: true, loaiKhongGian: true, nam: true, buocDiemAnh: true, dienTich: true, anh: true, sanPhamDaDung: true, xacMinh: true,
      vaiTro: true, hangMuc: true, moDau: true, thongTinNhanh: true, yeuCau: true, giaiPhap: true, ketQua: true, cauHinh: true, moRong: true, video: true, album: true,
    },
  });
  // Phần cấu hình (bước điểm ảnh, diện tích, thiết bị): collection tự ẩn với khách khi chưa xác minh (cần xacMinh trong select).
  const ct = ctR.docs[0]
    ? (ctR.docs[0] as unknown as {
        id: number;
        ten?: string | null;
        diaDiem?: string | null;
        loaiKhongGian?: string | null;
        nam?: number | null;
        buocDiemAnh?: string | null;
        dienTich?: number | null;
        anh?: unknown;
        sanPhamDaDung?: Ref[] | null;
      })
    : undefined;
  // Công trình đã có "Hồ sơ công trình" (01/12): trang dự án dùng mẫu hồ sơ, không hiện nội dung bài cũ.
  if (ct && coHoSo(ct as unknown as CongTrinhHoSo)) {
    return <HoSoCongTrinh ct={ct as unknown as CongTrinhHoSo} bai={b as never} url={absolute(duongDanChuan(b.slug))} />;
  }
  const idsThietBi = ct ? idsCua(ct.sanPhamDaDung) : [];
  const thietBi = idsThietBi.length ? (await laySanPhamCongKhai({ id: { in: idsThietBi } }, 12)).docs : [];
  const cm0 = (cmR?.docs ?? []) as unknown as { id: number | string; ten: string; slug: string }[];
  const cm = idsCm.map((id) => cm0.find((c) => String(c.id) === String(id))).filter((c): c is (typeof cm0)[number] => Boolean(c));
  const dh = await docDieuHuong();
  const cap1 = cm[0] ? tatCaMuc(dh).some((m) => m.href === duongDanChuan(cm[0].slug)) : false;
  const laTin = !b.loaiBai || ["tin-tuc", "doi-ngoai", "su-kien", "noi-bo"].includes(b.loaiBai);
  const tep = ((tepR?.docs ?? []) as unknown as { id: number | string; ten: string; file?: { url?: string | null } | null }[]).filter((t) => t.file && typeof t.file === "object" && t.file.url);
  const sp = spR?.docs ?? [];
  const anh = b.anhDaiDien && typeof b.anhDaiDien === "object" ? (b.anhDaiDien as AnhCongKhai) : null;
  // T087 (08/12): kích thước thật của ảnh đại diện để giữ chỗ trước khi ảnh tải (đầu bài tin) — không có thì thân bài bị đẩy
  // xuống ~200 px khi ảnh về (CLS 0,109 ở 4G, cả trên moi). anhDapUng chỉ đọc đầu tệp uploads, có nhớ đệm.
  const kichAnh = !ct && anh?.url ? await anhDapUng(anh.url) : null;
  const giuCho =
    kichAnh?.width && kichAnh.height
      ? { width: kichAnh.width, height: kichAnh.height }
      : {};
  // Trang dự án (01/12): ảnh bìa lớn = ảnh đầu của công trình (không có thì ảnh đại diện bài).
  const anhBia = ct ? (anhDau(ct.anh) ?? anh) : null;

  // Mục lục tự sinh từ H2 (giữ id sẵn có để link chia sẻ cũ vẫn nhảy đúng; id mới không trùng id nào trong bài).
  const mucLuc: { id: string; ten: string }[] = [];
  // Trang chỉ có một H1 (tiêu đề bài). H1 trong thân bài (bài nhập từ WordPress) là tiêu đề mục: hạ thành H2 để vào mục lục;
  // H1 chỉ lặp lại tiêu đề bài thì bỏ. Không hạ H2/H3 sẵn có (giữ id neo và mục lục).
  const htmlSach = b.noiDung
    ? chuanHoaNoiDungCu(lamSachHtml(b.noiDung).html, { layDoanDau: false, haCap: false, giuVideo: true }).html.replace(
        /<h1(\s[^>]*)?>([\s\S]*?)<\/h1>/gi,
        (_m, tt: string | undefined, ben: string) => (chuan(chuThuong(ben)) === chuan(b.tieuDe) ? "" : `<h2${tt ?? ""}>${ben}</h2>`),
      )
    : "";
  const daDung = new Set<string>([...htmlSach.matchAll(/\sid="([^"]+)"/gi)].map((m) => m[1]));
  const coDan = Boolean(b.tomTat?.trim()) && !ct;
  const doanDan = coDan ? tachDoanDan(chuThuong(b.tomTat!), tachDoan(htmlSach)) : { dan: b.tomTat ? chuThuong(b.tomTat) : "", html: tachDoan(htmlSach) };
  const noiDungTho = doanDan.html
    .replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (_m, thuocTinh: string | undefined, ben: string) => {
      const ten = chuThuong(ben);
      const idCu = (thuocTinh ?? "").match(/\sid="([^"]+)"/i)?.[1];
      let id = idCu;
      if (!id) {
        id = taoSlug(ten) || `muc-${mucLuc.length + 1}`;
        while (daDung.has(id)) id += "-2";
        daDung.add(id);
      }
      if (ten) mucLuc.push({ id, ten });
      return idCu ? `<h2${thuocTinh}>${ben}</h2>` : `<h2${thuocTinh ?? ""} id="${id}">${ben}</h2>`;
    })
    // Bảng cuộn ngang trong khung (không tràn trang trên điện thoại). tabindex + role/nhãn (T085, axe scrollable-region-focusable):
    // người dùng bàn phím cuộn được bảng rộng hơn khung.
    // Chỉ bọc bảng NGOÀI CÙNG: bài cũ có bảng lồng bảng (bảng đặt ảnh) — regex không tham lam đóng </div> ở bảng con, HTML vỡ,
    // React báo lỗi hydrate #418 (quét 08/12, bài "ảo thuật gia… 4D").
    .replace(/<table\b|<\/table>/gi, (() => {
      let sau = 0;
      return (the: string) => {
        if (the[1] !== "/") return sau++ === 0 ? `<div class="bang-cuon" tabindex="0" role="region" aria-label="Bảng (cuộn ngang để xem hết)">${the}` : the;
        if (sau === 0) return the; // </table> thừa: bỏ qua, không làm lệch đếm
        return --sau === 0 ? `${the}</div>` : the;
      };
    })())
    // Trang dự án: ảnh đứng đầu bài là ảnh bìa đã hiện lớn ở đầu trang → bỏ bản lặp.
    .replace(ct && anhBia ? /^\s*<figure class="anh-bai">[\s\S]*?<\/figure>/ : /(?!)/, "")
    // Trang tin (02/12): ảnh đầu thân bài trùng tệp với ảnh đại diện (đã hiện ngay dưới đầu bài) → bỏ bản lặp đó, chỉ một lần.
    .replace(!ct && anh?.url ? /<figure class="anh-bai">[\s\S]*?<\/figure>/ : /(?!)/, (f, viTri: number, toan: string) => {
      const truoc = toan.slice(0, viTri);
      if (/<h[23][\s>]/i.test(truoc) || /<img\s/i.test(truoc)) return f;
      const src = f.match(/<img[^>]*\ssrc="([^"]+)"/i)?.[1];
      return src && tenTep(src) === tenTep(anh!.url!) ? "" : f;
    });
  // Mạnh 12/12: tên sản phẩm có trong kho → link sang trang sản phẩm (lần nhắc đầu, ngoài tiêu đề và link sẵn có). Chỉ lúc
  // hiển thị, không ghi CSDL — quy tắc khớp ở src/lib/lienKetSanPham.ts.
  const noiDung = await ganLienKetSanPhamVaoBai(noiDungTho);

  const traLoi = b.traLoiNhanh?.doan?.trim() ? b.traLoiNhanh : null;
  const yChinh = (traLoi?.yChinh ?? []).map((x) => x.y?.trim()).filter(Boolean) as string[];
  const luuY = (b.khoiLuuY ?? []).filter((k) => k.noiDung?.trim());
  const nguon = (b.nguonThamKhao ?? []).filter((n) => n.ten?.trim() && /^https?:\/\//i.test(n.url ?? ""));
  const faq = cauHoiCongKhai(b.hoiDap);
  // Mục lục: H2 của bài + các khối cấu trúc có thật (Luxwave tối ưu #2: nhảy tới FAQ / lưu ý).
  const mucLucDu = [...mucLuc, ...(luuY.length ? [{ id: "luu-y", ten: "Lưu ý" }] : []), ...(faq.length ? [{ id: "cau-hoi", ten: "Câu hỏi thường gặp" }] : [])];
  const coMucLuc = mucLucDu.length >= 3;
  // Một khung chung cho vị trí trang, đầu bài và thân bài → mép trái tiêu đề, chữ, ảnh thẳng nhau; khung căn giữa màn hình.

  // Bài liên quan: chọn tay trước; trống thì cùng chuyên mục. Bài trước/sau: theo ngày đăng.
  const baiCtCung = ct && !lqChonR?.docs.length ? await baiCongTrinhCung(payload, ct, b.id) : [];
  // Bài liên quan (02/12): chọn tay → cùng chủ đề kỹ thuật (cùng loại bài, trừ "tin-tuc") → cùng chuyên mục → cùng loại bài;
  // tối đa 3, bỏ bài hiện tại và bài trùng. Trang dự án: công trình cùng loại không gian.
  const lienQuan: TheBai[] = [];
  const them = (ds: TheBai[]) => {
    for (const x of ds) if (lienQuan.length < 3 && String(x.id) !== String(b.id) && !lienQuan.some((y) => String(y.id) === String(x.id))) lienQuan.push(x);
  };
  them(idsLq.map((id) => lqChonR?.docs.find((x) => String(x.id) === String(id))).filter((x): x is TheBai => Boolean(x)));
  if (ct) them(baiCtCung);
  else {
    if (lienQuan.length < 3 && b.loaiBai && b.loaiBai !== "tin-tuc") them((await layBaiCongKhai({ and: [{ loaiBai: { equals: b.loaiBai } }, { id: { not_equals: b.id } }] }, 4)).docs);
    if (lienQuan.length < 3 && cm[0]) them((await layBaiCongKhai({ and: [{ chuyenMuc: { in: [cm[0].id] } }, { id: { not_equals: b.id } }] }, 4)).docs);
    if (lienQuan.length < 3 && !cm[0] && (!b.loaiBai || b.loaiBai === "tin-tuc")) them((await layBaiCongKhai({ and: [{ loaiBai: { equals: "tin-tuc" } }, { id: { not_equals: b.id } }] }, 4)).docs);
  }
  const [truocR, sauR] = b.ngayDang
    ? await Promise.all([
        layBaiCongKhai({ and: [{ ngayDang: { less_than: b.ngayDang } }, { id: { not_equals: b.id } }] }, 1),
        payload.find({ collection: "bai-viet", where: { and: [{ ngayDang: { greater_than: b.ngayDang } }, { id: { not_equals: b.id } }] }, sort: ["ngayDang", "id"], limit: 1, depth: 0, overrideAccess: false, select: { tieuDe: true, slug: true } }),
      ])
    : [null, null];
  const truoc = truocR?.docs[0] as { tieuDe: string; slug: string } | undefined;
  const sau = sauR?.docs[0] as unknown as { tieuDe: string; slug: string } | undefined;

  const tomTatSach = doanDan.dan;
  const url = absolute(duongDanChuan(b.slug));
  const nhanMuc = ct
    ? ["Dự án", nhanKhongGian(ct.loaiKhongGian), ct.nam].filter(Boolean).join(" · ")
    : (NHAN_LOAI_CHI_TIET[b.loaiBai ?? ""] ?? cm[0]?.ten ?? NHAN_LOAI_BAI[b.loaiBai ?? "tin-tuc"] ?? "Tin tức");
  const keuGoi = b.keuGoi?.tieuDe?.trim() ? b.keuGoi : null;
  const lienKetCta = keuGoi?.lienKet && /^\/(?!\/)/.test(keuGoi.lienKet) ? keuGoi.lienKet : null;
  const ngayCapNhat = b.ngayCapNhatNoiDung && b.ngayCapNhatNoiDung !== b.ngayDang ? b.ngayCapNhatNoiDung : null;

  const ngayHien = b.ngayDang ? ngayVN(b.ngayDang) : "";
  const tenNganBai = b.tieuDe.length > 52 ? b.tieuDe.slice(0, 52).replace(/\s+\S*$/, "") + "…" : b.tieuDe;
  const muc = [
    { ten: "Trang chủ", href: "/" },
    ...(ct ? [{ ten: "Dự án", href: "/cong-trinh/" }] : cap1 ? [] : [{ ten: "Tin tức", href: "/tin-tuc/" }]),
    ...(cm[0] && !ct ? [{ ten: cm[0].ten, href: duongDanChuan(cm[0].slug) }] : []),
    { ten: tenNganBai },
  ];
  const jsonLd = (
    <JsonLd
      nodes={[
        {
          "@type": laTin ? "NewsArticle" : "Article",
          "@id": `${url}#bai`,
          headline: b.tieuDe,
          url,
          mainEntityOfPage: url,
          ...(b.ngayDang ? { datePublished: b.ngayDang } : {}),
          ...(b.ngayCapNhatNoiDung || b.ngaySua || b.ngayDang ? { dateModified: b.ngayCapNhatNoiDung || b.ngaySua || b.ngayDang } : {}),
          ...(anh?.url ? { image: absolute(anh.url) } : {}),
          ...(tomTatSach ? { description: tomTatSach } : {}),
          author: b.nguoiViet ? { "@type": "Person", name: b.nguoiViet } : thamChieuToChuc,
          publisher: thamChieuToChuc,
          ...(nguon.length ? { citation: nguon.map((n) => ({ "@type": "CreativeWork", name: n.ten, url: n.url })) } : {}),
        },
        ...(faq.length ? [{ "@type": "FAQPage", mainEntity: faq.map((c) => ({ "@type": "Question", name: c.hoi, acceptedAnswer: { "@type": "Answer", text: c.dap } })) }] : []),
      ]}
    />
  );

  // Khối bổ sung của bài thật (mẫu không có): lưu ý, hỏi đáp, nguồn, tệp, sản phẩm nhắc tới, chia sẻ, tác giả, bài trước/sau.
  const khoiThem = (
    <>
      {luuY.length ? (
        <section aria-labelledby="luu-y">
          <h2 id="luu-y">Cần lưu ý</h2>
          <ul className="luu-y-ds">
            {luuY.map((k, i) => (
              <li key={k.id ?? i} data-loai={k.loai}>
                <b>{k.tieuDe?.trim() || NHAN_LUU_Y[k.loai]}</b>
                <span>{k.noiDung}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {faq.length ? (
        <section aria-labelledby="cau-hoi">
          <h2 id="cau-hoi">Câu hỏi thường gặp</h2>
          <div className="hoi">
            {faq.map((c, i) => (
              <details key={c.id ?? i}>
                <summary>{c.hoi}</summary>
                <p>{c.dap}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}
      {nguon.length ? (
        <section aria-label="Nguồn tham khảo">
          <h2>Nguồn tham khảo</h2>
          <ol className="nguon-ds">
            {nguon.map((n, i) => (
              <li key={n.id ?? i}>
                {n.loai && NHAN_NGUON[n.loai] ? <b>{NHAN_NGUON[n.loai]} · </b> : null}
                <a href={n.url} target="_blank" rel={n.loai === "tin-tuc" ? "noopener noreferrer nofollow" : "noopener noreferrer"}>
                  {n.ten}
                </a>
                {n.ghiChu?.trim() ? <span className="ghi-chu-ng">{n.ghiChu}</span> : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {tep.length ? (
        <section aria-labelledby="tep-dinh-kem">
          <h2 id="tep-dinh-kem">Tài liệu tải về</h2>
          <ul className="ds-lk">
            {tep.map((t) => (
              <li key={t.id}>
                <a href={t.file!.url!}>
                  <small>PDF</small>
                  <b>{t.ten}</b>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {sp.length ? (
        <section aria-labelledby="sp-lien-quan">
          <h2 id="sp-lien-quan">{laTin ? "Sản phẩm nhắc tới" : "Sản phẩm liên quan"}</h2>
          <ul className="ds-lk">
            {sp.map((x) => {
              const th = x.thuongHieu && typeof x.thuongHieu === "object" ? (x.thuongHieu as { ten?: string; slug?: string }) : null;
              // Hãng giữ chỗ "Chưa rõ hãng" không hiện ra khách.
              const hang = th && th.slug !== "chua-ro-hang" && th.ten !== "Chưa rõ hãng" ? th.ten : null;
              return (
                <li key={x.id}>
                  <a href={duongDanChuan(x.slug)}>
                    {hang ? <small>{tenHangHienThi(hang)}</small> : null}
                    <b>{x.ten}</b>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {keuGoi && lienKetCta ? (
        <p>
          <a className="nut-vien" href={lienKetCta}>
            {keuGoi.nhanLienKet?.trim() || "Xem sản phẩm liên quan"} <Mui />
          </a>
        </p>
      ) : null}
      <div className="chia-se">
        <span>Chia sẻ:</span>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
          Facebook
        </a>
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
          LinkedIn
        </a>
      </div>
      {b.nguoiViet ? (
        <aside className="tac-gia" aria-label={`Bài viết bởi ${b.nguoiViet}`}>
          <span className="vong" aria-hidden="true">
            {chuCai(b.nguoiViet)}
          </span>
          <div>
            <p className="phu">Bài viết bởi</p>
            <p>
              <b>{b.nguoiViet}</b>
            </p>
            {b.kyThuatDuyet ? <p className="phu">Kỹ thuật duyệt: {b.kyThuatDuyet}</p> : null}
          </div>
        </aside>
      ) : b.kyThuatDuyet ? (
        <p className="phu">Kỹ thuật duyệt: {b.kyThuatDuyet}</p>
      ) : null}
      {!ct && (truoc || sau) ? (
        <nav className="truoc-sau" aria-label="Bài trước, bài sau">
          {truoc ? (
            <a href={duongDanChuan(truoc.slug)}>
              <small>Bài trước</small>
              <b>{truoc.tieuDe}</b>
            </a>
          ) : (
            <span />
          )}
          {sau ? (
            <a href={duongDanChuan(sau.slug)} className="sau">
              <small>Bài sau</small>
              <b>{sau.tieuDe}</b>
            </a>
          ) : null}
        </nav>
      ) : null}
    </>
  );

  const cardLienQuan = (
    <div className="luoi-the">
      {lienQuan.map((x, i) => {
        const a = x.anhDaiDien && typeof x.anhDaiDien === "object" ? (x.anhDaiDien as AnhCongKhai) : null;
        return <TheTin key={x.id} i={i} href={duongDanChuan(x.slug)} anhUrl={a?.url} alt={x.tieuDe} ngay={ngayVN(x.ngayDang)} ngayIso={x.ngayDang} tieuDe={x.tieuDe} />;
      })}
    </div>
  );

  /* ---------- Bài dự án chưa có hồ sơ: mẫu g2-chi-tiet-du-an ---------- */
  if (ct) {
    const meta = [
      { ten: "Không gian", gt: nhanKhongGian(ct.loaiKhongGian) },
      { ten: "Địa điểm", gt: ct.diaDiem || null },
      { ten: "Năm", gt: typeof ct.nam === "number" ? String(ct.nam) : null },
      { ten: "Bước điểm ảnh", gt: ct.buocDiemAnh || null },
      { ten: "Diện tích màn", gt: typeof ct.dienTich === "number" ? `${dinhDangSo(ct.dienTich)} m²` : null },
    ].filter((x): x is { ten: string; gt: string } => Boolean(x.gt)).slice(0, 4);
    return (
      <KhungHub trang="ct">
        {jsonLd}
        <KhoiDauMo>
          <div className="da-dau" data-hien="">
            <div>
              <DuongDan muc={muc} />
              <h1 id="t">{b.tieuDe}</h1>
            </div>
            {tomTatSach ? <p className="dan">{tomTatSach}</p> : null}
          </div>
          {meta.length ? (
            <dl className="meta" data-hien="" style={{ "--i": 1 } as CSSProperties}>
              {meta.map((x) => (
                <div key={x.ten}>
                  <dt>{x.ten}</dt>
                  <dd>{x.gt}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {anhBia?.url ? (
            <figure className="anh-dau" data-hien="" style={{ "--i": 2, marginTop: 24 } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình từ thư viện */}
              <img src={anhBia.url} alt={anhBia.alt || b.tieuDe} fetchPriority="high" decoding="async" />
            </figure>
          ) : null}
        </KhoiDauMo>
        {noiDung || khoiThem ? (
          <section className="khoi sang" aria-label="Nội dung dự án">
            {noiDung ? <div className="bai-than-ct" data-van="noi-dung-bai" dangerouslySetInnerHTML={{ __html: noiDung }} /> : null}
            <div className="bai bai-them" style={{ margin: "32px 0 0", maxWidth: 760 }}>{khoiThem}</div>
          </section>
        ) : null}
        {thietBi.length ? (
          <section className="khoi trang khoi-thiet-bi" aria-labelledby="thiet-bi-da-dung" data-trong="">
            <div className="dau-muc" data-hien="">
              <h2 id="thiet-bi-da-dung">Thiết bị đã dùng</h2>
            </div>
            <div className="luoi-the">
              {thietBi.map((x, i) => {
                const a = anhDau(x.anh);
                const th = x.thuongHieu && typeof x.thuongHieu === "object" ? (x.thuongHieu as { ten?: string; slug?: string }) : null;
                return (
                  <a key={x.id} className="the vuong" data-hien="" style={{ "--i": i % 3 } as CSSProperties} href={duongDanChuan(x.slug)}>
                    <div className="khung">
                      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh sản phẩm */}
                      {a?.url ? <img src={a.url} alt={x.ten} loading="lazy" decoding="async" /> : null}
                    </div>
                    <div className="chu">
                      {th && th.slug !== "chua-ro-hang" && th.ten ? <p className="phu">{tenHangHienThi(th.ten)}</p> : null}
                      <h3>{x.ten}</h3>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        ) : null}
        {lienQuan.length ? (
          <section className="khoi sang" aria-labelledby="khac" data-trong="">
            <div className="dau-muc" data-hien="">
              <div>
                <p className="nhan">Dự án khác</p>
                <h2 id="khac">{nhanKhongGian(ct.loaiKhongGian) ? `Dự án ${nhanKhongGian(ct.loaiKhongGian)!.toLowerCase()} khác` : "Dự án SKV khác"}</h2>
              </div>
              <a className="nut-vien" href="/cong-trinh/">
                Tất cả dự án <Mui />
              </a>
            </div>
            {cardLienQuan}
          </section>
        ) : null}
        <LienHeGon
          tieuDe="Cần làm công trình tương tự?"
          dan="Gửi SKV ảnh và kích thước vị trí lắp, kỹ thuật SKV đề xuất cấu hình màn và bộ xử lý."
          ds={["Kích thước vị trí lắp, ảnh mặt bằng", "Loại không gian, khoảng cách người xem", "Ngân sách dự kiến"]}
          nut="Gửi ảnh mặt bằng"
        />
      </KhungHub>
    );
  }

  /* ---------- Bài tin, kiến thức, giải pháp: mẫu g2-tin-chi-tiet ---------- */
  return (
    <KhungHub trang="bai">
      {jsonLd}
      <section data-khoi-dau="" className="khoi trang" aria-labelledby="t">
        <article className="bai">
          <header className="bai-dau" data-hien="">
            <DuongDan muc={muc} />
            <p className="phu">
              {ngayHien}
              {ngayHien && nhanMuc ? " · " : ""}
              {nhanMuc}
            </p>
            <h1 id="t">{b.tieuDe}</h1>
            {doanDan.danHtml ? <p className="dan" dangerouslySetInnerHTML={{ __html: doanDan.danHtml }} /> : tomTatSach ? <p className="dan">{tomTatSach}</p> : null}
            {ngayCapNhat || b.nguoiViet ? (
              <p className="tg">
                {b.nguoiViet ? <span data-tac-gia="">{b.nguoiViet}</span> : null}
                {b.nguoiViet && ngayCapNhat ? " · " : null}
                {ngayCapNhat ? <>Cập nhật {ngayVN(ngayCapNhat)}</> : null}
              </p>
            ) : null}
          </header>
          {anh?.url ? (
            <figure className={`bai-anh${b.chuThichAnh?.trim() ? " co-chu-thich" : ""}`} data-hien="" style={{ "--i": 1 } as CSSProperties}>
              {b.chuThichAnh?.trim() ? (
                <>
                  <div className="anh-khung">
                    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đại diện từ thư viện */}
                    <img src={anh.url} alt={anh.alt || ""} fetchPriority="high" decoding="async" {...giuCho} />
                  </div>
                  <figcaption>{b.chuThichAnh}</figcaption>
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- ảnh đại diện từ thư viện
                <img src={anh.url} alt={anh.alt || ""} fetchPriority="high" decoding="async" {...giuCho} />
              )}
            </figure>
          ) : null}
          {traLoi || (coMucLuc && !laTin) ? (
            <div className="bai-them" style={{ marginTop: "clamp(32px, 4vw, 56px)" }}>
              {traLoi ? (
                <aside className="tom-tat answer-box" aria-label="Trả lời nhanh">
                  <p className="nhan">Tóm tắt</p>
                  <p>{traLoi.doan}</p>
                  {yChinh.length ? (
                    <ul>
                      {yChinh.map((y, i) => (
                        <li key={i}>{y}</li>
                      ))}
                    </ul>
                  ) : null}
                </aside>
              ) : null}
              {coMucLuc && !laTin ? (
                <nav className="muc-luc-bai" aria-label="Mục lục bài">
                  <b>Trong bài này</b>
                  <ol>
                    {mucLucDu.map((m) => (
                      <li key={m.id}>
                        <a href={`#${m.id}`}>{m.ten.replace(/^\s*\d+\s*[.)]\s*/, "")}</a>
                      </li>
                    ))}
                  </ol>
                </nav>
              ) : null}
            </div>
          ) : null}
          {noiDung ? <div className="bai-than" data-van="noi-dung-bai" dangerouslySetInnerHTML={{ __html: noiDung }} /> : null}
          <div className="bai-them">{khoiThem}</div>
        </article>
      </section>

      {lienQuan.length ? (
        <section className="khoi sang" aria-labelledby="lq" data-trong="">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Tin liên quan</p>
              <h2 id="lq">Đọc thêm</h2>
            </div>
            <a className="nut-vien" href="/tin-tuc/">
              Tất cả tin <Mui />
            </a>
          </div>
          {cardLienQuan}
        </section>
      ) : null}

      <LienHeGon
        tieuDe={keuGoi?.tieuDe?.trim() || "Muốn xem thiết bị chạy thật?"}
        dan={keuGoi?.moTa?.trim() || "Nhắn Zalo để hẹn kỹ thuật SKV giới thiệu bộ xử lý PixelHue, NovaStar và màn LED."}
        ds={["Thiết bị bạn muốn xem", "Công trình đang chuẩn bị", "Thời gian thuận tiện"]}
        nut="Nhắn Zalo cho SKV"
      />
    </KhungHub>
  );
}
