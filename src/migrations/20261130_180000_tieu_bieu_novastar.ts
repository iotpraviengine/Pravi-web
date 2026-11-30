import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11: Mạnh duyệt trang hãng NovaStar ("oke rồi đấy") với 8 sản phẩm tiêu biểu đang hiện trên bản local, đúng thứ tự này.
 * Tiêu chí đề xuất: model đời mới (không nằm mục Discontinued trên trang tải về NovaStar), đủ dòng H / VX / VC, có bộ điều khiển
 * và card nhận, đã có ảnh danh sách. Không gọi là "bán chạy". Chỉ ghi khi trường còn trống (đã chọn tay trong CMS thì giữ).
 */
const DS = ["novastar-h15", "novastar-h9", "novastar-vx1000-pro", "novastar-vx600-pro", "novastar-vc16-pro", "novastar-vc10-pro", "novastar-cx40-pro", "novastar-a10s-pro"];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "novastar" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; sanPhamTieuBieu?: unknown[] | null }
    | undefined;
  if (!th || (th.sanPhamTieuBieu ?? []).length) {
    payload.logger.info("tieu_bieu_novastar: không có hãng hoặc đã có danh sách, bỏ qua");
    return;
  }
  const sp = (await payload.find({ collection: "san-pham", where: { slug: { in: DS } }, limit: DS.length, depth: 0, req, overrideAccess: true, select: { slug: true } })).docs as unknown as { id: number; slug: string }[];
  const ids = DS.map((s) => sp.find((x) => x.slug === s)?.id).filter((x): x is number => x !== undefined);
  await payload.update({ collection: "thuong-hieu", id: th.id, data: { sanPhamTieuBieu: ids } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info(`tieu_bieu_novastar: ${ids.length}/${DS.length} sản phẩm`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Thương hiệu → NovaStar → Sản phẩm tiêu biểu).
}
