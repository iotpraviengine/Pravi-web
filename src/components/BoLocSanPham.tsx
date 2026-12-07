"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";

import { chuoiLoc, coLoc, doiTruong, THAM_SO_LOC, type ChipLoc, type ThamSoLoc, type TruongLoc } from "@/lib/boLocSanPham";
import { dinhDangSo } from "@/lib/dinhDangSo";
import type { OThongSo } from "@/lib/hoSoLoc";

import k from "./BoLocSanPham.module.css";

/**
 * Bộ lọc sản phẩm (T079, làm lại 23/11) — dùng chung cho /san-pham/ và trang nhóm. Máy chủ tính mọi thứ (src/lib/boLocSanPham.ts):
 * ô nào hiện, lựa chọn nào còn sản phẩm, số đếm, chip, kết quả. Thành phần này chỉ đổi URL (router.push, mỗi lần đổi là một
 * bước lịch sử — Quay lại/Tiến tới dùng được), hiện trạng thái đang tải và gói danh sách kết quả (`children`).
 * Điện thoại: nút "Bộ lọc" mở tấm lọc gọn, chân tấm có "Xem N kết quả". Không có JavaScript: form GET thường, nút "Áp dụng".
 */
type Props = {
  /** Đường dẫn trang (/san-pham/ hoặc đường dẫn nhóm). */
  goc: string;
  t: ThamSoLoc;
  truong: TruongLoc[];
  chip: ChipLoc[];
  soKq: number;
  boDi: string[];
  /** Thêm vào sau số kết quả, ví dụ "trang 1/2". */
  phu?: string;
  /** Trang hãng (27/11): một hàng gọn trên máy tính (không dải nền, ô chọn hẹp), điện thoại như cũ. */
  gon?: boolean;
  /**
   * Trang nhóm sản phẩm (03/12): một thanh "106 sản phẩm ····· [Hãng ▾] [Sắp xếp ▾]" — không dải nền, không tiêu đề "Lọc sản
   * phẩm". Điện thoại: các ô xuống hàng ngay dưới số; chỉ gom vào nút "Bộ lọc" khi có hơn hai ô lọc.
   */
  thanh?: { dem: string; sapXep: { giaTri: string; nhan: string }[]; thongSo?: OThongSo[] };
  children?: ReactNode;
};

const khongDangKy = () => () => {};
const RONG: ThamSoLoc = { nhom: null, hang: null, moiTruong: null, buoc: null, trang: 1 };

export function BoLocSanPham({ goc, t, truong, chip, soKq, boDi, phu, gon, thanh, children }: Props) {
  const router = useRouter();
  const [dangTai, batDau] = useTransition();
  const [moTam, datMoTam] = useState(false);
  // Đã chạy JavaScript (false khi dựng trên máy chủ): điện thoại mới gói các ô vào tấm lọc.
  const daSan = useSyncExternalStore(khongDangKy, () => true, () => false);
  const nutMo = useRef<HTMLButtonElement>(null);
  const nutDong = useRef<HTMLButtonElement>(null);
  const idTam = useId();
  const loc = coLoc(t);
  // Thanh trang nhóm: tối đa 3 ô thông số + Hãng + Sắp xếp — để ngay trên trang (lưới 2 cột trên điện thoại), không tấm lọc.
  const coTam = !thanh;
  // "Xóa bộ lọc" giữ cách xếp đang chọn (xếp không phải điều kiện lọc).
  const rong: ThamSoLoc = { ...RONG, ...(t.sx ? { sx: t.sx } : {}) };

  // Thông báo "đã bỏ điều kiện": giữ qua lần thay URL chuẩn (bản dựng sau không còn gì để bỏ), xóa khi khách đổi tiếp.
  const [baoBo, datBaoBo] = useState(boDi);
  const [boDiTruoc, datBoDiTruoc] = useState(boDi);
  if (boDi !== boDiTruoc) {
    datBoDiTruoc(boDi);
    if (boDi.length) datBaoBo(boDi);
  }
  const di = (moi: ThamSoLoc) => {
    datBaoBo([]);
    batDau(() => router.push(goc + chuoiLoc(moi), { scroll: false }));
  };
  const dong = useCallback(() => {
    datMoTam(false);
    nutMo.current?.focus();
  }, []);

  // Khách đổi ô TRƯỚC khi JavaScript chạy xong (máy chậm): onChange chưa gắn — áp lần đổi đó ngay khi trang sẵn sàng.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    for (const f of truong) {
      const o = form.current?.querySelector<HTMLSelectElement>(`#loc-${f.khoa}`);
      if (o && o.value !== (o.dataset.giaTri ?? "")) {
        di(doiTruong(t, f, o.value));
        break;
      }
    }
    // Chỉ một lần sau khi gắn; các lần sau onChange lo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // URL chuẩn: máy chủ đã bỏ điều kiện lạ / không còn khớp → thay URL (không thêm bước lịch sử), giữ tham số khác.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const chuan = new URLSearchParams(chuoiLoc(t));
    const lech = [...THAM_SO_LOC, "sx" as const, "trang" as const].some((x) => (p.get(x) ?? "") !== (chuan.get(x) ?? "") || p.getAll(x).length > 1);
    if (!lech) return;
    for (const x of [...THAM_SO_LOC, "sx", "trang"]) p.delete(x);
    for (const [a, b] of chuan) p.set(a, b);
    const s = p.toString();
    router.replace(goc + (s ? `?${s}` : ""), { scroll: false });
  }, [t, goc, router]);

  // Tấm lọc trên điện thoại: Esc đóng, khóa cuộn trang, trả tiêu điểm về nút mở.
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

  const trangThai = dangTai
    ? "Đang cập nhật kết quả…"
    : loc
      ? soKq
        ? `${dinhDangSo(soKq)} sản phẩm phù hợp${phu ? ` · ${phu}` : ""}.`
        : "Không có sản phẩm thỏa cả các điều kiện đã chọn."
      : "";

  const chipNoi = (c: ChipLoc) => (
    <li key={c.khoa}>
      <a
        className={k.chip}
        href={goc + chuoiLoc(c.t)}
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
  );

  return (
    <div className={k.vung} data-dang-tai={dangTai || undefined}>
      <form
        ref={form}
        className={`${k.form} ${daSan && coTam ? k.daSan : ""} ${gon ? k.gon : ""} ${thanh ? k.thanh : ""}`}
        action={goc}
        method="get"
        aria-labelledby={`${idTam}-tieu-de`}
        onSubmit={(e) => {
          e.preventDefault();
          dong();
        }}
      >
        {thanh ? <p className={k.dem}>{dangTai ? "Đang cập nhật…" : thanh.dem}</p> : null}
        <div className={k.dauDong}>
          <h2 id={`${idTam}-tieu-de`} className={k.tieuDe}>
            Lọc sản phẩm
          </h2>
          <button ref={nutMo} type="button" className={k.nutMo} aria-expanded={moTam} aria-controls={`${idTam}-tam`} onClick={() => datMoTam(true)}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 5h14M6 10h8M8.5 15h3" />
            </svg>
            Bộ lọc{chip.length ? ` (${chip.length})` : ""}
          </button>
        </div>
        {moTam ? <div className={k.nen} aria-hidden="true" onClick={dong} /> : null}
        <div
          id={`${idTam}-tam`}
          className={`${k.tam} ${moTam ? k.tamMo : ""}`}
          role={moTam ? "dialog" : undefined}
          aria-modal={moTam || undefined}
          aria-labelledby={moTam ? `${idTam}-tieu-de-tam` : undefined}
        >
          <div className={k.dauTam}>
            <p id={`${idTam}-tieu-de-tam`} className={k.tenTam}>
              Bộ lọc
            </p>
            <button ref={nutDong} type="button" className={k.nutDong} onClick={dong} aria-label="Đóng bộ lọc">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
          <div className={k.cacO}>
            {/* Thông số theo loại (05/12): trước Hãng; mỗi ô một khoảng (ở /san-pham/ chọn được nhiều). */}
            {thanh?.thongSo?.map((o) => {
              const dang = t.tt?.[o.url]?.[0] ?? "";
              const idO = `loc-${o.url.replace(/\./g, "-")}`;
              return (
                <div key={o.url} className={k.o}>
                  <label htmlFor={idO}>{o.nhan}</label>
                  <select
                    key={`${o.url}:${dang}`}
                    id={idO}
                    name={o.url}
                    defaultValue={dang}
                    aria-describedby={`${idO}-phu`}
                    onChange={(e) => {
                      const v = e.currentTarget.value;
                      di({ ...t, tt: { ...(t.tt ?? {}), [o.url]: v ? [v] : [] }, trang: 1 });
                    }}
                  >
                    <option value="">{o.nhan}: tất cả</option>
                    {o.ds.map((x) => (
                      // Lựa chọn (0) không bấm được, trừ lựa chọn đang chọn (để còn thấy và bỏ) — rà soát 07/12 mục 6.
                      <option key={x.giaTri} value={x.giaTri} disabled={!x.so && !x.chon}>
                        {x.nhan} ({dinhDangSo(x.so)})
                      </option>
                    ))}
                  </select>
                  <p id={`${idO}-phu`} className={k.phu}>
                    {o.phu}
                  </p>
                </div>
              );
            })}
            {truong.map((f) => {
              const idO = `loc-${f.khoa}`;
              return (
                <div key={f.khoa} className={k.o}>
                  <label htmlFor={idO}>{f.nhan}</label>
                  <select
                    // Đổi key khi máy chủ trả giá trị mới: ô về đúng giá trị đã làm sạch (ví dụ Loại rơi khi đổi nhóm).
                    key={`${f.khoa}:${f.giaTri ?? ""}`}
                    id={idO}
                    name={f.ten}
                    defaultValue={f.giaTri ?? ""}
                    data-gia-tri={f.giaTri ?? ""}
                    aria-describedby={f.phu ? `${idO}-phu` : undefined}
                    onChange={(e) => di(doiTruong(t, f, e.currentTarget.value))}
                  >
                    <option value="">{gon || thanh ? `${f.nhan}: tất cả` : f.tatCa}</option>
                    {f.ds.map((x) => (
                      <option key={x.giaTri} value={x.giaTri}>
                        {x.nhan} ({dinhDangSo(x.so)}{x.boBot ? ", bỏ bớt điều kiện khác" : ""})
                      </option>
                    ))}
                  </select>
                  {f.phu ? (
                    <p id={`${idO}-phu`} className={k.phu}>
                      {f.phu}
                    </p>
                  ) : null}
                </div>
              );
            })}
            {thanh ? (
              <div className={k.o}>
                <label htmlFor="loc-sx">Sắp xếp</label>
                <select
                  key={`sx:${t.sx ?? ""}`}
                  id="loc-sx"
                  name="sx"
                  defaultValue={t.sx ?? ""}
                  onChange={(e) => {
                    const v = e.currentTarget.value;
                    di({ ...t, sx: v === "ten" || v === "buoc" ? v : undefined, trang: 1 });
                  }}
                >
                  {thanh.sapXep.map((x) => (
                    <option key={x.giaTri} value={x.giaTri}>
                      Sắp xếp: {x.nhan.charAt(0).toLocaleLowerCase("vi") + x.nhan.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <noscript>
              <button type="submit" className="btn btn-primary">
                Áp dụng
              </button>
            </noscript>
          </div>
          <div className={k.chanTam}>
            {chip.length ? (
              <button type="button" className={k.nutXoaTam} onClick={() => di(rong)}>
                Xóa bộ lọc
              </button>
            ) : null}
            <button type="button" className="btn btn-primary" onClick={dong} disabled={dangTai}>
              {dangTai ? "Đang cập nhật…" : `Xem ${dinhDangSo(soKq)} kết quả`}
            </button>
          </div>
        </div>
        {chip.length ? (
          <ul className={k.dangLoc} aria-label="Điều kiện đang lọc">
            {/* Trang hãng một ô: ô chọn đã cho biết đang lọc gì — không lặp tên trong thẻ, chỉ còn "Xóa bộ lọc" (rà 28/11). */}
            {(gon || thanh) && truong.length + (thanh?.thongSo?.length ?? 0) <= 1 ? null : chip.map(chipNoi)}
            <li>
              <a
                className={k.xoa}
                href={goc + chuoiLoc(rong)}
                onClick={(e) => {
                  e.preventDefault();
                  di(rong);
                }}
              >
                Xóa bộ lọc
              </a>
            </li>
          </ul>
        ) : null}
        <p className={`${k.trangThai} ${thanh && baoBo.length && !dangTai ? k.hienBo : ""}`} role="status" aria-live="polite">
          {trangThai}
          {!dangTai && baoBo.length ? <span className={k.boDi}> Đã bỏ {baoBo.join(", ")} vì không còn sản phẩm phù hợp với các điều kiện khác.</span> : null}
        </p>
        {loc && !soKq && !dangTai && chip.length ? (
          <p className={k.goiY}>
            Thử{" "}
            <a
              href={goc + chuoiLoc(chip[chip.length - 1].t)}
              onClick={(e) => {
                e.preventDefault();
                di(chip[chip.length - 1].t);
              }}
            >
              bỏ điều kiện “{chip[chip.length - 1].nhan}”
            </a>{" "}
            hoặc gọi hotline để kỹ thuật SKV tư vấn.
          </p>
        ) : null}
      </form>
      {children !== undefined ? (
        <div className={k.ketQua} aria-busy={dangTai || undefined}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
