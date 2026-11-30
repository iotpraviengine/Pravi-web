import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh: "Thêm trường"): 8 ảnh NovaStar công bố trên trang giới thiệu chính thức (novastar-led.cn — sự kiện, đội ngũ,
 * danh hiệu) cho "Ảnh giới thiệu hãng". Tệp gốc tải từ trang hãng, lưu trong du-lieu/anh-gioi-thieu/novastar (ds.json: tệp,
 * chú thích, trang nguồn). Hãng không đăng ảnh tòa nhà trụ sở nên không có ảnh trụ sở. Chỉ ghi khi trường còn trống.
 */
type Muc = { tep: string; chuThich: string; nguonUrl: string };
const THU_MUC = "src/migrations/du-lieu/anh-gioi-thieu/novastar";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve(THU_MUC, "ds.json"), "utf8")) as Muc[];
  const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "novastar" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; anhGioiThieu?: unknown[] | null }
    | undefined;
  if (!th || (th.anhGioiThieu ?? []).length) {
    payload.logger.info("anh_gioi_thieu_novastar: không có hãng hoặc đã có ảnh, bỏ qua");
    return;
  }
  const hang: { anh: number; chuThich: string; nguonUrl: string }[] = [];
  for (const m of ds) {
    const ten = `novastar-gioi-thieu-${m.tep}`;
    const co = (await payload.find({ collection: "media", where: { filename: { equals: ten } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
    const media =
      co ??
      ((await payload.create({
        collection: "media",
        data: { alt: `${m.chuThich} (ảnh: NovaStar)` } as never,
        file: (() => {
          const data = readFileSync(path.resolve(THU_MUC, m.tep));
          return { data, mimetype: m.tep.endsWith(".png") ? "image/png" : "image/jpeg", name: ten, size: data.length };
        })(),
        req,
        overrideAccess: true,
        context: { heThong: true },
      })) as unknown as { id: number });
    hang.push({ anh: Number(media.id), chuThich: m.chuThich, nguonUrl: m.nguonUrl });
  }
  await payload.update({ collection: "thuong-hieu", id: th.id, data: { anhGioiThieu: hang } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info(`anh_gioi_thieu_novastar: ${hang.length} ảnh`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Thương hiệu → NovaStar → Ảnh giới thiệu hãng).
}
