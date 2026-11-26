import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 26/11 (chuẩn bị thay skv.lighting): web WordPress có /feed/ (RSS) trả 200; web mới không có RSS → chuyển hướng 301 về
 * trang Tin tức để công cụ đọc tin và liên kết cũ không gặp 404. Gồm cả /feed/ của chuyên mục tin (comments/feed hiếm dùng).
 * Chạy lại an toàn: đã có thì bỏ qua.
 */
const CHUYEN: [string, string][] = [
  ["feed", "/tin-tuc/"],
  ["comments/feed", "/tin-tuc/"],
  ["tin-tuc/feed", "/tin-tuc/"],
];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ctx = { heThong: true, nhapWordPress: true };
  let so = 0;
  for (const [tu, den] of CHUYEN) {
    const co = await payload.find({ collection: "chuyen-huong", where: { tu: { equals: tu } }, limit: 1, depth: 0, req, overrideAccess: true });
    if (co.docs.length) continue;
    await payload.create({ collection: "chuyen-huong", data: { tu, den, lyDo: "gop", ghiChu: "RSS của web cũ về trang Tin tức (26/11)" } as never, req, overrideAccess: true, context: ctx });
    so++;
  }
  if (so) {
    const g = await payload.findGlobal({ slug: "phien-ban-url", req, overrideAccess: true });
    await payload.updateGlobal({ slug: "phien-ban-url", data: { so: Number((g as { so?: number }).so ?? 0) + 1 } as never, req, overrideAccess: true, context: ctx });
  }
  payload.logger.info(`feed về tin tức: thêm ${so} chuyển hướng`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: chuyển hướng là dữ liệu biên tập, gỡ tay trong CMS nếu cần.
}
