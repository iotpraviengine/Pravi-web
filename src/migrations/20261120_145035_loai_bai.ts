import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_bai_viet_loai_bai" AS ENUM('tin-tuc', 'doi-ngoai', 'su-kien', 'noi-bo', 'kien-thuc', 'so-sanh', 'du-an');
  CREATE TYPE "public"."enum__bai_viet_v_version_loai_bai" AS ENUM('tin-tuc', 'doi-ngoai', 'su-kien', 'noi-bo', 'kien-thuc', 'so-sanh', 'du-an');
  ALTER TABLE "bai_viet" ADD COLUMN "loai_bai" "enum_bai_viet_loai_bai" DEFAULT 'tin-tuc';
  ALTER TABLE "bai_viet" ADD COLUMN "muc_chinh_id" integer;
  ALTER TABLE "bai_viet" ADD COLUMN "nguoi_viet" varchar;
  ALTER TABLE "bai_viet" ADD COLUMN "ky_thuat_duyet" varchar;
  ALTER TABLE "bai_viet" ADD COLUMN "ngay_cap_nhat_noi_dung" timestamp(3) with time zone;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_loai_bai" "enum__bai_viet_v_version_loai_bai" DEFAULT 'tin-tuc';
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_muc_chinh_id" integer;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_nguoi_viet" varchar;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_ky_thuat_duyet" varchar;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_ngay_cap_nhat_noi_dung" timestamp(3) with time zone;
  ALTER TABLE "bai_viet" ADD CONSTRAINT "bai_viet_muc_chinh_id_chuyen_muc_id_fk" FOREIGN KEY ("muc_chinh_id") REFERENCES "public"."chuyen_muc"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bai_viet_v" ADD CONSTRAINT "_bai_viet_v_version_muc_chinh_id_chuyen_muc_id_fk" FOREIGN KEY ("version_muc_chinh_id") REFERENCES "public"."chuyen_muc"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "bai_viet_loai_bai_idx" ON "bai_viet" USING btree ("loai_bai");
  CREATE INDEX "bai_viet_muc_chinh_idx" ON "bai_viet" USING btree ("muc_chinh_id");
  CREATE INDEX "_bai_viet_v_version_version_loai_bai_idx" ON "_bai_viet_v" USING btree ("version_loai_bai");
  CREATE INDEX "_bai_viet_v_version_version_muc_chinh_idx" ON "_bai_viet_v" USING btree ("version_muc_chinh_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bai_viet" DROP CONSTRAINT IF EXISTS "bai_viet_muc_chinh_id_chuyen_muc_id_fk";
  
  ALTER TABLE "_bai_viet_v" DROP CONSTRAINT IF EXISTS "_bai_viet_v_version_muc_chinh_id_chuyen_muc_id_fk";
  
  DROP INDEX IF EXISTS "bai_viet_loai_bai_idx";
  DROP INDEX IF EXISTS "bai_viet_muc_chinh_idx";
  DROP INDEX IF EXISTS "_bai_viet_v_version_version_loai_bai_idx";
  DROP INDEX IF EXISTS "_bai_viet_v_version_version_muc_chinh_idx";
  ALTER TABLE "bai_viet" DROP COLUMN IF EXISTS "loai_bai";
  ALTER TABLE "bai_viet" DROP COLUMN IF EXISTS "muc_chinh_id";
  ALTER TABLE "bai_viet" DROP COLUMN IF EXISTS "nguoi_viet";
  ALTER TABLE "bai_viet" DROP COLUMN IF EXISTS "ky_thuat_duyet";
  ALTER TABLE "bai_viet" DROP COLUMN IF EXISTS "ngay_cap_nhat_noi_dung";
  ALTER TABLE "_bai_viet_v" DROP COLUMN IF EXISTS "version_loai_bai";
  ALTER TABLE "_bai_viet_v" DROP COLUMN IF EXISTS "version_muc_chinh_id";
  ALTER TABLE "_bai_viet_v" DROP COLUMN IF EXISTS "version_nguoi_viet";
  ALTER TABLE "_bai_viet_v" DROP COLUMN IF EXISTS "version_ky_thuat_duyet";
  ALTER TABLE "_bai_viet_v" DROP COLUMN IF EXISTS "version_ngay_cap_nhat_noi_dung";
  DROP TYPE IF EXISTS "public"."enum_bai_viet_loai_bai";
  DROP TYPE IF EXISTS "public"."enum__bai_viet_v_version_loai_bai";`)
}
