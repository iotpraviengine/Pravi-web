"use client";

import { tenHangHienThi } from "@/components/tenHangHienThi";
import { useRouter } from "next/navigation";
import { useEffect, useTransition, type ReactNode } from "react";

import { chuoiLoc, coLoc, doiTruong, THAM_SO_LOC, type ThamSoLoc, type TruongLoc } from "@/lib/boLocSanPham";
import { dinhDangSo } from "@/lib/dinhDangSo";
import type { OThongSo } from "@/lib/hoSoLoc";

/**
 * Bộ lọc trang nhóm sản phẩm theo mẫu g2-nhom-san-pham.html: khối `.cong-cu` gồm ô tìm (`label.tim-sp`), các hàng viên chọn
 * (`.hang-loc > .nhan-loc + .loc`) và dòng đếm `p.dem`. Máy chủ tính mọi thứ (src/lib/boLocSanPham.ts); thành phần này chỉ đổi URL
 * khi khách bấm viên (router.push; viên là liên kết thật nên chạy cả khi tắt JavaScript, Quay lại/Tiến tới dùng được) và làm mờ
 * lưới khi đang tải. Ô tìm gửi tới trang tìm kiếm của web (/tim-kiem/?q=). Dùng cho trang nhóm loại thiết bị (/bo-xu-ly-…/).
 */
type Props = {
  /** Đường dẫn trang nhóm. */
  goc: string;
  t: ThamSoLoc;
  /** Trường lọc còn hiệu lực (hãng, trong nhà/ngoài trời, bước điểm ảnh): mỗi trường một hàng viên. */
  truong: TruongLoc[];
  boDi: string[];
  /** Hàng "Loại": Tất cả + các nhóm con (liên kết sang trang nhóm con). */
  loai: { id: number; ten: string; href: string; so: number; dang: boolean }[];
  /** Ô thông số theo loại (05/12): mỗi ô một hàng viên. */
  thongSo: OThongSo[];
  sapXep: { giaTri: string; nhan: string }[];
  dem: { kq: number; tong: number; trang: number; soTrang: number };
  children?: ReactNode;
};

export function BoLocSanPham({ goc, t, truong, boDi, loai, thongSo, sapXep, dem, children }: Props) {
  const router = useRouter();
  const [dangTai, batDau] = useTransition();
  const loc = coLoc(t);
  const di = (moi: ThamSoLoc) => batDau(() => router.push(goc + chuoiLoc(moi), { scroll: false }));
  const bam = (moi: ThamSoLoc) => (e: React.MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    di(moi);
  };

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

  const rong: ThamSoLoc = { nhom: null, hang: null, moiTruong: null, buoc: null, trang: 1, ...(t.sx ? { sx: t.sx } : {}) };
  const hangVien = (ds: { nhan: string; chon: boolean; href: string; onClick: (e: React.MouseEvent) => void; tat?: boolean; ghi?: string }[]) => (
    <div className="loc" role="group">
      {ds.map((x) => (
        <a key={x.nhan} href={x.href} aria-current={x.chon ? "page" : undefined} aria-disabled={x.tat || undefined} title={x.ghi} onClick={x.onClick}>
          {tenHangHienThi(x.nhan)}
        </a>
      ))}
    </div>
  );

  return (
    <>
      <div className="cong-cu" data-hien="" data-dang-tai={dangTai || undefined}>
        <form className="tim-form" action="/tim-kiem/" method="get" role="search">
          <label className="tim-sp">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <input type="search" name="q" placeholder="Tìm theo tên hoặc mã" aria-label="Tìm sản phẩm theo tên hoặc mã" autoComplete="off" />
          </label>
        </form>
        {loai.length > 2 ? (
          <div className="hang-loc">
            <span className="nhan-loc">Loại</span>
            {hangVien(loai.map((x) => ({ nhan: x.ten, chon: x.dang, href: x.href, onClick: () => {} })))}
          </div>
        ) : null}
        {thongSo.map((o) => {
          const dang = t.tt?.[o.url]?.[0] ?? "";
          const thanh = (v: string): ThamSoLoc => ({ ...t, tt: { ...(t.tt ?? {}), [o.url]: v ? [v] : [] }, trang: 1 });
          return (
            <div className="hang-loc" key={o.url}>
              <span className="nhan-loc">{o.nhan}</span>
              {hangVien([
                { nhan: "Tất cả", chon: !dang, href: goc + chuoiLoc(thanh("")), onClick: bam(thanh("")) },
                ...o.ds.map((x) => ({ nhan: x.nhan, chon: x.giaTri === dang, href: goc + chuoiLoc(thanh(x.giaTri)), onClick: bam(thanh(x.giaTri)), tat: !x.so && !x.chon, ghi: `${dinhDangSo(x.so)} sản phẩm` })),
              ])}
            </div>
          );
        })}
        {truong.map((f) => (
          <div className="hang-loc" key={f.khoa}>
            <span className="nhan-loc">{f.nhan}</span>
            {hangVien([
              { nhan: "Tất cả", chon: !f.giaTri, href: goc + chuoiLoc(doiTruong(t, f, "")), onClick: bam(doiTruong(t, f, "")) },
              ...f.ds.map((x) => ({ nhan: x.nhan, chon: x.giaTri === f.giaTri, href: goc + chuoiLoc(doiTruong(t, f, x.giaTri)), onClick: bam(doiTruong(t, f, x.giaTri)), ghi: `${dinhDangSo(x.so)} sản phẩm${x.boBot ? ", bỏ bớt điều kiện khác" : ""}` })),
            ])}
          </div>
        ))}
        {sapXep.length > 1 ? (
          <div className="hang-loc">
            <label className="nhan-loc" htmlFor="loc-sx">
              Sắp xếp
            </label>
            <select
              key={`sx:${t.sx ?? ""}`}
              id="loc-sx"
              className="sx-nhom"
              defaultValue={t.sx ?? ""}
              onChange={(e) => {
                const v = e.currentTarget.value;
                di({ ...t, sx: v === "ten" || v === "buoc" ? v : undefined, trang: 1 });
              }}
            >
              {sapXep.map((x) => (
                <option key={x.giaTri} value={x.giaTri}>
                  {x.nhan}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <p className="dem" role="status" aria-live="polite">
          {dangTai ? (
            "Đang cập nhật…"
          ) : dem.tong ? (
            <>
              <b>{dinhDangSo(dem.kq)}</b>
              {loc ? ` / ${dinhDangSo(dem.tong)}` : ""} sản phẩm{dem.soTrang > 1 ? ` · trang ${dem.trang}/${dem.soTrang}` : ""}
              {loc ? (
                <>
                  {" · "}
                  <a className="xoa-loc" href={goc + chuoiLoc(rong)} onClick={bam(rong)}>
                    Xóa bộ lọc
                  </a>
                </>
              ) : null}
            </>
          ) : (
            "Chưa có sản phẩm đang bán"
          )}
        </p>
        {boDi.length && !dangTai ? <p className="dem">Đã bỏ {boDi.join(", ")} vì không còn sản phẩm phù hợp với các điều kiện khác.</p> : null}
      </div>
      <div aria-busy={dangTai || undefined} data-dang-tai={dangTai || undefined}>
        {children}
      </div>
    </>
  );
}
