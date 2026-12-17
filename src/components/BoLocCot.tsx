"use client";

import { tenHangHienThi } from "@/components/tenHangHienThi";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { chuoiNhieu, SAP_XEP, type ChipNhieu, type KieuSapXep, type LuaChonNhieu, type NhomNhieu, type ThamSoNhieu } from "@/lib/boLocNhieu";
import type { MoiTruong } from "@/lib/boLocSanPham";
import type { OThongSo } from "@/lib/hoSoLoc";
import { dinhDangSo } from "@/lib/dinhDangSo";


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
  /** Dải lối tắt giải pháp (nav.gp-nhanh) do trang dựng, đặt ngay dưới thanh kết quả. */
  loiTat?: ReactNode;
  /** Phân trang (nav.trang-so) do trang dựng, đặt dưới lưới. */
  phanTrang?: ReactNode;
  /** Liên kết Zalo cho khung "không có sản phẩm". */
  zaloUrl: string;
  /** Các thẻ sản phẩm của trang hiện tại. */
  children: ReactNode;
};

const GOC = "/san-pham/";
const HANG_DAU = 8;

/**
 * Markup đúng mẫu g2-san-pham.html: `.hai-cot > form.bo-loc#bo-loc + .cot-kq`, ô chọn là `label.chon`, nút "Xem thêm N hãng"
 * `.xem-them`, `.thanh-kq` (`.mo-loc`, `p.dem`, `label.sx`), lưới `.luoi-sp-moi#ds`, khung rỗng `.trong-sp`. Mọi kiểu nằm trong
 * src/app/(site)/g2/trang-san-pham.css. Phần thêm cho bản thật: nhóm con (`.chon.con`), thông số theo loại, dòng "Đang lọc".
 */
export function BoLocCot({ t, nhom, hang, moiTruong, buoc, thongSo, thongSoTron, ghiChuTT, chip, soKq, loiTat, phanTrang, zaloUrl, children }: Props) {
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

  // Tấm lọc điện thoại: Esc đóng, khóa cuộn trang (html.khoa-cuon của mẫu), trả tiêu điểm về nút mở.
  useEffect(() => {
    if (!moTam) return;
    nutDong.current?.focus();
    document.documentElement.classList.add("khoa-cuon");
    const phim = (e: KeyboardEvent) => e.key === "Escape" && dong();
    window.addEventListener("keydown", phim);
    return () => {
      document.documentElement.classList.remove("khoa-cuon");
      window.removeEventListener("keydown", phim);
    };
  }, [moTam, dong]);

  const cumTT = [...new Set(thongSo.map((o) => o.hoSo))].map((hoSo) => {
    const o = thongSo.filter((x) => x.hoSo === hoSo);
    return { hoSo, nhanHoSo: o[0].nhanHoSo, o };
  });
  const thuong = (v: string) => v.charAt(0).toLocaleLowerCase("vi") + v.slice(1);
  // Một ô chọn (label.chon): radio hoặc checkbox thật trong form GET; hết sản phẩm thì mờ (.tat) và không bấm được.
  const o = (name: string, type: "checkbox" | "radio", x: LuaChonNhieu, doi: () => void, lop = "", an = false) => (
    <label key={x.giaTri} className={`chon${lop ? ` ${lop}` : ""}${x.so || x.chon ? "" : " tat"}`} hidden={an || undefined}>
      <input key={`${name}-${x.giaTri}-${x.chon}`} type={type} name={name} value={x.giaTri} defaultChecked={x.chon} disabled={!x.so && !x.chon} onChange={doi} />
      <span>{tenHangHienThi(x.nhan)}</span>
      <em>{dinhDangSo(x.so)}</em>
    </label>
  );
  const radioThuocTinh = (name: "moiTruong" | "buoc", nhan: string, khoi: { ds: LuaChonNhieu[]; phu: string }) => (
    <fieldset>
      <legend>{nhan}</legend>
      <label className="chon">
        <input key={`${name}--${!t[name]}`} type="radio" name={name} value="" defaultChecked={!t[name]} onChange={() => di({ ...t, [name]: null })} />
        <span>Tất cả</span>
      </label>
      {khoi.ds.map((x) => o(name, "radio", x, () => di({ ...t, [name]: x.giaTri as MoiTruong })))}
      <p className="goi-y">{khoi.phu}</p>
    </fieldset>
  );

  return (
    <div className="hai-cot" data-dang-tai={dangTai || undefined}>
      <form
        id="bo-loc"
        className={`bo-loc${moTam ? " mo" : ""}`}
        action={GOC}
        method="get"
        aria-label="Bộ lọc"
        role={moTam ? "dialog" : undefined}
        aria-modal={moTam || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          dong();
        }}
      >
        <div className="dau-tam">
          <b>Bộ lọc</b>
          <button ref={nutDong} type="button" className="dong-loc" onClick={dong} aria-label="Đóng bộ lọc">
            ×
          </button>
        </div>

        <fieldset>
          <legend>Nhóm thiết bị</legend>
          <label className="chon">
            <input key={`nhom--${!t.nhom}`} type="radio" name="nhom" value="" defaultChecked={!t.nhom} onChange={() => di({ ...t, nhom: null, loai: [], moiTruong: null, buoc: null, tt: {} })} />
            <span>Tất cả</span>
          </label>
          {nhom.map((n) => (
            <Fragment key={n.giaTri}>
              <label className={`chon${n.so || n.chon ? "" : " tat"}`}>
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
                <div className="con-nhom" role="radiogroup" aria-label={`Loại trong ${n.nhan}`}>
                  {n.con.map((c) => {
                    const boChon = () => di({ ...t, loai: [] });
                    return (
                      <label key={c.giaTri} className={`chon con${c.so || c.chon ? "" : " tat"}`}>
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
                    );
                  })}
                </div>
              ) : null}
            </Fragment>
          ))}
        </fieldset>

        {/* Thông số theo loại (05/12, spec .scratch/bo-loc-thong-minh): ngay dưới Nhóm, trước Hãng. Nhiều loại → mỗi loại một cụm
            thu gọn được; điều kiện của cụm chỉ lọc loại đó (các loại khác vẫn hiện) — nói rõ ngay trên các cụm. */}
        {moiTruong ? radioThuocTinh("moiTruong", "Trong nhà / ngoài trời", moiTruong) : null}
        {buoc ? radioThuocTinh("buoc", "Bước điểm ảnh", buoc) : null}
        {cumTT.length ? (
          <div className="cum-tt">
            {cumTT.length > 1 ? <p className="goi-y">Thông số chỉ lọc loại thiết bị tương ứng; các loại khác vẫn hiển thị.</p> : null}
            {cumTT.map((c) => {
              const dangChon = c.o.some((x) => x.ds.some((y) => y.chon));
              const noiDung = c.o.map((x) => (
                <fieldset key={x.url}>
                  <legend>
                    {x.nhan}
                    {x.ds.some((y) => y.chon) ? <small> · đã chọn {x.ds.filter((y) => y.chon).length}</small> : null}
                  </legend>
                  {x.ds.map((y) => o(x.url, "checkbox", y, () => di({ ...t, tt: { ...t.tt, [x.url]: lap(t.tt[x.url] ?? [], y.giaTri) } })))}
                  <p className="goi-y">
                    {x.phu} theo tài liệu hãng.
                    {x.ds.some((y) => y.chon) ? " Sản phẩm thiếu thông số này không nằm trong kết quả." : null}
                  </p>
                </fieldset>
              ));
              return cumTT.length > 1 ? (
                <details key={c.hoSo} className="cum" open={dangChon || undefined}>
                  <summary>Thông số {thuong(c.nhanHoSo)}</summary>
                  {noiDung}
                </details>
              ) : thongSoTron ? (
                <div key={c.hoSo}>
                  <p className="ten-cum">Thông số {thuong(c.nhanHoSo)}</p>
                  <p className="goi-y">Chỉ lọc {thuong(c.nhanHoSo)}; các loại khác vẫn hiển thị.</p>
                  {noiDung}
                </div>
              ) : (
                <div key={c.hoSo}>{noiDung}</div>
              );
            })}
          </div>
        ) : null}

        {hang.length ? (
          <fieldset>
            <legend>
              Hãng{t.hang.length ? <small> · đã chọn {t.hang.length}</small> : null}
            </legend>
            {hang.map((h, i) => o("hang", "checkbox", h, () => di({ ...t, hang: lap(t.hang, h.giaTri) }), i < HANG_DAU || h.chon ? "" : "them", i >= HANG_DAU && !h.chon && !moHang))}
            {hang.length > HANG_DAU ? (
              <button type="button" className="xem-them" aria-expanded={moHang} onClick={() => datMoHang(!moHang)}>
                {moHang ? "Thu gọn" : `Xem thêm ${hang.length - HANG_DAU} hãng`}
              </button>
            ) : null}
          </fieldset>
        ) : null}

        {!t.nhom ? <p className="goi-y">Chọn một nhóm thiết bị để lọc theo thông số của loại đó (tải điểm ảnh, công suất, bước điểm ảnh…).</p> : null}

        <noscript>
          <button type="submit" className="nut-vien">
            Áp dụng
          </button>
        </noscript>
        <div className="chan-tam">
          <button type="button" className="xem-kq" onClick={dong} disabled={dangTai}>
            {dangTai ? "Đang cập nhật…" : `Xem ${dinhDangSo(soKq)} kết quả`}
          </button>
        </div>
      </form>

      <div className="cot-kq">
        {/* Astra D06 (14/12): ô tìm theo tên / mã ngay trên lưới (515 sản phẩm), gửi tới /tim-kiem/ như ô ở trang nhóm. */}
        <form className="tim-form" action="/tim-kiem/" method="get" role="search">
          <label className="tim-sp">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <input type="search" name="q" placeholder="Tìm tên hoặc mã, ví dụ P20, VX1000" aria-label="Tìm sản phẩm theo tên hoặc mã" autoComplete="off" />
          </label>
        </form>
        <div className="thanh-kq">
          <button ref={nutMo} type="button" className="mo-loc" aria-controls="bo-loc" aria-expanded={moTam} onClick={() => datMoTam(true)}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 5h14M6 10h8M8.5 15h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            Bộ lọc<span className="so-loc">{chip.length ? ` (${chip.length})` : ""}</span>
          </button>
          <p className="dem" aria-live="polite">
            {dangTai ? (
              "Đang cập nhật…"
            ) : (
              <>
                <b id="dem-sp">{dinhDangSo(soKq)}</b> sản phẩm
              </>
            )}
          </p>
          <label className="sx">
            Sắp xếp{" "}
            <select key={t.sx} id="sx" name="sx" form="bo-loc" defaultValue={t.sx} onChange={(e) => batDau(() => router.push(GOC + chuoiNhieu({ ...t, sx: e.currentTarget.value as KieuSapXep, trang: 1 }), { scroll: false }))}>
              {/* Sắp xếp theo bước điểm ảnh chỉ có khi nhóm đang xem có dữ liệu bước (ẩn ở đèn, hiệu ứng…) — rà soát 07/12 mục 6. */}
              {SAP_XEP.filter((x) => x.giaTri !== "buoc" || !t.nhom || buoc || t.sx === "buoc").map((x) => (
                <option key={x.giaTri} value={x.giaTri === "mac-dinh" ? "mac-dinh" : x.giaTri}>
                  {x.nhan}
                </option>
              ))}
            </select>
          </label>
        </div>
        {chip.length ? (
          <nav className="gp-nhanh dang-loc" aria-label="Điều kiện đang lọc">
            <span>Đang lọc:</span>
            {chip.map((c) => (
              <a
                key={`${c.khoa}-${c.nhan}`}
                href={GOC + chuoiNhieu(c.t)}
                aria-label={`Bỏ điều kiện ${c.nhan}`}
                onClick={(e) => {
                  e.preventDefault();
                  di(c.t);
                }}
              >
                {tenHangHienThi(c.nhan)} ×
              </a>
            ))}
            <a
              className="them-gp"
              href={GOC + chuoiNhieu({ sx: t.sx })}
              onClick={(e) => {
                e.preventDefault();
                di({ ...t, nhom: null, loai: [], hang: [], moiTruong: null, buoc: null, tt: {} });
              }}
            >
              Xóa bộ lọc
            </a>
          </nav>
        ) : null}
        {ghiChuTT ? (
          <p className="goi-y ghi-chu-tt">
            Thông số chỉ lọc loại tương ứng: {ghiChuTT.theoLoai.map((x) => `${x.nhan} ${dinhDangSo(x.so)}`).join(" · ")}.{" "}
            {ghiChuTT.chiXem.map((c) => (
              <a
                key={c.nhan}
                href={GOC + chuoiNhieu(c.t)}
                onClick={(e) => {
                  e.preventDefault();
                  di(c.t);
                }}
              >
                Chỉ xem {thuong(c.nhan)}
              </a>
            ))}
          </p>
        ) : null}
        {loiTat}
        <div className="luoi-sp-moi" id="ds" aria-busy={dangTai || undefined}>
          {soKq ? children : null}
        </div>
        {soKq ? null : (
          <div className="trong-sp">
            <p className="t">Không có sản phẩm thỏa mọi điều kiện đã chọn</p>
            <p>Bỏ bớt một điều kiện, hoặc nhắn Zalo để kỹ thuật SKV kiểm tra hàng theo hãng và nhóm bạn cần.</p>
            <a className="nut-zalo" href={zaloUrl}>
              <span className="cham-zalo" aria-hidden="true">
                Zalo
              </span>
              Nhắn Zalo hỏi hàng
            </a>
          </div>
        )}
        {phanTrang}
      </div>
    </div>
  );
}
