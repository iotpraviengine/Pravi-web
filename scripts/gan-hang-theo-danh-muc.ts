/**
 * Gán hãng cho sản phẩm "Chưa rõ hãng" theo nhóm hãng (danh mục hãng WordPress) mà sản phẩm đang thuộc — 21/11, để sản phẩm
 * hãng chính (NovaStar, PixelHue, BOE…) lên đầu danh sách và trang sản phẩm hiện đúng hãng. Chỉ sửa sản phẩm đang "Chưa rõ
 * hãng" và thuộc ĐÚNG MỘT nhóm hãng có thương hiệu cùng slug (boe-mled → boe). Ghi qua Payload (có phiên bản, hook).
 *   npx tsx scripts/gan-hang-theo-danh-muc.ts            (chạy thử: in danh sách)
 *   npx tsx scripts/gan-hang-theo-danh-muc.ts --ghi
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const { getPayload } = await import("payload");
const config = (await import("../src/payload.config")).default;
const payload = await getPayload({ config });
const ghi = process.argv.includes("--ghi");

const th = (await payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { slug: true } })).docs as unknown as { id: number; slug: string }[];
const thTheoSlug = new Map(th.map((t) => [t.slug, t.id]));
const chuaRo = thTheoSlug.get("chua-ro-hang");
const nhomHang = (await payload.find({ collection: "nhom-san-pham", where: { loaiNhom: { equals: "hang" } }, limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { slug: true } })).docs as unknown as { id: number; slug: string }[];
const hangCuaNhom = new Map(nhomHang.map((n) => [n.id, thTheoSlug.get(n.slug) ?? thTheoSlug.get(n.slug.replace(/-mled$/, ""))]).filter((x): x is [number, number] => x[1] !== undefined));

const sp = (await payload.find({ collection: "san-pham", where: { thuongHieu: { equals: chuaRo } }, limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { ten: true, nhom: true, _status: true } })).docs as unknown as { id: number; ten: string; nhom?: number[]; _status?: string }[];
let so = 0;
for (const s of sp) {
  const hang = [...new Set((s.nhom ?? []).map((id) => hangCuaNhom.get(Number(id))).filter((x): x is number => x !== undefined))];
  if (hang.length !== 1) continue;
  so++;
  const ten = th.find((t) => t.id === hang[0])!.slug;
  if (!ghi) {
    console.log(`${s.id}\t${ten}\t${s.ten}`);
    continue;
  }
  try {
    await payload.update({ collection: "san-pham", id: s.id, data: { thuongHieu: hang[0], ...(s._status === "published" ? { _status: "published" } : {}) } as never, overrideAccess: true, context: { heThong: true } });
  } catch (e) {
    console.error(`  ✗ ${s.id} ${s.ten}: ${(e as Error).message.slice(0, 160)}`);
    so--;
  }
}
console.log(`${ghi ? "Đã gán" : "Sẽ gán"} hãng cho ${so}/${sp.length} sản phẩm "Chưa rõ hãng".`);
process.exit(0);
