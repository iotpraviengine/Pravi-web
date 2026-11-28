import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * Rà trải nghiệm 28/11 (phiếu 13): <title> không khớp trang — /faq/ và /ve-skv-lighting/tuyen-dung/ mang SEO title cũ
 * "Giới Thiệu Về SKV Lighting" từ WordPress, /download-3/ ra "Download – SKV Lighting" trong khi H1 là "Phần mềm, dữ liệu tải về".
 * Chỉ ghi khi title đang là giá trị sai cũ (hoặc trống với /download-3/); đã sửa tay trong CMS thì giữ nguyên. URL không đổi.
 */
const SUA: { slug: string; cu: (string | null)[]; moi: string }[] = [
  { slug: "faq", cu: ["Giới Thiệu Về SKV Lighting"], moi: "Hỏi đáp – SKV Lighting" },
  { slug: "ve-skv-lighting/tuyen-dung", cu: ["Giới Thiệu Về SKV Lighting"], moi: "Tuyển dụng – SKV Lighting" },
  { slug: "download-3", cu: [null, ""], moi: "Phần mềm, dữ liệu tải về – SKV Lighting" },
];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const s of SUA) {
    const r = await payload.find({ collection: "trang", where: { slug: { equals: s.slug } }, limit: 1, depth: 0, req, overrideAccess: true, draft: true });
    const d = r.docs[0] as unknown as { id: number; seo?: { tieuDe?: string | null } | null } | undefined;
    if (!d) {
      payload.logger.info(`title trang: không có ${s.slug}`);
      continue;
    }
    const hien = d.seo?.tieuDe ?? null;
    if (!s.cu.includes(hien === null ? null : hien.trim())) {
      payload.logger.info(`title trang: ${s.slug} đã có "${hien}", giữ nguyên`);
      continue;
    }
    await payload.update({ collection: "trang", id: d.id, data: { seo: { ...(d.seo ?? {}), tieuDe: s.moi } } as never, req, overrideAccess: true, context: { heThong: true } });
    payload.logger.info(`title trang: ${s.slug} → "${s.moi}"`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS nếu cần.
}
