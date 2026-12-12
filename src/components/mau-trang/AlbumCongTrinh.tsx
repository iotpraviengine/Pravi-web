"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import s from "./ho-so-cong-trinh.module.css";

/**
 * Album ảnh của hồ sơ công trình (01/12): lưới ảnh có chú thích, bấm (hoặc Enter/Space) mở xem lớn trong <dialog> gốc của
 * trình duyệt — Esc / nút Đóng / bấm nền để đóng, focus trả về ảnh vừa mở; mũi tên trái/phải hoặc vuốt ngang để chuyển ảnh.
 * Không JavaScript: mỗi ảnh vẫn là liên kết mở tệp ảnh gốc.
 */
export type AnhAlbum = { src: string; chuThich: string; loai: string };

export function AlbumCongTrinh({ anh, nhom }: { anh: AnhAlbum[]; nhom: string; cot?: 2 | 3 }) {
  const hop = useRef<HTMLDialogElement>(null);
  const nutMo = useRef<HTMLElement | null>(null);
  const [i, setI] = useState(0);
  const chamX = useRef<number | null>(null);

  const mo = (k: number, e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    nutMo.current = e.currentTarget;
    setI(k);
    hop.current?.showModal();
  };
  const sang = useCallback((d: number) => setI((k) => (k + d + anh.length) % anh.length), [anh.length]);

  useEffect(() => {
    const h = hop.current;
    if (!h) return;
    const dong = () => nutMo.current?.focus();
    h.addEventListener("close", dong);
    return () => h.removeEventListener("close", dong);
  }, []);

  const x = anh[i];
  return (
    <>
      {/* Mẫu g2-chi-tiet-du-an: lưới 2 cột figure > .anh > img + figcaption; bấm ảnh mở xem lớn. */}
      <div className="cap" role="list" aria-label={nhom}>
        {anh.map((a, k) => (
          <figure key={a.src + k} role="listitem" data-hien="" style={{ "--i": k % 2 } as CSSProperties}>
            <a href={a.src} className="anh" onClick={(e) => mo(k, e)} aria-label={`Xem lớn: ${a.chuThich || nhom}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình (thư viện hoặc ảnh bài cũ) */}
              <img src={a.src} alt={a.chuThich} loading="lazy" decoding="async" />
            </a>
            {a.chuThich ? <figcaption>{a.chuThich}</figcaption> : null}
          </figure>
        ))}
      </div>
      <dialog
        ref={hop}
        className={s.xemLon}
        aria-label={`${nhom}: ảnh ${i + 1} trên ${anh.length}`}
        onClick={(e) => {
          if (e.target === hop.current) hop.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") sang(1);
          if (e.key === "ArrowLeft") sang(-1);
        }}
        onTouchStart={(e) => (chamX.current = e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const dau = chamX.current;
          const cuoi = e.changedTouches[0]?.clientX;
          chamX.current = null;
          if (dau === null || cuoi === undefined || Math.abs(cuoi - dau) < 40) return;
          sang(cuoi < dau ? 1 : -1);
        }}
      >
        {x ? (
          <figure className={s.xemLonKhung}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình cỡ lớn */}
            <img src={x.src} alt={x.chuThich} />
            <figcaption>
              <span>{x.chuThich}</span>
              <span className={s.dem}>
                {i + 1}/{anh.length}
              </span>
            </figcaption>
          </figure>
        ) : null}
        <div className={s.xemLonNut}>
          {anh.length > 1 ? (
            <>
              <button type="button" onClick={() => sang(-1)} aria-label="Ảnh trước">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m15 5-7 7 7 7" />
                </svg>
              </button>
              <button type="button" onClick={() => sang(1)} aria-label="Ảnh sau">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </button>
            </>
          ) : null}
          <button type="button" onClick={() => hop.current?.close()} aria-label="Đóng xem ảnh" autoFocus>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </dialog>
    </>
  );
}
