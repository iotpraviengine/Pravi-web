"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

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

  // Astra D10 + M06 (14/12): một ảnh lớn + chú thích + trước/sau, hàng ảnh nhỏ có khung cam trượt tới ảnh đang chọn (thay lưới
  // 7 ảnh lớn). Ảnh lớn bấm mở hộp xem như cũ. Không JavaScript: ảnh lớn là liên kết mở tệp gốc.
  const [dang, setDang] = useState(0);
  const hang = useRef<HTMLDivElement>(null);
  const khung = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const ve = () => {
      const b = hang.current?.querySelectorAll("button")[dang];
      const k = khung.current;
      if (!b || !k) return;
      k.style.width = b.offsetWidth + "px";
      k.style.height = b.offsetHeight + "px";
      k.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
    };
    ve();
    addEventListener("resize", ve);
    return () => removeEventListener("resize", ve);
  }, [dang]);
  const chon = (k: number) => {
    setDang(k);
    const b = hang.current?.querySelectorAll("button")[k];
    b?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const y = anh[dang];
  const x = anh[i];
  return (
    <>
      <div className="album-ct" aria-label={nhom} role="group">
        <figure className="album-lon">
          <a
            href={y.src}
            className="anh"
            onClick={(e) => {
              setI(dang);
              mo(dang, e);
            }}
            aria-label={`Xem lớn: ${y.chuThich || nhom}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình (thư viện hoặc ảnh bài cũ) */}
            <img key={y.src} src={y.src} alt={y.chuThich} decoding="async" />
          </a>
          <figcaption>
            <span>{y.chuThich || nhom}</span>
            {anh.length > 1 ? (
              <span className="album-dk">
                <button type="button" onClick={() => chon((dang - 1 + anh.length) % anh.length)} aria-label="Ảnh trước">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m15 5-7 7 7 7" />
                  </svg>
                </button>
                <b aria-live="polite">
                  {dang + 1}/{anh.length}
                </b>
                <button type="button" onClick={() => chon((dang + 1) % anh.length)} aria-label="Ảnh sau">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m9 5 7 7-7 7" />
                  </svg>
                </button>
              </span>
            ) : null}
          </figcaption>
        </figure>
        {anh.length > 1 ? (
          <div className="album-nho-boc">
            <div className="album-nho" ref={hang}>
              {anh.map((a, k) => (
                <button key={a.src + k} type="button" aria-pressed={k === dang} aria-label={`Ảnh ${k + 1}: ${a.chuThich || nhom}`} onClick={() => chon(k)}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ */}
                  <img src={a.src} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
              <span className="album-khung" ref={khung} aria-hidden="true" />
            </div>
          </div>
        ) : null}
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
