import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * T112 (sườn, đề xuất chờ chốt): sản phẩm nhập từ WordPress mặc định "còn bán" chưa từng được sales xác nhận → chuyển sang
 * "chưa xác minh" (trang không hiện nhãn bán). Tách khỏi migration thêm giá trị enum: Postgres không cho dùng giá trị enum
 * mới trong cùng giao dịch đã thêm nó. Chỉ chạm bản ghi chưa có xác minh.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DEFAULT 'chua-xac-minh';
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DEFAULT 'chua-xac-minh';
  UPDATE "san_pham" SET "trang_thai" = 'chua-xac-minh' WHERE "trang_thai" = 'con-ban' AND "xac_minh_ngay" IS NULL;
  UPDATE "_san_pham_v" SET "version_trang_thai" = 'chua-xac-minh' WHERE "version_trang_thai" = 'con-ban' AND "version_xac_minh_ngay" IS NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DEFAULT 'con-ban';
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DEFAULT 'con-ban';
  UPDATE "san_pham" SET "trang_thai" = 'con-ban' WHERE "trang_thai" = 'chua-xac-minh';
  UPDATE "_san_pham_v" SET "version_trang_thai" = 'con-ban' WHERE "version_trang_thai" = 'chua-xac-minh';`)
}
