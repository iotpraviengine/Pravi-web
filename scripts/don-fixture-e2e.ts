/**
 * Đưa vào THÙNG RÁC (xóa mềm, khôi phục được) các fixture e2e còn sót trên DB THỬ của máy — sinh ra khi bước dọn của test
 * dùng PATCH `?draft=true` (Payload chỉ ghi phiên bản, bản chính không nhận `deletedAt` — Codex P5-16 lượt 3).
 *   npx payload run scripts/don-fixture-e2e.ts
 * Chỉ chạm bản ghi KHÔNG có wpId (không phải dữ liệu nhập) và slug đúng mẫu fixture.
 */
import config from "@payload-config";
import { getPayload } from "payload";

if (process.env.SITE_ENV === "chinh") {
  console.error("Không chạy trên môi trường chính.");
  process.exit(2);
}
const payload = await getPayload({ config });
const MAU: { collection: "san-pham" | "bai-viet"; slug: string }[] = [
  { collection: "san-pham", slug: "thu-p3-" },
  { collection: "bai-viet", slug: "e2e-tac-gia-" },
];
let tong = 0;
for (const { collection, slug } of MAU) {
  const r = await payload.find({
    collection,
    where: { and: [{ slug: { like: slug } }, { wpId: { exists: false } }] },
    limit: 0,
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { slug: true },
  });
  for (const d of r.docs as unknown as { id: number; slug: string }[]) {
    if (!d.slug.startsWith(slug)) continue;
    // Fixture sản phẩm có thể mang thông số thiếu nguồn (cố ý, để test chặn) → bỏ thông số khi vào thùng rác, như bước dọn của test.
    const data = collection === "san-pham" ? { thongSo: [], deletedAt: new Date().toISOString() } : { deletedAt: new Date().toISOString() };
    await payload.update({ collection, id: d.id, data: data as never, overrideAccess: true, draft: false });
    tong++;
  }
  console.log(`${collection}: ${r.docs.length} fixture vào thùng rác`);
}
console.log(`Xong: ${tong}.`);
process.exit(0);
