import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ADD COLUMN "tim_kiem" varchar;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_tim_kiem" varchar;
  CREATE INDEX "san_pham_tim_kiem_idx" ON "san_pham" USING btree ("tim_kiem");
  CREATE INDEX "_san_pham_v_version_version_tim_kiem_idx" ON "_san_pham_v" USING btree ("version_tim_kiem");`)

  // Fable F-11: điền chuỗi tìm cho dữ liệu đang có (tên + mã, chữ thường, bỏ ký tự không phải chữ/số) — như chuoiTimSanPham.
  await db.execute(sql`
  UPDATE "san_pham" SET "tim_kiem" = lower(regexp_replace(coalesce("ten", '') || coalesce("ma", ''), '[^[:alnum:]]', '', 'g'));
  UPDATE "_san_pham_v" SET "version_tim_kiem" = lower(regexp_replace(coalesce("version_ten", '') || coalesce("version_ma", ''), '[^[:alnum:]]', '', 'g'));`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "san_pham_tim_kiem_idx";
  DROP INDEX "_san_pham_v_version_version_tim_kiem_idx";
  ALTER TABLE "san_pham" DROP COLUMN "tim_kiem";
  ALTER TABLE "_san_pham_v" DROP COLUMN "version_tim_kiem";`)
}
