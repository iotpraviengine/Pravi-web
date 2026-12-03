"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { chuoiNhieu, SAP_XEP, type ChipNhieu, type KieuSapXep, type LuaChonNhieu, type NhomNhieu, type ThamSoNhieu } from "@/lib/boLocNhieu";
import type { MoiTruong } from "@/lib/boLocSanPham";
import { dinhDangSo } from "@/lib/dinhDangSo";

import k from "./BoLocCot.module.css";

/**
 * Bộ lọc cột trái của /san-pham/ (người dùng duyệt 28/11). Máy chủ tính mọi thứ (src/lib/boLocNhieu.ts); thành phần này chỉ đổi
 * URL khi khách bấm (router.push, Quay lại/Tiến tới dùng được), làm mờ lưới khi đang tải, và gói lưới kết quả (`children`).
 * Ô chọn là checkbox/radio thật trong một form GET: tắt JavaScript vẫn lọc được bằng nút "Áp dụng".
 * Điện thoại (< 900 px): nút "Bộ lọc (n)" mở tấm lọc từ đáy, chân tấm "Xem N kết quả".
 */
type Props = {
  t: ThamSoNhieu;
  nhom: NhomNhieu[];
  hang: LuaChonNhieu[];
  moiTruong: { ds: LuaChonNhieu[]; phu: string } | null;
  buoc: { ds: LuaChonNhieu[]; phu: string } | null;
  chip: ChipNhieu[];
  soKq: number;
  /** Tiêu đề khối kết quả: tên nhóm đang chọn hoặc "Tất cả sản phẩm". */
  tieuDe: string;
  /** Dải giải pháp gợi ý (người dùng 03/12, ô khoanh đỏ cạnh tiêu đề): dẫn tới trang giải pháp có công trình và cấu hình gợi ý. */
  giaiPhap?: { href: string; ten: string; anh: string }[];
  children: ReactNode;
};

const GOC = "/san-pham/";
const HANG_DAU = 8;

export function BoLocCot({ t, nhom, hang, moiTruong, buoc, chip, soKq, tieuDe, giaiPhap, children }: Props) {
  const router = useRouter();
  const [dangTai, batDau] = useTransition();
  const [moTam, datMoTam] = useState(false);
  const [moHang, datMoHang] = useState(false);
  const nutMo = useRef<HTMLButtonElement>(null);
  const nutDong = useRef<HTMLButtonElement>(null);

  const di = useCallback((moi: ThamSoNhieu) => batDau(() => router.push(GOC + chuoiNhieu({ ...moi, trang: 1 }), { scroll: false })), [router]);
  const dong = useCallback(() => {
    datMoTam(false);
    nutMo.current?.focus();
  }, []);
  const lap = (ds: string[], v: string) => (ds.includes(v) ? ds.filter((x) => x !== v) : [...ds, v]);

  // Tấm lọc điện thoại: Esc đóng, khóa cuộn trang, trả tiêu điểm về nút mở.
  useEffect(() => {
    if (!moTam) return;
    nutDong.current?.focus();
    const cu = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const phim = (e: KeyboardEvent) => e.key === "Escape" && dong();
    window.addEventListener("keydown", phim);
    return () => {
      document.body.style.overflow = cu;
      window.removeEventListener("keydown", phim);
    };
  }, [moTam, dong]);

  const hangHien = moHang ? hang : hang.filter((h, i) => i < HANG_DAU || h.chon);
  const o = (name: string, type: "checkbox" | "radio", x: LuaChonNhieu, doi: () => void) => (
    <li key={x.giaTri}>
      <label className={`${k.lc} ${x.so || x.chon ? "" : k.tat}`}>
        <input key={`${name}-${x.giaTri}-${x.chon}`} type={type} name={name} value={x.giaTri} defaultChecked={x.chon} disabled={!x.so && !x.chon} onChange={doi} />
        <span>{x.nhan}</span>
        <em>{dinhDangSo(x.so)}</em>
      </label>
    </li>
  );
  const radioThuocTinh = (name: "moiTruong" | "buoc", nhan: string, khoi: { ds: LuaChonNhieu[]; phu: string }) => (
    <fieldset className={k.o}>
      <legend>{nhan}</legend>
      <ul className={k.ds}>
        <li>
          <label className={k.lc}>
            <input key={`${name}--${!t[name]}`} type="radio" name={name} value="" defaultChecked={!t[name]} onChange={() => di({ ...t, [name]: null })} />
            <span>Tất cả</span>
          </label>
        </li>
        {khoi.ds.map((x) => o(name, "radio", x, () => di({ ...t, [name]: x.giaTri as MoiTruong })))}
      </ul>
      <p className={k.phu}>{khoi.phu}</p>
    </fieldset>
  );

  return (
    <div className={k.boCuc} data-dang-tai={dangTai || undefined}>
      {moTam ? <div className={k.nen} aria-hidden="true" onClick={dong} /> : null}
      <form
        id="loc-san-pham"
        className={`${k.cot} ${moTam ? k.mo : ""}`}
        action={GOC}
        method="get"
        aria-label="Lọc sản phẩm"
        role={moTam ? "dialog" : undefined}
        aria-modal={moTam || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          dong();
        }}
      >
        <div className={k.dauTam}>
          <p className={k.tenTam}>Bộ lọc</p>
          <button ref={nutDong} type="button" className={k.nutDong} onClick={dong} aria-label="Đóng bộ lọc">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        <fieldset className={k.o}>
          <legend>Nhóm thiết bị</legend>
          <ul className={k.ds}>
            <li>
              <label className={k.lc}>
                <input key={`nhom--${!t.nhom}`} type="radio" name="nhom" value="" defaultChecked={!t.nhom} onChange={() => di({ ...t, nhom: null, loai: [], moiTruong: null, buoc: null })} />
                <span>Tất cả</span>
                {/* 26/11: /san-pham/ bỏ số tổng — chỉ hiện số theo nhóm và số kết quả khi đang lọc. */}
              </label>
            </li>
            {nhom.map((n) => (
              <li key={n.giaTri}>
                <label className={`${k.lc} ${n.so || n.chon ? "" : k.tat}`}>
                  <input
                    key={`nhom-${n.giaTri}-${n.chon}`}
                    type="radio"
                    name="nhom"
                    value={n.giaTri}
                    defaultChecked={n.chon}
                    disabled={!n.so && !n.chon}
                    onChange={() => di({ ...t, nhom: n.giaTri, loai: [], moiTruong: null, buoc: null })}
                  />
                  <span>{n.nhan}</span>
                  <em>{dinhDangSo(n.so)}</em>
                </label>
                {n.chon && n.con.length > 1 ? (
                  <ul className={`${k.ds} ${k.con}`} aria-label={`Loại trong ${n.nhan}`}>
                    {n.con.map((c) => o("loai", "checkbox", c, () => di({ ...t, loai: lap(t.loai, c.giaTri) })))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </fieldset>

        {hang.length ? (
          <fieldset className={k.o}>
            <legend>
              Hãng{t.hang.length ? <small> · đã chọn {t.hang.length}</small> : null}
            </legend>
            <ul className={k.ds}>{hangHien.map((h) => o("hang", "checkbox", h, () => di({ ...t, hang: lap(t.hang, h.giaTri) })))}</ul>
            {hang.length > HANG_DAU ? (
              <button type="button" className={k.them} aria-expanded={moHang} onClick={() => datMoHang(!moHang)}>
                {moHang ? "Thu gọn" : `Xem thêm ${hang.length - HANG_DAU} hãng`}
              </button>
            ) : null}
          </fieldset>
        ) : null}

        {moiTruong ? radioThuocTinh("moiTruong", "Trong nhà / ngoài trời", moiTruong) : null}
        {buoc ? radioThuocTinh("buoc", "Bước điểm ảnh", buoc) : null}
        {!t.nhom ? <p className={k.goiY}>Chọn một nhóm thiết bị để lọc thêm theo thông số (bước điểm ảnh, trong nhà / ngoài trời…).</p> : null}

        <noscript>
          <button type="submit" className="btn btn-primary">
            Áp dụng
          </button>
        </noscript>
        <div className={k.chanTam}>
          {chip.length ? (
            <button type="button" className={k.xoa} onClick={() => di({ ...t, nhom: null, loai: [], hang: [], moiTruong: null, buoc: null })}>
              Xóa bộ lọc
            </button>
          ) : null}
          <button type="button" className={`btn btn-primary ${k.xem}`} onClick={dong} disabled={dangTai}>
            {dangTai ? "Đang cập nhật…" : chip.length ? `Xem ${dinhDangSo(soKq)} kết quả` : "Xem kết quả"}
          </button>
        </div>
      </form>

      <section className={k.ketQua} aria-labelledby="kq-san-pham">
        <div className={k.thanh}>
          <button ref={nutMo} type="button" className={k.nutMo} aria-expanded={moTam} onClick={() => datMoTam(true)}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 5h14M6 10h8M8.5 15h3" />
            </svg>
            Bộ lọc{chip.length ? ` (${chip.length})` : ""}
          </button>
          <h2 id="kq-san-pham" className={k.tieuDe}>
            {tieuDe}
          </h2>
          <p className={k.dem} role="status" aria-live="polite">
            {dangTai ? "Đang cập nhật…" : chip.length ? `${dinhDangSo(soKq)} sản phẩm` : ""}
          </p>
          {giaiPhap?.length && !chip.length ? (
            <nav className={k.giaiPhap} aria-label="Giải pháp gợi ý">
              <ul>
                {giaiPhap.map((g) => (
                  <li key={g.href}>
                    <a href={g.href} className={k.gp}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ 40px trong public/, không cần tối ưu */}
                      <img src={g.anh} alt="" width={40} height={40} loading="lazy" decoding="async" />
                      {g.ten}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <label className={k.sapXep}>
            <span>Sắp xếp</span>
            <select key={t.sx} name="sx" form="loc-san-pham" defaultValue={t.sx} onChange={(e) => batDau(() => router.push(GOC + chuoiNhieu({ ...t, sx: e.currentTarget.value as KieuSapXep, trang: 1 }), { scroll: false }))}>
              {SAP_XEP.map((x) => (
                <option key={x.giaTri} value={x.giaTri}>
                  {x.nhan}
                </option>
              ))}
            </select>
          </label>
          {chip.length ? (
            <ul className={k.chips} aria-label="Điều kiện đang lọc">
              {chip.map((c) => (
                <li key={`${c.khoa}-${c.nhan}`}>
                  <a
                    className={k.chip}
                    href={GOC + chuoiNhieu(c.t)}
                    aria-label={`Bỏ điều kiện ${c.nhan}`}
                    onClick={(e) => {
                      e.preventDefault();
                      di(c.t);
                    }}
                  >
                    {c.nhan}
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                    </svg>
                  </a>
                </li>
              ))}
              <li>
                <a
                  className={k.xoa}
                  href={GOC + chuoiNhieu({ sx: t.sx })}
                  onClick={(e) => {
                    e.preventDefault();
                    di({ ...t, nhom: null, loai: [], hang: [], moiTruong: null, buoc: null });
                  }}
                >
                  Xóa bộ lọc
                </a>
              </li>
            </ul>
          ) : null}
        </div>
        <div className={k.luoi} aria-busy={dangTai || undefined}>
          {soKq ? children : <p className={k.trong}>Không có sản phẩm thỏa mọi điều kiện đã chọn. Bỏ bớt một điều kiện, hoặc nhắn Zalo để kỹ thuật SKV tư vấn.</p>}
        </div>
      </section>
    </div>
  );
}

