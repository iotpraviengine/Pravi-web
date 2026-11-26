"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Video đầu trang chủ (bản thử 26/11). HTML máy chủ chỉ có ảnh poster + nguồn video (không autoplay trong markup: React không
 * xuất thuộc tính `muted` khi dựng ở máy chủ, nên autoplay trong HTML không chắc chạy). Sau khi nạp:
 * - bật giảm chuyển động (prefers-reduced-motion) → không phát, giữ poster; đổi cài đặt giữa chừng thì dừng theo;
 * - còn lại phát tắt tiếng, lặp; nút Dừng/Phát (WCAG 2.2.2) luôn có khi JavaScript chạy.
 * Không JavaScript: chỉ thấy poster, không có nút (không có gì chuyển động để dừng).
 */
export function VideoDauTrang({ src, srcDienThoai, poster, nhan, lopVideo, lopNut }: { src: string; srcDienThoai?: string | null; poster: string; nhan: string; lopVideo: string; lopNut: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [sanSang, setSanSang] = useState(false);
  const [dangChay, setDangChay] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    setSanSang(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const capNhat = () => {
      if (mq.matches) {
        v.pause();
        setDangChay(false);
        return;
      }
      v.play().then(
        () => setDangChay(true),
        () => setDangChay(false),
      );
    };
    capNhat();
    mq.addEventListener("change", capNhat);
    return () => mq.removeEventListener("change", capNhat);
  }, []);

  const bam = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(
        () => setDangChay(true),
        () => setDangChay(false),
      );
    } else {
      v.pause();
      setDangChay(false);
    }
  };

  return (
    <>
      <video ref={ref} className={lopVideo} muted loop playsInline preload="metadata" poster={poster} aria-label={nhan}>
        {srcDienThoai ? <source media="(max-width: 639px)" src={srcDienThoai} type="video/mp4" /> : null}
        <source src={src} type="video/mp4" />
      </video>
      {sanSang ? (
        <button type="button" className={lopNut} onClick={bam} aria-label={dangChay ? "Dừng video" : "Phát video"}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {dangChay ? <path d="M8 5h3v14H8zM13 5h3v14h-3z" /> : <path d="M8 5l11 7-11 7z" />}
          </svg>
        </button>
      ) : null}
    </>
  );
}
