/**
 * T059 — Form báo giá theo quickstart 7 và contracts/bao-gia-api.md (viết lại sau rà soát Codex P4-16).
 * - Mọi yêu cầu đi QUA CADDY (:8080). Caddy máy tính tin X-Forwarded-For từ mạng riêng (docker/dev/Caddyfile), nên mỗi ca
 *   giả một IP riêng; giới hạn tần suất là bộ đếm dùng chung trong DB.
 * - Hộp thư giả: smtp-server ở 127.0.0.1:2525 (server thử đọc .env.production.local) — không gửi thư thật. Địa chỉ chứa
 *   "tu-choi" bị hộp thư giả từ chối (ca nhận một phần).
 * - Khởi động lại container giữa chừng là bước nghiệm thu trên VPS (docs/van-hanh-vps.md); ở đây kiểm cơ chế tương đương:
 *   khóa của tiến trình "đã chết" hết hạn thì được nhận lại, tiến trình mất khóa không ghi đè kết quả mới.
 * Tài khoản thử đọc từ .env.local (FIXTURE_*), không in ra.
 */
import { randomUUID } from "node:crypto";

import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";
import pg from "pg";
import { SMTPServer } from "smtp-server";

nextEnv.loadEnvConfig(process.cwd());

const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
/** Server thử chạy với nhịp quét và hạn gửi ghim trong .env.production.local (Codex P4-16): chờ theo đúng các giá trị đó. */
const NHIP = Number(process.env.NHIP_QUET_EMAIL_MS);
const HAN_GUI = Number(process.env.HAN_GUI_EMAIL_MS);
const CHO_QUET = 3 * NHIP + HAN_GUI + 5_000;

type Thu = { messageId: string; tieuDe: string; noiDung: string; den: string[] };
let hopThu: Thu[] = [];
/** Giải mã tiêu đề MIME dạng =?UTF-8?Q?…?= / =?UTF-8?B?…?= (có thể gấp nhiều dòng). */
function giaiMaTieuDe(s: string) {
  return s.replace(/\r?\n[ \t]+/g, " ").replace(/=\?UTF-8\?([QB])\?([^?]*)\?=\s*/gi, (_m, kieu: string, du: string) =>
    kieu.toUpperCase() === "B"
      ? Buffer.from(du, "base64").toString("utf8")
      : Buffer.from(du.replace(/_/g, " ").replace(/=([0-9A-F]{2})/gi, (_x, h: string) => String.fromCharCode(parseInt(h, 16))), "latin1").toString("utf8"),
  );
}
let smtp: SMTPServer | null = null;
/** Khi đặt: hộp thư giả GIỮ phiên ở bước RCPT (chưa nhận DATA) tới khi promise xong — mô phỏng SMTP treo. */
let giuRcpt: Promise<void> | null = null;
/** Số phiên mà phía gửi đóng khi đang bị giữ (chưa kịp gửi DATA). */
let phienBiDongKhiGiu = 0;
const dangGiu = new Set<string>();
function batSmtp() {
  return new Promise<void>((ok) => {
    smtp = new SMTPServer({
      authOptional: true,
      disabledCommands: ["STARTTLS"],
      onRcptTo(dc, s, xong) {
        if (dc.address.includes("tu-choi")) return xong(new Error("Từ chối người nhận thử"));
        if (!giuRcpt) return xong();
        const id = s.id;
        dangGiu.add(id);
        giuRcpt.then(() => {
          dangGiu.delete(id);
          xong();
        });
      },
      onClose(s) {
        if (dangGiu.has(s.id)) phienBiDongKhiGiu++;
      },
      onData(stream, s, xong) {
        let du = "";
        stream.on("data", (c) => (du += c.toString()));
        stream.on("end", () => {
          hopThu.push({
            messageId: du.match(/^Message-ID:\s*(\S+)/im)?.[1] ?? "",
            tieuDe: giaiMaTieuDe(du.match(/^Subject:\s*(.+(?:\r?\n[ \t].+)*)$/im)?.[1] ?? ""),
            noiDung: du,
            den: s.envelope.rcptTo.map((r) => r.address),
          });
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
  const j = (await r.json()) as { token: string; user: { id: number } };
  return { token: j.token, id: j.user.id };
}
const so = () => `09${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
const ipMoi = () => `198.51.100.${Math.floor(Math.random() * 250) + 1}-${randomUUID().slice(0, 8)}`;
async function gui(body: unknown, ip: string = ipMoi(), tho = false) {
  const r = await fetch(`${GOC}/api/bao-gia`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: tho ? (body as string) : JSON.stringify(body),
  });
  return { ma: r.status, j: (await r.json().catch(() => ({}))) as { ok?: boolean; thongBao?: string; loi?: unknown } };
}
type Yc = { id: number; email?: { daGui?: boolean; loiCuoi?: string | null; lanThu?: number; nguoiNhanLoi?: number } };
async function timYeuCau(token: string, soDienThoai: string): Promise<Yc[]> {
  const r = await fetch(`${GOC}/api/yeu-cau-bao-gia?where[soDienThoai][equals]=${soDienThoai}&depth=0`, { headers: { authorization: `JWT ${token}` } });
  return ((await r.json()) as { docs: Yc[] }).docs;
}
const cho = async (dk: () => Promise<boolean> | boolean, ms: number) => {
  const het = Date.now() + ms;
  while (Date.now() < het) {
    if (await dk()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
};
const sql = async <T = unknown>(q: string, ts: unknown[] = []) => {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    const r = await db.query(q, ts);
    return { rows: r.rows as T[], rowCount: r.rowCount ?? 0 };
  } finally {
    await db.end();
  }
};
/** Cho bản ghi đã lùi lịch thử lại đến hạn ngay (thay cho chờ 1 phút thật). */
const KHOA_MS = 120_000;
const denHanNgay = (id: number) => sql("UPDATE yeu_cau_bao_gia SET email_thu_tiep_luc = now() WHERE id = $1", [id]);

test.describe("form báo giá", () => {
  test.skip(!process.env.FIXTURE_ADMIN_EMAIL, "Chưa có tài khoản thử trong .env.local");
  // Bộ test này ghi DB (yêu cầu, bộ đếm, khóa email, Cấu hình, Liên hệ): chỉ chạy trên bản thử của máy (Codex P4-23).
  test.skip(!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(GOC), "Chỉ chạy trên bản thử localhost");
  test.describe.configure({ mode: "serial" });
  test.setTimeout(180_000);
  test.beforeEach(({}, ti) => test.skip(ti.project.name !== "may-tinh", "Kiểm API — chạy một lần"));
  let qt = { token: "", id: 0 };
  test.beforeAll(async () => {
    if (!process.env.FIXTURE_ADMIN_EMAIL) return;
    expect(NHIP, "ghim NHIP_QUET_EMAIL_MS trong .env.production.local").toBeGreaterThanOrEqual(5_000);
    expect(NHIP).toBeLessThanOrEqual(10_000);
    expect(HAN_GUI, "ghim HAN_GUI_EMAIL_MS trong .env.production.local").toBeGreaterThanOrEqual(3_000);
    expect(HAN_GUI).toBeLessThan(KHOA_MS);
    await batSmtp();
    qt = await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD);
    // P4-23: app và tiến trình test (DATABASE_URL) phải là CÙNG một DB. Lần đăng nhập vừa rồi tạo một phiên mới (mã `sid`
    // ngẫu nhiên trong JWT) trong DB của app; DB test phải thấy đúng phiên đó cho đúng người dùng. Một bản sao DB chụp
    // trước lần đăng nhập này không thể có `sid` đó. Lệch → dừng cả bộ tại đây, trước mọi thao tác ghi SQL/API.
    const sid = (JSON.parse(Buffer.from(qt.token.split(".")[1], "base64url").toString()) as { sid?: string }).sid;
    const phien = sid
      ? await sql("SELECT 1 FROM nguoi_dung_sessions WHERE id = $1 AND _parent_id = $2", [sid, qt.id]).catch(() => ({ rows: [] as unknown[], rowCount: 0 }))
      : { rows: [] as unknown[], rowCount: 0 };
    if (phien.rows.length !== 1) throw new Error(`App (${GOC}) và DATABASE_URL của test không cùng một DB — dừng trước khi ghi.`);
  });
  test.afterAll(async () => tatSmtp());

  test("bảng ví dụ hợp lệ / không hợp lệ của hợp đồng; sai kiểu dữ liệu → 422", async () => {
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
    // P4-06: mảng/đối tượng không được ép thành chuỗi hợp lệ.
    expect((await gui({ soDienThoai: [so()] })).ma).toBe(422);
    expect((await gui({ soDienThoai: so(), loaiCongTrinh: ["Hội trường"] })).ma).toBe(422);
    expect((await gui([1, 2])).ma).toBe(422);
  });

  test("lưu đủ trường, không lưu IP thô; email tới trong 1 phút, Message-ID cố định, tiêu đề không có số điện thoại", async () => {
    const s = so();
    hopThu = [];
    const r = await gui({ soDienThoai: s, loaiCongTrinh: "Hội trường", dienTich: "7,5", khiNaoCan: "1–3 tháng tới", trangGui: "/novastar-h5/" }, "203.0.113.7");
    expect(r.ma).toBe(200);
    const [d] = await timYeuCau(qt.token, s);
    expect(d).toBeTruthy();
    const day = (await (await fetch(`${GOC}/api/yeu-cau-bao-gia/${d.id}?depth=0`, { headers: { authorization: `JWT ${qt.token}` } })).json()) as Record<string, unknown>;
    expect(day.dienTich).toBe(7.5);
    expect(day.loaiCongTrinh).toBe("hoi-truong");
    expect(day.khiNaoCan).toBe("1-3-thang-toi");
    expect(day.trangThai).toBe("moi");
    expect(JSON.stringify(day)).not.toContain("203.0.113.7");
    expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), 60_000), "email tới trong 1 phút").toBe(true);
    const thu = hopThu.find((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`)!;
    expect(thu.tieuDe).toContain(`#${d.id}`);
    expect(thu.tieuDe).not.toContain(s);
    expect(await cho(async () => (await timYeuCau(qt.token, s))[0]?.email?.daGui === true, 15_000)).toBe(true);
  });

  test("trường bẫy → 200 nhưng không lưu", async () => {
    const s = so();
    const r = await gui({ soDienThoai: s, website: "http://spam.example" });
    expect(r.ma).toBe(200);
    expect(await timYeuCau(qt.token, s)).toEqual([]);
  });

  test("qua Caddy: lần thứ 6 trong 10 phút từ một IP → 429; body lỗi cũng bị tính; IP khác không bị ảnh hưởng", async () => {
    const ip = ipMoi();
    for (let i = 0; i < 4; i++) expect((await gui({ soDienThoai: so() }, ip)).ma).toBe(200);
    expect((await gui("{khong-phai-json", ip, true)).ma).toBe(422); // lần 5 — body lỗi vẫn tính lượt
    const r = await gui({ soDienThoai: so() }, ip);
    expect(r.ma).toBe(429);
    expect(String(r.j.loi)).toMatch(/gửi hơi nhanh/);
    expect((await gui({ soDienThoai: so() }, ipMoi())).ma).toBe(200);
  });

  test("body quá 8 KB → 413; body stream không có Content-Length → ngừng đọc khi vượt ngưỡng", async () => {
    expect((await gui({ soDienThoai: so(), trangGui: `/${"a".repeat(9000)}` })).ma).toBe(413);
    // Stream VÔ HẠN: nếu máy chủ đọc hết rồi mới kiểm thì không bao giờ có phản hồi.
    let daDay = 0;
    const khoi = new TextEncoder().encode(`{"soDienThoai":"${so()}","trangGui":"/` + "a".repeat(1024));
    const voHan = new ReadableStream<Uint8Array>({
      async pull(c) {
        await new Promise((r) => setTimeout(r, 2));
        daDay += khoi.byteLength;
        c.enqueue(khoi);
      },
    });
    const huy = new AbortController();
    const hen = setTimeout(() => huy.abort(), 15_000);
    try {
      const r = await fetch(`${GOC}/api/bao-gia`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": ipMoi() },
        body: voHan,
        signal: huy.signal,
        duplex: "half",
      } as RequestInit);
      expect(r.status).toBe(413);
    } finally {
      clearTimeout(hen);
      huy.abort();
    }
    expect(daDay, "máy chủ không đọc tới cuối").toBeLessThan(50 * 1024 * 1024);
  });

  test("chỉ nhận JSON và form URL-encoded: text/plain chứa dữ liệu form hợp lệ → 415, không lưu", async () => {
    const s = so();
    const r = await fetch(`${GOC}/api/bao-gia`, {
      method: "POST",
      headers: { "content-type": "text/plain", "x-forwarded-for": ipMoi() },
      body: `soDienThoai=${s}`,
    });
    expect(r.status).toBe(415);
    const f = await fetch(`${GOC}/api/bao-gia`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", "x-forwarded-for": ipMoi() },
      body: `soDienThoai=${so()}`,
    });
    expect(f.status).toBe(303);
    expect(await timYeuCau(qt.token, s)).toEqual([]);
  });

  test("bộ đếm tần suất không kiểm được (DB nghẽn) → 503 có hotline, không lưu", async () => {
    const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    try {
      await db.query("BEGIN");
      await db.query("LOCK TABLE dem_gui IN ACCESS EXCLUSIVE MODE"); // bộ đếm không dùng được; bảng yêu cầu vẫn bình thường
      const s = so();
      const r = await gui({ soDienThoai: s });
      expect(r.ma).toBe(503);
      expect(String(r.j.loi)).toMatch(/gọi \d/);
      await db.query("ROLLBACK");
      expect(await timYeuCau(qt.token, s)).toEqual([]);
    } finally {
      await db.query("ROLLBACK").catch(() => undefined);
      await db.end();
    }
  });

  test("ngắt SMTP → vẫn 200, lùi lịch thử lại; đến hạn → được gửi; yêu cầu lỗi không chặn yêu cầu mới", async () => {
    await tatSmtp();
    const s = so();
    expect((await gui({ soDienThoai: s })).ma).toBe(200);
    expect(await cho(async () => Boolean((await timYeuCau(qt.token, s))[0]?.email?.loiCuoi), CHO_QUET), "ghi mã lỗi SMTP").toBe(true);
    const [d] = await timYeuCau(qt.token, s);
    expect(d.email?.daGui).toBe(false);
    expect(d.email?.loiCuoi).not.toContain(s); // chỉ mã lỗi, không có dữ liệu khách
    const [{ ttl }] = (await sql<{ ttl: boolean }>("SELECT email_thu_tiep_luc > now() AS ttl FROM yeu_cau_bao_gia WHERE id = $1", [d.id])).rows;
    expect(ttl, "đã lùi lịch thử lại").toBe(true);
    hopThu = [];
    await batSmtp();
    // Yêu cầu mới vẫn được gửi ngay dù yêu cầu cũ đang chờ lịch thử lại.
    const s2 = so();
    expect((await gui({ soDienThoai: s2 })).ma).toBe(200);
    const [d2] = await timYeuCau(qt.token, s2);
    expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d2.id}@skv.lighting>`), CHO_QUET)).toBe(true);
    await denHanNgay(d.id);
    expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), CHO_QUET), "đến hạn thì gửi lại").toBe(true);
  });

  test("tiến trình chết khi giữ khóa: khóa còn hạn → chưa gửi; hết hạn → nhận lại", async () => {
    await tatSmtp();
    const s = so();
    expect((await gui({ soDienThoai: s })).ma).toBe(200);
    expect(await cho(async () => Boolean((await timYeuCau(qt.token, s))[0]?.email?.loiCuoi), CHO_QUET)).toBe(true);
    const [d] = await timYeuCau(qt.token, s);
    // "Tiến trình A" nhận việc rồi chết: khóa với token riêng, còn hạn 1 giờ.
    await sql("UPDATE yeu_cau_bao_gia SET email_dang_gui_den = now() + interval '1 hour', email_khoa = $2, email_thu_tiep_luc = now() WHERE id = $1", [d.id, randomUUID()]);
    hopThu = [];
    await batSmtp();
    await new Promise((r) => setTimeout(r, 2 * NHIP + 2_000)); // ít nhất hai lượt quét
    expect(hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), "khóa còn hạn thì chưa gửi").toBe(false);
    await sql("UPDATE yeu_cau_bao_gia SET email_dang_gui_den = now() - interval '1 second' WHERE id = $1", [d.id]);
    expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), CHO_QUET), "khóa hết hạn thì gửi").toBe(true);
    expect(await cho(async () => (await timYeuCau(qt.token, s))[0]?.email?.daGui === true, CHO_QUET)).toBe(true);
  });

  test("worker THẬT mất khóa giữa lúc gửi → không ghi đè trạng thái của người giữ khóa mới", async () => {
    let tha!: () => void;
    giuRcpt = new Promise<void>((ok) => (tha = ok));
    try {
      const s = so();
      hopThu = [];
      expect((await gui({ soDienThoai: s })).ma).toBe(200);
      const [d] = await timYeuCau(qt.token, s);
      // Worker thật đã nhận khóa và đang treo ở SMTP.
      expect(await cho(async () => (await sql<{ k: string | null }>("SELECT email_khoa AS k FROM yeu_cau_bao_gia WHERE id = $1", [d.id])).rows[0]?.k != null, CHO_QUET)).toBe(true);
      // "Tiến trình B" chiếm khóa (như khi khóa của A đã hết hạn).
      const tokenB = randomUUID();
      await sql("UPDATE yeu_cau_bao_gia SET email_khoa = $2, email_dang_gui_den = now() + interval '1 hour' WHERE id = $1", [d.id, tokenB]);
      tha();
      giuRcpt = null;
      expect(await cho(() => hopThu.some((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`), 15_000), "phiên của A vẫn giao thư").toBe(true);
      await new Promise((r) => setTimeout(r, 2_000)); // để worker A chạy câu ghi hoàn tất
      const [row] = (await sql<{ da: boolean | null; k: string | null }>("SELECT email_da_gui AS da, email_khoa AS k FROM yeu_cau_bao_gia WHERE id = $1", [d.id])).rows;
      expect(row.da, "A không ghi đã gửi khi đã mất khóa").not.toBe(true);
      expect(row.k, "khóa của B còn nguyên").toBe(tokenB);
      await sql("UPDATE yeu_cau_bao_gia SET email_da_gui = true, email_khoa = NULL, email_dang_gui_den = NULL WHERE id = $1", [d.id]); // dọn
    } finally {
      tha?.();
      giuRcpt = null;
    }
  });

  test("SMTP treo quá hạn gửi → worker HỦY phiên trước khi nhả khóa; lượt thử lại gửi đúng một thư", async () => {
    let tha!: () => void;
    giuRcpt = new Promise<void>((ok) => (tha = ok));
    phienBiDongKhiGiu = 0;
    try {
      const s = so();
      hopThu = [];
      expect((await gui({ soDienThoai: s })).ma).toBe(200);
      const [d] = await timYeuCau(qt.token, s);
      expect(await cho(async () => (await timYeuCau(qt.token, s))[0]?.email?.loiCuoi === "QUA_HAN", HAN_GUI + CHO_QUET), "ghi QUA_HAN").toBe(true);
      expect(phienBiDongKhiGiu, "phía gửi đã đóng phiên SMTP đang treo").toBeGreaterThanOrEqual(1);
      const [row] = (await sql<{ k: string | null; lan: number }>("SELECT email_khoa AS k, email_lan_thu AS lan FROM yeu_cau_bao_gia WHERE id = $1", [d.id])).rows;
      expect(row.k).toBeNull();
      tha(); // "hoàn tất" phiên cũ sau khi worker đã ghi lỗi — phiên đã đóng nên không giao được gì
      giuRcpt = null;
      await denHanNgay(d.id);
      expect(await cho(async () => (await timYeuCau(qt.token, s))[0]?.email?.daGui === true, CHO_QUET)).toBe(true);
      await new Promise((r) => setTimeout(r, 1_000));
      expect(hopThu.filter((t) => t.messageId === `<bao-gia-${d.id}@skv.lighting>`).length, "đúng một thư").toBe(1);
    } finally {
      tha?.();
      giuRcpt = null;
    }
  });

  test("đã thử rất nhiều lần (31) → vẫn ghi lỗi, tăng số lần, lùi đúng 60 phút (không tràn số)", async () => {
    await tatSmtp();
    try {
      const s = so();
      expect((await gui({ soDienThoai: s })).ma).toBe(200);
      expect(await cho(async () => Boolean((await timYeuCau(qt.token, s))[0]?.email?.loiCuoi), CHO_QUET)).toBe(true);
      const [d] = await timYeuCau(qt.token, s);
      await sql("UPDATE yeu_cau_bao_gia SET email_lan_thu = 31, email_thu_tiep_luc = now() WHERE id = $1", [d.id]);
      expect(await cho(async () => (await timYeuCau(qt.token, s))[0]?.email?.lanThu === 32, CHO_QUET), "lần thử thứ 32 được ghi").toBe(true);
      const [row] = (
        await sql<{ phut: number; k: string | null }>(
          "SELECT extract(epoch from (email_thu_tiep_luc - now())) / 60 AS phut, email_khoa AS k FROM yeu_cau_bao_gia WHERE id = $1",
          [d.id],
        )
      ).rows;
      expect(Number(row.phut)).toBeGreaterThan(58);
      expect(Number(row.phut)).toBeLessThanOrEqual(60);
      expect(row.k).toBeNull();
      await sql("UPDATE yeu_cau_bao_gia SET email_da_gui = true WHERE id = $1", [d.id]); // dọn: khỏi gửi lại sau 1 giờ
    } finally {
      await batSmtp();
    }
  });

  test("SMTP nhận một phần người nhận → đã gửi, ghi số người nhận lỗi", async () => {
    const cauHinh = await (await fetch(`${GOC}/api/globals/cau-hinh?depth=0`, { headers: { authorization: `JWT ${qt.token}` } })).json();
    const doiNguoiNhan = (ds: { email: string }[]) =>
      fetch(`${GOC}/api/globals/cau-hinh`, { method: "POST", headers: { "content-type": "application/json", authorization: `JWT ${qt.token}` }, body: JSON.stringify({ emailNhanBaoGia: ds }) });
    try {
      expect((await doiNguoiNhan([{ email: "sales@skv.lighting" }, { email: "tu-choi@skv.lighting" }])).status).toBe(200);
      const s = so();
      hopThu = [];
      expect((await gui({ soDienThoai: s })).ma).toBe(200);
      expect(await cho(async () => (await timYeuCau(qt.token, s))[0]?.email?.daGui === true, CHO_QUET)).toBe(true);
      expect((await timYeuCau(qt.token, s))[0]?.email?.nguoiNhanLoi).toBe(1);
    } finally {
      await doiNguoiNhan(cauHinh.emailNhanBaoGia.map((x: { email: string }) => ({ email: x.email })));
    }
  });

  test("quyền: khách không đọc; biên tập không xuất CSV, không sửa dữ liệu khách; quản trị xuất CSV có dòng nhật ký MỚI", async () => {
    expect((await fetch(`${GOC}/api/yeu-cau-bao-gia?limit=1`)).status).toBe(403);
    const bt = await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD);
    expect((await fetch(`${GOC}/api/yeu-cau-bao-gia?limit=1`, { headers: { authorization: `JWT ${bt.token}` } })).status).toBe(200);
    expect((await fetch(`${GOC}/api/yeu-cau-bao-gia/xuat-csv`, { headers: { authorization: `JWT ${bt.token}` } })).status).toBe(403);
    const [d] = await timYeuCau(qt.token, "0912345678");
    const sua = await fetch(`${GOC}/api/yeu-cau-bao-gia/${d.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", authorization: `JWT ${bt.token}` },
      body: JSON.stringify({ soDienThoai: "0999999999", trangThai: "da-goi", ghiChu: '=HYPERLINK("x")' }),
    });
    expect(sua.status).toBe(200);
    const sau = (await sua.json()) as { doc: { soDienThoai: string; trangThai: string } };
    expect(sau.doc.soDienThoai).toBe("0912345678");
    expect(sau.doc.trangThai).toBe("da-goi");
    const nkMoiNhat = async () =>
      ((await (await fetch(`${GOC}/api/nhat-ky?where[hanhDong][equals]=xuat-bao-gia&sort=-id&limit=1&depth=0`, { headers: { authorization: `JWT ${qt.token}` } })).json()) as {
        docs: { id: number; nguoi: number; thoiDiem: string }[];
      }).docs[0];
    const idTruoc = (await nkMoiNhat())?.id ?? 0;
    const csv = await fetch(`${GOC}/api/yeu-cau-bao-gia/xuat-csv`, { headers: { authorization: `JWT ${qt.token}` } });
    expect(csv.status).toBe(200);
    expect(csv.headers.get("content-type")).toMatch(/text\/csv/);
    const noiDung = await csv.text();
    expect(noiDung).toContain("soDienThoai");
    expect(noiDung).toContain(`"'=HYPERLINK(""x"")"`); // ô công thức bị vô hiệu
    const moi = await nkMoiNhat();
    expect(moi.id).toBeGreaterThan(idTruoc);
    expect(moi.nguoi).toBe(qt.id);
    expect(Date.now() - new Date(moi.thoiDiem).getTime()).toBeLessThan(60_000);
  });

  test("P4-08: hai nhân viên lần lượt sửa Liên hệ → mỗi phiên bản ghi đúng người; khôi phục bản gốc ghi người khôi phục", async () => {
    const bt = await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD);
    const qt2 = await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD); // phiên mới (biên tập đăng nhập không làm hỏng)
    const h = (tk: string) => ({ "content-type": "application/json", authorization: `JWT ${tk}` });
    type PB = { id: string; version: Record<string, unknown> & { hotline: string; nguoiSua?: number | null } };
    const dsPB = async () =>
      ((await (await fetch(`${GOC}/api/globals/lien-he/versions?sort=-id&limit=100&depth=0`, { headers: h(qt2.token) })).json()) as { docs: PB[] }).docs;
    // P4-23: chụp TOÀN BỘ trường sửa được của Liên hệ để trả lại đúng như cũ (ca này khôi phục cả tài liệu).
    const HE_THONG = ["id", "globalType", "createdAt", "updatedAt", "nguoiSua"];
    const suaDuoc = (d: Record<string, unknown>) => Object.fromEntries(Object.entries(d).filter(([k]) => !HE_THONG.includes(k)));
    const docLH = async () => suaDuoc((await (await fetch(`${GOC}/api/globals/lien-he?depth=0`, { headers: h(qt2.token) })).json()) as Record<string, unknown>);
    const banDau = await docLH();
    let truoc = await dsPB();
    if (!truoc.length) {
      // DB sạch: global chưa có hàng nên migration không có gì để chụp — lưu bản hiện tại làm phiên bản đầu (fixture).
      expect((await fetch(`${GOC}/api/globals/lien-he`, { method: "POST", headers: h(qt2.token), body: JSON.stringify(banDau) })).status).toBe(200);
      truoc = await dsPB();
    }
    expect(truoc.length, "có ít nhất một phiên bản trước các lần sửa").toBeGreaterThan(0);
    // Phiên bản ngay TRƯỚC các lần sửa của test. Không dùng bản cũ nhất: Liên hệ giữ tối đa 50 phiên bản, khi đã đầy thì hai
    // lần sửa dưới đây đẩy bản cũ nhất ra ngoài (Payload dọn từ cũ nhất) và khôi phục sẽ 404.
    const goc = truoc[0];
    // Khách không thấy người sửa, không đọc được lịch sử.
    expect(JSON.stringify(await (await fetch(`${GOC}/api/globals/lien-he?depth=0`)).json())).not.toContain("nguoiSua");
    expect((await fetch(`${GOC}/api/globals/lien-he/versions`)).status).toBe(403);
    try {
      expect((await fetch(`${GOC}/api/globals/lien-he`, { method: "POST", headers: h(qt2.token), body: JSON.stringify({ hotline: "0900 000 001", nguoiSua: bt.id }) })).status).toBe(200);
      expect((await fetch(`${GOC}/api/globals/lien-he`, { method: "POST", headers: h(bt.token), body: JSON.stringify({ hotline: "0900 000 002" }) })).status).toBe(200);
      const [b, a] = await dsPB();
      expect(a.version.hotline).toBe("0900 000 001");
      expect(a.version.nguoiSua, "client không giả được người sửa").toBe(qt2.id);
      expect(b.version.hotline).toBe("0900 000 002");
      expect(b.version.nguoiSua).toBe(bt.id);
      // BIÊN TẬP khôi phục bản gốc (tác giả bản gốc = hệ thống) → phiên bản mới phải ghi người khôi phục.
      const kp = await fetch(`${GOC}/api/globals/lien-he/versions/${goc.id}`, { method: "POST", headers: h(bt.token) });
      expect(kp.status).toBe(200);
      expect(((await (await fetch(`${GOC}/api/globals/lien-he?depth=0`)).json()) as { hotline: string }).hotline).toBe(goc.version.hotline);
      const [moiNhat] = await dsPB();
      expect(moiNhat.version.hotline).toBe(goc.version.hotline);
      expect(moiNhat.version.nguoiSua, "phiên bản do khôi phục ghi người khôi phục").toBe(bt.id);
      const sauKp = (await (await fetch(`${GOC}/api/globals/lien-he?depth=0`, { headers: h(qt2.token) })).json()) as { nguoiSua?: number };
      expect(sauKp.nguoiSua).toBe(bt.id);
    } finally {
      const tra = await fetch(`${GOC}/api/globals/lien-he`, { method: "POST", headers: h(qt2.token), body: JSON.stringify(banDau) });
      expect(tra.status, "trả lại Liên hệ ban đầu").toBe(200);
      expect(await docLH(), "Liên hệ sau test giống hệt trước test").toEqual(banDau);
    }
    qt = qt2;
  });

  test("tắt JavaScript: sai → trang form 422 có lỗi cạnh ô; đúng → trang “đã nhận”", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { "x-forwarded-for": ipMoi() } });
    const page = await ctx.newPage();
    await page.goto(`${GOC}/lien-he/`);
    // Form kiểu Luxwave (21/11): họ tên bắt buộc (trình duyệt tự kiểm khi tắt JS); thông tin dự án nằm trong nhóm gập.
    await page.fill("#o-hoTen", "Anh Thử");
    await page.fill("#o-soDienThoai", "abc");
    await page.locator("summary", { hasText: "Thông tin dự án" }).click();
    await page.fill("#o-dienTich", "1,2,3");
    await page.selectOption("#o-loaiCongTrinh", "Hội trường");
    const [r] = await Promise.all([page.waitForResponse((x) => x.url().endsWith("/api/bao-gia")), page.click('form[action="/api/bao-gia"] button[type=submit]')]);
    expect(r.status()).toBe(422);
    await expect(page.getByRole("alert").first()).toContainText("Còn 2 chỗ cần sửa");
    await expect(page.locator("#soDienThoai-loi")).toContainText("Số chưa đúng");
    await expect(page.locator("#soDienThoai")).toHaveValue("abc");
    await expect(page.locator("#loaiCongTrinh")).toHaveValue("Hội trường"); // giữ lựa chọn hợp lệ
    await page.fill("#soDienThoai", so());
    await page.fill("#dienTich", "12");
    await page.click('form[action="/api/bao-gia"] button[type=submit]');
    await expect(page).toHaveURL(/\/lien-he\/da-nhan\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Đã nhận");
    await ctx.close();
  });

  test("T113 + form kiểu Luxwave (21/11): model điền sẵn, bắt buộc họ tên + số điện thoại, mô tả và email không bắt buộc", async ({ browser }) => {
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": ipMoi() } });
    const page = await ctx.newPage();
    await page.goto(`${GOC}/bao-gia/?sp=novastar-h5`);
    await expect(page.locator("#o-sanPham")).toHaveValue("Novastar H5");
    await page.fill("#o-soDienThoai", so());
    await page.click('form[action="/api/bao-gia"] button[type=submit]');
    await expect(page.locator("#hoTen-loi")).toBeVisible();
    await expect(page.locator("#moTa-loi"), "nhu cầu không bắt buộc").toHaveCount(0);
    // Email sai dạng → báo lỗi; email đúng được lưu cùng yêu cầu.
    await page.locator("summary", { hasText: "Thêm email" }).click();
    await page.fill("#o-emailKhach", "khong-phai-email");
    await page.click('form[action="/api/bao-gia"] button[type=submit]');
    await expect(page.locator("#emailKhach-loi")).toBeVisible();
    await page.fill("#o-emailKhach", "anh.thu@congty.vn");
    const sdt = so();
    await page.fill("#o-soDienThoai", sdt);
    await page.fill("#o-hoTen", "Anh Thử");
    await page.fill("#o-soLuong", "4");
    await page.fill("#o-moTa", "Cần 4 bộ cho hội trường.");
    await page.click('form[action="/api/bao-gia"] button[type=submit]');
    await expect(page.getByRole("status")).toContainText("Đã nhận");
    // GA4 (27/11): đúng một sự kiện gui_bao_gia khi máy chủ đã nhận; không chứa họ tên, số điện thoại, email.
    const ev = await page.evaluate(() => ((window as unknown as { dataLayer?: Record<string, unknown>[] }).dataLayer ?? []).filter((x) => x.event === "gui_bao_gia"));
    expect(ev).toEqual([{ event: "gui_bao_gia", loai_form: "thiet-bi", trang_gui: "/novastar-h5/", san_pham: "Novastar H5" }]);
    expect(JSON.stringify(ev)).not.toMatch(new RegExp(`${sdt}|anh\\.thu|Anh Thử`));
    const r = await fetch(`${GOC}/api/yeu-cau-bao-gia?where[soDienThoai][equals]=${sdt}&depth=0`, { headers: { Authorization: `JWT ${qt.token}` } });
    const d = ((await r.json()) as { docs: Record<string, unknown>[] }).docs[0];
    expect(d).toMatchObject({ hoTen: "Anh Thử", sanPham: "Novastar H5", soLuong: 4, moTa: "Cần 4 bộ cho hội trường.", emailKhach: "anh.thu@congty.vn", trangGui: "/novastar-h5/" });
    await ctx.close();
  });
});
