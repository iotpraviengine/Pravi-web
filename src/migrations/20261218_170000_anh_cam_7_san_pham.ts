import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 18/12 (Mạnh: "Làm ảnh sản phẩm lệch mẫu", duyệt 7 ảnh: "Đưa lên moi"): 7 sản phẩm chưa có ảnh cam SKV theo form thống nhất.
 * Ảnh dựng lại từ chính ảnh của sản phẩm (tách thiết bị khỏi banner cũ; GOB lấy cảnh màn trong bộ ảnh của nó), thông số chỉ
 * lấy từ CSDL hoặc từ chữ in trên ảnh SKV cũ. Tệp ở du-lieu/anh-cam/khung-18-12/<slug>.png.
 * Mỗi sản phẩm: tạo media (nếu chưa có theo tên tệp), đặt lên ĐẦU trường "anh" (ảnh cũ giữ nguyên phía sau), gắn làm
 * "Ảnh danh sách" khi trường còn trống. Chạy lại an toàn.
 */
const THU_MUC = "src/migrations/du-lieu/anh-cam/khung-18-12";
const SLUG = [
  "den-chieu-logo-15w",
  "den-chieu-logo-25w-indoor",
  "den-chieu-logo-35w-indoor",
  "den-chieu-logo-50w-indoor",
  "den-chieu-logo-50w-outdoor",
  "den-chieu-logo-100w-outdoor",
  "man-hinh-led-gob",
];

const idCua = (x: unknown): number => Number(typeof x === "object" && x !== null ? (x as { id: unknown }).id : x);

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const tk = { daGan: 0, daCo: 0, thieu: [] as string[] };
  for (const slug of SLUG) {
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true })).docs[0] as unknown as
      | { id: number; ten: string; anh?: unknown[] | null; anhDanhSach?: unknown }
      | undefined;
    if (!sp) {
      tk.thieu.push(slug);
      continue;
    }
    const ten = `${slug}-khung-cam.png`;
    const co = (await payload.find({ collection: "media", where: { filename: { equals: ten } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
    const media =
      co ??
      ((await payload.create({
        collection: "media",
        data: { alt: `${sp.ten}: ảnh thông số SKV` } as never,
        file: (() => {
          const data = readFileSync(path.resolve(THU_MUC, `${slug}.png`));
          return { data, mimetype: "image/png", name: ten, size: data.length };
        })(),
        req,
        overrideAccess: true,
        context: { heThong: true },
      })) as unknown as { id: number });
    const mid = Number(media.id);
    const anhCu = (sp.anh ?? []).map(idCua);
    if (anhCu[0] === mid && sp.anhDanhSach) {
      tk.daCo++;
      continue;
    }
    const anh = [mid, ...anhCu.filter((x) => x !== mid)];
    const data: Record<string, unknown> = { anh, _status: "published" };
    if (!sp.anhDanhSach) data.anhDanhSach = mid;
    await payload.update({ collection: "san-pham", id: sp.id, data: data as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    tk.daGan++;
  }
  payload.logger.info(`anh_cam_7_san_pham: gắn ${tk.daGan}, đã có ${tk.daCo}, thiếu ${tk.thieu.length}${tk.thieu.length ? ` (${tk.thieu.join(", ")})` : ""}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (sản phẩm → Ảnh / Ảnh danh sách).
}
