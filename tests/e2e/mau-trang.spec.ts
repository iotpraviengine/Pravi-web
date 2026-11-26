/**
 * Mọi mẫu trang (thay T086 từ 21/11 — hiến pháp 2.0.0 bỏ yêu cầu chạy khi tắt JavaScript): có H1, nội dung chính, liên kết
 * báo giá/điện thoại, ảnh có nguồn, không tràn ngang; cùng sitemap, robots, llms.txt, JSON-LD (T082, T083) và 404 (T084).
 * Mẫu trang lấy từ API công khai (bản đầu tiên đã xuất bản của mỗi loại), nên chạy được trên mọi DB thử. Chỉ đọc.
 */
import { expect, test, type APIRequestContext } from "@playwright/test";

/** Đường dẫn chuẩn của bản đầu tiên khách đọc được trong một collection (hoặc null nếu trống). */
async function mau(request: APIRequestContext, loai: string, where = ""): Promise<string | null> {
  const r = await request.get(`/api/${loai}?limit=10&depth=0&sort=-updatedAt${where}`);
  if (!r.ok()) return null;
  // Lấy bản đầu tiên CÓ trang riêng trả 200 (công trình có thể chỉ hiện qua bài dự án).
  for (const d of ((await r.json()) as { docs: { slug?: string }[] }).docs) {
    if (!d.slug) continue;
    if ((await request.get(`/${d.slug}/`, { maxRedirects: 0 })).status() === 200) return `/${d.slug}/`;
  }
  return null;
}

const CO_DINH: [string, string][] = [
  ["trang chủ", "/"],
  ["sản phẩm", "/san-pham/"],
  ["lọc sản phẩm", "/san-pham/?hang=novastar"],
  ["tin tức", "/tin-tuc/"],
  ["công trình", "/cong-trinh/"],
  ["tài nguyên", "/tai-nguyen/"],
  ["liên hệ", "/lien-he/"],
  ["báo giá", "/bao-gia/"],
  ["tìm kiếm", "/tim-kiem/?q=novastar"],
];

const DONG: [string, string, string?][] = [
  ["trang sản phẩm", "san-pham"],
  ["nhóm sản phẩm", "nhom-san-pham", "&where[loaiNhom][equals]=loai-thiet-bi"],
  ["chuyên mục", "chuyen-muc"],
  ["bài viết", "bai-viet"],
  ["trang tĩnh", "trang"],
  ["công trình", "cong-trinh"],
];

async function kiemTrang(page: import("@playwright/test").Page, duong: string) {
  const r = await page.goto(duong);
  expect(r?.status(), duong).toBe(200);
  await expect(page.locator("h1").first()).toBeVisible();
  // Nội dung chính có chữ thật (không phải khung trống chờ JS).
  const chu = ((await page.locator("main").first().textContent()) ?? "").replace(/\s+/g, " ").trim();
  expect(chu.length, duong).toBeGreaterThan(80);
  // Ảnh trong nội dung chính có nguồn thật.
  const anhKhongNguon = await page.locator("main img").evaluateAll((im) => im.filter((i) => !(i as HTMLImageElement).getAttribute("src") && !(i as HTMLImageElement).getAttribute("srcset")).length);
  expect(anhKhongNguon, duong).toBe(0);
  // Luôn có đường liên hệ: Zalo, nút báo giá (trang sản phẩm, nhóm) hoặc form.
  expect(await page.locator('a[href*="zalo.me/"], a[href^="/bao-gia/"], form[action="/api/bao-gia"]').count(), duong).toBeGreaterThan(0);
  // 25/11 (người dùng): không còn link / nút gọi điện, trừ trang Liên hệ và Báo giá (số dạng chữ).
  if (!/^\/(lien-he|bao-gia)\//.test(duong)) {
    expect(await page.locator('a[href^="tel:"]:visible').count(), `${duong} còn link gọi`).toBe(0);
  }
  // Không tràn ngang.
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(tran, duong).toBeLessThanOrEqual(1);
}

test.describe("mọi mẫu trang", () => {
  for (const [ten, duong] of CO_DINH) {
    test(`${ten} ${duong}`, async ({ page }) => kiemTrang(page, duong));
  }
  for (const [ten, loai, where] of DONG) {
    test(`${ten} (mẫu từ ${loai})`, async ({ page, request }) => {
      const duong = await mau(request, loai, where);
      test.skip(!duong, `chưa có ${loai} đã xuất bản`);
      await kiemTrang(page, duong!);
    });
  }

  test("thẻ sản phẩm không bị ảnh kéo cao (Fable U-01): khung ảnh vuông ở trang nhóm và sản phẩm liên quan", async ({ page }) => {
    // Đo khung ảnh .theAnh (aspect-ratio 1), không đo cả thẻ — tên dài ở 390 px làm thẻ cao hơn mà không phải lỗi.
    for (const duong of ["/bo-xu-ly-hinh-anh/", "/novastar-h5/"]) {
      await page.goto(duong);
      const khung = page.locator('main a > span[class*="theAnh"]');
      expect(await khung.count(), duong).toBeGreaterThan(0);
      // Khung ảnh đúng tỷ lệ khai báo trong CSS (vuông ở trang nhóm, 4:3 ở thẻ trang sản phẩm theo bản mẫu H2 26/11), không bị ảnh kéo cao.
      const lech = await khung.evaluateAll((ds) =>
        ds.map((d) => {
          const r = d.getBoundingClientRect();
          const [a, b] = (getComputedStyle(d).aspectRatio || "1").split("/").map((x) => Number(x.trim()) || 1);
          return Math.abs(r.height - (r.width * (b ?? 1)) / a);
        }),
      );
      expect(Math.max(...lech), duong).toBeLessThanOrEqual(2);
    }
  });

  test("404 thật có ô tìm kiếm và nhóm sản phẩm; tìm được", async ({ page }) => {
    const r = await page.goto("/khong-co-trang-nay-xyz/");
    expect(r?.status()).toBe(404);
    expect(r?.headers()["x-robots-tag"]).toContain("noindex");
    await expect(page.getByRole("link", { name: "Màn hình LED" })).toBeVisible();
    await page.getByLabel("Tìm sản phẩm hoặc bài viết").fill("novastar h5");
    await page.getByRole("button", { name: "Tìm" }).click();
    await expect(page).toHaveURL(/\/tim-kiem\/\?q=novastar/);
    await expect(page.locator('main a[href="/novastar-h5/"]').first()).toBeVisible();
  });
});

test.describe("sitemap, robots, llms.txt (T082)", () => {
  test.beforeEach(({}, ti) => test.skip(ti.project.name !== "may-tinh", "Kiểm một lần"));
  test("sitemap: URL tuyệt đối có / cuối, không hreflang, không trang noindex/đã gỡ", async ({ request }) => {
    const r = await request.get("/sitemap.xml");
    expect(r.ok()).toBe(true);
    const xml = await r.text();
    expect(xml).not.toContain("hreflang");
    expect(xml).not.toContain("xhtml:link");
    const loc = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(loc.length).toBeGreaterThan(500);
    expect(new Set(loc).size).toBe(loc.length);
    for (const u of loc) {
      const p = new URL(u).pathname;
      expect(p.endsWith("/") || /\.[a-z0-9]+$/.test(p), u).toBe(true);
      expect(p).not.toMatch(/^\/(tim-kiem|xem-truoc|admin|api)\//);
    }
    // Lấy mẫu: mỗi URL thử trả 200 (không 301/404/410).
    const mauThu = loc.filter((_, i) => i % Math.ceil(loc.length / 25) === 0);
    for (const u of mauThu) {
      const res = await request.get(new URL(u).pathname, { maxRedirects: 0 });
      expect(res.status(), u).toBe(200);
    }
  });

  test("đường dẫn có đuôi tệp không có thật → 404; sitemap Rank Math cũ → 301 một bước; tệp hệ thống vẫn 200", async ({ request }) => {
    for (const p of ["/wp-login.php", "/xmlrpc.php", "/wp-content/themes/flatsome/style.css", "/khong-co.html", "/.env"]) {
      const r = await request.get(p, { maxRedirects: 0 });
      expect([404, 410], p).toContain(r.status());
    }
    for (const p of ["/sitemap_index.xml", "/post-sitemap.xml", "/product-sitemap2.xml"]) {
      const r = await request.get(p, { maxRedirects: 0 });
      expect(r.status(), p).toBe(301);
      expect(new URL(r.headers().location, "http://x").pathname, p).toBe("/sitemap.xml");
    }
    for (const p of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/favicon.ico", "/icon.png", "/apple-icon.png", "/images/brand/skv-logo-cam.svg", "/images/brand/skv-logo-trang.svg"]) {
      expect((await request.get(p, { maxRedirects: 0 })).status(), p).toBe(200);
    }
  });

  test("robots chặn /admin, /api, /tim-kiem; trỏ sitemap", async ({ request }) => {
    const t = await (await request.get("/robots.txt")).text();
    for (const d of ["/admin", "/api/", "/tim-kiem/"]) expect(t).toContain(`Disallow: ${d}`);
    expect(t).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
  });

  test("llms.txt có hãng chính và nhóm sản phẩm, không còn bản tiếng Anh/Trung", async ({ request }) => {
    const r = await request.get("/llms.txt");
    expect(r.headers()["content-type"]).toContain("text/plain");
    const t = await r.text();
    expect(t).toMatch(/^# SKV Lighting/);
    expect(t).toMatch(/Hãng chính: NovaStar/i);
    expect(t).toContain("/san-pham/");
    expect(t).not.toMatch(/tiếng Anh|tiếng Trung|\/en\/|\/zh\//);
  });

  test("JSON-LD trang chủ: Organization + WebSite có SearchAction", async ({ request }) => {
    const html = await (await request.get("/")).text();
    const khoi = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as { "@graph": { "@type": string | string[] }[] });
    const loai = khoi.flatMap((k) => k["@graph"].flatMap((n) => n["@type"]));
    expect(loai).toEqual(expect.arrayContaining(["Organization", "LocalBusiness", "WebSite"]));
    expect(html).toContain("/tim-kiem/?q={search_term_string}");
  });
});
