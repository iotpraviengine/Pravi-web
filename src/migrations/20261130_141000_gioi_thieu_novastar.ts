import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh): "khôi phục phần giới thiệu hãng đầy đủ có thể mở đọc". Nội dung lấy nguyên văn từ trang WordPress
 * skv.lighting/novastar/ (mục "Giới thiệu về Novastar" đến hết "Giải pháp màn hình LED của NovaStar ứng dụng những đâu"),
 * chỉ sửa cách viết tên hãng thành "NovaStar" (chốt 29/11). KHÔNG chép mục "SKV Lighting – Đại lý ủy quyền…" (gọi SKV là đại lý
 * ủy quyền, lệch chữ "Official Partner" trên giấy) — chờ Mạnh quyết. Chỉ ghi khi trường còn trống. Chạy lại an toàn.
 */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const html = readFileSync(path.resolve("src/migrations/du-lieu/gioi-thieu-hang/novastar.html"), "utf8").trim();
  const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "novastar" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; gioiThieuDayDu?: string | null }
    | undefined;
  if (!th || th.gioiThieuDayDu?.trim()) {
    payload.logger.info("gioi_thieu_novastar: không có hãng hoặc đã có nội dung, bỏ qua");
    return;
  }
  await payload.update({ collection: "thuong-hieu", id: th.id, data: { gioiThieuDayDu: html } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info(`gioi_thieu_novastar: ghi ${html.length} ký tự`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS.
}
