"use client";

import { useEffect, useRef, useState } from "react";

import s from "./ThuVienAnh.module.css";

export type AnhTv = {
  src: string;
  srcSet?: string;
  width?: number;
  height?: number;
  nho: string;
};

/**
 * Thư viện ảnh sản phẩm (23/11): ảnh chính + dải thumbnail; bấm thumbnail đổi ảnh chính, bấm ảnh chính xem lớn (hộp thoại,
 * mũi tên ←/→ chuyển ảnh, Esc đóng). Tắt JavaScript: ảnh đầu hiện sẵn, thumbnail là liên kết mở ảnh.
 */
export function ThuVienAnh({ anh, ten }: { anh: AnhTv[]; ten: string }) {
  const [i, setI] = useState(0);
  const hop = useRef<HTMLDialogElement>(null);
  // Đã hydrate (hộp xem lớn dùng được): màn hẹp mới được ẩn dải ảnh nhỏ. Tắt JavaScript: dải ảnh nhỏ vẫn là liên kết tới ảnh.
  const goc = useRef<HTMLDivElement>(null);
  useEffect(() => goc.current?.setAttribute("data-js", ""), []);
  if (!anh.length) return null;
  const a = anh[i];
  const qua = (d: number) => setI((x) => (x + d + anh.length) % anh.length);
  return (
    <>
      <div className={s.tv} ref={goc} suppressHydrationWarning>
        <button
          type="button"
          className={s.chinh}
          onClick={() => hop.current?.showModal()}
          aria-label={
            // T085 (axe label-content-name-mismatch): tên phải chứa chữ hiện trên nút ("1/5" ở góc ảnh, màn hẹp).
            anh.length > 1
              ? `Xem ảnh lớn: ${ten}, ảnh ${i + 1}/${anh.length}` // không đặt trong ngoặc: axe tách dấu ")" sai, vẫn báo lệch
              : `Xem ảnh lớn: ${ten}`
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh WordPress phục vụ tĩnh, có srcset */}
          <img
            src={a.src}
            srcSet={a.srcSet}
            sizes="(min-width: 1024px) 720px, calc(100vw - 32px)"
            width={a.width}
            height={a.height}
            alt={ten}
            fetchPriority={i === 0 ? "high" : undefined}
            decoding="async"
          />
          {/* Màn hẹp: dải ảnh nhỏ ẩn, góc ảnh ghi "1/5" — bấm ảnh mở hộp xem lớn có mũi tên chuyển ảnh. */}
          {anh.length > 1 ? (
            <span className={s.soAnh} aria-hidden="true">
              {i + 1}/{anh.length}
            </span>
          ) : null}
          <span className={s.phongTo} aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d="M8.5 3.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM16.5 16.5l-4.4-4.4M8.5 6.5v4M6.5 8.5h4" />
            </svg>
          </span>
        </button>
        {anh.length > 1 ? (
          <ul className={s.day} aria-label="Ảnh sản phẩm">
            {anh.map((x, k) => (
              <li key={x.src}>
                <a
                  href={x.src}
                  className={k === i ? s.dangChon : undefined}
                  aria-label={`Ảnh ${k + 1}/${anh.length}`}
                  aria-current={k === i ? "true" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setI(k);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail nhỏ */}
                  <img
                    src={x.nho}
                    alt=""
                    width={72}
                    height={72}
                    loading="lazy"
                    decoding="async"
                  />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        <dialog
          ref={hop}
          className={s.hop}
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
              <button
                type="button"
                className={`${s.dieuHuong} ${s.truoc}`}
                onClick={() => qua(-1)}
                aria-label="Ảnh trước"
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M12.5 4 6.5 10l6 6" />
                </svg>
              </button>
              <button
                type="button"
                className={`${s.dieuHuong} ${s.sau}`}
                onClick={() => qua(1)}
                aria-label="Ảnh sau"
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m7.5 4 6 6-6 6" />
                </svg>
              </button>
              <p className={s.dem}>
                {i + 1}/{anh.length}
              </p>
            </>
          ) : null}
          <button
            type="button"
            className={s.dong}
            onClick={() => hop.current?.close()}
            aria-label="Đóng"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
        </dialog>
      </div>
      {/* Đánh dấu có JS ngay khi phân tích HTML (trước khi vẽ) để ẩn dải ảnh nhỏ trên điện thoại mà không nháy. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            'document.currentScript.previousElementSibling.setAttribute("data-js","")',
        }}
      />
    </>
  );
}
