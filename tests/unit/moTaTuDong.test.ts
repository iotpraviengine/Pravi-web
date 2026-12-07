import { describe, expect, it } from "vitest";

import { catMoTa, moTaChuyenMuc, moTaTuHtml } from "../../src/lib/moTaTuDong";

describe("moTaTuDong", () => {
  it("bỏ tiêu đề, lấy đoạn văn đầu và cắt ở ranh giới từ", () => {
    const html = `<h1>Chính Sách Giao Hàng</h1><p>SKV Lighting có dịch vụ giao hàng tận nơi trên toàn quốc. ${"Áp dụng cho mọi khách hàng mua sản phẩm tại website. ".repeat(4)}</p>`;
    const m = moTaTuHtml(html)!;
    expect(m.startsWith("SKV Lighting có dịch vụ giao hàng")).toBe(true);
    expect(m.length).toBeLessThanOrEqual(155);
    expect(m.endsWith("…")).toBe(true);
    expect(m).not.toContain("Chính Sách Giao Hàng");
  });
  it("nội dung quá ngắn hoặc rỗng trả null", () => {
    expect(moTaTuHtml("<h2>Download</h2><p>Tải về</p>")).toBeNull();
    expect(moTaTuHtml(null)).toBeNull();
  });
  it("giải mã thực thể HTML", () => {
    expect(moTaTuHtml("<p>Đèn &amp; màn hình LED&nbsp;của SKV Lighting, tư vấn và lắp đặt trên toàn quốc cho sân khấu.</p>")).toContain("Đèn & màn hình LED của");
  });
  it("chuỗi ngắn giữ nguyên, chuyên mục có câu mặc định", () => {
    expect(catMoTa("  Ngắn  gọn ")).toBe("Ngắn gọn");
    expect(moTaChuyenMuc("Tin tức khác")).toContain("Tin tức khác");
  });
});
