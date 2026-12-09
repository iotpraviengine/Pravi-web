import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 09/12 — đi kèm 20261209_100000_giai_phap_khong_gian_moi: menu "Giải pháp" (global Điều hướng, mục con nhập tay; trang hub
 * /giai-phap/ dựng lưới ô từ chính danh sách này). Ô Trường học đang trỏ bài tư vấn /giai-phap-man-hinh-led-truong-hoc/ →
 * trỏ trang giải pháp mới; thêm Thể thao, công cộng và Nhà hàng, tiệc cưới sau Quảng cáo. Chỉ ghi khi danh sách còn đúng như
 * cũ (đã sửa tay trong quản trị thì giữ nguyên).
 */
const CU_TRUONG_HOC = "/giai-phap-man-hinh-led-truong-hoc/";
const MOI = [
  { nhan: "Màn hình LED thể thao, công cộng", url: "/man-hinh-led-the-thao-cong-cong/" },
  { nhan: "Màn hình LED nhà hàng, tiệc cưới", url: "/man-hinh-led-nha-hang-tiec-cuoi/" },
];

type Muc = { nhan: string; url: string; tuDong?: string | null; con?: { id?: string; nhan: string; url: string }[] | null };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const g = (await payload.findGlobal({ slug: "dieu-huong", depth: 0, req, overrideAccess: true })) as unknown as { muc?: Muc[] | null };
  const muc = g.muc ?? [];
  const gp = muc.find((m) => m.url === "/giai-phap/");
  if (!gp?.con?.length) {
    payload.logger.info("menu_giai_phap_khong_gian: không có menu Giải pháp nhập tay, bỏ qua");
    return;
  }
  if (gp.con.some((c) => MOI.some((x) => x.url === c.url))) {
    payload.logger.info("menu_giai_phap_khong_gian: đã có, giữ nguyên");
    return;
  }
  const con = gp.con.map((c) => (c.url === CU_TRUONG_HOC ? { ...c, url: "/man-hinh-led-truong-hoc/" } : c));
  const sau = con.findIndex((c) => c.url === "/man-hinh-led-quang-cao/");
  con.splice(sau >= 0 ? sau + 1 : con.length, 0, ...MOI);
  gp.con = con.slice(0, 12);
  await payload.updateGlobal({ slug: "dieu-huong", data: { muc } as never, depth: 0, req, overrideAccess: true });
  payload.logger.info("menu_giai_phap_khong_gian: đã cập nhật menu Giải pháp");
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  const g = (await payload.findGlobal({ slug: "dieu-huong", depth: 0, req, overrideAccess: true })) as unknown as { muc?: Muc[] | null };
  const muc = g.muc ?? [];
  const gp = muc.find((m) => m.url === "/giai-phap/");
  if (!gp?.con) return;
  gp.con = gp.con.filter((c) => !MOI.some((x) => x.url === c.url)).map((c) => (c.url === "/man-hinh-led-truong-hoc/" ? { ...c, url: CU_TRUONG_HOC } : c));
  await payload.updateGlobal({ slug: "dieu-huong", data: { muc } as never, depth: 0, req, overrideAccess: true });
}
