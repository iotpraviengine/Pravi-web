"use client";

import { useEffect, useRef, useState } from "react";

export type AnhChayMuc = { src: string; alt: string; chu: string };

/**
 * Ảnh công trình chạy lần lượt ở khối mở đầu — markup và class đúng mẫu GUDRIX 2 (gudrix-2.html: .mo-anh > .mo-khung + .mo-duoi),
 * CSS ở src/app/(site)/g2/trang-chu.css. Tự đổi ảnh chậm (7 giây, chú thích đổi theo), dừng khi bật giảm chuyển động hoặc khi người
 * xem tự chọn ảnh. Không JS thì chỉ hiện ảnh đầu.
 */
export function AnhChay({ anh }: { anh: AnhChayMuc[] }) {
  const [i, setI] = useState(0);
  const tuChon = useRef(false);
  useEffect(() => {
    if (anh.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => {
      if (!tuChon.current && !document.hidden) setI((x) => (x + 1) % anh.length);
    }, 7000);
    return () => window.clearInterval(t);
  }, [anh.length]);
  return (
    <figure className="mo-anh" aria-label="Ảnh công trình SKV">
      <div className="mo-khung">
        {anh.map((a, k) => (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/
          <img key={a.src} className={k === i ? "dang" : undefined} src={a.src} alt={a.alt} {...(k === 0 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} decoding="async" />
        ))}
      </div>
      <figcaption className="mo-duoi">
        <span id="mo-chu-anh">{anh[i]?.chu}</span>
        {anh.length > 1 ? (
          <span className="cham" role="group" aria-label="Chọn ảnh">
            {anh.map((a, k) => (
              <button
                key={a.src}
                type="button"
                aria-label={`Ảnh ${k + 1}`}
                aria-current={k === i}
                onClick={() => {
                  tuChon.current = true;
                  setI(k);
                }}
              />
            ))}
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
