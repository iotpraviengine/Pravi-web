import { sql } from "@payloadcms/db-postgres";
import type { CollectionBeforeChangeHook, Field, GlobalAfterChangeHook, GlobalBeforeChangeHook, GlobalBeforeOperationHook, PayloadRequest } from "payload";

/**
 * Người sửa cuối của một global có phiên bản (Codex P4-08). Phiên bản của Payload chụp lại cả tài liệu, nên trường này đi
 * theo từng phiên bản → lịch sử cho biết AI sửa, KHI NÀO sửa (updatedAt), và khôi phục được.
 * - Lưu thường: hook `beforeChange` đặt từ `req.user` (ghi đè mọi giá trị client gửi lên); trong admin chỉ đọc.
 * - Khôi phục phiên bản: Payload 3.94 ghi thẳng bản cũ (không gọi beforeChange) nên phiên bản mới sẽ mang tác giả CŨ.
 *   `beforeOperation` đánh dấu người khôi phục, `afterChange` (cùng transaction) ghi người đó vào global và phiên bản mới.
 * - Khách không đọc được (global đọc công khai, nhưng mã người dùng là dữ liệu nội bộ).
 * - Không có người dùng (migration, script) → null = "hệ thống".
 */
export const truongNguoiSua: Field = {
  name: "nguoiSua",
  label: "Người sửa cuối",
  type: "relationship",
  relationTo: "nguoi-dung",
  access: { read: ({ req }) => Boolean(req.user) },
  admin: { readOnly: true, position: "sidebar", description: "Tự ghi khi lưu hoặc khôi phục. Xem lịch sử ở thẻ Phiên bản." },
};

export const ghiNguoiSua: GlobalBeforeChangeHook = ({ data, req }) => ({ ...data, nguoiSua: req.user?.id ?? null });

/**
 * Bộ nội dung (bài, chuyên mục, trang, công trình — Codex P5-08): mỗi lần lưu, kể cả KHÔI PHỤC phiên bản (thao tác
 * restoreVersion của collection có gọi beforeChange), ghi người thực hiện vào tài liệu → phiên bản mang tác giả.
 */
export const ghiNguoiSuaBo: CollectionBeforeChangeHook = ({ data, req }) => ({ ...data, nguoiSua: req.user?.id ?? null });

const KHOA = "khoiPhucBoi";

export const danhDauKhoiPhuc: GlobalBeforeOperationHook = ({ operation, req }) => {
  if (operation === "restoreVersion") req.context[KHOA] = req.user?.id ?? null;
};

type Tx = { execute: (q: unknown) => Promise<unknown> };
async function giaoDich(req: PayloadRequest): Promise<Tx> {
  const db = req.payload.db as unknown as { drizzle: Tx; sessions?: Record<string, { db?: Tx }> };
  const id = req.transactionID ? await req.transactionID : undefined;
  return (id !== undefined && db.sessions?.[String(id)]?.db) || db.drizzle;
}

/** `bang`/`bangV`: bảng global và bảng phiên bản của nó (vd "lien_he", "_lien_he_v"). */
export const ghiNguoiKhoiPhuc =
  (bang: string, bangV: string): GlobalAfterChangeHook =>
  async ({ doc, req }) => {
    if (!(KHOA in req.context)) return doc;
    const nguoi = (req.context[KHOA] as number | null) ?? null;
    delete req.context[KHOA];
    const tx = await giaoDich(req);
    await tx.execute(sql`UPDATE ${sql.identifier(bang)} SET nguoi_sua_id = ${nguoi}`);
    // Phiên bản vừa được restore tạo ra là hàng mới nhất (id tuần tự, cùng transaction).
    await tx.execute(sql`UPDATE ${sql.identifier(bangV)} SET version_nguoi_sua_id = ${nguoi} WHERE id = (SELECT max(id) FROM ${sql.identifier(bangV)})`);
    return { ...doc, nguoiSua: nguoi };
  };
