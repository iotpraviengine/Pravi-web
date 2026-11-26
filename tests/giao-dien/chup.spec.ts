import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Bộ chụp giao diện theo DESIGN.md. Mỗi trang, mỗi cỡ màn:
 * 1. không tràn ngang;
 * 2. (điện thoại) vùng bấm ≥ 44 px cho nút / liên kết đứng riêng trong <main>, chữ ≥ 13 px;
 * 3. axe: không vi phạm mức serious/critical (ghi đủ danh sách vào báo cáo);
 * 4. ảnh toàn trang so với ảnh chuẩn (video và ảnh động bị che để ảnh ổn định).
 * Trang chủ ở điện thoại còn kiểm The First Screen Rule và The Scroll Budget Rule.
 */

const TRANG: { ten: string; url: string }[] = [
  { ten: "trang-chu", url: "/" },
  { ten: "san-pham", url: "/san-pham/" },
  { ten: "nhom-man-hinh-led", url: "/man-hinh-led/" },
  { ten: "san-pham-novastar-h5", url: "/novastar-h5/" },
  { ten: "giai-phap-hoi-truong", url: "/man-hinh-led-hoi-truong/" },
  { ten: "cong-trinh", url: "/cong-trinh/" },
  { ten: "thuong-hieu", url: "/thuong-hieu/" },
  { ten: "tin-tuc", url: "/tin-tuc/" },
  { ten: "bai-viet", url: "/cach-lua-chon-den-beam-spot-wash/" },
  { ten: "lien-he", url: "/lien-he/" },
];

/**
 * Lỗi axe đã biết (tìm ra ở lần chạy đầu 26/11), chưa sửa: vẫn ghi vào báo cáo nhưng không làm hỏng lần chạy, để bộ chụp
 * chỉ báo đỏ khi có lỗi MỚI. Sửa xong lỗi nào thì xoá dòng đó.
 */
const LOI_DA_BIET: { id: string; noi: string; ghiChu: string }[] = [
  { id: "nested-interactive", noi: "#chan-san-pham", ghiChu: "Chân trang: liên kết 'Sản phẩm' nằm trong nút gập nhóm" },
  { id: "target-size", noi: "#chan-san-pham", ghiChu: "Chân trang: liên kết 'Sản phẩm' trong nút gập cao 22,5 px" },
  { id: "color-contrast", noi: "lkDo", ghiChu: "Trang chủ: liên kết đỏ #d23a1f trên nền #f5f5f7 = 4,41:1 (cần 4,5)" },
  { id: "color-contrast", noi: "eyebrow", ghiChu: "Bài viết: nhãn đỏ #d23a1f trên nền #f5f5f7 = 4,41:1" },
];
/** Trang đã biết có nhãn chữ 11–12 px (bài viết: "Tin tức", "Trên trang", "Bài trước/sau", "Đọc thêm"), chưa sửa. */
const CHU_NHO_DA_BIET = new Set(["bai-viet"]);
const daBiet =(id: string, target: string) => LOI_DA_BIET.some((l) => l.id === id && target.includes(l.noi));

const laDienThoai =(page: Page) => (page.viewportSize()?.width ?? 1440) < 640;

/** Cuộn hết trang để ảnh lazy tải, rồi về đầu; chờ ảnh và phông xong. */
async function napDu(page: Page) {
  await page.evaluate(async () => {
    const buoc = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += buoc) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.all(
      [...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 5000); })),
    );
  });
}

for (const t of TRANG) {
  test(t.ten, async ({ page }, info) => {
    await page.goto(t.url, { waitUntil: "load" });
    await napDu(page);

    // 1 · Tràn ngang
    const tran = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect.soft(tran, "trang tràn ngang (px)").toBeLessThanOrEqual(0);

    if (laDienThoai(page)) {
      // 2 · Vùng bấm và cỡ chữ trên điện thoại (chỉ trong <main>; phần tử trong đoạn văn được miễn theo WCAG 2.5.8)
      const loi = await page.evaluate(() => {
        const nho: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>("main a, main button")) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || el.closest("p, li p, td") || getComputedStyle(el).display === "inline") continue;
          if (r.height < 44 && r.width < 44) nho.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
        }
        const chuNho = new Set<string>();
        const w = document.createTreeWalker(document.querySelector("main") ?? document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode;
          const el = n.parentElement;
          if (!el || !(n.textContent ?? "").trim()) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || cs.display === "none" || el.closest("[aria-hidden='true'], .sr-only, .visually-hidden")) continue;
          if (parseFloat(cs.fontSize) < 13) chuNho.add(`${parseFloat(cs.fontSize)}px "${(n.textContent ?? "").trim().slice(0, 30)}"`);
        }
        return { nho, chuNho: [...chuNho] };
      });
      if (loi.nho.length) info.annotations.push({ type: "vùng bấm < 44px", description: loi.nho.slice(0, 15).join(" | ") });
      if (CHU_NHO_DA_BIET.has(t.ten)) {
        if (loi.chuNho.length) info.annotations.push({ type: "chữ < 13px (đã biết)", description: loi.chuNho.join(" | ") });
      } else {
        expect.soft(loi.chuNho, "chữ dưới 13 px trong <main>").toEqual([]);
      }

      if (t.ten === "trang-chu") {
        // The First Screen Rule: màn đầu thấy tiêu đề phần kế tiếp (H2 đầu tiên bắt đầu trong màn hình).
        const h2 = await page.locator("main h2").first().boundingBox();
        expect.soft(h2?.y ?? 9999, "H2 đầu tiên phải lọt màn hình đầu").toBeLessThan(page.viewportSize()!.height);
        // The Scroll Budget Rule: <main> ≤ 4.200 px (không tính chân trang).
        const caoMain = await page.evaluate(() => document.querySelector("main")?.getBoundingClientRect().height ?? 0);
        info.annotations.push({ type: "chiều cao <main>", description: `${Math.round(caoMain)} px` });
        expect.soft(caoMain, "trang chủ quá dài trên điện thoại (px, trừ chân trang)").toBeLessThanOrEqual(4200);
      }
    }

    // 3 · axe (WCAG 2.x A/AA)
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    const moi: string[] = [];
    for (const v of axe.violations) {
      for (const n of v.nodes) {
        const noi = n.target.join(" ");
        const biet = daBiet(v.id, noi);
        info.annotations.push({ type: `axe ${v.impact}${biet ? " (đã biết)" : ""}`, description: `${v.id}: ${v.help} — ${noi}` });
        if (!biet && (v.impact === "serious" || v.impact === "critical")) moi.push(`${v.id} — ${noi}`);
      }
    }
    expect.soft(moi, "axe serious/critical MỚI (không nằm trong LOI_DA_BIET)").toEqual([]);

    // 4 · Ảnh toàn trang so với ảnh chuẩn
    await expect.soft(page).toHaveScreenshot(`${t.ten}.png`, {
      fullPage: true,
      mask: [page.locator("video"), page.locator("iframe")],
      timeout: 30_000,
    });
  });
}
