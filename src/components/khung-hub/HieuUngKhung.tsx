"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Chép từ mau-3-phong-cach/g2-du-anh.js (bản mẫu GUDRIX 2): ảnh luôn hiện đầy đủ, không cắt. Chỉ xử lý ảnh `object-fit: cover`
 * lệch tỉ lệ khung quá 1%:
 *  1. Ảnh trong thẻ (.the .khung): thu vừa khung, đặt giữa, bo góc; phần dư lấp bằng chính ảnh làm mờ.
 *  2. Khung chỉ chứa một ảnh: khung lấy đúng tỉ lệ ảnh.
 *  3. Khung có chữ đè hoặc nhiều ảnh: hiện trọn ảnh, phần trống lấp bằng chính ảnh làm mờ.
 * Cộng lần 23: ảnh `contain` trong khung riêng lệch tỉ lệ cũng được lấp nền mờ. Ảnh sản phẩm, logo hãng, SVG không bị đụng tới.
 * Thẻ Tin (.the-tin) có nền mờ dựng sẵn ở máy chủ (như g2-khuon.js lần 22) nên không cần chạy ở đây.
 */
const LECH = 0.01;

const lech = (el: Element, nw: number, nh: number) => {
  const b = el.getBoundingClientRect();
  if (!b.width || !b.height) return 0;
  const ri = nw / nh;
  const rb = b.width / b.height;
  return 1 - Math.min(ri, rb) / Math.max(ri, rb);
};

function nenMo(el: HTMLElement, src: string) {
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
}

function xuLy(el: HTMLElement, nw: number, nh: number, src: string) {
  if (el.dataset.duAnh || !nw || !nh || lech(el, nw, nh) <= LECH) return;
  el.dataset.duAnh = "1";
  const hop = el.parentElement!;
  if (el.closest(".the .khung")) {
    const b = el.getBoundingClientRect();
    const hep = nw / nh < b.width / b.height;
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
}

function lamCover() {
  document.querySelectorAll<HTMLElement>("main img, main video").forEach((el) => {
    if (el.closest(".logo-hang, .khuon-logo")) return;
    const laVideo = el.tagName === "VIDEO";
    const src = laVideo ? (el as HTMLVideoElement).poster : el.getAttribute("src");
    if (!src || src.endsWith(".svg")) return;
    if (getComputedStyle(el).objectFit !== "cover") return;
    if (laVideo) {
      const p = new Image();
      p.onload = () => xuLy(el, p.naturalWidth, p.naturalHeight, src);
      p.src = src;
      return;
    }
    const img = el as HTMLImageElement;
    const chay = () => xuLy(el, img.naturalWidth, img.naturalHeight, img.currentSrc || src);
    if (img.complete && img.naturalWidth) chay();
    else img.addEventListener("load", chay, { once: true });
  });
}

/** Lần 23: ảnh "contain" trong khung lệch tỉ lệ (trang chi tiết, bài tin) lấp phần dư bằng chính ảnh làm mờ. */
function lamContain() {
  document.querySelectorAll<HTMLImageElement>("main img").forEach((i) => {
    const src = i.dataset.goc || i.getAttribute("src") || "";
    if (!i.naturalWidth || /anh\/(sp|hang|logo)\//.test(src) || /\/images\/(brand|brands|products)\//.test(src) || src.endsWith(".svg") || i.closest(".khuon-logo, .logo-hang, .co-nen-mo")) return;
    if (getComputedStyle(i).objectFit !== "contain") return;
    const k = i.parentElement;
    if (!k || k.children.length > 1) return; // chỉ khung chứa riêng một ảnh
    const kb = k.getBoundingClientRect();
    const r = i.getBoundingClientRect();
    const s = Math.min(r.width / i.naturalWidth, r.height / i.naturalHeight);
    const w = i.naturalWidth * s;
    const h = i.naturalHeight * s;
    if (kb.width - w < 6 && kb.height - h < 6) return;
    if (getComputedStyle(k).position === "static") k.style.position = "relative";
    k.classList.add("co-nen-mo");
    const nen = document.createElement("div");
    nen.className = "anh-mo";
    nen.setAttribute("aria-hidden", "true");
    nen.style.backgroundImage = `url("${i.currentSrc || src}")`;
    k.prepend(nen);
    if (getComputedStyle(i).position === "static") i.style.position = "relative";
    i.style.zIndex = "1";
  });
}

/** g2-hieu-ung.js lần 31 + 34: phần không nền đứng cạnh khung có nền chừa khoảng thở (data-tho); phần không nền là "tường gạch" (data-trong); vá ô lẻ cuối lưới thẻ. */
function lamTuongGach() {
  const coNen = (e: Element) => {
    const c = getComputedStyle(e);
    return c.backgroundColor !== "rgba(0, 0, 0, 0)" || c.boxShadow !== "none";
  };
  const ks = [...document.querySelectorAll("main > *")].filter((e) => getComputedStyle(e).display !== "none") as HTMLElement[];
  ks.forEach((e, i) => {
    if (!coNen(e)) {
      const t: string[] = [];
      if (ks[i - 1] && coNen(ks[i - 1])) t.push("tren");
      if (ks[i + 1] && coNen(ks[i + 1])) t.push("duoi");
      if (t.length) e.dataset.tho = t.join(" ");
    }
  });
  document.querySelectorAll<HTMLElement>("main > *").forEach((e) => {
    if (!coNen(e)) e.dataset.trong = "";
  });
  const va = () =>
    document.querySelectorAll<HTMLElement>("main .luoi-the").forEach((g) => {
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
      // ô thường cuối cùng đứng một mình trên hàng → trải hết hàng (trừ thẻ sản phẩm vuông)
      const cuoi = the[the.length - 1];
      if (!cuoi || cuoi.classList.contains("vuong")) return;
      const top = cuoi.getBoundingClientRect().top;
      if (o.filter((c) => Math.abs(c.getBoundingClientRect().top - top) < 4).length === 1) cuoi.classList.add("o-trai-hang");
    });
  va();
  let h: number;
  const doi = () => {
    window.clearTimeout(h);
    h = window.setTimeout(va, 120);
  };
  window.addEventListener("resize", doi);
  return () => {
    window.clearTimeout(h);
    window.removeEventListener("resize", doi);
  };
}

export function HieuUngKhung() {
  const duongDan = usePathname();
  useEffect(() => {
    lamCover();
    const huyGach = lamTuongGach();
    const t = window.setTimeout(lamContain, 120 + 300);
    const khiTai = () => window.setTimeout(lamContain, 120);
    if (document.readyState === "complete") khiTai();
    else window.addEventListener("load", khiTai, { once: true });
    return () => {
      window.clearTimeout(t);
      huyGach();
    };
  }, [duongDan]);
  return null;
}
