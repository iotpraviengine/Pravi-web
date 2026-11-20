import { describe, expect, it } from "vitest";

import { lamSachHtml } from "../../scripts/nhap-wordpress/lamSachHtml";
import { MoRongShortcode } from "../../scripts/nhap-wordpress/shortcode";
import { lamSachHtml as lamSachLuu } from "../../src/lib/lamSachHtml";
import type { Wp } from "../../scripts/nhap-wordpress/wp";

/** Bản giả WordPress: hai ảnh, một khối dùng lại (đủ cho napTruoc). */
function wpGia(): Wp {
  const meta: Record<number, Record<string, string>> = {
    11: { _wp_attached_file: "2024/01/a.jpg", _wp_attachment_image_alt: "Ảnh A" },
    12: { _wp_attached_file: "2024/01/b.jpg" },
  };
  const db = {
    query: async (sql: string, ts: unknown[] = []) => {
      if (/FROM \w*postmeta/.test(sql)) {
        const ids = ts.filter((x): x is number => typeof x === "number");
        return [ids.flatMap((id) => Object.entries(meta[id] ?? {}).map(([meta_key, meta_value]) => ({ post_id: id, meta_key, meta_value })))];
      }
      if (/post_type='blocks'/.test(sql)) return [ts.includes(7) ? [{ ID: 7, post_name: "doi-tac", post_content: '<p>Khối đối tác</p>[ux_image id="12"]' }] : []];
      // Attachment 13 còn trong WordPress nhưng thiếu tệp; 99 đã bị xóa hẳn.
      if (/SELECT ID, guid FROM/.test(sql)) return [ts.includes(13) ? [{ ID: 13, guid: "https://example.com/khac.jpg" }] : []];
      if (/SELECT ID FROM \w*posts WHERE ID IN/.test(sql)) return [ts.filter((x) => x === 13).map((ID) => ({ ID }))];
      return [[]];
    },
  };
  return { db: db as unknown as Wp["db"], p: "wp_" };
}

describe("mở rộng shortcode Flatsome trước khi làm sạch", () => {
  it("ảnh, gallery, khối, video, nút, tiêu đề mục không bị mất", async () => {
    const html = [
      '[gallery ids="11,12"]',
      '[ux_image id="11"]',
      '[block id="7"]',
      '[ux_video url="https://www.youtube.com/watch?v=kAeRcPW13tk"]',
      '[button text="Gọi hotline" link="tel:0968240789"]',
      '[accordion-item title="Nhân viên kinh doanh"]<p>Mô tả</p>[/accordion-item]',
      '[ux_image_box img="12" link="https://skv.lighting/den-par-led/"]<p>Đèn par</p>[/ux_image_box]',
    ].join("");
    const mr = new MoRongShortcode(wpGia());
    await mr.napTruoc([html]);
    const { html: ra } = lamSachHtml(mr.moRong(html));
    expect(ra).toContain('src="/wp-content/uploads/2024/01/a.jpg"');
    expect(ra).toContain('alt="Ảnh A"');
    expect(ra).toContain('src="/wp-content/uploads/2024/01/b.jpg"');
    expect(ra).toContain("Khối đối tác");
    expect(ra).toContain("youtube-nocookie.com/embed/kAeRcPW13tk");
    expect(ra).toContain('<a href="tel:0968240789">Gọi hotline</a>');
    expect(ra).toContain("<h3>Nhân viên kinh doanh</h3>");
    expect(ra).toContain('<a href="/den-par-led/">'); // liên kết nội bộ thành tương đối
    expect(ra).not.toMatch(/\[\/?[a-z_-]+/);
  });

  it("chữ trong ngoặc vuông không phải shortcode thì giữ nguyên", () => {
    const { html, ghi } = lamSachHtml("<p>Thuật toán [Fine Grayscale] và [22bit+] cải thiện ảnh. [vc_row]giữ chữ[/vc_row]</p>");
    expect(html).toContain("[Fine Grayscale]");
    expect(html).toContain("[22bit+]");
    expect(html).toContain("giữ chữ");
    expect(html).not.toContain("[vc_row]");
    expect(ghi.shortcodeBo).toEqual(["vc_row", "vc_row"]);
  });

  it("srcset trỏ tên miền cũ thành tương đối", () => {
    const { html } = lamSachHtml('<img src="https://skv.lighting/wp-content/uploads/a.jpg" srcset="https://skv.lighting/wp-content/uploads/a-300.jpg 300w, https://skv.lighting/wp-content/uploads/a.jpg 800w">');
    expect(html).not.toContain("skv.lighting");
  });

  it("ảnh không mở rộng được: còn attachment mà thiếu tệp → chưa xử lý; attachment đã xóa → bỏ có ghi; playlist YouTube nhúng được", async () => {
    const html = '[ux_image id="13"][ux_image id="99"][embedyt]https://www.youtube.com/embed?listType=playlist&amp;list=UUgCUPJsVVeKOQ[/embedyt]';
    const mr = new MoRongShortcode(wpGia());
    await mr.napTruoc([html]);
    const kq = mr.moRongCoGhi(html);
    expect(kq.thatBai).toEqual(["ux_image#13"]);
    expect(kq.daBo).toEqual(["ux_image#99"]);
    expect(kq.html).toContain("youtube-nocookie.com/embed/videoseries?list=UUgCUPJsVVeKOQ");
  });

  it("làm sạch là phép bất biến: lần hai không đổi (kể cả chữ rác trong iframe)", () => {
    const vao = '<p><iframe src="https://www.youtube.com/embed/abc123xyz" width="560" height="315"><span data-mce-type="bookmark">&lt;b&gt;</span></iframe></p><p>[Fine Grayscale] &amp; 5 &lt; 6</p>';
    // Đường thật: bộ nhập làm sạch (có shortcode) → lưu (hook làm sạch, KHÔNG shortcode) → dựng trang (làm sạch lần nữa).
    const nhap = lamSachHtml(vao).html;
    const luu = lamSachLuu(nhap).html;
    expect(luu).toBe(nhap);
    expect(lamSachLuu(luu).html).toBe(luu);
    expect(nhap).not.toContain("bookmark");
  });

  it("P5-12: chữ trong ngoặc vuông mã hóa (&#91;xyz&#93;) không mất qua nhập → lưu → dựng trang", () => {
    const nhap = lamSachHtml("<p>&#91;xyz&#93; và &#91;gallery ids=&quot;1&quot;&#93;</p>");
    expect(nhap.ghi.shortcodeBo).toEqual([]);
    const luu = lamSachLuu(nhap.html).html;
    const dung = lamSachLuu(luu).html;
    expect(dung).toBe(nhap.html);
    expect(dung).toContain("[xyz]");
    expect(dung).toContain("[gallery ids=");
  });

  it("P5-14: playlist YouTube ở mọi dạng URL", async () => {
    const mr = new MoRongShortcode(wpGia());
    for (const u of ["https://www.youtube.com/playlist?list=PL1234567", "https://www.youtube.com/watch?v=abcdef12&list=PL1234567", "https://www.youtube.com/embed?list=PL1234567&listType=playlist"]) {
      const kq = mr.moRongCoGhi(`[embedyt]${u}[/embedyt]`);
      expect(kq.thatBai, u).toEqual([]);
      expect(kq.html, u).toContain("embed/videoseries?list=PL1234567");
    }
    const la = mr.moRongCoGhi("[embedyt]https://evil.example/playlist?list=PL1234567[/embedyt]");
    expect(la.thatBai).toHaveLength(1);
  });
});
