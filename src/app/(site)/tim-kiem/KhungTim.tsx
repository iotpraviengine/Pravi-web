"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent, type MouseEvent, type ReactNode } from "react";

import { GoiYTim } from "@/components/GoiYTim";

import k from "./tim-kiem.module.css";

/**
 * Ô tìm + vùng kết quả của /tim-kiem/ (23/11). Không JavaScript: form GET thường, liên kết thường — vẫn chạy đủ.
 * Có JavaScript: gửi form, đổi thẻ, đổi trang đi bằng router trong một transition → vùng kết quả mờ đi, nút hiện vòng chờ,
 * dòng trạng thái báo "Đang tìm…". Mọi trạng thái nằm trên URL (q, loai, trang) nên Quay lại / Tiến tới khôi phục đúng.
 */
export function KhungTim({ q, children }: { q: string; children: ReactNode }) {
  const router = useRouter();
  const [cho, batDau] = useTransition();
  const [giaTri, datGiaTri] = useState(q);
  // Quay lại / Tiến tới đổi q từ máy chủ → ô nhập theo (không dùng effect).
  const [qTruoc, datQTruoc] = useState(q);
  if (q !== qTruoc) {
    datQTruoc(q);
    datGiaTri(q);
  }
  const o = useRef<HTMLInputElement>(null);

  const di = (href: string) => batDau(() => router.push(href));

  const gui = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const t = giaTri.trim();
    // Truy vấn mới về thẻ "Tất cả", trang 1.
    di(t ? `/tim-kiem/?q=${encodeURIComponent(t)}` : "/tim-kiem/");
  };

  // Thẻ và phân trang: chặn liên kết đánh dấu data-dh để đi trong transition (giữ Ctrl/Cmd + bấm mở tab mới như thường).
  const bam = (e: MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-dh]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    di(a.getAttribute("href")!);
  };

  return (
    <>
      <form className={k.form} action="/tim-kiem/" method="get" role="search" aria-label="Tìm trên website" onSubmit={gui}>
        <label className="sr-only" htmlFor="tim-trang">
          Tìm sản phẩm, bài viết
        </label>
        <div className={k.o}>
          <svg className={k.kinh} viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
          <GoiYTim
            ref={o}
            id="tim-trang"
            name="q"
            type="search"
            value={giaTri}
            onChange={(e) => datGiaTri(e.target.value)}
            placeholder="Tên sản phẩm, mã model hoặc chủ đề"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={100}
          />
          {giaTri ? (
            <button
              type="button"
              className={k.xoa}
              aria-label="Xóa nội dung ô tìm"
              onClick={() => {
                datGiaTri("");
                o.current?.focus();
              }}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          ) : null}
        </div>
        <button type="submit" className={`btn btn-primary ${k.nutTim}`} aria-busy={cho || undefined}>
          {cho ? <span className={k.vong} aria-hidden="true" /> : null}
          Tìm
        </button>
      </form>
      <p className="sr-only" aria-live="polite">
        {cho ? "Đang tìm…" : ""}
      </p>
      <div className={k.vung} data-cho={cho || undefined} aria-busy={cho || undefined} onClick={bam}>
        {children}
      </div>
    </>
  );
}
