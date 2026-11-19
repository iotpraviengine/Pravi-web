/**
 * Thông số công khai CÓ NGUỒN CÒN HỢP LỆ lúc đọc — một quy tắc cho trang, JSON-LD và API khách (Codex P3-05, P3-15,
 * P3-16). Lấy đủ mọi tài liệu nguồn (không giới hạn số), tên miền của hãng, rồi chạy `kiemNguon` từng hàng.
 */
import type { Payload, PayloadRequest } from "payload";

import { docTaiLieuNguon } from "./taiLieuNguon";
import { kiemNguon, thongSoCongKhai, urlThuocHang, type HangThongSo } from "./thongSoCongKhai";

type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? x.id : x);

export type NguonDaKiem = { hang: HangThongSo[]; taiLieu: Map<string, { id: number | string; ten: string; tenBan?: string | null; urlHang?: string | null }> };

export async function thongSoHopLe(payload: Payload, thongSo: HangThongSo[] | null | undefined, hangSanPham: Ref, req?: PayloadRequest): Promise<NguonDaKiem> {
  const ds = thongSoCongKhai(thongSo);
  const hangId = idCua(hangSanPham);
  if (!ds.length || !hangId) return { hang: [], taiLieu: new Map() };
  const ids = [...new Set(ds.map((h) => idCua(h.nguonTaiLieu as Ref)).filter((x): x is number | string => x !== null && x !== undefined))];
  const [tlMap, hangR] = await Promise.all([
    docTaiLieuNguon(payload, ids, req),
    payload.find({ collection: "thuong-hieu", where: { id: { equals: hangId } }, limit: 1, depth: 0, overrideAccess: true, req }),
  ]);
  const tenMien = (((hangR.docs[0] as { tenMienHang?: { tenMien?: string }[] } | undefined)?.tenMienHang ?? []) as { tenMien?: string }[]).map((t) => t.tenMien ?? "").filter(Boolean);
  const hang = ds.filter((h) => {
    const id = idCua(h.nguonTaiLieu as Ref);
    return kiemNguon(h, hangId, id ? (tlMap.get(String(id))?.nguon ?? null) : null, tenMien) === null;
  });
  // Chỉ hiện đường dẫn hãng đã qua kiểm tên miền (Codex P3-22) — tài liệu hợp lệ nhờ PDF không kéo theo URL chưa kiểm.
  const taiLieu = new Map([...tlMap].map(([k, v]) => [k, { id: v.doc.id, ten: v.doc.ten, tenBan: v.doc.tenBan, urlHang: urlThuocHang(v.doc.urlHang, tenMien) ? v.doc.urlHang : null }]));
  return { hang, taiLieu };
}
