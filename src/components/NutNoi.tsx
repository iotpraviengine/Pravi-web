import QRCode from "qrcode";

import { TEN_HIEN_THI } from "@/lib/site";

import { HopLienHe } from "./HopLienHe";
import s from "./NutNoi.module.css";

/**
 * Nút nổi góc dưới bên phải, dùng chung cho mọi trang (người dùng 22/11: "nút zalo phải có popup nổi bên phải").
 * - Zalo: bấm mở hộp nhỏ ngay trên nút, có nút "Mở Zalo chat" và số hotline. Dùng Popover API của trình duyệt, nên không
 *   cần JavaScript: Esc hoặc bấm ra ngoài là đóng, focus quay về nút.
 * - 25/11 (người dùng): bỏ nút gọi nổi và dòng "Hoặc gọi …" — số điện thoại chỉ còn dạng chữ ở trang Liên hệ, chân trang.
 * - Mã QR Zalo (23/11, người dùng: "mở ra là hiện zalo công ty luôn"): trên máy tính hộp hiện QR của zalo.me/<số Zalo>,
 *   quét bằng Zalo trên điện thoại là vào thẳng khung chat SKV. Điện thoại (không có chuột) ẩn QR, bấm nút là mở app Zalo.
 *   QR vẽ sẵn ở máy chủ thành SVG (không tải ảnh ngoài, không cần JavaScript).
 * - 28/11 (Mạnh chốt chỗ đặt khối CTA 3 nút): hộp này là khối liên hệ duy nhất — Zalo, Gọi điện, Để lại số (form ngắn,
 *   bắt buộc số điện thoại + loại sản phẩm). Nội dung các thẻ ở HopLienHe (client). Số gọi lấy từ global Liên hệ.
 * Trang chủ truyền `className="float"` để giữ cách ẩn/hiện của bản duyệt (hiện sau khi qua màn đầu).
 */
export async function NutNoi({ zalo, zaloUrl, hotline, tel, className }: { zalo: string; zaloUrl: string; hotline: string; tel: string; className?: string }) {
  const qr = await QRCode.toString(zaloUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1d1d1f", light: "#ffffff" } }).catch(() => "");
  return (
    <>
      <aside className={`${s.noi} ${className ?? ""}`} aria-label="Liên hệ nhanh">
        <button type="button" className={`${s.nut} ${s.zalo}`} popoverTarget="hop-zalo" aria-label="Zalo, gọi điện hoặc để lại số cho SKV">
          Zalo
        </button>
      </aside>
      <div id="hop-zalo" popover="auto" className={s.hop} role="dialog" aria-labelledby="hop-zalo-ten">
        <div className={s.hopDau}>
          <p id="hop-zalo-ten" className={s.hopTen}>
            Liên hệ {TEN_HIEN_THI}
          </p>
          <button type="button" className={s.dong} popoverTarget="hop-zalo" popoverTargetAction="hide" aria-label="Đóng">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
        </div>
        <HopLienHe zalo={zalo} zaloUrl={zaloUrl} hotline={hotline} tel={tel} qr={qr} />
      </div>
    </>
  );
}
