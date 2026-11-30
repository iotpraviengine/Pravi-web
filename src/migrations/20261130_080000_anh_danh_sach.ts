import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ADD COLUMN "anh_danh_sach_id" integer;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_anh_danh_sach_id" integer;
  ALTER TABLE "san_pham" ADD CONSTRAINT "san_pham_anh_danh_sach_id_media_id_fk" FOREIGN KEY ("anh_danh_sach_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v" ADD CONSTRAINT "_san_pham_v_version_anh_danh_sach_id_media_id_fk" FOREIGN KEY ("version_anh_danh_sach_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "san_pham_anh_danh_sach_idx" ON "san_pham" USING btree ("anh_danh_sach_id");
  CREATE INDEX "_san_pham_v_version_version_anh_danh_sach_idx" ON "_san_pham_v" USING btree ("version_anh_danh_sach_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" DROP CONSTRAINT "san_pham_anh_danh_sach_id_media_id_fk";
  
  ALTER TABLE "_san_pham_v" DROP CONSTRAINT "_san_pham_v_version_anh_danh_sach_id_media_id_fk";
  
  DROP INDEX "san_pham_anh_danh_sach_idx";
  DROP INDEX "_san_pham_v_version_version_anh_danh_sach_idx";
  ALTER TABLE "san_pham" DROP COLUMN "anh_danh_sach_id";
  ALTER TABLE "_san_pham_v" DROP COLUMN "version_anh_danh_sach_id";`)
}
