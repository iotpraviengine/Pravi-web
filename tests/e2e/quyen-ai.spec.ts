/**
 * Tài khoản "AI biên tập" (21/11): khóa API, chỉ soạn nháp, không đụng phần xác minh, không gỡ, không đọc dữ liệu khách.
 * Quản trị viên tạo tài khoản AI + khóa ngẫu nhiên cho từng lần chạy, dọn ở cuối. Chỉ chạy trên bản thử của máy (ghi DB).
 */
import { createHash, randomBytes } from "node:crypto";

import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";

nextEnv.loadEnvConfig(process.cwd());
const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
const CHO_SUA_CMS = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(GOC) && Boolean(process.env.FIXTURE_ADMIN_EMAIL);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Kq = { status: number; json: Record<string, any> };
const goi = (auth: string) => async (method: string, path: string, body?: unknown): Promise<Kq> => {
  const r = await fetch(`${GOC}/api${path}`, { method, headers: { "content-type": "application/json", Authorization: auth }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Kq["json"] };
};
const MA_NOI_BO = createHash("sha256").update(`noi-bo:${process.env.PAYLOAD_SECRET ?? ""}`).digest("hex").slice(0, 32);
const maTrang = async (url: string) => (await fetch(GOC + url, { redirect: "manual" })).status;

test.describe.configure({ mode: "serial" });

test.describe("tài khoản AI biên tập", () => {
  test.skip(!CHO_SUA_CMS, "Ghi CMS — chỉ trên bản thử của máy");
  let qt: ReturnType<typeof goi>;
  let ai: ReturnType<typeof goi>;
  const duoi = Date.now().toString(36);
  let idAi = 0;
  let idHang = 0;
  let idNhom = 0;
  let idSpSong = 0;
  const slugSong = `e2e-ai-song-${duoi}`;
  const rac: [string, number][] = [];
  const spMoi = (them: Record<string, unknown> = {}) => ({ ten: `SP AI ${duoi} ${Math.random().toString(36).slice(2, 6)}`, thuongHieu: idHang, nhom: [idNhom], nhomChinh: idNhom, ...them });

  test.beforeAll(async ({}, ti) => {
    test.skip(ti.project.name !== "may-tinh", "Ghi CMS — chạy một lần");
    const r = await fetch(`${GOC}/api/nguoi-dung/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: process.env.FIXTURE_ADMIN_EMAIL, password: process.env.FIXTURE_ADMIN_PASSWORD }) });
    qt = goi(`JWT ${((await r.json()) as { token: string }).token}`);
    const khoa = randomBytes(24).toString("hex");
    const tao = await qt("POST", "/nguoi-dung", { email: `ai-${duoi}@e2e.invalid`, password: randomBytes(16).toString("hex"), ten: "AI thử", vaiTro: "ai-bien-tap", enableAPIKey: true, apiKey: khoa });
    expect(tao.status, JSON.stringify(tao.json)).toBe(201);
    idAi = tao.json.doc.id;
    ai = goi(`nguoi-dung API-Key ${khoa}`);
    idHang = (await qt("GET", "/thuong-hieu?where[slug][equals]=novastar&depth=0")).json.docs[0].id;
    idNhom = (await qt("GET", "/nhom-san-pham?where[slug][equals]=bo-xu-ly-hinh-anh&depth=0")).json.docs[0].id;
    // Một sản phẩm đang xuất bản (do quản trị viên tạo) để thử AI sửa trang đang sống.
    const song = await qt("POST", "/san-pham", { ...spMoi(), slug: slugSong, moTaNgan: "<p>Bản đang sống.</p>", _status: "published" });
    expect(song.status, JSON.stringify(song.json)).toBe(201);
    idSpSong = song.json.doc.id;
    rac.push(["san-pham", idSpSong]);
  });

  test.afterAll(async () => {
    if (!qt) return;
    for (const [bo, id] of rac) await qt("PATCH", `/${bo}/${id}`, { cachGo: "gop", dichKhiGo: "/bo-xu-ly-hinh-anh/", deletedAt: new Date().toISOString() });
    if (idAi) await qt("DELETE", `/nguoi-dung/${idAi}`);
  });

  test("không đọc dữ liệu khách, cấu hình, người dùng khác; không vào giao diện quản trị; không tự sửa hồ sơ", async () => {
    expect((await ai("GET", "/yeu-cau-bao-gia?limit=1")).status).toBe(403);
    const nd = await ai("GET", "/nguoi-dung?limit=10&depth=0");
    expect(nd.json.docs.map((d: { id: number }) => d.id)).toEqual([idAi]);
    expect((await ai("POST", "/globals/dieu-huong", { muc: [] })).status).toBe(403);
    expect((await ai("POST", "/globals/gioi-thieu-skv", { doan: "AI sửa" })).status).toBe(403);
    expect((await ai("PATCH", `/nguoi-dung/${idAi}`, { ten: "AI tự đổi" })).status).toBe(403);
    const quyen = await ai("GET", "/access");
    expect(quyen.json.collections?.["san-pham"]?.create, "khóa API đăng nhập được, có quyền soạn").toBeTruthy();
    expect(quyen.json.canAccessAdmin ?? false, "không vào giao diện quản trị (Payload bỏ trường khi false)").toBe(false);
  });

  test("chỉ lưu bản nháp: thiếu ?draft=true, xuất bản, thùng rác, gỡ, xóa đều bị chặn", async () => {
    expect((await ai("POST", "/san-pham", spMoi())).status).toBe(403);
    expect((await ai("POST", "/san-pham?draft=true", spMoi({ _status: "published" }))).status).toBe(403);
    const nhap = await ai("POST", "/san-pham?draft=true", spMoi({ moTaNgan: "<p>Bộ xử lý cho hội trường.</p>", _status: "draft" }));
    expect(nhap.status, JSON.stringify(nhap.json)).toBe(201);
    rac.push(["san-pham", nhap.json.doc.id]);
    expect(nhap.json.doc.slug, "đường dẫn tự tạo").toBeTruthy();
    expect(await maTrang(`/${nhap.json.doc.slug}/`), "bản nháp không công khai").toBe(404);
    // Trang đang sống: AI sửa không kèm draft → chặn; kèm draft → chỉ thành bản nháp, trang công khai giữ nguyên.
    expect((await ai("PATCH", `/san-pham/${idSpSong}`, { moTaNgan: "<p>AI sửa thẳng.</p>" })).status).toBe(403);
    expect((await ai("PATCH", `/san-pham/${idSpSong}?draft=true`, { moTaNgan: "<p>AI đề xuất văn mới.</p>" })).status).toBe(200);
    const html = await (await fetch(`${GOC}/${slugSong}/`, { headers: { "x-noi-bo-lam-moi": MA_NOI_BO } })).text();
    expect(html).not.toContain("AI đề xuất văn mới.");
    expect((await ai("PATCH", `/san-pham/${idSpSong}?draft=true`, { deletedAt: new Date().toISOString() })).status).toBe(403);
    expect((await ai("PATCH", `/san-pham/${idSpSong}?draft=true`, { deNghiGo: { lyDo: "AI muốn gỡ" } })).status).toBe(403);
    expect((await ai("DELETE", `/san-pham/${idSpSong}`)).status).toBe(403);
    // Khôi phục phiên bản (có thể đưa bản cũ lên trang sống) và sửa hàng loạt không kèm nháp đều bị chặn.
    const pb = (await qt("GET", `/san-pham/versions?where[parent][equals]=${idSpSong}&limit=1&depth=0`)).json.docs[0];
    expect((await ai("POST", `/san-pham/versions/${pb.id}`)).status).toBe(403);
    expect((await ai("PATCH", `/san-pham?where[id][equals]=${idSpSong}`, { moTaNgan: "<p>Sửa hàng loạt.</p>" })).status).toBe(403);
  });

  test("không ghi phần xác minh (mục B): xác minh, tình trạng bán, duyệt văn, FAQ đã xác minh, thông số đã đối chiếu, kỹ thuật duyệt", async () => {
    const ngay = new Date().toISOString();
    expect((await ai("POST", "/san-pham?draft=true", spMoi({ xacMinh: { nguoi: "AI", vaiTro: "sales", ngay } }))).status).toBe(403);
    // "Còn bán" là mặc định từ 21/11 → AI không được đổi sang trạng thái khác (ví dụ ngừng bán).
    expect((await ai("POST", "/san-pham?draft=true", spMoi({ trangThai: "ngung-ban" }))).status).toBe(403);
    expect((await ai("POST", "/san-pham?draft=true", spMoi({ hoiDap: [{ hoi: "Có bảo hành?", dap: "Có.", daXacMinh: true, nguoiXacMinh: "AI", ngayXacMinh: ngay }] }))).status).toBe(403);
    const coSo = await ai("POST", "/san-pham?draft=true", spMoi({ moTaNgan: "<p>Công suất 60 W.</p>" }));
    expect(coSo.status).toBe(201);
    rac.push(["san-pham", coSo.json.doc.id]);
    expect(coSo.json.doc.canDuyetVan, "văn có số tự chờ duyệt").toBe(true);
    expect((await ai("PATCH", `/san-pham/${coSo.json.doc.id}?draft=true`, { moTaNgan: "<p>Bộ xử lý.</p>", canDuyetVan: false })).status, "AI không tự duyệt văn").toBe(403);
    // Câu hỏi chưa xác minh thì AI soạn được (người thật duyệt sau).
    expect((await ai("PATCH", `/san-pham/${coSo.json.doc.id}?draft=true`, { hoiDap: [{ hoi: "Lắp ở đâu?", dap: "Hội trường." }] })).status).toBe(200);
    const bai = await ai("POST", "/bai-viet?draft=true", { tieuDe: `Bài AI ${duoi}`, kyThuatDuyet: "AI" });
    expect(bai.status, "AI không tự ghi kỹ thuật duyệt").toBe(403);
    const baiOk = await ai("POST", "/bai-viet?draft=true", { tieuDe: `Bài AI ${duoi}`, nguoiViet: "AI biên tập" });
    expect(baiOk.status, JSON.stringify(baiOk.json)).toBe(201);
    rac.push(["bai-viet", baiOk.json.doc.id]);
  });

  test("rà Codex A-01..A-05: cờ hạ xuất bản, xóa/bỏ dấu FAQ đã xác minh, cờ duyệt null; gửi lại nguyên bản ghi thì được", async () => {
    const ngay = new Date().toISOString();
    // Quản trị viên ghi một câu hỏi đã xác minh vào sản phẩm đang sống.
    const ghi = await qt("PATCH", `/san-pham/${idSpSong}`, { hoiDap: [{ hoi: `Câu đã duyệt ${duoi}?`, dap: "Có.", daXacMinh: true, nguoiXacMinh: "Hùng", ngayXacMinh: ngay }], _status: "published" });
    expect(ghi.status, JSON.stringify(ghi.json)).toBe(200);
    // A-01
    expect((await ai("PATCH", `/san-pham/${idSpSong}?draft=true&unpublishAllLocales=true`, { moTaNgan: "<p>x</p>" })).status).toBe(403);
    expect((await ai("PATCH", `/san-pham/${idSpSong}?draft=true&autosave=true`, { moTaNgan: "<p>x</p>" })).status).toBe(403);
    // A-02: xóa hàng đã xác minh, bỏ dấu đều là sửa.
    expect((await ai("PATCH", `/san-pham/${idSpSong}?draft=true`, { hoiDap: [] })).status).toBe(403);
    const doc = (await ai("GET", `/san-pham/${idSpSong}?depth=0&draft=true`)).json;
    const boDau = doc.hoiDap.map((h: Record<string, unknown>) => ({ ...h, daXacMinh: false, nguoiXacMinh: null, ngayXacMinh: null }));
    expect((await ai("PATCH", `/san-pham/${idSpSong}?draft=true`, { hoiDap: boDau })).status).toBe(403);
    // A-05: đọc rồi gửi lại nguyên bản ghi (kèm một câu hỏi mới chưa xác minh) thì được.
    const { id: _id, createdAt: _c, updatedAt: _u, _status: _s, ...conLai } = doc;
    void [_id, _c, _u, _s];
    const lai = await ai("PATCH", `/san-pham/${idSpSong}?draft=true`, { ...conLai, hoiDap: [...doc.hoiDap, { hoi: "Câu AI soạn?", dap: "Chờ duyệt." }] });
    expect(lai.status, JSON.stringify(lai.json)).toBe(200);
    // A-03: cờ duyệt đang bật thì null cũng bị chặn.
    const coSo = await ai("POST", "/san-pham?draft=true", spMoi({ moTaNgan: "<p>Độ sáng 3000 lm.</p>" }));
    rac.push(["san-pham", coSo.json.doc.id]);
    expect(coSo.json.doc.canDuyetVan).toBe(true);
    expect((await ai("PATCH", `/san-pham/${coSo.json.doc.id}?draft=true`, { canDuyetVan: null })).status).toBe(403);
    // Lượt 2: gửi trangThai null (tương đương mặc định) được nhận nhưng giá trị gốc được giữ nguyên.
    expect((await ai("PATCH", `/san-pham/${coSo.json.doc.id}?draft=true`, { trangThai: null })).status).toBe(200);
    expect((await ai("GET", `/san-pham/${coSo.json.doc.id}?depth=0&draft=true`)).json.trangThai).toBe("con-ban"); // mặc định từ 21/11
  });
});
