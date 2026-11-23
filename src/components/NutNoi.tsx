import QRCode from "qrcode";

import s from "./NutNoi.module.css";

/**
 * Nút nổi góc dưới bên phải, dùng chung cho mọi trang (người dùng 22/11: "nút zalo phải có popup nổi bên phải").
 * - Zalo: bấm mở hộp nhỏ ngay trên nút, có nút "Mở Zalo chat" và số hotline. Dùng Popover API của trình duyệt, nên không
 *   cần JavaScript: Esc hoặc bấm ra ngoài là đóng, focus quay về nút.
 * - Gọi: link tel: thẳng.
 * - Mã QR Zalo (23/11, người dùng: "mở ra là hiện zalo công ty luôn"): trên máy tính hộp hiện QR của zalo.me/<số Zalo>,
 *   quét bằng Zalo trên điện thoại là vào thẳng khung chat SKV. Điện thoại (không có chuột) ẩn QR, bấm nút là mở app Zalo.
 *   QR vẽ sẵn ở máy chủ thành SVG (không tải ảnh ngoài, không cần JavaScript).
 * Trang chủ truyền `className="float"` để giữ cách ẩn/hiện của bản duyệt (hiện sau khi qua màn đầu).
 */
export async function NutNoi({ tel, hotline, zalo, zaloUrl, className }: { tel: string; hotline: string; zalo: string; zaloUrl: string; className?: string }) {
  const qr = await QRCode.toString(zaloUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1d1d1f", light: "#ffffff" } }).catch(() => "");
  return (
    <>
      <aside className={`${s.noi} ${className ?? ""}`} aria-label="Liên hệ nhanh">
        <button type="button" className={`${s.nut} ${s.zalo}`} popoverTarget="hop-zalo" aria-label="Nhắn Zalo cho SKV">
          Zalo
        </button>
        <a className={`${s.nut} ${s.goi}`} href={tel} aria-label={`Gọi ${hotline}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
          </svg>
        </a>
      </aside>
      <div id="hop-zalo" popover="auto" className={s.hop} role="dialog" aria-labelledby="hop-zalo-ten">
        <div className={s.hopDau}>
          <span className={s.hopLogo} aria-hidden="true">
            Zalo
          </span>
          <div>
            <p id="hop-zalo-ten" className={s.hopTen}>
              SKV Lighting
            </p>
            <p className={s.hopSo}>Zalo {zalo.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3")}</p>
          </div>
          <button type="button" className={s.dong} popoverTarget="hop-zalo" popoverTargetAction="hide" aria-label="Đóng">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
        </div>
        <p className={s.hopLoi}>Chào bạn, SKV có thể giúp gì? Gửi kích thước màn, ảnh mặt bằng hoặc mã máy bạn cần hỏi.</p>
        {qr ? (
          <figure className={s.qr}>
            <span className={s.qrAnh} role="img" aria-label={`Mã QR Zalo SKV Lighting ${zalo}`} dangerouslySetInnerHTML={{ __html: qr }} />
            <figcaption>Mở Zalo trên điện thoại, quét mã để chat ngay với SKV</figcaption>
          </figure>
        ) : null}
        <a className={s.moZalo} href={zaloUrl} target="_blank" rel="noopener">
          Mở Zalo chat
        </a>
        <a className={s.goiLai} href={tel}>
          Hoặc gọi {hotline}
        </a>
      </div>
    </>
  );
}
