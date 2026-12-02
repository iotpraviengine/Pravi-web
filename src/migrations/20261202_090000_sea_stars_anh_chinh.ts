import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 02/12 (Fable 5.2 rà trang mẫu, Mạnh: "Sửa trên local"): Sea Stars Hạ Long — ảnh chính đang là ảnh còn giàn giáo, màn bọc
 * nylon → đổi ảnh đại diện sang "Màn LED sảnh đang trình chiếu" (màn chiếm trọn khung, không giàn giáo); bỏ ảnh "Tổ hợp khách
 * sạn Sea Stars Hạ Long" ở nhóm Khác (ảnh tiêu đề có chữ, trùng ảnh bìa video).
 * Chỉ đổi khi album còn đúng như migration 20261201_140100 đã ghi (ảnh đại diện vẫn là "Màn LED sảnh khách sạn"). Chạy lại an toàn.
 */
const SLUG = "skv-thi-cong-he-thong-7-man-hinh-led-tai-to-hop-khach-san-5-sea-stars-ha-long";
const BIA_CU = "Màn LED sảnh khách sạn";
const BIA_MOI = "Màn LED sảnh đang trình chiếu";
const BO = "Tổ hợp khách sạn Sea Stars Hạ Long";

type Anh = { id?: string; anh?: number | { id: number } | null; duongDan?: string | null; loai?: string | null; chuThich?: string | null; laBia?: boolean | null };

async function lay(payload: MigrateUpArgs["payload"], req: MigrateUpArgs["req"]) {
  const bai = (await payload.find({ collection: "bai-viet", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true, select: { slug: true } })).docs[0];
  if (!bai) return null;
  const ct = (await payload.find({ collection: "cong-trinh", where: { baiViet: { equals: bai.id } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; album?: Anh[] | null }
    | undefined;
  return ct ?? null;
}
const gon = (a: Anh) => ({ ...a, anh: a.anh && typeof a.anh === "object" ? a.anh.id : a.anh });

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ct = await lay(payload, req);
  const album = ct?.album ?? [];
  if (!ct || album.find((a) => a.laBia)?.chuThich !== BIA_CU || !album.some((a) => a.chuThich === BIA_MOI)) {
    payload.logger.info("sea_stars_anh_chinh: album đã khác, giữ nguyên");
    return;
  }
  const moi = album.filter((a) => a.chuThich !== BO).map((a) => gon({ ...a, laBia: a.chuThich === BIA_MOI }));
  await payload.update({ collection: "cong-trinh", id: ct.id, data: { album: moi } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info("sea_stars_anh_chinh: đã đổi ảnh đại diện, bỏ 1 ảnh trùng");
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  // Trả ảnh đại diện cũ (ảnh tiêu đề đã bỏ không thêm lại; chạy lại 140100 trên hồ sơ trống nếu cần đủ album gốc).
  const ct = await lay(payload, req);
  const album = ct?.album ?? [];
  if (!ct || album.find((a) => a.laBia)?.chuThich !== BIA_MOI) return;
  await payload.update({
    collection: "cong-trinh",
    id: ct.id,
    data: { album: album.map((a) => gon({ ...a, laBia: a.chuThich === BIA_CU })) } as never,
    depth: 0,
    req,
    overrideAccess: true,
    context: { nhapWordPress: true },
  });
}
