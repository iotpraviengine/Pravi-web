import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh, lượt cuối trang hãng): thay câu "Thương hiệu hàng đầu thế giới…" bằng mô tả cụ thể hãng làm thiết bị gì.
 * Mạnh 30/11: bỏ "(Tây An, Trung Quốc)" khỏi câu. Nguồn: novastar.tech/page/aboutUs.html (Xi'an NovaStar Tech, thành lập 2008 tại Tây An; dòng sản phẩm "LED display
 * synchronous control systems, point-to-point calibration systems, cloud-based management services") và dữ liệu SKV (sản phẩm
 * NovaStar SKV đang bán thuộc hai loại: bộ xử lý hình ảnh, card nhận). Chỉ ghi khi còn đúng câu cũ (đã sửa tay thì giữ).
 */
const CU = "Thương hiệu hàng đầu thế giới về hệ thống điều khiển và xử lý hình ảnh cho màn hình LED.";
const MOI =
  "NovaStar phát triển hệ thống điều khiển cho màn hình LED: bộ xử lý hình ảnh, bộ điều khiển, card nhận tín hiệu, giải pháp cân chỉnh từng điểm ảnh và phần mềm quản lý qua đám mây.";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "novastar" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; gioiThieu?: string | null }
    | undefined;
  if (!th || (th.gioiThieu ?? "").trim() !== CU) {
    payload.logger.info("mo_ta_ngan_novastar: không có hãng hoặc mô tả đã sửa tay, bỏ qua");
    return;
  }
  await payload.update({ collection: "thuong-hieu", id: th.id, data: { gioiThieu: MOI } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info("mo_ta_ngan_novastar: đã thay mô tả ngắn");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS.
}
