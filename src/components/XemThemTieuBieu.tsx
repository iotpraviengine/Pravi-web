"use client";

import { Children, useEffect, useId, useRef, useState, type ReactNode } from "react";

import k from "./XemThemTieuBieu.module.css";

/**
 * Lưới sản phẩm tiêu biểu trang hãng (Mạnh 30/11). Bề rộng ≥ 1000 px: 4 cột; dưới đó 2 cột (4 cột ở máy tính bảng bó hẹp tên
 * và thông số). Điện thoại (< 720 px): mặc định `soHien` ô, nút "Xem thêm … sản phẩm tiêu biểu" mở các ô còn lại ngay tại chỗ;
 * sau khi mở, tiêu điểm chuyển vào ô đầu tiên vừa hiện (nút biến mất nên không để mất tiêu điểm), trang không cuộn.
 */
export function XemThemTieuBieu({ children, soHien, tong }: { children: ReactNode; soHien: number; tong: number }) {
  const [mo, setMo] = useState(false);
  const id = useId();
  const luoi = useRef<HTMLDivElement>(null);
  const vuaMo = useRef(false);
  const con = Children.toArray(children);
  const conLai = tong - soHien;
  useEffect(() => {
    if (!mo || !vuaMo.current) return;
    vuaMo.current = false;
    luoi.current?.querySelectorAll<HTMLElement>(":scope > div")[soHien]?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
  }, [mo, soHien]);
  return (
    <>
      <div ref={luoi} id={id} className={`${k.luoi} ${!mo && conLai > 0 ? k.thuGon : ""}`}>
        {con.map((c, i) => (
          <div key={i} className={i >= soHien ? k.them : undefined}>
            {c}
          </div>
        ))}
      </div>
      {conLai > 0 && !mo ? (
        <button
          type="button"
          className={k.nut}
          aria-controls={id}
          aria-expanded={mo}
          onClick={() => {
            vuaMo.current = true;
            setMo(true);
          }}
        >
          Xem thêm {conLai} sản phẩm tiêu biểu
        </button>
      ) : null}
    </>
  );
}
