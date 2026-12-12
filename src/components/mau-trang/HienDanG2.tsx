"use client";

import { useEffect } from "react";

/**
 * Hiện dần khi cuộn (chung.js của mẫu GUDRIX 2): thêm `.js` vào <html>, rồi mỗi phần tử [data-hien] lọt vào khung nhìn được gắn
 * `.da-hien` một lần. Quan sát cả phần tử sinh ra sau (lọc/phân trang đổi lưới kết quả) bằng MutationObserver.
 * Giảm chuyển động hoặc không có IntersectionObserver: hiện hết ngay.
 */
export function HienDanG2() {
  useEffect(() => {
    document.documentElement.classList.add("js");
    const chen = (e: Element) => e.classList.add("da-hien");
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const hetThay = () => document.querySelectorAll("[data-hien]").forEach(chen);
      hetThay();
      const mo = new MutationObserver(hetThay);
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (en.isIntersecting) {
            chen(en.target);
            io.unobserve(en.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    const quet = () => document.querySelectorAll("[data-hien]:not(.da-hien)").forEach((e) => io.observe(e));
    quet();
    const mo = new MutationObserver(quet);
    mo.observe(document.body, { childList: true, subtree: true });
    // Nhảy bằng neo (#ts…): hiện đích ngay, không chờ cuộn tới.
    const neo = () => {
      const d = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
      d?.closest("[data-hien]")?.classList.add("da-hien");
    };
    neo();
    addEventListener("hashchange", neo);
    return () => {
      io.disconnect();
      mo.disconnect();
      removeEventListener("hashchange", neo);
    };
  }, []);
  return null;
}
