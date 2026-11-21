import { describe, expect, it } from "vitest";

import { lamSachHtml } from "../../src/lib/lamSachHtml";

describe("lamSachHtml — liên kết bọc ảnh không chữ (a11y 21/11)", () => {
  const vao = '<p><a href="/wp-content/uploads/a.jpg"><img src="/wp-content/uploads/a.jpg" alt="" /></a> <a href="/x/"><img src="/b.jpg" alt="Có chữ" /></a></p>';

  it("gắn aria-label cho liên kết chỉ bọc ảnh alt rỗng, không đụng ảnh có chữ thay thế", () => {
    const ra = lamSachHtml(vao).html;
    expect(ra.match(/aria-label="Xem ảnh lớn"/g)).toHaveLength(1);
    expect(ra).toContain('<a href="/x/"><img');
  });

  it("bất biến: làm sạch lần hai không đổi gì", () => {
    const mot = lamSachHtml(vao).html;
    expect(lamSachHtml(mot).html).toBe(mot);
  });
});
