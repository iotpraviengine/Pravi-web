import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cong_trinh_album_loai" AS ENUM('hoan-thien', 'thi-cong', 'ban-ve', 'thiet-bi', 'khac');
  CREATE TYPE "public"."enum_cong_trinh_vai_tro" AS ENUM('thi-cong', 'cung-cap');
  CREATE TYPE "public"."enum__cong_trinh_v_version_album_loai" AS ENUM('hoan-thien', 'thi-cong', 'ban-ve', 'thiet-bi', 'khac');
  CREATE TYPE "public"."enum__cong_trinh_v_version_vai_tro" AS ENUM('thi-cong', 'cung-cap');
  CREATE TABLE "cong_trinh_thong_tin_nhanh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nhan" varchar,
  	"gia_tri" varchar
  );
  
  CREATE TABLE "cong_trinh_yeu_cau" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"doan" varchar
  );
  
  CREATE TABLE "cong_trinh_giai_phap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"doan" varchar
  );
  
  CREATE TABLE "cong_trinh_ket_qua" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"doan" varchar
  );
  
  CREATE TABLE "cong_trinh_cau_hinh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hang_muc" varchar,
  	"thiet_bi" varchar
  );
  
  CREATE TABLE "cong_trinh_video" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"youtube_id" varchar,
  	"mo_ta" varchar
  );
  
  CREATE TABLE "cong_trinh_album" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anh_id" integer,
  	"duong_dan" varchar,
  	"loai" "enum_cong_trinh_album_loai" DEFAULT 'hoan-thien',
  	"chu_thich" varchar,
  	"la_bia" boolean
  );
  
  CREATE TABLE "_cong_trinh_v_version_thong_tin_nhanh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nhan" varchar,
  	"gia_tri" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cong_trinh_v_version_yeu_cau" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"doan" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cong_trinh_v_version_giai_phap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"doan" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cong_trinh_v_version_ket_qua" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"doan" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cong_trinh_v_version_cau_hinh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hang_muc" varchar,
  	"thiet_bi" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cong_trinh_v_version_video" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"youtube_id" varchar,
  	"mo_ta" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cong_trinh_v_version_album" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"anh_id" integer,
  	"duong_dan" varchar,
  	"loai" "enum__cong_trinh_v_version_album_loai" DEFAULT 'hoan-thien',
  	"chu_thich" varchar,
  	"la_bia" boolean,
  	"_uuid" varchar
  );
  
  ALTER TABLE "cong_trinh" ADD COLUMN "vai_tro" "enum_cong_trinh_vai_tro";
  ALTER TABLE "cong_trinh" ADD COLUMN "hang_muc" varchar;
  ALTER TABLE "cong_trinh" ADD COLUMN "mo_dau" varchar;
  ALTER TABLE "cong_trinh" ADD COLUMN "mo_rong_tieu_de" varchar;
  ALTER TABLE "cong_trinh" ADD COLUMN "mo_rong_bang" jsonb;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_vai_tro" "enum__cong_trinh_v_version_vai_tro";
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_hang_muc" varchar;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_mo_dau" varchar;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_mo_rong_tieu_de" varchar;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_mo_rong_bang" jsonb;
  ALTER TABLE "cong_trinh_thong_tin_nhanh" ADD CONSTRAINT "cong_trinh_thong_tin_nhanh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_yeu_cau" ADD CONSTRAINT "cong_trinh_yeu_cau_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_giai_phap" ADD CONSTRAINT "cong_trinh_giai_phap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_ket_qua" ADD CONSTRAINT "cong_trinh_ket_qua_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_cau_hinh" ADD CONSTRAINT "cong_trinh_cau_hinh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_video" ADD CONSTRAINT "cong_trinh_video_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_album" ADD CONSTRAINT "cong_trinh_album_anh_id_media_id_fk" FOREIGN KEY ("anh_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cong_trinh_album" ADD CONSTRAINT "cong_trinh_album_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_thong_tin_nhanh" ADD CONSTRAINT "_cong_trinh_v_version_thong_tin_nhanh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_yeu_cau" ADD CONSTRAINT "_cong_trinh_v_version_yeu_cau_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_giai_phap" ADD CONSTRAINT "_cong_trinh_v_version_giai_phap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_ket_qua" ADD CONSTRAINT "_cong_trinh_v_version_ket_qua_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_cau_hinh" ADD CONSTRAINT "_cong_trinh_v_version_cau_hinh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_video" ADD CONSTRAINT "_cong_trinh_v_version_video_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_album" ADD CONSTRAINT "_cong_trinh_v_version_album_anh_id_media_id_fk" FOREIGN KEY ("anh_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_album" ADD CONSTRAINT "_cong_trinh_v_version_album_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "cong_trinh_thong_tin_nhanh_order_idx" ON "cong_trinh_thong_tin_nhanh" USING btree ("_order");
  CREATE INDEX "cong_trinh_thong_tin_nhanh_parent_id_idx" ON "cong_trinh_thong_tin_nhanh" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_yeu_cau_order_idx" ON "cong_trinh_yeu_cau" USING btree ("_order");
  CREATE INDEX "cong_trinh_yeu_cau_parent_id_idx" ON "cong_trinh_yeu_cau" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_giai_phap_order_idx" ON "cong_trinh_giai_phap" USING btree ("_order");
  CREATE INDEX "cong_trinh_giai_phap_parent_id_idx" ON "cong_trinh_giai_phap" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_ket_qua_order_idx" ON "cong_trinh_ket_qua" USING btree ("_order");
  CREATE INDEX "cong_trinh_ket_qua_parent_id_idx" ON "cong_trinh_ket_qua" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_cau_hinh_order_idx" ON "cong_trinh_cau_hinh" USING btree ("_order");
  CREATE INDEX "cong_trinh_cau_hinh_parent_id_idx" ON "cong_trinh_cau_hinh" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_video_order_idx" ON "cong_trinh_video" USING btree ("_order");
  CREATE INDEX "cong_trinh_video_parent_id_idx" ON "cong_trinh_video" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_album_order_idx" ON "cong_trinh_album" USING btree ("_order");
  CREATE INDEX "cong_trinh_album_parent_id_idx" ON "cong_trinh_album" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_album_anh_idx" ON "cong_trinh_album" USING btree ("anh_id");
  CREATE INDEX "_cong_trinh_v_version_thong_tin_nhanh_order_idx" ON "_cong_trinh_v_version_thong_tin_nhanh" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_thong_tin_nhanh_parent_id_idx" ON "_cong_trinh_v_version_thong_tin_nhanh" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_yeu_cau_order_idx" ON "_cong_trinh_v_version_yeu_cau" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_yeu_cau_parent_id_idx" ON "_cong_trinh_v_version_yeu_cau" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_giai_phap_order_idx" ON "_cong_trinh_v_version_giai_phap" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_giai_phap_parent_id_idx" ON "_cong_trinh_v_version_giai_phap" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_ket_qua_order_idx" ON "_cong_trinh_v_version_ket_qua" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_ket_qua_parent_id_idx" ON "_cong_trinh_v_version_ket_qua" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_cau_hinh_order_idx" ON "_cong_trinh_v_version_cau_hinh" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_cau_hinh_parent_id_idx" ON "_cong_trinh_v_version_cau_hinh" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_video_order_idx" ON "_cong_trinh_v_version_video" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_video_parent_id_idx" ON "_cong_trinh_v_version_video" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_album_order_idx" ON "_cong_trinh_v_version_album" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_album_parent_id_idx" ON "_cong_trinh_v_version_album" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_album_anh_idx" ON "_cong_trinh_v_version_album" USING btree ("anh_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "cong_trinh_thong_tin_nhanh" CASCADE;
  DROP TABLE "cong_trinh_yeu_cau" CASCADE;
  DROP TABLE "cong_trinh_giai_phap" CASCADE;
  DROP TABLE "cong_trinh_ket_qua" CASCADE;
  DROP TABLE "cong_trinh_cau_hinh" CASCADE;
  DROP TABLE "cong_trinh_video" CASCADE;
  DROP TABLE "cong_trinh_album" CASCADE;
  DROP TABLE "_cong_trinh_v_version_thong_tin_nhanh" CASCADE;
  DROP TABLE "_cong_trinh_v_version_yeu_cau" CASCADE;
  DROP TABLE "_cong_trinh_v_version_giai_phap" CASCADE;
  DROP TABLE "_cong_trinh_v_version_ket_qua" CASCADE;
  DROP TABLE "_cong_trinh_v_version_cau_hinh" CASCADE;
  DROP TABLE "_cong_trinh_v_version_video" CASCADE;
  DROP TABLE "_cong_trinh_v_version_album" CASCADE;
  ALTER TABLE "cong_trinh" DROP COLUMN "vai_tro";
  ALTER TABLE "cong_trinh" DROP COLUMN "hang_muc";
  ALTER TABLE "cong_trinh" DROP COLUMN "mo_dau";
  ALTER TABLE "cong_trinh" DROP COLUMN "mo_rong_tieu_de";
  ALTER TABLE "cong_trinh" DROP COLUMN "mo_rong_bang";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN "version_vai_tro";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN "version_hang_muc";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN "version_mo_dau";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN "version_mo_rong_tieu_de";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN "version_mo_rong_bang";
  DROP TYPE "public"."enum_cong_trinh_album_loai";
  DROP TYPE "public"."enum_cong_trinh_vai_tro";
  DROP TYPE "public"."enum__cong_trinh_v_version_album_loai";
  DROP TYPE "public"."enum__cong_trinh_v_version_vai_tro";`)
}
