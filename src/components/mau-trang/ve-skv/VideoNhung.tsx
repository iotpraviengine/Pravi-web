"use client";

import { useState } from "react";

import v from "./ve-skv.module.css";

/**
 * Video YouTube bấm mới tải (youtube-nocookie): trước khi bấm chỉ có ảnh xem trước, không tải gì từ YouTube ngoài ảnh
 * (ảnh của chính SKV khi truyền `anh`, ảnh i.ytimg.com khi không). Tắt JavaScript: liên kết mở video trên YouTube.
 */
export function VideoNhung({
  id,
  danhSach,
  ten,
  anh,
  lon = false,
}: {
  /** Mã video (11 ký tự) hoặc bỏ trống khi nhúng danh sách phát. */
  id?: string;
  danhSach?: string;
  ten: string;
  anh?: string;
  lon?: boolean;
}) {
  const [mo, setMo] = useState(false);
  const nhung = danhSach
    ? `https://www.youtube-nocookie.com/embed/videoseries?list=${danhSach}&autoplay=1`
    : `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  const xem = danhSach
    ? `https://www.youtube.com/playlist?list=${danhSach}`
    : `https://www.youtube.com/watch?v=${id}`;
  const poster = anh ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  return (
    <div className={`${v.video} ${lon ? v.videoLon : ""}`}>
      {mo ? (
        <iframe
          src={nhung}
          title={ten}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <a
          href={xem}
          className={v.videoNut}
          onClick={(e) => {
            e.preventDefault();
            setMo(true);
          }}
          aria-label={`Phát video: ${ten}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước tĩnh / i.ytimg.com */}
          <img src={poster} alt="" loading="lazy" decoding="async" />
          <span className={v.videoPhat} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          </span>
        </a>
      )}
    </div>
  );
}
