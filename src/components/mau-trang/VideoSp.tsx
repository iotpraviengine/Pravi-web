"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Video lớn trang sản phẩm (mẫu 26/11): ảnh bìa + nút phát; bấm thì React dựng iframe youtube-nocookie tại chỗ và đưa tiêu
 * điểm vào iframe sau khi gắn. Tắt JavaScript (hoặc bấm kèm phím Ctrl/Shift/Cmd/Alt, chuột giữa): liên kết mở YouTube.
 */
export function VideoSp({ id, ten, lop, lopNut }: { id: string; ten: string; lop: string; lopNut: string }) {
  const [phat, setPhat] = useState(false);
  const khung = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (phat) khung.current?.focus();
  }, [phat]);
  if (phat)
    return (
      <div className={lop}>
        <iframe
          ref={khung}
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title={ten}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  return (
    <a
      className={lop}
      href={`https://www.youtube.com/watch?v=${id}`}
      target="_blank"
      rel="noopener"
      aria-label={`Phát video: ${ten}`}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setPhat(true);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh bìa YouTube */}
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} width={480} height={360} alt="" loading="lazy" decoding="async" />
      <span className={lopNut} aria-hidden="true" />
    </a>
  );
}
