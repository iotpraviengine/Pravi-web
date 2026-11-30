import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 — sản phẩm tiêu biểu cho 10 hãng, Mạnh duyệt danh sách này ("Duyệt danh sách"), cùng tiêu chí mẫu NovaStar: đủ các dòng chính của
 * hãng, model đời mới, đã có ảnh danh sách (ảnh cam SKV). Không gọi là "bán chạy". Hãng ≤ 8 sản phẩm thì lấy hết.
 * Thứ tự = thứ tự hiện trên trang (4 ô đầu hiện trên điện thoại). Chỉ ghi khi trường còn trống (đã chọn tay trong CMS thì giữ).
 */
const DS: Record<string, string[]> = {
  pixelhue: ["pixelhue-p20", "pixelhue-p10", "pixelhue-p80", "pixelhue-q8", "pixelhue-u5-pro", "pixelhue-u5", "pixelhue-f8", "pixelhue-go-4k"],
  boe: [
    "cabin-led-cob-boe-mled-byh-ultra-p0-9",
    "cabin-led-cob-boe-mled-byh-pro-p0-9",
    "boe-byh012-ultra-p1-25",
    "boe-byh012-pro-p1-25",
    "cabin-led-boe-byh012v1-p1-25",
    "boe-byh015v1-p1-5",
    "boe-cob-flexible-p1-25",
    "module-led-boe-bts040-outdoor",
  ],
  ledman: [
    "cabin-led-cob-ledman-m0-6-indoor",
    "cabin-led-cob-ledman-m1-2-indoor",
    "cabin-led-cob-ledman-qf1-2-indoor",
    "cabin-led-ledman-ds-p1-2-indoor",
    "cabin-led-ledman-kcii-p1-5-indoor",
    "cabin-led-ledman-x19-indoor",
    "cabin-led-ledman-x39-indoor",
    "module-led-ledman-kcii-p1-5-indoor",
  ],
  djpower: [
    "may-phun-khoi-dung-djpower-dsk-3000vst",
    "djpower-h-x4-dmx",
    "djpower-h-sw3000",
    "djpower-dfz-4000c",
    "djpower-hf-210s",
    "djpower-d-v3",
    "djpower-h-sip7",
    "djpower-h-k1",
  ],
  muxwave: ["man-hinh-led-muxwave-m3-pro", "man-hinh-led-muxwave-m6-pro", "muxwave-m3", "muxwave-a3", "muxwave-f3", "muxwave-p2-poster-led", "man-hinh-led-muxwave-s3", "man-hinh-led-muxwave-s10"],
  "yellow-river": [
    "moving-head-spot-profile-yellowriver-yr-800q",
    "moving-head-beam-420w-yellowriver-yr-421b",
    "moving-head-beam-450w-outdoor-yellow-river-yr-ip450b",
    "moving-head-beam-yellowriver-yr-m1519qa",
    "yellow-river-yr-ip6007q",
    "den-monster-beam-8x10w-4in1-rgbw-i-yr-b1008qa",
    "den-par-led-18x10w-yr-n18z-4in1-rgbw-zoom",
    "ban-dieu-khien-anh-sang-yellowriver-yr-380",
  ],
};
// Hãng ít sản phẩm: lấy hết, theo thứ tự trong du-lieu/anh-cam/<hãng>.json.
const LAY_HET = ["gloshine", "magnimage", "filmbase", "g-energy"];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const { readFileSync } = await import("node:fs");
  const path = await import("node:path");
  for (const h of LAY_HET) DS[h] = (JSON.parse(readFileSync(path.resolve(`src/migrations/du-lieu/anh-cam/${h}.json`), "utf8")) as { slug: string }[]).map((x) => x.slug).slice(0, 8);
  for (const [hang, slugs] of Object.entries(DS)) {
    const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: hang } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
      | { id: number; sanPhamTieuBieu?: unknown[] | null }
      | undefined;
    if (!th || (th.sanPhamTieuBieu ?? []).length) {
      payload.logger.info(`tieu_bieu ${hang}: không có hãng hoặc đã có danh sách, bỏ qua`);
      continue;
    }
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { in: slugs } }, limit: slugs.length, depth: 0, req, overrideAccess: true, select: { slug: true } })).docs as unknown as { id: number; slug: string }[];
    const ids = slugs.map((s) => sp.find((x) => x.slug === s)?.id).filter((x): x is number => x !== undefined);
    await payload.update({ collection: "thuong-hieu", id: th.id, data: { sanPhamTieuBieu: ids } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    payload.logger.info(`tieu_bieu ${hang}: ${ids.length}/${slugs.length} sản phẩm`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Thương hiệu → Sản phẩm tiêu biểu).
}
