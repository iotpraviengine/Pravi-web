import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_nhom_san_pham_loai_nhom" AS ENUM('loai-thiet-bi', 'ung-dung', 'hang', 'dong', 'khac');
  CREATE TYPE "public"."enum__nhom_san_pham_v_version_loai_nhom" AS ENUM('loai-thiet-bi', 'ung-dung', 'hang', 'dong', 'khac');
  ALTER TABLE "san_pham" ADD COLUMN "nhom_chinh_id" integer;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_nhom_chinh_id" integer;
  ALTER TABLE "nhom_san_pham" ADD COLUMN "loai_nhom" "enum_nhom_san_pham_loai_nhom" DEFAULT 'loai-thiet-bi';
  ALTER TABLE "_nhom_san_pham_v" ADD COLUMN "version_loai_nhom" "enum__nhom_san_pham_v_version_loai_nhom" DEFAULT 'loai-thiet-bi';
  ALTER TABLE "san_pham" ADD CONSTRAINT "san_pham_nhom_chinh_id_nhom_san_pham_id_fk" FOREIGN KEY ("nhom_chinh_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v" ADD CONSTRAINT "_san_pham_v_version_nhom_chinh_id_nhom_san_pham_id_fk" FOREIGN KEY ("version_nhom_chinh_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "san_pham_nhom_chinh_idx" ON "san_pham" USING btree ("nhom_chinh_id");
  CREATE INDEX "_san_pham_v_version_version_nhom_chinh_idx" ON "_san_pham_v" USING btree ("version_nhom_chinh_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" DROP CONSTRAINT IF EXISTS "san_pham_nhom_chinh_id_nhom_san_pham_id_fk";
  
  ALTER TABLE "_san_pham_v" DROP CONSTRAINT IF EXISTS "_san_pham_v_version_nhom_chinh_id_nhom_san_pham_id_fk";
  
  DROP INDEX IF EXISTS "san_pham_nhom_chinh_idx";
  DROP INDEX IF EXISTS "_san_pham_v_version_version_nhom_chinh_idx";
  ALTER TABLE "san_pham" DROP COLUMN IF EXISTS "nhom_chinh_id";
  ALTER TABLE "_san_pham_v" DROP COLUMN IF EXISTS "version_nhom_chinh_id";
  ALTER TABLE "nhom_san_pham" DROP COLUMN IF EXISTS "loai_nhom";
  ALTER TABLE "_nhom_san_pham_v" DROP COLUMN IF EXISTS "version_loai_nhom";
  DROP TYPE IF EXISTS "public"."enum_nhom_san_pham_loai_nhom";
  DROP TYPE IF EXISTS "public"."enum__nhom_san_pham_v_version_loai_nhom";`)
}
