import { describe, expect, it } from "vitest";

import { cookieDangNhap } from "../../src/lib/cookieDangNhap";
import { headerChongNhung } from "../../src/lib/headerBaoMat";

describe("02/12 bảo mật: cookie đăng nhập theo cấu hình máy chủ", () => {
  it("site https → Secure; http local → không Secure (vẫn đăng nhập được)", () => {
    expect(cookieDangNhap({ NEXT_PUBLIC_SITE_URL: "https://moi.skv.lighting" }).secure).toBe(true);
    expect(cookieDangNhap({ NEXT_PUBLIC_SITE_URL: "http://localhost:3016" }).secure).toBe(false);
    expect(cookieDangNhap({}).secure).toBe(false);
  });
  it("COOKIE_SECURE ghi đè rõ ràng cả hai chiều", () => {
    expect(cookieDangNhap({ NEXT_PUBLIC_SITE_URL: "http://192.168.1.5", COOKIE_SECURE: "1" }).secure).toBe(true);
    expect(cookieDangNhap({ NEXT_PUBLIC_SITE_URL: "https://moi.skv.lighting", COOKIE_SECURE: "0" }).secure).toBe(false);
  });
  it("SameSite Lax", () => {
    expect(cookieDangNhap({}).sameSite).toBe("Lax");
  });
});

describe("02/12 bảo mật: header chống nhúng", () => {
  const ds = headerChongNhung();
  const cuoi = (duong: string, khoa: string) => {
    // Next: quy tắc sau ghi đè quy tắc trước cùng khóa — lấy quy tắc khớp cuối cùng.
    const khop = ds.filter((n) => (n.source === "/:path*" ? true : n.source === "/admin" ? duong === "/admin" : duong.startsWith("/admin/")));
    return khop.flatMap((n) => n.headers).filter((h) => h.key === khoa).at(-1)?.value;
  };
  it("trang thường: chỉ chính site được nhúng", () => {
    expect(cuoi("/novastar-h2/", "Content-Security-Policy")).toBe("frame-ancestors 'self'");
    expect(cuoi("/novastar-h2/", "X-Frame-Options")).toBe("SAMEORIGIN");
  });
  it("quản trị: không cho nhúng", () => {
    for (const d of ["/admin", "/admin/login", "/admin/collections/san-pham"]) {
      expect(cuoi(d, "Content-Security-Policy")).toBe("frame-ancestors 'none'");
      expect(cuoi(d, "X-Frame-Options")).toBe("DENY");
    }
  });
  it("chỉ frame-ancestors, không chặn iframe YouTube (không có frame-src/script-src)", () => {
    for (const n of ds) for (const h of n.headers) if (h.key === "Content-Security-Policy") expect(h.value).not.toMatch(/frame-src|script-src|default-src/);
  });
});
