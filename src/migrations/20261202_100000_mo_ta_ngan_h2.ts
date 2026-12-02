import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 02/12 (Fable 5.2 rà trang mẫu NovaStar H2, Mạnh: "Sửa trên local"): câu dưới tên máy đang là đoạn đầu bài cũ ("1 trong những
 * dòng bộ xử lý… được nhiều người dùng ưa chuộng") — không nói máy làm được gì. Mô tả ngắn mới chỉ dùng số liệu đã có trên trang
 * theo tài liệu NovaStar H2 V1.17.0: 2U, mô-đun; 2 thẻ H_20xRJ45 tải 26 triệu điểm ảnh, thẻ quang H_4xfiber (enhanced) tới
 * 52 triệu; nguồn vào tới 8K (HDMI 2.1 / DP 1.4, 8192×4320@30Hz); tối đa 16 cổng vào; 32 lớp.
 * Chỉ ghi khi mô tả ngắn đang trống (chỉ có thẻ HTML rỗng). Chạy lại an toàn.
 */
const SLUG = "novastar-h2";
const MO_TA =
  "<p>Bộ xử lý ghép màn LED dạng mô-đun, cao 2U: tải tới 26 triệu điểm ảnh qua cổng mạng (52 triệu qua thẻ quang), nhận nguồn tới 8K, tối đa 16 cổng vào, 32 lớp.</p>";
const trong = (h?: string | null) => !(h ?? "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true, select: { moTaNgan: true } }))
    .docs[0] as unknown as { id: number; moTaNgan?: string | null } | undefined;
  if (!sp || !trong(sp.moTaNgan)) {
    payload.logger.info("mo_ta_ngan_h2: đã có mô tả, giữ nguyên");
    return;
  }
  await payload.update({ collection: "san-pham", id: sp.id, data: { moTaNgan: MO_TA } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info("mo_ta_ngan_h2: đã ghi mô tả ngắn");
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true, select: { moTaNgan: true } }))
    .docs[0] as unknown as { id: number; moTaNgan?: string | null } | undefined;
  if (sp && sp.moTaNgan === MO_TA) {
    await payload.update({ collection: "san-pham", id: sp.id, data: { moTaNgan: null } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  }
}
