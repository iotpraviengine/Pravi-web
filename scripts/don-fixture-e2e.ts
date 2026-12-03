/**
 * Phát hiện và đưa vào THÙNG RÁC (xóa mềm, khôi phục được) các fixture e2e còn sót trên DB THỬ của máy.
 *   npx payload run scripts/don-fixture-e2e.ts -- --chi-dem   → chỉ liệt kê, không ghi; mã thoát 1 nếu còn sót
 *   npx payload run scripts/don-fixture-e2e.ts                → đưa các bản còn sót vào thùng rác
 *
 * Vì sao cần: bước dọn `test.afterAll` của Playwright KHÔNG bảo đảm chạy khi tiến trình bị kill (Ctrl+C hai lần, đóng
 * terminal, hết thời gian của trình chạy, máy tắt). Lượt bị kill để lại sản phẩm thử còn xuất bản ở đầu /san-pham/ (rà 03/12).
 * Nguồn sót khác: bước dọn dùng PATCH `?draft=true` (Payload chỉ ghi phiên bản — Codex P5-16 lượt 3), test không dọn
 * ("Căn cứ thử", "Ngoài hãng" — Fable S-07). Chạy `--chi-dem` sau mỗi lượt e2e, và trước khi chụp/duyệt giao diện.
 *
 * Chỉ chạm bản ghi KHÔNG có wpId (không phải dữ liệu nhập) và slug/tên/email đúng mẫu fixture của tests/e2e.
 * Bản đã trong thùng rác không được đếm. Đọc theo bản nháp mới nhất (draft: true) như trang quản trị: bản chỉ bị đặt deleted_at
 * ở bảng chính bằng SQL mà phiên bản mới nhất chưa có thì vẫn bị tính là sót (gặp 03/12: id 961, 971). Tài khoản thử chỉ báo.
 */
import config from "@payload-config";
import { getPayload } from "payload";

if (process.env.SITE_ENV === "chinh") {
  console.error("Không chạy trên môi trường chính.");
  process.exit(2);
}
const CHI_DEM = process.argv.includes("--chi-dem");
const payload = await getPayload({ config });
// Gỡ trang ĐÃ XUẤT BẢN phải là quản trị viên (hook vongDoiUrl ghi chuyển hướng 301 + nhật ký) → mượn tài khoản quản trị đầu tiên.
const qt = (await payload.find({ collection: "nguoi-dung", where: { vaiTro: { equals: "quan-tri" } } as never, limit: 1, depth: 0, overrideAccess: true, sort: "id" })).docs[0];

type Bo = "san-pham" | "bai-viet" | "tai-lieu" | "cong-trinh";
// Mẫu lấy từ tests/e2e (đổi test thì sửa ở đây): nguồn ghi bên phải.
const MAU: { collection: Bo; truong: "slug" | "ten"; dau: string; wpId: boolean }[] = [
  { collection: "san-pham", truong: "slug", dau: "e2e-sp-", wpId: true }, // quan-tri.spec.ts
  { collection: "san-pham", truong: "slug", dau: "bo-dieu-khien-thu-fable-", wpId: true }, // quan-tri.spec.ts (Bài đo Fable)
  { collection: "san-pham", truong: "slug", dau: "e2e-ai-song-", wpId: true }, // quyen-ai.spec.ts
  { collection: "san-pham", truong: "slug", dau: "sp-ai-", wpId: true }, // quyen-ai.spec.ts (tên "SP AI <đuôi>")
  { collection: "san-pham", truong: "slug", dau: "thu-p3-", wpId: true }, // ra-soat-codex-p3.spec.ts
  { collection: "cong-trinh", truong: "slug", dau: "e2e-ct-", wpId: true }, // quan-tri.spec.ts (ca 10)
  { collection: "bai-viet", truong: "slug", dau: "e2e-tac-gia-", wpId: true }, // bai-viet.spec.ts
  { collection: "tai-lieu", truong: "ten", dau: "Căn cứ thử ", wpId: false },
  { collection: "tai-lieu", truong: "ten", dau: "Ngoài hãng ", wpId: false },
];

let conSot = 0;
let daDon = 0;
for (const { collection, truong, dau, wpId } of MAU) {
  const theoTen = { [truong]: { like: dau } };
  const where = wpId ? { and: [theoTen, { wpId: { exists: false } }] } : theoTen;
  const r = await payload.find({ collection, where: where as never, limit: 0, pagination: false, depth: 0, overrideAccess: true, draft: true, select: { [truong]: true, _status: true } as never });
  const docs = (r.docs as unknown as Record<string, string | number>[]).filter((d) => String(d[truong]).startsWith(dau));
  if (!docs.length) continue;
  conSot += docs.length;
  console.log(`${collection} "${dau}*": còn ${docs.length} bản ngoài thùng rác`);
  for (const d of docs) console.log(`  id ${d.id}  ${d[truong]}  (${d._status ?? "—"})`);
  if (CHI_DEM) continue;
  for (const d of docs) {
    // Fixture sản phẩm có thể mang thông số thiếu nguồn (cố ý, để test chặn) → bỏ thông số; trang đã xuất bản cần đích gộp.
    const data =
      collection === "san-pham"
        ? { thongSo: [], cachGo: "gop", dichKhiGo: "/bo-xu-ly-hinh-anh/", deletedAt: new Date().toISOString() }
        : collection === "cong-trinh"
          ? { dichKhiGo: "/cong-trinh/", deletedAt: new Date().toISOString() }
          : { deletedAt: new Date().toISOString() };
    try {
      await payload.update({ collection, id: d.id, data: data as never, overrideAccess: true, draft: false, user: qt });
      daDon++;
    } catch (e) {
      console.error(`  ! ${collection} ${d.id}: ${(e as Error).message.slice(0, 160)}`);
    }
  }
}

// Tài khoản thử của quyen-ai.spec.ts: chỉ báo (xóa tài khoản là việc người duyệt quyết định).
const nd = await payload.find({ collection: "nguoi-dung", where: { email: { like: "@e2e.invalid" } } as never, limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { email: true } as never });
const tkThu = (nd.docs as unknown as { id: number; email: string }[]).filter((d) => d.email.endsWith("@e2e.invalid"));
if (tkThu.length) console.log(`nguoi-dung "*@e2e.invalid": còn ${tkThu.length} tài khoản thử (id ${tkThu.map((d) => d.id).join(", ")}) — không tự xóa`);

if (CHI_DEM) {
  console.log(conSot ? `KẾT QUẢ: còn ${conSot} fixture sót. Chạy lại không có --chi-dem để đưa vào thùng rác.` : "KẾT QUẢ: không còn fixture sót.");
  process.exit(conSot ? 1 : 0);
}
console.log(`Xong: ${daDon}/${conSot} fixture vào thùng rác.`);
process.exit(daDon === conSot ? 0 : 1);
