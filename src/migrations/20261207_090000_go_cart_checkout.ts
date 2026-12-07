import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 07/12 (rà soát moi, người dùng chọn sửa): /cart/ và /checkout/ là trang WooCommerce sót lại, chỉ có tiêu đề tiếng Anh
 * "Cart"/"Checkout" nhưng vẫn xuất bản và nằm trong sitemap. Đưa về bản nháp, URL cũ 301 về /san-pham/ (giữ URL cũ, không 404).
 * Cách làm như bo_kystar: đóng vai quản trị lúc chạy để hook vòng đời URL tự tạo chuyển hướng và ghi nhật ký. Chạy lại an toàn.
 */
const SLUG = ["cart", "checkout"];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const slug of SLUG) {
    const r = await payload.find({ collection: "trang", where: { slug: { equals: slug } }, limit: 1, depth: 0, req, overrideAccess: true });
    const t = r.docs[0] as unknown as { id: number; _status?: string } | undefined;
    if (!t || t._status !== "published") continue;
    const cu = req.user;
    req.user = { ...(cu ?? {}), vaiTro: "quan-tri", collection: "nguoi-dung" } as never;
    try {
      await payload.update({ collection: "trang", id: t.id, data: { _status: "draft", cachGo: "gop", dichKhiGo: "/san-pham/" } as never, depth: 0, req, overrideAccess: true });
    } finally {
      req.user = cu;
    }
    payload.logger.info(`go_cart_checkout: /${slug}/ → bản nháp, 301 về /san-pham/`);
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info("go_cart_checkout: không xuất bản lại trang rỗng");
  // Không xuất bản lại trang rỗng: chuyển hướng là dữ liệu biên tập, gỡ tay trong CMS nếu cần.
}
