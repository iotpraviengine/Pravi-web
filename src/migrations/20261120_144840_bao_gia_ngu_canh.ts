import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_yeu_cau_bao_gia_moi_truong" AS ENUM('trong-nha', 'ngoai-troi', 'ban-ngoai-troi');
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "ho_ten" varchar;
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "mo_ta" varchar;
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "san_pham" varchar;
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "so_luong" numeric;
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "moi_truong" "enum_yeu_cau_bao_gia_moi_truong";
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "khu_vuc" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "ho_ten";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "mo_ta";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "san_pham";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "so_luong";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "moi_truong";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "khu_vuc";
  DROP TYPE IF EXISTS "public"."enum_yeu_cau_bao_gia_moi_truong";`)
}
