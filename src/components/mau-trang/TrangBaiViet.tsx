import Link from "next/link";
import type { CSSProperties } from "react";

import { AnhWp, KHUNG_THE, NGUONG_THE } from "@/components/AnhWp";
import { JsonLd } from "@/components/JsonLd";
import { thamChieuToChuc } from "@/lib/duLieuCauTruc";
import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";
import { cauHoiCongKhai, type CauHoi } from "@/fields/xacMinh";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { lamSachHtml } from "@/lib/lamSachHtml";
import { docLienHe } from "@/lib/lienHe";
import { chuanHoaNoiDungCu } from "@/lib/noiDungCu";
import { anhDapUng } from "@/lib/anhWp";
import { absolute } from "@/lib/site";
import { taoSlug } from "@/lib/taoSlug";

import { anhDau, chuThuong, idsCua, layBaiCongKhai, laySanPhamCongKhai, layPayload, ngayVN, NHAN_LOAI_BAI, TheSanPham, type AnhCongKhai, type Ref, type TheBai } from "./chung";
import { coHoSo, HoSoCongTrinh, type CongTrinhHoSo } from "./HoSoCongTrinh";
import { MucLucBai } from "./MucLucBai";
import { nhanKhongGian } from "./TrangCongTrinh";
import s from "./bai-viet.module.css";
import sm from "./mau-trang.module.css";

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
      ? { width: kichAnh.width, height: kichAnh.height, className: s.giuCho, style: { "--w": kichAnh.width, "--h": kichAnh.height } as CSSProperties }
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
  const noiDung = doanDan.html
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

  const traLoi = b.traLoiNhanh?.doan?.trim() ? b.traLoiNhanh : null;
  const yChinh = (traLoi?.yChinh ?? []).map((x) => x.y?.trim()).filter(Boolean) as string[];
  const luuY = (b.khoiLuuY ?? []).filter((k) => k.noiDung?.trim());
  const nguon = (b.nguonThamKhao ?? []).filter((n) => n.ten?.trim() && /^https?:\/\//i.test(n.url ?? ""));
  const faq = cauHoiCongKhai(b.hoiDap);
  // Mục lục: H2 của bài + các khối cấu trúc có thật (Luxwave tối ưu #2: nhảy tới FAQ / lưu ý).
  const mucLucDu = [...mucLuc, ...(luuY.length ? [{ id: "luu-y", ten: "Lưu ý" }] : []), ...(faq.length ? [{ id: "cau-hoi", ten: "Câu hỏi thường gặp" }] : [])];
  const coMucLuc = mucLucDu.length >= 3;
  // Một khung chung cho vị trí trang, đầu bài và thân bài → mép trái tiêu đề, chữ, ảnh thẳng nhau; khung căn giữa màn hình.
  const khungBai = ct ? `${s.khung} ${s.khungRong}` : `${s.khung} ${s.khungBai} ${coMucLuc ? s.coMucLuc : ""}`;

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
  const nhanTheoLoai = !ct && Boolean(NHAN_LOAI_CHI_TIET[b.loaiBai ?? ""]);
  const lh = ct ? null : await docLienHe();
  const keuGoi = b.keuGoi?.tieuDe?.trim() ? b.keuGoi : null;
  const lienKetCta = keuGoi?.lienKet && /^\/(?!\/)/.test(keuGoi.lienKet) ? keuGoi.lienKet : null;
  const ngayCapNhat = b.ngayCapNhatNoiDung && b.ngayCapNhatNoiDung !== b.ngayDang ? b.ngayCapNhatNoiDung : null;

  return (
    <main className={`${s.trang} ${ct ? "" : s.trangTin}`}>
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
          ...(faq.length
            ? [{ "@type": "FAQPage", mainEntity: faq.map((c) => ({ "@type": "Question", name: c.hoi, acceptedAnswer: { "@type": "Answer", text: c.dap } })) }]
            : []),
        ]}
      />

      <div className={`${khungBai} ${s.vitri}`}>
        <nav aria-label="Vị trí trang">
          <ol className={`breadcrumb ${ct ? "" : s.vitriGon}`}>
            <li>
              <Link href="/" prefetch={false}>
                Trang chủ
              </Link>
            </li>
            {ct ? (
              <li>
                <Link href="/cong-trinh/" prefetch={false}>
                  Dự án
                </Link>
              </li>
            ) : cap1 ? null : (
              <li>
                <Link href="/tin-tuc/">Tin tức</Link>
              </li>
            )}
            {cm[0] && !ct ? (
              <li>
                <a href={duongDanChuan(cm[0].slug)}>{cm[0].ten}</a>
              </li>
            ) : null}
            <li aria-current="page">{b.tieuDe}</li>
          </ol>
        </nav>
      </div>

      <article>
        {ct ? (
          <header className={s.heroDuAn}>
            <div className={`${s.khung} ${s.khungRong}`}>
              <h1 className={s.tieuDeDuAn}>{b.tieuDe}</h1>
              <p className={s.metaDuAn}>
                {[nhanKhongGian(ct.loaiKhongGian), ct.diaDiem].filter(Boolean).join(" · ")}
                {b.ngayDang ? (
                  <>
                    {nhanKhongGian(ct.loaiKhongGian) || ct.diaDiem ? " · " : ""}
                    <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time>
                  </>
                ) : null}
              </p>
              {anhBia?.url ? (
                <figure className={s.biaDuAn}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình từ thư viện */}
                  <img src={anhBia.url} alt={anhBia.alt || b.tieuDe} decoding="async" fetchPriority="high" />
                </figure>
              ) : null}
              <ThongTinDuAn ct={ct} />
            </div>
          </header>
        ) : (
        <header className={`${s.hero} ${anh?.url ? s.heroCoAnh : ""}`}>
          <div className={`${khungBai} ${s.heroLuoi}`}>
            <div className={s.heroChu}>
              <p className={s.chuyenMuc}>
                {cm[0] && !nhanTheoLoai ? <a href={duongDanChuan(cm[0].slug)}>{nhanMuc}</a> : nhanMuc}
                {b.ngayDang ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time>
                  </>
                ) : null}
              </p>
              <h1 className={s.tieuDe}>{b.tieuDe}</h1>
              {doanDan.danHtml ? <p className={s.dan} dangerouslySetInnerHTML={{ __html: doanDan.danHtml }} /> : tomTatSach ? <p className={s.dan}>{tomTatSach}</p> : null}
              {ngayCapNhat || b.nguoiViet || b.kyThuatDuyet ? (
                <div className={s.meta}>
                  {ngayCapNhat ? <span>Cập nhật {ngayVN(ngayCapNhat)}</span> : null}
                  {b.nguoiViet ? (
                    <span data-tac-gia="">
                      <span className={s.chuCai} aria-hidden="true">
                        {chuCai(b.nguoiViet)}
                      </span>
                      {b.nguoiViet}
                      {b.kyThuatDuyet ? <span className={s.phu}>· kỹ thuật duyệt: {b.kyThuatDuyet}</span> : null}
                    </span>
                  ) : b.kyThuatDuyet ? (
                    <span>Kỹ thuật duyệt: {b.kyThuatDuyet}</span>
                  ) : null}
                </div>
              ) : null}
            </div>
            {/* 02/12: ảnh đại diện nằm trong đầu bài (máy tính: cột phải cạnh tiêu đề; điện thoại: dưới đoạn dẫn) — hết mảng trống nửa phải
                đầu bài, chữ thân bài lên màn đầu. Giữ tỉ lệ gốc, không cắt. */}
            {anh?.url ? (
              <figure className={s.anhDau}>
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh đại diện từ thư viện */}
                <img src={anh.url} alt={anh.alt || ""} decoding="async" fetchPriority="high" {...giuCho} />
                {b.chuThichAnh?.trim() ? <figcaption>{b.chuThichAnh}</figcaption> : null}
              </figure>
            ) : null}
          </div>
        </header>
        )}

        <section className={`${s.than} ${ct ? s.thanDuAn : ""}`}>
          <div className={khungBai}>
            <div className={`${s.luoi} ${coMucLuc ? s.coMucLuc : ""}`}>
              <div className={s.prose}>
                {traLoi ? (
                  <aside className={`${s.traLoi} answer-box`} aria-label="Trả lời nhanh">
                    <p className={s.nhanNho}>Tóm tắt</p>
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

                {coMucLuc ? <MucLucBai muc={mucLucDu} kieu="gon" /> : null}


                {noiDung ? <div data-van="noi-dung-bai" dangerouslySetInnerHTML={{ __html: noiDung }} /> : null}

                {luuY.length ? (
                  <section className={s.khoi} aria-labelledby="luu-y">
                    <p className={s.eyebrow}>Lưu ý</p>
                    <h2 id="luu-y" className={s.h2}>
                      Cần lưu ý
                    </h2>
                    <ul className={s.dsLuuY}>
                      {luuY.map((k, i) => (
                        <li key={k.id ?? i} className={s.oLuuY} data-loai={k.loai}>
                          <b>{k.tieuDe?.trim() || NHAN_LUU_Y[k.loai]}</b>
                          <span>{k.noiDung}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {faq.length ? (
                  <section className={s.khoi} aria-labelledby="cau-hoi">
                    <p className={s.eyebrow}>FAQ</p>
                    <h2 id="cau-hoi" className={s.h2}>
                      Câu hỏi thường gặp
                    </h2>
                    <div className={s.faq}>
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
                  <section className={s.nguon} aria-label="Nguồn tham khảo">
                    <p className={s.nhanNho}>Nguồn tham khảo</p>
                    <ol>
                      {nguon.map((n, i) => (
                        <li key={n.id ?? i}>
                          <span className={s.so}>{i + 1}.</span>
                          {n.loai && NHAN_NGUON[n.loai] ? <span className={s.loai}>{NHAN_NGUON[n.loai]}</span> : null}
                          <span>
                            <a href={n.url} target="_blank" rel={n.loai === "tin-tuc" ? "noopener noreferrer nofollow" : "noopener noreferrer"}>
                              <span>{n.ten}</span>
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                              </svg>
                            </a>
                            {n.ghiChu?.trim() ? <span className={s.ghiChu}>{n.ghiChu}</span> : null}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}

                {tep.length ? (
                  <section className={s.khoiNgan} aria-labelledby="tep-dinh-kem">
                    <h2 id="tep-dinh-kem">Tài liệu tải về</h2>
                    <ul className={s.dsKhung}>
                      {tep.map((t) => (
                        <li key={t.id}>
                          <a href={t.file!.url!}>
                            <span>
                              <span className={s.nhanNho}>PDF</span>
                              <b>{t.ten}</b>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {sp.length ? (
                  <section className={s.khoiNgan} aria-labelledby="sp-lien-quan">
                    <h2 id="sp-lien-quan">{laTin ? "Sản phẩm nhắc tới" : "Sản phẩm liên quan"}</h2>
                    <ul className={s.dsKhung}>
                      {sp.map((x) => {
                        const th = x.thuongHieu && typeof x.thuongHieu === "object" ? (x.thuongHieu as { ten?: string; slug?: string }) : null;
                        // Hãng giữ chỗ "Chưa rõ hãng" không hiện ra khách.
                        const hang = th && th.slug !== "chua-ro-hang" && th.ten !== "Chưa rõ hãng" ? th.ten : null;
                        return (
                          <li key={x.id}>
                            <a href={duongDanChuan(x.slug)}>
                              <span>
                                {hang ? <span className={s.nhanNho}>{hang}</span> : null}
                                <b>{x.ten}</b>
                              </span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ) : null}

                {lh ? (
                  <section className={s.cta} aria-labelledby="keu-goi">
                    <h2 id="keu-goi">{keuGoi?.tieuDe?.trim() || "Cần tư vấn thiết bị cho chương trình của bạn?"}</h2>
                    <p>{keuGoi?.moTa?.trim() || "Gửi nhu cầu và cấu hình hiện có để kỹ thuật SKV tư vấn giải pháp phù hợp."}</p>
                    {/* A4 (chốt 27/11): bài viết không có nút gọi, không nút báo giá — nút báo giá chỉ ở chi tiết và nhóm sản phẩm. */}
                    <div className={s.ctaNut}>
                      <a href={lh.zaloUrl} target="_blank" rel="noopener noreferrer" className={s.ctaChinh}>
                        Nhắn Zalo
                      </a>
                    </div>
                    {lienKetCta ? (
                      <a href={lienKetCta} className={s.ctaThem}>
                        {keuGoi?.nhanLienKet?.trim() || "Xem sản phẩm liên quan"} →
                      </a>
                    ) : null}
                  </section>
                ) : null}

                <div className={s.chiaSe}>
                  <span>Chia sẻ:</span>
                  <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
                    Facebook
                  </a>
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
                    LinkedIn
                  </a>
                </div>

                {b.nguoiViet ? (
                  <aside className={s.tacGia} aria-label={`Bài viết bởi ${b.nguoiViet}`}>
                    <span className={s.vong} aria-hidden="true">
                      {chuCai(b.nguoiViet)}
                    </span>
                    <div>
                      <p className={s.nhanNho}>Bài viết bởi</p>
                      <p className={s.ten}>{b.nguoiViet}</p>
                      {b.kyThuatDuyet ? <p className={s.phu}>Kỹ thuật duyệt: {b.kyThuatDuyet}</p> : null}
                    </div>
                  </aside>
                ) : null}

                {!ct && (truoc || sau) ? (
                  <nav className={s.truocSau} aria-label="Bài trước, bài sau">
                    {truoc ? (
                      <a href={duongDanChuan(truoc.slug)}>
                        <span className={s.nhanNho}>Bài trước</span>
                        <b>{truoc.tieuDe}</b>
                      </a>
                    ) : (
                      <span />
                    )}
                    {sau ? (
                      <a href={duongDanChuan(sau.slug)} className={s.sau}>
                        <span className={s.nhanNho}>Bài sau</span>
                        <b>{sau.tieuDe}</b>
                      </a>
                    ) : null}
                  </nav>
                ) : null}
              </div>

              {coMucLuc ? (
                <aside className={s.ray}>
                  <div className={s.rayDinh}>
                    <MucLucBai muc={mucLucDu} kieu="ray" />
                    {lh ? (
                      <div className={s.rayLienHe}>
                        <p>{keuGoi?.tieuDe?.trim() || "Cần tư vấn thiết bị cho chương trình?"}</p>
                        <a href={lh.zaloUrl} target="_blank" rel="noopener noreferrer" className={s.ctaChinh}>
                          Nhắn Zalo
                        </a>
                      </div>
                    ) : null}
                  </div>
                </aside>
              ) : null}
            </div>
          </div>
        </section>
      </article>

      {thietBi.length ? (
        <section className={s.thietBiDuAn} aria-labelledby="thiet-bi-da-dung">
          <div className={`${s.khung} ${s.khungRong}`}>
            <h2 id="thiet-bi-da-dung">Thiết bị đã dùng</h2>
            <div className={`${sm.luoi} ${s.luoiThietBi}`}>
              {thietBi.map((x) => (
                <TheSanPham key={x.id} sp={x} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {lienQuan.length ? (
        <section className={`${s.lienQuan} ${ct ? s.lienQuanDuAn : ""}`} aria-labelledby="bai-lien-quan">
          <div className={ct ? `${s.khung} ${s.khungRong}` : khungBai}>
            {ct ? (
              <header>
                <h2 id="bai-lien-quan">{nhanKhongGian(ct.loaiKhongGian) ? `Dự án ${nhanKhongGian(ct.loaiKhongGian)!.toLowerCase()} khác` : "Dự án khác"}</h2>
              </header>
            ) : (
              <header>
                <p className={s.eyebrow}>Đọc thêm</p>
                <h2 id="bai-lien-quan">Bài viết liên quan</h2>
              </header>
            )}
            <ul data-so={lienQuan.length}>
              {lienQuan.map((x) => {
                const a = x.anhDaiDien && typeof x.anhDaiDien === "object" ? (x.anhDaiDien as AnhCongKhai) : null;
                return (
                  <li key={x.id}>
                    <a href={duongDanChuan(x.slug)}>
                      {/* AnhWp (03/12): có srcset và hiện trọn ảnh khi tỷ lệ lệch xa khung 16:9 (poster, banner rất ngang). */}
                      {a?.url ? <AnhWp src={a.url} alt="" khung={KHUNG_THE} nguong={NGUONG_THE} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" /> : null}
                      <span className={s.chu}>
                        <b>{x.tieuDe}</b>
                        {x.ngayDang ? <time dateTime={x.ngayDang}>{ngayVN(x.ngayDang)}</time> : null}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}
    </main>
  );
}

/** Dải thông tin công trình dưới ảnh bìa (01/12): chỉ ô có dữ liệu; bước điểm ảnh, diện tích chỉ có khi đã xác minh; không có số liệu nào thì không hiện. */
function ThongTinDuAn({ ct }: { ct: { diaDiem?: string | null; loaiKhongGian?: string | null; buocDiemAnh?: string | null; dienTich?: number | null; nam?: number | null } }) {
  const o = [
    { ten: "Địa điểm", gt: ct.diaDiem || null },
    { ten: "Không gian", gt: nhanKhongGian(ct.loaiKhongGian) },
    { ten: "Bước điểm ảnh", gt: ct.buocDiemAnh || null },
    { ten: "Diện tích màn", gt: typeof ct.dienTich === "number" ? `${dinhDangSo(ct.dienTich)} m²` : null },
    { ten: "Năm", gt: typeof ct.nam === "number" ? String(ct.nam) : null },
  ].filter((x): x is { ten: string; gt: string } => Boolean(x.gt));
  // Chỉ có địa điểm + không gian (đã nằm ở dòng dưới tiêu đề) thì không lặp lại thành dải.
  if (o.length <= 2 && o.every((x) => x.ten === "Địa điểm" || x.ten === "Không gian")) return null;
  return (
    <dl className={s.thongTinDuAn}>
      {o.map((x) => (
        <div key={x.ten}>
          <dt>{x.ten}</dt>
          <dd>{x.gt}</dd>
        </div>
      ))}
    </dl>
  );
}
