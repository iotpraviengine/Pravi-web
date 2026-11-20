"use client";

import { useEffect, useState } from "react";

import s from "./ThanhGoiNhanh.module.css";

/**
 * Thanh gọi + Zalo cố định đáy màn hình trên điện thoại (T057). Ẩn ở đầu trang (đầu trang đã có nút gọi/Zalo) và khi
 * form báo giá (#nhan-bao-gia) đang hiện — như bản duyệt. Bắt đầu ở trạng thái ẩn (không nháy khi tải trang); khi thanh
 * ẩn — kể cả lúc tắt JavaScript — đầu trang luôn có link gọi và Zalo (≤ 2 chạm, T057).
 */
export function ThanhGoiNhanh({ tel, zalo, hotline }: { tel: string; zalo: string; hotline: string }) {
  const [an, setAn] = useState(true);
  useEffect(() => {
    const capNhat = () => {
      const form = document.getElementById("nhan-bao-gia");
      const gocForm = form ? form.getBoundingClientRect().top < innerHeight - 80 && form.getBoundingClientRect().bottom > 0 : false;
      setAn(scrollY < innerHeight * 0.5 || gocForm);
    };
    capNhat();
    addEventListener("scroll", capNhat, { passive: true });
    addEventListener("resize", capNhat);
    return () => {
      removeEventListener("scroll", capNhat);
      removeEventListener("resize", capNhat);
    };
  }, []);
  return (
    // Khi ẩn: ra khỏi thứ tự Tab và cây trợ năng (inert) — Codex P4-14.
    <aside className={`${s.thanh} ${an ? s.an : ""}`} aria-label="Gọi hoặc nhắn Zalo cho SKV" inert={an || undefined}>
      <a className={s.nut} href={tel} aria-label={`Gọi ${hotline}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
        </svg>
        Gọi {hotline}
      </a>
      <a className={`${s.nut} ${s.zalo}`} href={zalo}>
        Nhắn Zalo
      </a>
    </aside>
  );
}
