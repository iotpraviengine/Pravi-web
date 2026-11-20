/**
 * T059 — Form báo giá theo quickstart 7 và contracts/bao-gia-api.md.
 * Hộp thư giả: smtp-server ở 127.0.0.1:2525 (server thử đọc .env.production.local) — không gửi thư thật.
 * Giới hạn tần suất theo IP: các ca gọi thẳng Next (:3000) với X-Forwarded-For riêng từng ca (ở production Next không mở
 * ra ngoài, chỉ Caddy đặt header này); một ca đi qua Caddy (:8080) để chắc đường thật chạy.
 * Tài khoản thử đọc từ .env.local (FIXTURE_*), không in ra.
 */
import { randomUUID } from "node:crypto";

import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";
import pg from "pg";
import { SMTPServer } from "smtp-server";

nextEnv.loadEnvConfig(process.cwd());

const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
const NEXT = "http://localhost:3000";

type Thu = { messageId: string; noiDung: string };
let hopThu: Thu[] = [];
let smtp: SMTPServer | null = null;
function batSmtp() {
  return new Promise<void>((ok) => {
    smtp = new SMTPServer({
      authOptional: true,
      disabledCommands: ["STARTTLS"],
      onData(stream, _s, xong) {
        let du = "";
        stream.on("data", (c) => (du += c.toString()));
        stream.on("end", () => {
          hopThu.push({ messageId: du.match(/^Message-ID:\s*(\S+)/im)?.[1] ?? "", noiDung: du });
          xong();
        });
      },
    });
    smtp.listen(2525, "127.0.0.1", () => ok());
  });
}
const tatSmtp = () => new Promise<void>((ok) => (smtp ? smtp.close(() => ok()) : ok()));

async function dangNhap(email?: string, password?: string) {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  return ((await r.json()) as { token: string }).token;
}
const so = () => `09${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
async function gui(body: Record<string, string>, ip: string = randomUUID()) {
  const r = await fetch(`${NEXT}/api/bao-gia`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) });
  return { ma: r.status, j: (await r.json()) as { ok: boolean; thongBao?: string; loi?: unknown } };
}
async function timYeuCau(token: string, soDienThoai: string) {
  const r = await fetch(`${GOC}/api/yeu-cau-bao-gia?where[soDienThoai][equals]=${soDienThoai}&depth=0`, { headers: { authorization: `JWT ${token}` } });
  return ((await r.json()) as { docs: { id: number; email?: { daGui?: boolean; loiCuoi?: string | null; lanThu?: number } }[] }).docs;
}
const cho = async (dk: () => Promise<boolean> | boolean, ms: number) => {
  const het = Date.now() + ms;
  while (Date.now() < het) {
    if (await dk()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
};

test.describe("form báo giá", () => {
  test.skip(!process.env.FIXTURE_ADMIN_EMAIL, "Chưa có tài khoản thử trong .env.local");
  test.describe.configure({ mode: "serial" });
  test.beforeEach(({}, ti) => test.skip(ti.project.name !== "may-tinh", "Kiểm API — chạy một lần"));
  let token = "";
  test.beforeAll(async () => {
    if (!process.env.FIXTURE_ADMIN_EMAIL) return;
    await batSmtp();
    token = await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD);
  });
  test.afterAll(async () => tatSmtp());

  test("bảng ví dụ hợp lệ / không hợp lệ của hợp đồng", async () => {
    for (const s of ["0912 345 678", "0912.345.678", "(024) 3856 1234", "+84 912 345 678", "84912345678"]) {
      const r = await gui({ soDienThoai: s });
      expect(r.ma, s).toBe(200);
      expect(r.j).toEqual({ ok: true, thongBao: "Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn." });
    }
    for (const s of ["912345678", "09123", "0912 345 678 999", "abc", ""]) {
      const r = await gui({ soDienThoai: s });
      expect(r.ma, s).toBe(422);
      expect((r.j.loi as Record<string, string>).soDienThoai).toMatch(/Số chưa đúng/);
    }
    for (const d of ["-5", "1,2,3", "abc"]) expect((await gui({ soDienThoai: so(), dienTich: d })).ma, d).toBe(422);
    expect((await gui({ soDienThoai: so(), loaiCongTrinh: "Nhà kho" })).ma).toBe(422);
    expect((await gui({ soDienThoai: so(), khiNaoCan: "Năm sau" })).ma).toBe(422);
  });

  test("lưu đủ trường (bản ghi hiện ngay trong quản trị), không lưu IP thô; email tới trong 1 phút với Message-ID cố định", async () => {
    const s = so();
    hopThu = [];
    const r = await gui({ soDienThoai: s, loaiCongTrinh: "Hội trường", dienTich: "7,5", khiNaoCan: "1–3 tháng tới", trangGui: "/novastar-h5/" }, "203.0.113.7");
    expect(r.ma).toBe(200);
    const [d] = await timYeuCau(token, s);
    expect(d).toBeTruthy();
    const day = (await (await fetch(`${GOC}/api/yeu-cau-bao-gia/${d.id}?depth=0`, { headers: { authorization: `JWT ${token}` } })).json()) as Record<string, unknown>;
    expect(day.dienTich).toBe(7.5);
    expect(day.loaiCongTrinh).toBe("hoi-truong");
    expect(day.khiNaoCan).toBe("1-3-thang-toi");
    expect(day.trangThai).toBe("moi");
    expect(JSON.stringify(day)).not.toContain("203.0.113.7");
    expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), 60_000), "email tới trong 1 phút").toBe(true);
    expect(await cho(async () => (await timYeuCau(token, s))[0]?.email?.daGui === true, 15_000)).toBe(true);
  });

  test("trường bẫy → 200 nhưng không lưu", async () => {
    const s = so();
    const r = await gui({ soDienThoai: s, website: "http://spam.example" });
    expect(r.ma).toBe(200);
    expect(await timYeuCau(token, s)).toEqual([]);
  });

  test("lần thứ 6 trong 10 phút từ một IP → 429", async () => {
    const ip = randomUUID();
    for (let i = 0; i < 5; i++) expect((await gui({ soDienThoai: so() }, ip)).ma).toBe(200);
    const r = await gui({ soDienThoai: so() }, ip);
    expect(r.ma).toBe(429);
    expect(String(r.j.loi)).toMatch(/gửi hơi nhanh/);
  });

  test("ngắt SMTP → vẫn 200; bật lại → được gửi ở lượt quét kế tiếp", async () => {
    await tatSmtp();
    const s = so();
    expect((await gui({ soDienThoai: s })).ma).toBe(200);
    expect(await cho(async () => Boolean((await timYeuCau(token, s))[0]?.email?.loiCuoi), 30_000), "ghi lỗi SMTP vào bản ghi").toBe(true);
    const [d] = await timYeuCau(token, s);
    expect(d.email?.daGui).toBe(false);
    hopThu = [];
    await batSmtp();
    expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), 60_000), "gửi lại khi SMTP sống lại").toBe(true);
  });

  test("tiến trình chết khi đang giữ khóa gửi → khóa hết hạn thì được nhận lại (không mất yêu cầu)", async () => {
    await tatSmtp();
    const s = so();
    expect((await gui({ soDienThoai: s })).ma).toBe(200);
    expect(await cho(async () => Boolean((await timYeuCau(token, s))[0]?.email?.loiCuoi), 30_000)).toBe(true);
    const [d] = await timYeuCau(token, s);
    // Giả lập tiến trình đã nhận việc rồi chết: khóa còn hạn → không ai gửi; hết hạn → lượt quét kế tiếp nhận lại.
    const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    await db.query("UPDATE yeu_cau_bao_gia SET email_dang_gui_den = now() + interval '1 hour' WHERE id = $1", [d.id]);
    hopThu = [];
    await batSmtp();
    await new Promise((r) => setTimeout(r, 12_000));
    expect(hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), "khóa còn hạn thì chưa gửi").toBe(false);
    await db.query("UPDATE yeu_cau_bao_gia SET email_dang_gui_den = now() - interval '1 second' WHERE id = $1", [d.id]);
    await db.end();
    expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), 30_000), "khóa hết hạn thì gửi").toBe(true);
  });

  test("quyền: khách không đọc; biên tập không xuất CSV; quản trị xuất CSV có nhật ký", async () => {
    expect((await fetch(`${GOC}/api/yeu-cau-bao-gia?limit=1`)).status).toBe(403);
    const bt = await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD);
    expect((await fetch(`${GOC}/api/yeu-cau-bao-gia?limit=1`, { headers: { authorization: `JWT ${bt}` } })).status).toBe(200);
    expect((await fetch(`${GOC}/api/yeu-cau-bao-gia/xuat-csv`, { headers: { authorization: `JWT ${bt}` } })).status).toBe(403);
    // Biên tập không sửa được dữ liệu khách gửi, chỉ trạng thái/ghi chú.
    const [d] = await timYeuCau(token, "0912345678");
    const sua = await fetch(`${GOC}/api/yeu-cau-bao-gia/${d.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", authorization: `JWT ${bt}` },
      body: JSON.stringify({ soDienThoai: "0999999999", trangThai: "da-goi" }),
    });
    expect(sua.status).toBe(200);
    const sau = (await sua.json()) as { doc: { soDienThoai: string; trangThai: string } };
    expect(sau.doc.soDienThoai).toBe("0912345678");
    expect(sau.doc.trangThai).toBe("da-goi");
    const csv = await fetch(`${GOC}/api/yeu-cau-bao-gia/xuat-csv`, { headers: { authorization: `JWT ${token}` } });
    expect(csv.status).toBe(200);
    expect(csv.headers.get("content-type")).toMatch(/text\/csv/);
    expect(await csv.text()).toContain("soDienThoai");
    const nk = (await (await fetch(`${GOC}/api/nhat-ky?where[hanhDong][equals]=xuat-bao-gia&sort=-thoiDiem&limit=1`, { headers: { authorization: `JWT ${token}` } })).json()) as {
      docs: unknown[];
    };
    expect(nk.docs.length).toBe(1);
  });

  test("qua Caddy: một yêu cầu đúng → 200", async () => {
    const r = await fetch(`${GOC}/api/bao-gia`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ soDienThoai: so() }) });
    expect(r.status).toBe(200);
  });

  test("tắt JavaScript: sai → trang form 422 có lỗi cạnh ô; đúng → trang “đã nhận”", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { "x-forwarded-for": randomUUID() } });
    const page = await ctx.newPage();
    await page.goto(`${NEXT}/lien-he/`);
    await page.fill("#o-soDienThoai", "abc");
    await page.fill("#o-dienTich", "1,2,3");
    const [r] = await Promise.all([page.waitForResponse((x) => x.url().endsWith("/api/bao-gia")), page.click("button[type=submit]")]);
    expect(r.status()).toBe(422);
    await expect(page.getByRole("alert").first()).toContainText("Còn 2 chỗ cần sửa");
    await expect(page.locator("#soDienThoai-loi")).toContainText("Số chưa đúng");
    await expect(page.locator("#soDienThoai")).toHaveValue("abc");
    await page.fill("#soDienThoai", so());
    await page.fill("#dienTich", "12");
    await page.click("button[type=submit]");
    await expect(page).toHaveURL(/\/lien-he\/da-nhan\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Đã nhận");
    await ctx.close();
  });
});
