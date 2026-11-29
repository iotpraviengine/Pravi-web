import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 29/11 (Mạnh): "Màn hình LED Bay FilmBase xếp vào chung với màn hình led muxwave" → nhóm "Màn LED trong suốt & poster"
 * (man-led-trong-suot-poster, tạo bởi 20261128_160000). Bỏ quan hệ man-hinh-led, thêm nhóm đích + Linh kiện màn LED, giữ nhóm
 * hãng. Theo slug; không có thì bỏ qua. Chạy lại an toàn.
 */
type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : x == null ? null : Number(x));

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const nh = await payload.find({ collection: "nhom-san-pham", where: { slug: { in: ["man-led-trong-suot-poster", "phu-kien-man-led", "man-hinh-led", "man-hinh-led-trong-suot"] } }, limit: 10, depth: 0, req, overrideAccess: true, select: { slug: true } });
  const id = new Map((nh.docs as unknown as { id: number; slug: string }[]).map((n) => [n.slug, Number(n.id)]));
  const dich = id.get("man-led-trong-suot-poster");
  const pk = id.get("phu-kien-man-led");
  if (!dich || !pk) {
    payload.logger.warn("bay_filmbase: chưa có nhóm đích, bỏ qua");
    return;
  }
  const bo = new Set([id.get("man-hinh-led"), id.get("man-hinh-led-trong-suot")].filter((x): x is number => x !== undefined));
  const r = await payload.find({ collection: "san-pham", where: { slug: { equals: "man-hinh-led-bay-filmbase" } }, limit: 1, depth: 0, req, overrideAccess: true, select: { nhomChinh: true, nhom: true } });
  const sp = r.docs[0] as unknown as { id: number; nhomChinh?: Ref; nhom?: Ref[] | null } | undefined;
  if (!sp) {
    payload.logger.info("bay_filmbase: không có sản phẩm, bỏ qua");
    return;
  }
  if (idCua(sp.nhomChinh) === dich) return;
  const nhom = [...new Set([...(sp.nhom ?? []).map(idCua).filter((x): x is number => x !== null && !bo.has(x)), dich, pk])];
  await payload.update({ collection: "san-pham", id: sp.id, data: { nhomChinh: dich, nhom, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info("bay_filmbase: Màn hình LED Bay FilmBase → Màn LED trong suốt & poster");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS nếu cần.
}
