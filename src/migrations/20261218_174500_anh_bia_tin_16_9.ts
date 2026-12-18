import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 18/12 (Mạnh duyệt: "Đưa lên moi"): 20 bài tin đầu trang Tin tức, 19 bài đã đúng 16:9. Bài "Trình tự lắp đặt màn hình LED"
 * có ảnh bìa là sơ đồ 6 bước (2,46:1, chữ kín hai bên): làm 16:9 bằng cách thêm nền trắng của chính sơ đồ trên và dưới,
 * không cắt chữ. Gắn làm Ảnh đại diện của bài; ảnh cũ vẫn ở thư viện. Chạy lại an toàn.
 */
const THU_MUC = "src/migrations/du-lieu/anh-tin-16-9";
const SLUG = ["trinh-tu-lap-dat-man-hinh-led"];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const tk = { gan: 0, daCo: 0, thieu: [] as string[] };
  for (const slug of SLUG) {
    const bai = (await payload.find({ collection: "bai-viet", where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true })).docs[0] as unknown as
      | { id: number; tieuDe?: string; anhDaiDien?: unknown }
      | undefined;
    if (!bai) {
      tk.thieu.push(slug);
      continue;
    }
    const ten = `${slug}-bia-16-9.png`;
    const co = (await payload.find({ collection: "media", where: { filename: { equals: ten } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
    const media =
      co ??
      ((await payload.create({
        collection: "media",
        data: { alt: "Sơ đồ 6 bước lắp đặt màn hình LED" } as never,
        file: (() => {
          const data = readFileSync(path.resolve(THU_MUC, `${slug}.png`));
          return { data, mimetype: "image/png", name: ten, size: data.length };
        })(),
        req,
        overrideAccess: true,
        context: { heThong: true },
      })) as unknown as { id: number });
    const mid = Number(media.id);
    const cu = Number(typeof bai.anhDaiDien === "object" && bai.anhDaiDien !== null ? (bai.anhDaiDien as { id: unknown }).id : bai.anhDaiDien);
    if (cu === mid) {
      tk.daCo++;
      continue;
    }
    await payload.update({ collection: "bai-viet", id: bai.id, data: { anhDaiDien: mid, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    tk.gan++;
  }
  payload.logger.info(`anh_bia_tin_16_9: gắn ${tk.gan}, đã có ${tk.daCo}, thiếu ${tk.thieu.length}${tk.thieu.length ? ` (${tk.thieu.join(", ")})` : ""}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Bài viết → Ảnh đại diện).
}
