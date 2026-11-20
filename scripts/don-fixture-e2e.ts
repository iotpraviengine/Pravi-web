/**
 * Đưa vào THÙNG RÁC (xóa mềm, khôi phục được) các fixture e2e còn sót trên DB THỬ của máy — sinh ra khi bước dọn của test
 * dùng PATCH `?draft=true` (Payload chỉ ghi phiên bản, bản chính không nhận `deletedAt` — Codex P5-16 lượt 3), hoặc test
 * không dọn (tài liệu "Căn cứ thử", "Ngoài hãng" — Fable S-07).
 *   npx payload run scripts/don-fixture-e2e.ts
 * Chỉ chạm bản ghi KHÔNG có wpId (không phải dữ liệu nhập) và slug/tên đúng mẫu fixture.
 */
import config from "@payload-config";
import { getPayload } from "payload";

if (process.env.SITE_ENV === "chinh") {
  console.error("Không chạy trên môi trường chính.");
  process.exit(2);
}
const payload = await getPayload({ config });
const MAU: { collection: "san-pham" | "bai-viet" | "tai-lieu"; truong: "slug" | "ten"; dau: string }[] = [
  { collection: "san-pham", truong: "slug", dau: "thu-p3-" },
  { collection: "bai-viet", truong: "slug", dau: "e2e-tac-gia-" },
  { collection: "tai-lieu", truong: "ten", dau: "Căn cứ thử " },
  { collection: "tai-lieu", truong: "ten", dau: "Ngoài hãng " },
];
let tong = 0;
for (const { collection, truong, dau } of MAU) {
  const where = collection === "tai-lieu" ? { [truong]: { like: dau } } : { and: [{ [truong]: { like: dau } }, { wpId: { exists: false } }] };
  const r = await payload.find({ collection, where: where as never, limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { [truong]: true } as never });
  let n = 0;
  for (const d of r.docs as unknown as Record<string, string | number>[]) {
    if (!String(d[truong]).startsWith(dau)) continue;
    // Fixture sản phẩm có thể mang thông số thiếu nguồn (cố ý, để test chặn) → bỏ thông số khi vào thùng rác, như bước dọn của test.
    const data = collection === "san-pham" ? { thongSo: [], deletedAt: new Date().toISOString() } : { deletedAt: new Date().toISOString() };
    try {
      await payload.update({ collection, id: d.id, data: data as never, overrideAccess: true, draft: false });
      n++;
    } catch (e) {
      console.error(`  ! ${collection} ${d.id}: ${(e as Error).message.slice(0, 120)}`);
    }
  }
  tong += n;
  console.log(`${collection} "${dau}": ${n} fixture vào thùng rác`);
}
console.log(`Xong: ${tong}.`);
process.exit(0);
