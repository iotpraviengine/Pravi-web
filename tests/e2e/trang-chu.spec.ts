/**
 * T059 — Trang chủ "từng cảnh" ở 1440 / 1024 / 390 px: đủ các cảnh của bản duyệt, 0 lỗi console, không tràn ngang,
 * gọi/Zalo ≤ 2 chạm, chạy được khi tắt JavaScript, form gửi được. So hình với bản duyệt làm bằng mắt (ảnh chụp lưu ở
 * du-lieu/bao-cao/trang-chu-<khổ>.png).
 */
import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";

nextEnv.loadEnvConfig(process.cwd());
const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
async function tokenQuanTri() {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: process.env.FIXTURE_ADMIN_EMAIL, password: process.env.FIXTURE_ADMIN_PASSWORD }),
  });
  return ((await r.json()) as { token: string }).token;
}
/** Ca sửa CMS chỉ chạy trên bản thử của máy (localhost), không bao giờ trên DB cần giữ (Codex P4-23). */
const CHO_SUA_CMS = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(GOC) && Boolean(process.env.FIXTURE_ADMIN_EMAIL);
const HE_THONG = ["id", "globalType", "createdAt", "updatedAt", "nguoiSua"];
const suaDuoc = (d: Record<string, unknown>) => Object.fromEntries(Object.entries(d).filter(([k]) => !HE_THONG.includes(k)));
/** Sửa tạm một global qua API (quyền quản trị). Chụp TOÀN BỘ trường sửa được; hàm trả về phục hồi và kiểm lại giống hệt. */
async function suaGlobalTam(slug: string, sua: Record<string, unknown>) {
  const token = await tokenQuanTri();
  const h = { "content-type": "application/json", authorization: `JWT ${token}` };
  const doc = async () => suaDuoc((await (await fetch(`${GOC}/api/globals/${slug}?depth=0`, { headers: h })).json()) as Record<string, unknown>);
  const banDau = await doc();
  const r = await fetch(`${GOC}/api/globals/${slug}`, { method: "POST", headers: h, body: JSON.stringify(sua) });
  expect(r.status, `sửa global ${slug}`).toBe(200);
  return async () => {
    const tra = await fetch(`${GOC}/api/globals/${slug}`, { method: "POST", headers: h, body: JSON.stringify(banDau) });
    expect(tra.status, `phục hồi global ${slug}`).toBe(200);
    expect(await doc(), `global ${slug} sau test giống hệt trước test`).toEqual(banDau);
  };
}

const CANH = ["#man-led", "#diem-anh", "#den-san-khau", "#san-pham", "#cong-trinh", "#doi-tac", "#quy-trinh", "#bao-gia"];

test("trang chủ: đủ cảnh, không lỗi console, không tràn ngang", async ({ page }, ti) => {
  const loi: string[] = [];
  page.on("console", (m) => m.type() === "error" && loi.push(m.text()));
  page.on("pageerror", (e) => loi.push(String(e)));
  const r = await page.goto("/");
  expect(r?.status()).toBe(200);
  for (const c of CANH) await expect(page.locator(c)).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sống động");
  await expect(page.locator("#doi-tac .logos img")).toHaveCount(10);
  // cuộn hết trang để các cảnh chạy (canvas, video, ảnh lười)
  for (let y = 0; y < 30; y++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(800);
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(tran, "tràn ngang").toBeLessThanOrEqual(0);
  // Bỏ qua lỗi tải video do trình duyệt tự hủy khi cuộn nhanh (không phải lỗi trang).
  expect(loi.filter((x) => !/net::ERR_ABORTED|media resource/i.test(x))).toEqual([]);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `du-lieu/bao-cao/trang-chu-${ti.project.name}.png` });
});

test("đầu trang: Xem sản phẩm + Nhận báo giá (mở /bao-gia/); cuối trang: Nhận báo giá · Gọi · Nhắn Zalo", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero__copy .actions a")).toHaveText(["Xem sản phẩm", "Nhận báo giá"]);
  await expect(page.locator('.hero__copy a[href="/bao-gia/"]')).toBeVisible();
  await expect(page.locator('.nav__cta[href="/bao-gia/"]')).toBeVisible();
  await expect(page.locator("#bao-gia .close__links a.btn")).toHaveText(["Nhận báo giá", /^Gọi /, "Nhắn Zalo"]);
  await expect(page.locator('#bao-gia a[href^="https://zalo.me/"]')).toHaveCount(1);
});

test("tắt JavaScript: đủ chữ, ảnh tĩnh, gọi/Zalo, form gửi được", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('#bao-gia a[href^="tel:"]').first()).toBeVisible();
  await expect(page.locator('#bao-gia a[href^="https://zalo.me/"]')).toBeVisible();
  await expect(page.locator("form#nhan-bao-gia")).toHaveAttribute("action", "/api/bao-gia");
  await expect(page.locator("form#nhan-bao-gia")).toHaveAttribute("method", "post");
  await ctx.close();
});

test("form trang chủ (có JS): số sai báo lỗi cạnh ô; đúng → “Đã nhận”", async ({ page }, ti) => {
  test.skip(ti.project.name !== "may-tinh", "Gửi thật — chạy một lần");
  // IP giả riêng cho mỗi lần chạy (Caddy máy tính tin X-Forwarded-For mạng riêng): không dính giới hạn 5 lần/10 phút của lần chạy trước.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${1 + Math.floor(Math.random() * 250)}` });
  await page.goto("/#nhan-bao-gia");
  await page.waitForFunction(() => Boolean((window as unknown as { skvSoi?: unknown }).skvSoi));
  await page.fill('form#nhan-bao-gia input[name="soDienThoai"]', "abc");
  await page.click("form#nhan-bao-gia button[type=submit]");
  await expect(page.locator("#phone-msg")).toBeVisible();
  await page.fill('form#nhan-bao-gia input[name="soDienThoai"]', `09${String(Date.now()).slice(-8)}`);
  await page.click("form#nhan-bao-gia button[type=submit]");
  await expect(page.locator(".quote__done")).toBeVisible();
});

/* ---------- hồi quy rà soát Codex Phase 4 ---------- */

test("P4-15: mọi liên kết nội bộ trên trang chủ đều tới trang có thật (không 404)", async ({ page, request }, ti) => {
  test.skip(ti.project.name !== "may-tinh", "Kiểm liên kết — chạy một lần");
  await page.goto("/");
  const ds = await page.$$eval('a[href^="/"]', (as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
  expect(ds.length).toBeGreaterThan(5);
  for (const u of ds) {
    const r = await request.get(u); // theo 301 tới phản hồi cuối
    expect(r.status(), u).toBeLessThan(400);
  }
});

test("P4-15: xóa URL “màn LED” trong CMS → CTA dùng tuyến mặc định nếu tuyến đó sống", async ({ page, request }, ti) => {
  test.skip(ti.project.name !== "may-tinh" || !CHO_SUA_CMS, "Sửa CMS — chạy một lần, chỉ trên bản thử của máy");
  const macDinhSong = (await request.get("/man-hinh-led/")).status() < 400;
  const khoiPhuc = await suaGlobalTam("trang-chu", { lienKetManLed: "" });
  try {
    await page.goto("/");
    await expect(page.locator('a.more[href="/man-hinh-led/"]')).toHaveCount(macDinhSong ? 1 : 0);
  } finally {
    await khoiPhuc();
  }
});

test("P4-15: URL trong CMS mang query lạ → CTA dùng đường dẫn chuẩn, không giữ query", async ({ page, request }, ti) => {
  test.skip(ti.project.name !== "may-tinh" || !CHO_SUA_CMS, "Sửa CMS — chạy một lần, chỉ trên bản thử của máy");
  expect((await request.get("/man-hinh-led/?trang=999999")).status()).toBe(404); // tiền đề: query này làm hỏng đích
  const khoiPhuc = await suaGlobalTam("trang-chu", { lienKetManLed: "/man-hinh-led/?trang=999999" });
  try {
    await page.goto("/");
    await expect(page.locator('a.more[href*="trang=999999"]')).toHaveCount(0);
    const ds = await page.$$eval('a[href^="/"]', (as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
    for (const u of ds) expect((await request.get(u)).status(), u).toBeLessThan(400);
  } finally {
    await khoiPhuc();
  }
});

test("P4-12: nút dừng hiệu ứng điều khiển chung mọi chuyển động; tắt JS thì dải ảnh đứng yên", async ({ page, browser }) => {
  await page.goto("/");
  const nut = page.locator(".nut-dung--chu");
  await nut.scrollIntoViewIfNeeded();
  // Sơ đồ phải đang THỰC SỰ chuyển động trước khi bấm dừng (Codex P4-21 lượt 3).
  await page.locator(".tile--proc").scrollIntoViewIfNeeded();
  const xung = page.locator(".net.live .net__lines .pulse").first();
  await expect(xung).toHaveCount(1, { timeout: 10_000 });
  const ttXung = () => xung.evaluate((e) => ({ ten: getComputedStyle(e).animationName, tt: getComputedStyle(e).animationPlayState }));
  expect(await ttXung()).toEqual({ ten: "chay", tt: "running" });
  const icon = (sel: string) => page.locator(sel).evaluate((b) => ({ dung: getComputedStyle(b.querySelector(".i-dung")!).display, chay: getComputedStyle(b.querySelector(".i-chay")!).display }));
  expect(await icon(".nut-dung--chu")).toEqual({ dung: "inline", chay: "none" });
  await nut.evaluate((b: HTMLButtonElement) => b.click()); // không cuộn: sơ đồ vẫn trong khung, còn .live
  await expect(page.locator("html")).toHaveClass(/dung-hieu-ung/);
  expect(await ttXung()).toEqual({ ten: "chay", tt: "paused" });
  for (const s of [".hero__pause", ".nut-dung--canh", ".nut-dung--chu"]) expect(await icon(s), s).toEqual({ dung: "none", chay: "inline" });
  await expect(page.locator(".hero__pause")).toHaveAttribute("aria-label", "Chạy lại hiệu ứng chuyển động");
  await expect(page.locator(".nut-dung--canh")).toHaveAttribute("aria-label", "Chạy lại hiệu ứng chuyển động");
  await expect(nut).toContainText("Chạy lại hiệu ứng"); // chữ nhìn thấy khớp hành động
  expect(await page.locator(".marq__row").first().evaluate((e) => getComputedStyle(e).animationPlayState)).toBe("paused");
  await nut.click();
  await expect(page.locator("html")).not.toHaveClass(/dung-hieu-ung/);
  await expect(nut).toContainText("Dừng hiệu ứng");
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p2 = await ctx.newPage();
  await p2.goto("/");
  expect(await p2.locator(".marq__row").first().evaluate((e) => getComputedStyle(e).animationName)).toBe("none");
  await expect(p2.locator(".marq__toggle")).toBeHidden();
  await ctx.close();
});

const choKhoiDong = (page: import("@playwright/test").Page) => page.waitForFunction(() => Boolean((window as unknown as { skvSoi?: unknown }).skvSoi));

test("P4-13: canvas hotline dùng số từ CMS; form trang chủ có tóm tắt lỗi cho nhiều ô", async ({ page }) => {
  await page.goto("/#nhan-bao-gia");
  await choKhoiDong(page); // canh.ts tải bất đồng bộ — chờ gắn xong trình xử lý form
  const tel = await page.locator(".ledwall").getAttribute("href");
  const so = await page.locator(".ledwall").getAttribute("data-hotline");
  expect(so && tel && tel.replace(/\D/g, "") === so.replace(/\D/g, "")).toBe(true);
  await page.fill('form#nhan-bao-gia input[name="soDienThoai"]', "abc");
  await page.fill('form#nhan-bao-gia input[name="dienTich"]', "1");
  await page.evaluate(() => ((document.querySelector('form#nhan-bao-gia input[name="dienTich"]') as HTMLInputElement).value = "1,2,3"));
  // Gửi bằng Enter: rời ô diện tích sai làm dòng báo lỗi hiện ra và đẩy nút gửi xuống (hành vi của bản duyệt).
  await page.press('form#nhan-bao-gia input[name="dienTich"]', "Enter");
  const tt = page.locator(".quote__tomtat");
  await expect(tt).toBeVisible();
  await expect(tt).toContainText("Còn 2 chỗ cần sửa");
  await expect(tt).toBeFocused();
});

test("P4-14: link bỏ qua hiện khi focus; nút Zalo nổi mở hộp nhắn, Esc đóng", async ({ page }) => {
  await page.goto("/lien-he/");
  await page.keyboard.press("Tab");
  const skip = page.locator(".skip-link");
  await expect(skip).toBeFocused();
  const hop = await skip.boundingBox();
  expect(hop && hop.y >= 0 && hop.height > 10).toBe(true);
  // Người dùng 22/11: Zalo là nút nổi bên phải, bấm mở hộp có "Mở Zalo chat" (Popover API, không cần JS).
  const nut = page.getByRole("button", { name: "Nhắn Zalo cho SKV" });
  await expect(nut).toBeVisible();
  await nut.click();
  const hopZalo = page.locator("#hop-zalo");
  await expect(hopZalo).toBeVisible();
  await expect(hopZalo.getByRole("link", { name: "Mở Zalo chat" })).toHaveAttribute("href", /^https:\/\/zalo\.me\/\d+$/);
  await page.keyboard.press("Escape");
  await expect(hopZalo).toBeHidden();
  await expect(nut).toBeFocused();
});

test("P4-21: dừng từ đầu trang rồi cuộn tới sân khấu → chữ và CTA vẫn hiện; chạy lại → video hiệu ứng tiếp tục", async ({ page }) => {
  await page.goto("/");
  await choKhoiDong(page);
  await page.locator(".hero__pause").click();
  await expect(page.locator("html")).toHaveClass(/dung-hieu-ung/);
  // Cuộn từng bước như người dùng (một bước nhảy vượt ngưỡng 50% thì IntersectionObserver không báo).
  const dich = await page.locator("#den-san-khau").evaluate((e) => e.getBoundingClientRect().top + scrollY);
  for (let y = 0; y <= dich; y += 200) {
    await page.evaluate((yy) => scrollTo(0, yy), y);
    await page.waitForTimeout(30);
  }
  await page.evaluate((yy) => scrollTo(0, yy), dich);
  await expect(page.locator(".cp--stage")).toHaveClass(/\bon\b/);
  await expect(page.locator(".cp--stage a").first()).toBeVisible();
  // Bỏ dừng ngay tại khối video hiệu ứng: video chạy tiếp mà không cần cuộn ra vào.
  await page.locator(".tile--fx").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  // Bấm mà KHÔNG cuộn (như dùng bàn phím/trình đọc màn hình): trên điện thoại nút nằm xa khối video, click của Playwright
  // sẽ cuộn video ra khỏi màn hình (khi đó video dừng là đúng).
  const bam = () => page.locator(".nut-dung--chu").evaluate((b: HTMLButtonElement) => b.click());
  await bam();
  await expect(page.locator("html")).not.toHaveClass(/dung-hieu-ung/);
  await expect.poll(() => page.locator(".tile__video").evaluate((v: HTMLVideoElement) => v.readyState >= 2), { timeout: 15_000 }).toBe(true);
  await expect.poll(() => page.locator(".tile__video").evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 5_000 }).toBe(true);
  await bam();
  await expect.poll(() => page.locator(".tile__video").evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await bam();
  await expect.poll(() => page.locator(".tile__video").evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 5_000 }).toBe(true);
});

test("P4-10: chunk JavaScript không tải được → trang ở bản tĩnh, mọi khối nội dung hiện", async ({ page }) => {
  await page.route(/\/_next\/static\/chunks\/.*\.js/, (r) => r.abort());
  await page.goto("/");
  await page.waitForTimeout(1_500);
  expect(await page.locator("html").getAttribute("class")).not.toMatch(/\bjs\b/);
  const an = await page.$$eval(".rv", (ds) => ds.filter((d) => getComputedStyle(d).opacity === "0" || getComputedStyle(d).visibility === "hidden").length);
  expect(an, "không khối .rv nào bị ẩn").toBe(0);
  await expect(page.locator("#bao-gia form")).toBeVisible();
});

test("P4-10: chunk tải được nhưng khởi tạo hiệu ứng lỗi → về bản tĩnh; tải bình thường thì lớp js có ngay từ HTML đầu (không nhảy bố cục)", async ({ page }) => {
  // Làm hỏng khởi tạo: chặn querySelector('.sc--stage') trả null → canh.ts ném lỗi giữa chừng.
  await page.addInitScript(() => {
    const goc = Document.prototype.querySelector;
    Document.prototype.querySelector = function (this: Document, s: string) {
      return s === ".sc--stage" ? null : goc.call(this, s);
    } as typeof Document.prototype.querySelector;
  });
  await page.goto("/");
  await expect.poll(() => page.locator("html").getAttribute("class"), { timeout: 15_000 }).not.toMatch(/\bjs\b/);
  // Chờ hết hiệu ứng mờ dần (transition opacity) rồi mới kết luận: mọi khối .rv phải hiện hẳn.
  const soAn = () => page.$$eval(".rv", (ds) => ds.filter((d) => Number(getComputedStyle(d).opacity) < 1 || getComputedStyle(d).visibility === "hidden").length);
  await expect.poll(soAn, { timeout: 5_000 }).toBe(0);
});

test("P4-10: tải bình thường → lớp js có từ lúc phân tích HTML (trước hydration), không nhảy bố cục (CLS < 0,1)", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __jsLucDCL?: boolean; __cls: number };
    w.__cls = 0;
    document.addEventListener("DOMContentLoaded", () => (w.__jsLucDCL = document.documentElement.classList.contains("js")));
    new PerformanceObserver((ds) => {
      for (const e of ds.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  const loi: string[] = [];
  page.on("pageerror", (e) => loi.push(String(e)));
  await page.goto("/");
  await choKhoiDong(page);
  await page.waitForTimeout(1_500);
  const kq = await page.evaluate(() => window as unknown as { __jsLucDCL?: boolean; __cls: number }).then(() =>
    page.evaluate(() => ({ js: (window as unknown as { __jsLucDCL?: boolean }).__jsLucDCL, cls: (window as unknown as { __cls: number }).__cls })),
  );
  expect(loi).toEqual([]);
  expect(kq.js, "lớp js có ngay khi phân tích xong HTML").toBe(true);
  expect(kq.cls).toBeLessThan(0.1);
});

test("P4-10: chunk treo (không error, không load) → bản tĩnh trong hạn tuyệt đối 15 giây", async ({ page }) => {
  test.setTimeout(60_000);
  await page.route(/\/_next\/static\/chunks\/.*\.js/, () => {
    /* không trả lời: yêu cầu treo mãi */
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  expect(await page.locator("html").getAttribute("class")).toMatch(/\bjs\b/); // đang chờ khởi động
  await expect.poll(() => page.locator("html").getAttribute("class"), { timeout: 20_000, intervals: [1_000] }).not.toMatch(/\bjs\b/);
  const soAn = () => page.$$eval(".rv", (ds) => ds.filter((d) => Number(getComputedStyle(d).opacity) < 1 || getComputedStyle(d).visibility === "hidden").length);
  await expect.poll(soAn, { timeout: 5_000 }).toBe(0);
  await expect(page.locator("#bao-gia form")).toBeVisible();
});

test("P4-20: khung 3D đo đúng kích thước trước khung hình đầu", async ({ page }) => {
  await page.goto("/");
  await choKhoiDong(page);
  // Kiểm khả năng WebGL 2 ĐỘC LẬP; có thì 3D BẮT BUỘC khởi tạo được (Codex P4-20 lượt 3).
  const coWebgl2 = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));
  test.skip(!coWebgl2, "Trình duyệt thử không có WebGL 2 — giữ bản 2D");
  await page.locator("#diem-anh").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.documentElement.classList.contains("co-3d"), null, { timeout: 15_000 });
  const kq = await page.evaluate(() => {
    const h = (window as unknown as { __h3: { cam: { aspect: number }; renderer: { domElement: HTMLCanvasElement; getPixelRatio(): number } } }).__h3;
    const c = h.renderer.domElement, r = c.getBoundingClientRect(), pr = h.renderer.getPixelRatio();
    return { bw: c.width, bh: c.height, w: Math.round(r.width * pr), hh: Math.round(r.height * pr), aspect: h.cam.aspect, ty: r.width / r.height };
  });
  expect(Math.abs(kq.bw - kq.w)).toBeLessThanOrEqual(1);
  expect(Math.abs(kq.bh - kq.hh)).toBeLessThanOrEqual(1);
  expect(Math.abs(kq.aspect - kq.ty)).toBeLessThan(0.01);
});

test("P4-13: canvas vẽ đúng hotline trong CMS (số thử khác mặc định)", async ({ page }, ti) => {
  test.skip(ti.project.name !== "may-tinh" || !CHO_SUA_CMS, "Sửa CMS — chạy một lần, chỉ trên bản thử của máy");
  const SO_THU = "0901 234 567";
  const khoiPhuc = await suaGlobalTam("lien-he", { hotline: SO_THU });
  try {
    await page.addInitScript(() => {
      const w = window as unknown as { __chuVe: string[] };
      w.__chuVe = [];
      const goc = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (txt: string, ...rest: [number, number, number?]) {
        w.__chuVe.push(String(txt));
        return goc.call(this, txt, ...rest);
      };
    });
    await page.goto("/");
    await choKhoiDong(page);
    await page.locator(".ledwall").scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __chuVe: string[] }).__chuVe), { timeout: 10_000 }).toContain(SO_THU);
    expect(await page.evaluate(() => (window as unknown as { __chuVe: string[] }).__chuVe)).not.toContain("0968 240 789");
  } finally {
    await khoiPhuc();
  }
});

test("P4-14: menu ngang trên điện thoại có vùng chạm ≥ 44 px", async ({ page }, ti) => {
  test.skip(ti.project.name !== "dien-thoai", "Menu ngang chỉ có ở khổ hẹp");
  await page.goto("/");
  await choKhoiDong(page);
  const cao = await page.$$eval(".canh .nav__links a", (as) => as.filter((a) => a.getClientRects().length).map((a) => a.getBoundingClientRect().height));
  expect(cao.length).toBeGreaterThan(0);
  for (const h of cao) expect(h).toBeGreaterThanOrEqual(44);
});
