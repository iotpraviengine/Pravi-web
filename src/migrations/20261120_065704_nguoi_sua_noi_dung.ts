import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bai_viet" ADD COLUMN "nguoi_sua_id" integer;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_nguoi_sua_id" integer;
  ALTER TABLE "chuyen_muc" ADD COLUMN "nguoi_sua_id" integer;
  ALTER TABLE "_chuyen_muc_v" ADD COLUMN "version_nguoi_sua_id" integer;
  ALTER TABLE "trang" ADD COLUMN "nguoi_sua_id" integer;
  ALTER TABLE "_trang_v" ADD COLUMN "version_nguoi_sua_id" integer;
  ALTER TABLE "cong_trinh" ADD COLUMN "nguoi_sua_id" integer;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_nguoi_sua_id" integer;
  ALTER TABLE "bai_viet" ADD CONSTRAINT "bai_viet_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bai_viet_v" ADD CONSTRAINT "_bai_viet_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "chuyen_muc" ADD CONSTRAINT "chuyen_muc_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_chuyen_muc_v" ADD CONSTRAINT "_chuyen_muc_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trang" ADD CONSTRAINT "trang_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_trang_v" ADD CONSTRAINT "_trang_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cong_trinh" ADD CONSTRAINT "cong_trinh_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v" ADD CONSTRAINT "_cong_trinh_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "bai_viet_nguoi_sua_idx" ON "bai_viet" USING btree ("nguoi_sua_id");
  CREATE INDEX "_bai_viet_v_version_version_nguoi_sua_idx" ON "_bai_viet_v" USING btree ("version_nguoi_sua_id");
  CREATE INDEX "chuyen_muc_nguoi_sua_idx" ON "chuyen_muc" USING btree ("nguoi_sua_id");
  CREATE INDEX "_chuyen_muc_v_version_version_nguoi_sua_idx" ON "_chuyen_muc_v" USING btree ("version_nguoi_sua_id");
  CREATE INDEX "trang_nguoi_sua_idx" ON "trang" USING btree ("nguoi_sua_id");
  CREATE INDEX "_trang_v_version_version_nguoi_sua_idx" ON "_trang_v" USING btree ("version_nguoi_sua_id");
  CREATE INDEX "cong_trinh_nguoi_sua_idx" ON "cong_trinh" USING btree ("nguoi_sua_id");
  CREATE INDEX "_cong_trinh_v_version_version_nguoi_sua_idx" ON "_cong_trinh_v" USING btree ("version_nguoi_sua_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bai_viet" DROP CONSTRAINT IF EXISTS "bai_viet_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "_bai_viet_v" DROP CONSTRAINT IF EXISTS "_bai_viet_v_version_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "chuyen_muc" DROP CONSTRAINT IF EXISTS "chuyen_muc_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "_chuyen_muc_v" DROP CONSTRAINT IF EXISTS "_chuyen_muc_v_version_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "trang" DROP CONSTRAINT IF EXISTS "trang_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "_trang_v" DROP CONSTRAINT IF EXISTS "_trang_v_version_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "cong_trinh" DROP CONSTRAINT IF EXISTS "cong_trinh_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "_cong_trinh_v" DROP CONSTRAINT IF EXISTS "_cong_trinh_v_version_nguoi_sua_id_nguoi_dung_id_fk";
  
  DROP INDEX IF EXISTS "bai_viet_nguoi_sua_idx";
  DROP INDEX IF EXISTS "_bai_viet_v_version_version_nguoi_sua_idx";
  DROP INDEX IF EXISTS "chuyen_muc_nguoi_sua_idx";
  DROP INDEX IF EXISTS "_chuyen_muc_v_version_version_nguoi_sua_idx";
  DROP INDEX IF EXISTS "trang_nguoi_sua_idx";
  DROP INDEX IF EXISTS "_trang_v_version_version_nguoi_sua_idx";
  DROP INDEX IF EXISTS "cong_trinh_nguoi_sua_idx";
  DROP INDEX IF EXISTS "_cong_trinh_v_version_version_nguoi_sua_idx";
  ALTER TABLE "bai_viet" DROP COLUMN IF EXISTS "nguoi_sua_id";
  ALTER TABLE "_bai_viet_v" DROP COLUMN IF EXISTS "version_nguoi_sua_id";
  ALTER TABLE "chuyen_muc" DROP COLUMN IF EXISTS "nguoi_sua_id";
  ALTER TABLE "_chuyen_muc_v" DROP COLUMN IF EXISTS "version_nguoi_sua_id";
  ALTER TABLE "trang" DROP COLUMN IF EXISTS "nguoi_sua_id";
  ALTER TABLE "_trang_v" DROP COLUMN IF EXISTS "version_nguoi_sua_id";
  ALTER TABLE "cong_trinh" DROP COLUMN IF EXISTS "nguoi_sua_id";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN IF EXISTS "version_nguoi_sua_id";`)
}
