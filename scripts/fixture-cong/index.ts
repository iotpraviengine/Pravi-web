/**
 * Dữ liệu thử cho cổng kỹ thuật T009. Chạy:  npm run fixture:cong   (= payload run, nạp .env.local)
 * Chạy lại nhiều lần không tạo trùng.
 */
import config from "@payload-config";
import { getPayload } from "payload";

const TRANG = [
  { slug: "trang-thu", tieuDe: "Trang thử một tầng" },
  { slug: "ve-skv/tuyen-dung", tieuDe: "Trang thử nhiều tầng" },
  { slug: "trang-cu", tieuDe: "Chuyển hướng thử", chuyenToi: "/trang-thu/" },
  { slug: "bai-khu-khuan-thu", tieuDe: "Bài đã gỡ hẳn (thử 410)", xoaHan: true },
];

const payload = await getPayload({ config });

const email = process.env.FIXTURE_ADMIN_EMAIL;
const password = process.env.FIXTURE_ADMIN_PASSWORD;
if (email && password) {
  const co = await payload.find({ collection: "nguoi-dung", where: { email: { equals: email } }, limit: 1 });
  if (co.totalDocs === 0) {
    await payload.create({ collection: "nguoi-dung", data: { email, password, ten: "Quản trị thử", vaiTro: "quan-tri" } });
    console.log(`Đã tạo tài khoản quản trị thử: ${email}`);
  } else console.log("Tài khoản quản trị thử đã có.");
} else console.log("Bỏ qua tạo tài khoản: chưa đặt FIXTURE_ADMIN_EMAIL / FIXTURE_ADMIN_PASSWORD trong .env.local");

for (const t of TRANG) {
  const co = await payload.find({ collection: "cong-thu", where: { slug: { equals: t.slug } }, limit: 1 });
  if (co.totalDocs === 0) {
    await payload.create({ collection: "cong-thu", data: t });
    console.log(`+ ${t.slug}`);
  } else console.log(`= ${t.slug} (đã có)`);
}

process.exit(0);
