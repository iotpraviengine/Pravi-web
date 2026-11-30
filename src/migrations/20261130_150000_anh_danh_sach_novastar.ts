import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh: "Thêm trường ảnh"): ảnh danh sách cho sản phẩm NovaStar, tạo bằng scripts/anh-danh-sach.mjs — ảnh nền sáng
 * đầu tiên trong thư viện của chính sản phẩm (bỏ banner, ảnh có nền, bản vẽ), cắt sát thiết bị, tô trắng logo SKV ở góc, đặt
 * giữa khung 4:3 nền trắng 1200×900. Danh sách và nguồn: du-lieu/anh-danh-sach/novastar/ket-qua.json; sản phẩm "can-chinh-tay"
 * (không có ảnh nền sáng) để trống — lưới tự chọn như cũ. Chỉ ghi khi sản phẩm chưa có ảnh danh sách. Chạy lại an toàn.
 */
type Muc = { slug: string; ten: string; trangThai: string; nguon?: string };
const THU_MUC = "src/migrations/du-lieu/anh-danh-sach/novastar";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = (JSON.parse(readFileSync(path.resolve(THU_MUC, "ket-qua.json"), "utf8")) as Muc[]).filter((m) => m.trangThai === "da-tao");
  const tk = { gan: 0, boQua: 0 };
  for (const m of ds) {
    const tep = path.resolve(THU_MUC, `${m.slug}.webp`);
    if (!existsSync(tep)) {
      tk.boQua++;
      continue;
    }
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: m.slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true, select: { anhDanhSach: true } })).docs[0] as unknown as
      | { id: number; anhDanhSach?: unknown }
      | undefined;
    if (!sp || sp.anhDanhSach) {
      tk.boQua++;
      continue;
    }
    const ten = `${m.slug}.webp`; // Payload đặt tên tệp media theo tên tệp nguồn
    const co = (await payload.find({ collection: "media", where: { filename: { equals: ten } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
    const media =
      co ??
      ((await payload.create({
        collection: "media",
        data: { alt: `${m.ten}` } as never,
        filePath: tep,
        req,
        overrideAccess: true,
        context: { heThong: true },
      })) as unknown as { id: number });
    await payload.update({ collection: "san-pham", id: sp.id, data: { anhDanhSach: media.id, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    tk.gan++;
  }
  payload.logger.info(`anh_danh_sach_novastar: ${JSON.stringify(tk)}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: xóa ảnh danh sách trong CMS nếu cần (sản phẩm → thanh bên → Ảnh danh sách).
}
