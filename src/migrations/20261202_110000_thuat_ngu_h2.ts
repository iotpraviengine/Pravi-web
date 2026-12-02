import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 02/12 (Mạnh: "thống nhất thuật ngữ… làm H2 trước"): NovaStar H2 — thuật ngữ thiết bị xử lý hình ảnh theo GLOSSARY.md
 * (Input / Output / layer / card), chỉ trên trang H2:
 * - Bảng thông số: tên nhóm, nhãn và chữ trong giá trị (du-lieu/thuat-ngu-h2/thong-so.json). Không đổi số, đơn vị, mã card,
 *   tên tài liệu; mỗi dòng chỉ đổi khi còn ĐÚNG nhóm + nhãn + giá trị cũ. "Module nguồn" → "Module nguồn điện" (H_800W power),
 *   "nguồn vào" → "nguồn tín hiệu Input" để phân biệt nguồn điện với nguồn tín hiệu.
 * - Đặc điểm nổi bật: cùng thuật ngữ; xếp 3 đặc điểm quyết định chọn máy lên đầu (tải điểm ảnh → cỡ màn kéo được; tín hiệu
 *   Input tới 8K → nguồn nhận được; card cắm rút → cấu hình, giá theo card) — điện thoại hiện sẵn 3 mục đầu.
 * KHÔNG đụng "Thông số cho báo giá" (văn bản kinh doanh đã duyệt) — thuật ngữ ở đó báo riêng. Chạy lại an toàn.
 */
type DongTs = { thuTu: number; nhomCu: string | null; nhom: string | null; tenCu: string; ten: string; giaTriCu: string; giaTri: string };
type Ts = { id?: string; nhom?: string | null; ten: string; giaTri: string; [k: string]: unknown };
type Dd = { id?: string; tieuDe: string; moTa?: string | null; nguonTaiLieu?: unknown };

const SLUG = "novastar-h2";
// Đặc điểm: [tiêu đề cũ, tiêu đề mới, mô tả mới], theo thứ tự hiển thị mới; MO_TA_CU để lùi đúng.
const DAC_DIEM: [string, string, string][] = [
  ["26 triệu điểm ảnh qua cổng mạng", "Tải 26 triệu điểm ảnh qua cổng mạng", "Hai card H_20xRJ45 tải 26 triệu điểm ảnh; card quang H_4xfiber (enhanced) tới 52 triệu."],
  ["Nguồn vào tới 8K", "Tín hiệu Input tới 8K", "HDMI 2.1, DP 1.4 tới 8192×4320@30Hz; 12G-SDI, ST 2110, NDI tới 4K@60Hz; 8-bit, 10-bit, HDR10, HLG."],
  ["Thẻ cắm rút, thay nóng", "Card cắm rút, thay nóng", "4 khe card Input, 2 khe card Output, thay card khi máy đang chạy; chọn card theo nguồn tín hiệu và màn của từng công trình."],
  ["32 lớp, 2.000 preset", "32 layer, 2.000 preset", "Mỗi card 16 layer 2K; chuyển preset dưới 60 ms, chọn Fade hoặc Cut, phát theo lịch."],
  ["Trễ thấp nhất 1 khung hình", "Trễ thấp nhất 1 khung hình", "Từ nguồn tín hiệu Input tới card nhận; mỗi màn có độ phân giải Output riêng, ghép đồng bộ khung."],
  ["Dự phòng và giám sát", "Dự phòng và giám sát", "Dự phòng giữa thiết bị, nguồn tín hiệu Input, card phát, cổng mạng; màn LCD 3,5 inch báo cổng, quạt, nhiệt độ."],
];

const MO_TA_CU: Record<string, string> = {
  "26 triệu điểm ảnh qua cổng mạng": "Hai thẻ H_20xRJ45 tải 26 triệu điểm ảnh; thẻ quang H_4xfiber (enhanced) tới 52 triệu.",
  "Nguồn vào tới 8K": "HDMI 2.1, DP 1.4 tới 8192×4320@30Hz; 12G-SDI, ST 2110, NDI tới 4K@60Hz. 8-bit, 10-bit, HDR10, HLG.",
  "Thẻ cắm rút, thay nóng": "4 khe thẻ vào, 2 khe thẻ ra; thay thẻ khi máy đang chạy. Chọn thẻ theo nguồn và theo màn của từng công trình.",
  "32 lớp, 2.000 preset": "Mỗi thẻ 16 lớp 2K; chuyển preset dưới 60 ms, chọn Fade hoặc Cut, phát theo lịch.",
  "Trễ thấp nhất 1 khung hình": "Từ nguồn vào tới card nhận. Mỗi màn có độ phân giải ra riêng, ghép đồng bộ khung.",
  "Dự phòng và giám sát": "Dự phòng giữa thiết bị, nguồn vào, thẻ phát, cổng mạng; màn LCD 3,5 inch báo cổng, quạt, nhiệt độ."
};
const THU_TU_CU = ["Thẻ cắm rút, thay nóng", "Nguồn vào tới 8K", "26 triệu điểm ảnh qua cổng mạng", "32 lớp, 2.000 preset", "Trễ thấp nhất 1 khung hình", "Dự phòng và giám sát"];

async function lay(payload: MigrateUpArgs["payload"], req: MigrateUpArgs["req"]) {
  return (await payload.find({ collection: "san-pham", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true, select: { thongSo: true, diemNoiBat: true } }))
    .docs[0] as unknown as { id: number; thongSo?: Ts[] | null; diemNoiBat?: Dd[] | null } | undefined;
}
const DONG = (): DongTs[] => JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/thuat-ngu-h2/thong-so.json"), "utf8"));

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const sp = await lay(payload, req);
  if (!sp) return;
  let doiTs = 0;
  const ts = (sp.thongSo ?? []).map((h, i) => {
    const d = DONG().find((x) => x.thuTu === i + 1);
    if (!d || (h.nhom ?? null) !== d.nhomCu || h.ten !== d.tenCu || h.giaTri !== d.giaTriCu) return h;
    doiTs++;
    return { ...h, nhom: d.nhom, ten: d.ten, giaTri: d.giaTri };
  });
  const dd0 = sp.diemNoiBat ?? [];
  const coDuDd = DAC_DIEM.every(([cu]) => dd0.some((x) => x.tieuDe === cu)) && dd0.length === DAC_DIEM.length;
  const dd = coDuDd ? DAC_DIEM.map(([cu, tieuDe, moTa]) => ({ ...dd0.find((x) => x.tieuDe === cu)!, tieuDe, moTa })) : dd0;
  if (!doiTs && !coDuDd) {
    payload.logger.info("thuat_ngu_h2: đã đổi hoặc dữ liệu khác, giữ nguyên");
    return;
  }
  await payload.update({ collection: "san-pham", id: sp.id, data: { thongSo: ts, diemNoiBat: dd } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info(`thuat_ngu_h2: ${doiTs} dòng thông số, đặc điểm ${coDuDd ? "đã đổi" : "giữ nguyên"}`);
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  const sp = await lay(payload, req);
  if (!sp) return;
  const ts = (sp.thongSo ?? []).map((h, i) => {
    const d = DONG().find((x) => x.thuTu === i + 1);
    return d && (h.nhom ?? null) === d.nhom && h.ten === d.ten && h.giaTri === d.giaTri ? { ...h, nhom: d.nhomCu, ten: d.tenCu, giaTri: d.giaTriCu } : h;
  });
  const dd0 = sp.diemNoiBat ?? [];
  const cuTheoMoi = new Map(DAC_DIEM.map(([cu, moi]) => [moi, cu]));
  const dd = dd0
    .map((x) => (cuTheoMoi.has(x.tieuDe) ? { ...x, tieuDe: cuTheoMoi.get(x.tieuDe)!, moTa: MO_TA_CU[cuTheoMoi.get(x.tieuDe)!] } : x))
    .sort((a, b) => THU_TU_CU.indexOf(a.tieuDe) - THU_TU_CU.indexOf(b.tieuDe));
  await payload.update({ collection: "san-pham", id: sp.id, data: { thongSo: ts, diemNoiBat: dd } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
}
