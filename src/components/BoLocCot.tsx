"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { chuoiNhieu, SAP_XEP, type ChipNhieu, type KieuSapXep, type LuaChonNhieu, type NhomNhieu, type ThamSoNhieu } from "@/lib/boLocNhieu";
import type { MoiTruong } from "@/lib/boLocSanPham";
import type { OThongSo } from "@/lib/hoSoLoc";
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
  /** Ô thông số theo loại (src/lib/hoSoLoc.ts): tải điểm ảnh, cổng Ethernet ra, công suất… */
  thongSo: OThongSo[];
  thongSoTron: boolean;
  /** Đang lọc thông số mà kết quả còn loại khác: số theo loại + "Chỉ xem <loại>". */
  ghiChuTT: { theoLoai: { nhan: string; so: number }[]; chiXem: { nhan: string; t: ThamSoNhieu }[] } | null;
  chip: ChipNhieu[];
  soKq: number;
  /** Tiêu đề khối kết quả: tên nhóm đang chọn hoặc "Tất cả sản phẩm". */
  tieuDe: string;
  /** Dải lối tắt (giải pháp) đặt trên hàng tiêu đề/sắp xếp, tách khỏi bộ lọc — do trang truyền vào. */
  loiTat?: ReactNode;
  /** Tiêu đề mặc định ("Tất cả sản phẩm") chỉ để trình đọc màn hình; không chiếm hàng trên lưới. */
  anTieuDe?: boolean;
  /** Hub giải pháp: nằm trong thanh Sắp xếp — cùng hàng khi cột kết quả đủ rộng, tự xuống hàng dưới khi hẹp. */
  hub?: ReactNode;
  children: ReactNode;
};

const GOC = "/san-pham/";
const HANG_DAU = 8;

export function BoLocCot({ t, nhom, hang, moiTruong, buoc, thongSo, thongSoTron, ghiChuTT, chip, soKq, tieuDe, loiTat, anTieuDe, hub, children }: Props) {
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
  const cumTT = [...new Set(thongSo.map((o) => o.hoSo))].map((hoSo) => {
    const o = thongSo.filter((x) => x.hoSo === hoSo);
    return { hoSo, nhanHoSo: o[0].nhanHoSo, o };
  });
  const o_ = (name: string, x: LuaChonNhieu, doi: () => void) => o(name, "checkbox", x, doi);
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
                <input key={`nhom--${!t.nhom}`} type="radio" name="nhom" value="" defaultChecked={!t.nhom} onChange={() => di({ ...t, nhom: null, loai: [], moiTruong: null, buoc: null, tt: {} })} />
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
                    onChange={() => di({ ...t, nhom: n.giaTri, loai: [], moiTruong: null, buoc: null, tt: {} })}
                  />
                  <span>{n.nhan}</span>
                  <em>{dinhDangSo(n.so)}</em>
                </label>
                {n.chon && n.con.length > 1 ? (
                  // 05/12: danh mục con chọn một (radio group). Chọn mục khác thì thay mục đang chọn; bấm lại mục đang chọn (chuột,
                  // Space) thì bỏ chọn, về cả nhóm cha. Phím mũi tên đổi mục như radio thường.
                  <ul className={`${k.ds} ${k.con}`} role="radiogroup" aria-label={`Loại trong ${n.nhan}`}>
                    {n.con.map((c) => {
                      const boChon = () => di({ ...t, loai: [] });
                      return (
                        <li key={c.giaTri}>
                          <label className={`${k.lc} ${c.so || c.chon ? "" : k.tat}`}>
                            {/* Key cố định + checked theo dữ liệu: đổi mục bằng phím mũi tên không dựng lại ô, focus giữ nguyên. */}
                            <input
                              type="radio"
                              name="loai"
                              value={c.giaTri}
                              checked={c.chon}
                              disabled={!c.so && !c.chon}
                              onChange={() => di({ ...t, loai: [c.giaTri] })}
                              onClick={() => c.chon && boChon()}
                              onKeyDown={(e) => {
                                if (e.key === " " && c.chon) {
                                  e.preventDefault();
                                  boChon();
                                }
                              }}
                            />
                            <span>{c.nhan}</span>
                            <em>{dinhDangSo(c.so)}</em>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </fieldset>

        {/* Thông số theo loại (05/12, spec .scratch/bo-loc-thong-minh): ngay dưới Nhóm, trước Hãng. Nhiều loại → mỗi loại một cụm
            thu gọn được; điều kiện của cụm chỉ lọc loại đó (các loại khác vẫn hiện) — nói rõ ngay trên các cụm. */}
        {moiTruong ? radioThuocTinh("moiTruong", "Trong nhà / ngoài trời", moiTruong) : null}
        {buoc ? radioThuocTinh("buoc", "Bước điểm ảnh", buoc) : null}
        {cumTT.length ? (
          <div className={k.cumTT}>
            {cumTT.length > 1 ? <p className={k.phu}>Thông số chỉ lọc loại thiết bị tương ứng; các loại khác vẫn hiển thị.</p> : null}
            {cumTT.map((c) => {
              const dangChon = c.o.some((o) => o.ds.some((x) => x.chon));
              const noiDung = c.o.map((o) => (
                <fieldset key={o.url} className={k.o}>
                  <legend>
                    {o.nhan}
                    {o.ds.some((x) => x.chon) ? <small> · đã chọn {o.ds.filter((x) => x.chon).length}</small> : null}
                  </legend>
                  <ul className={k.ds}>
                    {o.ds.map((x) => o_(o.url, x, () => di({ ...t, tt: { ...t.tt, [o.url]: lap(t.tt[o.url] ?? [], x.giaTri) } })))}
                  </ul>
                  <p className={k.phu}>
                    {o.phu} theo tài liệu hãng.
                    {o.ds.some((x) => x.chon) ? " Sản phẩm thiếu thông số này không nằm trong kết quả." : null}
                  </p>
                </fieldset>
              ));
              return cumTT.length > 1 ? (
                <details key={c.hoSo} className={k.cum} open={dangChon || undefined}>
                  <summary>Thông số {c.nhanHoSo.charAt(0).toLocaleLowerCase("vi") + c.nhanHoSo.slice(1)}</summary>
                  {noiDung}
                </details>
              ) : thongSoTron ? (
                <div key={c.hoSo}>
                  <p className={k.tenCum}>Thông số {c.nhanHoSo.charAt(0).toLocaleLowerCase("vi") + c.nhanHoSo.slice(1)}</p>
                  <p className={k.phu}>Chỉ lọc {c.nhanHoSo.charAt(0).toLocaleLowerCase("vi") + c.nhanHoSo.slice(1)}; các loại khác vẫn hiển thị.</p>
                  {noiDung}
                </div>
              ) : (
                <div key={c.hoSo}>{noiDung}</div>
              );
            })}
          </div>
        ) : null}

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

        {!t.nhom ? <p className={k.goiY}>Chọn một nhóm thiết bị để lọc theo thông số của loại đó (tải điểm ảnh, công suất, bước điểm ảnh…).</p> : null}

        <noscript>
          <button type="submit" className="btn btn-primary">
            Áp dụng
          </button>
        </noscript>
        <div className={k.chanTam}>
          {chip.length ? (
            <button type="button" className={k.xoa} onClick={() => di({ ...t, nhom: null, loai: [], hang: [], moiTruong: null, buoc: null, tt: {} })}>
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
          <h2 id="kq-san-pham" className={anTieuDe ? "sr-only" : k.tieuDe}>
            {tieuDe}
          </h2>
          <p className={k.dem} role="status" aria-live="polite">
            {dangTai ? "Đang cập nhật…" : chip.length ? `${dinhDangSo(soKq)} sản phẩm` : ""}
          </p>
          <label className={k.sapXep}>
            <span>Sắp xếp</span>
            <select key={t.sx} name="sx" form="loc-san-pham" defaultValue={t.sx} onChange={(e) => batDau(() => router.push(GOC + chuoiNhieu({ ...t, sx: e.currentTarget.value as KieuSapXep, trang: 1 }), { scroll: false }))}>
              {/* Sắp xếp theo bước điểm ảnh chỉ có khi nhóm đang xem có dữ liệu bước (ẩn ở đèn, hiệu ứng…) — rà soát 07/12 mục 6. */}
              {SAP_XEP.filter((x) => x.giaTri !== "buoc" || !t.nhom || buoc || t.sx === "buoc").map((x) => (
                <option key={x.giaTri} value={x.giaTri}>
                  {x.nhan}
                </option>
              ))}
            </select>
          </label>
          {hub ? <div className={k.hub}>{hub}</div> : null}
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
                    di({ ...t, nhom: null, loai: [], hang: [], moiTruong: null, buoc: null, tt: {} });
                  }}
                >
                  Xóa bộ lọc
                </a>
              </li>
            </ul>
          ) : null}
        </div>
        {ghiChuTT ? (
          <p className={k.ghiChuTT}>
            Thông số chỉ lọc loại tương ứng: {ghiChuTT.theoLoai.map((x) => `${x.nhan} ${dinhDangSo(x.so)}`).join(" · ")}.
            {ghiChuTT.chiXem.map((c) => (
              <a
                key={c.nhan}
                href={GOC + chuoiNhieu(c.t)}
                onClick={(e) => {
                  e.preventDefault();
                  di(c.t);
                }}
              >
                Chỉ xem {c.nhan.charAt(0).toLocaleLowerCase("vi") + c.nhan.slice(1)}
              </a>
            ))}
          </p>
        ) : null}
        {loiTat ? <div className={k.loiTat}>{loiTat}</div> : null}
        <div className={k.luoi} aria-busy={dangTai || undefined}>
          {soKq ? children : <p className={k.trong}>Không có sản phẩm thỏa mọi điều kiện đã chọn. Bỏ bớt một điều kiện, hoặc nhắn Zalo để kỹ thuật SKV tư vấn.</p>}
        </div>
      </section>
    </div>
  );
}

