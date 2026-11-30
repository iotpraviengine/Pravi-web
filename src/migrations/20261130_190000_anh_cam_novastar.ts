import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh: "ảnh sản phẩm phải theo 1 form, ảnh cam được làm bên SKV đã được thống nhất rồi thì đưa nó lên"): ảnh danh
 * sách của sản phẩm NovaStar = ảnh tổng hợp nền trắng, tên model cam, thông số, logo hãng do SKV làm — chính file gốc đã có
 * trong thư viện ảnh của sản phẩm (không tải tệp mới, không đổi thứ tự trường "anh"). Danh sách tìm bằng scripts/anh-cam-skv.py
 * (ảnh cam đầu tiên trong thư viện), tên model trên ảnh đã đối chiếu bằng mắt 85/85 (du-lieu/anh-cam/novastar.json).
 * Media tìm theo đường dẫn gốc WordPress. Chỉ ghi khi sản phẩm chưa có ảnh danh sách. Chạy lại an toàn.
 */
type Muc = { slug: string; ten: string; anh: string };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/anh-cam/novastar.json"), "utf8")) as Muc[];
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
  payload.logger.info(`anh_cam_novastar: gắn ${tk.gan}, đã có ${tk.daCo}, thiếu ${tk.thieu.length}${tk.thieu.length ? ` (${tk.thieu.join(", ")})` : ""}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (sản phẩm → thanh bên → Ảnh danh sách).
}
