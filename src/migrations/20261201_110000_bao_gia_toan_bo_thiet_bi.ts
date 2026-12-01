import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 01/12 (Mạnh: "làm lần lượt tất cả đi" — áp mẫu cho các nhóm sản phẩm):
 * 1. "Thông số cho báo giá" cho mọi thiết bị có trong danh mục phần mềm báo giá: 94 sản phẩm NovaStar, PixelHue, DJPower
 *    (du-lieu/bao-gia/thiet-bi-toan-bo.json, scripts/thong-so-bao-gia-danh-muc.py — ghép mã đúng, kiểm hãng; bản ngắn theo báo giá
 *    Getfly khi có) + 2 nguồn G-Energy J300 (khối thông số gói FDE, danh mục chưa có mô tả). Chỉ ghi khi nhóm trường còn trống.
 * 2. "Dùng kèm" cho 41 màn BOE / LEDMAN có trong dữ liệu tính của phần mềm báo giá (du-lieu/bao-gia/dung-kem-man.json,
 *    scripts/dung-kem-man.py). Chỉ thay khi danh sách hiện tại còn đúng bản nhập từ WordPress (A10s Pro, A5s Plus, VX1000 Pro,
 *    nguồn 5V-40A) — đã chọn tay hoặc đã xóa thì giữ.
 * Chạy lại an toàn.
 */
type Tb = { slug: string; ma: string; ngan: string[]; dayDu: string[]; nguon: string };
type Dk = { slug: string; dungKem: string[] };
const CU = ["5v-40a-g-energy", "novastar-a10s-pro", "novastar-a5s-plus", "novastar-vx1000-pro"];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const tb = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/bao-gia/thiet-bi-toan-bo.json"), "utf8")) as Tb[];
  const dk = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/bao-gia/dung-kem-man.json"), "utf8")) as Dk[];
  const lay = async (slug: string) =>
    (await payload.find({ collection: "san-pham", where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true, select: { baoGia: true, dungKem: true } })).docs[0] as unknown as
      | { id: number; baoGia?: Record<string, string | null | undefined> | null; dungKem?: (number | { id: number })[] | null }
      | undefined;
  const ghi = async (id: number, data: Record<string, unknown>) =>
    payload.update({ collection: "san-pham", id, data: { ...data, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });

  const tk = { bg: 0, bgGiu: 0, dk: 0, dkGiu: 0, thieu: [] as string[] };
  for (const m of tb) {
    const sp = await lay(m.slug);
    if (!sp) {
      tk.thieu.push(m.slug);
      continue;
    }
    if (Object.values(sp.baoGia ?? {}).some((v) => typeof v === "string" && v.trim())) {
      tk.bgGiu++;
      continue;
    }
    await ghi(sp.id, { baoGia: { maBaoGia: m.ma, ngan: m.ngan.join("\n"), dayDu: m.dayDu.join("\n"), nguon: m.nguon } });
    tk.bg++;
  }

  const tatCa = [...new Set([...CU, ...dk.flatMap((x) => x.dungKem)])];
  const lq = (await payload.find({ collection: "san-pham", where: { slug: { in: tatCa } }, limit: tatCa.length, depth: 0, req, overrideAccess: true, select: { slug: true } })).docs as unknown as { id: number; slug: string }[];
  const idCua = (s: string) => lq.find((x) => x.slug === s)?.id;
  const cu = CU.map(idCua).filter((x): x is number => x !== undefined).sort((a, b) => a - b);
  for (const m of dk) {
    const sp = await lay(m.slug);
    if (!sp) {
      tk.thieu.push(m.slug);
      continue;
    }
    const hien = (sp.dungKem ?? []).map((x) => (typeof x === "object" ? x.id : x)).sort((a, b) => a - b);
    if (!cu.length || JSON.stringify(hien) !== JSON.stringify(cu)) {
      tk.dkGiu++;
      continue;
    }
    await ghi(sp.id, { dungKem: m.dungKem.map(idCua).filter((x): x is number => x !== undefined) });
    tk.dk++;
  }
  payload.logger.info(
    `bao_gia_toan_bo: thông số báo giá ghi ${tk.bg}, giữ ${tk.bgGiu}; dùng kèm ghi ${tk.dk}, giữ ${tk.dkGiu}; thiếu ${tk.thieu.length}${tk.thieu.length ? ` (${tk.thieu.join(", ")})` : ""}`,
  );
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (sản phẩm → Thông số cho báo giá, Dùng kèm với).
}
