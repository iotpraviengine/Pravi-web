/**
 * Vòng đời URL đầu-cuối (Phase 2 checkpoint): REST Payload thật + proxy thật, qua Caddy.
 *   npx playwright test tests/e2e/vong-doi-url.spec.ts --project=may-tinh
 * Tài khoản thử đọc từ .env.local (FIXTURE_ADMIN_*, FIXTURE_BIEN_TAP_*), không in ra.
 */
import { createHash } from "node:crypto";

import { expect, test } from "@playwright/test";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const GOC = "http://localhost:8080";
const MA_NOI_BO = createHash("sha256").update(`noi-bo:${process.env.PAYLOAD_SECRET ?? ""}`).digest("hex").slice(0, 32);

async function dangNhap(email?: string, password?: string): Promise<string> {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  expect(r.status, "đăng nhập").toBe(200);
  return (await r.json()).token as string;
}

const api = (token: string) => async (method: string, path: string, body?: unknown) => {
  const r = await fetch(`${GOC}/api${path}`, {
    method,
    headers: { "content-type": "application/json", Authorization: `JWT ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  // JSON của REST trong test: đọc trường tùy ý, không gõ kiểu cho từng bộ sưu tập.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { status: r.status, json: (await r.json().catch(() => null)) as Record<string, any> };
};

/** Gọi một URL qua proxy, buộc proxy làm mới bản chụp bảng URL trước. */
async function goi(url: string) {
  const r = await fetch(GOC + url, { redirect: "manual", headers: { "x-noi-bo-lam-moi": MA_NOI_BO } });
  const loc = r.headers.get("location");
  return { ma: r.status, den: loc ? new URL(loc, GOC).pathname : undefined };
}

test.describe.configure({ mode: "serial" });

test("đổi slug, đề nghị gỡ, duyệt gỡ, khôi phục — đúng một bước và đúng quyền", async () => {
  test.skip(!process.env.FIXTURE_ADMIN_EMAIL || !process.env.FIXTURE_BIEN_TAP_EMAIL, "Chưa có tài khoản thử trong .env.local");
  const qt = api(await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD));
  const bt = api(await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD));
  const duoi = Date.now().toString(36);
  const a = `vd-a-${duoi}`, b = `vd-b-${duoi}`;

  // 1. Biên tập viên tạo và xuất bản → URL sống
  const tao = await bt("POST", "/cong-thu", { tieuDe: "Trang vòng đời", slug: a, _status: "published" });
  expect(tao.status, JSON.stringify(tao.json)).toBe(201);
  const id = tao.json.doc.id;
  expect(await goi(`/${a}/`)).toEqual({ ma: 200, den: undefined });

  // 2. Biên tập viên đổi slug → 301 một bước
  expect((await bt("PATCH", `/cong-thu/${id}`, { slug: b, _status: "published" })).status).toBe(200);
  expect(await goi(`/${a}/`)).toEqual({ ma: 301, den: `/${b}/` });
  expect(await goi(`/${b}/`)).toEqual({ ma: 200, den: undefined });

  // 3. Đổi ngược về a → a 200, b 301 → a
  expect((await bt("PATCH", `/cong-thu/${id}`, { slug: a, _status: "published" })).status).toBe(200);
  expect(await goi(`/${a}/`)).toEqual({ ma: 200, den: undefined });
  expect(await goi(`/${b}/`)).toEqual({ ma: 301, den: `/${a}/` });

  // 4. Lưu nháp với slug khác KHÔNG đổi URL công khai
  expect((await bt("PATCH", `/cong-thu/${id}?draft=true`, { slug: `nhap-${duoi}` })).status).toBe(200);
  expect(await goi(`/${a}/`)).toEqual({ ma: 200, den: undefined });

  // 5. Biên tập viên đưa trang đã xuất bản vào thùng rác → bị chặn, trang vẫn sống
  const thungRacBT = await bt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() });
  expect(thungRacBT.status, "biên tập viên không được gỡ trang đã xuất bản").toBe(403);
  expect(await goi(`/${a}/`)).toEqual({ ma: 200, den: undefined });

  // 6. Biên tập viên đề nghị gỡ → trang vẫn sống. (Xuất bản sẽ áp cả bản nháp ở bước 4, nên gửi lại slug a.)
  expect((await bt("PATCH", `/cong-thu/${id}`, { slug: a, deNghiGo: { lyDo: "Sản phẩm ngừng bán", dichGoiY: "/trang-thu/" }, _status: "published" })).status).toBe(200);
  expect(await goi(`/${a}/`)).toEqual({ ma: 200, den: undefined });

  // 7. Quản trị viên duyệt gỡ thiếu đích → bị chặn
  expect((await qt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() })).status).toBe(400);

  // 8. Quản trị viên duyệt gỡ có đích → a và b đều 301 một bước tới đích
  expect((await qt("PATCH", `/cong-thu/${id}`, { dichKhiGo: "/trang-thu/", _status: "published" })).status).toBe(200);
  expect((await qt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
  expect(await goi(`/${a}/`)).toEqual({ ma: 301, den: "/trang-thu/" });
  expect(await goi(`/${b}/`)).toEqual({ ma: 301, den: "/trang-thu/" });

  // 9. Biên tập viên không xóa vĩnh viễn được
  expect((await bt("DELETE", `/cong-thu/${id}?trash=true`)).status).toBe(403);

  // 10. Khôi phục → a sống lại
  expect((await qt("PATCH", `/cong-thu/${id}?trash=true`, { deletedAt: null })).status).toBe(200);
  expect(await goi(`/${a}/`)).toEqual({ ma: 200, den: undefined });

  // 11. Nhật ký có đổi slug, đề nghị gỡ, duyệt gỡ
  const nk = await qt("GET", `/nhat-ky?where[doiTuong][equals]=cong-thu:${id}&limit=50`);
  const hd = new Set((nk.json.docs as { hanhDong: string }[]).map((d) => d.hanhDong));
  for (const h of ["doi-slug", "de-nghi-go", "duyet-go"]) expect(hd.has(h), h).toBe(true);
});

test("ghi đồng thời: nhiều người đổi slug cùng lúc vẫn đúng một bước, không mất URL", async () => {
  const qt = api(await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD));
  const bt = api(await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD));
  const duoi = Date.now().toString(36);
  const ids: number[] = [];
  for (let i = 0; i < 4; i++) ids.push((await qt("POST", "/cong-thu", { tieuDe: `Đồng thời ${i}`, slug: `dt-${i}-${duoi}`, _status: "published" })).json.doc.id);
  // Đổi slug song song: 4 trang khác nhau (hai vai) + 2 lần sửa cùng một trang
  const kq = await Promise.all([
    ...ids.map((id, i) => (i % 2 ? bt : qt)("PATCH", `/cong-thu/${id}`, { slug: `dt-moi-${i}-${duoi}`, _status: "published" })),
    qt("PATCH", `/cong-thu/${ids[0]}`, { slug: `dt-khac-${duoi}`, _status: "published" }),
  ]);
  for (const r of kq) expect([200, 400]).toContain(r.status); // không có 500 (khóa/đua)
  for (let i = 1; i < 4; i++) {
    expect(await goi(`/dt-${i}-${duoi}/`)).toEqual({ ma: 301, den: `/dt-moi-${i}-${duoi}/` });
    expect(await goi(`/dt-moi-${i}-${duoi}/`)).toEqual({ ma: 200, den: undefined });
  }
  // Trang 0: slug cuối cùng là một trong hai giá trị, URL đầu luôn 301 một bước tới slug cuối
  const t0 = (await qt("GET", `/cong-thu/${ids[0]}?draft=false`)).json;
  expect(await goi(`/${t0.slug}/`)).toEqual({ ma: 200, den: undefined });
  expect(await goi(`/dt-0-${duoi}/`)).toEqual({ ma: 301, den: `/${t0.slug}/` });
});

test("biên tập viên không sửa được chuyển hướng; khách không đọc được nhật ký", async () => {
  const bt = api(await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD));
  expect((await bt("POST", "/chuyen-huong", { tu: "thu-quyen", den: "/trang-thu/", lyDo: "gop" })).status).toBe(403);
  expect((await fetch(`${GOC}/api/nhat-ky`)).status).toBe(403);
  expect((await fetch(`${GOC}/api/duong-dan`)).status).toBe(403);
});
