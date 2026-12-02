import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 02/12 (Mạnh: tối ưu phần Thông số kỹ thuật, mẫu NovaStar H2) — chỉ bảng thông số trang H2:
 * - Ô dài nhiều ý (danh sách card Input, độ phân giải Input theo chuẩn kết nối, card Output, dự phòng, điều khiển web…) tách
 *   mỗi ý một dòng (xuống dòng thay cho "; " hoặc ", " giữa các mã card). Trang hiện các dòng đó thành danh sách chữ trong ô.
 *   Chữ, số, mã card, điều kiện giữ nguyên.
 * - Thuật ngữ theo GLOSSARY: "card xem trước" → "Preview card"; "thay nóng được" → "hỗ trợ hot-swap"; "Tần số ra" →
 *   "Tần số Output"; "độ phân giải ra" / "cổng ra" → Output; "khe card vào" → "khe card Input". Chỉ các dòng liệt kê.
 * Dữ liệu: du-lieu/thong-so-h2-ds/thay.json. Mỗi dòng chỉ đổi khi còn ĐÚNG nhóm + nhãn + giá trị cũ; down chỉ trả về khi còn
 * đúng giá trị mới. Không đụng "Thông số cho báo giá". Chạy lại an toàn.
 */
type Dong = { thuTu: number; nhom: string | null; tenCu: string; ten: string; giaTriCu: string; giaTri: string };
type Ts = { id?: string; nhom?: string | null; ten: string; giaTri: string; [k: string]: unknown };

const SLUG = "novastar-h2";
const DONG = (): Dong[] => JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/thong-so-h2-ds/thay.json"), "utf8"));

async function lay(payload: MigrateUpArgs["payload"], req: MigrateUpArgs["req"]) {
  return (await payload.find({ collection: "san-pham", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true, select: { thongSo: true } }))
    .docs[0] as unknown as { id: number; thongSo?: Ts[] | null } | undefined;
}

async function doi(payload: MigrateUpArgs["payload"], req: MigrateUpArgs["req"], len: boolean) {
  const sp = await lay(payload, req);
  if (!sp) return;
  const ds = DONG();
  let n = 0;
  const ts = (sp.thongSo ?? []).map((h, i) => {
    const d = ds.find((x) => x.thuTu === i + 1);
    if (!d || (h.nhom ?? null) !== d.nhom) return h;
    const [tenTu, gtTu, tenDen, gtDen] = len ? [d.tenCu, d.giaTriCu, d.ten, d.giaTri] : [d.ten, d.giaTri, d.tenCu, d.giaTriCu];
    if (h.ten !== tenTu || h.giaTri !== gtTu) return h;
    n++;
    return { ...h, ten: tenDen, giaTri: gtDen };
  });
  if (!n) {
    payload.logger.info(`thong_so_h2_danh_sach ${len ? "up" : "down"}: không có dòng nào khớp, giữ nguyên`);
    return;
  }
  await payload.update({ collection: "san-pham", id: sp.id, data: { thongSo: ts } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info(`thong_so_h2_danh_sach ${len ? "up" : "down"}: ${n} dòng`);
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  await doi(payload, req, true);
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  await doi(payload, req, false);
}
