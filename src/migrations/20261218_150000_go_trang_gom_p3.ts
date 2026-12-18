import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 18/12 (Mạnh: "Chuyển P3 sang trang Màn hình LED trong nhà"): bỏ trang gom /man-hinh-led-p3-trong-nha/ (tạo 29/11, migration
 * 20261129_120000_trang_gom_p3). URL cũ có 44 lượt nhấp Google nên không gỡ hẳn: 301 về /man-hinh-led-trong-nha/.
 * 1. Gỡ nhóm gom khỏi các sản phẩm đã gắn thêm (không đụng nhóm chính; sản phẩm chỉ có mỗi nhóm này thì dừng để kiểm tay).
 * 2. Đưa nhóm về bản nháp, cách gỡ "gộp" tới /man-hinh-led-trong-nha/ — đóng vai quản trị như go_cart_checkout để hook vòng
 *    đời URL tự tạo chuyển hướng và ghi nhật ký. Chạy lại an toàn.
 */
const SLUG = "man-hinh-led-p3-trong-nha";
const DICH = "/man-hinh-led-trong-nha/";
const CTX = { nhapWordPress: true };

type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : x == null ? null : Number(x));

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const log = (s: string) => payload.logger.info(`go_trang_gom_p3: ${s}`);
  const r = await payload.find({ collection: "nhom-san-pham", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true });
  const gom = r.docs[0] as unknown as { id: number; _status?: string } | undefined;
  if (!gom) {
    log("không có nhóm gom — bỏ qua");
    return;
  }
  const idGom = Number(gom.id);

  // 1. Gỡ nhóm gom khỏi sản phẩm (gồm cả bản nháp để không còn tham chiếu tới nhóm sắp về nháp).
  const sp = await payload.find({ collection: "san-pham", where: { nhom: { in: [idGom] } }, limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { slug: true, nhom: true, nhomChinh: true } });
  let n = 0;
  for (const d of sp.docs as unknown as { id: number; slug: string; nhom?: Ref[] | null; nhomChinh?: Ref }[]) {
    const con = (d.nhom ?? []).map(idCua).filter((x): x is number => x !== null && !Number.isNaN(x) && x !== idGom);
    if (!con.length || idCua(d.nhomChinh) === idGom) throw new Error(`go_trang_gom_p3: sản phẩm ${d.slug} chỉ thuộc nhóm gom hoặc lấy nó làm nhóm chính — kiểm tay.`);
    await payload.update({ collection: "san-pham", id: d.id, data: { nhom: con } as never, depth: 0, req, overrideAccess: true, context: CTX });
    n++;
  }
  log(`gỡ nhóm gom khỏi ${n} sản phẩm`);

  // 2. Nhóm về nháp, 301 tới trang Màn hình LED trong nhà.
  if (gom._status !== "published") {
    log("nhóm gom đã là bản nháp — bỏ qua bước chuyển hướng");
    return;
  }
  const cu = req.user;
  req.user = { ...(cu ?? {}), vaiTro: "quan-tri", collection: "nguoi-dung" } as never;
  try {
    await payload.update({ collection: "nhom-san-pham", id: idGom, data: { _status: "draft", cachGo: "gop", dichKhiGo: DICH } as never, depth: 0, req, overrideAccess: true });
  } finally {
    req.user = cu;
  }
  log(`/${SLUG}/ → bản nháp, 301 về ${DICH}`);
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // Không dựng lại trang gom: quay lui bằng bản sao lưu CSDL (pg_dump trước khi đổi ảnh).
  payload.logger.info("go_trang_gom_p3: không tự dựng lại trang gom");
}
