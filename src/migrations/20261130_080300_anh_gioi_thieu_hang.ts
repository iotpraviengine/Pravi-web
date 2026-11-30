import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "thuong_hieu_anh_gioi_thieu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anh_id" integer NOT NULL,
  	"chu_thich" varchar NOT NULL,
  	"nguon_url" varchar
  );
  
  CREATE TABLE "_thuong_hieu_v_version_anh_gioi_thieu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"anh_id" integer NOT NULL,
  	"chu_thich" varchar NOT NULL,
  	"nguon_url" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "thuong_hieu_anh_gioi_thieu" ADD CONSTRAINT "thuong_hieu_anh_gioi_thieu_anh_id_media_id_fk" FOREIGN KEY ("anh_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "thuong_hieu_anh_gioi_thieu" ADD CONSTRAINT "thuong_hieu_anh_gioi_thieu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v_version_anh_gioi_thieu" ADD CONSTRAINT "_thuong_hieu_v_version_anh_gioi_thieu_anh_id_media_id_fk" FOREIGN KEY ("anh_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v_version_anh_gioi_thieu" ADD CONSTRAINT "_thuong_hieu_v_version_anh_gioi_thieu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_thuong_hieu_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "thuong_hieu_anh_gioi_thieu_order_idx" ON "thuong_hieu_anh_gioi_thieu" USING btree ("_order");
  CREATE INDEX "thuong_hieu_anh_gioi_thieu_parent_id_idx" ON "thuong_hieu_anh_gioi_thieu" USING btree ("_parent_id");
  CREATE INDEX "thuong_hieu_anh_gioi_thieu_anh_idx" ON "thuong_hieu_anh_gioi_thieu" USING btree ("anh_id");
  CREATE INDEX "_thuong_hieu_v_version_anh_gioi_thieu_order_idx" ON "_thuong_hieu_v_version_anh_gioi_thieu" USING btree ("_order");
  CREATE INDEX "_thuong_hieu_v_version_anh_gioi_thieu_parent_id_idx" ON "_thuong_hieu_v_version_anh_gioi_thieu" USING btree ("_parent_id");
  CREATE INDEX "_thuong_hieu_v_version_anh_gioi_thieu_anh_idx" ON "_thuong_hieu_v_version_anh_gioi_thieu" USING btree ("anh_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "thuong_hieu_anh_gioi_thieu" CASCADE;
  DROP TABLE "_thuong_hieu_v_version_anh_gioi_thieu" CASCADE;`)
}
