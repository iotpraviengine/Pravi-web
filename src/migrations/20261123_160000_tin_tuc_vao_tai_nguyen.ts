import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 23/11 (người dùng: menu chính gọn hơn): Tin tức thôi là mục riêng trên thanh điều hướng, thành mục con đầu tiên của
 * Tài nguyên; Về SKV thêm "Hoạt động doanh nghiệp" (chuyên mục đã có). URL /tin-tuc/ và URL bài viết giữ nguyên.
 * Chạy lại an toàn: chỉ thêm khi chưa có, chỉ gỡ mục cấp 1 /tin-tuc/.
 */
type Con = { nhan: string; url: string; id?: string };
type Muc = { nhan: string; url: string; tuDong?: string | null; con?: Con[] | null; id?: string };
const bo = ({ id: _id, ...m }: Muc): Muc => ({ ...m, con: (m.con ?? []).map(({ nhan, url }) => ({ nhan, url })) });

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const g = (await payload.findGlobal({ slug: "dieu-huong", depth: 0, req, overrideAccess: true })) as unknown as { muc?: Muc[] | null };
  if (!g.muc?.length) {
    payload.logger.info("tin_tuc_vao_tai_nguyen: menu rỗng (dùng mặc định trong mã), bỏ qua");
    return;
  }
  const muc = g.muc.map(bo).filter((m) => m.url !== "/tin-tuc/");
  const tn = muc.find((m) => m.url === "/tai-nguyen/");
  if (tn && !tn.con!.some((c) => c.url === "/tin-tuc/")) tn.con = [{ nhan: "Tin tức", url: "/tin-tuc/" }, ...tn.con!];
  const ve = muc.find((m) => m.url === "/ve-skv-lighting/");
  if (ve && !ve.con!.some((c) => c.url === "/hoat-dong-doanh-nghiep/")) {
    const iTd = ve.con!.findIndex((c) => c.url === "/ve-skv-lighting/tuyen-dung/");
    ve.con!.splice(iTd >= 0 ? iTd : ve.con!.length, 0, { nhan: "Hoạt động doanh nghiệp", url: "/hoat-dong-doanh-nghiep/" });
  }
  await payload.updateGlobal({ slug: "dieu-huong", data: { muc } as never, depth: 0, req, overrideAccess: true });
  payload.logger.info("tin_tuc_vao_tai_nguyen: Tin tức vào Tài nguyên, Hoạt động doanh nghiệp vào Về SKV");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong trang quản trị (Điều hướng) hoặc khôi phục bản sao lưu.
}
