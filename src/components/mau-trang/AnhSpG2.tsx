"use client";

import { useRef, useState } from "react";

export type AnhSp = { src: string; srcSet?: string; width?: number; height?: number; nho: string };

/**
 * Bộ ảnh trang chi tiết sản phẩm đúng markup mẫu g2-chi-tiet-san-pham.html: `.anh-lon > img` + `.anh-nho > button[aria-pressed]`.
 * Bấm thumbnail đổi ảnh lớn (như script của mẫu); bấm ảnh lớn mở hộp xem lớn (←/→ chuyển ảnh, Esc đóng) — chức năng của web
 * thật. Tắt JavaScript: ảnh đầu hiện sẵn.
 */
export function AnhSpG2({ anh, ten }: { anh: AnhSp[]; ten: string }) {
  const [i, setI] = useState(0);
  const hop = useRef<HTMLDialogElement>(null);
  if (!anh.length) return null;
  const a = anh[i];
  const qua = (d: number) => setI((x) => (x + d + anh.length) % anh.length);
  return (
    <>
      <div className="anh-lon" role="button" tabIndex={0} aria-label={`Xem ảnh lớn: ${ten}`} onClick={() => hop.current?.showModal()} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), hop.current?.showModal())}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh WordPress phục vụ tĩnh, có srcset */}
        <img id="anh-lon" src={a.src} srcSet={a.srcSet} sizes="(min-width: 901px) 58vw, 92vw" width={a.width ?? 800} height={a.height ?? 800} alt={ten} fetchPriority={i === 0 ? "high" : undefined} decoding="async" />
      </div>
      {anh.length > 1 ? (
        <div className="anh-nho">
          {anh.map((x, k) => (
            <button key={x.src} type="button" aria-pressed={k === i} aria-label={`Ảnh ${k + 1}/${anh.length}`} onClick={() => setI(k)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail nhỏ */}
              <img src={x.nho} alt="" width={160} height={160} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      ) : null}
      <dialog
        ref={hop}
        className="hop-anh-sp"
        onClick={(e) => e.target === hop.current && hop.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") qua(1);
          if (e.key === "ArrowLeft") qua(-1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh lớn */}
        <img src={a.src} alt={ten} />
        {anh.length > 1 ? (
          <>
            <button type="button" className="di truoc" onClick={() => qua(-1)} aria-label="Ảnh trước">
              ‹
            </button>
            <button type="button" className="di sau" onClick={() => qua(1)} aria-label="Ảnh sau">
              ›
            </button>
          </>
        ) : null}
        <button type="button" className="dong" onClick={() => hop.current?.close()} aria-label="Đóng">
          ×
        </button>
      </dialog>
    </>
  );
}
