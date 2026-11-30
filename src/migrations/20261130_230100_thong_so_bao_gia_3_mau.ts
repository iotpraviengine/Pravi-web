import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * Kế hoạch tuần 30/11–04/12, thứ Ba (Mạnh: "Làm 3 sản phẩm mẫu"): 3 sản phẩm mẫu NovaStar H2, cabin BOE BYH012V1 P1.25,
 * module BOE BTQ025 nhận
 * - "Thông số cho báo giá" (bản ngắn / đầy đủ) từ khối thông số tiếng Việt của phần mềm báo giá (du-lieu/bao-gia/thong-so.json,
 *   sinh bằng scripts/thong-so-bao-gia.py) — chỉ ghi khi nhóm trường còn trống;
 * - "Dùng kèm" theo thuật toán phần mềm báo giá (card thu, nguồn, bộ xử lý mà bộ tính chọn ở các cỡ màn hay gặp). Thay danh
 *   sách cũ (nhập từ WordPress, A10s Pro / A5s Plus / VX1000 Pro / nguồn 5V-40A cho cả màn cabinet đã có card trong cabinet)
 *   CHỈ khi danh sách hiện tại còn đúng bản cũ đó — đã chọn tay hoặc đã xóa trong CMS thì giữ.
 * Chạy lại an toàn.
 */
type Muc = { slug: string; ma: string; nguon: string; ngan: string[]; dayDu: string[]; dungKem: string[] };
const CU: Record<string, string[]> = {
  "novastar-h2": ["novastar-a10s-pro", "novastar-a5s-plus", "novastar-a8s", "novastar-a8s-n"],
  "cabin-led-boe-byh012v1-p1-25": ["novastar-a10s-pro", "novastar-a5s-plus", "novastar-vx1000-pro", "5v-40a-g-energy"],
  "module-led-boe-btq025": ["novastar-a10s-pro", "novastar-a5s-plus", "novastar-vx1000-pro", "5v-40a-g-energy"],
};

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/bao-gia/thong-so.json"), "utf8")) as Muc[];
  const tatCaSlug = [...new Set(ds.flatMap((m) => [...m.dungKem, ...(CU[m.slug] ?? [])]))];
  const spLq = (await payload.find({ collection: "san-pham", where: { slug: { in: tatCaSlug } }, limit: tatCaSlug.length, depth: 0, req, overrideAccess: true, select: { slug: true } })).docs as unknown as {
    id: number;
    slug: string;
  }[];
  const idCua = (s: string) => spLq.find((x) => x.slug === s)?.id;
  for (const m of ds) {
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: m.slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true, select: { baoGia: true, dungKem: true } })).docs[0] as unknown as
      | { id: number; baoGia?: Record<string, string | null | undefined> | null; dungKem?: (number | { id: number })[] | null }
      | undefined;
    if (!sp) {
      payload.logger.info(`thong_so_bao_gia: không có ${m.slug}, bỏ qua`);
      continue;
    }
    const data: Record<string, unknown> = {};
    const ghi: string[] = [];
    // Codex rà 30/11: chỉ ghi khi CẢ nhóm còn trống (đã sửa tay trường nào thì giữ cả nhóm).
    if (!Object.values(sp.baoGia ?? {}).some((v) => typeof v === "string" && v.trim())) {
      data.baoGia = { maBaoGia: m.ma, ngan: m.ngan.join("\n"), dayDu: m.dayDu.join("\n"), nguon: m.nguon };
      ghi.push(`thông số báo giá ${m.ngan.length}/${m.dayDu.length} dòng`);
    }
    const hien = (sp.dungKem ?? []).map((x) => (typeof x === "object" ? x.id : x)).sort((a, b) => a - b);
    const cu = (CU[m.slug] ?? []).map(idCua).filter((x): x is number => x !== undefined).sort((a, b) => a - b);
    // Chỉ thay khi còn ĐÚNG danh sách cũ (danh sách trống có thể là người quản trị cố ý xóa để ẩn mục — giữ nguyên).
    if (cu.length && JSON.stringify(hien) === JSON.stringify(cu)) {
      const moi = m.dungKem.map(idCua).filter((x): x is number => x !== undefined);
      data.dungKem = moi;
      ghi.push(`dùng kèm ${moi.length}/${m.dungKem.length}`);
    }
    if (ghi.length) await payload.update({ collection: "san-pham", id: sp.id, data: { ...data, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    payload.logger.info(`thong_so_bao_gia ${m.slug}: ${ghi.length ? ghi.join(", ") : "đã có hoặc đã sửa tay, giữ nguyên"}`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (sản phẩm → Thông số cho báo giá, Dùng kèm với).
}
