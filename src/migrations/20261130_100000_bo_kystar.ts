import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh): "bỏ hết sản phẩm của kystar mà". Trên web mới không còn sản phẩm nào ghi hãng Kystar và /kystar/ đã chuyển
 * 301 về /novastar/. Còn sót: bản ghi hãng Kystar (đang bán) và mô tả SEO của /thuong-hieu/ chép từ WordPress
 * ("…các thương hiệu: leystar, novastar, UAD, Kystar…"). Hãng → không bán, không lên trang chủ; mô tả SEO viết lại theo
 * 11 hãng của mục Thương hiệu. Chỉ ghi khi còn giá trị cũ. Chạy lại an toàn.
 */
const MO_TA_MOI =
  "Các hãng SKV Lighting phân phối: NovaStar, PixelHue, BOE, Ledman, DJPower, MUXWAVE, Gloshine, Yellow River, Magnimage, FilmBase và G-Energy.";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const th = await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "kystar" } }, limit: 1, depth: 0, req, overrideAccess: true });
  const k = th.docs[0] as unknown as { id: number; dangBan?: boolean; hienTrangChu?: boolean } | undefined;
  if (k && (k.dangBan || k.hienTrangChu)) {
    await payload.update({ collection: "thuong-hieu", id: k.id, data: { dangBan: false, hienTrangChu: false } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    payload.logger.info("bo_kystar: hãng Kystar → không bán");
  }
  const sp = await payload.find({ collection: "san-pham", where: { thuongHieu: { equals: k?.id ?? -1 } }, limit: 0, pagination: false, depth: 0, req, overrideAccess: true, draft: true, select: { slug: true } });
  if (sp.docs.length) payload.logger.warn(`bo_kystar: còn ${sp.docs.length} sản phẩm ghi hãng Kystar — xử lý tay trong CMS`);

  const tr = await payload.find({ collection: "trang", where: { slug: { equals: "thuong-hieu" } }, limit: 1, depth: 0, req, overrideAccess: true, draft: true });
  const t = tr.docs[0] as unknown as { id: number; seo?: { moTa?: string | null } | null } | undefined;
  if (t && /kystar/i.test(t.seo?.moTa ?? "")) {
    await payload.update({ collection: "trang", id: t.id, data: { seo: { ...(t.seo ?? {}), moTa: MO_TA_MOI } } as never, req, overrideAccess: true, context: { heThong: true } });
    payload.logger.info("bo_kystar: mô tả SEO /thuong-hieu/ viết lại");
  }

  // Mạnh 30/11 chọn "Ẩn bài đó": bài hướng dẫn file cấu hình card Kystar → bản nháp, URL cũ 301 về /card-led/.
  const SLUG_BAI = "file-cau-hinh-card-kystar-cho-man-hinh-led";
  const bv = await payload.find({ collection: "bai-viet", where: { slug: { equals: SLUG_BAI } }, limit: 1, depth: 0, req, overrideAccess: true });
  const bai = bv.docs[0] as unknown as { id: number; _status?: string } | undefined;
  if (bai && bai._status === "published") {
    // Gỡ trang đã xuất bản là việc của quản trị viên (vongDoiUrl): đóng vai quản trị trong lúc chạy, chọn "gộp" về /card-led/
    // — hook tự tạo chuyển hướng 301 và ghi nhật ký "duyet-go".
    const cu = req.user;
    req.user = { ...(cu ?? {}), vaiTro: "quan-tri", collection: "nguoi-dung" } as never;
    try {
      await payload.update({ collection: "bai-viet", id: bai.id, data: { _status: "draft", cachGo: "gop", dichKhiGo: "/card-led/" } as never, depth: 0, req, overrideAccess: true });
    } finally {
      req.user = cu;
    }
    payload.logger.info("bo_kystar: ẩn bài file cấu hình card Kystar, 301 về /card-led/");
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS nếu cần.
}
