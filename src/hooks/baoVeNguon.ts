/**
 * Bảo vệ nguồn của thông số đã đối chiếu (Codex P3-05, hiến pháp II).
 * Nguồn chỉ được kiểm lúc lưu sản phẩm, nên mọi thay đổi PHÍA NGUỒN có thể làm hàng đang công khai mất căn cứ:
 * - TaiLieu đang làm nguồn cho hàng `da-doi-chieu`: mọi thay đổi căn cứ (hãng, loại, tệp, đường dẫn hãng, phiên bản) hoặc
 *   đưa vào thùng rác đều bị chặn — phải bỏ đối chiếu các hàng đó, đổi tài liệu, rồi đối chiếu lại (Codex P3-05 lượt 2).
 * - ThuongHieu: đổi danh sách tên miền chính thức → kiểm lại hàng có `nguonUrl` của sản phẩm thuộc hãng; đưa vào thùng
 *   rác khi còn sản phẩm thuộc hãng → chặn.
 * - Xóa vĩnh viễn: tạm khóa như các bộ nội dung khác cho tới bước xác nhận hai lần (T073).
 */
import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook, type PayloadRequest } from "payload";

import { docTaiLieuNguon } from "../lib/taiLieuNguon";
import { kiemNguon, type HangThongSo } from "../lib/thongSoCongKhai";

type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? x.id : x);
const tenMienCua = (ds: unknown) => ((ds ?? []) as { tenMien?: string }[]).map((t) => t.tenMien ?? "").filter(Boolean);

type SpNguon = { id: number | string; ten: string; thuongHieu?: Ref; thongSo?: HangThongSo[] };

async function sanPhamTheo(req: PayloadRequest, where: Record<string, unknown>): Promise<SpNguon[]> {
  const r = await req.payload.find({ collection: "san-pham", where: where as never, depth: 0, limit: 0, pagination: false, overrideAccess: true, req });
  return r.docs as unknown as SpNguon[];
}

const baoLoi = (loi: string[], viec: string) => {
  if (loi.length) throw new APIError(`Không thể ${viec}: ${loi.length} hàng thông số công khai đang dựa vào đó (${loi.slice(0, 5).join("; ")}). Sửa hoặc bỏ đối chiếu các hàng đó trước.`, 400, null, true);
};

export const baoVeTaiLieu: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (operation !== "update" || !originalDoc || req.context?.heThong) return data;
  const vaoThungRac = Boolean(data.deletedAt) && !originalDoc.deletedAt;
  const giaTri = (k: string, o: Record<string, unknown>) => JSON.stringify(k === "hang" || k === "file" ? (idCua(o[k] as Ref) ?? null) : (o[k] ?? null));
  const doi = ["hang", "loai", "file", "urlHang", "tenBan", "checksum"].filter((k) => data[k] !== undefined && giaTri(k, data) !== giaTri(k, originalDoc));
  if (!vaoThungRac && !doi.length) return data;
  const loi: string[] = [];
  for (const sp of await sanPhamTheo(req, { "thongSo.nguonTaiLieu": { equals: originalDoc.id } })) {
    for (const h of sp.thongSo ?? []) {
      if (h.trangThai === "da-doi-chieu" && String(idCua(h.nguonTaiLieu as Ref)) === String(originalDoc.id)) loi.push(`${sp.ten}: "${h.ten}"`);
    }
  }
  baoLoi(loi, vaoThungRac ? "đưa tài liệu này vào thùng rác" : `đổi ${doi.join(", ")} của tài liệu đang làm nguồn`);
  return data;
};

export const baoVeThuongHieu: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (operation !== "update" || !originalDoc || req.context?.heThong) return data;
  if (Boolean(data.deletedAt) && !originalDoc.deletedAt) {
    const sp = await sanPhamTheo(req, { thuongHieu: { equals: originalDoc.id } });
    if (sp.length) throw new APIError(`Không thể đưa hãng vào thùng rác: còn ${sp.length} sản phẩm thuộc hãng (${sp.slice(0, 5).map((x) => x.ten).join(", ")}).`, 400, null, true);
    return data;
  }
  if (data.tenMienHang === undefined) return data;
  const moi = tenMienCua(data.tenMienHang);
  if (JSON.stringify(moi) === JSON.stringify(tenMienCua(originalDoc.tenMienHang))) return data;
  // Kiểm lại MỌI hàng đã đối chiếu của sản phẩm thuộc hãng với danh sách tên miền mới — cả nhánh đường dẫn lẫn nhánh tài
  // liệu (tài liệu chỉ có urlHang, không có PDF đã đối soát, phụ thuộc tên miền hãng) — Codex P3-25.
  const loi: string[] = [];
  const dsSp = await sanPhamTheo(req, { thuongHieu: { equals: originalDoc.id } });
  const idTl = [
    ...new Set(
      dsSp.flatMap((sp) => (sp.thongSo ?? []).filter((h) => h.trangThai === "da-doi-chieu").map((h) => idCua(h.nguonTaiLieu as Ref))).filter((x): x is number | string => x !== null && x !== undefined),
    ),
  ];
  const tlMap = await docTaiLieuNguon(req.payload, idTl, req);
  for (const sp of dsSp) {
    for (const h of sp.thongSo ?? []) {
      if (h.trangThai !== "da-doi-chieu") continue;
      const id = idCua(h.nguonTaiLieu as Ref);
      const truoc = kiemNguon(h, originalDoc.id, id ? (tlMap.get(String(id))?.nguon ?? null) : null, tenMienCua(originalDoc.tenMienHang));
      if (truoc) continue; // hàng vốn đã không công khai — không do lần đổi này
      const l = kiemNguon(h, originalDoc.id, id ? (tlMap.get(String(id))?.nguon ?? null) : null, moi);
      if (l) loi.push(`${sp.ten}: ${l}`);
    }
  }
  baoLoi(loi, "đổi tên miền chính thức của hãng");
  return data;
};

export const khoaXoaVinhVien: CollectionBeforeDeleteHook = async ({ context }) => {
  // Chỉ qua POST /api/xoa-vinh-vien (T073: quản trị viên, xác nhận hai bước, kiểm tham chiếu, nhật ký) hoặc script hệ thống.
  if (context?.heThong || context?.choPhepXoaVinhVien) return;
  throw new APIError('Xóa vĩnh viễn dùng nút "Xóa vĩnh viễn" trong trang của mục ở thùng rác (xác nhận hai bước).', 403, null, true);
};
