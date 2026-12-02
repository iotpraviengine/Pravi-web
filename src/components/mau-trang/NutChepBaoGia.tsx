"use client";

import { useRef, useState } from "react";

import s from "./NutChepBaoGia.module.css";

/**
 * Nút chép thông số sang phần mềm báo giá (kế hoạch tuần 30/11–04/12, thứ Ba): "Chép cho báo giá" (bản ngắn, baoGia.ngan) và
 * "Chép cấu hình báo giá" (bản đầy đủ của phần mềm báo giá, baoGia.dayDu — KHÔNG phải toàn bộ bảng thông số nên không gọi
 * "Chép đầy đủ", đổi tên 02/12). Nội dung chép nguyên văn hai trường đó, số dòng đếm từ chính nội dung. Trình duyệt chặn bộ nhớ tạm (trang http, quyền) → hiện khung chữ đã chọn sẵn để chép tay (Ctrl+C).
 */
export function NutChepBaoGia({ ngan, dayDu }: { ngan: string; dayDu: string; ma?: string | null }) {
  const [tb, setTb] = useState("");
  const [tay, setTay] = useState<string | null>(null);
  const khung = useRef<HTMLTextAreaElement>(null);
  const dem = (t: string) => t.split("\n").filter((x) => x.trim()).length;

  const chep = async (t: string) => {
    setTay(null);
    try {
      await navigator.clipboard.writeText(t);
      setTb(`Đã chép ${dem(t)} dòng. Dán vào ô Thông số trong phần mềm báo giá.`);
    } catch {
      setTb("Chưa chép được: trình duyệt chặn chép tự động. Chữ đã được chọn sẵn bên dưới, bấm Ctrl+C (điện thoại: giữ để chép).");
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
          Chép cấu hình báo giá <span className={s.so}>{dem(dayDu)} dòng</span>
        </button>
      </div>
      <p className={s.tb} aria-live="polite">
        {tb || "Nội dung định dạng sẵn để dán vào báo giá."}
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
