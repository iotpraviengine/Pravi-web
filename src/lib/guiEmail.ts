/**
 * Gửi email (T051) qua SMTP (nodemailer), giới hạn 15 giây mỗi bước; hạn tổng do guiLaiEmail truyền vào bằng `signal`
 * (Codex P4-17: hủy là đóng hẳn socket, không chỉ thôi chờ). Khóa SMTP ở biến môi
 * trường (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM), không lưu trong CMS. Thiếu cấu hình → ném lỗi.
 * An toàn cấu hình (Codex P4-07): `SMTP_KHONG_TLS` chỉ có tác dụng với máy chủ loopback (hộp thư giả khi chạy thử);
 * ở site chính (`SITE_ENV=chinh`) từ chối SMTP loopback — tránh cấu hình thử lọt lên production.
 */
import nodemailer from "nodemailer";

const HAN_MS = 15_000;
const laLoopback = (h: string) => /^(127\.\d+\.\d+\.\d+|localhost|::1)$/i.test(h);

export type Thu = { den: string[]; tieuDe: string; noiDung: string; messageId: string; signal?: AbortSignal };
export type KetQuaGui = { messageId: string; nhan: number; loi: number };

export async function guiEmail(thu: Thu): Promise<KetQuaGui> {
  const host = process.env.SMTP_HOST;
  if (!host) throw Object.assign(new Error("Chưa cấu hình SMTP_HOST"), { code: "CHUA_CAU_HINH_SMTP" });
  if (process.env.SITE_ENV === "chinh" && laLoopback(host)) throw Object.assign(new Error("SMTP loopback ở site chính"), { code: "SMTP_THU_O_SITE_CHINH" });
  const port = Number(process.env.SMTP_PORT ?? 465);
  const khongTls = process.env.SMTP_KHONG_TLS === "1" && laLoopback(host);
  const t = nodemailer.createTransport({
    host,
    port,
    secure: !khongTls && port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } : undefined,
    connectionTimeout: HAN_MS,
    greetingTimeout: HAN_MS,
    socketTimeout: HAN_MS,
    // Hủy (signal) → hủy socket ngay, không đợi QUIT: phiên SMTP cũ không thể tiếp tục giao thư sau khi worker bỏ cuộc.
    socketCloseTimeout: 0,
    ...(khongTls ? { ignoreTLS: true } : { requireTLS: port !== 465 }),
  });
  const kq = await t.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "web@skv.lighting",
    to: thu.den.join(", "),
    subject: thu.tieuDe,
    text: thu.noiDung,
    messageId: thu.messageId,
    signal: thu.signal,
  });
  return { messageId: kq.messageId ?? thu.messageId, nhan: (kq.accepted ?? []).length, loi: (kq.rejected ?? []).length };
}
