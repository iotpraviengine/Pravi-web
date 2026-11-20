import { describe, expect, it } from "vitest";

import { lamSachHtml } from "../../scripts/nhap-wordpress/lamSachHtml";
import { MoRongShortcode } from "../../scripts/nhap-wordpress/shortcode";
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
});
