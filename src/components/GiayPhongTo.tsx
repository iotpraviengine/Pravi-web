"use client";

import { useRef } from "react";

import k from "./GiayPhongTo.module.css";

/**
 * Ảnh giấy chứng nhận thu nhỏ, bấm để xem lớn (30/11). <dialog> gốc: Esc đóng, tiêu điểm nằm trong hộp khi mở và trả về nút
 * khi đóng; bấm ra ngoài ảnh cũng đóng. Tắt JavaScript: nút là liên kết mở ảnh gốc.
 */
export function GiayPhongTo({ id, src, alt, w, h, chuThich }: { id: string; src: string; alt: string; w?: number | null; h?: number | null; chuThich: string }) {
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
      </a>
      <dialog
        ref={hop}
        id={id}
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

/** Nút chữ "Xem chứng nhận" (dòng đối tác ở đầu trang hãng) — mở cùng hộp xem giấy; trên điện thoại là lối mở duy nhất. */
export function NutXemGiay({ id, nhan = "Xem chứng nhận" }: { id: string; nhan?: string }) {
  return (
    <button type="button" className={k.nutChu} aria-haspopup="dialog" onClick={() => (document.getElementById(id) as HTMLDialogElement | null)?.showModal()}>
      {nhan}
    </button>
  );
}
