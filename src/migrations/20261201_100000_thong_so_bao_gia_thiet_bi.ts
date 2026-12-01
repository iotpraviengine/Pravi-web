import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 01/12 (Mạnh: "thông số làm cho báo giá chưa đúng", gửi bản xuất báo giá Getfly): với THIẾT BỊ, "Thông số cho báo giá" theo
 * đúng cách báo giá thật ghi — các dòng "- …" của danh mục phần mềm báo giá SKV (bản đầy đủ) và mô tả 3 dòng kinh doanh đã dùng
 * trong báo giá Getfly (bản ngắn). Dữ liệu: du-lieu/bao-gia/thiet-bi.json (scripts/thong-so-bao-gia-danh-muc.py).
 * Khối "Nhãn: giá trị" của gói FDE chỉ đúng cho màn hình LED (bộ Tính màn LED) — H2 trước đây lấy từ khối FDE ghi theo một
 * báo giá cụ thể (khả năng tải 13 triệu điểm ảnh của cấu hình card báo giá đó), nay thay.
 * Chỉ ghi khi nhóm trường còn trống hoặc còn đúng bản FDE cũ (du-lieu/bao-gia/thong-so.json); đã sửa tay thì giữ. Chạy lại an toàn.
 */
type Muc = { ma: string; ngan: string[]; dayDu: string[]; nguon: string };
const SLUG: Record<string, string> = { H2: "novastar-h2", "CVT10-S": "novastar-cvt10" };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/bao-gia/thiet-bi.json"), "utf8")) as Muc[];
  const cu = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/bao-gia/thong-so.json"), "utf8")) as { slug: string; dayDu: string[] }[];
  for (const m of ds) {
    const slug = SLUG[m.ma];
    if (!slug) continue;
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true, select: { baoGia: true } })).docs[0] as unknown as
      | { id: number; baoGia?: Record<string, string | null | undefined> | null }
      | undefined;
    if (!sp) {
      payload.logger.info(`thong_so_bao_gia_thiet_bi: không có ${slug}`);
      continue;
    }
    const trong = !Object.values(sp.baoGia ?? {}).some((v) => typeof v === "string" && v.trim());
    const banCu = cu.find((x) => x.slug === slug)?.dayDu.join("\n");
    const conBanCu = banCu !== undefined && (sp.baoGia?.dayDu ?? "").trim() === banCu.trim();
    if (!trong && !conBanCu) {
      payload.logger.info(`thong_so_bao_gia_thiet_bi ${slug}: đã sửa tay, giữ nguyên`);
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
    payload.logger.info(`thong_so_bao_gia_thiet_bi ${slug}: ${m.ngan.length}/${m.dayDu.length} dòng`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (sản phẩm → Thông số cho báo giá).
}
