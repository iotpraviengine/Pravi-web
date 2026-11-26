"use client";

import { useEffect, useState } from "react";

import s from "./bai-viet.module.css";

/**
 * Mục lục "Trên trang" cột phải (máy tính) — chuyển từ AnchorTOC của Luxwave (26/11). Tự sinh từ H2 của bài; tô mục đang
 * đọc bằng IntersectionObserver (vùng -30%/-60% như Luxwave). Không JS: vẫn là danh sách liên kết neo bình thường.
 */
export function MucLucBai({ muc, tieuDe = "Trên trang" }: { muc: { id: string; ten: string }[]; tieuDe?: string }) {
  const [dang, setDang] = useState(muc[0]?.id ?? "");
  useEffect(() => {
    if (!muc.length) return;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) {
            setDang(e.target.id);
            break;
          }
        }
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
    );
    muc.map((m) => document.getElementById(m.id)).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [muc]);
  if (!muc.length) return null;
  return (
    <nav aria-label="Mục lục bài viết" className={s.mucLuc}>
      <p className={s.nhanNho}>{tieuDe}</p>
      <ol>
        {muc.map((m) => (
          <li key={m.id}>
            <a href={`#${m.id}`} aria-current={m.id === dang ? "location" : undefined}>
              {m.ten}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
