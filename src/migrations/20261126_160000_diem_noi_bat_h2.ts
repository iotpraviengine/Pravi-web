import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 26/11 (người dùng duyệt bản mẫu H2): 6 ô "Đặc điểm nổi bật" của NovaStar H2, tóm từ bảng thông số hãng
 * "NovaStar H2 Video Wall Splicer Specifications" (V1.17.0, 30/05/2026). Chỉ ghi khi sản phẩm chưa có ô nào. Chạy lại an toàn.
 */
const DAC_DIEM: [string, string][] = [
  ["Thẻ cắm rút, thay nóng", "4 khe thẻ vào, 2 khe thẻ ra; thay thẻ khi máy đang chạy. Chọn thẻ theo nguồn và theo màn của từng công trình."],
  ["Nguồn vào tới 8K", "HDMI 2.1, DP 1.4 tới 8192×4320@30Hz; 12G-SDI, ST 2110, NDI tới 4K@60Hz. 8-bit, 10-bit, HDR10, HLG."],
  ["26 triệu điểm ảnh qua cổng mạng", "Hai thẻ H_20xRJ45 tải 26 triệu điểm ảnh; thẻ quang H_4xfiber (enhanced) tới 52 triệu."],
  ["32 lớp, 2.000 preset", "Mỗi thẻ 16 lớp 2K; chuyển preset dưới 60 ms, chọn Fade hoặc Cut, phát theo lịch."],
  ["Trễ thấp nhất 1 khung hình", "Từ nguồn vào tới card nhận. Mỗi màn có độ phân giải ra riêng, ghép đồng bộ khung."],
  ["Dự phòng và giám sát", "Dự phòng giữa thiết bị, nguồn vào, thẻ phát, cổng mạng; màn LCD 3,5 inch báo cổng, quạt, nhiệt độ."],
];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const sp = (await payload.find({ collection: "san-pham", where: { and: [{ slug: { equals: "novastar-h2" } }, { _status: { equals: "published" } }] }, limit: 1, depth: 0, req, overrideAccess: true, select: { diemNoiBat: true } })).docs[0] as
    | { id: number; diemNoiBat?: unknown[] | null }
    | undefined;
  const tl = (await payload.find({ collection: "tai-lieu", where: { ten: { equals: "NovaStar H2 Video Wall Splicer Specifications" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as
    | { id: number }
    | undefined;
  if (!sp || !tl) return void payload.logger.info("diem_noi_bat_h2: không thấy H2 hoặc tài liệu thông số, bỏ qua");
  if (sp.diemNoiBat?.length) return void payload.logger.info("diem_noi_bat_h2: H2 đã có đặc điểm, giữ nguyên");
  await payload.update({
    collection: "san-pham",
    id: sp.id,
    data: { diemNoiBat: DAC_DIEM.map(([tieuDe, moTa]) => ({ tieuDe, moTa, nguonTaiLieu: tl.id })) } as never,
    depth: 0,
    req,
    overrideAccess: true,
    context: { heThong: true, nhapWordPress: true },
  });
  payload.logger.info("diem_noi_bat_h2: đã ghi 6 đặc điểm");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ.
}
