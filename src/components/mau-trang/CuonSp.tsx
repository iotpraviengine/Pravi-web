"use client";

import { useEffect } from "react";

/**
 * Chuyển động trang sản phẩm chung (26/11, scroll-craft có chọn lọc). Chỉ gắn hành vi lên markup do server dựng sẵn;
 * tắt JavaScript trang vẫn đủ nội dung. Giảm chuyển động: bỏ trôi và hiện dần, giữ thanh bám và ô tìm thông số.
 *  - [data-sp-dau]: đặt --p (0 → 1) theo độ cuộn qua đầu trang, CSS dùng cho các lớp trôi.
 *  - [data-sp-thanh]: thêm data-ro khi đầu trang khuất (hiện ảnh nhỏ + tên), gạch chân mục đang đọc.
 *  - [data-hien]: hiện dần một lần khi cuộn tới.
 *  - [data-ts-khoi]: bảng thông số — nhóm đóng/mở, "Mở tất cả", ô tìm [data-loc-ts] (ẩn nhóm [data-nhom-ts] không còn dòng nào).
 */
export function CuonSp() {
  useEffect(() => {
    const giam = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    const dau = document.querySelector<HTMLElement>("[data-sp-dau]");
    const thanh = document.querySelector<HTMLElement>("[data-sp-thanh]");
    const don: (() => void)[] = [];

    // Lớp trôi ở đầu trang: một rAF mỗi lần cuộn.
    if (dau && !giam) {
      let cho = 0;
      const ve = () => {
        cho = 0;
        const r = dau.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
        dau.style.setProperty("--p", p.toFixed(3));
      };
      const cuon = () => {
        if (!cho) cho = requestAnimationFrame(ve);
      };
      addEventListener("scroll", cuon, { passive: true });
      ve();
      don.push(() => removeEventListener("scroll", cuon));
    }

    // Thanh bám: đổi trạng thái khi đầu trang khuất.
    if (dau && thanh) {
      const io = new IntersectionObserver(([e]) => thanh.toggleAttribute("data-ro", !e.isIntersecting), {
        rootMargin: `-${parseInt(getComputedStyle(root).getPropertyValue("--dau-cao")) || 64}px 0px 0px 0px`,
      });
      const moc = dau.querySelector("[data-sp-moc]") ?? dau;
      io.observe(moc);
      don.push(() => io.disconnect());

      // Mục đang đọc: phần có tiêu đề gần mép trên nhất.
      const lk = [...thanh.querySelectorAll<HTMLAnchorElement>("ul a[href^='#']")];
      const muc = lk.map((a) => document.getElementById(a.hash.slice(1))?.closest("section")).filter(Boolean) as HTMLElement[];
      if (muc.length) {
        const dangDoc = new Map<Element, boolean>();
        const io2 = new IntersectionObserver(
          (es) => {
            es.forEach((e) => dangDoc.set(e.target, e.isIntersecting));
            const k = muc.findIndex((m) => dangDoc.get(m));
            lk.forEach((a, i) => (i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
          },
          { rootMargin: "-30% 0px -60% 0px" },
        );
        muc.forEach((m) => io2.observe(m));
        don.push(() => io2.disconnect());
      }
    }

    // Hiện dần từng phần.
    const hien = [...document.querySelectorAll<HTMLElement>("[data-hien]")];
    if (giam) hien.forEach((el) => el.setAttribute("data-hien", "da"));
    else {
      root.setAttribute("data-co-hien", "");
      const io3 = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              e.target.setAttribute("data-hien", "da");
              io3.unobserve(e.target);
            }
          }),
        { rootMargin: "0px 0px -10% 0px" },
      );
      hien.forEach((el) => io3.observe(el));
      don.push(() => io3.disconnect());
      // Nhảy bằng neo (#thong-so, mục lục, thanh mục): hiện mục đích ngay, trước khi cuộn tới (rà 28/11).
      const hienNeo = (id: string) => {
        const dich = id ? document.getElementById(decodeURIComponent(id)) : null;
        const muc = dich?.closest<HTMLElement>("[data-hien]") ?? (dich?.hasAttribute("data-hien") ? dich : null);
        muc?.setAttribute("data-hien", "da");
      };
      const bamNeo = (e: MouseEvent) => {
        const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
        if (a) hienNeo(a.getAttribute("href")!.slice(1));
      };
      const doiNeo = () => hienNeo(location.hash.slice(1));
      hienNeo(location.hash.slice(1));
      document.addEventListener("click", bamNeo, true);
      addEventListener("hashchange", doiNeo);
      don.push(() => {
        document.removeEventListener("click", bamNeo, true);
        removeEventListener("hashchange", doiNeo);
      });
    }

    // Bảng thông số (02/12): mỗi nhóm <details data-nhom-ts> đóng/mở riêng, nút "Mở tất cả / Thu gọn tất cả", ô tìm.
    // Tìm: không phân biệt hoa thường và dấu; khớp tên nhóm thì hiện cả nhóm; nhóm có dòng khớp tự mở; xóa từ khóa thì trả lại
    // trạng thái đóng/mở trước khi tìm. Chỉ ẩn/hiện, không đụng nội dung — nút chép dùng dữ liệu riêng, không đọc bảng.
    const khoi = document.querySelector<HTMLElement>("[data-ts-khoi]");
    if (khoi) {
      const o = khoi.querySelector<HTMLInputElement>("[data-loc-ts]");
      const nhom = [...khoi.querySelectorAll<HTMLDetailsElement>("details[data-nhom-ts]")];
      const nut = khoi.querySelector<HTMLButtonElement>("[data-mo-tat-ca]");
      const dem = khoi.querySelector<HTMLElement>("[data-loc-dem]");
      const trong = khoi.querySelector<HTMLElement>("[data-ts-trong]");
      const xoa = trong?.querySelector<HTMLButtonElement>("[data-xoa-tim]");
      const bo = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
      let truocTim: boolean[] | null = null;
      const capNhat = () => {
        nhom.forEach((d) => d.querySelector("summary")?.setAttribute("aria-expanded", String(d.open)));
        if (nut) {
          const het = nhom.length > 0 && nhom.every((d) => d.open);
          nut.textContent = het ? "Thu gọn tất cả" : "Mở tất cả";
          nut.setAttribute("aria-expanded", String(het));
        }
      };
      nhom.forEach((d) => d.addEventListener("toggle", capNhat));
      const moTatCa = () => {
        const mo = !nhom.every((d) => d.open);
        nhom.forEach((d) => (d.open = mo));
        if (truocTim) truocTim = nhom.map(() => mo);
        capNhat();
      };
      if (nut) {
        nut.hidden = false;
        nut.addEventListener("click", moTatCa);
      }
      const loc = () => {
        if (!o) return;
        const q = bo(o.value.trim());
        if (q && !truocTim) truocTim = nhom.map((d) => d.open);
        let n = 0;
        khoi.querySelectorAll<HTMLElement>("[data-nhom-ts]").forEach((g) => {
          const khopNhom = Boolean(q) && bo(g.querySelector("summary h3")?.textContent ?? "").includes(q);
          let con = 0;
          g.querySelectorAll<HTMLElement>("tr").forEach((tr) => {
            const ok = !q || khopNhom || bo(tr.textContent ?? "").includes(q);
            tr.hidden = !ok;
            if (ok) con++;
          });
          g.hidden = con === 0;
          if (q && con && g instanceof HTMLDetailsElement) g.open = true;
          n += con;
        });
        if (!q && truocTim) {
          const t = truocTim;
          nhom.forEach((d, i) => (d.open = t[i]));
          truocTim = null;
        }
        if (dem) dem.textContent = q && n ? `${n} dòng khớp` : "";
        if (trong) trong.hidden = !(q && n === 0);
        capNhat();
      };
      const xoaTim = () => {
        if (!o) return;
        o.value = "";
        loc();
        o.focus();
      };
      o?.addEventListener("input", loc);
      xoa?.addEventListener("click", xoaTim);
      capNhat();
      don.push(() => {
        o?.removeEventListener("input", loc);
        xoa?.removeEventListener("click", xoaTim);
        nut?.removeEventListener("click", moTatCa);
        nhom.forEach((d) => d.removeEventListener("toggle", capNhat));
      });
    }

    return () => {
      don.forEach((f) => f());
      root.removeAttribute("data-co-hien");
    };
  }, []);
  return null;
}
