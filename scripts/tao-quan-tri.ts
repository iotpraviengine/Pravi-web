/**
 * Tạo tài khoản quản trị viên THẬT (Fable rà tổng thể 21/11, mục 8) — first-register bị chặn ở Caddy (SKV-01), script fixture
 * chỉ dành cho máy thử. `payload run` bỏ tham số dòng lệnh, nên mọi giá trị đi qua biến môi trường của phiên chạy:
 *   QUAN_TRI_EMAIL, QUAN_TRI_TEN (tuỳ chọn), QUAN_TRI_MAT_KHAU (≥ 12 ký tự — không gõ trên dòng lệnh, không lưu ra tệp).
 *
 *   Trên máy (docker/local):  TAO-QUAN-TRI-LOCAL.bat (hỏi email, mật khẩu ẩn).
 *   Trên VPS:  read -r QUAN_TRI_EMAIL; read -rs QUAN_TRI_MAT_KHAU; export QUAN_TRI_EMAIL QUAN_TRI_MAT_KHAU
 *              docker compose --profile tools run --rm -e QUAN_TRI_EMAIL -e QUAN_TRI_MAT_KHAU migrate npx payload run scripts/tao-quan-tri.ts
 *              unset QUAN_TRI_MAT_KHAU
 * Đã có email đó → không đổi gì (đổi mật khẩu trong /admin).
 */
import config from "@payload-config";
import { getPayload } from "payload";

const email = (process.env.QUAN_TRI_EMAIL ?? "").trim().toLowerCase();
const ten = (process.env.QUAN_TRI_TEN ?? "").trim();
const matKhau = process.env.QUAN_TRI_MAT_KHAU ?? "";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("QUAN_TRI_EMAIL chưa đặt hoặc không phải email.");
  process.exit(1);
}
if (matKhau.length < 12) {
  console.error("QUAN_TRI_MAT_KHAU chưa đặt hoặc ngắn hơn 12 ký tự.");
  process.exit(1);
}
const payload = await getPayload({ config });
const co = await payload.find({ collection: "nguoi-dung", where: { email: { equals: email } }, limit: 1, overrideAccess: true });
if (co.totalDocs) {
  console.log(`Đã có tài khoản ${email} — không đổi gì.`);
} else {
  await payload.create({
    collection: "nguoi-dung",
    data: { email, password: matKhau, ten: ten || "Quản trị viên", vaiTro: "quan-tri" },
    overrideAccess: true,
    context: { taoTaiKhoanHeThong: true },
  });
  console.log(`Đã tạo quản trị viên ${email}.`);
}
process.exit(0);
