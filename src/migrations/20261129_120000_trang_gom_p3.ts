import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

import { khoaUrl } from "../hooks/giaoDichUrl";
import { khoPayload } from "../hooks/khoPayload";

/**
 * 29/11 (Mạnh duyệt "phương án trang gom", thao-luan-web-sep/phuong-an-trang-gom.md): trang thử đầu tiên.
 * "/man-hinh-led-p3-trong-nha/" là bài SEO cũ nằm lẫn trong bảng sản phẩm (sản phẩm 123, chưa rõ hãng, không có thông số
 * đối chiếu; 16 bài viết dẫn tới). Đổi thành TRANG GOM, GIỮ NGUYÊN URL:
 * 1. Tạo nhóm "Màn hình LED P3 trong nhà" cùng slug, loại "khac" (không tự hiện ở menu, chờ sếp chốt chỗ đặt các trang gom).
 *    Nội dung mở đầu + cách chọn ở src/lib/noi-dung-trang.json (khối "nhom").
 * 2. Chuyển dòng Đường dẫn của slug từ san-pham:<id> sang nhom-san-pham:<nhóm mới> — URL vẫn 200, không chuyển hướng.
 * 3. Đưa sản phẩm cũ vào thùng rác SAU khi đã gỡ dòng Đường dẫn của nó → hook vòng đời URL không sinh 301/410.
 * 4. Xuất bản nhóm (dòng Đường dẫn đã đúng slug → hook không làm gì thêm).
 * 5. Gắn thêm nhóm gom vào các sản phẩm thật quanh P3 trong nhà (không đổi nhóm chính). Căn cứ: phần mềm báo giá SKV
 *    (gói FDE: BTQ030S, BTX-FL030A, BSL-391A là màn trong nhà), thông số đã đối chiếu (MUXWAVE môi trường "trong nhà",
 *    bước 3,91), tên model ghi "Indoor" (Lemass, SKV).
 * Chạy lại an toàn: mỗi bước kiểm trạng thái trước khi làm. Sản phẩm không tìm thấy thì bỏ qua và ghi log.
 */
const SLUG = "man-hinh-led-p3-trong-nha";
const TEN = "Màn hình LED P3 trong nhà";
const SP_VAO = [
  "module-led-boe-btq030",
  "module-led-boe-btx-fl030a",
  "module-cabin-led-boe-bsl-391",
  "muxwave-m3",
  "muxwave-a3",
  "muxwave-f3",
  "man-hinh-led-muxwave-m3-pro",
  "man-hinh-led-muxwave-s3",
  "man-hinh-led-muxwave-p3-poster-led",
  "module-led-lemass-msg-p3-0-indoor",
  "module-led-lemass-msg-soft-p3-indoor",
  "module-led-p3-indoor",
];

type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : x == null ? null : Number(x));
const CTX = { nhapWordPress: true };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const log = (s: string) => payload.logger.info(`trang_gom_p3: ${s}`);
  await khoaUrl(req);
  const kho = khoPayload(payload, req);

  // 1. Nhóm gom (tạo bản nháp để hook URL chưa đụng tới slug đang thuộc sản phẩm).
  const daCo = await payload.find({ collection: "nhom-san-pham", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true, trash: true, draft: true });
  let idGom = daCo.docs[0] ? Number(daCo.docs[0].id) : null;
  if (idGom && (daCo.docs[0] as { deletedAt?: string | null }).deletedAt)
    throw new Error(`trang_gom_p3: nhóm #${idGom} cùng slug đang ở thùng rác — kiểm tay trước khi chạy lại.`);
  if (!idGom) {
    const tao = await payload.create({
      collection: "nhom-san-pham",
      data: { ten: TEN, slug: SLUG, loaiNhom: "khac", thuTu: 100, canDuyetVan: false, _status: "draft" } as never,
      draft: true,
      depth: 0,
      req,
      overrideAccess: true,
      context: CTX,
    });
    idGom = Number(tao.id);
    log(`tạo nhóm #${idGom} (nháp)`);
  }

  // 2. Dòng Đường dẫn: san-pham → nhom-san-pham. Proxy xét chuyển hướng TRƯỚC dòng URL (src/proxy.ts), nên một chuyển
  //    hướng còn sót trên slug này làm URL thành 301/410 — chỉ gỡ khi đó là của chính sản phẩm cũ, còn lại dừng (Codex 29/11).
  const dd = await kho.timDuongDanTheoSlug(SLUG);
  const ch = await kho.timChuyenHuongTheoTu(SLUG);
  if (ch) {
    const cuaSpCu = Boolean(ch.thucThe) && (dd?.loai === "san-pham" ? ch.thucThe === `san-pham:${dd.tro}` : String(ch.thucThe).startsWith("san-pham:"));
    if (!cuaSpCu) throw new Error(`trang_gom_p3: /${SLUG}/ có chuyển hướng ${ch.lyDo} → ${ch.den ?? "410"} (thực thể ${ch.thucThe ?? "?"}) — dừng để kiểm tay.`);
    await kho.xoaChuyenHuong(ch.id);
    log(`gỡ chuyển hướng cũ của ${ch.thucThe} trên /${SLUG}/`);
  }
  let idSpCu: number | null = null;
  if (dd && dd.loai === "san-pham") {
    idSpCu = Number(dd.tro);
    await kho.xoaDuongDan(dd.id);
    await kho.themDuongDan({ slug: dd.slug, loai: "nhom-san-pham", tro: String(idGom) });
    await kho.tangPhienBan();
    log(`đường dẫn /${SLUG}/: san-pham:${idSpCu} → nhom-san-pham:${idGom}`);
  } else if (dd && !(dd.loai === "nhom-san-pham" && Number(dd.tro) === idGom)) {
    throw new Error(`trang_gom_p3: /${SLUG}/ đang thuộc ${dd.loai}:${dd.tro}, không phải sản phẩm — dừng để kiểm tay.`);
  } else if (!dd) {
    await kho.themDuongDan({ slug: SLUG, loai: "nhom-san-pham", tro: String(idGom) });
    await kho.tangPhienBan();
    log(`đường dẫn /${SLUG}/ chưa có → gắn cho nhóm #${idGom}`);
  }

  // 3. Sản phẩm cũ cùng slug vào thùng rác (dòng Đường dẫn của nó đã gỡ ở bước 2 → không sinh chuyển hướng).
  const spCu = await payload.find({ collection: "san-pham", where: { slug: { equals: SLUG } }, limit: 5, depth: 0, req, overrideAccess: true, select: { slug: true } });
  for (const sp of spCu.docs as unknown as { id: number }[]) {
    if (idSpCu !== null && Number(sp.id) !== idSpCu) log(`chú ý: sản phẩm #${sp.id} cùng slug khác id đường dẫn cũ (${idSpCu})`);
    await payload.update({ collection: "san-pham", id: sp.id, data: { deletedAt: new Date().toISOString() } as never, depth: 0, req, overrideAccess: true, context: CTX });
    log(`sản phẩm #${sp.id} vào thùng rác`);
  }

  // 4. Xuất bản nhóm gom.
  const gom = (await payload.findByID({ collection: "nhom-san-pham", id: idGom, depth: 0, req, overrideAccess: true, draft: false, disableErrors: true })) as { _status?: string } | null;
  if (gom?._status !== "published") {
    await payload.update({ collection: "nhom-san-pham", id: idGom, data: { _status: "published" } as never, depth: 0, req, overrideAccess: true, context: CTX });
    log(`xuất bản nhóm #${idGom}`);
  }

  // 5. Gắn sản phẩm thật vào nhóm gom (giữ nguyên nhóm chính và các nhóm khác).
  const r = await payload.find({ collection: "san-pham", where: { slug: { in: SP_VAO } }, limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { slug: true, nhom: true } });
  let n = 0;
  for (const sp of r.docs as unknown as { id: number; slug: string; nhom?: Ref[] | null }[]) {
    const cu = (sp.nhom ?? []).map(idCua).filter((x): x is number => x !== null && !Number.isNaN(x));
    if (cu.includes(idGom)) continue;
    await payload.update({ collection: "san-pham", id: sp.id, data: { nhom: [...cu, idGom], _status: "published" } as never, depth: 0, req, overrideAccess: true, context: CTX });
    n++;
  }
  const thieu = SP_VAO.filter((s) => !(r.docs as unknown as { slug: string }[]).some((d) => d.slug === s));
  log(`gắn ${n} sản phẩm vào nhóm gom${thieu.length ? `; không có: ${thieu.join(", ")}` : ""}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: quay lui bằng bản sao lưu CSDL (pg_dump trước khi đổi ảnh).
}
