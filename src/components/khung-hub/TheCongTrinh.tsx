import { idCua, layPayload } from "@/components/mau-trang/chung";
import { anhBiaCongTrinh, dichCongTrinh, nhanKhongGian, type AnhAlbumCt, type CongTrinhCongKhai } from "@/components/mau-trang/TrangCongTrinh";

import type { ReactNode } from "react";

import DE_XUAT from "./du-lieu/de-xuat-cho-duyet.json";
import XAC_NHAN from "./du-lieu/da-xac-nhan.json";
import { DaiDuAn, GhiChuThe, TheKhung } from "./TheKhung";

export type CtThe = CongTrinhCongKhai & { album?: AnhAlbumCt[] | null; vaiTro?: string | null; hangMuc?: string | null; ngay?: string | null };

export const CHON_CT = { ten: true, diaDiem: true, loaiKhongGian: true, buocDiemAnh: true, anh: true, anhDaiDien: true, album: true, vaiTro: true, hangMuc: true, slug: true, baiViet: true, xacMinh: true, ngay: true } as const;

/** Vai trò SKV theo hồ sơ (vaiTro + hạng mục biên tập từ bài gốc); không đủ căn cứ thì không ghi. */
export function vaiTroSkv(c: CtThe): string | null {
  if (c.vaiTro === "cung-cap") return "Cung cấp thiết bị";
  if (c.vaiTro !== "thi-cong") return null;
  const hm = (c.hangMuc ?? "").toLowerCase();
  return /cung cấp/.test(hm) && /lắp|thi công/.test(hm) ? "Cung cấp và lắp đặt" : "Thi công lắp đặt";
}

/** Bài dự án gắn với công trình: chỉ trỏ tới khi bài đang xuất bản (đọc với quyền khách). */
export async function baiSongCua(ds: CtThe[]): Promise<Map<string, string>> {
  const ids = ds.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  if (!ids.length) return new Map();
  const payload = await layPayload();
  const r = await payload.find({ collection: "bai-viet", where: { id: { in: ids } }, limit: ids.length, depth: 0, overrideAccess: false, select: { slug: true } });
  return new Map((r.docs as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
}

/** n công trình mới nhất có ảnh (phần "Công trình SKV đã bàn giao" của trang Giải pháp) + tổng số công trình. */
export async function layCongTrinhCoAnh(n: number): Promise<{ ds: CtThe[]; baiSong: Map<string, string>; tong: number }> {
  const payload = await layPayload();
  const r = await payload.find({ collection: "cong-trinh", limit: 24, sort: ["-ngay", "-id"], depth: 1, overrideAccess: false, select: CHON_CT });
  const ds = (r.docs as unknown as CtThe[]).filter((c) => anhBiaCongTrinh(c)).slice(0, n);
  return { ds, baiSong: await baiSongCua(ds), tong: r.totalDocs };
}

/** Dòng loại màn LED từ dữ liệu công khai: tên công trình (một bước điểm ảnh) hoặc hạng mục (đúng một bước điểm ảnh); trong
 * nhà/ngoài trời lấy từ tên rồi hạng mục. Không suy từ cột bước điểm ảnh (bị ẩn với khách khi chưa xác minh). Không đủ căn cứ → null. */
const BUOC = /\b(COB\s+)?(DS|GXY|P)(\d+(?:\.\d+)?)\b/gi;
export function loaiTuDuLieu(ten?: string | null, hangMuc?: string | null): string | null {
  const io = (x?: string | null) => {
    const m = (x ?? "").match(/\b(indoor|outdoor)\b/i);
    return m ? " " + m[1].toLowerCase() : "";
  };
  const viet = (m: RegExpMatchArray) => "Màn LED " + (m[1] ? m[1].trim().toUpperCase() + " " : "") + m[2].toUpperCase() + m[3] + (io(ten) || io(hangMuc));
  const t = [...(ten ?? "").matchAll(BUOC)];
  if (t.length === 1) return viet(t[0]);
  const h = [...(hangMuc ?? "").matchAll(BUOC)];
  if (!t.length && h.length === 1) return viet(h[0]);
  return null;
}

type DeXuat = { ts: Record<string, { dx: string; cau: string; trangThai: string }>; nam: Record<string, unknown> };
type XacNhan = { ts: Record<string, string>; nam: Record<string, string> };

/** Thẻ công trình (bản mẫu 12/12): khung ảnh + dải Dự án dưới ảnh; dưới khung chỉ tên công trình (không lặp năm). */
export function TheCongTrinh({ ct, baiSong, i, dich: dichSan, anhNode }: { ct: CtThe; baiSong?: Map<string, string>; i: number; dich?: string | null; anhNode?: ReactNode }) {
  const dich = dichSan !== undefined ? dichSan : dichCongTrinh(ct, baiSong ?? new Map());
  const anh = anhBiaCongTrinh(ct);
  const id = String(ct.id);
  const xn = (XAC_NHAN as XacNhan);
  const dx = (DE_XUAT as unknown as DeXuat).ts[id];
  const namDang = ct.ngay ? new Date(ct.ngay).getFullYear() : null;
  const loai = xn.ts[id] ?? loaiTuDuLieu(ct.ten, ct.hangMuc);
  return (
    <TheKhung
      href={dich}
      anhUrl={anh?.url}
      anh={
        anhNode ??
        (anh ? (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh công trình (thư viện hoặc ảnh bài cũ)
          <img src={anh.url} alt="" width={600} height={338} loading={i < 3 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} decoding="async" />
        ) : null)
      }
      dai={
        <DaiDuAn
          nam={xn.nam[id] ?? null}
          namDeXuat={namDang && !Number.isNaN(namDang) ? String(namDang) : null}
          khongGian={nhanKhongGian(ct.loaiKhongGian) ?? "Công trình"}
          loai={loai}
          loaiDeXuat={loai ? null : (dx?.dx ?? null)}
          diaDiem={ct.diaDiem}
        />
      }
      tieuDe={ct.ten}
      ghiChu={
        !loai && dx ? (
          <GhiChuThe>
            CT{id} · Dòng 3 là ĐỀ XUẤT, chưa có trong dữ liệu: “{dx.dx}” · nguồn: {dx.cau} · {dx.trangThai}
          </GhiChuThe>
        ) : null
      }
    />
  );
}
