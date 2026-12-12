"use client";

import { useState } from "react";

/** Nút "Tạm dừng dải logo" của mẫu GUDRIX 2: bật/tắt lớp `.dung` trên `.dai-logo` chứa nó (CSS dừng animation). */
export function NutDungDai() {
  const [dung, setDung] = useState(false);
  return (
    <button
      type="button"
      className="dung-dai"
      aria-pressed={dung}
      onClick={(e) => {
        const d = !dung;
        e.currentTarget.closest(".dai-logo")?.classList.toggle("dung", d);
        setDung(d);
      }}
    >
      {dung ? "Chạy dải logo" : "Tạm dừng dải logo"}
    </button>
  );
}
