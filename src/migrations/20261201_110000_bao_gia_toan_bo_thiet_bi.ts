import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 01/12 (Mạnh: áp mẫu cho các nhóm sản phẩm): "Thông số cho báo giá" cho mọi thiết bị có trong danh mục phần mềm báo giá —
 * 94 sản phẩm NovaStar, PixelHue, DJPower (du-lieu/bao-gia/thiet-bi-toan-bo.json, scripts/thong-so-bao-gia-danh-muc.py: ghép mã
 * đúng như danh mục + kiểm hãng; bản ngắn = mô tả 3 dòng kinh doanh đã gửi trong báo giá Getfly, không có thì dòng loại thiết bị +
 * 2 dòng khóa giữ nguyên câu chữ danh mục) + 2 nguồn G-Energy J300 (khối thông số gói FDE; danh mục chưa có mô tả).
 * Đây là dữ liệu để CHÉP VÀO BÁO GIÁ, không phải bảng thông số đã đối chiếu (bảng thông số trên trang vẫn theo tài liệu hãng).
 * Chỉ ghi khi nhóm trường còn trống (đã sửa tay thì giữ). Chạy lại an toàn.
 * "Dùng kèm" cho màn theo thuật toán (du-lieu/bao-gia/dung-kem-man.json) KHÔNG ghi: bộ tính chọn cấu hình cho từng kích thước
 * màn (bộ xử lý đổi theo số cổng cần), không phải danh sách tương thích — chờ kỹ thuật duyệt.
 */
type Tb = { slug: string; ma: string; ngan: string[]; dayDu: string[]; nguon: string };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const tb = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/bao-gia/thiet-bi-toan-bo.json"), "utf8")) as Tb[];
  const tk = { ghi: 0, giu: 0, thieu: [] as string[] };
  for (const m of tb) {
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: m.slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true, select: { baoGia: true } })).docs[0] as unknown as
      | { id: number; baoGia?: Record<string, string | null | undefined> | null }
      | undefined;
    if (!sp) {
      tk.thieu.push(m.slug);
      continue;
    }
    if (Object.values(sp.baoGia ?? {}).some((v) => typeof v === "string" && v.trim())) {
      tk.giu++;
      continue;
    }
    await payload.update({
      collection: "san-pham",
      id: sp.id,
      data: { baoGia: { maBaoGia: m.ma, ngan: m.ngan.join("\n"), dayDu: m.dayDu.join("\n"), nguon: m.nguon }, _status: "published" } as never,
      depth: 0,
      req,
      overrideAccess: true,
      context: { nhapWordPress: true },
    });
    tk.ghi++;
  }
  payload.logger.info(`bao_gia_toan_bo: thông số báo giá ghi ${tk.ghi}, giữ ${tk.giu}; thiếu ${tk.thieu.length}${tk.thieu.length ? ` (${tk.thieu.join(", ")})` : ""}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (sản phẩm → Thông số cho báo giá).
}
