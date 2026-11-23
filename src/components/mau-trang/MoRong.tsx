"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import s from "./MoRong.module.css";

/**
 * Khối nội dung dài có "Xem thêm / Thu gọn" (23/11). Chỉ thu gọn khi nội dung cao hơn `cao` px; thu gọn thì cuộn về đầu khối
 * để giữ vị trí đọc. Bấm ảnh trong khối để xem lớn (hộp thoại, Esc hoặc bấm ra ngoài để đóng). Tắt JavaScript: hiện đầy đủ.
 */
export function MoRong({ children, cao = 560, nhan = "nội dung", thuGonDuoc = true }: { children: ReactNode; cao?: number; nhan?: string; thuGonDuoc?: boolean }) {
  const goc = useRef<HTMLDivElement>(null);
  const hop = useRef<HTMLDialogElement>(null);
  const [dai, setDai] = useState(false);
  const [mo, setMo] = useState(false);
  const [anh, setAnh] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    const el = goc.current;
    if (!el) return;
    const do_ = () => setDai(thuGonDuoc && el.scrollHeight > cao + 160);
    do_();
    const ro = new ResizeObserver(do_);
    ro.observe(el);
    const bam = (e: MouseEvent) => {
      const img = (e.target as Element).closest("img");
      if (!img || (e.target as Element).closest("a")) return;
      setAnh({ src: img.currentSrc || img.src, alt: img.alt });
    };
    el.addEventListener("click", bam);
    return () => {
      ro.disconnect();
      el.removeEventListener("click", bam);
    };
  }, [cao, thuGonDuoc]);

  useEffect(() => {
    if (anh) hop.current?.showModal();
  }, [anh]);

  const thuGon = dai && !mo;
  return (
    <div className={s.khung}>
      <div ref={goc} className={`${s.noiDung} ${thuGon ? s.thu : ""}`} style={thuGon ? { maxHeight: cao } : undefined}>
        {children}
      </div>
      {dai ? (
        <button
          type="button"
          className={s.nut}
          aria-expanded={mo}
          onClick={() => {
            if (mo) goc.current?.parentElement?.scrollIntoView({ block: "start", behavior: "smooth" });
            setMo(!mo);
          }}
        >
          {mo ? `Thu gọn ${nhan}` : `Xem thêm ${nhan}`}
          <svg viewBox="0 0 12 12" aria-hidden="true" className={mo ? s.lat : ""}>
            <path d="M2.5 4.5 6 8l3.5-3.5" />
          </svg>
        </button>
      ) : null}
      <dialog ref={hop} className={s.hop} onClose={() => setAnh(null)} onClick={(e) => e.target === hop.current && hop.current?.close()}>
        {anh ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh trong bài, phóng to */}
            <img src={anh.src} alt={anh.alt} />
            <button type="button" className={s.dong} onClick={() => hop.current?.close()} aria-label="Đóng ảnh">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
          </>
        ) : null}
      </dialog>
    </div>
  );
}
