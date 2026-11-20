"use client";

import { useEffect } from "react";

/**
 * Tăng cường cho MenuChinh (không bắt buộc — tắt JavaScript menu vẫn chạy):
 * - mở một `<details>` thì đóng các cái khác; bấm ra ngoài thì đóng hết;
 * - Esc đóng menu đang mở và trả focus về nút của nó;
 * - đánh dấu `aria-current="page"` cho liên kết trùng trang đang xem.
 */
export function MenuDong() {
  useEffect(() => {
    const ds = () => [...document.querySelectorAll<HTMLDetailsElement>("[data-menu] details, details[data-menu]")];
    const dongTru = (giu?: Element | null) => {
      for (const d of ds()) if (d.open && !(giu && (d === giu || d.contains(giu)))) d.open = false;
    };
    const khiMo = (e: Event) => {
      const d = e.target as HTMLDetailsElement;
      if (d.open) dongTru(d);
    };
    const khiBam = (e: MouseEvent) => {
      const t = e.target as Element;
      if (!t.closest("[data-menu]")) dongTru();
    };
    const khiPhim = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const mo = ds().filter((d) => d.open);
      if (!mo.length) return;
      const trong = mo[mo.length - 1];
      dongTru();
      trong.querySelector("summary")?.focus();
    };
    const duong = location.pathname;
    for (const a of document.querySelectorAll<HTMLAnchorElement>("[data-menu] a[href]")) {
      if (a.getAttribute("href") === duong) a.setAttribute("aria-current", "page");
    }
    const tat = ds();
    tat.forEach((d) => d.addEventListener("toggle", khiMo));
    document.addEventListener("click", khiBam);
    document.addEventListener("keydown", khiPhim);
    return () => {
      tat.forEach((d) => d.removeEventListener("toggle", khiMo));
      document.removeEventListener("click", khiBam);
      document.removeEventListener("keydown", khiPhim);
    };
  }, []);
  return null;
}
