import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh: "Làm 10 hãng" theo mẫu NovaStar đã duyệt): ảnh danh sách = ảnh cam SKV (ảnh tổng hợp nền trắng, tên model cam,
 * thông số, logo hãng) cho sản phẩm của 10 hãng còn lại. Chính file gốc đã có trong thư viện ảnh của sản phẩm, tìm bằng
 * scripts/anh-cam-skv.py, tên model trên ảnh đã đối chiếu bằng mắt (233/233). Cách làm giống 190000_anh_cam_novastar:
 * media tìm theo đường dẫn gốc WordPress, chỉ ghi khi sản phẩm chưa có ảnh danh sách, chạy lại an toàn.
 */
const HANG = ["pixelhue", "boe", "ledman", "djpower", "muxwave", "gloshine", "yellow-river", "magnimage", "filmbase", "g-energy"];
type Muc = { slug: string; ten: string; anh: string };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const hang of HANG) {
    const ds = JSON.parse(readFileSync(path.resolve(`src/migrations/du-lieu/anh-cam/${hang}.json`), "utf8")) as Muc[];
    const tk = { gan: 0, daCo: 0, thieu: [] as string[] };
    for (const m of ds) {
      const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: m.slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true, select: { anhDanhSach: true } })).docs[0] as unknown as
        | { id: number; anhDanhSach?: unknown }
        | undefined;
      const media = (await payload.find({ collection: "media", where: { duongDanCu: { equals: m.anh } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
      if (!sp || !media) {
        tk.thieu.push(m.slug);
        continue;
      }
      if (sp.anhDanhSach) {
        tk.daCo++;
        continue;
      }
      await payload.update({ collection: "san-pham", id: sp.id, data: { anhDanhSach: media.id, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
      tk.gan++;
    }
    payload.logger.info(`anh_cam ${hang}: gắn ${tk.gan}, đã có ${tk.daCo}, thiếu ${tk.thieu.length}${tk.thieu.length ? ` (${tk.thieu.join(", ")})` : ""}`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (sản phẩm → thanh bên → Ảnh danh sách).
}
