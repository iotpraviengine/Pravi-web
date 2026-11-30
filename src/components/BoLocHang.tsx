"use client";

import { useRef } from "react";

import { chuoiHang } from "@/lib/boLocHang";

import k from "./BoLocHang.module.css";

type LuaChon = { giaTri: string; nhan: string; so: number };

/**
 * Tìm mã + Loại thiết bị + Dòng sản phẩm ở trang hãng (30/11). Form GET thường (tắt JavaScript vẫn chạy); có JavaScript thì
 * đổi ô chọn là đi luôn, URL gọn (bỏ ô trống), luôn về trang 1 — form không gửi `trang`. Trạng thái nằm hết trên URL nên tải
 * lại, chia sẻ, Back đều khôi phục được.
 */
export function BoLocHang({ goc, q, loai, dong, dsLoai, dsDong, tenHang }: { goc: string; q: string; loai: string | null; dong: string | null; dsLoai: LuaChon[]; dsDong: LuaChon[]; tenHang: string }) {
  const form = useRef<HTMLFormElement>(null);
  const di = () => {
    const f = form.current;
    if (!f) return;
    const d = new FormData(f);
    const s = (x: FormDataEntryValue | null) => (typeof x === "string" ? x.trim() : "");
    window.location.assign(goc + chuoiHang({ q: s(d.get("q")), loai: s(d.get("loai")) || null, dong: s(d.get("dong")) || null }) + "#san-pham");
  };
  return (
    <form
      ref={form}
      className={k.form}
      method="get"
      action={`${goc}#san-pham`}
      role="search"
      aria-label={`Tìm và lọc sản phẩm ${tenHang}`}
      onSubmit={(e) => {
        e.preventDefault();
        di();
      }}
    >
      {/* Ô tìm và nút Tìm cùng một hàng ở mọi cỡ màn hình (gõ mã rồi Enter hoặc bấm Tìm); ô chọn đổi là lọc ngay. */}
      <div className={k.hangTim}>
        <label className={k.tim}>
          <span className="sr-only">Tìm mã sản phẩm {tenHang}</span>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
          <input type="search" name="q" defaultValue={q} placeholder="Tìm mã, ví dụ VX1000, H5" autoComplete="off" enterKeyHint="search" maxLength={60} />
        </label>
        <button type="submit" className={k.nut}>
          Tìm
        </button>
      </div>
      {dsLoai.length > 1 || loai ? (
        <label className={k.chon}>
          <span className={k.nhan}>Loại thiết bị</span>
          <select name="loai" defaultValue={loai ?? ""} onChange={di}>
            <option value="">Tất cả loại</option>
            {dsLoai.map((o) => (
              <option key={o.giaTri} value={o.giaTri}>
                {o.nhan} ({o.so})
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {dsDong.length || dong ? (
        <label className={k.chon}>
          <span className={k.nhan}>Dòng sản phẩm</span>
          <select name="dong" defaultValue={dong ?? ""} onChange={di}>
            <option value="">Tất cả dòng</option>
            {dsDong.map((o) => (
              <option key={o.giaTri} value={o.giaTri}>
                {o.nhan} ({o.so})
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </form>
  );
}
