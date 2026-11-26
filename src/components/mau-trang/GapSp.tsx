"use client";

import { useLayoutEffect } from "react";

/** Màn hẹp (điện thoại, máy tính bảng dọc): các phần dài của trang sản phẩm gập lại. Từ 861px trở lên giữ nguyên như máy tính. */
const MAN_HEP = "(max-width: 860px)";

/**
 * Phần client của hành vi gập (trang sản phẩm, người dùng 26/11); script GAP_JS trong TrangSanPham gập khối ngay khi đọc HTML.
 *  - chuyển trang phía client (script trong HTML không chạy): gập các khối chưa được xử lý, trừ khối chứa #neo của đường dẫn
 *    (mở khối đó và cuộn tới đích khi đã hiện);
 *  - bấm liên kết #neo (thanh mục, "Xem thông số"…) hoặc đổi hash: mở khối chứa đích trước khi trình duyệt cuộn tới;
 *  - xoay/đổi cỡ màn sang rộng (≥861px, tiêu đề khối bị CSS ẩn): mở lại mọi khối để không phần nào bị kẹt đóng.
 */
export function GapSp() {
  useLayoutEffect(() => {
    const mq = matchMedia(MAN_HEP);
    const khoi = () => [...document.querySelectorAll<HTMLDetailsElement>("details[data-gap]")];
    const dichCua = (hash: string) => {
      if (hash.length < 2) return null;
      try {
        return document.getElementById(decodeURIComponent(hash.slice(1)));
      } catch {
        return null;
      }
    };
    const moToi = (hash: string) => {
      const d = dichCua(hash)?.closest<HTMLDetailsElement>("details[data-gap]");
      if (d && !d.open) d.open = true;
    };

    // Lần gắn đầu: tôn trọng #neo trước khi gập.
    const dichDau = dichCua(location.hash);
    let canCuon = false;
    khoi()
      .filter((d) => !d.hasAttribute("data-gap-da"))
      .forEach((d) => {
        d.setAttribute("data-gap-da", "");
        if (!mq.matches) return;
        if (dichDau && d.contains(dichDau)) {
          if (!d.open) {
            d.open = true;
            canCuon = true;
          }
        } else d.open = false;
      });
    const khung = canCuon && dichDau ? requestAnimationFrame(() => dichDau.scrollIntoView({ block: "start" })) : 0;

    const doiCo = () => {
      if (!mq.matches) khoi().forEach((d) => (d.open = true));
    };
    const bam = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href^='#']");
      if (a) moToi(a.hash);
    };
    const doiHash = () => moToi(location.hash);
    mq.addEventListener("change", doiCo);
    document.addEventListener("click", bam, true);
    addEventListener("hashchange", doiHash);
    return () => {
      cancelAnimationFrame(khung);
      mq.removeEventListener("change", doiCo);
      document.removeEventListener("click", bam, true);
      removeEventListener("hashchange", doiHash);
    };
  }, []);
  return null;
}
