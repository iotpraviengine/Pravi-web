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
      // Ô tìm ở đầu trang: mở là gõ được ngay (Fable kiểm 21/11).
      if (d.open && d.hasAttribute("data-tim")) d.querySelector<HTMLInputElement>("input[type=search]")?.focus();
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
    // Focus rời khỏi một menu đang mở (Tab ra ngoài) → đóng, để bảng xổ không che phần tử đang focus (WCAG 2.4.11, Fable S-06).
    const khiRoi = (e: FocusEvent) => {
      const d = e.currentTarget as HTMLDetailsElement;
      const toi = e.relatedTarget as Node | null;
      if (d.open && toi && !d.contains(toi)) d.open = false;
    };
    const tat = ds();
    tat.forEach((d) => {
      d.addEventListener("toggle", khiMo);
      d.addEventListener("focusout", khiRoi);
    });
    document.addEventListener("click", khiBam);
    document.addEventListener("keydown", khiPhim);
    return () => {
      tat.forEach((d) => {
        d.removeEventListener("toggle", khiMo);
        d.removeEventListener("focusout", khiRoi);
      });
      document.removeEventListener("click", khiBam);
      document.removeEventListener("keydown", khiPhim);
    };
  }, []);
  return null;
}
