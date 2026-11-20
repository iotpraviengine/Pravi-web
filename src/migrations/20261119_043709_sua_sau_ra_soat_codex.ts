import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "chuyen_huong" ADD COLUMN "thuc_the" varchar;
  ALTER TABLE "cong_thu" ADD COLUMN "tung_xuat_ban" boolean DEFAULT false;
  ALTER TABLE "cong_thu" ADD COLUMN "nguoi_dua_vao_thung_rac_id" integer;
  ALTER TABLE "_cong_thu_v" ADD COLUMN "version_tung_xuat_ban" boolean DEFAULT false;
  ALTER TABLE "_cong_thu_v" ADD COLUMN "version_nguoi_dua_vao_thung_rac_id" integer;
  ALTER TABLE "cong_thu" ADD CONSTRAINT "cong_thu_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_thu_v" ADD CONSTRAINT "_cong_thu_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "chuyen_huong_thuc_the_idx" ON "chuyen_huong" USING btree ("thuc_the");
  CREATE INDEX "cong_thu_nguoi_dua_vao_thung_rac_idx" ON "cong_thu" USING btree ("nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "_cong_thu_v_version_version_nguoi_dua_vao_thung_rac_idx" ON "_cong_thu_v" USING btree ("version_nguoi_dua_vao_thung_rac_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cong_thu" DROP CONSTRAINT IF EXISTS "cong_thu_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk";
  
  ALTER TABLE "_cong_thu_v" DROP CONSTRAINT IF EXISTS "_cong_thu_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk";
  
  DROP INDEX IF EXISTS "chuyen_huong_thuc_the_idx";
  DROP INDEX IF EXISTS "cong_thu_nguoi_dua_vao_thung_rac_idx";
  DROP INDEX IF EXISTS "_cong_thu_v_version_version_nguoi_dua_vao_thung_rac_idx";
  ALTER TABLE "chuyen_huong" DROP COLUMN IF EXISTS "thuc_the";
  ALTER TABLE "cong_thu" DROP COLUMN IF EXISTS "tung_xuat_ban";
  ALTER TABLE "cong_thu" DROP COLUMN IF EXISTS "nguoi_dua_vao_thung_rac_id";
  ALTER TABLE "_cong_thu_v" DROP COLUMN IF EXISTS "version_tung_xuat_ban";
  ALTER TABLE "_cong_thu_v" DROP COLUMN IF EXISTS "version_nguoi_dua_vao_thung_rac_id";`)
}
