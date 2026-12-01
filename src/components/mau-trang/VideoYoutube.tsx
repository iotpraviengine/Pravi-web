"use client";

import { useState } from "react";

import s from "./ho-so-cong-trinh.module.css";

/**
 * Video YouTube dạng "bấm mới tải" (01/12): ảnh bìa của video + nút phát + nhãn mô tả; trình phát (youtube-nocookie) chỉ tải
 * sau khi khách bấm, giữ khung 16:9. Luôn kèm liên kết mở trên YouTube (dự phòng khi không chạy được JavaScript / bị chặn).
 */
export function VideoYoutube({ id, moTa }: { id: string; moTa: string }) {
  const [phat, setPhat] = useState(false);
  return (
    <figure className={s.video}>
      <div className={s.videoKhung}>
        {phat ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`}
            title={moTa}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" className={s.videoNut} onClick={() => setPhat(true)} aria-label={`Phát video: ${moTa}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh bìa YouTube */}
            <img src={`https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" />
            <span className={s.videoPhat} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <figcaption>
        <span>{moTa}</span>
        <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`} target="_blank" rel="noopener noreferrer">
          Mở trên YouTube
        </a>
      </figcaption>
    </figure>
  );
}
