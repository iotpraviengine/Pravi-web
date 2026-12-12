"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { G2OTim } from "./G2OTim";

/**
 * Hành vi của đầu trang (dựng lại g2-menu.js + g2-tim.js của mẫu; markup có sẵn ở MenuChinh.tsx):
 * - điện thoại (≤ 900 px): nút Menu bật/tắt `.dau.mo`, lớp phủ `.lop-phu`, khóa cuộn (html.khoa-cuon); Esc, bấm lớp phủ, bấm
 *   một mục, hoặc quay về khổ máy tính thì đóng;
 * - máy tính: thanh nổi `.dau-noi` hiện (`.hien`) khi khối đầu trang (`[data-khoi-dau]`, không có thì chính header) cuộn khuất
 *   phía trên; ẩn thì không nhận focus (inert);
 * - ô tìm `.o-tim` mở ngay dưới nút kính lúp bấm (máy tính) hoặc phủ cả màn (điện thoại, html.dang-tim);
 * - đánh dấu `aria-current="page"` cho mục đang xem.
 * Không có JavaScript: nút kính lúp là liên kết tới /tim-kiem/, <noscript> ở MenuChinh mở sẵn bảng sáu mục.
 */
export function MenuDong({ zaloUrl }: { zaloUrl: string }) {
  const duong = usePathname();
  const [timMo, datTimMo] = useState(false);
  const [vitri, datVitri] = useState<{ top: number; right: number } | null>(null);
  const nutMo = useRef<HTMLElement | null>(null);

  const dongTim = useCallback(() => {
    datTimMo(false);
    nutMo.current?.focus();
  }, []);

  // Mục đang xem: trùng địa chỉ hoặc nằm dưới địa chỉ của mục.
  // Trang ở gốc (chi tiết sản phẩm, trang không gian, chi tiết dự án, bài tin) không nằm dưới địa chỉ mục: tra theo dấu của <main>
  // (data-g2 cụm Sản phẩm, data-trang cụm hub) để tô đúng mục như mẫu.
  useEffect(() => {
    const ds = document.querySelectorAll<HTMLAnchorElement>("a[data-muc]");
    const m = document.querySelector<HTMLElement>("main");
    const theoTrang: Record<string, string> = { "san-pham": "/san-pham/", "nhom-sp": "/san-pham/", "ct-sp": "/san-pham/", kg: "/giai-phap/", ct: "/cong-trinh/", bai: "/tin-tuc/", lh: "/lien-he/" };
    const khop = [...ds].some((a) => {
      const h = a.getAttribute("href") ?? "";
      return h && h !== "/" && duong.startsWith(h);
    });
    const duPhong = khop ? null : theoTrang[m?.dataset.g2 ?? ""] ?? theoTrang[m?.dataset.trang ?? ""] ?? null;
    for (const a of ds) {
      const h = a.getAttribute("href") ?? "";
      if (h && (duong.startsWith(h) || h === duPhong)) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
  }, [duong]);

  // Thanh đầu trang điện thoại chỉ nổi bóng khi đã cuộn quá 100px (g2-hieu-ung.js của mẫu: html.da-cuon).
  useEffect(() => {
    const goc = document.documentElement;
    const xet = () => goc.classList.toggle("da-cuon", scrollY > 100);
    addEventListener("scroll", xet, { passive: true });
    xet();
    return () => {
      removeEventListener("scroll", xet);
      goc.classList.remove("da-cuon");
    };
  }, []);

  // Menu điện thoại.
  useEffect(() => {
    const dau = document.querySelector<HTMLElement>("[data-dau]");
    const nut = document.querySelector<HTMLButtonElement>("[data-nut-menu]");
    const phu = document.querySelector<HTMLElement>("[data-lop-phu]");
    if (!dau || !nut || !phu) return;
    const dat = (mo: boolean) => {
      dau.classList.toggle("mo", mo);
      nut.setAttribute("aria-expanded", String(mo));
      phu.hidden = !mo;
      document.documentElement.classList.toggle("khoa-cuon", mo);
    };
    const bam = () => dat(!dau.classList.contains("mo"));
    const dongPhu = () => dat(false);
    const phim = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dau.classList.contains("mo")) {
        dat(false);
        nut.focus();
      }
    };
    const khiBamNav = (e: MouseEvent) => {
      if ((e.target as Element).closest("a")) dat(false);
    };
    const nav = dau.querySelector("nav");
    const mq = matchMedia("(min-width: 901px)");
    const khiDoiKho = (e: MediaQueryListEvent) => {
      if (e.matches) dat(false);
    };
    nut.addEventListener("click", bam);
    phu.addEventListener("click", dongPhu);
    addEventListener("keydown", phim);
    nav?.addEventListener("click", khiBamNav as EventListener);
    mq.addEventListener("change", khiDoiKho);
    return () => {
      nut.removeEventListener("click", bam);
      phu.removeEventListener("click", dongPhu);
      removeEventListener("keydown", phim);
      nav?.removeEventListener("click", khiBamNav as EventListener);
      mq.removeEventListener("change", khiDoiKho);
      dat(false);
    };
  }, []);

  // Bảng Sản phẩm (BangSanPham.tsx, Mạnh 12/12): máy tính rê chuột mở/đóng có trễ, bấm mũi tên bật/tắt, Esc hoặc bấm ra ngoài
  // thì đóng; điện thoại mũi tên mở danh sách nhóm ngay dưới mục trong menu. Đổi trang thì đóng hết.
  useEffect(() => {
    const mayTinh = matchMedia("(min-width: 901px)");
    const coChuot = matchMedia("(hover: hover)");
    const don: (() => void)[] = [];
    for (const nut of document.querySelectorAll<HTMLButtonElement>("[data-mo-sp]")) {
      const id = nut.getAttribute("aria-controls") ?? "";
      const bang = document.getElementById(id);
      const dd = document.getElementById(`${id}-dd`);
      const muc = nut.closest<HTMLElement>("[data-muc-sp]");
      if (!bang || !muc) continue;
      let hen = 0;
      const dat = (mo: boolean) => {
        clearTimeout(hen);
        if (mayTinh.matches) {
          bang.hidden = !mo;
          if (dd) dd.hidden = true;
        } else {
          bang.hidden = true;
          if (dd) dd.hidden = !mo;
        }
        nut.setAttribute("aria-expanded", String(mo));
      };
      const dangMo = () => nut.getAttribute("aria-expanded") === "true";
      const bam = (e: MouseEvent) => {
        e.stopPropagation();
        dat(!dangMo());
      };
      const vao = () => {
        if (!mayTinh.matches || !coChuot.matches) return;
        clearTimeout(hen);
        if (!dangMo()) hen = window.setTimeout(() => dat(true), 80);
      };
      const ra = () => {
        if (!mayTinh.matches || !coChuot.matches) return;
        clearTimeout(hen);
        hen = window.setTimeout(() => dat(false), 200);
      };
      const phim = (e: KeyboardEvent) => {
        if (e.key === "Escape" && dangMo() && mayTinh.matches) {
          dat(false);
          nut.focus();
        }
      };
      const ngoai = (e: MouseEvent) => {
        const t = e.target as Node;
        if (mayTinh.matches && dangMo() && !muc.contains(t) && !bang.contains(t)) dat(false);
      };
      const roiFocus = (e: FocusEvent) => {
        const t = e.relatedTarget as Node | null;
        if (mayTinh.matches && dangMo() && t && !muc.contains(t) && !bang.contains(t)) dat(false);
      };
      const doiKho = () => dat(false);
      nut.addEventListener("click", bam);
      for (const el of [muc, bang]) {
        el.addEventListener("pointerenter", vao);
        el.addEventListener("pointerleave", ra);
        el.addEventListener("focusout", roiFocus);
      }
      addEventListener("keydown", phim);
      document.addEventListener("click", ngoai);
      mayTinh.addEventListener("change", doiKho);
      don.push(() => {
        clearTimeout(hen);
        nut.removeEventListener("click", bam);
        for (const el of [muc, bang]) {
          el.removeEventListener("pointerenter", vao);
          el.removeEventListener("pointerleave", ra);
          el.removeEventListener("focusout", roiFocus);
        }
        removeEventListener("keydown", phim);
        document.removeEventListener("click", ngoai);
        mayTinh.removeEventListener("change", doiKho);
        dat(false);
      });
    }
    return () => don.forEach((d) => d());
  }, [duong]);

  // Thanh nổi (máy tính): theo dõi khối đầu trang; chạy lại khi đổi trang vì khối đầu đổi theo trang.
  useEffect(() => {
    const noi = document.querySelector<HTMLElement>("[data-noi]");
    if (!noi) return;
    const khoiDau = document.querySelector<HTMLElement>("[data-khoi-dau]") ?? document.querySelector<HTMLElement>("[data-dau]");
    const hien = (v: boolean) => {
      noi.classList.toggle("hien", v);
      noi.inert = !v;
      noi.setAttribute("aria-hidden", String(!v));
    };
    hien(false);
    if (!khoiDau) return;
    const qs = new IntersectionObserver(([e]) => hien(!e.isIntersecting && e.boundingClientRect.top < 0));
    qs.observe(khoiDau);
    return () => qs.disconnect();
  }, [duong]);

  // Nút kính lúp (đầu trang và thanh nổi).
  useEffect(() => {
    const nuts = [...document.querySelectorAll<HTMLElement>("[data-nut-tim]")];
    const gan = nuts.map((nut) => {
      nut.setAttribute("role", "button");
      nut.setAttribute("aria-haspopup", "dialog");
      nut.setAttribute("aria-expanded", "false");
      const bam = (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const dangMo = document.documentElement.classList.contains("dang-tim");
        if (dangMo) {
          datTimMo(false);
          return;
        }
        nutMo.current = nut;
        const r = nut.getBoundingClientRect();
        datVitri(innerWidth > 900 ? { top: r.bottom + 10, right: Math.max(10, innerWidth - r.right - 10) } : null);
        datTimMo(true);
      };
      nut.addEventListener("click", bam);
      return () => nut.removeEventListener("click", bam);
    });
    return () => gan.forEach((g) => g());
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dang-tim", timMo);
    for (const n of document.querySelectorAll<HTMLElement>("[data-nut-tim]")) n.setAttribute("aria-expanded", String(timMo));
    if (!timMo) return;
    const phim = (e: KeyboardEvent) => {
      if (e.key === "Escape") dongTim();
    };
    const ngoai = (e: MouseEvent) => {
      const t = e.target as Element;
      if (!t.closest("#o-tim") && !t.closest("[data-nut-tim]")) datTimMo(false);
    };
    addEventListener("keydown", phim);
    document.addEventListener("click", ngoai);
    return () => {
      removeEventListener("keydown", phim);
      document.removeEventListener("click", ngoai);
      document.documentElement.classList.remove("dang-tim");
    };
  }, [timMo, dongTim]);

  return <G2OTim mo={timMo} vitri={vitri} dong={dongTim} zaloUrl={zaloUrl} />;
}
