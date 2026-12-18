import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 18/12 (Mạnh duyệt 13 ảnh: "Đưa lên moi"): ảnh bìa dự án đúng 16:9 kín khung. Mỗi ảnh cắt từ chính ảnh bìa của bài dự án
 * (riêng Megasound lấy ảnh khác trong bộ ảnh của dự án vì ảnh bìa có chữ chiếm nửa dưới). Tệp: du-lieu/anh-du-an-16-9/<slug bài>.jpg.
 * Mỗi dự án: tạo media (nếu chưa có theo tên tệp), gắn làm "Ảnh đại diện" của bài dự án và của công trình. Ảnh cũ vẫn ở thư viện.
 * Chạy lại an toàn.
 */
const THU_MUC = "src/migrations/du-lieu/anh-du-an-16-9";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve(THU_MUC, "ds.json"), "utf8")) as string[];
  const tk = { gan: 0, daCo: 0, thieu: [] as string[] };
  for (const slug of ds) {
    const bai = (await payload.find({ collection: "bai-viet", where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true })).docs[0] as unknown as
      | { id: number; tieuDe?: string; anhDaiDien?: unknown }
      | undefined;
    const ct = bai
      ? ((await payload.find({ collection: "cong-trinh", where: { baiViet: { equals: bai.id } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true })).docs[0] as unknown as
          | { id: number; ten?: string; anhDaiDien?: unknown }
          | undefined)
      : undefined;
    if (!bai || !ct) {
      tk.thieu.push(slug);
      continue;
    }
    const ten = `${slug}-bia-16-9.jpg`;
    const co = (await payload.find({ collection: "media", where: { filename: { equals: ten } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
    const media =
      co ??
      ((await payload.create({
        collection: "media",
        data: { alt: (ct.ten ?? bai.tieuDe ?? slug).trim() } as never,
        file: (() => {
          const data = readFileSync(path.resolve(THU_MUC, `${slug}.jpg`));
          return { data, mimetype: "image/jpeg", name: ten, size: data.length };
        })(),
        req,
        overrideAccess: true,
        context: { heThong: true },
      })) as unknown as { id: number });
    const mid = Number(media.id);
    const idCua = (x: unknown) => Number(typeof x === "object" && x !== null ? (x as { id: unknown }).id : x);
    let doi = false;
    if (idCua(bai.anhDaiDien) !== mid) {
      await payload.update({ collection: "bai-viet", id: bai.id, data: { anhDaiDien: mid, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
      doi = true;
    }
    if (idCua(ct.anhDaiDien) !== mid) {
      await payload.update({ collection: "cong-trinh", id: ct.id, data: { anhDaiDien: mid, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
      doi = true;
    }
    if (doi) tk.gan++;
    else tk.daCo++;
  }
  payload.logger.info(`anh_bia_du_an_16_9: gắn ${tk.gan}, đã có ${tk.daCo}, thiếu ${tk.thieu.length}${tk.thieu.length ? ` (${tk.thieu.join(", ")})` : ""}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Bài viết / Công trình → Ảnh đại diện).
}
