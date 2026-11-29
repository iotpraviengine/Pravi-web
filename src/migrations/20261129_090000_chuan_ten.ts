import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 29/11 (Mạnh chốt cách viết): tên hãng "NovaStar" (theo cách hãng tự viết), tên sản phẩm "Màn hình LED" (không "Màn Hình Led",
 * "Màn hình Led"). Chỉ sửa trường tên (ten) của sản phẩm, thương hiệu, nhóm sản phẩm; slug và URL giữ nguyên.
 * Sản phẩm và nhóm có bản nháp: chỉ sửa bản đang xuất bản (bản chỉ có nháp để nguyên, ghi log). Nhóm con của nhóm đổi tên được
 * lưu lại để "Tên kèm nhóm cha" (tenDayDu) cập nhật. Chạy lại an toàn.
 */
type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : x == null ? null : Number(x));

export const chuanTen = (s: string) =>
  s.replace(/\bnovastar\b/gi, "NovaStar").replace(/\bmàn hình led\b/gi, (_m, i: number) => (i === 0 ? "Màn hình LED" : "màn hình LED"));

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ctx = { nhapWordPress: true };
  // Thương hiệu (không có nháp).
  const th = await payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { ten: true } });
  let nTh = 0;
  for (const d of th.docs as unknown as { id: number; ten: string }[]) {
    if (!d.ten || chuanTen(d.ten) === d.ten) continue;
    await payload.update({ collection: "thuong-hieu", id: d.id, data: { ten: chuanTen(d.ten) } as never, depth: 0, req, overrideAccess: true, context: ctx });
    nTh++;
  }
  // Nhóm sản phẩm: đổi tên, rồi lưu lại nhóm con của nhóm đã đổi (tenDayDu).
  const nh = await payload.find({ collection: "nhom-san-pham", where: { _status: { equals: "published" } }, limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { ten: true, cha: true } });
  const dsNhom = nh.docs as unknown as { id: number; ten: string; cha?: Ref }[];
  const doiNhom = new Set<number>();
  for (const d of dsNhom) {
    if (!d.ten || chuanTen(d.ten) === d.ten) continue;
    await payload.update({ collection: "nhom-san-pham", id: d.id, data: { ten: chuanTen(d.ten), _status: "published" } as never, depth: 0, req, overrideAccess: true, context: ctx });
    doiNhom.add(Number(d.id));
  }
  for (const d of dsNhom) {
    const cha = idCua(d.cha);
    if (cha === null || !doiNhom.has(cha) || doiNhom.has(Number(d.id))) continue;
    await payload.update({ collection: "nhom-san-pham", id: d.id, data: { ten: d.ten, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: ctx });
  }
  // Sản phẩm đang xuất bản.
  const sp = await payload.find({ collection: "san-pham", where: { _status: { equals: "published" } }, limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { ten: true } });
  let nSp = 0;
  for (const d of sp.docs as unknown as { id: number; ten: string }[]) {
    if (!d.ten || chuanTen(d.ten) === d.ten) continue;
    await payload.update({ collection: "san-pham", id: d.id, data: { ten: chuanTen(d.ten), _status: "published" } as never, depth: 0, req, overrideAccess: true, context: ctx });
    nSp++;
  }
  payload.logger.info(`chuan_ten: ${nTh} thương hiệu, ${doiNhom.size} nhóm, ${nSp} sản phẩm`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa lại trong CMS hoặc khôi phục bản sao lưu.
}
