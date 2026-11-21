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

  it("ảnh thiếu alt được thêm alt rỗng; iframe thiếu tiêu đề được đặt tiêu đề; bất biến", () => {
    const v = '<p><img src="/a.jpg"><iframe src="https://www.youtube-nocookie.com/embed/abc"></iframe></p>';
    const mot = lamSachHtml(v).html;
    expect(mot).toContain('alt=""');
    expect(mot).toContain('title="Video YouTube"');
    expect(lamSachHtml(mot).html).toBe(mot);
  });

  it("bỏ tiêu đề rỗng (kể cả chỉ có &nbsp; hoặc <br>), giữ tiêu đề có chữ", () => {
    const ra = lamSachHtml("<h2>&nbsp;</h2><h3><br></h3><h2>Có chữ</h2>").html;
    expect(ra).toBe("<h2>Có chữ</h2>");
    expect(lamSachHtml(ra).html).toBe(ra);
  });
});
