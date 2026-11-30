import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh: "phần giới thiệu thì lấy được thông tin từ website của hãng đưa sang"): thay nội dung "Tìm hiểu thêm" (bản chép
 * trang WordPress cũ) bằng bản viết lại tiếng Việt theo trang giới thiệu chính thức của hãng — novastar-led.cn (公司介绍,
 * 公司历程, 荣誉资质) và novastar.tech (About Us), số liệu mới nhất hãng công bố (39 điểm dịch vụ, hơn 1.800 quyền sở hữu trí
 * tuệ, niêm yết 2/2024), mỗi ý có trong nguồn, không thêm câu tự khen. Chỉ ghi khi trường còn đúng bản WordPress cũ.
 */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const cu = readFileSync(path.resolve("src/migrations/du-lieu/gioi-thieu-hang/novastar.html"), "utf8").trim();
  const moi = readFileSync(path.resolve("src/migrations/du-lieu/gioi-thieu-hang/novastar-hang.html"), "utf8").trim();
  const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "novastar" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; gioiThieuDayDu?: string | null }
    | undefined;
  const hien = (th?.gioiThieuDayDu ?? "").trim();
  // So bỏ khoảng trắng (bộ làm sạch HTML có thể đổi xuống dòng).
  const gon = (s: string) => s.replace(/\s+/g, "");
  if (!th || (hien && gon(hien) !== gon(cu))) {
    payload.logger.info("gioi_thieu_hang_novastar: không có hãng hoặc nội dung đã sửa tay, bỏ qua");
    return;
  }
  await payload.update({ collection: "thuong-hieu", id: th.id, data: { gioiThieuDayDu: moi } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info("gioi_thieu_hang_novastar: đã thay nội dung Tìm hiểu thêm theo trang hãng");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS.
}
