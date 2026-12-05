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
// Mỗi lần đổi ô là một lần máy chủ dựng lại trang (máy dev: 3–5 giây) — URL đổi khi bản dựng mới về.
const ex = expect.configure({ timeout: 20_000 });
/** Chọn trong một ô; trên điện thoại các ô nằm trong tấm lọc → mở tấm trước. */
async function chon(page: Page, id: string, giaTri: string, coTam = true) {
  // Điện thoại: trước khi trang chạy JavaScript các ô hiện thẳng (chế độ không JS); chạy xong thì ô gói vào tấm lọc đóng và
  // nút "Bộ lọc" mới hiện. Chờ nút hiện (đã hydrate) rồi mới mở tấm — tránh chọn trúng lúc ô sắp bị gói lại (25/11).
  // Trang nhóm ít ô (03/12, coTam = false): không có tấm lọc, ô nằm thẳng trên trang.
  if (coTam && (page.viewportSize()?.width ?? 1440) < 768) {
    const nut = page.getByRole("button", { name: /^Bộ lọc/ });
    await ex(nut).toBeVisible();
    if (!(await page.locator(id).isVisible())) await nut.click();
  }
  await page.locator(id).selectOption(giaTri);
}

/* ---------- /san-pham/ (28/11): vào là thấy lưới + bộ lọc cột trái; Hãng, Loại chọn nhiều (src/lib/boLocNhieu.ts) ---------- */
const KQSP = 'section[aria-labelledby="kq-san-pham"]';
const demSp = (page: Page) => page.locator(`${KQSP} [role="status"]`);
type Lc = { giaTri: string; nhan: string; so: number; tat: boolean };
/** Các lựa chọn (checkbox/radio) của một ô trong cột lọc, kèm số đếm. */
const dsLc = (page: Page, ten: string) =>
  page.locator(`form[aria-label="Lọc sản phẩm"] input[name="${ten}"]`).evaluateAll((is) =>
    is
      .map((i) => {
        const o = i as HTMLInputElement;
        const lb = o.closest("label")!;
        return { giaTri: o.value, nhan: lb.querySelector("span")?.textContent ?? "", so: Number((lb.querySelector("em")?.textContent ?? "").replace(/\D/g, "")), tat: o.disabled };
      })
      .filter((x) => x.giaTri),
  ) as Promise<Lc[]>;
/** Bấm một lựa chọn; điện thoại: mở tấm lọc trước. */
async function bam(page: Page, ten: string, giaTri: string) {
  if ((page.viewportSize()?.width ?? 1440) < 900) {
    const tam = page.getByRole("dialog", { name: "Lọc sản phẩm" });
    if (!(await tam.isVisible())) await page.getByRole("button", { name: /^Bộ lọc/ }).click();
  }
  await page.locator(`form[aria-label="Lọc sản phẩm"] input[name="${ten}"][value="${giaTri}"]`).check();
}
async function dongTamSp(page: Page) {
  const tam = page.getByRole("dialog", { name: "Lọc sản phẩm" });
  if (await tam.isVisible()) await tam.getByRole("button", { name: /^Xem [\d.]+ kết quả$/ }).click();
}
const soHtml = async (page: Page, q: string) => {
  const html = (await (await page.request.get(`/san-pham/${q}`)).text()).replace(/<!-- -->/g, "");
  return Number(html.match(/role="status" aria-live="polite">([\d.]+) sản phẩm</)?.[1].replace(/\./g, ""));
};

test.describe("bộ lọc /san-pham/", () => {
  // Môi trường thử (SITE_ENV=thu) gắn noindex cho MỌI trang, nên chỉ kiểm được nhánh "có lọc": tiêu đề riêng + noindex.
  test("trang lọc noindex, tiêu đề riêng, không canonical trỏ trang khác (P7-07)", async ({ page }) => {
    await page.goto("/san-pham/");
    await expect(page).toHaveTitle(/^Sản phẩm/);
    await page.goto("/san-pham/?nhom=den-san-khau");
    await expect(page).toHaveTitle(/^Lọc sản phẩm/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test("trang tổng (28/11): vào là thấy dải thương hiệu, bộ lọc và lưới sản phẩm; không bày nhóm Màn hình LED", async ({ page }) => {
    await page.goto("/san-pham/");
    await expect(page.locator('input[name="nhom"][value="man-hinh-led"]')).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Thương hiệu SKV cung cấp" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tất cả sản phẩm" })).toBeVisible();
    const tong = Number((await demSp(page).textContent())!.replace(/\D/g, ""));
    expect(tong).toBeGreaterThan(100);
    expect(await page.locator(`${KQSP} a[href^="/"]:has(img), ${KQSP} a[href^="/"]:has(h3)`).count()).toBe(Math.min(tong, 60));
    if ((page.viewportSize()?.width ?? 1440) >= 900) await expect(page.getByRole("group", { name: "Nhóm thiết bị" })).toBeVisible();
    else await expect(page.getByRole("button", { name: /^Bộ lọc/ })).toBeVisible();
  });

  test("số đếm của lựa chọn = số kết quả khi chọn nó; hãng: mọi thẻ đúng hãng", async ({ page }) => {
    await page.goto("/san-pham/?nhom=den-san-khau");
    const hang = (await dsLc(page, "hang")).filter((x) => !x.tat);
    expect(hang.length).toBeGreaterThan(0);
    for (const h of hang) expect(await soHtml(page, `?nhom=den-san-khau&hang=${h.giaTri}`), h.giaTri).toBe(h.so);
    await page.goto(`/san-pham/?nhom=den-san-khau&hang=${hang[0].giaTri}`);
    const hangThe = await page.locator(`${KQSP} a p`).allTextContents();
    expect(hangThe.length).toBe(Math.min(hang[0].so, 60));
    for (const x of hangThe) expect(x).toBe(hang[0].nhan);
  });

  test("Hãng chọn nhiều: hai hãng = cộng hai số; Loại chọn nhiều; số của mọi ô khớp kết quả (Linh kiện màn LED)", async ({ page }) => {
    await page.goto("/san-pham/?nhom=phu-kien-man-led");
    const hang = (await dsLc(page, "hang")).filter((x) => !x.tat);
    expect(hang.length).toBeGreaterThan(1);
    expect(await soHtml(page, `?nhom=phu-kien-man-led&hang=${hang[0].giaTri}&hang=${hang[1].giaTri}`)).toBe(hang[0].so + hang[1].so);
    const loai = (await dsLc(page, "loai")).filter((x) => !x.tat);
    expect(loai.length).toBeGreaterThan(1);
    for (const l of loai) expect(await soHtml(page, `?nhom=phu-kien-man-led&loai=${l.giaTri}`), l.giaTri).toBe(l.so);
    for (const x of (await dsLc(page, "buoc")).filter((y) => !y.tat)) expect(await soHtml(page, `?nhom=phu-kien-man-led&buoc=${x.giaTri}`), x.giaTri).toBe(x.so);
  });

  test("hãng chính đứng đầu ô Hãng và đầu kết quả (sếp 21/11)", async ({ page }) => {
    await page.goto("/san-pham/?nhom=bo-xu-ly-hinh-anh-va-dieu-khien");
    const hang = (await dsLc(page, "hang")).map((o) => o.giaTri);
    expect(hang.slice(0, 2)).toEqual(["novastar", "pixelhue"]);
    await expect(page.locator(`${KQSP} a p`).first()).toHaveText(/novastar/i);
  });

  test("thuộc tính chỉ hiện ở nhóm có dữ liệu, kèm số sản phẩm có dữ liệu; lựa chọn 0 kết quả làm mờ", async ({ page }) => {
    await page.goto("/san-pham/");
    await expect(page.locator('input[name="buoc"]')).toHaveCount(0);
    await page.goto("/san-pham/?nhom=den-san-khau");
    await expect(page.locator('input[name="buoc"]')).toHaveCount(0);
    await page.goto("/san-pham/?nhom=phu-kien-man-led");
    await expect(page.locator("fieldset", { has: page.locator("legend", { hasText: "Bước điểm ảnh" }) }).locator("p")).toHaveText(/^\d+\/\d+ sản phẩm có dữ liệu/);
    for (const x of await dsLc(page, "buoc")) expect(x.tat, x.nhan).toBe(x.so === 0);
  });

  test("quickstart 8: Linh kiện màn LED + ngoài trời + 3–6 mm chỉ trả sản phẩm thỏa cả ba (theo thông số đã đối chiếu trên API)", async ({ page, request }) => {
    await page.goto("/san-pham/?nhom=phu-kien-man-led&moiTruong=ngoai-troi&buoc=3-6");
    const slugTrang = await page.locator(`${KQSP} a[href^="/"]`).evaluateAll((as) => as.map((a) => a.getAttribute("href")!.replace(/^\/|\/$/g, "")));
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
  test("bấm là lọc ngay: nhóm, hãng (nhiều), chip bỏ từng điều kiện, Xóa bộ lọc về trang tổng", async ({ page }) => {
    await page.goto("/san-pham/");
    await bam(page, "nhom", "den-san-khau");
    await ex(page).toHaveURL(/\/san-pham\/\?nhom=den-san-khau$/);
    await ex(page.getByRole("heading", { name: "Đèn sân khấu", level: 2 })).toBeVisible();
    const hang = (await dsLc(page, "hang")).filter((x) => !x.tat);
    await bam(page, "hang", hang[0].giaTri);
    await ex(page).toHaveURL(new RegExp(`nhom=den-san-khau&hang=${hang[0].giaTri}$`));
    await ex(demSp(page)).toHaveText(`${hang[0].so.toLocaleString("vi-VN")} sản phẩm`);
    if (hang[1]) {
      await bam(page, "hang", hang[1].giaTri);
      await ex(page).toHaveURL(new RegExp(`hang=${hang[0].giaTri}&hang=${hang[1].giaTri}$`));
    }
    await dongTamSp(page);
    const chip = page.getByRole("list", { name: "Điều kiện đang lọc" });
    await chip.getByRole("link", { name: `Bỏ điều kiện ${hang[0].nhan}` }).click();
    await ex(page).not.toHaveURL(new RegExp(`hang=${hang[0].giaTri}(&|$)`));
    await chip.getByRole("link", { name: "Xóa bộ lọc" }).click();
    await ex(page).toHaveURL(/\/san-pham\/$/);
    await ex(page.getByRole("heading", { name: "Tất cả sản phẩm" })).toBeVisible();
  });

  test("đường dẫn cũ ?nhom=<nhóm con> vẫn chạy: chọn sẵn nhóm lớn + loại", async ({ page }) => {
    await page.goto("/san-pham/?nhom=cabin-led");
    await expect(page.locator('input[name="nhom"][value="phu-kien-man-led"]')).toBeChecked();
    await expect(page.locator('input[name="loai"][value="cabin-led"]')).toBeChecked();
  });

  test("tải lại, Quay lại, Tiến tới giữ đúng trạng thái lọc", async ({ page }) => {
    await page.goto("/san-pham/");
    await bam(page, "nhom", "phu-kien-man-led");
    await ex(page).toHaveURL(/nhom=phu-kien-man-led$/);
    await bam(page, "loai", "cabin-led");
    await ex(page).toHaveURL(/nhom=phu-kien-man-led&loai=cabin-led$/);
    await page.reload();
    await ex(page.locator('input[name="loai"][value="cabin-led"]')).toBeChecked();
    await page.goBack();
    await ex(page).toHaveURL(/nhom=phu-kien-man-led$/);
    await ex(page.locator('input[name="loai"][value="cabin-led"]')).not.toBeChecked();
    await page.goForward();
    await ex(page).toHaveURL(/loai=cabin-led$/);
    await ex(page.locator('input[name="loai"][value="cabin-led"]')).toBeChecked();
  });

  test("điện thoại: nút Bộ lọc mở tấm lọc, 'Xem N kết quả' đóng tấm", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/san-pham/?nhom=phu-kien-man-led");
    const nut = page.getByRole("button", { name: /^Bộ lọc/ });
    await ex(nut).toBeVisible();
    await expect(page.locator('input[name="hang"]').first()).toBeHidden();
    await nut.click();
    const tam = page.getByRole("dialog", { name: "Lọc sản phẩm" });
    await expect(tam).toBeVisible();
    const b = (await dsLc(page, "buoc")).find((x) => !x.tat)!;
    await bam(page, "buoc", b.giaTri);
    await ex(page).toHaveURL(new RegExp(`buoc=${b.giaTri}`));
    const xem = tam.getByRole("button", { name: /^Xem [\d.]+ kết quả$/ });
    await ex(xem).toBeEnabled();
    const so = Number((await xem.textContent())!.match(/[\d.]+/)![0].replace(/\./g, ""));
    await xem.click();
    await expect(tam).toBeHidden();
    await ex(demSp(page)).toHaveText(`${so.toLocaleString("vi-VN")} sản phẩm`);
  });

  test("trang nhóm: hàng nhóm thay ô Loại, số đếm khớp danh sách, đường dẫn cũ ?nhom= sang trang nhóm con", async ({ page }) => {
    await page.goto("/bo-xu-ly-hinh-anh-va-dieu-khien/");
    await expect(page.locator("#loc-nhom, #loc-loai")).toHaveCount(0);
    const hang = page.getByRole("navigation", { name: "Loại thiết bị" });
    await expect(hang.locator('[aria-current="page"]')).toContainText("Tất cả");
    const muc = await hang.locator("a").evaluateAll((as) => as.map((a) => ({ href: a.getAttribute("href")!, chu: a.textContent ?? "" })));
    expect(muc.length).toBeGreaterThan(1);
    const so = (t: string) => Number(t.match(/\(([\d.]+)\)/)![1].replace(/\./g, ""));
    await hang.locator("a").first().click();
    await page.waitForURL((u) => u.pathname + u.search === muc[0].href, { timeout: 20_000 });
    await ex(page.getByRole("navigation", { name: "Loại thiết bị" }).locator('[aria-current="page"]')).toContainText(`(${so(muc[0].chu).toLocaleString("vi-VN")})`);
    await expect(page.locator("#san-pham form p").first()).toContainText(`${so(muc[0].chu).toLocaleString("vi-VN")} sản phẩm`);
    // Đường dẫn cũ (ô Loại cũ): chuyển sang trang nhóm con, về trang 1.
    const slug = muc[0].href.split("/")[1];
    await page.goto(`/bo-xu-ly-hinh-anh-va-dieu-khien/?nhom=${slug}&trang=2`);
    await ex(page).toHaveURL(new RegExp(`/${slug}/$`));
  });

  test("trang nhóm: lọc hãng là trang noindex, bỏ lọc có canonical", async ({ page }) => {
    await page.goto("/bo-xu-ly-hinh-anh-va-dieu-khien/");
    const hang = await luaChon(page, "#loc-hang");
    expect(hang.length).toBeGreaterThan(1);
    await chon(page, "#loc-hang", hang[0].giaTri, false);
    await page.waitForURL((u) => u.search === `?hang=${hang[0].giaTri}`, { timeout: 20_000 });
    await ex(page.locator("#san-pham form p").first()).toContainText(`${soCua(hang[0].nhan).toLocaleString("vi-VN")} /`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await page.goto("/bo-xu-ly-hinh-anh-va-dieu-khien/");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  });
});

test.describe("tìm kiếm", () => {
  test("trang tìm kiếm có kết quả sản phẩm", async ({ page }) => {
    await page.goto("/tim-kiem/?q=h2");
    await expect(page.locator("#kq-san-pham")).toBeVisible();
  });
});

test.describe("thông số theo loại (05/12)", () => {
  test("/san-pham/: Bộ xử lý + Card nhận không có Bước điểm ảnh; lọc tải chỉ thu hẹp bộ xử lý, card nhận còn", async ({ page }) => {
    await page.goto("/san-pham/?nhom=bo-xu-ly-hinh-anh-va-dieu-khien&loai=bo-xu-ly-hinh-anh&loai=card-led&f.bxl.tai=8-13");
    const loc = page.locator('form[aria-label="Lọc sản phẩm"]');
    await expect(loc.locator("legend", { hasText: "Bước điểm ảnh" })).toHaveCount(0);
    await expect(loc.locator("legend", { hasText: "Tải điểm ảnh" })).toHaveCount(1);
    await expect(page.getByRole("link", { name: /Bỏ điều kiện Bộ xử lý hình ảnh · Tải: từ 8 đến dưới 13 triệu/ })).toHaveCount(1);
    await expect(page.getByText(/Thông số chỉ lọc loại tương ứng: .*Card nhận/)).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("trang Bộ xử lý hình ảnh: ô tải điểm ảnh trên thanh ngang, URL f.bxl.tai", async ({ page }) => {
    await page.goto("/bo-xu-ly-hinh-anh/");
    const o = page.locator("#loc-f-bxl-tai");
    await expect(o).toBeVisible();
    const lc = await o.locator("option").evaluateAll((os) => os.map((x) => (x as HTMLOptionElement).value).filter(Boolean));
    expect(lc.length).toBeGreaterThan(1);
    await o.selectOption(lc[0]);
    await page.waitForURL((u) => u.search === `?f.bxl.tai=${lc[0]}`, { timeout: 20_000 });
  });
});
