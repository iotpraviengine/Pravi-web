"use client";

import { useEffect } from "react";

/**
 * Hành vi của trang chủ GUDRIX 2, dựng lại từ các script của mẫu (mau-3-phong-cach: chung.js hiện dần, g2-hieu-ung.js số đếm + vá lưới,
 * g2-khuon.js đặt logo theo phần ảnh thật, g2-du-anh.js nền mờ cho ảnh lệch khung). Không vẽ gì; chỉ gắn lớp / biến CSS lên DOM
 * đã render sẵn trong `main[data-trang="chu"]`. Phần đổi ảnh của khối mở đầu và khối không gian nằm ở AnhChay / KhongGianChon.
 * Không có JS thì mọi thứ vẫn hiện đủ (lớp `.js` chỉ thêm ở đây).
 */
export function HieuUngTrangChu() {
  useEffect(() => {
    const main = document.querySelector<HTMLElement>('main[data-trang="chu"]');
    if (!main) return;
    const huy: (() => void)[] = [];
    const giam = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const goc = document.documentElement;
    const coSan = goc.classList.contains("js");
    goc.classList.add("js");
    if (!coSan) huy.push(() => goc.classList.remove("js"));

    // 1 · Hiện dần từng phần khi cuộn tới (chung.js)
    const hien = [...main.querySelectorAll("[data-hien]")];
    if (!("IntersectionObserver" in window)) hien.forEach((e) => e.classList.add("da-hien"));
    else {
      const io = new IntersectionObserver(
        (ds) =>
          ds.forEach((d) => {
            if (d.isIntersecting) {
              d.target.classList.add("da-hien");
              io.unobserve(d.target);
            }
          }),
        { rootMargin: "0px 0px -8% 0px" },
      );
      hien.forEach((e) => io.observe(e));
      huy.push(() => io.disconnect());
    }

    // 2 · Số đếm tăng dần từ 0 tới số thật khi lộ ra (0,9 giây); giảm chuyển động thì số hiện sẵn (g2-hieu-ung.js)
    if (!giam && "IntersectionObserver" in window) {
      const chay = (el: HTMLElement) => {
        const dich = Number(el.dataset.dem), t0 = performance.now(), dai = 900;
        const buoc = (t: number) => {
          const p = Math.min(1, (t - t0) / dai), e = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(dich * e));
          if (p < 1) requestAnimationFrame(buoc);
        };
        requestAnimationFrame(buoc);
      };
      const io = new IntersectionObserver(
        (ds) =>
          ds.forEach((d) => {
            if (d.isIntersecting) {
              chay(d.target as HTMLElement);
              io.unobserve(d.target);
            }
          }),
        { threshold: 0.6 },
      );
      main.querySelectorAll<HTMLElement>("[data-dem]").forEach((el) => io.observe(el));
      huy.push(() => io.disconnect());
    }

    // 3 · Nút Zalo hút nhẹ theo chuột (chỉ máy có chuột, không chạy khi tắt hiệu ứng)
    if (matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)").matches) {
      main.querySelectorAll<HTMLElement>(".nut-zalo").forEach((b) => {
        if (b.closest(".the, .the-them, footer")) return;
        b.classList.add("hut");
        const di = (e: MouseEvent) => {
          const r = b.getBoundingClientRect();
          b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.2}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
        };
        const ra = () => (b.style.transform = "");
        b.addEventListener("mousemove", di);
        b.addEventListener("mouseleave", ra);
        huy.push(() => {
          b.removeEventListener("mousemove", di);
          b.removeEventListener("mouseleave", ra);
          b.classList.remove("hut");
          b.style.transform = "";
        });
      });
    }

    // 4 · Thẻ tin: phần dư quanh ảnh lấp bằng chính ảnh làm mờ (g2-du-anh.js lần 22)
    main.querySelectorAll<HTMLElement>(".tin-3 .the .khung").forEach((k) => {
      const img = k.querySelector<HTMLImageElement>(":scope > img");
      if (!img || k.querySelector(".anh-mo")) return;
      k.classList.add("co-nen-mo");
      const nen = document.createElement("div");
      nen.className = "anh-mo";
      nen.setAttribute("aria-hidden", "true");
      nen.style.backgroundImage = `url("${img.currentSrc || img.getAttribute("src")}")`;
      k.prepend(nen);
      img.style.zIndex = "1";
      huy.push(() => {
        nen.remove();
        k.classList.remove("co-nen-mo");
      });
    });

    // 5 · Ảnh "cover" lệch tỉ lệ khung quá 1%: hiện trọn ảnh, phần trống lấp bằng chính ảnh làm mờ (g2-du-anh.js)
    const LECH = 0.01;
    const lech = (el: Element, nw: number, nh: number) => {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) return 0;
      const ri = nw / nh, rb = b.width / b.height;
      return 1 - Math.min(ri, rb) / Math.max(ri, rb);
    };
    const nenMo = (el: HTMLElement, src: string) => {
      el.classList.add("du-anh");
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      const hop = el.parentElement!;
      if (getComputedStyle(hop).position === "static") hop.style.position = "relative";
      hop.classList.add("co-nen-mo");
      const nen = document.createElement("div");
      nen.className = "anh-mo";
      nen.setAttribute("aria-hidden", "true");
      nen.style.backgroundImage = `url("${src}")`;
      el.after(nen);
    };
    const xuLy = (el: HTMLElement, nw: number, nh: number, src: string) => {
      if (el.dataset.duAnh || !nw || !nh || lech(el, nw, nh) <= LECH) return;
      el.dataset.duAnh = "1";
      const hop = el.parentElement!;
      if (el.closest(".the .khung")) {
        const b = el.getBoundingClientRect(), hep = nw / nh < b.width / b.height;
        el.classList.add("du-anh", "vua-khung");
        hop.classList.add("khung-giua", hep ? "khung-xam" : "khung-trang");
        nenMo(el, src);
        return;
      }
      const motAnh = hop.querySelectorAll(":scope > img, :scope > video").length === 1 && !hop.matches(".dau-anh, .lien-he, .mo-khung, .kg-khung");
      if (motAnh) {
        hop.style.aspectRatio = `${nw} / ${nh}`;
        hop.style.minHeight = "0";
        hop.style.height = "auto";
        requestAnimationFrame(() => {
          if (lech(el, nw, nh) > LECH) nenMo(el, src);
        });
        return;
      }
      nenMo(el, src);
    };
    main.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img, video").forEach((el) => {
      if (el.closest(".logo-hang, .khuon-logo")) return;
      const laVideo = el instanceof HTMLVideoElement;
      const src = laVideo ? el.poster : el.getAttribute("src");
      if (!src || src.endsWith(".svg")) return;
      if (getComputedStyle(el).objectFit !== "cover") return;
      if (laVideo) {
        const p = new Image();
        p.onload = () => xuLy(el, p.naturalWidth, p.naturalHeight, src);
        p.src = src;
        return;
      }
      const chay = () => xuLy(el, el.naturalWidth, el.naturalHeight, el.currentSrc || src);
      if (el.complete && el.naturalWidth) chay();
      else el.addEventListener("load", chay, { once: true });
    });

    // 6 · Logo luôn nằm ở góc trên trái của phần ảnh thật; dải bám đúng mép ảnh (g2-khuon.js)
    const datLogo = () =>
      main.querySelectorAll<HTMLElement>(".khuon-logo").forEach((lg) => {
        const k = lg.parentElement!, img = k.querySelector<HTMLImageElement>("img:not(.khuon-logo img)");
        if (!img || !img.naturalWidth) return;
        const r = img.getBoundingClientRect(), kb = k.getBoundingClientRect();
        let x = r.left, y = r.top, w = r.width, h = r.height;
        if (getComputedStyle(img).objectFit === "contain") {
          const s = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
          w = img.naturalWidth * s;
          h = img.naturalHeight * s;
          x += (r.width - w) / 2;
          y += (r.height - h) / 2;
        }
        const le = innerWidth <= 600 ? 7 : 10, ax = Math.max(0, x - kb.left), ay = Math.max(0, y - kb.top);
        lg.style.left = ax + le + "px";
        lg.style.top = ay + le + "px";
        k.style.setProperty("--ax", ax + "px");
        k.style.setProperty("--ay", ay + "px");
        k.style.setProperty("--aw", Math.min(w, kb.width) + "px");
        k.style.setProperty("--ah", Math.min(h, kb.height) + "px");
      });
    const doiLogo = () => setTimeout(datLogo, 50);
    main.querySelectorAll<HTMLImageElement>(".khuon-logo").forEach((lg) => {
      const img = lg.parentElement!.querySelector<HTMLImageElement>("img");
      if (img && !img.complete) img.addEventListener("load", doiLogo, { once: true });
    });
    const t1 = setTimeout(datLogo, 60), t2 = setTimeout(datLogo, 300);
    addEventListener("load", doiLogo);
    addEventListener("resize", datLogo);
    datLogo();
    huy.push(() => {
      clearTimeout(t1);
      clearTimeout(t2);
      removeEventListener("load", doiLogo);
      removeEventListener("resize", datLogo);
    });

    // 7 · Vá lỗ trống cuối lưới thẻ (g2-hieu-ung.js lần 34)
    const va = () =>
      main.querySelectorAll<HTMLElement>(".luoi-the").forEach((g) => {
        const o = ([...g.children] as HTMLElement[]).filter((c) => c.offsetParent !== null);
        o.forEach((c) => c.classList.remove("o-trai-hang"));
        g.style.gridTemplateColumns = "";
        const cot = getComputedStyle(g).gridTemplateColumns.split(" ").length;
        if (cot < 2 || getComputedStyle(g).display !== "grid") return;
        const the = o.filter((c) => c.classList.contains("the") && !c.classList.contains("the-them"));
        if (o.length < cot && !the.some((c) => c.classList.contains("vuong"))) {
          g.style.gridTemplateColumns = `repeat(${o.length}, 1fr)`;
          return;
        }
        const cuoi = the[the.length - 1];
        if (!cuoi || cuoi.classList.contains("vuong")) return;
        const top = cuoi.getBoundingClientRect().top;
        if (o.filter((c) => Math.abs(c.getBoundingClientRect().top - top) < 4).length === 1) cuoi.classList.add("o-trai-hang");
      });
    va();
    let h: ReturnType<typeof setTimeout>;
    const doi = () => {
      clearTimeout(h);
      h = setTimeout(va, 120);
    };
    addEventListener("resize", doi);
    huy.push(() => {
      clearTimeout(h);
      removeEventListener("resize", doi);
    });

    return () => huy.forEach((f) => f());
  }, []);
  return null;
}
