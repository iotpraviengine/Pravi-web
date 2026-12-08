/**
 * FR-017 (T102) — điều hướng toàn site: menu trang con, trang chủ trỏ tới trang thật, /san-pham/, chạy khi tắt JS,
 * dùng được bằng bàn phím, CMS từ chối đường dẫn chết. Chạy ở cả 1440, 1024 và 390 px (ba project).
 */
import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";

nextEnv.loadEnvConfig(process.cwd());
const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
const CHO_SUA_CMS = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(GOC) && Boolean(process.env.FIXTURE_ADMIN_EMAIL);
const TRANG_CON = "/phan-mem-ledset/";

const laDiDong = (w: number | undefined) => (w ?? 1440) < 1100;

test("mọi liên kết menu trang con và chân trang trả 200, không chuyển hướng", async ({ page, request }) => {
  await page.goto(TRANG_CON);
  // Liên kết trong web (cột Liên hệ ở chân trang còn có tel:, Zalo, mailto — không thuộc phạm vi ca này).
  const href = (await page.locator("[data-menu] a[href], footer nav a[href]").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))])).filter((h) => !/^(tel:|mailto:|https?:)/.test(h));
  expect(href.length).toBeGreaterThan(15);
  for (const h of href) {
    expect(h, h).toMatch(/^\/[^/]/);
    const r = await request.get(h, { maxRedirects: 0 });
    expect(r.status(), h).toBe(200);
  }
});

test("menu trang con: mở menu con / nút Menu, Esc đóng và trả focus", async ({ page }) => {
  await page.goto(TRANG_CON);
  const w = page.viewportSize()?.width;
  if (laDiDong(w)) {
    const nut = page.getByText("Menu", { exact: true });
    await expect(page.locator("nav[aria-label='Menu chính']").first()).toBeHidden();
    await nut.click();
    const tam = page.locator("details[data-menu] nav[aria-label='Menu chính']");
    // Ngăn kéo (23/11): mỗi mục có con là một nhóm mở rộng — mở "Về SKV" rồi thấy mục con.
    await tam.locator("summary", { hasText: "Về SKV" }).click();
    await expect(tam.getByRole("link", { name: "Lời giới thiệu" })).toBeVisible(); // mục con của Về SKV (phương án B)
    // Không tràn ngang khi mở bảng menu.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(tam).toBeHidden();
    await expect(nut).toBeFocused();
  } else {
    const sp = page.locator("nav[data-menu] summary", { hasText: "Sản phẩm" });
    await sp.focus();
    await page.keyboard.press("Enter");
    const lk = page.locator("nav[data-menu]").getByRole("link", { name: "Đèn sân khấu", exact: true });
    await expect(lk).toBeVisible();
    // Mở mục khác thì mục trước đóng.
    await page.locator("nav[data-menu] summary", { hasText: "Về SKV" }).click();
    await expect(lk).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(page.locator("nav[data-menu] details[open]")).toHaveCount(0);
    await expect(page.locator("nav[data-menu] summary", { hasText: "Về SKV" })).toBeFocused();
    // Liên kết trang hiện tại được đánh dấu (Dự án: mục không có menu con).
    await page.goto("/cong-trinh/");
    await expect(page.locator("nav[data-menu] a[href='/cong-trinh/']")).toHaveAttribute("aria-current", "page");
  }
});

test.describe("tắt JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("menu vẫn mở và đi tới trang con", async ({ page }) => {
    await page.goto(TRANG_CON);
    if (laDiDong(page.viewportSize()?.width)) {
      await page.getByText("Menu", { exact: true }).click();
      await page.locator("details[data-menu] nav[aria-label='Menu chính'] summary", { hasText: "Sản phẩm" }).click();
    } else await page.locator("nav[data-menu] summary", { hasText: "Sản phẩm" }).click();
    const lk = page.locator("[data-menu]").getByRole("link", { name: "Đèn sân khấu", exact: true }).locator("visible=true").first();
    await lk.click();
    await expect(page).toHaveURL(/\/den-san-khau\/$/);
    await expect(page.locator("h1")).toHaveText(/Đèn Sân Khấu/i);
  });
});

test("trang chủ: thanh trên cùng dùng chung menu CMS (phương án B + Về SKV, chốt 21/11), trỏ tới trang thật và trả 200", async ({ page, request }) => {
  await page.goto("/");
  // Trang chủ mới (26/11) dùng đầu trang chung của site.
  const href = await page.locator('header nav[class*="ngang"] a[class*="_muc"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  // Người dùng 23/11: Tin tức là mục con của Tài nguyên. 25/11: Thương hiệu gộp vào bảng Sản phẩm, không đứng riêng.
  expect(href).toEqual(["/san-pham/", "/giai-phap/", "/cong-trinh/", "/tai-nguyen/", "/ve-skv-lighting/"]);
  for (const h of href) expect((await request.get(h, { maxRedirects: 0 })).status(), h).toBe(200);
  // Chân trang (tinh giản 23/11): 3 nhóm điều hướng (Sản phẩm, Khám phá, Về SKV) + cột liên hệ bấm được; hàng cuối có Sơ đồ trang.
  await expect(page.locator("footer nav[aria-label='Chân trang'] details > summary")).toHaveCount(3);
  // 25/11: không còn link gọi ở chân trang; số điện thoại là chữ trong dòng thông tin doanh nghiệp.
  await expect(page.locator("footer a[href^='tel:']")).toHaveCount(0);
  await expect(page.locator("footer")).toContainText("Điện thoại");
  await expect(page.locator("footer a[href^='mailto:']")).toHaveCount(1);
  await expect(page.locator("footer a[href^='https://zalo.me/']")).toHaveCount(1);
  await expect(page.locator("footer").getByRole("link", { name: "Sơ đồ trang" })).toHaveAttribute("href", "/so-do-trang/");
});

test("/san-pham/: 5 nhóm lớn theo loại thiết bị (trừ Màn hình LED) (sườn FR-018), đúng định danh tuyến cố định", async ({ page }) => {
  const r = await page.goto("/san-pham/");
  expect(r?.status()).toBe(200);
  await expect(page.locator("meta[name='skv:id']")).toHaveAttribute("content", "tuyen-co-dinh:san-pham");
  await expect(page.locator("h1")).toHaveText("Sản phẩm");
  // 28/11: nhóm lớn là ô "Nhóm thiết bị" của bộ lọc cột trái (lưới sản phẩm hiện ngay); nhóm Màn hình LED không bày ở đây.
  await expect(page.locator('form[aria-label="Lọc sản phẩm"] input[name="nhom"]:not([value=""]) + span')).toHaveText([
    "Bộ xử lý hình ảnh & điều khiển",
    "Linh kiện màn LED",
    "Đèn sân khấu",
    "Thiết bị hiệu ứng",
    "Vật tư tiêu hao",
  ]);
  // Thứ tự đề mục không nhảy cấp (h1 → h2).
  const cap = await page.locator("main h1, main h2, main h3").evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
  for (let i = 1; i < cap.length; i++) expect(cap[i] - cap[i - 1]).toBeLessThanOrEqual(1);
});

test("cột Danh mục sản phẩm ở trang nhóm: 5 nhóm lớn, không có Màn hình LED (Mạnh 08/12), nhánh đang xem còn đủ nhóm con", async ({ page }, ti) => {
  test.skip((page.viewportSize()?.width ?? 1440) < 1100, "cây danh mục ẩn trên màn hẹp");
  await page.goto("/den-san-khau/");
  const cay = page.locator('nav[aria-labelledby="cay-dm"]');
  await expect(cay.locator(":scope > ul > li > a > span:first-child")).toHaveText([
    "Bộ xử lý hình ảnh & điều khiển",
    "Linh kiện màn LED",
    "Đèn sân khấu",
    "Thiết bị hiệu ứng",
    "Vật tư tiêu hao",
  ]);
  await expect(cay.getByRole("link", { name: /Màn hình LED/ })).toHaveCount(0);
  expect(await cay.locator("ul ul a").count()).toBeGreaterThan(2);
  void ti;
});

test("breadcrumb theo cây sườn: sản phẩm theo nhóm chính, nhóm ứng dụng dưới Giải pháp, hãng dưới Thương hiệu", async ({ page }) => {
  const bc = async (u: string) => {
    await page.goto(u);
    return page.locator("nav[aria-label='Vị trí trang'] li").allInnerTexts();
  };
  expect(await bc("/novastar-h5/")).toEqual(["Trang chủ", "Sản phẩm", "Bộ xử lý hình ảnh & điều khiển", "Bộ xử lý hình ảnh", "NovaStar H5"]);
  expect(await bc("/man-hinh-led-phong-hop/")).toEqual(["Trang chủ", "Giải pháp", "Màn hình LED phòng họp"]);
  expect(await bc("/ds-series/")).toEqual(["Trang chủ", "Thương hiệu", "Ledman", "DS Series"]);
  // Nhóm lớn liệt kê sản phẩm của cả nhóm con (Switcher mới tạo có sản phẩm qua nhóm chính).
  await page.goto("/bo-xu-ly-hinh-anh-va-dieu-khien/");
  await expect(page.locator("main").getByText(/\d+ sản phẩm/).first()).toBeVisible();
});

test("trang tổng mục liệt kê trang con: Giải pháp, Thương hiệu, Dịch vụ, Tài nguyên", async ({ page, request }) => {
  const con = async (u: string) => {
    await page.goto(u);
    return page.locator("section[aria-labelledby='trong-muc'] a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  };
  // Sếp chốt 21/11: Hội trường, Phòng họp, Trường học lên trước. 25/11: /giai-phap/ là lưới ảnh "Theo không gian sử dụng".
  await page.goto("/giai-phap/");
  const gp = await page.locator("section[aria-labelledby='khong-gian'] a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  expect(gp.slice(0, 3)).toEqual(["/man-hinh-led-hoi-truong/", "/man-hinh-led-phong-hop/", "/giai-phap-man-hinh-led-truong-hoc/"]);
  // /thuong-hieu/ là mẫu tổng mục thương hiệu riêng (21/11): ô hãng dẫn tới trang hãng.
  await page.goto("/thuong-hieu/");
  expect(await page.locator("main a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toContain("/novastar/");
  expect(await con("/dich-vu/")).toEqual(["/lap-dat-man-hinh-led/", "/lap-dat-den-san-khau/", "/sua-chua-man-hinh-led/", "/cho-thue-man-hinh-led/"]);
  expect(await con("/tai-nguyen/")).toContain("/download-3/");
  // Catalogue PDF trên /tai-nguyen/ giữ đường dẫn cũ và tải được.
  const pdf = await page.locator("a[href$='.pdf']").first().getAttribute("href");
  expect((await request.get(pdf!, { maxRedirects: 0 })).status()).toBe(200);
});

test("tìm kiếm: ô ở đầu trang, 'h 2' ra NovaStar H2 trước, trang kết quả noindex", async ({ page }) => {
  await page.goto("/tim-kiem/?q=h%202");
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
  await expect(page.locator("#kq-san-pham + ul a").first()).toHaveText(/H2$/i);
  await page.goto("/tim-kiem/?q=khongcogi123");
  await expect(page.getByRole("status")).toContainText("Không tìm thấy");
});

test("trang sản phẩm: MỘT nút Yêu cầu báo giá, mở /bao-gia/ điền sẵn tên/mã; không link gọi (quyết định A 27/11)", async ({ page }) => {
  await page.goto("/novastar-h5/");
  await expect(page.locator('main a[href^="tel:"]')).toHaveCount(0);
  await expect(page.locator('main a[href^="/bao-gia/"]')).toHaveCount(1);
  await page.locator("main").getByRole("link", { name: "Yêu cầu báo giá" }).click();
  await expect(page).toHaveURL(/\/bao-gia\/\?sp=novastar-h5$/);
  await expect(page.getByRole("link", { name: "Novastar H5" })).toHaveAttribute("href", "/novastar-h5/");
  await expect(page.locator("input[name='trangGui']")).toHaveValue("/novastar-h5/");
  // Hộp liên hệ nút nổi (28/11) cũng có ô ẩn sanPham: chỉ kiểm form trang /bao-gia/.
  await expect(page.locator("#nhan-bao-gia input[name='sanPham']")).toHaveValue(/H5/);
  // Tham số lạ không lọt vào form.
  await page.goto("/bao-gia/?sp=../../x&nguon=https://example.com");
  await expect(page.locator("input[name='trangGui']")).toHaveValue("/bao-gia/");
});

test("CMS từ chối menu có đường dẫn chết hoặc ngoài web", async ({}, ti) => {
  test.skip(ti.project.name !== "may-tinh" || !CHO_SUA_CMS, "Sửa CMS — chạy một lần, chỉ trên bản thử của máy");
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: process.env.FIXTURE_BIEN_TAP_EMAIL, password: process.env.FIXTURE_BIEN_TAP_PASSWORD }),
  });
  const { token } = (await r.json()) as { token: string };
  const h = { "content-type": "application/json", authorization: `JWT ${token}` };
  const gui = (muc: unknown) => fetch(`${GOC}/api/globals/dieu-huong`, { method: "POST", headers: h, body: JSON.stringify({ muc }) });
  const chet = await gui([{ nhan: "Thử", url: "/khong-co-trang-nay-e2e/" }]);
  expect(chet.status).toBe(400);
  expect(JSON.stringify(await chet.json())).toContain("khong-co-trang-nay-e2e");
  const ngoai = await gui([{ nhan: "Thử", url: "https://example.com/" }]);
  expect(ngoai.status).toBe(400);
  // Menu không đổi sau hai lần từ chối.
  const g = (await (await fetch(`${GOC}/api/globals/dieu-huong?depth=0`)).json()) as { muc?: { url: string }[] };
  expect((g.muc ?? []).some((m) => m.url.includes("khong-co-trang-nay-e2e") || m.url.startsWith("http"))).toBe(false);
});

/** Rà độc lập Fable 5.2 (20/11) — S-04 … S-11. */
test.describe("rà Fable: menu, nhóm chính, tài nguyên, báo giá", () => {
  test("S-04: mỗi switcher chỉ ở hub Switcher, không lặp trong Bộ xử lý hình ảnh; hub cộng lại = nhóm lớn", async ({ page }) => {
    await page.goto("/switcher/");
    const sw = await page.locator("main a[href^='/'] h3").allInnerTexts();
    expect(sw.length).toBeGreaterThan(0);
    const bxl: string[] = [];
    for (let k = 1; k < 10; k++) {
      const r = await page.goto(`/bo-xu-ly-hinh-anh/${k > 1 ? `?trang=${k}` : ""}`);
      if (r?.status() !== 200) break;
      bxl.push(...(await page.locator("main a[href^='/'] h3").allInnerTexts()));
    }
    expect(bxl.length).toBeGreaterThan(0);
    expect(bxl.filter((t) => sw.includes(t))).toEqual([]);
    // 28/11: nhóm có mặt trong ô "Nhóm thiết bị" của /san-pham/, chọn vào có sản phẩm.
    await page.goto("/san-pham/?nhom=bo-xu-ly-hinh-anh-va-dieu-khien");
    await expect(page.locator('input[name="nhom"][value="bo-xu-ly-hinh-anh-va-dieu-khien"]')).toBeChecked();
    expect(await page.locator('section[aria-labelledby="kq-san-pham"] a[href^="/"]').count()).toBeGreaterThan(0);
  });

  test("S-05, S-06: bảng xổ nằm trong màn hình; Tab ra khỏi bảng thì bảng đóng", async ({ page }, ti) => {
    test.skip((page.viewportSize()?.width ?? 1440) < 1100, "menu ngang chỉ có ở ≥ 1100 px");
    await page.goto(TRANG_CON);
    await page.locator("nav[data-menu] summary", { hasText: "Giải pháp" }).click();
    const bang = page.locator("nav[data-menu] details[open] > div");
    const r = (await bang.boundingBox())!;
    expect(r.y + r.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    const cuoi = bang.locator("a").last();
    await cuoi.scrollIntoViewIfNeeded();
    await expect(cuoi).toBeInViewport();
    // Tab qua hết các liên kết trong bảng → focus ra ngoài → bảng đóng.
    await page.locator("nav[data-menu] summary", { hasText: "Giải pháp" }).focus();
    const soLk = await bang.locator("a").count();
    for (let i = 0; i <= soLk; i++) await page.keyboard.press("Tab");
    await expect(page.locator("nav[data-menu] details[open]")).toHaveCount(0);
    void ti;
  });

  test("S-07: /tai-nguyen/ có đủ mọi tài liệu PDF công khai, chia theo loại, không có tài liệu thử", async ({ page, request }) => {
    const api = (await (await request.get("/api/tai-lieu?where[file][exists]=true&limit=0&depth=0&pagination=false")).json()) as { docs: { ten: string }[] };
    await page.goto("/tai-nguyen/");
    const lk = page.locator("main a[href*='.pdf']"); // tệp tải lên CMS có đường dẫn .../x.pdf/ (dấu / cuối)
    await expect(lk).toHaveCount(api.docs.length);
    await expect(page.getByRole("heading", { name: "Catalogue" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText("Căn cứ thử");
  });

  test("S-09, S-10, S-11: nhóm mới có mô tả; /bao-gia/?… noindex; không còn nút báo giá (25/11)", async ({ page }) => {
    await page.goto("/switcher/");
    await expect(page.locator("meta[name='description']")).toHaveAttribute("content", /Switcher/);
    // Trang nhóm: đúng một nút "Yêu cầu báo giá" (cột phải) theo ngữ cảnh nhóm (quyết định A 27/11).
    await expect(page.locator('main a[href^="/bao-gia/"]')).toHaveCount(1);
    await expect(page.locator("main").getByRole("link", { name: /Yêu cầu báo giá/ })).toHaveAttribute("href", "/bao-gia/?nguon=switcher");
    // Trang tổng Sản phẩm: không nút báo giá.
    await page.goto("/san-pham/");
    await expect(page.locator('main a[href^="/bao-gia/"]')).toHaveCount(0);
    await page.goto("/lap-dat-man-hinh-led/");
    await expect(page.locator("nav[aria-label='Vị trí trang'] li").nth(1)).toHaveText("Dịch vụ");
    await expect(page.locator('main a[href^="/bao-gia/"]')).toHaveCount(0);
    await page.goto("/bao-gia/?nguon=lap-dat-man-hinh-led");
    await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
    await expect(page.locator("input[name='trangGui']")).toHaveValue("/lap-dat-man-hinh-led/");
  });
});

test("sơ đồ trang: 200, có các nhóm của menu và chính sách", async ({ page }) => {
  const r = await page.goto("/so-do-trang/");
  expect(r?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("Sơ đồ trang");
  await expect(page.locator("main h2")).toContainText(["Sản phẩm", "Giải pháp", "Chính sách"]);
  await expect(page.locator("main").getByRole("link", { name: "Đèn sân khấu", exact: true }).first()).toHaveAttribute("href", "/den-san-khau/");
});

test("bảng Sản phẩm có cột Thương hiệu chỉ gồm hãng trong sườn v5; không còn mục Thương hiệu riêng (25/11)", async ({ page }) => {
  await page.goto("/lien-he/");
  await expect(page.locator("nav[data-menu] > ul > li", { hasText: /^Thương hiệu/ })).toHaveCount(0);
  await expect(page.locator("nav[data-menu] details[data-goc='/san-pham/'] a[href='/thuong-hieu/']")).toHaveCount(1);
  const DS = ["NovaStar", "G-energy", "Pixelhue", "Ledman", "Yellow River", "MAGNIMAGE", "FILMBASE", "BOE MLED", "GLOSHINE", "DJPOWER", "MUXWAVE"];
  // Cột Thương hiệu trong bảng Sản phẩm (lưới logo, tên hãng ở aria-label).
  const ten = await page.locator("nav[data-menu] details[data-goc='/san-pham/'] ul a[aria-label]").evaluateAll((as) => as.map((a) => a.getAttribute("aria-label") ?? a.textContent ?? ""));
  expect(ten.length).toBeGreaterThan(0);
  for (const t of ten) expect(DS, t).toContain(t.trim());
  // Thứ tự theo sườn.
  const viTri = ten.map((t) => DS.indexOf(t.trim()));
  expect([...viTri].sort((a, b) => a - b)).toEqual(viTri);
});
