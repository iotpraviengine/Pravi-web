import config from "@payload-config";
import { getPayload, type CollectionSlug } from "payload";

import type { LoaiTrang } from "./vongDoiUrl";

/** Bộ sưu tập ứng với từng loại trang trong bảng Đường dẫn. Bộ chưa dựng thì chưa có ở đây. */
export const BO_THEO_LOAI: Partial<Record<LoaiTrang, CollectionSlug>> = {
  "cong-thu": "cong-thu",
  "san-pham": "san-pham",
  "nhom-san-pham": "nhom-san-pham",
  "bai-viet": "bai-viet",
  "chuyen-muc": "chuyen-muc",
  trang: "trang",
  "cong-trinh": "cong-trinh",
};

/** Header proxy gắn cho trang sau khi xác thực (không nhận từ trình duyệt — proxy luôn ghi đè). */
export const HEADER_TRANG = "x-skv-trang";
export type TrangXacThuc = { loai: LoaiTrang; bo: CollectionSlug; tro: string; phienBan: string | number };

export type TrangDaTra = { loai: LoaiTrang; slug: string; doc: Record<string, unknown> };

/** Các trường nội bộ không bao giờ đưa ra trang công khai. */
export const TRUONG_NOI_BO = ["deNghiGo", "dichKhiGo", "cachGo", "tungXuatBan", "nguoiDuaVaoThungRac", "slugCu", "nguoiSua", "suonDaAp", "maSuon"] as const;

/**
 * Lấy nội dung từ PHIÊN BẢN đã xuất bản mà proxy vừa xác thực (bất biến). Không tra lại theo slug.
 * overrideAccess vì bản phiên bản không mở cho khách qua API; trường nội bộ bị lọc bỏ trước khi trả.
 */
export async function layTrangDaXacThuc(xt: TrangXacThuc, slug: string): Promise<TrangDaTra | null> {
  const payload = await getPayload({ config });
  // Lỗi đọc (DB gián đoạn) KHÔNG được biến thành "không tìm thấy": để lỗi nổi lên trang lỗi (Codex lượt 5).
  const v = await payload.findVersionByID({ collection: xt.bo, id: String(xt.phienBan), depth: 1, overrideAccess: true });
  const ban = v?.version as unknown as Record<string, unknown> | undefined;
  if (!ban || ban._status !== "published" || String(v?.parent) !== String(xt.tro))
    throw new Error(`Phiên bản ${xt.phienBan} không khớp tài liệu ${xt.bo}:${xt.tro}`);
  const doc: Record<string, unknown> = { ...ban, id: xt.tro };
  for (const t of TRUONG_NOI_BO) delete doc[t];
  return { loai: xt.loai, slug, doc };
}

/** Đọc header xác thực do proxy gắn; null nếu thiếu hoặc hỏng. */
export function docHeaderTrang(giaTri: string | null): TrangXacThuc | null {
  if (!giaTri) return null;
  try {
    const x = JSON.parse(Buffer.from(giaTri, "base64url").toString("utf8")) as TrangXacThuc;
    return x && x.bo && x.tro && x.phienBan ? x : null;
  } catch {
    return null;
  }
}
