"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type Muc = { ten: string; url: string; phu?: string };
type Ket = { q: string; sua: string | null; motPhan: boolean; tongSp: number; tongBai: number; sp: Muc[]; bai: Muc[] };

const GOI_Y = ["P20", "VX1000", "NovaStar", "Hội trường"];

const Kinh = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/**
 * Ô tìm của mẫu (g2-tim.js): bảng `.o-tim` nổi dưới nút kính lúp, gợi ý theo nhóm (Sản phẩm, Bài viết), nút "Xem tất cả kết quả".
 * Dữ liệu gợi ý là của web thật (/api/tim-nhanh, cùng nguồn với ô tìm ở trang /tim-kiem/). Form GET tới /tim-kiem/ nên Enter
 * luôn ra trang kết quả đầy đủ. Mở/đóng do MenuDong điều khiển (nút kính lúp ở đầu trang và thanh nổi).
 */
export function G2OTim({ mo, vitri, dong, zaloUrl }: { mo: boolean; vitri: { top: number; right: number } | null; dong: () => void; zaloUrl: string }) {
  const [q, datQ] = useState("");
  const [ket, datKet] = useState<Ket | null>(null);
  const o = useRef<HTMLInputElement>(null);
  const t = q.trim();

  useEffect(() => {
    if (mo) o.current?.focus();
  }, [mo]);

  useEffect(() => {
    if (t.length < 2) return;
    const huy = new AbortController();
    const hen = setTimeout(() => {
      fetch(`/api/tim-nhanh?q=${encodeURIComponent(t)}`, { signal: huy.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((k: Ket | null) => {
          if (k) datKet(k);
        })
        .catch(() => {});
    }, 120);
    return () => {
      clearTimeout(hen);
      huy.abort();
    };
  }, [t]);

  const sanSang = t.length >= 2 && ket !== null && ket.q === t;
  const tong = sanSang ? ket.tongSp + ket.tongBai : 0;
  const style: CSSProperties | undefined = vitri ? { top: vitri.top, right: vitri.right } : undefined;

  const nhom = (ten: string, ds: Muc[]) =>
    ds.length ? (
      <>
        <p className="o-tim-nhom">{ten}</p>
        {ds.slice(0, 4).map((m) => (
          <a key={m.url} className="o-tim-muc" href={m.url}>
            <b>{m.ten}</b>
            {m.phu ? <span>{m.phu}</span> : null}
          </a>
        ))}
      </>
    ) : null;

  return (
    <div className="o-tim" id="o-tim" hidden={!mo} role="dialog" aria-label="Tìm kiếm" style={style}>
      <form className="o-tim-form" role="search" action="/tim-kiem/" method="get">
        <span className="o-tim-icon">
          <Kinh />
        </span>
        <input
          ref={o}
          type="search"
          name="q"
          value={q}
          onChange={(e) => datQ(e.target.value)}
          autoComplete="off"
          placeholder="Tìm sản phẩm, bài viết… (ví dụ: H2)"
          aria-label="Tìm sản phẩm, dự án, tin tức"
        />
        <button
          type="button"
          className="o-tim-xoa"
          aria-label="Xóa chữ"
          hidden={!t}
          onClick={() => {
            datQ("");
            o.current?.focus();
          }}
        >
          ×
        </button>
        <button type="button" className="o-tim-dong" aria-label="Đóng tìm kiếm" onClick={dong}>
          Đóng
        </button>
      </form>
      <div className="o-tim-kq" aria-live="polite">
        {!t ? (
          <>
            <p className="o-tim-nhom">Gợi ý</p>
            {GOI_Y.map((g) => (
              <button
                key={g}
                type="button"
                className="o-tim-goi"
                onClick={() => {
                  datQ(g);
                  o.current?.focus();
                }}
              >
                {g}
              </button>
            ))}
          </>
        ) : sanSang && tong > 0 ? (
          <>
            {nhom("Sản phẩm", ket.sp)}
            {nhom("Bài viết", ket.bai)}
            <a className="o-tim-het" href={`/tim-kiem/?q=${encodeURIComponent(t)}`}>
              Xem tất cả {tong} kết quả
            </a>
          </>
        ) : sanSang ? (
          <div className="o-tim-trong">
            <p>Không thấy kết quả cho “{t}”.</p>
            <a className="nut-zalo" href={zaloUrl} target="_blank" rel="noopener">
              <span className="cham-zalo" aria-hidden="true">
                Zalo
              </span>
              Nhắn Zalo hỏi mã này
            </a>
          </div>
        ) : t.length < 2 ? (
          <p className="o-tim-nhom">Gõ thêm một chữ nữa để tìm</p>
        ) : null}
      </div>
    </div>
  );
}
