import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "san_pham_thong_so_noi_bat" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"gia_tri" varchar,
  	"nguon_tai_lieu_id" integer
  );
  
  CREATE TABLE "_san_pham_v_version_thong_so_noi_bat" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"gia_tri" varchar,
  	"nguon_tai_lieu_id" integer,
  	"_uuid" varchar
  );
  
  ALTER TABLE "san_pham_thong_so_noi_bat" ADD CONSTRAINT "san_pham_thong_so_noi_bat_nguon_tai_lieu_id_tai_lieu_id_fk" FOREIGN KEY ("nguon_tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "san_pham_thong_so_noi_bat" ADD CONSTRAINT "san_pham_thong_so_noi_bat_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v_version_thong_so_noi_bat" ADD CONSTRAINT "_san_pham_v_version_thong_so_noi_bat_nguon_tai_lieu_id_tai_lieu_id_fk" FOREIGN KEY ("nguon_tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v_version_thong_so_noi_bat" ADD CONSTRAINT "_san_pham_v_version_thong_so_noi_bat_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_san_pham_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "san_pham_thong_so_noi_bat_order_idx" ON "san_pham_thong_so_noi_bat" USING btree ("_order");
  CREATE INDEX "san_pham_thong_so_noi_bat_parent_id_idx" ON "san_pham_thong_so_noi_bat" USING btree ("_parent_id");
  CREATE INDEX "san_pham_thong_so_noi_bat_nguon_tai_lieu_idx" ON "san_pham_thong_so_noi_bat" USING btree ("nguon_tai_lieu_id");
  CREATE INDEX "_san_pham_v_version_thong_so_noi_bat_order_idx" ON "_san_pham_v_version_thong_so_noi_bat" USING btree ("_order");
  CREATE INDEX "_san_pham_v_version_thong_so_noi_bat_parent_id_idx" ON "_san_pham_v_version_thong_so_noi_bat" USING btree ("_parent_id");
  CREATE INDEX "_san_pham_v_version_thong_so_noi_bat_nguon_tai_lieu_idx" ON "_san_pham_v_version_thong_so_noi_bat" USING btree ("nguon_tai_lieu_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "san_pham_thong_so_noi_bat" CASCADE;
  DROP TABLE "_san_pham_v_version_thong_so_noi_bat" CASCADE;`)
}
