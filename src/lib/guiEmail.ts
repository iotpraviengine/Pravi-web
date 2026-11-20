/**
 * Gửi email (T051) qua SMTP (nodemailer), giới hạn 15 giây mỗi bước. Khóa SMTP ở biến môi trường (SMTP_HOST, SMTP_PORT,
 * SMTP_USER, SMTP_PASS, SMTP_FROM), không lưu trong CMS. Thiếu cấu hình → ném lỗi (job ghi `loiCuoi`, thử lại sau).
 */
import nodemailer from "nodemailer";

const HAN_MS = 15_000;

export type Thu = { den: string[]; tieuDe: string; noiDung: string; messageId: string };

export async function guiEmail(thu: Thu): Promise<string> {
  const host = process.env.SMTP_HOST;
  if (!host) throw new Error("Chưa cấu hình SMTP_HOST");
  const port = Number(process.env.SMTP_PORT ?? 465);
  const t = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } : undefined,
    connectionTimeout: HAN_MS,
    greetingTimeout: HAN_MS,
    socketTimeout: HAN_MS,
    // SMTP thử trên máy (không TLS) — chỉ khi chủ động bật.
    ...(process.env.SMTP_KHONG_TLS === "1" ? { ignoreTLS: true, secure: false } : {}),
  });
  const kq = await t.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "web@skv.lighting",
    to: thu.den.join(", "),
    subject: thu.tieuDe,
    text: thu.noiDung,
    messageId: thu.messageId,
  });
  return kq.messageId ?? thu.messageId;
}
