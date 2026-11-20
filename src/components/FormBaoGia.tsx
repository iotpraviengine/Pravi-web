"use client";

import { useRef, useState } from "react";

import { chuanHoaSoDienThoai, docDienTich, KHI_NAO_CAN, LOAI_CONG_TRINH, LOI_DIEN_TICH, LOI_SO_DIEN_THOAI } from "@/lib/kiemSoDienThoai";

import s from "./FormBaoGia.module.css";

/**
 * Form báo giá (T056) — contracts/bao-gia-api.md.
 * - Không JavaScript: `method="post"` tới /api/bao-gia → 303 trang đã nhận, hoặc trang form 422 có lỗi cạnh ô.
 * - Có JavaScript: kiểm ngay, gửi JSON, lỗi tiếng Việt cạnh từng ô + tóm tắt lỗi đầu form, thông báo qua `aria-live`.
 */
const TEN_O: Record<string, string> = { soDienThoai: "Số điện thoại hoặc Zalo", dienTich: "Diện tích màn", loaiCongTrinh: "Loại công trình", khiNaoCan: "Khi nào cần" };

export function FormBaoGia({ trangGui, hotline }: { trangGui: string; hotline: string }) {
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState("");
  const [xong, setXong] = useState("");
  const [dangGui, setDangGui] = useState(false);
  const tomTat = useRef<HTMLDivElement>(null);

  async function gui(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const duLieu = Object.fromEntries([...f.entries()].map(([k, v]) => [k, String(v)]));
    const l: Record<string, string> = {};
    if (!chuanHoaSoDienThoai(duLieu.soDienThoai)) l.soDienThoai = LOI_SO_DIEN_THOAI;
    if (docDienTich(duLieu.dienTich) === undefined) l.dienTich = LOI_DIEN_TICH;
    setLoi(l);
    setLoiChung("");
    if (Object.keys(l).length) {
      requestAnimationFrame(() => tomTat.current?.focus());
      return;
    }
    setDangGui(true);
    try {
      const r = await fetch("/api/bao-gia", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(duLieu) });
      const j = (await r.json()) as { ok: boolean; thongBao?: string; loi?: string | Record<string, string> };
      if (r.ok && j.ok) setXong(j.thongBao ?? "Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn.");
      else if (j.loi && typeof j.loi === "object") {
        setLoi(j.loi);
        requestAnimationFrame(() => tomTat.current?.focus());
      } else setLoiChung(typeof j.loi === "string" ? j.loi : `Chưa gửi được. Vui lòng gọi ${hotline}.`);
    } catch {
      setLoiChung(`Chưa gửi được (mất kết nối). Vui lòng gọi ${hotline}.`);
    } finally {
      setDangGui(false);
    }
  }

  if (xong)
    return (
      <p className={s.xong} role="status">
        {xong}
      </p>
    );

  const aria = (ten: string) => (loi[ten] ? { "aria-invalid": true as const, "aria-describedby": `${ten}-loi` } : {});
  const dongLoi = (ten: string) =>
    loi[ten] ? (
      <p className={s.loi} id={`${ten}-loi`}>
        {loi[ten]}
      </p>
    ) : null;

  return (
    <form className={s.form} id="nhan-bao-gia" method="post" action="/api/bao-gia" noValidate onSubmit={gui}>
      {Object.keys(loi).length ? (
        <div className={s.tomTat} role="alert" tabIndex={-1} ref={tomTat}>
          <b>Còn {Object.keys(loi).length} chỗ cần sửa:</b>
          <ul>
            {Object.keys(loi).map((k) => (
              <li key={k}>
                <a href={`#o-${k}`}>{TEN_O[k] ?? k}</a>: {loi[k]}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <label className={s.nhan} htmlFor="o-soDienThoai">
        Số điện thoại hoặc Zalo <span aria-hidden="true">*</span>
      </label>
      <input className={s.o} id="o-soDienThoai" name="soDienThoai" type="tel" inputMode="tel" autoComplete="tel" required placeholder="09xx xxx xxx" {...aria("soDienThoai")} />
      {dongLoi("soDienThoai")}
      <div className={s.hai}>
        <div>
          <label className={s.nhan} htmlFor="o-loaiCongTrinh">
            Loại công trình
          </label>
          <select className={s.o} id="o-loaiCongTrinh" name="loaiCongTrinh" defaultValue="" {...aria("loaiCongTrinh")}>
            <option value="">Chọn…</option>
            {LOAI_CONG_TRINH.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          {dongLoi("loaiCongTrinh")}
        </div>
        <div>
          <label className={s.nhan} htmlFor="o-dienTich">
            Diện tích màn, m²
          </label>
          <input className={s.o} id="o-dienTich" name="dienTich" inputMode="decimal" placeholder="Ví dụ 12" {...aria("dienTich")} />
          {dongLoi("dienTich")}
        </div>
      </div>
      <label className={s.nhan} htmlFor="o-khiNaoCan">
        Khi nào cần
      </label>
      <select className={s.o} id="o-khiNaoCan" name="khiNaoCan" defaultValue="" {...aria("khiNaoCan")}>
        <option value="">Chọn…</option>
        {KHI_NAO_CAN.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      {dongLoi("khiNaoCan")}
      <input type="hidden" name="trangGui" value={trangGui} />
      <div className="sr-only" aria-hidden="true">
        <label>
          Để trống ô này
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button className={`btn btn-primary ${s.gui}`} type="submit" disabled={dangGui}>
        {dangGui ? "Đang gửi…" : "Nhận báo giá"}
      </button>
      <p className={s.loi} role="alert" aria-live="assertive">
        {loiChung}
      </p>
    </form>
  );
}
