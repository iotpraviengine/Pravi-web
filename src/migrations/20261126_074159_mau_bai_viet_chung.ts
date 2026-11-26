import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_bai_viet_khoi_luu_y_loai" AS ENUM('luu-y', 'canh-bao', 'meo', 'khuyen-nghi');
  CREATE TYPE "public"."enum_bai_viet_nguon_tham_khao_loai" AS ENUM('datasheet', 'nha-san-xuat', 'tieu-chuan', 'nghien-cuu', 'tin-tuc');
  CREATE TYPE "public"."enum__bai_viet_v_version_khoi_luu_y_loai" AS ENUM('luu-y', 'canh-bao', 'meo', 'khuyen-nghi');
  CREATE TYPE "public"."enum__bai_viet_v_version_nguon_tham_khao_loai" AS ENUM('datasheet', 'nha-san-xuat', 'tieu-chuan', 'nghien-cuu', 'tin-tuc');
  CREATE TABLE "bai_viet_tra_loi_nhanh_y_chinh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"y" varchar
  );
  
  CREATE TABLE "bai_viet_khoi_luu_y" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"loai" "enum_bai_viet_khoi_luu_y_loai" DEFAULT 'luu-y',
  	"tieu_de" varchar,
  	"noi_dung" varchar
  );
  
  CREATE TABLE "bai_viet_nguon_tham_khao" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"loai" "enum_bai_viet_nguon_tham_khao_loai" DEFAULT 'nha-san-xuat',
  	"url" varchar,
  	"ghi_chu" varchar
  );
  
  CREATE TABLE "_bai_viet_v_version_tra_loi_nhanh_y_chinh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"y" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_bai_viet_v_version_khoi_luu_y" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"loai" "enum__bai_viet_v_version_khoi_luu_y_loai" DEFAULT 'luu-y',
  	"tieu_de" varchar,
  	"noi_dung" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_bai_viet_v_version_nguon_tham_khao" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"loai" "enum__bai_viet_v_version_nguon_tham_khao_loai" DEFAULT 'nha-san-xuat',
  	"url" varchar,
  	"ghi_chu" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "bai_viet" ADD COLUMN "chu_thich_anh" varchar;
  ALTER TABLE "bai_viet" ADD COLUMN "tra_loi_nhanh_doan" varchar;
  ALTER TABLE "bai_viet_rels" ADD COLUMN "bai_viet_id" integer;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_chu_thich_anh" varchar;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_tra_loi_nhanh_doan" varchar;
  ALTER TABLE "_bai_viet_v_rels" ADD COLUMN "bai_viet_id" integer;
  ALTER TABLE "bai_viet_tra_loi_nhanh_y_chinh" ADD CONSTRAINT "bai_viet_tra_loi_nhanh_y_chinh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bai_viet_khoi_luu_y" ADD CONSTRAINT "bai_viet_khoi_luu_y_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bai_viet_nguon_tham_khao" ADD CONSTRAINT "bai_viet_nguon_tham_khao_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_version_tra_loi_nhanh_y_chinh" ADD CONSTRAINT "_bai_viet_v_version_tra_loi_nhanh_y_chinh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_bai_viet_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_version_khoi_luu_y" ADD CONSTRAINT "_bai_viet_v_version_khoi_luu_y_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_bai_viet_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_version_nguon_tham_khao" ADD CONSTRAINT "_bai_viet_v_version_nguon_tham_khao_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_bai_viet_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "bai_viet_tra_loi_nhanh_y_chinh_order_idx" ON "bai_viet_tra_loi_nhanh_y_chinh" USING btree ("_order");
  CREATE INDEX "bai_viet_tra_loi_nhanh_y_chinh_parent_id_idx" ON "bai_viet_tra_loi_nhanh_y_chinh" USING btree ("_parent_id");
  CREATE INDEX "bai_viet_khoi_luu_y_order_idx" ON "bai_viet_khoi_luu_y" USING btree ("_order");
  CREATE INDEX "bai_viet_khoi_luu_y_parent_id_idx" ON "bai_viet_khoi_luu_y" USING btree ("_parent_id");
  CREATE INDEX "bai_viet_nguon_tham_khao_order_idx" ON "bai_viet_nguon_tham_khao" USING btree ("_order");
  CREATE INDEX "bai_viet_nguon_tham_khao_parent_id_idx" ON "bai_viet_nguon_tham_khao" USING btree ("_parent_id");
  CREATE INDEX "_bai_viet_v_version_tra_loi_nhanh_y_chinh_order_idx" ON "_bai_viet_v_version_tra_loi_nhanh_y_chinh" USING btree ("_order");
  CREATE INDEX "_bai_viet_v_version_tra_loi_nhanh_y_chinh_parent_id_idx" ON "_bai_viet_v_version_tra_loi_nhanh_y_chinh" USING btree ("_parent_id");
  CREATE INDEX "_bai_viet_v_version_khoi_luu_y_order_idx" ON "_bai_viet_v_version_khoi_luu_y" USING btree ("_order");
  CREATE INDEX "_bai_viet_v_version_khoi_luu_y_parent_id_idx" ON "_bai_viet_v_version_khoi_luu_y" USING btree ("_parent_id");
  CREATE INDEX "_bai_viet_v_version_nguon_tham_khao_order_idx" ON "_bai_viet_v_version_nguon_tham_khao" USING btree ("_order");
  CREATE INDEX "_bai_viet_v_version_nguon_tham_khao_parent_id_idx" ON "_bai_viet_v_version_nguon_tham_khao" USING btree ("_parent_id");
  ALTER TABLE "bai_viet_rels" ADD CONSTRAINT "bai_viet_rels_bai_viet_fk" FOREIGN KEY ("bai_viet_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_rels" ADD CONSTRAINT "_bai_viet_v_rels_bai_viet_fk" FOREIGN KEY ("bai_viet_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "bai_viet_rels_bai_viet_id_idx" ON "bai_viet_rels" USING btree ("bai_viet_id");
  CREATE INDEX "_bai_viet_v_rels_bai_viet_id_idx" ON "_bai_viet_v_rels" USING btree ("bai_viet_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bai_viet_tra_loi_nhanh_y_chinh" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "bai_viet_khoi_luu_y" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "bai_viet_nguon_tham_khao" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_bai_viet_v_version_tra_loi_nhanh_y_chinh" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_bai_viet_v_version_khoi_luu_y" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_bai_viet_v_version_nguon_tham_khao" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "bai_viet_tra_loi_nhanh_y_chinh" CASCADE;
  DROP TABLE "bai_viet_khoi_luu_y" CASCADE;
  DROP TABLE "bai_viet_nguon_tham_khao" CASCADE;
  DROP TABLE "_bai_viet_v_version_tra_loi_nhanh_y_chinh" CASCADE;
  DROP TABLE "_bai_viet_v_version_khoi_luu_y" CASCADE;
  DROP TABLE "_bai_viet_v_version_nguon_tham_khao" CASCADE;
  ALTER TABLE "bai_viet_rels" DROP CONSTRAINT "bai_viet_rels_bai_viet_fk";
  
  ALTER TABLE "_bai_viet_v_rels" DROP CONSTRAINT "_bai_viet_v_rels_bai_viet_fk";
  
  DROP INDEX "bai_viet_rels_bai_viet_id_idx";
  DROP INDEX "_bai_viet_v_rels_bai_viet_id_idx";
  ALTER TABLE "bai_viet" DROP COLUMN "chu_thich_anh";
  ALTER TABLE "bai_viet" DROP COLUMN "tra_loi_nhanh_doan";
  ALTER TABLE "bai_viet_rels" DROP COLUMN "bai_viet_id";
  ALTER TABLE "_bai_viet_v" DROP COLUMN "version_chu_thich_anh";
  ALTER TABLE "_bai_viet_v" DROP COLUMN "version_tra_loi_nhanh_doan";
  ALTER TABLE "_bai_viet_v_rels" DROP COLUMN "bai_viet_id";
  DROP TYPE "public"."enum_bai_viet_khoi_luu_y_loai";
  DROP TYPE "public"."enum_bai_viet_nguon_tham_khao_loai";
  DROP TYPE "public"."enum__bai_viet_v_version_khoi_luu_y_loai";
  DROP TYPE "public"."enum__bai_viet_v_version_nguon_tham_khao_loai";`)
}
