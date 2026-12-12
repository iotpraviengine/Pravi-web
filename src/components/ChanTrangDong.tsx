"use client";

import { useEffect } from "react";

/**
 * Chân trang trên điện thoại (dựng lại phần "Lần 14" của g2-hieu-ung.js): ≤ 600 px ba cột liên kết gập lại, bấm tiêu đề (nút trong h3)
 * để mở/đóng; rộng hơn thì luôn mở. CSS gập nằm ở g2-hieu-ung.css (theo `aria-expanded` của nút). Máy chủ vẽ sẵn mọi nhóm mở
 * (`aria-expanded="true"`), nên khi tắt JavaScript vẫn thấy đủ liên kết.
 */
export function ChanTrangDong() {
  useEffect(() => {
    const dt = matchMedia("(max-width: 600px)");
    const nuts = () => [...document.querySelectorAll<HTMLButtonElement>(".chan-moi .tren h3 button")];
    const datNut = () => nuts().forEach((n) => n.setAttribute("aria-expanded", String(!dt.matches)));
    const bam = (e: MouseEvent) => {
      const n = (e.target as Element).closest<HTMLButtonElement>(".chan-moi .tren h3 button");
      if (n) n.setAttribute("aria-expanded", String(n.getAttribute("aria-expanded") !== "true"));
    };
    datNut();
    dt.addEventListener("change", datNut);
    document.addEventListener("click", bam);
    return () => {
      dt.removeEventListener("change", datNut);
      document.removeEventListener("click", bam);
    };
  }, []);
  return null;
}
