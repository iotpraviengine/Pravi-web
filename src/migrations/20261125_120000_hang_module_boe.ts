import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/** 25/11 (người dùng xác nhận): Module LED BOE BTX-FL018A ghi nhầm hãng FilmBase → BOE. Chạy lại an toàn. */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const boe = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "boe" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as { id: number } | undefined;
  const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: "module-led-boe-btx-fl018a" } }, limit: 1, depth: 0, req, overrideAccess: true, select: { thuongHieu: true } })).docs[0] as
    | { id: number; thuongHieu: number | { id: number } }
    | undefined;
  if (!boe || !sp) return void payload.logger.info("hang_module_boe: không thấy hãng BOE hoặc sản phẩm, bỏ qua");
  const hienTai = typeof sp.thuongHieu === "object" ? sp.thuongHieu.id : sp.thuongHieu;
  if (hienTai === boe.id) return void payload.logger.info("hang_module_boe: đã là BOE");
  await payload.update({ collection: "san-pham", id: sp.id, data: { thuongHieu: boe.id, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { heThong: true, nhapWordPress: true } });
  payload.logger.info("hang_module_boe: đã đổi sang BOE");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ.
}
