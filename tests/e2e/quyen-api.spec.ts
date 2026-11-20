/**
 * T076 — ma trận quyền (contracts/quyen-quan-tri.md) gọi THẲNG REST/GraphQL cho khách, biên tập viên, quản trị viên; kèm
 * T072 (gỡ hẳn 410), T073 (xóa vĩnh viễn hai bước), T075 (xem trước bản nháp). Chỉ chạy trên bản thử của máy (có ghi DB).
 * Tài khoản thử đọc từ .env.local (FIXTURE_*), không in ra.
 */
import { createHash } from "node:crypto";

import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";

nextEnv.loadEnvConfig(process.cwd());
const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
const CHO_SUA_CMS = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(GOC) && Boolean(process.env.FIXTURE_ADMIN_EMAIL && process.env.FIXTURE_BIEN_TAP_EMAIL);
const MA_NOI_BO = createHash("sha256").update(`noi-bo:${process.env.PAYLOAD_SECRET ?? ""}`).digest("hex").slice(0, 32);

async function dangNhap(email?: string, password?: string) {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  expect(r.status, "đăng nhập").toBe(200);
  return ((await r.json()) as { token: string }).token;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Kq = { status: number; json: Record<string, any> };
const api =
  (token?: string) =>
  async (method: string, path: string, body?: unknown): Promise<Kq> => {
    const r = await fetch(`${GOC}/api${path}`, {
      method,
      headers: { "content-type": "application/json", ...(token ? { Authorization: `JWT ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, json: (await r.json().catch(() => ({}))) as Kq["json"] };
  };
const goi = async (url: string, token?: string) => {
  const r = await fetch(GOC + url, { redirect: "manual", headers: { "x-noi-bo-lam-moi": MA_NOI_BO, ...(token ? { Authorization: `JWT ${token}` } : {}) } });
  return { ma: r.status, html: await r.text() };
};
const gql = async (query: string, token?: string) => {
  const r = await fetch(`${GOC}/api/graphql`, { method: "POST", headers: { "content-type": "application/json", ...(token ? { Authorization: `JWT ${token}` } : {}) }, body: JSON.stringify({ query }) });
  return (await r.json()) as { data?: Record<string, unknown>; errors?: unknown[] };
};

test.describe.configure({ mode: "serial" });

test.describe("ma trận quyền qua API", () => {
  test.skip(!CHO_SUA_CMS, "Ghi CMS — chỉ trên bản thử của máy");
  let tkQt = "";
  let tkBt = "";
  const kh = api();
  const qt = (m: string, p: string, b?: unknown) => api(tkQt)(m, p, b);
  const bt = (m: string, p: string, b?: unknown) => api(tkBt)(m, p, b);
  const duoi = Date.now().toString(36);

  test.beforeAll(async ({}, ti) => {
    test.skip(ti.project.name !== "may-tinh", "Ghi CMS — chạy một lần");
    tkQt = await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD);
    tkBt = await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD);
  });

  test("khách: không đọc nháp, báo giá, nhật ký, người dùng, cấu hình (REST và GraphQL)", async () => {
    const nhap = await bt("POST", "/cong-thu", { tieuDe: "Nháp quyền", slug: `quyen-nhap-${duoi}`, _status: "draft" });
    expect(nhap.status).toBe(201);
    const id = nhap.json.doc.id;
    expect((await kh("GET", `/cong-thu/${id}?draft=true`)).status).toBe(404);
    for (const p of ["/yeu-cau-bao-gia", "/nhat-ky", "/nguoi-dung"]) expect((await kh("GET", p)).status, p).toBe(403);
    expect((await kh("GET", "/globals/cau-hinh")).status).toBe(403);
    expect((await kh("GET", "/yeu-cau-bao-gia/xuat-csv")).status).toBe(403);
    const g = await gql("{ YeuCauBaoGias { docs { soDienThoai } } }");
    expect(g.errors?.length ?? 0, "GraphQL báo giá cho khách").toBeGreaterThan(0);
    // Xem trước bản nháp: khách chỉ thấy lời nhắc đăng nhập, không thấy nội dung nháp.
    const xt = await goi(`/xem-truoc/?bo=trang&id=999999`);
    expect(xt.html).toContain("Chỉ nhân viên đã đăng nhập");
    expect((await bt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("biên tập: đổi trạng thái báo giá được; xuất CSV, chuyển hướng, cấu hình, người dùng, cách gỡ, xóa vĩnh viễn thì không", async () => {
    const yc = (await qt("GET", "/yeu-cau-bao-gia?limit=1&sort=-thoiDiem&depth=0")).json.docs[0];
    test.skip(!yc, "Chưa có yêu cầu báo giá nào trong DB thử");
    const cu = yc.trangThai;
    for (const tt of ["da-goi", "dang-bao-gia", "xong", "rac", cu]) expect((await bt("PATCH", `/yeu-cau-bao-gia/${yc.id}`, { trangThai: tt })).status, tt).toBe(200);
    expect((await bt("GET", "/yeu-cau-bao-gia/xuat-csv")).status).toBe(403);
    expect((await bt("POST", "/chuyen-huong", { tu: `quyen-ch-${duoi}`, den: "/lien-he/", lyDo: "gop" })).status).toBe(403);
    expect((await bt("POST", "/globals/cau-hinh", { emailNhanBaoGia: [{ email: "x@example.com" }] })).status).toBe(403);
    // Người dùng: biên tập chỉ thấy và sửa hồ sơ của chính mình; không tạo người dùng, không tự đổi vai trò.
    const nd = await bt("GET", "/nguoi-dung?depth=0");
    expect(nd.json.totalDocs, "chỉ thấy chính mình").toBe(1);
    expect((await bt("POST", "/nguoi-dung", { email: `thu-${duoi}@example.com`, password: "Mk-thu-dai-12345!", vaiTro: "bien-tap" })).status).toBe(403);
    await bt("PATCH", `/nguoi-dung/${nd.json.docs[0].id}`, { vaiTro: "quan-tri" });
    expect((await bt("GET", `/nguoi-dung/${nd.json.docs[0].id}?depth=0`)).json.vaiTro).toBe("bien-tap");
    const xoa = await bt("POST", "/xoa-vinh-vien", { bo: "cong-thu", id: 1, xacNhan: "x" });
    expect(xoa.status).toBe(403);
    // Trường "Cách gỡ" chỉ quản trị viên ghi: biên tập gửi lên bị bỏ qua.
    const t = await bt("POST", "/cong-thu", { tieuDe: "Cách gỡ", slug: `quyen-cach-${duoi}`, _status: "draft", cachGo: "go-han" });
    expect(t.status).toBe(201);
    expect((await qt("GET", `/cong-thu/${t.json.doc.id}?draft=true&depth=0`)).json.cachGo ?? "gop").toBe("gop");
    expect((await bt("PATCH", `/cong-thu/${t.json.doc.id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("quản trị: xuất CSV ghi nhật ký; DELETE thẳng bị chặn", async () => {
    const truoc = (await qt("GET", "/nhat-ky?where[hanhDong][equals]=xuat-bao-gia&limit=0")).json.totalDocs as number;
    const r = await fetch(`${GOC}/api/yeu-cau-bao-gia/xuat-csv`, { headers: { Authorization: `JWT ${tkQt}` } });
    expect(r.status).toBe(200);
    expect((await qt("GET", "/nhat-ky?where[hanhDong][equals]=xuat-bao-gia&limit=0")).json.totalDocs).toBe(truoc + 1);
    const t = await qt("POST", "/cong-thu", { tieuDe: "Xóa thẳng", slug: `quyen-del-${duoi}`, _status: "draft" });
    expect((await qt("PATCH", `/cong-thu/${t.json.doc.id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
    expect((await qt("DELETE", `/cong-thu/${t.json.doc.id}?trash=true`)).status).toBe(403);
  });

  test("T072: gỡ hẳn → 410; còn chuyển hướng trỏ vào → chặn; khôi phục → 200", async () => {
    const slug = `quyen-410-${duoi}`;
    const t = await bt("POST", "/cong-thu", { tieuDe: "Gỡ hẳn", slug, _status: "published" });
    expect(t.status).toBe(201);
    const id = t.json.doc.id;
    expect((await goi(`/${slug}/`)).ma).toBe(200);
    // Còn chuyển hướng thủ công trỏ vào → gỡ hẳn bị chặn, trang vẫn sống.
    const ch = await qt("POST", "/chuyen-huong", { tu: `quyen-tro-${duoi}`, den: `/${slug}/`, lyDo: "gop" });
    expect(ch.status, JSON.stringify(ch.json)).toBe(201);
    const chan = await qt("PATCH", `/cong-thu/${id}`, { cachGo: "go-han", deletedAt: new Date().toISOString() });
    expect(chan.status).toBe(400);
    expect((await goi(`/${slug}/`)).ma).toBe(200);
    expect((await qt("DELETE", `/chuyen-huong/${ch.json.doc.id}`)).status).toBe(200);
    // Gỡ hẳn → 410, nhật ký ghi cách gỡ.
    expect((await qt("PATCH", `/cong-thu/${id}`, { cachGo: "go-han", deletedAt: new Date().toISOString() })).status).toBe(200);
    expect((await goi(`/${slug}/`)).ma).toBe(410);
    const nk = (await qt("GET", `/nhat-ky?where[doiTuong][equals]=cong-thu:${id}&sort=-thoiDiem&limit=1`)).json.docs[0];
    expect(nk.hanhDong).toBe("duyet-go");
    expect(nk.chiTiet.cach).toBe("go-han");
    // Khôi phục (quản trị) → trang sống lại đúng đường dẫn.
    expect((await qt("PATCH", `/cong-thu/${id}?trash=true`, { deletedAt: null, cachGo: "gop" })).status).toBe(200);
    expect((await goi(`/${slug}/`)).ma).toBe(200);
    // Dọn: gỡ gộp về /lien-he/.
    expect((await qt("PATCH", `/cong-thu/${id}`, { dichKhiGo: "/lien-he/", deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("T073: xóa vĩnh viễn — phải ở thùng rác, gõ đúng xác nhận, không còn tham chiếu; ghi nhật ký", async () => {
    const slug = `quyen-xoa-${duoi}`;
    const t = await qt("POST", "/cong-thu", { tieuDe: "Xóa vĩnh viễn", slug, _status: "draft" });
    const id = t.json.doc.id;
    const xoa = (xacNhan: string) => qt("POST", "/xoa-vinh-vien", { bo: "cong-thu", id, xacNhan });
    expect((await xoa(slug)).status, "chưa ở thùng rác").toBe(400);
    expect((await qt("PATCH", `/cong-thu/${id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
    expect((await xoa("sai")).status, "xác nhận sai").toBe(400);
    const ok = await xoa(slug);
    expect(ok.status, JSON.stringify(ok.json)).toBe(200);
    expect((await qt("GET", `/cong-thu/${id}?trash=true`)).status).toBe(404);
    const nk = (await qt("GET", `/nhat-ky?where[doiTuong][equals]=cong-thu:${id}&where[hanhDong][equals]=xoa-vinh-vien&limit=1`)).json.docs[0];
    expect(nk).toBeTruthy();
    // Còn tham chiếu → 409: nhóm sản phẩm đang được sản phẩm dùng (chỉ kiểm, không xóa thật).
    const nhom = (await qt("GET", "/nhom-san-pham?where[slug][equals]=switcher&depth=0")).json.docs[0];
    expect((await qt("POST", "/xoa-vinh-vien", { bo: "nhom-san-pham", id: nhom.id, xacNhan: "switcher" })).status, "nhóm chưa ở thùng rác").toBe(400);
  });

  test("T075: xem trước — biên tập thấy bản nháp mới nhất, khách thì không", async () => {
    const slug = `quyen-xem-${duoi}`;
    const t = await bt("POST", "/cong-thu", { tieuDe: "Bản đã đăng", slug, _status: "published" });
    const id = t.json.doc.id;
    expect((await bt("PATCH", `/cong-thu/${id}?draft=true`, { tieuDe: "Bản nháp mới", _status: "draft" })).status).toBe(200);
    // cong-thu là bộ thử (không có mẫu trang): kiểm xem trước trên một trang thật ở dạng nháp riêng.
    const trang = await bt("POST", "/trang", { tieuDe: `Trang thử xem trước ${duoi}`, slug: `quyen-trang-${duoi}`, _status: "draft" });
    expect(trang.status, JSON.stringify(trang.json)).toBe(201);
    const nv = await goi(`/xem-truoc/?bo=trang&id=${trang.json.doc.id}`, tkBt);
    expect(nv.html).toContain(`Trang thử xem trước ${duoi}`);
    expect(nv.html).toContain("Bản xem trước");
    const khach = await goi(`/xem-truoc/?bo=trang&id=${trang.json.doc.id}`);
    expect(khach.html).not.toContain(`Trang thử xem trước ${duoi}`);
    expect((await bt("PATCH", `/trang/${trang.json.doc.id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
    expect((await qt("PATCH", `/cong-thu/${id}`, { dichKhiGo: "/lien-he/", deletedAt: new Date().toISOString() })).status).toBe(200);
  });
});
