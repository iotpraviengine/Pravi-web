import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

/**
 * T081 — quickstart 8 (FR-013, FR-014): tìm kiếm cho kết quả đúng ở top 3; bộ lọc chỉ trả sản phẩm thỏa mọi điều kiện, số đếm
 * khớp, URL chia sẻ được, chạy khi tắt JavaScript, trang lọc không cho Google lập chỉ mục.
 */
type Ca = { q: string; slug?: string; tenChua?: string };
const fixture = JSON.parse(readFileSync(new URL("../fixtures/tim-kiem.json", import.meta.url), "utf8")) as { ca: Ca[] };

test.describe("tìm kiếm — top 3 (tests/fixtures/tim-kiem.json)", () => {
  for (const ca of fixture.ca) {
    test(`"${ca.q}"`, async ({ request }) => {
      const r = await request.get(`/tim-kiem/?q=${encodeURIComponent(ca.q)}`);
      expect(r.status()).toBe(200);
      const html = await r.text();
      const khoi = html.split('id="kq-san-pham"')[1]?.split("</section>")[0] ?? "";
      const dau = [...khoi.matchAll(/<a href="\/([^"]+)\/">([^<]+)<\/a>/g)].slice(0, 3).map((m) => ({ slug: m[1], ten: m[2] }));
      expect(dau.length, "có ít nhất một sản phẩm").toBeGreaterThan(0);
      if (ca.slug) expect(dau.map((d) => d.slug)).toContain(ca.slug);
      if (ca.tenChua) for (const d of dau) expect(d.ten.toLowerCase(), d.slug).toContain(ca.tenChua.toLowerCase());
    });
  }
});

test.describe("bộ lọc /san-pham/", () => {
  // Môi trường thử (SITE_ENV=thu) gắn noindex cho MỌI trang, nên chỉ kiểm được nhánh "có lọc": tiêu đề riêng + noindex.
  test("trang lọc noindex, tiêu đề riêng, không canonical trỏ trang khác (P7-07)", async ({ page }) => {
    await page.goto("/san-pham/");
    await expect(page).toHaveTitle(/^Sản phẩm/);
    await page.goto("/san-pham/?nhom=man-hinh-led");
    await expect(page).toHaveTitle(/^Lọc sản phẩm/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test("số đếm của lựa chọn = số kết quả khi chọn nó; hãng: mọi thẻ đúng hãng", async ({ page }) => {
    await page.goto("/san-pham/?nhom=man-hinh-led");
    const opt = page.locator("#loc-hang option").nth(1);
    const nhan = (await opt.textContent()) ?? "";
    const giaTri = (await opt.getAttribute("value")) ?? "";
    const so = Number(nhan.match(/\(([\d.]+)\)\s*$/)?.[1].replace(/\./g, ""));
    expect(so).toBeGreaterThan(0);
    await page.goto(`/san-pham/?nhom=man-hinh-led&hang=${giaTri}`);
    await expect(page.getByRole("status")).toContainText(`${so.toLocaleString("vi-VN")} sản phẩm`);
    const tenHang = nhan.replace(/\s*\([\d.]+\)\s*$/, "");
    const hangThe = await page.locator('section[aria-labelledby="kq-loc"] a p').allTextContents();
    expect(hangThe.length).toBe(Math.min(so, 60));
    for (const h of hangThe) expect(h).toBe(tenHang);
  });

  test("hãng chính đứng đầu ô Hãng và đầu kết quả (sếp 21/11)", async ({ page }) => {
    await page.goto("/san-pham/");
    const hang = await page.locator("#loc-hang option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
    expect(hang.slice(0, 2)).toEqual(["novastar", "pixelhue"]);
    expect(hang.indexOf("boe-mled") === -1 ? hang.indexOf("boe") : hang.indexOf("boe-mled")).toBe(2);
    await page.goto("/san-pham/?nhom=bo-xu-ly-hinh-anh");
    await expect(page.locator('section[aria-labelledby="kq-loc"] a p').first()).toHaveText(/novastar/i);
  });

  test("bộ lọc chưa có dữ liệu đã đối chiếu thì ghi rõ, không bịa giá trị", async ({ page }) => {
    await page.goto("/san-pham/");
    for (const id of ["#loc-moiTruong", "#loc-buoc"]) {
      const o = page.locator(id);
      const soLuaChon = await o.locator("option").count();
      if (soLuaChon === 1) {
        await expect(o).toBeDisabled();
        await expect(page.locator(`${id}-ghi`)).toContainText("đã đối chiếu tài liệu hãng");
      } else {
        // Có dữ liệu: mọi lựa chọn hiện ra đều có số > 0.
        for (const t of (await o.locator("option").allTextContents()).slice(1)) expect(Number(t.match(/\(([\d.]+)\)/)?.[1].replace(/\./g, ""))).toBeGreaterThan(0);
      }
    }
  });

  test("quickstart 8: Màn hình LED + ngoài trời + 3–6 mm chỉ trả sản phẩm thỏa cả ba (theo giá trị lọc trên API)", async ({ page, request }) => {
    await page.goto("/san-pham/?nhom=man-hinh-led&moiTruong=ngoai-troi&buoc=3-6");
    // P7-05: chưa có sản phẩm nào có giá trị lọc đã đối chiếu thì ca này KHÔNG được coi là đạt — báo bỏ qua cho rõ.
    test.skip((await page.locator("#loc-moiTruong option").count()) === 1, "Chưa có thông số đã đối chiếu cho môi trường/bước điểm ảnh — ca quickstart 8 chưa kiểm được trên dữ liệu thật.");
    const slugTrang = await page.locator('section[aria-labelledby="kq-loc"] a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!.replace(/^\/|\/$/g, "")));
    // Mỗi sản phẩm hiện ra: giá trị lọc (suy từ thông số đã đối chiếu) thỏa cả hai điều kiện số.
    for (const slug of slugTrang.filter((s) => !s.startsWith("san-pham"))) {
      const r = await request.get(`/api/san-pham?where[slug][equals]=${slug}&depth=0&select[boLoc]=true`);
      const bl = (await r.json()).docs[0]?.boLoc as { trongNhaNgoaiTroi?: string; buocDiemAnh?: number };
      expect(["ngoai-troi", "ca-hai"]).toContain(bl.trongNhaNgoaiTroi);
      expect(bl.buocDiemAnh!).toBeGreaterThanOrEqual(3);
      expect(bl.buocDiemAnh!).toBeLessThanOrEqual(6);
    }
    await expect(page.getByRole("status")).toBeVisible();
  });
});

// Bỏ chạy khi tắt JavaScript từ 21/11 (hiến pháp 2.0.0); vẫn kiểm luồng form GET và tìm kiếm với JS bật.
test.describe("form lọc và tìm kiếm", () => {
  test("chọn nhóm rồi bấm Lọc: URL chia sẻ được, có kết quả, bỏ lọc bằng liên kết", async ({ page }) => {
    await page.goto("/san-pham/");
    await page.locator("#loc-nhom").selectOption("man-hinh-led");
    await page.getByRole("button", { name: "Lọc" }).click();
    await expect(page).toHaveURL(/\/san-pham\/\?nhom=man-hinh-led/);
    await expect(page.getByRole("status")).toContainText("sản phẩm");
    await page.getByRole("link", { name: "Bỏ tất cả" }).click();
    await expect(page).toHaveURL(/\/san-pham\/$/);
  });
  test("trang tìm kiếm có kết quả sản phẩm", async ({ page }) => {
    await page.goto("/tim-kiem/?q=h2");
    await expect(page.locator("#kq-san-pham")).toBeVisible();
  });
});
