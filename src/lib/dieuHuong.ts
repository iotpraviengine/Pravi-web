/**
 * Menu công khai (T098, T104 — FR-017, FR-018): đọc global Điều hướng (rỗng → mặc định theo sườn), mục con tự động lấy từ
 * cây nhóm sản phẩm, chỉ giữ liên kết đang sống. Bộ nhớ đệm theo tag `gl:dieu-huong` (sửa menu → làm mới ngay); nhóm hoặc
 * trang đổi trạng thái thì menu theo trong ≤ 1 phút (cacheLife "minutes").
 */
import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload } from "payload";

import { CHAN_TRANG_MAC_DINH, MENU_MAC_DINH, MUC_CHAN_MAC_DINH, type LienKet, type MucMenu } from "@/globals/DieuHuong";

import { docCayNhom, nhomCoSanPham, type CayNhom, type NutNhom } from "./cayNhom";
import { duongDanChuan } from "./chuanHoaUrl";
import { dichDangSong, hrefSong } from "./dichSong";
import { tag } from "./revalidate";
import { NHOM_AN } from "./nhomAn";
import { laHangMucThuongHieu, thuTuHang } from "./hangChinhThuc";

export type LkHienThi = { nhan: string; href: string };
export type MucCon = LkHienThi & { con: LkHienThi[] };
/** `conMenu`: riêng bảng xổ Sản phẩm ở đầu trang (xem nhomMenuSanPham); trang khác và chân trang dùng `con`. */
export type MucHienThi = { nhan: string; href: string | null; con: MucCon[]; conMenu?: MucCon[] };
/** `muc`: menu đầu trang; `mucChan`: mục chỉ ở chân trang (phương án B: Dịch vụ, Tin tức, Liên hệ). */
export type DieuHuongHienThi = { muc: MucHienThi[]; mucChan: MucHienThi[]; chanTrang: LkHienThi[] };

/** Mọi mục cấp 1 (đầu trang + chân trang) — dùng khi hỏi "trang này có phải trang tổng mục / mục cấp 1 không". */
export const tatCaMuc = (dh: DieuHuongHienThi): MucHienThi[] => [...dh.muc, ...dh.mucChan];

/** Nhóm có sản phẩm đang xuất bản (cùng quy tắc với trang nhóm) — nhóm rỗng không lên menu. */
async function nhomCoHang(payload: Awaited<ReturnType<typeof getPayload>>, cay: CayNhom): Promise<Set<number>> {
  const r = await payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { nhom: true, nhomChinh: true } });
  return nhomCoSanPham(cay, r.docs as unknown as Parameters<typeof nhomCoSanPham>[1]);
}

function conTuDong(m: MucMenu, cay: CayNhom, co: Set<number>): { nhan: string; url: string; con: { nhan: string; url: string }[] }[] {
  const lk = (n: NutNhom) => ({ nhan: n.ten, url: duongDanChuan(n.slug) });
  const goc = cay.con(null).filter((n) => co.has(n.id));
  if (m.tuDong === "san-pham")
    return goc
      // Nhóm ẩn (Màn hình LED — Mạnh chốt 28/11: không phải sản phẩm) không vào menu Sản phẩm.
      .filter((n) => n.loaiNhom === "loai-thiet-bi" && !NHOM_AN.has(n.slug))
      .map((n) => ({ ...lk(n), con: cay.con(n.id).filter((c) => c.loaiNhom === "loai-thiet-bi" && co.has(c.id)).map(lk) }));
  if (m.tuDong === "giai-phap") return goc.filter((n) => n.loaiNhom === "ung-dung").map((n) => ({ ...lk(n), con: [] }));
  // Chỉ 11 hãng của mục Thương hiệu (sườn v5), theo thứ tự sườn.
  if (m.tuDong === "thuong-hieu")
    return goc
      .filter((n) => n.loaiNhom === "hang" && laHangMucThuongHieu(n.slug))
      .sort((a, b) => thuTuHang(a.slug) - thuTuHang(b.slug))
      .map((n) => ({ ...lk(n), con: [] }));
  return (m.con ?? []).map((c) => ({ ...c, con: [] }));
}

/**
 * Bảng xổ Sản phẩm ở đầu trang (Mạnh 30/11: "chưa thấy lối vào Màn hình LED rõ ràng"): như `con` của Sản phẩm nhưng có
 * thêm nhóm ẩn Màn hình LED (trang nhóm /man-hinh-led/ vẫn sống) làm lối vào — kho /san-pham/ và chân trang vẫn không có
 * (quyết định 28/11). Bỏ "Màn hình LED trong suốt" chung chung vì màn trong suốt đã có ở nhóm phụ kiện ("Màn LED trong suốt
 * & poster", MUXWAVE/FilmBase). Nhãn "Linh kiện màn LED" hiện là "Phụ kiện màn LED" (chỉ nhãn menu; slug, phân loại giữ).
 */
const BO_KHOI_MENU = new Set(["man-hinh-led-trong-suot"]);
const NHAN_MENU: Record<string, string> = { "phu-kien-man-led": "Phụ kiện màn LED" };
function nhomMenuSanPham(cay: CayNhom, co: Set<number>): { nhan: string; url: string; con: { nhan: string; url: string }[] }[] {
  const lk = (n: NutNhom) => ({ nhan: NHAN_MENU[n.slug] ?? n.ten, url: duongDanChuan(n.slug) });
  return cay
    .con(null)
    .filter((n) => co.has(n.id) && n.loaiNhom === "loai-thiet-bi")
    .map((n) => ({ ...lk(n), con: cay.con(n.id).filter((c) => c.loaiNhom === "loai-thiet-bi" && co.has(c.id) && !BO_KHOI_MENU.has(c.slug)).map(lk) }));
}

type ConDung = { nhan: string; url: string; con: { nhan: string; url: string }[] }[];
export function locMenu(muc: (MucMenu & { conDung: ConDung; conMenuDung?: ConDung })[], song: Set<string>): MucHienThi[] {
  const lk = (x: { nhan: string; url: string }) => ({ nhan: x.nhan, href: hrefSong(x.url, song) });
  const coHref = <T extends { href: string | null }>(x: T): x is T & { href: string } => x.href !== null;
  return muc
    .map((m) => ({
      nhan: m.nhan,
      href: hrefSong(m.url, song),
      con: m.conDung.map((c) => ({ ...lk(c), con: c.con.map(lk).filter(coHref) })).filter(coHref),
      ...(m.conMenuDung ? { conMenu: m.conMenuDung.map((c) => ({ ...lk(c), con: c.con.map(lk).filter(coHref) })).filter(coHref) } : {}),
    }))
    .filter((m) => m.href !== null || m.con.length > 0);
}

export async function docDieuHuong(): Promise<DieuHuongHienThi> {
  "use cache";
  cacheTag(tag.global("dieu-huong"));
  cacheLife("minutes");
  try {
    const payload = await getPayload({ config });
    const g = (await payload.findGlobal({ slug: "dieu-huong", depth: 0 })) as unknown as { muc?: MucMenu[] | null; mucChan?: MucMenu[] | null; chanTrang?: LienKet[] | null };
    const muc = g.muc?.length ? g.muc : MENU_MAC_DINH;
    const mucChan = g.mucChan ?? MUC_CHAN_MAC_DINH;
    const chan = g.chanTrang?.length ? g.chanTrang : CHAN_TRANG_MAC_DINH;
    const cay = await docCayNhom(payload);
    const co = await nhomCoHang(payload, cay);
    const day = muc.map((m) => ({ ...m, conDung: conTuDong(m, cay, co), ...(m.tuDong === "san-pham" ? { conMenuDung: nhomMenuSanPham(cay, co) } : {}) }));
    const dayChan = mucChan.map((m) => ({ ...m, tuDong: null, conDung: conTuDong({ ...m, tuDong: null }, cay, co) }));
    const tatCa = [
      ...[...day, ...dayChan].flatMap((m) => [m.url, ...[...m.conDung, ...("conMenuDung" in m ? (m.conMenuDung ?? []) : [])].flatMap((c) => [c.url, ...c.con.map((x) => x.url)])]),
      ...chan.map((c) => c.url),
    ];
    const song = await dichDangSong(payload, tatCa);
    return {
      muc: locMenu(day, song),
      mucChan: locMenu(dayChan, song),
      chanTrang: chan.map((c) => ({ nhan: c.nhan, href: hrefSong(c.url, song) })).filter((c): c is LkHienThi => c.href !== null),
    };
  } catch (e) {
    // DB tạm lỗi: không có menu còn hơn menu trỏ 404 (trang vẫn có logo, gọi, Zalo, báo giá). Ghi log để lỗi không bị nuốt
    // im lặng (20/11: thiếu migration làm menu biến mất mà không có dòng lỗi nào).
    console.error("docDieuHuong: không đọc được menu —", (e as Error).message?.slice(0, 300));
    return { muc: [], mucChan: [], chanTrang: [] };
  }
}

/** Mục menu ứng với một trang tổng mục (Dịch vụ, Về SKV, Tài nguyên…) — trang đó liệt kê đúng các mục con này. */
export function mucCuaTrang(dh: DieuHuongHienThi, href: string): MucHienThi | undefined {
  return tatCaMuc(dh).find((m) => m.href === href && m.con.length > 0);
}
