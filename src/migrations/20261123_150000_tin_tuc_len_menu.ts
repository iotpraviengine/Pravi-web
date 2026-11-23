import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 23/11 (người dùng: "trang tin tức không hề thấy truy cập từ menu"): đưa mục Tin tức từ chân trang (mucChan) lên menu đầu
 * trang, đứng ngay sau Dự án, là liên kết thẳng tới /tin-tuc/ (không menu xổ). Chạy lại an toàn: đã có /tin-tuc/ trong menu
 * đầu trang thì không làm gì.
 */
type Muc = { nhan: string; url: string; tuDong?: string | null; con?: { nhan: string; url: string }[] | null; id?: string };
const bo = ({ id: _id, ...m }: Muc) => ({ ...m, con: (m.con ?? []).map(({ nhan, url }) => ({ nhan, url })) });

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const g = (await payload.findGlobal({ slug: "dieu-huong", depth: 0, req, overrideAccess: true })) as unknown as { muc?: Muc[] | null; mucChan?: Muc[] | null };
  const muc = (g.muc ?? []).map(bo);
  if (!muc.length || muc.some((m) => m.url === "/tin-tuc/")) {
    payload.logger.info("tin_tuc_len_menu: bỏ qua (menu rỗng dùng mặc định, hoặc đã có Tin tức)");
    return;
  }
  const tin = { nhan: "Tin tức", url: "/tin-tuc/", tuDong: "khong", con: [] };
  const sauDuAn = muc.findIndex((m) => m.url === "/cong-trinh/");
  muc.splice(sauDuAn >= 0 ? sauDuAn + 1 : muc.length, 0, tin);
  const mucChan = (g.mucChan ?? []).map(bo).filter((m) => m.url !== "/tin-tuc/");
  await payload.updateGlobal({ slug: "dieu-huong", data: { muc, mucChan } as never, depth: 0, req, overrideAccess: true });
  payload.logger.info("tin_tuc_len_menu: đã thêm Tin tức vào menu đầu trang");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa lại trong trang quản trị (Điều hướng) hoặc khôi phục bản sao lưu.
}
