import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_nguoi_dung_vai_tro" ADD VALUE IF NOT EXISTS 'ai-bien-tap';
  ALTER TABLE "nguoi_dung" ADD COLUMN "enable_a_p_i_key" boolean;
  ALTER TABLE "nguoi_dung" ADD COLUMN "api_key" varchar;
  ALTER TABLE "nguoi_dung" ADD COLUMN "api_key_index" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Tài khoản AI không còn vai trò riêng sau khi chạy lùi: khóa đăng nhập vĩnh viễn trước khi đổi về biên tập viên.
  await db.execute(sql`
   UPDATE "nguoi_dung" SET "lock_until" = now() + interval '100 years', "vai_tro" = 'bien-tap' WHERE "vai_tro" = 'ai-bien-tap';
   ALTER TABLE "nguoi_dung" ALTER COLUMN "vai_tro" SET DATA TYPE text;
  ALTER TABLE "nguoi_dung" ALTER COLUMN "vai_tro" SET DEFAULT 'bien-tap'::text;
  DROP TYPE "public"."enum_nguoi_dung_vai_tro";
  CREATE TYPE "public"."enum_nguoi_dung_vai_tro" AS ENUM('quan-tri', 'bien-tap');
  ALTER TABLE "nguoi_dung" ALTER COLUMN "vai_tro" SET DEFAULT 'bien-tap'::"public"."enum_nguoi_dung_vai_tro";
  ALTER TABLE "nguoi_dung" ALTER COLUMN "vai_tro" SET DATA TYPE "public"."enum_nguoi_dung_vai_tro" USING "vai_tro"::"public"."enum_nguoi_dung_vai_tro";
  ALTER TABLE "nguoi_dung" DROP COLUMN "enable_a_p_i_key";
  ALTER TABLE "nguoi_dung" DROP COLUMN "api_key";
  ALTER TABLE "nguoi_dung" DROP COLUMN "api_key_index";`)
}
