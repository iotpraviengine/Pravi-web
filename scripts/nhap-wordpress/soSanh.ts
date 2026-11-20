/**
 * So từng bản ghi giữa hai lượt nhập (T070): chụp các bộ Phase 5 + bảng URL, bỏ trường thời gian do hệ thống đặt.
 * Lượt hai phải không tạo, không xóa, không đổi bản ghi nào (nhập lại idempotent theo wpId), không đổi updatedAt và không
 * tạo phiên bản mới (Codex P5-05).
 */
import { createHash } from "node:crypto";

import type { CollectionSlug, Payload } from "payload";

const BO: CollectionSlug[] = ["chuyen-muc", "trang", "bai-viet", "cong-trinh", "chuyen-huong", "duong-dan", "tai-lieu", "media"];
const BO_QUA = new Set(["updatedAt", "createdAt"]);

type Chup = Record<string, Map<string, string>>;

const sach = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sach) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([k]) => !BO_QUA.has(k)).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sach(x)])) : v;

export async function chupBanGhi(payload: Payload): Promise<Chup> {
  const kq: Chup = {};
  for (const bo of BO) {
    const r = await payload.find({ collection: bo, limit: 0, pagination: false, depth: 0, draft: true, trash: true, overrideAccess: true });
    kq[bo] = new Map(r.docs.map((d) => [String(d.id), createHash("sha1").update(JSON.stringify(sach(d))).digest("hex")]));
    // Codex P5-05: lượt hai không được tạo phiên bản mới, không đổi updatedAt.
    kq[`${bo}#updatedAt`] = new Map(r.docs.map((d) => [String(d.id), String((d as { updatedAt?: string }).updatedAt ?? "")]));
    if (payload.collections[bo]?.config.versions) {
      const v = await payload.countVersions({ collection: bo, overrideAccess: true });
      kq[`${bo}#phien-ban`] = new Map([["tong", String(v.totalDocs)]]);
    }
  }
  return kq;
}

export function soBanGhi(truoc: Chup, sau: Chup): string[] {
  const khac: string[] = [];
  for (const bo of Object.keys(sau)) {
    const a = truoc[bo] ?? new Map();
    const b = sau[bo];
    for (const [id, h] of b) if (!a.has(id)) khac.push(`${bo}:${id} mới`);
    else if (a.get(id) !== h) khac.push(`${bo}:${id} đổi`);
    for (const id of a.keys()) if (!b.has(id)) khac.push(`${bo}:${id} mất`);
  }
  return khac;
}
