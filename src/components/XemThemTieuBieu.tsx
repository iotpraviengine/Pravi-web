"use client";

import { Children, useId, useState, type ReactNode } from "react";

import k from "./XemThemTieuBieu.module.css";

/**
 * Lưới sản phẩm tiêu biểu trang hãng (Mạnh 30/11): máy tính 4 cột hiện đủ; điện thoại 2 cột, mặc định `soHien` ô, nút "Xem thêm
 * sản phẩm tiêu biểu" mở các ô còn lại ngay tại chỗ. Liên kết "Xem toàn bộ … sản phẩm" sang kho luôn có ở đầu khối.
 */
export function XemThemTieuBieu({ children, soHien, tong }: { children: ReactNode; soHien: number; tong: number }) {
  const [mo, setMo] = useState(false);
  const id = useId();
  const con = Children.toArray(children);
  const conLai = tong - soHien;
  return (
    <>
      <div id={id} className={`${k.luoi} ${!mo && conLai > 0 ? k.thuGon : ""}`} data-so-hien={soHien}>
        {con.map((c, i) => (
          <div key={i} className={i >= soHien ? k.them : undefined}>
            {c}
          </div>
        ))}
      </div>
      {conLai > 0 && !mo ? (
        <button type="button" className={k.nut} aria-controls={id} aria-expanded={mo} onClick={() => setMo(true)}>
          Xem thêm {conLai} sản phẩm tiêu biểu
        </button>
      ) : null}
    </>
  );
}
