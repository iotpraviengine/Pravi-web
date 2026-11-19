/**
 * Tái hiện các phát hiện của lượt rà code Codex (19/11) trên hệ thống thật. Mỗi bài kiểm mô tả HÀNH VI ĐÚNG;
 * trước khi sửa, bài nào đỏ là lỗi được xác nhận. Sau khi sửa, giữ lại làm bài kiểm hồi quy.
 *   npx playwright test tests/e2e/ra-soat-codex.spec.ts --project=may-tinh
 */
import { createHash } from "node:crypto";

import { expect, test } from "@playwright/test";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const GOC = "http://localhost:8080";
const NEXT = "http://localhost:3000";
const MA = createHash("sha256").update(`noi-bo:${process.env.PAYLOAD_SECRET ?? ""}`).digest("hex").slice(0, 32);

async function dangNhap(email?: string, password?: string) {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  return (await r.json()).token as string;
}
const api = (token?: string) => async (method: string, p: string, body?: unknown) => {
  const r = await fetch(`${GOC}/api${p}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { Authorization: `JWT ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  // JSON của REST trong test: đọc trường tùy ý, không gõ kiểu cho từng bộ sưu tập.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { status: r.status, json: (await r.json().catch(() => null)) as Record<string, any> };
};
/** Làm mới bản chụp của proxy bằng một yêu cầu thẳng vào Next (không qua Caddy), rồi gọi URL qua Caddy. */
async function goi(url: string) {
  await fetch(`${NEXT}/`, { headers: { "x-noi-bo-lam-moi": MA } });
  const r = await fetch(GOC + url, { redirect: "manual" });
  const loc = r.headers.get("location");
  return { ma: r.status, den: loc ? new URL(loc, GOC).pathname : undefined };
}

let qt: ReturnType<typeof api>, bt: ReturnType<typeof api>;
const khach = api();
const duoi = Date.now().toString(36);

test.beforeAll(async () => {
  qt = api(await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD));
  bt = api(await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD));
});

async function taoTrang(slug: string) {
  const r = await qt("POST", "/cong-thu", { tieuDe: `Trang ${slug}`, slug, _status: "published" });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  return r.json.doc.id as number;
}

test("SKV-02: khách không đọc được bản trong thùng rác (kể cả ?trash=true)", async () => {
  const id = await taoTrang(`rs-tr-${duoi}`);
  await qt("PATCH", `/cong-thu/${id}`, { dichKhiGo: "/trang-thu/", _status: "published" });
  expect((await qt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
  const r = await khach("GET", `/cong-thu?trash=true&where[id][equals]=${id}`);
  expect(r.json?.docs?.length ?? 0, "khách thấy bản trong thùng rác").toBe(0);
});

test("SKV-03: biên tập viên không khôi phục được trang quản trị viên đã gỡ", async () => {
  const slug = `rs-kp-${duoi}`;
  const id = await taoTrang(slug);
  await qt("PATCH", `/cong-thu/${id}`, { dichKhiGo: "/trang-thu/", _status: "published" });
  await qt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() });
  const r = await bt("PATCH", `/cong-thu/${id}?trash=true`, { deletedAt: null });
  expect(r.status, "biên tập viên khôi phục được").toBe(403);
  expect(await goi(`/${slug}/`)).toEqual({ ma: 301, den: "/trang-thu/" });
});

test("SKV-04: không xóa vĩnh viễn bản chưa vào thùng rác", async () => {
  const r0 = await qt("POST", "/cong-thu", { tieuDe: "nháp", slug: `rs-xoa-${duoi}` });
  const id = r0.json.doc.id;
  const r = await qt("DELETE", `/cong-thu/${id}`);
  expect(r.status, "xóa vĩnh viễn đang tạm khóa tới T073").toBe(403);
});

test("SKV-05: khách không đọc được trường đề nghị gỡ", async () => {
  const id = await taoTrang(`rs-dn-${duoi}`);
  await bt("PATCH", `/cong-thu/${id}`, { deNghiGo: { lyDo: "bí mật nội bộ" }, _status: "published" });
  const r = await khach("GET", `/cong-thu/${id}`);
  expect(r.json?.deNghiGo?.lyDo, "lộ lý do đề nghị gỡ").toBeFalsy();
});

test("SKV-06: không gỡ trang sang đích không tồn tại", async () => {
  const id = await taoTrang(`rs-dich-${duoi}`);
  const r = await qt("PATCH", `/cong-thu/${id}`, { dichKhiGo: `/khong-ton-tai-${duoi}/`, _status: "published" });
  const r2 = await qt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() });
  expect(r.status, "lưu đích").toBe(200);
  expect(r2.status, "gỡ sang đích 404 phải bị từ chối (400)").toBe(400);
});

test("SKV-09: xuất bản trang mới không được xóa quyết định 410", async () => {
  const slug = `rs-410-${duoi}`;
  expect((await qt("POST", "/chuyen-huong", { tu: slug, lyDo: "xoa-han" })).status).toBe(201);
  const r = await bt("POST", "/cong-thu", { tieuDe: "chiếm 410", slug, _status: "published" });
  expect(r.status, "biên tập viên xuất bản đè lên 410").toBe(400);
  expect((await goi(`/${slug}/`)).ma).toBe(410);
});

test("SKV-10: không tạo chuyển hướng/410 cho tuyến dành riêng", async () => {
  const r = await qt("POST", "/chuyen-huong", { tu: "khong-tim-thay", lyDo: "xoa-han" });
  expect(r.status, "tạo 410 cho trang lỗi hệ thống").toBe(400);
});

test("SKV-11: slug chứa ? # % bị từ chối khi xuất bản", async () => {
  for (const s of [`a?b-${duoi}`, `a#b-${duoi}`, `100%25-${duoi}`]) {
    const r = await qt("POST", "/cong-thu", { tieuDe: "slug lạ", slug: s, _status: "published" });
    expect(r.status, `slug ${s}`).toBe(400);
  }
});

test("SKV-14: /constructor/ và /__proto__/ trả 404, không phải chuyển hướng", async () => {
  for (const u of ["/constructor/", "/__proto__/", "/tostring/"]) expect((await goi(u)).ma, u).toBe(404);
});

test("SKV-17: route nội bộ không mở qua cổng công khai (Caddy)", async () => {
  const r = await fetch(`${GOC}/api/noi-bo/bang-url`, { headers: { "x-noi-bo": MA } });
  expect(r.status, "route nội bộ mở qua Caddy").toBe(404);
});

test("SKV-01: không đăng ký được tài khoản đầu tiên qua REST công khai (chạy trên DB đã có người dùng: chỉ kiểm không lộ vai)", async () => {
  const r = await khach("POST", "/nguoi-dung/first-register", { email: `x-${duoi}@skv.test`, password: "Abcdef123456!", vaiTro: "quan-tri" });
  expect(r.status, "Caddy chặn đăng ký đầu tiên").toBe(404);
  // Đi thẳng vào Next (bỏ qua Caddy) vẫn bị hook chặn: khách không tạo được tài khoản
  const r2 = await fetch(`${NEXT}/api/nguoi-dung`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `y-${duoi}@skv.test`, password: "Abcdef123456!", vaiTro: "quan-tri" }) });
  expect(r2.status).toBe(403);
});

test("Codex lượt 4: trình duyệt không tự gắn được header xác thực trang", async () => {
  const gia = Buffer.from(JSON.stringify({ loai: "cong-thu", bo: "cong-thu", tro: "1", phienBan: "1" })).toString("base64url");
  const r = await fetch(`${GOC}/trang-khong-ton-tai-${duoi}/`, { redirect: "manual", headers: { "x-skv-trang": gia } });
  expect(r.status).toBe(404);
});

test("Codex lượt 4: quản trị viên cũng chưa xóa vĩnh viễn được (tạm khóa tới T073)", async () => {
  const id = await taoTrang(`rs-xvv-${duoi}`);
  await qt("PATCH", `/cong-thu/${id}`, { dichKhiGo: "/trang-thu/", _status: "published" });
  expect((await qt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
  expect((await qt("DELETE", `/cong-thu/${id}?trash=true`)).status).toBe(403);
});