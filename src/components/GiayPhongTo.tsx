"use client";

import { useRef } from "react";

import k from "./GiayPhongTo.module.css";

/**
 * Ảnh giấy chứng nhận thu nhỏ, bấm để xem lớn (30/11). <dialog> gốc: Esc đóng, tiêu điểm nằm trong hộp khi mở và trả về nút
 * khi đóng; bấm ra ngoài ảnh cũng đóng. Tắt JavaScript: nút là liên kết mở ảnh gốc.
 */
export function GiayPhongTo({ src, alt, w, h, chuThich }: { src: string; alt: string; w?: number | null; h?: number | null; chuThich: string }) {
  const hop = useRef<HTMLDialogElement>(null);
  return (
    <>
      <a
        className={k.nho}
        href={src}
        onClick={(e) => {
          e.preventDefault();
          hop.current?.showModal();
        }}
        aria-haspopup="dialog"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh giấy từ thư viện media */}
        <img src={src} alt={alt} width={w ?? undefined} height={h ?? undefined} decoding="async" />
        <span className={k.goi}>Xem giấy chứng nhận</span>
      </a>
      <dialog
        ref={hop}
        className={k.hop}
        aria-label={chuThich}
        onClick={(e) => {
          if (e.target === hop.current) hop.current?.close();
        }}
      >
        <div className={k.khung}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh giấy cỡ lớn */}
          <img src={src} alt={alt} width={w ?? undefined} height={h ?? undefined} />
          <p className={k.chuThich}>{chuThich}</p>
          <form method="dialog">
            <button className={k.dong} autoFocus>
              Đóng
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
