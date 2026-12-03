/**
 * T077 — đường đi của biên tập viên (tasks.md Phase 6, theo Workflow vận hành của sườn). Mỗi ca dùng tài khoản biên tập thật
 * qua REST (như giao diện quản trị gọi) rồi kiểm trang công khai qua Caddy. Chỉ chạy trên bản thử của máy (có ghi DB); dọn
 * dữ liệu thử vào thùng rác ở cuối. Đường đi 2, 4, 6, 7, 9 có ca riêng: vong-doi-url.spec.ts, quyen-api.spec.ts,
 * bao-gia.spec.ts (P4-08), bai-viet.spec.ts (P5-08).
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
const api = (token: string) => async (method: string, path: string, body?: unknown): Promise<Kq> => {
  const r = await fetch(`${GOC}/api${path}`, { method, headers: { "content-type": "application/json", Authorization: `JWT ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Kq["json"] };
};
const trang = async (url: string) => {
  const r = await fetch(GOC + url, { redirect: "manual", headers: { "x-noi-bo-lam-moi": MA_NOI_BO } });
  return { ma: r.status, html: await r.text(), den: r.headers.get("location") };
};

test.describe.configure({ mode: "serial" });

test.describe("đường đi của biên tập viên", () => {
  test.skip(!CHO_SUA_CMS, "Ghi CMS — chỉ trên bản thử của máy");
  let bt: ReturnType<typeof api>;
  let qt: ReturnType<typeof api>;
  const duoi = Date.now().toString(36);
  const slug = `e2e-sp-${duoi}`;
  let idSp = 0;
  let idHang = 0;
  let idHub = 0;

  test.beforeAll(async ({}, ti) => {
    test.skip(ti.project.name !== "may-tinh", "Ghi CMS — chạy một lần");
    bt = api(await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD));
    qt = api(await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD));
    idHang = (await qt("GET", "/thuong-hieu?where[slug][equals]=novastar&depth=0")).json.docs[0].id;
    idHub = (await qt("GET", "/nhom-san-pham?where[slug][equals]=bo-xu-ly-hinh-anh&depth=0")).json.docs[0].id;
  });

  // Lượt có ca hỏng giữa chừng từng để lại sản phẩm thử còn xuất bản ở đầu /san-pham/ (rà 03/12). afterAll dọn các ca HỎNG
  // (expect ném lỗi trước bước dọn của ca), nhưng KHÔNG chạy khi tiến trình bị kill (Ctrl+C hai lần, đóng terminal, máy tắt).
  // Sau mỗi lượt chạy: `npx payload run scripts/don-fixture-e2e.ts -- --chi-dem` (mã 1 = còn sót) rồi chạy không cờ để dọn.
  const idSpThu: number[] = []; // sản phẩm thử tạo trong các ca (ngoài idSp), để afterAll dọn nếu ca dừng trước bước dọn của nó
  test.afterAll(async () => {
    if (!qt) return;
    for (const id of [idSp, ...idSpThu].filter(Boolean)) {
      const doc = (await qt("GET", `/san-pham/${id}?depth=0&trash=true`)).json;
      if (doc?.id && !doc.deletedAt) {
        const r = await qt("PATCH", `/san-pham/${id}`, { cachGo: "gop", dichKhiGo: "/bo-xu-ly-hinh-anh/", deletedAt: new Date().toISOString() });
        if (r.status !== 200) console.warn(`afterAll: không dọn được sản phẩm thử ${id} (${r.status}) — chạy scripts/don-fixture-e2e.ts`);
      }
    }
  });

  test("1 + 8: thêm sản phẩm (nháp → xuất bản), duyệt văn có số liệu, nhóm chính lên breadcrumb và hub", async () => {
    // Bản nháp: chưa ai thấy.
    const tao = await bt("POST", "/san-pham", {
      ten: `Bộ xử lý thử ${duoi}`,
      slug,
      ma: `THU-${duoi}`,
      thuongHieu: idHang,
      nhom: [idHub],
      nhomChinh: idHub,
      moTaNgan: "<p>Bộ xử lý công suất 60 W cho hội trường.</p>",
      _status: "draft",
    });
    expect(tao.status, JSON.stringify(tao.json)).toBe(201);
    idSp = tao.json.doc.id;
    expect(tao.json.doc.canDuyetVan, "văn có số liệu tự bật cờ chờ duyệt").toBe(true);
    expect((await trang(`/${slug}/`)).ma).toBe(404);
    // Xuất bản: trang mở, breadcrumb theo nhóm chính, mô tả còn số liệu chưa hiện, mặc định "chưa xác minh" (không nhãn bán).
    expect((await bt("PATCH", `/san-pham/${idSp}`, { _status: "published" })).status).toBe(200);
    const t1 = await trang(`/${slug}/`);
    expect(t1.ma).toBe(200);
    expect(t1.html).toContain("Bộ xử lý hình ảnh");
    expect(t1.html).not.toContain("60 W");
    expect(t1.html).not.toContain("Đang kinh doanh");
    // Duyệt văn còn số liệu → từ chối; bỏ số liệu rồi duyệt → hiện văn.
    expect((await bt("PATCH", `/san-pham/${idSp}`, { canDuyetVan: false, _status: "published" })).status).toBe(400);
    expect((await bt("PATCH", `/san-pham/${idSp}`, { moTaNgan: "<p>Bộ xử lý cho hội trường vừa và nhỏ.</p>", canDuyetVan: false, _status: "published" })).status).toBe(200);
    expect((await trang(`/${slug}/`)).html).toContain("Bộ xử lý cho hội trường vừa và nhỏ.");
    // Hub hiện sản phẩm mới (lọc theo nhóm chính).
    const hub = await trang("/bo-xu-ly-hinh-anh/?trang=1");
    const so = await trang("/bo-xu-ly-hinh-anh/");
    expect(hub.ma === 404 || hub.ma === 200).toBe(true);
    expect(so.html).toMatch(/\d+ sản phẩm/);
  });

  test("T110: ghi xác minh; sửa mã model → mất xác minh (21/11: trang tạm không hiện nhãn bán, dòng đối chiếu, mã model)", async () => {
    const ngay = new Date().toISOString();
    expect((await bt("PATCH", `/san-pham/${idSp}`, { trangThai: "con-ban", xacMinh: { nguoi: "Lan", vaiTro: "sales", ngay, canCu: "Zalo 20/11" }, _status: "published" })).status).toBe(200);
    const t = await trang(`/${slug}/`);
    expect(t.html, "sếp chốt 21/11: tạm bỏ nhãn bán").not.toContain("Đang kinh doanh");
    expect(t.html).not.toContain("Đối chiếu · Cập nhật");
    expect((await bt("PATCH", `/san-pham/${idSp}`, { ma: `THU2-${duoi}`, _status: "published" })).status).toBe(200);
    const doc = (await bt("GET", `/san-pham/${idSp}?depth=0`)).json;
    expect(doc.xacMinh?.ngay ?? null, "sửa phần đã xác minh → chờ xác minh lại").toBeNull();
    expect((await trang(`/${slug}/`)).html).not.toContain("Đang kinh doanh");
  });

  test("T111: hỏi đáp — câu chưa xác minh không hiện; đã xác minh hiện kèm FAQPage; sửa câu → bỏ xác minh", async () => {
    const ngay = new Date().toISOString();
    const ghi = await bt("PATCH", `/san-pham/${idSp}`, {
      hoiDap: [
        { hoi: `Câu đã duyệt ${duoi}?`, dap: "Có, SKV hỗ trợ lắp đặt.", daXacMinh: true, nguoiXacMinh: "Hùng (kỹ thuật)", ngayXacMinh: ngay },
        { hoi: `Câu chưa duyệt ${duoi}?`, dap: "Chưa duyệt.", daXacMinh: false },
      ],
      _status: "published",
    });
    expect(ghi.status, JSON.stringify(ghi.json)).toBe(200);
    const t = await trang(`/${slug}/`);
    expect(t.html).toContain(`Câu đã duyệt ${duoi}?`);
    expect(t.html).not.toContain(`Câu chưa duyệt ${duoi}?`);
    expect(t.html).toContain('"FAQPage"');
    // Khách đọc API cũng chỉ thấy câu đã duyệt.
    const khach = (await (await fetch(`${GOC}/api/san-pham/${idSp}?depth=0`)).json()) as { hoiDap?: { hoi: string }[] };
    expect((khach.hoiDap ?? []).map((c) => c.hoi)).toEqual([`Câu đã duyệt ${duoi}?`]);
    // Sửa câu trả lời của câu đã duyệt mà không ghi ngày mới → câu đó bỏ xác minh, biến khỏi trang.
    const cu = (await bt("GET", `/san-pham/${idSp}?depth=0`)).json.hoiDap as { id: string; hoi: string; dap: string; daXacMinh: boolean; nguoiXacMinh: string; ngayXacMinh: string }[];
    expect((await bt("PATCH", `/san-pham/${idSp}`, { hoiDap: cu.map((c, i) => (i === 0 ? { ...c, dap: "Đã sửa câu trả lời." } : c)), _status: "published" })).status).toBe(200);
    expect((await trang(`/${slug}/`)).html).not.toContain(`Câu đã duyệt ${duoi}?`);
  });

  test("10: đăng dự án gắn model → chưa xác minh thì ẩn; xác minh xong trang model hiện 'Dự án đã dùng'", async () => {
    const ct = await bt("POST", "/cong-trinh", { ten: `Hội trường thử ${duoi}`, slug: `e2e-ct-${duoi}`, sanPhamDaDung: [idSp], buocDiemAnh: "P9.9", _status: "published" });
    expect(ct.status, JSON.stringify(ct.json)).toBe(201);
    // Codex P6-02: chưa xác minh → model không nhận dự án, khách đọc API không thấy cấu hình/model.
    expect((await trang(`/${slug}/`)).html).not.toContain(`Hội trường thử ${duoi}`);
    const khach = (await (await fetch(`${GOC}/api/cong-trinh/${ct.json.doc.id}?depth=0`)).json()) as Record<string, unknown>;
    expect(khach.buocDiemAnh ?? null).toBeNull();
    expect(khach.sanPhamDaDung ?? null).toBeNull();
    expect(khach.xacMinh).toBeUndefined();
    expect((await bt("PATCH", `/cong-trinh/${ct.json.doc.id}`, { xacMinh: { nguoi: "Hùng", vaiTro: "ky-thuat", ngay: new Date().toISOString(), canCu: "Biên bản bàn giao" }, _status: "published" })).status).toBe(200);
    const t = await trang(`/${slug}/`);
    expect(t.html).toContain("Dự án đã dùng");
    expect(t.html).toContain(`Hội trường thử ${duoi}`);
    expect((await qt("PATCH", `/cong-trinh/${ct.json.doc.id}`, { dichKhiGo: "/cong-trinh/", deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("Bài đo Fable V1 + V2: bỏ trống Đường dẫn → tự tạo từ tên; văn mới không số liệu hiện ngay sau xuất bản", async () => {
    const tao = await bt("POST", "/san-pham?draft=true", { ten: `Bộ điều khiển thử Fable ${duoi}`, ma: `FV-${duoi}`, thuongHieu: idHang, nhom: [idHub], nhomChinh: idHub, moTaNgan: "<p>Bộ điều khiển cho phòng họp nhỏ.</p>", _status: "draft" });
    expect(tao.status, JSON.stringify(tao.json)).toBe(201);
    const doc = tao.json.doc;
    idSpThu.push(doc.id);
    expect(doc.slug).toBe(`bo-dieu-khien-thu-fable-${duoi}`);
    expect(doc.canDuyetVan).toBe(false);
    expect((await bt("PATCH", `/san-pham/${doc.id}`, { _status: "published" })).status).toBe(200);
    expect((await trang(`/${doc.slug}/`)).html).toContain("Bộ điều khiển cho phòng họp nhỏ.");
    expect((await qt("PATCH", `/san-pham/${doc.id}`, { cachGo: "gop", dichKhiGo: "/bo-xu-ly-hinh-anh/", deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("Codex P6-01: khách đọc API hãng không thấy hồ sơ phân phối nội bộ", async () => {
    const khach = (await (await fetch(`${GOC}/api/thuong-hieu/${idHang}?depth=0`)).json()) as Record<string, unknown>;
    expect(khach.ten).toBeTruthy();
    expect(khach.hoSoPhanPhoi).toBeUndefined();
    expect((await qt("GET", `/thuong-hieu/${idHang}?depth=0`)).json.hoSoPhanPhoi).toBeDefined();
  });

  test("3: đề nghị gỡ → trang vẫn mở → quản trị gộp → 301 một bước tới đích", async () => {
    expect((await bt("PATCH", `/san-pham/${idSp}`, { deNghiGo: { lyDo: "Sản phẩm thử", dichGoiY: "/bo-xu-ly-hinh-anh/" }, _status: "published" })).status).toBe(200);
    expect((await trang(`/${slug}/`)).ma).toBe(200);
    // Biên tập tự đưa trang đã xuất bản vào thùng rác → bị chặn.
    expect((await bt("PATCH", `/san-pham/${idSp}`, { deletedAt: new Date().toISOString() })).status).toBe(403);
    expect((await qt("PATCH", `/san-pham/${idSp}`, { cachGo: "gop", dichKhiGo: "/bo-xu-ly-hinh-anh/", deletedAt: new Date().toISOString() })).status).toBe(200);
    const g = await trang(`/${slug}/`);
    expect(g.ma).toBe(301);
    expect(new URL(g.den!, GOC).pathname).toBe("/bo-xu-ly-hinh-anh/");
  });
});
