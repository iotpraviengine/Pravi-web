import { describe, expect, it } from "vitest";

import { duongTaiNguyen, trichTaiNguyen } from "../../src/lib/taiNguyenHtml";

/** Codex P5-17: một quy tắc trích tài nguyên cho trình tải, bộ nhập và trình quét. */
describe("trích tài nguyên /wp-content/uploads/", () => {
  it("src, href, srcset (từng ứng viên), poster, data-src; URL tuyệt đối; bỏ query/fragment; giải mã; không trùng", () => {
    const html = [
      '<img src="/wp-content/uploads/a.jpg" srcset="/wp-content/uploads/a-300.jpg 300w, https://skv.lighting/wp-content/uploads/a-800.jpg 800w">',
      '<a href="/wp-content/uploads/t%C3%A0i-li%E1%BB%87u.pdf?v=2#trang-3">PDF</a>',
      '<video poster="/wp-content/uploads/p.jpg" src="https://www.skv.lighting/wp-content/uploads/v.mp4"></video>',
      '<img data-src="/wp-content/uploads/lazy.webp" src="/wp-content/uploads/a.jpg">',
      '<a href="/novastar-h5/">không phải tệp</a><img src="https://example.com/wp-content/uploads/x.jpg">',
    ].join("");
    expect(trichTaiNguyen(html).sort()).toEqual(
      [
        "/wp-content/uploads/a.jpg",
        "/wp-content/uploads/a-300.jpg",
        "/wp-content/uploads/a-800.jpg",
        "/wp-content/uploads/tài-liệu.pdf",
        "/wp-content/uploads/p.jpg",
        "/wp-content/uploads/v.mp4",
        "/wp-content/uploads/lazy.webp",
      ].sort(),
    );
  });

  it("không nhận đường dẫn thoát thư mục", () => {
    expect(duongTaiNguyen("/wp-content/uploads/../../etc/passwd")).toBeNull();
  });
});
