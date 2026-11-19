/**
 * Dữ liệu thử cho cổng kỹ thuật và kiểm vòng đời URL. Chạy:  npm run fixture:cong   (= payload run, nạp .env.local)
 * Chạy lại nhiều lần không tạo trùng. Trang được XUẤT BẢN qua Local API nên đi qua hook vòng đời URL thật.
 */
import config from "@payload-config";
import { getPayload } from "payload";

const payload = await getPayload({ config });

const email = process.env.FIXTURE_ADMIN_EMAIL;
const password = process.env.FIXTURE_ADMIN_PASSWORD;
let admin: { id: number | string } | undefined;
if (email && password) {
  const co = await payload.find({ collection: "nguoi-dung", where: { email: { equals: email } }, limit: 1 });
  admin = co.docs[0] ?? (await payload.create({ collection: "nguoi-dung", data: { email, password, ten: "Quản trị thử", vaiTro: "quan-tri" }, context: { taoTaiKhoanHeThong: true } }));
  console.log(co.totalDocs ? "Tài khoản quản trị thử đã có." : `Đã tạo tài khoản quản trị thử: ${email}`);
} else console.log("Bỏ qua tạo tài khoản: chưa đặt FIXTURE_ADMIN_EMAIL / FIXTURE_ADMIN_PASSWORD trong .env.local");

// Biên tập viên thử (kiểm phân quyền)
const emailBT = process.env.FIXTURE_BIEN_TAP_EMAIL;
const passBT = process.env.FIXTURE_BIEN_TAP_PASSWORD;
if (emailBT && passBT) {
  const co = await payload.find({ collection: "nguoi-dung", where: { email: { equals: emailBT } }, limit: 1 });
  if (co.totalDocs === 0) {
    await payload.create({ collection: "nguoi-dung", data: { email: emailBT, password: passBT, ten: "Biên tập thử", vaiTro: "bien-tap" }, context: { taoTaiKhoanHeThong: true } });
    console.log(`Đã tạo tài khoản biên tập thử: ${emailBT}`);
  }
}

const user = admin ? { ...(await payload.findByID({ collection: "nguoi-dung", id: admin.id })), collection: "nguoi-dung" } : undefined;

const TRANG = [
  { slug: "trang-thu", tieuDe: "Trang thử một tầng" },
  { slug: "ve-skv/tuyen-dung", tieuDe: "Trang thử nhiều tầng" },
];
for (const t of TRANG) {
  const co = await payload.find({ collection: "cong-thu", where: { slug: { equals: t.slug } }, limit: 1, trash: true });
  if (co.totalDocs === 0) {
    await payload.create({ collection: "cong-thu", data: { ...t, _status: "published" }, user, overrideAccess: true });
    console.log(`+ trang ${t.slug}`);
  } else console.log(`= trang ${t.slug} (đã có)`);
}

const CHUYEN = [
  { tu: "trang-cu", den: "/trang-thu/", lyDo: "gop" as const },
  { tu: "bai-khu-khuan-thu", den: null, lyDo: "xoa-han" as const },
];
for (const c of CHUYEN) {
  const co = await payload.find({ collection: "chuyen-huong", where: { tu: { equals: c.tu } }, limit: 1 });
  if (co.totalDocs === 0) {
    await payload.create({ collection: "chuyen-huong", data: c, user, overrideAccess: true });
    console.log(`+ chuyển hướng ${c.tu} (${c.lyDo})`);
  } else console.log(`= chuyển hướng ${c.tu} (đã có)`);
}

process.exit(0);
