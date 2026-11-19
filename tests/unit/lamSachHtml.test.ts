import { describe, expect, it } from "vitest";

import { lamSachHtml } from "../../scripts/nhap-wordpress/lamSachHtml";

describe("lamSachHtml", () => {
  it("liên kết nội bộ tuyệt đối → tương đối, ảnh tải lười", () => {
    const { html, ghi } = lamSachHtml('<p><a href="https://skv.lighting/novastar-h5/">H5</a> <img src="https://skv.lighting/wp-content/uploads/a.jpg" alt="x"></p>');
    expect(html).toContain('href="/novastar-h5/"');
    expect(html).toContain('src="/wp-content/uploads/a.jpg"');
    expect(html).toContain('loading="lazy"');
    expect(ghi.lienKetNoiBo).toBe(1);
  });
  it("bỏ script, thuộc tính sự kiện, iframe lạ; giữ YouTube", () => {
    const { html } = lamSachHtml('<script>alert(1)</script><p onclick="x()">a</p><iframe src="https://evil.example/x"></iframe><iframe src="https://www.youtube.com/embed/abc"></iframe>');
    expect(html).not.toContain("script");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("evil.example");
    expect(html).toContain("youtube.com/embed/abc");
  });
  it("caption → figure; shortcode lạ bị bỏ và ghi lại", () => {
    const { html, ghi } = lamSachHtml('[caption id="a" align="x"]<img src="/a.jpg" alt="a"> Chú thích[/caption][vc_row][vc_column]Nội dung[/vc_column][/vc_row]');
    expect(html).toContain("<figure>");
    expect(html).toContain("<figcaption>Chú thích</figcaption>");
    expect(html).toContain("Nội dung");
    expect(html).not.toContain("[vc_row]");
    expect(ghi.shortcodeBo).toEqual(["vc_row", "vc_column", "vc_column", "vc_row"]);
  });
});
