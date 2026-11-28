"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";

import { chuanHoaSoDienThoai, docDienTich, KHI_NAO_CAN, LOAI_CONG_TRINH, LOI_DIEN_TICH, LOI_SO_DIEN_THOAI, MOI_TRUONG } from "@/lib/kiemSoDienThoai";

import s from "./FormBaoGia.module.css";

/**
 * Form báo giá (T056) — contracts/bao-gia-api.md.
 * - Không JavaScript: `method="post"` tới /api/bao-gia → 303 trang đã nhận, hoặc trang form 422 có lỗi cạnh ô.
 * - Có JavaScript: kiểm ngay, gửi JSON, lỗi tiếng Việt cạnh từng ô + tóm tắt lỗi đầu form, thông báo qua `aria-live`.
 */
const TEN_O: Record<string, string> = {
  soDienThoai: "Số điện thoại hoặc Zalo",
  dienTich: "Diện tích màn",
  loaiCongTrinh: "Loại công trình",
  khiNaoCan: "Khi nào cần",
  hoTen: "Họ tên",
  moTa: "Mô tả nhu cầu",
  sanPham: "Model",
  soLuong: "Số lượng",
  moiTruong: "Môi trường lắp",
  khuVuc: "Khu vực",
  emailKhach: "Email",
};

/**
 * Ngữ cảnh trang /bao-gia/ (T113, sườn "một form, hai ngữ cảnh"): thiết bị → model + số lượng; công trình → loại, diện tích,
 * môi trường, khu vực, tiến độ. Bố cục theo form luxwave.vn (sếp chốt 21/11): họ tên + số điện thoại bắt buộc; nhu cầu,
 * thông tin dự án và email không bắt buộc (gập lại). Trang Liên hệ dùng cùng form (không ngữ cảnh → nhóm công trình).
 */
const khongTheoDoi = () => () => {};

export type NguCanhBaoGia = { loai: "thiet-bi"; model: string } | { loai: "cong-trinh" };

export function FormBaoGia({ trangGui, hotline, nguCanh }: { trangGui: string; hotline: string; nguCanh?: NguCanhBaoGia }) {
  const [loi, setLoi] = useState<Record<string, string>>({});
  // Chưa có JavaScript (HTML từ máy chủ): để trình duyệt tự kiểm `required`. Đã chạy JS: tắt để hiện lỗi tiếng Việt của form (Codex P6-05).
  const coJs = useSyncExternalStore(khongTheoDoi, () => true, () => false);
  const [loiChung, setLoiChung] = useState("");
  const [xong, setXong] = useState("");
  const [dangGui, setDangGui] = useState(false);
  const tomTat = useRef<HTMLDivElement>(null);

  async function gui(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const duLieu = Object.fromEntries([...f.entries()].map(([k, v]) => [k, String(v)]));
    const l: Record<string, string> = {};
    if (!chuanHoaSoDienThoai(duLieu.soDienThoai)) l.soDienThoai = LOI_SO_DIEN_THOAI;
    if (docDienTich(duLieu.dienTich) === undefined) l.dienTich = LOI_DIEN_TICH;
    // Form kiểu luxwave.vn (sếp chốt 21/11): họ tên + số điện thoại bắt buộc; nhu cầu, thông tin dự án, email không bắt buộc.
    if (!(duLieu.hoTen ?? "").trim()) l.hoTen = "Nhập họ tên để kỹ thuật SKV xưng hô khi gọi lại.";
    if ((duLieu.emailKhach ?? "").trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(duLieu.emailKhach.trim())) l.emailKhach = "Email chưa đúng dạng, ví dụ ten@congty.vn";
    if ((duLieu.soLuong ?? "").trim() && !/^[0-9]{1,6}$/.test(duLieu.soLuong.trim())) l.soLuong = "Số lượng nhập số nguyên, ví dụ 4";
    setLoi(l);
    setLoiChung("");
    if (Object.keys(l).length) {
      requestAnimationFrame(() => tomTat.current?.focus());
      return;
    }
    setDangGui(true);
    try {
      const r = await fetch("/api/bao-gia", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(duLieu) });
      const j = (await r.json()) as { ok: boolean; thongBao?: string; loi?: string | Record<string, string> };
      if (r.ok && j.ok) {
        // GA4 qua GTM-NW53C6BK (27/11): sự kiện gui_bao_gia khi máy chủ đã nhận. Không gửi họ tên, số điện thoại, email.
        // GTM chỉ nạp ở site chính (SITE_ENV=chinh); bản thử chỉ ghi vào mảng dataLayer.
        const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
        (w.dataLayer = w.dataLayer || []).push({
          event: "gui_bao_gia",
          loai_form: nguCanh?.loai ?? "chung",
          trang_gui: trangGui,
          san_pham: nguCanh?.loai === "thiet-bi" ? nguCanh.model : undefined,
        });
        setXong(j.thongBao ?? "Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn.");
      }
      else if (j.loi && typeof j.loi === "object") {
        setLoi(j.loi);
        requestAnimationFrame(() => tomTat.current?.focus());
      } else setLoiChung(typeof j.loi === "string" ? j.loi : `Chưa gửi được. Vui lòng gọi ${hotline}.`);
    } catch {
      setLoiChung(`Chưa gửi được (mất kết nối). Vui lòng gọi ${hotline}.`);
    } finally {
      setDangGui(false);
    }
  }

  if (xong)
    return (
      <p className={s.xong} role="status">
        {xong}
      </p>
    );

  const aria = (ten: string) => (loi[ten] ? { "aria-invalid": true as const, "aria-describedby": `${ten}-loi` } : {});
  const dongLoi = (ten: string) =>
    loi[ten] ? (
      <p className={s.loi} id={`${ten}-loi`}>
        {loi[ten]}
      </p>
    ) : null;

  const moDuAn = nguCanh?.loai === "thiet-bi" || ["loaiCongTrinh", "dienTich", "khiNaoCan", "sanPham", "soLuong", "moiTruong", "khuVuc"].some((k) => loi[k]);
  return (
    <form className={s.form} id="nhan-bao-gia" method="post" action="/api/bao-gia" noValidate={coJs} onSubmit={gui}>
      {Object.keys(loi).length ? (
        <div className={s.tomTat} role="alert" tabIndex={-1} ref={tomTat}>
          <b>Còn {Object.keys(loi).length} chỗ cần sửa:</b>
          <ul>
            {Object.keys(loi).map((k) => (
              <li key={k}>
                <a href={`#o-${k}`}>{TEN_O[k] ?? k}</a>: {loi[k]}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <label className={s.nhan} htmlFor="o-hoTen">
        Họ tên <span aria-hidden="true">*</span>
      </label>
      <input className={s.o} id="o-hoTen" name="hoTen" autoComplete="name" required maxLength={100} placeholder="Nguyễn Văn A" {...aria("hoTen")} />
      {dongLoi("hoTen")}
      <label className={s.nhan} htmlFor="o-soDienThoai">
        Số điện thoại hoặc Zalo <span aria-hidden="true">*</span>
      </label>
      <input className={s.o} id="o-soDienThoai" name="soDienThoai" type="tel" inputMode="tel" autoComplete="tel" required placeholder="09xx xxx xxx" {...aria("soDienThoai")} />
      <p className={s.goiY}>Kỹ thuật SKV gọi lại số này để hỏi thêm và báo giá.</p>
      {dongLoi("soDienThoai")}
      <label className={s.nhan} htmlFor="o-moTa">
        Nhu cầu của bạn
      </label>
      <textarea className={s.o} id="o-moTa" name="moTa" rows={5} maxLength={2000} placeholder="Ví dụ: cần màn LED 4 × 3 m cho phòng họp, dự kiến lắp tháng 3…" {...aria("moTa")} />
      <p className={s.goiY}>Vài dòng về công trình: ở đâu, màn bao lớn, dùng làm gì. Chưa rõ thì để trống.</p>
      {dongLoi("moTa")}

      <details className={s.thuGon} open={moDuAn}>
        <summary>Thông tin dự án (không bắt buộc, giúp báo giá nhanh hơn)</summary>
        <div className={s.thuGonThan}>
          {nguCanh?.loai === "thiet-bi" ? (
            <div className={`${s.hai} ${s.haiModel}`}>
              <div>
                <label className={s.nhan} htmlFor="o-sanPham">
                  Model
                </label>
                <input className={s.o} id="o-sanPham" name="sanPham" defaultValue={nguCanh.model} maxLength={200} {...aria("sanPham")} />
                {dongLoi("sanPham")}
              </div>
              <div>
                <label className={s.nhan} htmlFor="o-soLuong">
                  Số lượng
                </label>
                <input className={s.o} id="o-soLuong" name="soLuong" inputMode="numeric" placeholder="Ví dụ 4" {...aria("soLuong")} />
                {dongLoi("soLuong")}
              </div>
            </div>
          ) : (
            <div className={s.hai}>
              <div>
                <label className={s.nhan} htmlFor="o-loaiCongTrinh">
                  Loại công trình
                </label>
                <select className={s.o} id="o-loaiCongTrinh" name="loaiCongTrinh" defaultValue="" {...aria("loaiCongTrinh")}>
                  <option value="">Chọn…</option>
                  {LOAI_CONG_TRINH.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
                {dongLoi("loaiCongTrinh")}
              </div>
              <div>
                <label className={s.nhan} htmlFor="o-dienTich">
                  Diện tích màn, m²
                </label>
                <input className={s.o} id="o-dienTich" name="dienTich" inputMode="decimal" placeholder="Ví dụ 12" {...aria("dienTich")} />
                {dongLoi("dienTich")}
              </div>
            </div>
          )}
          <div className={s.hai}>
            <div>
              <label className={s.nhan} htmlFor="o-moiTruong">
                Môi trường lắp
              </label>
              <select className={s.o} id="o-moiTruong" name="moiTruong" defaultValue="" {...aria("moiTruong")}>
                <option value="">Chọn…</option>
                {MOI_TRUONG.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              {dongLoi("moiTruong")}
            </div>
            <div>
              <label className={s.nhan} htmlFor="o-khuVuc">
                Khu vực (tỉnh, thành)
              </label>
              <input className={s.o} id="o-khuVuc" name="khuVuc" maxLength={100} {...aria("khuVuc")} />
              {dongLoi("khuVuc")}
            </div>
          </div>
          <label className={s.nhan} htmlFor="o-khiNaoCan">
            Khi nào cần
          </label>
          <select className={s.o} id="o-khiNaoCan" name="khiNaoCan" defaultValue="" {...aria("khiNaoCan")}>
            <option value="">Chọn…</option>
            {KHI_NAO_CAN.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          {dongLoi("khiNaoCan")}
        </div>
      </details>
      <details className={s.thuGon} open={Boolean(loi.emailKhach)}>
        <summary>Thêm email (không bắt buộc)</summary>
        <div className={s.thuGonThan}>
          <label className={s.nhan} htmlFor="o-emailKhach">
            Email
          </label>
          <input className={s.o} id="o-emailKhach" name="emailKhach" type="email" autoComplete="email" maxLength={200} placeholder="ten@congty.vn" {...aria("emailKhach")} />
          {dongLoi("emailKhach")}
        </div>
      </details>

      <input type="hidden" name="trangGui" value={trangGui} />
      <div className="sr-only" aria-hidden="true">
        <label>
          Để trống ô này
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button className={s.guiLx} type="submit" disabled={dangGui}>
        {dangGui ? "Đang gửi…" : "Gửi yêu cầu tư vấn"} <span aria-hidden="true">→</span>
      </button>
      <p className={s.dongY}>
        Thông tin bạn gửi được xử lý theo <Link href="/chinh-sach-bao-mat-thong-tin/">Chính sách bảo mật thông tin</Link> của SKV.
      </p>
      <p className={s.loi} role="alert" aria-live="assertive">
        {loiChung}
      </p>
    </form>
  );
}
