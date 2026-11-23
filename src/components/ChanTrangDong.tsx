"use client";

import { useEffect } from "react";

/**
 * Chân trang (23/11): trên điện thoại (≤ 760 px) các nhóm điều hướng thu gọn, chạm tiêu đề để mở; trên máy tính luôn mở và
 * tiêu đề không bấm được. Tắt JavaScript: mọi nhóm mở sẵn (đủ liên kết).
 */
export function ChanTrangDong() {
  useEffect(() => {
    const mq = matchMedia("(max-width: 760px)");
    const ds = () => [...document.querySelectorAll<HTMLDetailsElement>("footer details[data-chan-nhom]")];
    const datLai = () => ds().forEach((d) => (d.open = !mq.matches));
    const chan = (e: Event) => {
      if (!mq.matches && (e.target as Element).closest("footer details[data-chan-nhom] > summary")) e.preventDefault();
    };
    datLai();
    mq.addEventListener("change", datLai);
    document.addEventListener("click", chan);
    return () => {
      mq.removeEventListener("change", datLai);
      document.removeEventListener("click", chan);
    };
  }, []);
  return null;
}
