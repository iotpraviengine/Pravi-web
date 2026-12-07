"use client";

import type { ReactNode } from "react";

/** Danh sách cuộn ngang của hub giải pháp: khi liên kết nhận focus bằng bàn phím mà đang khuất một phần, cuộn nó vào hẳn khung
 * (Chromium chỉ tự cuộn khi phần tử khuất hoàn toàn, nên mục lộ một nửa vẫn bị che vòng focus). */
export function DaiCuonNgang({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <ul
      className={className}
      onFocus={(e) => {
        if (e.target instanceof HTMLElement) e.target.scrollIntoView({ block: "nearest", inline: "nearest" });
      }}
    >
      {children}
    </ul>
  );
}
