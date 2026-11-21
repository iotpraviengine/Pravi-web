/**
 * Tạo tài khoản quản trị viên THẬT (Fable rà tổng thể 21/11, mục 8) — first-register bị chặn ở Caddy (SKV-01), script fixture
 * chỉ dành cho máy thử. Mật khẩu KHÔNG nhận qua dòng lệnh (lộ trong lịch sử shell, danh sách tiến trình): người chạy tự đặt
 * biến môi trường QUAN_TRI_MAT_KHAU ngay trong phiên, rồi xoá.
 *
 *   Trên VPS:  docker compose --profile tools run --rm -e QUAN_TRI_MAT_KHAU migrate \
 *                npx payload run scripts/tao-quan-tri.ts -- ten@skv.lighting "Họ tên"
 *   (đặt trước:  read -rs QUAN_TRI_MAT_KHAU && export QUAN_TRI_MAT_KHAU)
 * Đã có email đó → không đổi gì (đổi mật khẩu trong /admin).
 */
import config from "@payload-config";
import { getPayload } from "payload";

const [email, ...tenPhan] = process.argv.slice(2).filter((x) => x !== "--");
const matKhau = process.env.QUAN_TRI_MAT_KHAU ?? "";
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Dùng: payload run scripts/tao-quan-tri.ts -- <email> [Họ tên]  (mật khẩu trong biến QUAN_TRI_MAT_KHAU)");
  process.exit(1);
}
if (matKhau.length < 12) {
  console.error("QUAN_TRI_MAT_KHAU chưa đặt hoặc ngắn hơn 12 ký tự.");
  process.exit(1);
}
const payload = await getPayload({ config });
const co = await payload.find({ collection: "nguoi-dung", where: { email: { equals: email.toLowerCase() } }, limit: 1, overrideAccess: true });
if (co.totalDocs) {
  console.log(`Đã có tài khoản ${email} — không đổi gì.`);
} else {
  await payload.create({
    collection: "nguoi-dung",
    data: { email: email.toLowerCase(), password: matKhau, ten: tenPhan.join(" ") || "Quản trị viên", vaiTro: "quan-tri" },
    overrideAccess: true,
    context: { taoTaiKhoanHeThong: true },
  });
  console.log(`Đã tạo quản trị viên ${email}.`);
}
process.exit(0);
