import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 26/11 (chuẩn bị thay skv.lighting): global Cấu hình chưa có email nhận báo giá → đơn lưu nhưng không ai được báo.
 * Đặt info@skv.lighting (email liên hệ duy nhất của SKV). Chỉ đặt khi danh sách đang trống; đã có thì giữ nguyên.
 */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const g = (await payload.findGlobal({ slug: "cau-hinh", depth: 0, req, overrideAccess: true })) as { emailNhanBaoGia?: { email?: string }[] | null };
  if ((g.emailNhanBaoGia ?? []).some((x) => x.email)) {
    payload.logger.info("email nhận báo giá: đã có, giữ nguyên");
    return;
  }
  await payload.updateGlobal({ slug: "cau-hinh", data: { emailNhanBaoGia: [{ email: "info@skv.lighting" }] } as never, req, overrideAccess: true, context: { heThong: true } });
  payload.logger.info("email nhận báo giá: đặt info@skv.lighting");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Cấu hình) nếu cần.
}
