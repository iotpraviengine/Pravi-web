"use client";

import { useRef, useState } from "react";

import s from "./NutChepBaoGia.module.css";

/**
 * Nút chép thông số sang phần mềm báo giá (kế hoạch tuần 30/11–04/12, thứ Ba): "Chép cho báo giá" (6–8 dòng) và "Chép đầy
 * đủ". Nội dung là các dòng "Nhãn: giá trị" của trường Thông số cho báo giá — dán thẳng vào ô Thông số của phần mềm báo giá
 * (mỗi ý một dòng). Trình duyệt chặn bộ nhớ tạm (trang http, quyền) → hiện khung chữ đã chọn sẵn để chép tay (Ctrl+C).
 */
export function NutChepBaoGia({ ngan, dayDu, ma }: { ngan: string; dayDu: string; ma?: string | null }) {
  const [tb, setTb] = useState("");
  const [tay, setTay] = useState<string | null>(null);
  const khung = useRef<HTMLTextAreaElement>(null);
  const dem = (t: string) => t.split("\n").filter((x) => x.trim()).length;

  const chep = async (t: string) => {
    setTay(null);
    try {
      await navigator.clipboard.writeText(t);
      setTb(`Đã chép ${dem(t)} dòng. Dán vào ô Thông số của dòng hàng trong phần mềm báo giá.`);
    } catch {
      setTb("Trình duyệt không cho chép tự động. Chữ đã được chọn sẵn bên dưới, bấm Ctrl+C (điện thoại: giữ để chép).");
      setTay(t);
      requestAnimationFrame(() => {
        khung.current?.focus();
        khung.current?.select();
      });
    }
  };

  return (
    <div className={s.khoi}>
      <div className={s.hang}>
        {ngan.trim() ? (
          <button type="button" className={s.nut} onClick={() => chep(ngan)}>
            <BieuTuong />
            Chép cho báo giá <span className={s.so}>{dem(ngan)} dòng</span>
          </button>
        ) : null}
        <button type="button" className={`${s.nut} ${s.nutPhu}`} onClick={() => chep(dayDu)}>
          Chép đầy đủ <span className={s.so}>{dem(dayDu)} dòng</span>
        </button>
      </div>
      <p className={s.tb} aria-live="polite">
        {tb || `Theo khối thông số của phần mềm báo giá SKV${ma ? ` (mã ${ma})` : ""}, mỗi ý một dòng.`}
      </p>
      {tay !== null ? <textarea ref={khung} className={s.tay} readOnly value={tay} rows={Math.min(10, dem(tay) + 1)} aria-label="Thông số để chép tay" /> : null}
    </div>
  );
}

function BieuTuong() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={s.bt}>
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
    </svg>
  );
}
