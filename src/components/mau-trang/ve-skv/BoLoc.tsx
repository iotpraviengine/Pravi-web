"use client";

import { useEffect, useRef, useState } from "react";

import v from "./ve-skv.module.css";

/** Bỏ dấu, chữ thường: "Đèn Moving" → "den moving". */
export const chuanHoa = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

type ChonLoc = { ten: string; nhan: string; ds: { giaTri: string; nhan: string }[] };
/** Mặc định ổn định (không tạo mảng mới mỗi lần dựng). */
const KHONG_CHON: ChonLoc[] = [];

/**
 * Bộ lọc tại chỗ (tăng cường dần): danh sách đầy đủ đã có trong HTML từ máy chủ, bộ lọc chỉ ẩn/hiện. Mỗi mục là phần tử
 * `[data-muc]` trong `#<dich>` với `data-tu` (chữ để tìm) và `data-<ten>` cho từng ô chọn; nhóm `[data-nhom]` không còn mục
 * nào thì ẩn; `[data-rong]` hiện khi không có kết quả. Tắt JavaScript: ô tìm không có tác dụng, danh sách vẫn đủ.
 * Lọc chạy trong trình xử lý sự kiện và ghi thẳng vào DOM (không setState trong effect).
 */
export function BoLoc({ dich, nhan, goiY, chon = KHONG_CHON, donVi = "mục" }: { dich: string; nhan: string; goiY: string; chon?: ChonLoc[]; donVi?: string }) {
  const [tu, setTu] = useState("");
  const [gt, setGt] = useState<Record<string, string>>({});
  const oTim = useRef<HTMLInputElement>(null);
  const oDem = useRef<HTMLParagraphElement>(null);

  // Áp bộ lọc vào DOM: ẩn mục không khớp, nhóm rỗng; bật ô rỗng; ghi số đếm.
  const apDung = (tuMoi: string, gtMoi: Record<string, string>) => {
    const goc = document.getElementById(dich);
    if (!goc) return;
    const q = chuanHoa(tuMoi);
    const muc = [...goc.querySelectorAll<HTMLElement>("[data-muc]")];
    let hien = 0;
    for (const el of muc) {
      const khop = (!q || chuanHoa(el.dataset.tu ?? el.textContent ?? "").includes(q)) && chon.every((c) => !gtMoi[c.ten] || el.dataset[c.ten] === gtMoi[c.ten]);
      el.hidden = !khop;
      if (khop) hien++;
    }
    for (const n of goc.querySelectorAll<HTMLElement>("[data-nhom]")) n.hidden = !n.querySelector("[data-muc]:not([hidden])");
    const rong = goc.querySelector<HTMLElement>("[data-rong]");
    if (rong) {
      rong.hidden = hien > 0;
      const o = rong.querySelector<HTMLElement>("[data-tu-tim]");
      if (o) o.textContent = tuMoi.trim() ? `“${tuMoi.trim()}”` : "bộ lọc đã chọn";
    }
    const dangLoc = Boolean(tuMoi.trim()) || Object.values(gtMoi).some(Boolean);
    if (oDem.current) oDem.current.textContent = dangLoc ? `${hien} / ${muc.length} ${donVi}` : `${muc.length} ${donVi}`;
  };
  const doiTu = (x: string) => {
    setTu(x);
    apDung(x, gt);
  };
  const doiGt = (ten: string, x: string) => {
    const moi = { ...gt, [ten]: x };
    setGt(moi);
    apDung(tu, moi);
  };
  const xoa = () => {
    setTu("");
    setGt({});
    apDung("", {});
    oTim.current?.focus();
  };
  const xoaRef = useRef(xoa);
  const apDungRef = useRef(apDung);
  useEffect(() => {
    xoaRef.current = xoa;
    apDungRef.current = apDung;
  });

  // Đếm lần đầu và gắn nút "Xóa bộ lọc" trong ô kết quả rỗng (nằm ngoài component).
  // 30/11 (trang hãng → thư viện tài liệu): lọc sẵn theo URL (?hang=NovaStar, ?loai=…, ?q=…) nếu giá trị có trong ô chọn.
  useEffect(() => {
    const goc = document.getElementById(dich);
    const tong = goc?.querySelectorAll("[data-muc]").length ?? 0;
    if (oDem.current) oDem.current.textContent = `${tong} ${donVi}`;
    const p = new URLSearchParams(window.location.search);
    const dau: Record<string, string> = {};
    for (const c of chon) {
      const v = p.get(c.ten)?.trim().toLowerCase();
      const o = v ? c.ds.find((x) => x.giaTri.toLowerCase() === v) : undefined;
      if (o) dau[c.ten] = o.giaTri;
    }
    const tuDau = (p.get("q") ?? "").trim();
    if (tuDau || Object.keys(dau).length) {
      // Ghi trạng thái sau khung hình đầu (không setState đồng bộ trong effect).
      requestAnimationFrame(() => {
        setTu(tuDau);
        setGt(dau);
        apDungRef.current(tuDau, dau);
      });
    }
    const nut = goc?.querySelector<HTMLButtonElement>("[data-xoa-loc]");
    if (!nut) return;
    const bam = () => xoaRef.current();
    nut.addEventListener("click", bam);
    return () => nut.removeEventListener("click", bam);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đọc URL một lần khi mở trang
  }, [dich, donVi]);

  const dangLoc = Boolean(tu.trim()) || Object.values(gt).some(Boolean);
  return (
    <form className={v.boLoc} role="search" aria-label={nhan} onSubmit={(e) => e.preventDefault()}>
      <label className={v.oLoc}>
        <span className="sr-only">{nhan}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m13 13 4 4" />
        </svg>
        <input ref={oTim} type="search" value={tu} onChange={(e) => doiTu(e.target.value)} placeholder={goiY} autoComplete="off" aria-controls={dich} />
      </label>
      {chon.map((c) => (
        <label key={c.ten} className={v.chonLoc}>
          <span className="sr-only">{c.nhan}</span>
          <select value={gt[c.ten] ?? ""} onChange={(e) => doiGt(c.ten, e.target.value)} aria-controls={dich}>
            <option value="">{c.nhan}: tất cả</option>
            {c.ds.map((o) => (
              <option key={o.giaTri} value={o.giaTri}>
                {o.nhan}
              </option>
            ))}
          </select>
        </label>
      ))}
      <p ref={oDem} className={v.demLoc} role="status" aria-live="polite" />
      {dangLoc ? (
        <button type="button" className={v.xoaLoc} onClick={xoa}>
          Xóa lọc
        </button>
      ) : null}
    </form>
  );
}
