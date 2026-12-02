"use client";

import { useEffect, useRef, useState } from "react";

import s from "./bai-viet.module.css";

/** Khoảng cách từ mép trên màn hình tới vạch "đang đọc": cao đầu trang dính + một ít. Khớp scroll-margin-top của tiêu đề mục. */
const VACH = 120;

/**
 * Mục lục bài viết (26/11, sửa 02/12). Tự sinh từ H2 của bài.
 * - kieu="ray": cột phải máy tính (≥ 1100 px), dính dưới đầu trang, dừng ở cuối thân bài (nằm trong ô lưới của thân bài).
 * - kieu="gon": điện thoại/máy tính bảng, nút "Mục lục bài viết" mặc định thu gọn — <details>/<summary> gốc nên chạy cả khi tắt JS,
 *   bàn phím (Enter/Space) và trạng thái mở/đóng đọc được bằng trình đọc màn hình; bấm một mục thì tự thu gọn lại.
 * Mục đang đọc: tiêu đề cuối cùng đã qua vạch đọc (tính lại khi cuộn, không dùng IntersectionObserver nên không kẹt ở mục đầu
 * khi cuộn nhanh); cuộn tới đáy trang thì là mục cuối. Không JS: danh sách liên kết neo bình thường.
 */
export function MucLucBai({ muc, kieu }: { muc: { id: string; ten: string }[]; kieu: "ray" | "gon" }) {
  const [dang, setDang] = useState("");
  const hop = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!muc.length) return;
    // Tính thẳng trong sự kiện cuộn (vài tiêu đề, rẻ); không dùng requestAnimationFrame vì tab chạy nền không gọi rAF → kẹt mục cũ.
    const tinh = () => {
      const els = muc.map((m) => document.getElementById(m.id)).filter((x): x is HTMLElement => Boolean(x));
      if (!els.length) return;
      let id = "";
      for (const el of els) if (el.getBoundingClientRect().top <= VACH + 8) id = el.id;
      const day = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const cuoi = els[els.length - 1]!;
      if (day && cuoi.getBoundingClientRect().top < window.innerHeight) id = cuoi.id;
      setDang(id);
    };
    const onScroll = tinh;
    tinh();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onScroll);
    };
  }, [muc]);
  if (!muc.length) return null;
  const ds = (
    <ol>
      {muc.map((m) => (
        <li key={m.id}>
          <a
            href={`#${m.id}`}
            aria-current={m.id === dang ? "location" : undefined}
            onClick={kieu === "gon" ? () => hop.current?.removeAttribute("open") : undefined}
          >
            {m.ten}
          </a>
        </li>
      ))}
    </ol>
  );
  if (kieu === "gon")
    return (
      <details ref={hop} className={s.mucLucDt}>
        <summary>Mục lục bài viết</summary>
        <nav aria-label="Mục lục bài viết">{ds}</nav>
      </details>
    );
  return (
    <nav aria-label="Mục lục bài viết" className={s.mucLuc}>
      <p className={s.nhanNho}>Mục lục</p>
      {ds}
    </nav>
  );
}
