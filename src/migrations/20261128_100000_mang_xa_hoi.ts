import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 28/11 (người dùng): gắn kênh YouTube và TikTok của SKV vào global Liên hệ → Mạng xã hội. Chân trang hiện biểu tượng hai kênh,
 * JSON-LD Organization khai báo sameAs. Chỉ thêm kênh chưa có (so theo đường dẫn); kênh đã nhập trong CMS giữ nguyên.
 */
const KENH = [
  { ten: "YouTube", url: "https://www.youtube.com/@skvlighting" },
  { ten: "TikTok", url: "https://www.tiktok.com/@skv.lighting" },
];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const g = (await payload.findGlobal({ slug: "lien-he", depth: 0, req, overrideAccess: true })) as { mangXaHoi?: { ten: string; url: string }[] | null };
  const co = (g.mangXaHoi ?? []).map((m) => ({ ten: m.ten, url: m.url }));
  const coUrl = new Set(co.map((m) => m.url.replace(/\/+$/, "").toLowerCase()));
  const them = KENH.filter((k) => !coUrl.has(k.url.toLowerCase()));
  if (!them.length) {
    payload.logger.info("mạng xã hội: đã có YouTube, TikTok, giữ nguyên");
    return;
  }
  await payload.updateGlobal({ slug: "lien-he", data: { mangXaHoi: [...co, ...them] } as never, req, overrideAccess: true, context: { heThong: true } });
  payload.logger.info(`mạng xã hội: thêm ${them.map((k) => k.ten).join(", ")}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Liên hệ → Mạng xã hội) nếu cần.
}
