import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "thuong_hieu_rels" ADD COLUMN "san_pham_id" integer;
  ALTER TABLE "_thuong_hieu_v_rels" ADD COLUMN "san_pham_id" integer;
  ALTER TABLE "thuong_hieu_rels" ADD CONSTRAINT "thuong_hieu_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v_rels" ADD CONSTRAINT "_thuong_hieu_v_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "thuong_hieu_rels_san_pham_id_idx" ON "thuong_hieu_rels" USING btree ("san_pham_id");
  CREATE INDEX "_thuong_hieu_v_rels_san_pham_id_idx" ON "_thuong_hieu_v_rels" USING btree ("san_pham_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "thuong_hieu_rels" DROP CONSTRAINT "thuong_hieu_rels_san_pham_fk";
  
  ALTER TABLE "_thuong_hieu_v_rels" DROP CONSTRAINT "_thuong_hieu_v_rels_san_pham_fk";
  
  DROP INDEX "thuong_hieu_rels_san_pham_id_idx";
  DROP INDEX "_thuong_hieu_v_rels_san_pham_id_idx";
  ALTER TABLE "thuong_hieu_rels" DROP COLUMN "san_pham_id";
  ALTER TABLE "_thuong_hieu_v_rels" DROP COLUMN "san_pham_id";`)
}
