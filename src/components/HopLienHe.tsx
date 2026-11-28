"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { chuanHoaSoDienThoai, LOAI_SAN_PHAM, LOI_LOAI_SAN_PHAM, LOI_SO_DIEN_THOAI } from "@/lib/kiemSoDienThoai";

import s from "./NutNoi.module.css";

/**
 * Nội dung hộp liên hệ của nút nổi (Mạnh chốt 28/11, thay "quyết định A"): một khối 3 lựa chọn, mỗi lần hiện một.
 * 1. Zalo: QR (máy tính có chuột) + nút "Mở Zalo chat".
 * 2. Gọi điện: số hotline lấy từ global Liên hệ, nút `tel:`.
 * 3. Để lại số: form ngắn, chỉ bắt buộc số điện thoại + loại sản phẩm. Gửi qua /api/bao-gia (cùng đường form /bao-gia/),
 *    lưu vào "Yêu cầu báo giá"; loại sản phẩm + sản phẩm đang xem ghi vào ô "Model quan tâm".
 * Trang chi tiết sản phẩm đặt `[data-tu-van-loai]` (nhóm lớn) và `[data-tu-van-sp]` (tên sản phẩm): mỗi lần mở hộp, form
 * chọn sẵn theo trang đang xem nếu khách chưa tự chọn.
 * Các thẻ là tablist chuẩn: Tab vào thẻ đang chọn, mũi tên trái/phải đổi thẻ, Home/End về đầu/cuối.
 */
const THE = [
  { id: "zalo", nhan: "Zalo" },
  { id: "goi", nhan: "Gọi điện" },
  { id: "de-lai", nhan: "Để lại số" },
] as const;
type The = (typeof THE)[number]["id"];

export function HopLienHe({ zalo, zaloUrl, hotline, tel, qr }: { zalo: string; zaloUrl: string; hotline: string; tel: string; qr: string }) {
  const [the, setThe] = useState<The>("zalo");
  const [loai, setLoai] = useState("");
  const [sanPham, setSanPham] = useState("");
  const daTuChon = useRef(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState("");
  const [xong, setXong] = useState("");
  const [dangGui, setDangGui] = useState(false);
  const nutThe = useRef<Record<string, HTMLButtonElement | null>>({});
  const oSo = useRef<HTMLInputElement>(null);
  const oLoai = useRef<HTMLSelectElement>(null);

  // Mỗi lần hộp mở: đọc sản phẩm của trang đang xem (layout giữ nguyên khi chuyển trang nên không đọc một lần lúc gắn).
  useEffect(() => {
    const hop = document.getElementById("hop-zalo");
    if (!hop) return;
    const khiMo = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open") return;
      const moc = document.querySelector<HTMLElement>("[data-tu-van-loai]");
      if (daTuChon.current) return;
      setLoai(moc?.dataset.tuVanLoai ?? "");
      setSanPham(moc?.dataset.tuVanSp ?? "");
    };
    hop.addEventListener("toggle", khiMo);
    return () => hop.removeEventListener("toggle", khiMo);
  }, []);

  function phimThe(e: React.KeyboardEvent<HTMLButtonElement>, i: number) {
    const toi = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? THE.length - 1 : null;
    if (toi === null) return;
    e.preventDefault();
    const moi = THE[(toi + THE.length) % THE.length].id;
    setThe(moi);
    nutThe.current[moi]?.focus();
  }

  async function gui(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const duLieu = Object.fromEntries([...new FormData(e.currentTarget).entries()].map(([k, v]) => [k, String(v)]));
    duLieu.trangGui = window.location.pathname;
    const l: Record<string, string> = {};
    if (!chuanHoaSoDienThoai(duLieu.soDienThoai)) l.soDienThoai = (duLieu.soDienThoai ?? "").trim() ? LOI_SO_DIEN_THOAI : "Nhập số điện thoại để SKV gọi lại.";
    if (!(duLieu.loaiSanPham ?? "").trim()) l.loaiSanPham = LOI_LOAI_SAN_PHAM;
    setLoi(l);
    setLoiChung("");
    if (Object.keys(l).length) {
      (l.soDienThoai ? oSo : oLoai).current?.focus();
      return;
    }
    setDangGui(true);
    try {
      const r = await fetch("/api/bao-gia", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(duLieu) });
      const j = (await r.json()) as { ok: boolean; thongBao?: string; loi?: string | Record<string, string> };
      if (r.ok && j.ok) {
        // GA4 qua GTM: cùng sự kiện với form /bao-gia/, loai_form "nhanh". Không gửi số điện thoại.
        const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
        (w.dataLayer = w.dataLayer || []).push({ event: "gui_bao_gia", loai_form: "nhanh", trang_gui: duLieu.trangGui, san_pham: duLieu.loaiSanPham });
        setXong(j.thongBao ?? "Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn.");
      } else if (j.loi && typeof j.loi === "object") {
        const lm = j.loi as Record<string, string>;
        const conLai = Object.entries(lm).filter(([k]) => k !== "soDienThoai" && k !== "loaiSanPham");
        setLoi({ soDienThoai: lm.soDienThoai, loaiSanPham: lm.loaiSanPham });
        if (conLai.length) setLoiChung(conLai.map(([, v]) => v).join(" "));
      } else setLoiChung(typeof j.loi === "string" ? j.loi : `Chưa gửi được. Vui lòng gọi ${hotline}.`);
    } catch {
      setLoiChung(`Chưa gửi được (mất kết nối). Vui lòng gọi ${hotline}.`);
    } finally {
      setDangGui(false);
    }
  }

  const aria = (ten: string) => (loi[ten] ? { "aria-invalid": true as const, "aria-describedby": `hop-${ten}-loi` } : {});
  const dongLoi = (ten: string) =>
    loi[ten] ? (
      <p className={s.loi} id={`hop-${ten}-loi`}>
        {loi[ten]}
      </p>
    ) : null;
  const dsLoai: readonly string[] = loai && !LOAI_SAN_PHAM.includes(loai as (typeof LOAI_SAN_PHAM)[number]) ? [loai, ...LOAI_SAN_PHAM] : LOAI_SAN_PHAM;

  return (
    <>
      <div className={s.cacThe} role="tablist" aria-label="Cách liên hệ">
        {THE.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              nutThe.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`the-${t.id}`}
            aria-selected={the === t.id}
            aria-controls={`ngan-${t.id}`}
            tabIndex={the === t.id ? 0 : -1}
            className={s.the}
            onClick={() => setThe(t.id)}
            onKeyDown={(e) => phimThe(e, i)}
          >
            {t.nhan}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="ngan-zalo" aria-labelledby="the-zalo" hidden={the !== "zalo"} className={s.ngan}>
        <p className={s.hopLoi}>Gửi kích thước màn, ảnh mặt bằng hoặc mã máy bạn cần hỏi, kỹ thuật SKV trả lời trên Zalo.</p>
        {qr ? (
          <figure className={s.qr}>
            <span className={s.qrAnh} role="img" aria-label={`Mã QR Zalo SKV Lighting ${zalo}`} dangerouslySetInnerHTML={{ __html: qr }} />
            <figcaption>Mở Zalo trên điện thoại, quét mã để chat ngay với SKV</figcaption>
          </figure>
        ) : null}
        <a className={`${s.hanhDong} ${s.moZalo}`} href={zaloUrl} target="_blank" rel="noopener">
          Mở Zalo chat
        </a>
      </div>

      <div role="tabpanel" id="ngan-goi" aria-labelledby="the-goi" hidden={the !== "goi"} className={s.ngan}>
        <p className={s.hopLoi}>Gọi thẳng kỹ thuật SKV để hỏi nhanh về sản phẩm, cấu hình hoặc báo giá.</p>
        <p className={s.soLon}>{hotline}</p>
        <a className={`${s.hanhDong} ${s.goiNgay}`} href={tel}>
          Gọi ngay
        </a>
      </div>

      <div role="tabpanel" id="ngan-de-lai" aria-labelledby="the-de-lai" hidden={the !== "de-lai"} className={s.ngan}>
        {xong ? (
          <p className={s.xong} role="status">
            {xong}
          </p>
        ) : (
          <form className={s.form} method="post" action="/api/bao-gia" noValidate onSubmit={gui}>
            <p className={s.hopLoi}>Để lại số, kỹ thuật SKV gọi lại tư vấn cho bạn.</p>
            <div>
              <label className={s.nhan} htmlFor="hop-soDienThoai">
                Số điện thoại <span aria-hidden="true">*</span>
              </label>
              <input ref={oSo} className={s.o} id="hop-soDienThoai" name="soDienThoai" type="tel" inputMode="tel" autoComplete="tel" required placeholder="09xx xxx xxx" {...aria("soDienThoai")} />
              {dongLoi("soDienThoai")}
            </div>
            <div>
              <label className={s.nhan} htmlFor="hop-loaiSanPham">
                Cần tư vấn về <span aria-hidden="true">*</span>
              </label>
              <select
                ref={oLoai}
                className={s.o}
                id="hop-loaiSanPham"
                name="loaiSanPham"
                required
                value={loai}
                onChange={(e) => {
                  daTuChon.current = true;
                  setLoai(e.target.value);
                }}
                {...aria("loaiSanPham")}
              >
                <option value="">Chọn loại sản phẩm…</option>
                {dsLoai.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              {dongLoi("loaiSanPham")}
              {sanPham ? <p className={s.dangXem}>Sản phẩm đang xem: {sanPham}</p> : null}
            </div>
            <input type="hidden" name="sanPham" value={sanPham} />
            <div className="sr-only" aria-hidden="true">
              <label>
                Để trống ô này
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <button className={`${s.hanhDong} ${s.guiSo}`} type="submit" disabled={dangGui}>
              {dangGui ? "Đang gửi…" : "Gửi, SKV gọi lại"}
            </button>
            <p className={s.dongY}>
              Xử lý theo <Link href="/chinh-sach-bao-mat-thong-tin/">Chính sách bảo mật thông tin</Link> của SKV.
            </p>
            {loiChung ? (
              <p className={s.loi} role="alert">
                {loiChung}
              </p>
            ) : null}
          </form>
        )}
      </div>
    </>
  );
}
