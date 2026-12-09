import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 09/12 — trang giải pháp theo không gian (Mạnh chọn "Tạo 3 trang giải pháp mới"): ba ô không gian ở trang chủ chưa có trang
 * giải pháp (Trường học, cơ quan; Thể thao, công cộng; Nhà hàng, tiệc cưới) — trước đây ô dẫn tới một bài tư vấn hoặc
 * /cong-trinh/. Thêm ba nhóm loại "ứng dụng" (mục Giải pháp). Trang dựng bằng TrangNhomSanPham + src/lib/heThongKhongGian.ts:
 * dự án thật theo CongTrinh.loaiKhongGian, bài viết theo tên bài, chuỗi nhóm thiết bị. Không viết mô tả nhóm (văn chờ Mạnh
 * duyệt; trống thì đầu trang chỉ có tên). Không gắn sản phẩm vào nhóm. Chạy lại an toàn: nhóm đã có (theo slug) thì bỏ qua.
 */
const NHOM = [
  { ten: "Màn hình LED trường học", slug: "man-hinh-led-truong-hoc", thuTu: 8 },
  { ten: "Màn hình LED thể thao, công cộng", slug: "man-hinh-led-the-thao-cong-cong", thuTu: 9 },
  { ten: "Màn hình LED nhà hàng, tiệc cưới", slug: "man-hinh-led-nha-hang-tiec-cuoi", thuTu: 10 },
];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const n of NHOM) {
    const co = await payload.find({ collection: "nhom-san-pham", where: { slug: { equals: n.slug } }, limit: 1, depth: 0, req, overrideAccess: true, trash: true, select: { slug: true } });
    if (co.docs.length) {
      payload.logger.info(`giai_phap_khong_gian_moi: đã có ${n.slug}, giữ nguyên`);
      continue;
    }
    await payload.create({
      collection: "nhom-san-pham",
      data: { ten: n.ten, slug: n.slug, loaiNhom: "ung-dung", thuTu: n.thuTu, _status: "published" } as never,
      depth: 0,
      req,
      overrideAccess: true,
    });
    payload.logger.info(`giai_phap_khong_gian_moi: đã tạo ${n.slug}`);
  }
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  await payload.delete({ collection: "nhom-san-pham", where: { slug: { in: NHOM.map((n) => n.slug) } }, req, overrideAccess: true });
}
