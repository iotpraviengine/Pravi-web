import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { trongKhoang } from "../../src/lib/boLocSanPham";
import { suyThuocTinh } from "../../src/lib/chuanHoaBoLoc";
import type { HangThongSo } from "../../src/lib/thongSoCongKhai";

/**
 * T081 — quickstart 8 (FR-013, FR-014): tìm kiếm cho kết quả đúng ở top 3; bộ lọc chỉ trả sản phẩm thỏa mọi điều kiện, số đếm
 * khớp, URL chia sẻ được, trang lọc không cho Google lập chỉ mục.
 * Làm lại 23/11: ô lọc liên kết (đổi nhóm → hãng/thuộc tính theo nhóm, điều kiện cũ không còn khớp tự bỏ), chip, Xóa bộ lọc,
 * Quay lại/Tiến tới, tấm lọc trên điện thoại, bộ lọc trên trang nhóm.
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

/** Số trong nhãn lựa chọn "Tên (12)". */
const soCua = (nhan: string) => Number(nhan.match(/\(([\d.]+)\)\s*$/)?.[1].replace(/\./g, ""));
const luaChon = (page: Page, id: string) => page.locator(`${id} option`).evaluateAll((os) => os.map((o) => ({ giaTri: (o as HTMLOptionElement).value, nhan: o.textContent ?? "" })).filter((o) => o.giaTri));
const trangThai = (page: Page) => page.locator('[role="status"][aria-live="polite"]');
const KQ = 'section[aria-labelledby="kq-loc"]';
// Mỗi lần đổi ô là một lần máy chủ dựng lại trang (máy dev: 3–5 giây) — URL đổi khi bản dựng mới về.
const ex = expect.configure({ timeout: 20_000 });
/** Chọn trong một ô; trên điện thoại các ô nằm trong tấm lọc → mở tấm trước. */
async function chon(page: Page, id: string, giaTri: string) {
  // Điện thoại: trước khi trang chạy JavaScript các ô hiện thẳng (chế độ không JS); chạy xong thì ô gói vào tấm lọc đóng và
  // nút "Bộ lọc" mới hiện. Chờ nút hiện (đã hydrate) rồi mới mở tấm — tránh chọn trúng lúc ô sắp bị gói lại (25/11).
  if ((page.viewportSize()?.width ?? 1440) < 768) {
    const nut = page.getByRole("button", { name: /^Bộ lọc/ });
    await ex(nut).toBeVisible();
    if (!(await page.locator(id).isVisible())) await nut.click();
  }
  await page.locator(id).selectOption(giaTri);
}
/** Đóng tấm lọc (điện thoại) để bấm được chip phía sau. */
async function dongTam(page: Page) {
  const tam = page.getByRole("dialog", { name: "Bộ lọc" });
  if (await tam.isVisible()) {
    await ex(tam.getByRole("button", { name: /^Xem [\d.]+ kết quả$/ })).toBeEnabled();
    await tam.getByRole("button", { name: /^Xem [\d.]+ kết quả$/ }).click();
  }
}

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

  test("trang tổng (25/11): dải thương hiệu + nhóm thiết bị, không có bộ lọc; đường dẫn lọc vẫn có bộ lọc Nhóm và Hãng", async ({ page }) => {
    await page.goto("/san-pham/");
    await expect(page.getByRole("list", { name: "Nhóm sản phẩm" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Thương hiệu SKV cung cấp" })).toBeVisible();
    await expect(page.locator("#loc-nhom")).toHaveCount(0);
    await page.goto("/san-pham/?nhom=den-san-khau");
    await expect(page.locator("#loc-nhom")).toBeVisible();
    await expect(page.locator("#loc-hang")).toBeVisible();
  });

  test("số đếm của lựa chọn = số kết quả khi chọn nó; hãng: mọi thẻ đúng hãng", async ({ page }) => {
    await page.goto("/san-pham/?nhom=man-hinh-led");
    const [dau] = await luaChon(page, "#loc-hang");
    const so = soCua(dau.nhan);
    expect(so).toBeGreaterThan(0);
    await page.goto(`/san-pham/?nhom=man-hinh-led&hang=${dau.giaTri}`);
    await expect(trangThai(page)).toContainText(`${so.toLocaleString("vi-VN")} sản phẩm`);
    const tenHang = dau.nhan.replace(/\s*\([\d.]+\)\s*$/, "");
    const hangThe = await page.locator(`${KQ} a p`).allTextContents();
    expect(hangThe.length).toBe(Math.min(so, 60));
    for (const h of hangThe) expect(h).toBe(tenHang);
  });

  test("mọi ô, mọi lựa chọn: số đếm = số kết quả khi chọn (Linh kiện màn LED)", async ({ page }) => {
    await page.goto("/san-pham/?nhom=phu-kien-man-led");
    const cacO = await page.locator("form select").evaluateAll((ss) => ss.map((s) => (s as HTMLSelectElement).id));
    expect(cacO).toEqual(["loc-nhom", "loc-loai", "loc-hang", "loc-moiTruong", "loc-buoc"]);
    for (const id of ["#loc-loai", "#loc-buoc"]) {
      for (const x of await luaChon(page, id)) {
        const ten = id === "#loc-loai" ? "nhom" : "buoc";
        const r = await page.request.get(`/san-pham/?nhom=phu-kien-man-led&${ten}=${x.giaTri}`);
        const html = (await r.text()).replace(/<!-- -->/g, "");
        expect(html, `${id}=${x.giaTri}`).toContain(`${soCua(x.nhan).toLocaleString("vi-VN")} sản phẩm phù hợp`);
      }
    }
  });

  test("hãng chính đứng đầu ô Hãng và đầu kết quả (sếp 21/11)", async ({ page }) => {
    // Trang tổng không còn bộ lọc (25/11): kiểm thứ tự hãng ở nhóm có cả NovaStar và PixelHue.
    await page.goto("/san-pham/?nhom=bo-xu-ly-hinh-anh-va-dieu-khien");
    const hang = (await luaChon(page, "#loc-hang")).map((o) => o.giaTri);
    expect(hang.slice(0, 2)).toEqual(["novastar", "pixelhue"]);
    await expect(page.locator(`${KQ} a p`).first()).toHaveText(/novastar/i);
  });

  test("thuộc tính chỉ hiện ở nhóm có dữ liệu; mọi lựa chọn có số > 0, kèm số sản phẩm có dữ liệu", async ({ page }) => {
    await page.goto("/san-pham/?nhom=den-san-khau");
    await expect(page.locator("#loc-buoc")).toHaveCount(0);
    await page.goto("/san-pham/?nhom=phu-kien-man-led");
    await expect(page.locator("#loc-buoc-phu")).toHaveText(/^\d+\/\d+ sản phẩm có dữ liệu$/);
    for (const x of await luaChon(page, "#loc-buoc")) expect(soCua(x.nhan), x.nhan).toBeGreaterThan(0);
  });

  test("quickstart 8: Linh kiện màn LED + ngoài trời + 3–6 mm chỉ trả sản phẩm thỏa cả ba (theo thông số đã đối chiếu trên API)", async ({ page, request }) => {
    await page.goto("/san-pham/?nhom=phu-kien-man-led&moiTruong=ngoai-troi&buoc=3-6");
    await expect(page).toHaveURL(/moiTruong=ngoai-troi&buoc=3-6/);
    const slugTrang = await page.locator(`${KQ} a[href^="/"]`).evaluateAll((as) => as.map((a) => a.getAttribute("href")!.replace(/^\/|\/$/g, "")));
    expect(slugTrang.length).toBeGreaterThan(0);
    for (const slug of slugTrang.filter((s) => !s.startsWith("san-pham"))) {
      const r = await request.get(`/api/san-pham?where[slug][equals]=${slug}&depth=0&select[thongSo]=true`);
      const tt = suyThuocTinh((await r.json()).docs[0]?.thongSo as HangThongSo[]);
      expect(["ngoai-troi", "ca-hai"], slug).toContain(tt.moiTruong);
      expect(tt.buoc.some((b) => trongKhoang(b, "3-6")), slug).toBe(true);
    }
  });
});

test.describe("bộ lọc: ô liên kết, chip, URL", () => {
  test("chọn nhóm: kết quả hiện ngay kèm số, URL đổi; chip bỏ từng điều kiện; Xóa bộ lọc về trang tổng", async ({ page }) => {
    await page.goto("/san-pham/?nhom=den-san-khau");
    await chon(page, "#loc-nhom", "man-hinh-led");
    await ex(page).toHaveURL(/\/san-pham\/\?nhom=man-hinh-led$/);
    await ex(trangThai(page)).toContainText("sản phẩm phù hợp");
    await expect(page.locator(KQ)).toBeVisible();
    await expect(page.locator("#loc-loai")).toHaveCount(1);
    const [hang] = await luaChon(page, "#loc-hang");
    await chon(page, "#loc-hang", hang.giaTri);
    await ex(page).toHaveURL(new RegExp(`nhom=man-hinh-led&hang=${hang.giaTri}$`));
    await ex(trangThai(page)).toContainText(`${soCua(hang.nhan).toLocaleString("vi-VN")} sản phẩm`);
    await dongTam(page);
    const chip = page.getByRole("list", { name: "Điều kiện đang lọc" });
    await chip.getByRole("link", { name: `Bỏ điều kiện ${hang.nhan.replace(/\s*\([\d.]+\)\s*$/, "")}` }).click();
    await ex(page).toHaveURL(/\/san-pham\/\?nhom=man-hinh-led$/);
    await ex(chip.getByRole("link", { name: "Xóa bộ lọc" })).toBeVisible();
    await chip.getByRole("link", { name: "Xóa bộ lọc" }).click();
    await ex(page).toHaveURL(/\/san-pham\/$/);
    await expect(page.getByRole("list", { name: "Nhóm sản phẩm" })).toBeVisible();
  });

  test("đổi nhóm: hãng và bước điểm ảnh cũ không còn sản phẩm tự bỏ, có báo, URL chuẩn lại", async ({ page }) => {
    await page.goto("/san-pham/?nhom=phu-kien-man-led&hang=boe&buoc=duoi-2");
    await expect(page.locator("#loc-buoc")).toHaveValue("duoi-2");
    await chon(page, "#loc-nhom", "den-san-khau");
    await ex(page).toHaveURL(/\/san-pham\/\?nhom=den-san-khau$/);
    await ex(trangThai(page)).toContainText("Đã bỏ BOE, bước dưới 2 mm");
    await expect(page.locator("#loc-hang")).toHaveValue("");
    await expect(page.locator("#loc-buoc")).toHaveCount(0);
  });

  test("tải lại, Quay lại, Tiến tới giữ đúng trạng thái lọc", async ({ page }) => {
    await page.goto("/san-pham/?nhom=den-san-khau");
    await chon(page, "#loc-nhom", "phu-kien-man-led");
    await ex(page).toHaveURL(/nhom=phu-kien-man-led$/);
    await chon(page, "#loc-loai", "cabin-led");
    await ex(page).toHaveURL(/nhom=cabin-led$/);
    await page.reload();
    await ex(page.locator("#loc-loai")).toHaveValue("cabin-led");
    // Quay lại / Tiến tới: URL đổi ngay, ô chọn theo sau khi bản dựng của URL đó về (máy chậm có thể vài giây).
    await page.goBack();
    await ex(page).toHaveURL(/nhom=phu-kien-man-led$/);
    await ex(page.locator("#loc-loai")).toHaveValue("");
    await page.goForward();
    await ex(page).toHaveURL(/nhom=cabin-led$/);
    await ex(page.locator("#loc-loai")).toHaveValue("cabin-led");
  });

  test("điện thoại: nút Bộ lọc mở tấm lọc, 'Xem N kết quả' đóng tấm", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/san-pham/?nhom=phu-kien-man-led");
    await expect(page.locator("#loc-hang")).toBeHidden();
    await page.getByRole("button", { name: /^Bộ lọc/ }).click();
    const tam = page.getByRole("dialog", { name: "Bộ lọc" });
    await expect(tam).toBeVisible();
    await chon(page, "#loc-buoc", "2-3");
    await ex(page).toHaveURL(/buoc=2-3/);
    const xem = tam.getByRole("button", { name: /^Xem [\d.]+ kết quả$/ });
    await expect(xem).toBeEnabled();
    const so = Number((await xem.textContent())!.match(/[\d.]+/)![0].replace(/\./g, ""));
    await xem.click();
    await expect(tam).toBeHidden();
    await ex(trangThai(page)).toContainText(`${so.toLocaleString("vi-VN")} sản phẩm phù hợp`);
  });

  test("trang nhóm: bộ lọc loại con, hãng, thuộc tính của chính nhóm; trang lọc noindex", async ({ page }) => {
    await page.goto("/man-hinh-led/");
    await expect(page.locator("#loc-nhom")).toHaveCount(0);
    const loai = await luaChon(page, "#loc-loai");
    expect(loai.length).toBeGreaterThan(1);
    await chon(page, "#loc-loai", loai[0].giaTri);
    await ex(page).toHaveURL(new RegExp(`/man-hinh-led/\\?nhom=${loai[0].giaTri}$`));
    await ex(trangThai(page)).toContainText(`${soCua(loai[0].nhan).toLocaleString("vi-VN")} sản phẩm phù hợp`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await page.goto("/man-hinh-led/");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  });
});

test.describe("tìm kiếm", () => {
  test("trang tìm kiếm có kết quả sản phẩm", async ({ page }) => {
    await page.goto("/tim-kiem/?q=h2");
    await expect(page.locator("#kq-san-pham")).toBeVisible();
  });
});
