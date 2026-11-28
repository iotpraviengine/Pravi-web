"use client";

import { useEffect } from "react";

/**
 * Tăng cường cho MenuChinh (không bắt buộc — tắt JavaScript menu vẫn chạy bằng `<details>`):
 * - mở một `<details>` thì đóng các cái khác (trừ cái chứa nó); bấm ra ngoài thì đóng hết;
 * - Esc đóng menu đang mở và trả focus về nút của nó;
 * - máy tính có chuột (23/11): rê vào mục cha mở sau 80 ms, rời ra đóng sau 220 ms (đi chéo xuống bảng không bị đóng);
 *   cú bấm ngay sau khi rê mở không làm đóng bảng;
 * - phím ↓ trên mục cha (tên hoặc mũi tên) mở bảng và vào liên kết đầu; ↑/↓ đi giữa các liên kết trong bảng;
 * - đánh dấu `aria-current="page"` cho liên kết trùng trang đang xem và `data-dang` cho mục cha chứa nó;
 * - đặt --dau-cao (chiều cao đầu trang) cho ngăn kéo điện thoại.
 */
export function MenuDong() {
  useEffect(() => {
    const ds = () => [...document.querySelectorAll<HTMLDetailsElement>("[data-menu] details, details[data-menu]")];
    const dongTru = (giu?: Element | null) => {
      for (const d of ds()) if (d.open && !(giu && (d === giu || d.contains(giu)))) d.open = false;
    };
    const dau = document.querySelector<HTMLElement>("header");
    const datCao = () => {
      if (dau) document.documentElement.style.setProperty("--dau-cao", `${Math.round(dau.getBoundingClientRect().bottom)}px`);
    };
    const khiMo = (e: Event) => {
      const d = e.target as HTMLDetailsElement;
      if (d.open) {
        dongTru(d);
        if (d.hasAttribute("data-menu")) datCao();
      }
      // Ô tìm ở đầu trang: mở là gõ được ngay (Fable kiểm 21/11).
      if (d.open && d.hasAttribute("data-tim")) d.querySelector<HTMLInputElement>("input[type=search]")?.focus();
    };
    const khiBam = (e: MouseEvent) => {
      const t = e.target as Element;
      if (!t.closest("[data-menu]")) dongTru();
    };
    const lienKet = (d: Element) => [...d.querySelectorAll<HTMLAnchorElement>(":scope > div a[href]")];
    const khiPhim = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "Escape") {
        const mo = ds().filter((d) => d.open);
        if (!mo.length) return;
        // Trả focus về nút của menu NGOÀI CÙNG (ngăn kéo điện thoại có nhóm con lồng bên trong).
        const ngoai = mo.find((d) => !d.parentElement?.closest("details")) ?? mo[0];
        dongTru();
        ngoai.querySelector("summary")?.focus();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      // Tên mục (liên kết tới trang tổng, 23/11): ↓ mở bảng của mục đó và vào liên kết đầu.
      if (t.hasAttribute("data-ten-muc") && e.key === "ArrowDown") {
        const bang = t.parentElement?.querySelector<HTMLDetailsElement>(":scope > details");
        const dau = bang && lienKet(bang)[0];
        if (!bang || !dau) return;
        e.preventDefault();
        bang.open = true;
        dau.focus();
        return;
      }
      const d = t.closest<HTMLDetailsElement>("nav[data-menu] details");
      if (!d) return;
      const lk = lienKet(d);
      if (!lk.length) return;
      if (t.tagName === "SUMMARY") {
        if (e.key !== "ArrowDown") return;
        e.preventDefault();
        d.open = true;
        lk[0].focus();
        return;
      }
      const i = lk.indexOf(t as HTMLAnchorElement);
      if (i < 0) return;
      e.preventDefault();
      if (e.key === "ArrowUp" && i === 0) d.querySelector("summary")?.focus();
      else lk[Math.min(lk.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))].focus();
    };

    const duong = location.pathname;
    for (const a of document.querySelectorAll<HTMLAnchorElement>("[data-menu] a[href]")) {
      if (a.getAttribute("href") === duong) {
        a.setAttribute("aria-current", "page");
        a.closest("nav[data-menu] details")?.setAttribute("data-dang", "");
      }
    }
    for (const d of document.querySelectorAll<HTMLElement>("nav[data-menu] details[data-goc]")) {
      if (d.dataset.goc && d.dataset.goc !== "/" && duong.startsWith(d.dataset.goc)) d.setAttribute("data-dang", "");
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

    // Ô tìm: mở và focus NGAY trong cú bấm (sự kiện toggle đến muộn, phím gõ liền sau cú bấm rơi vào <summary> — rà 28/11).
    const huyTim: (() => void)[] = [];
    for (const d of document.querySelectorAll<HTMLDetailsElement>("details[data-tim]")) {
      const sm = d.querySelector("summary");
      const o = d.querySelector<HTMLInputElement>("input[type=search]");
      if (!sm || !o) continue;
      const bamTim = (e: MouseEvent) => {
        if (d.open) return;
        e.preventDefault();
        d.open = true;
        o.focus();
      };
      sm.addEventListener("click", bamTim);
      huyTim.push(() => sm.removeEventListener("click", bamTim));
    }

    // Rê chuột (chỉ thiết bị có chuột thật).
    const coChuot = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const huy: (() => void)[] = [];
    if (coChuot) {
      for (const li of document.querySelectorAll<HTMLElement>("nav[data-menu] [data-tha]")) {
        const d = li.querySelector("details");
        const sm = d?.querySelector("summary");
        if (!d || !sm) continue;
        let hen = 0;
        let moLuc = 0;
        const vao = () => {
          clearTimeout(hen);
          hen = window.setTimeout(() => {
            if (!d.open) {
              d.open = true;
              moLuc = Date.now();
            }
          }, 80);
        };
        const ra = () => {
          clearTimeout(hen);
          hen = window.setTimeout(() => {
            if (!d.contains(document.activeElement)) d.open = false;
          }, 220);
        };
        const bam = (e: MouseEvent) => {
          if (d.open && Date.now() - moLuc < 700) e.preventDefault();
        };
        li.addEventListener("pointerenter", vao);
        li.addEventListener("pointerleave", ra);
        sm.addEventListener("click", bam);
        huy.push(() => {
          clearTimeout(hen);
          li.removeEventListener("pointerenter", vao);
          li.removeEventListener("pointerleave", ra);
          sm.removeEventListener("click", bam);
        });
      }
    }

    document.addEventListener("click", khiBam);
    document.addEventListener("keydown", khiPhim);
    addEventListener("resize", datCao);
    datCao();
    return () => {
      tat.forEach((d) => {
        d.removeEventListener("toggle", khiMo);
        d.removeEventListener("focusout", khiRoi);
      });
      huy.forEach((f) => f());
      huyTim.forEach((f) => f());
      document.removeEventListener("click", khiBam);
      document.removeEventListener("keydown", khiPhim);
      removeEventListener("resize", datCao);
    };
  }, []);
  return null;
}
