import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_dieu_huong_muc_tu_dong" AS ENUM('khong', 'san-pham', 'giai-phap', 'thuong-hieu');
  CREATE TYPE "public"."enum__dieu_huong_v_version_muc_tu_dong" AS ENUM('khong', 'san-pham', 'giai-phap', 'thuong-hieu');
  CREATE TABLE "dieu_huong_chan_trang" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "_dieu_huong_v_version_chan_trang" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  ALTER TABLE "dieu_huong_muc" ADD COLUMN "tu_dong" "enum_dieu_huong_muc_tu_dong" DEFAULT 'khong';
  ALTER TABLE "_dieu_huong_v_version_muc" ADD COLUMN "tu_dong" "enum__dieu_huong_v_version_muc_tu_dong" DEFAULT 'khong';
  ALTER TABLE "dieu_huong_chan_trang" ADD CONSTRAINT "dieu_huong_chan_trang_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."dieu_huong"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_dieu_huong_v_version_chan_trang" ADD CONSTRAINT "_dieu_huong_v_version_chan_trang_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_dieu_huong_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "dieu_huong_chan_trang_order_idx" ON "dieu_huong_chan_trang" USING btree ("_order");
  CREATE INDEX "dieu_huong_chan_trang_parent_id_idx" ON "dieu_huong_chan_trang" USING btree ("_parent_id");
  CREATE INDEX "_dieu_huong_v_version_chan_trang_order_idx" ON "_dieu_huong_v_version_chan_trang" USING btree ("_order");
  CREATE INDEX "_dieu_huong_v_version_chan_trang_parent_id_idx" ON "_dieu_huong_v_version_chan_trang" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "dieu_huong_chan_trang" CASCADE;
  DROP TABLE IF EXISTS "_dieu_huong_v_version_chan_trang" CASCADE;
  ALTER TABLE "dieu_huong_muc" DROP COLUMN IF EXISTS "tu_dong";
  ALTER TABLE "_dieu_huong_v_version_muc" DROP COLUMN IF EXISTS "tu_dong";
  DROP TYPE IF EXISTS "public"."enum_dieu_huong_muc_tu_dong";
  DROP TYPE IF EXISTS "public"."enum__dieu_huong_v_version_muc_tu_dong";`)
}
