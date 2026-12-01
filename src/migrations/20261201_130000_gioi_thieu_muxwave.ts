import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 01/12: giới thiệu MUXWAVE theo trang chính thức muxwave.com (30/11 không truy cập được; 01/12 tải được trang chủ, /about/, bài
 * chứng nhận). Dữ liệu du-lieu/trang-hang/muxwave/ (nguon.md ghi trang nguồn từng ý; không có mốc năm vì trang không ghi năm).
 * Mô tả ngắn chỉ thay khi còn đúng câu cũ; "Tìm hiểu thêm" chỉ ghi khi trống. Không thêm ảnh. Chạy lại an toàn.
 */
const CU = "Màn hình LED trong suốt, poster LED cho showroom và mặt tiền kính.";
const GOC = "src/migrations/du-lieu/trang-hang/muxwave";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "muxwave" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; gioiThieu?: string | null; gioiThieuDayDu?: string | null }
    | undefined;
  if (!th) return;
  const data: Record<string, unknown> = {};
  if ((th.gioiThieu ?? "").trim() === CU) data.gioiThieu = readFileSync(path.resolve(GOC, "mo-ta-ngan.txt"), "utf8").trim();
  if (!(th.gioiThieuDayDu ?? "").trim()) data.gioiThieuDayDu = readFileSync(path.resolve(GOC, "gioi-thieu.html"), "utf8").trim();
  if (Object.keys(data).length) await payload.update({ collection: "thuong-hieu", id: th.id, data: data as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info(`gioi_thieu_muxwave: ${Object.keys(data).join(", ") || "đã có, giữ nguyên"}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS.
}
