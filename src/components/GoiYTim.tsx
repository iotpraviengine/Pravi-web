"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type InputHTMLAttributes, type KeyboardEvent, type Ref } from "react";

import s from "./GoiYTim.module.css";

type Muc = { ten: string; url: string; phu?: string };
type Ket = { q: string; sua: string | null; motPhan: boolean; tongSp: number; tongBai: number; sp: Muc[]; bai: Muc[] };

/**
 * Ô tìm có gợi ý khi gõ (02/12, Mạnh: "tìm chưa thông minh"). Gõ từ 2 ký tự → sau 120 ms hỏi /api/tim-nhanh, hiện tối đa 6 sản
 * phẩm + 3 bài và dòng "Xem tất cả kết quả". Bàn phím: ↑/↓ chọn, Enter mở mục đang chọn (không chọn thì gửi form như cũ),
 * Esc đóng. Mẫu combobox ARIA 1.2 (input role=combobox + listbox). Tắt JavaScript: vẫn là ô nhập của form GET /tim-kiem/.
 * Dùng cho ô tìm đầu trang (không điều khiển) và ô của trang /tim-kiem/ (điều khiển qua value/onChange).
 */
export function GoiYTim({
  value,
  onChange,
  ref,
  ...con
}: InputHTMLAttributes<HTMLInputElement> & { value?: string; onChange?: (e: ChangeEvent<HTMLInputElement>) => void; ref?: Ref<HTMLInputElement> }) {
  const [rieng, datRieng] = useState("");
  const chu = value ?? rieng;
  const [ket, datKet] = useState<Ket | null>(null);
  const [mo, datMo] = useState(false);
  const [chon, datChon] = useState(-1);
  const idDs = useId();
  const khung = useRef<HTMLDivElement>(null);

  const t = chu.trim();
  useEffect(() => {
    if (t.length < 2) return;
    const huy = new AbortController();
    const hen = setTimeout(() => {
      fetch(`/api/tim-nhanh?q=${encodeURIComponent(t)}`, { signal: huy.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((k: Ket | null) => {
          if (k) {
            datKet(k);
            datChon(-1);
          }
        })
        .catch(() => {});
    }, 120);
    return () => {
      clearTimeout(hen);
      huy.abort();
    };
  }, [t]);

  // Bấm ra ngoài thì đóng.
  useEffect(() => {
    if (!mo) return;
    const ngoai = (e: PointerEvent) => {
      if (!khung.current?.contains(e.target as Node)) datMo(false);
    };
    document.addEventListener("pointerdown", ngoai);
    return () => document.removeEventListener("pointerdown", ngoai);
  }, [mo]);

  const hien = mo && t.length >= 2 && ket !== null && ket.q === t;
  const muc: (Muc & { loai: "sp" | "bai" | "het" })[] = hien
    ? [
        ...ket.sp.map((x) => ({ ...x, loai: "sp" as const })),
        ...ket.bai.map((x) => ({ ...x, loai: "bai" as const })),
        ...(ket.tongSp + ket.tongBai ? [{ ten: `Xem tất cả ${ket.tongSp + ket.tongBai} kết quả`, url: `/tim-kiem/?q=${encodeURIComponent(t)}`, loai: "het" as const }] : []),
      ]
    : [];

  const phim = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (hien) {
        e.preventDefault();
        datMo(false);
      }
      return;
    }
    if (!hien || !muc.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      datChon((c) => (c + 1) % muc.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      datChon((c) => (c <= 0 ? muc.length - 1 : c - 1));
    } else if (e.key === "Enter" && chon >= 0 && muc[chon]) {
      e.preventDefault();
      window.location.assign(muc[chon].url);
    }
  };

  const idMuc = (i: number) => `${idDs}-${i}`;
  const spDau = muc.findIndex((x) => x.loai === "sp");
  const baiDau = muc.findIndex((x) => x.loai === "bai");

  return (
    <div className={s.khung} ref={khung}>
      <input
        {...con}
        ref={ref}
        value={chu}
        onChange={(e) => {
          if (value === undefined) datRieng(e.target.value);
          onChange?.(e);
          datMo(true);
        }}
        onFocus={() => datMo(true)}
        onKeyDown={phim}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={hien}
        aria-controls={idDs}
        aria-activedescendant={hien && chon >= 0 ? idMuc(chon) : undefined}
        autoComplete="off"
      />
      {/* Rà 03/12 (phiếu 11): báo cho trình đọc màn hình khi gợi ý tải xong; vùng luôn có trong DOM để aria-live hoạt động. */}
      <p className="sr-only" role="status" aria-live="polite">
        {hien ? (muc.length ? `Có ${ket.sp.length + ket.bai.length} gợi ý, dùng phím mũi tên để chọn.` : "Không có gợi ý phù hợp.") : ""}
      </p>
      <div className={s.hop} hidden={!hien}>
        {hien && ket.sua ? (
          <p className={s.ghi}>
            Kết quả cho “{ket.sua}”
          </p>
        ) : null}
        {hien && ket.motPhan ? <p className={s.ghi}>Không có mục khớp đủ, đang hiện kết quả gần đúng</p> : null}
        {hien && !muc.length ? <p className={s.ghi}>Không tìm thấy sản phẩm hay bài viết phù hợp</p> : null}
        <ul id={idDs} role="listbox" aria-label="Gợi ý tìm kiếm" className={s.ds}>
          {muc.map((x, i) => (
            <li key={x.url + i} role="none" className={s.nhomDau} data-dau={i === spDau ? "Sản phẩm" : i === baiDau ? "Bài viết" : undefined}>
              <a
                id={idMuc(i)}
                role="option"
                aria-selected={i === chon}
                href={x.url}
                tabIndex={-1}
                className={x.loai === "het" ? `${s.muc} ${s.het}` : s.muc}
                onMouseEnter={() => datChon(i)}
              >
                <span className={s.ten}>{x.ten}</span>
                {x.phu ? <span className={s.phu}>{x.phu}</span> : null}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
