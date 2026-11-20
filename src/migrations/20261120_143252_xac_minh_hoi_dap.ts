import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_san_pham_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  CREATE TYPE "public"."enum__san_pham_v_version_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  CREATE TYPE "public"."enum_thuong_hieu_ho_so_phan_phoi_trang_thai" AS ENUM('chua-xac-minh', 'dang-cho', 'co-giay', 'ban-lai');
  CREATE TYPE "public"."enum_thuong_hieu_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  CREATE TYPE "public"."enum__thuong_hieu_v_version_ho_so_phan_phoi_trang_thai" AS ENUM('chua-xac-minh', 'dang-cho', 'co-giay', 'ban-lai');
  CREATE TYPE "public"."enum__thuong_hieu_v_version_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  CREATE TYPE "public"."enum_tai_lieu_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  CREATE TYPE "public"."enum__tai_lieu_v_version_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  CREATE TYPE "public"."enum_cong_trinh_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  CREATE TYPE "public"."enum__cong_trinh_v_version_xac_minh_vai_tro" AS ENUM('sales', 'ky-thuat', 'dau-moi-hang', 'khac');
  ALTER TYPE "public"."enum_san_pham_trang_thai" ADD VALUE IF NOT EXISTS 'chua-xac-minh' BEFORE 'con-ban';
  ALTER TYPE "public"."enum__san_pham_v_version_trang_thai" ADD VALUE IF NOT EXISTS 'chua-xac-minh' BEFORE 'con-ban';
  CREATE TABLE "san_pham_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone
  );
  
  CREATE TABLE "_san_pham_v_version_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "nhom_san_pham_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone
  );
  
  CREATE TABLE "_nhom_san_pham_v_version_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "thuong_hieu_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hoi" varchar NOT NULL,
  	"dap" varchar NOT NULL,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone
  );
  
  CREATE TABLE "thuong_hieu_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_thuong_hieu_v_version_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hoi" varchar NOT NULL,
  	"dap" varchar NOT NULL,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_thuong_hieu_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "bai_viet_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone
  );
  
  CREATE TABLE "_bai_viet_v_version_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "trang_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone
  );
  
  CREATE TABLE "_trang_v_version_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "cong_trinh_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone
  );
  
  CREATE TABLE "_cong_trinh_v_version_hoi_dap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hoi" varchar,
  	"dap" varchar,
  	"da_xac_minh" boolean DEFAULT false,
  	"nguoi_xac_minh" varchar,
  	"ngay_xac_minh" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  ALTER TABLE "san_pham" ADD COLUMN "xac_minh_nguoi" varchar;
  ALTER TABLE "san_pham" ADD COLUMN "xac_minh_vai_tro" "enum_san_pham_xac_minh_vai_tro";
  ALTER TABLE "san_pham" ADD COLUMN "xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "san_pham" ADD COLUMN "xac_minh_can_cu" varchar;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_xac_minh_nguoi" varchar;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_xac_minh_vai_tro" "enum__san_pham_v_version_xac_minh_vai_tro";
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_xac_minh_can_cu" varchar;
  ALTER TABLE "thuong_hieu" ADD COLUMN "ho_so_phan_phoi_trang_thai" "enum_thuong_hieu_ho_so_phan_phoi_trang_thai" DEFAULT 'chua-xac-minh';
  ALTER TABLE "thuong_hieu" ADD COLUMN "ho_so_phan_phoi_don_vi_cap" varchar;
  ALTER TABLE "thuong_hieu" ADD COLUMN "ho_so_phan_phoi_pham_vi" varchar;
  ALTER TABLE "thuong_hieu" ADD COLUMN "ho_so_phan_phoi_hieu_luc_tu" timestamp(3) with time zone;
  ALTER TABLE "thuong_hieu" ADD COLUMN "ho_so_phan_phoi_hieu_luc_den" timestamp(3) with time zone;
  ALTER TABLE "thuong_hieu" ADD COLUMN "xac_minh_nguoi" varchar;
  ALTER TABLE "thuong_hieu" ADD COLUMN "xac_minh_vai_tro" "enum_thuong_hieu_xac_minh_vai_tro";
  ALTER TABLE "thuong_hieu" ADD COLUMN "xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "thuong_hieu" ADD COLUMN "xac_minh_can_cu" varchar;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_ho_so_phan_phoi_trang_thai" "enum__thuong_hieu_v_version_ho_so_phan_phoi_trang_thai" DEFAULT 'chua-xac-minh';
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_ho_so_phan_phoi_don_vi_cap" varchar;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_ho_so_phan_phoi_pham_vi" varchar;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_ho_so_phan_phoi_hieu_luc_tu" timestamp(3) with time zone;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_ho_so_phan_phoi_hieu_luc_den" timestamp(3) with time zone;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_xac_minh_nguoi" varchar;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_xac_minh_vai_tro" "enum__thuong_hieu_v_version_xac_minh_vai_tro";
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_xac_minh_can_cu" varchar;
  ALTER TABLE "tai_lieu" ADD COLUMN "xac_minh_nguoi" varchar;
  ALTER TABLE "tai_lieu" ADD COLUMN "xac_minh_vai_tro" "enum_tai_lieu_xac_minh_vai_tro";
  ALTER TABLE "tai_lieu" ADD COLUMN "xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "tai_lieu" ADD COLUMN "xac_minh_can_cu" varchar;
  ALTER TABLE "_tai_lieu_v" ADD COLUMN "version_xac_minh_nguoi" varchar;
  ALTER TABLE "_tai_lieu_v" ADD COLUMN "version_xac_minh_vai_tro" "enum__tai_lieu_v_version_xac_minh_vai_tro";
  ALTER TABLE "_tai_lieu_v" ADD COLUMN "version_xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "_tai_lieu_v" ADD COLUMN "version_xac_minh_can_cu" varchar;
  ALTER TABLE "cong_trinh" ADD COLUMN "xac_minh_nguoi" varchar;
  ALTER TABLE "cong_trinh" ADD COLUMN "xac_minh_vai_tro" "enum_cong_trinh_xac_minh_vai_tro";
  ALTER TABLE "cong_trinh" ADD COLUMN "xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "cong_trinh" ADD COLUMN "xac_minh_can_cu" varchar;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_xac_minh_nguoi" varchar;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_xac_minh_vai_tro" "enum__cong_trinh_v_version_xac_minh_vai_tro";
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_xac_minh_ngay" timestamp(3) with time zone;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_xac_minh_can_cu" varchar;
  ALTER TABLE "san_pham_hoi_dap" ADD CONSTRAINT "san_pham_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v_version_hoi_dap" ADD CONSTRAINT "_san_pham_v_version_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_san_pham_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nhom_san_pham_hoi_dap" ADD CONSTRAINT "nhom_san_pham_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nhom_san_pham_v_version_hoi_dap" ADD CONSTRAINT "_nhom_san_pham_v_version_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_nhom_san_pham_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "thuong_hieu_hoi_dap" ADD CONSTRAINT "thuong_hieu_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "thuong_hieu_rels" ADD CONSTRAINT "thuong_hieu_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "thuong_hieu_rels" ADD CONSTRAINT "thuong_hieu_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v_version_hoi_dap" ADD CONSTRAINT "_thuong_hieu_v_version_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_thuong_hieu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v_rels" ADD CONSTRAINT "_thuong_hieu_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_thuong_hieu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v_rels" ADD CONSTRAINT "_thuong_hieu_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bai_viet_hoi_dap" ADD CONSTRAINT "bai_viet_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_version_hoi_dap" ADD CONSTRAINT "_bai_viet_v_version_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_bai_viet_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trang_hoi_dap" ADD CONSTRAINT "trang_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trang"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_trang_v_version_hoi_dap" ADD CONSTRAINT "_trang_v_version_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_trang_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_hoi_dap" ADD CONSTRAINT "cong_trinh_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_version_hoi_dap" ADD CONSTRAINT "_cong_trinh_v_version_hoi_dap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "san_pham_hoi_dap_order_idx" ON "san_pham_hoi_dap" USING btree ("_order");
  CREATE INDEX "san_pham_hoi_dap_parent_id_idx" ON "san_pham_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "_san_pham_v_version_hoi_dap_order_idx" ON "_san_pham_v_version_hoi_dap" USING btree ("_order");
  CREATE INDEX "_san_pham_v_version_hoi_dap_parent_id_idx" ON "_san_pham_v_version_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "nhom_san_pham_hoi_dap_order_idx" ON "nhom_san_pham_hoi_dap" USING btree ("_order");
  CREATE INDEX "nhom_san_pham_hoi_dap_parent_id_idx" ON "nhom_san_pham_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "_nhom_san_pham_v_version_hoi_dap_order_idx" ON "_nhom_san_pham_v_version_hoi_dap" USING btree ("_order");
  CREATE INDEX "_nhom_san_pham_v_version_hoi_dap_parent_id_idx" ON "_nhom_san_pham_v_version_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "thuong_hieu_hoi_dap_order_idx" ON "thuong_hieu_hoi_dap" USING btree ("_order");
  CREATE INDEX "thuong_hieu_hoi_dap_parent_id_idx" ON "thuong_hieu_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "thuong_hieu_rels_order_idx" ON "thuong_hieu_rels" USING btree ("order");
  CREATE INDEX "thuong_hieu_rels_parent_idx" ON "thuong_hieu_rels" USING btree ("parent_id");
  CREATE INDEX "thuong_hieu_rels_path_idx" ON "thuong_hieu_rels" USING btree ("path");
  CREATE INDEX "thuong_hieu_rels_media_id_idx" ON "thuong_hieu_rels" USING btree ("media_id");
  CREATE INDEX "_thuong_hieu_v_version_hoi_dap_order_idx" ON "_thuong_hieu_v_version_hoi_dap" USING btree ("_order");
  CREATE INDEX "_thuong_hieu_v_version_hoi_dap_parent_id_idx" ON "_thuong_hieu_v_version_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "_thuong_hieu_v_rels_order_idx" ON "_thuong_hieu_v_rels" USING btree ("order");
  CREATE INDEX "_thuong_hieu_v_rels_parent_idx" ON "_thuong_hieu_v_rels" USING btree ("parent_id");
  CREATE INDEX "_thuong_hieu_v_rels_path_idx" ON "_thuong_hieu_v_rels" USING btree ("path");
  CREATE INDEX "_thuong_hieu_v_rels_media_id_idx" ON "_thuong_hieu_v_rels" USING btree ("media_id");
  CREATE INDEX "bai_viet_hoi_dap_order_idx" ON "bai_viet_hoi_dap" USING btree ("_order");
  CREATE INDEX "bai_viet_hoi_dap_parent_id_idx" ON "bai_viet_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "_bai_viet_v_version_hoi_dap_order_idx" ON "_bai_viet_v_version_hoi_dap" USING btree ("_order");
  CREATE INDEX "_bai_viet_v_version_hoi_dap_parent_id_idx" ON "_bai_viet_v_version_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "trang_hoi_dap_order_idx" ON "trang_hoi_dap" USING btree ("_order");
  CREATE INDEX "trang_hoi_dap_parent_id_idx" ON "trang_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "_trang_v_version_hoi_dap_order_idx" ON "_trang_v_version_hoi_dap" USING btree ("_order");
  CREATE INDEX "_trang_v_version_hoi_dap_parent_id_idx" ON "_trang_v_version_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "cong_trinh_hoi_dap_order_idx" ON "cong_trinh_hoi_dap" USING btree ("_order");
  CREATE INDEX "cong_trinh_hoi_dap_parent_id_idx" ON "cong_trinh_hoi_dap" USING btree ("_parent_id");
  CREATE INDEX "_cong_trinh_v_version_hoi_dap_order_idx" ON "_cong_trinh_v_version_hoi_dap" USING btree ("_order");
  CREATE INDEX "_cong_trinh_v_version_hoi_dap_parent_id_idx" ON "_cong_trinh_v_version_hoi_dap" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_san_pham_v_version_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "nhom_san_pham_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_nhom_san_pham_v_version_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "thuong_hieu_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "thuong_hieu_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_thuong_hieu_v_version_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_thuong_hieu_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "bai_viet_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_bai_viet_v_version_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_v_version_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cong_trinh_hoi_dap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_cong_trinh_v_version_hoi_dap" DISABLE ROW LEVEL SECURITY;
  DROP TABLE IF EXISTS "san_pham_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "_san_pham_v_version_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "nhom_san_pham_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "_nhom_san_pham_v_version_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "thuong_hieu_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "thuong_hieu_rels" CASCADE;
  DROP TABLE IF EXISTS "_thuong_hieu_v_version_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "_thuong_hieu_v_rels" CASCADE;
  DROP TABLE IF EXISTS "bai_viet_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "_bai_viet_v_version_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "trang_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "_trang_v_version_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "cong_trinh_hoi_dap" CASCADE;
  DROP TABLE IF EXISTS "_cong_trinh_v_version_hoi_dap" CASCADE;
  ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DATA TYPE text;
  UPDATE "san_pham" SET "trang_thai" = 'con-ban' WHERE "trang_thai" = 'chua-xac-minh';
  ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DEFAULT 'con-ban'::text;
  DROP TYPE "public"."enum_san_pham_trang_thai";
  CREATE TYPE "public"."enum_san_pham_trang_thai" AS ENUM('con-ban', 'ngung-ban', 'chua-ban');
  ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DEFAULT 'con-ban'::"public"."enum_san_pham_trang_thai";
  ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DATA TYPE "public"."enum_san_pham_trang_thai" USING "trang_thai"::"public"."enum_san_pham_trang_thai";
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DATA TYPE text;
  UPDATE "_san_pham_v" SET "version_trang_thai" = 'con-ban' WHERE "version_trang_thai" = 'chua-xac-minh';
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DEFAULT 'con-ban'::text;
  DROP TYPE "public"."enum__san_pham_v_version_trang_thai";
  CREATE TYPE "public"."enum__san_pham_v_version_trang_thai" AS ENUM('con-ban', 'ngung-ban', 'chua-ban');
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DEFAULT 'con-ban'::"public"."enum__san_pham_v_version_trang_thai";
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DATA TYPE "public"."enum__san_pham_v_version_trang_thai" USING "version_trang_thai"::"public"."enum__san_pham_v_version_trang_thai";
  ALTER TABLE "san_pham" DROP COLUMN IF EXISTS "xac_minh_nguoi";
  ALTER TABLE "san_pham" DROP COLUMN IF EXISTS "xac_minh_vai_tro";
  ALTER TABLE "san_pham" DROP COLUMN IF EXISTS "xac_minh_ngay";
  ALTER TABLE "san_pham" DROP COLUMN IF EXISTS "xac_minh_can_cu";
  ALTER TABLE "_san_pham_v" DROP COLUMN IF EXISTS "version_xac_minh_nguoi";
  ALTER TABLE "_san_pham_v" DROP COLUMN IF EXISTS "version_xac_minh_vai_tro";
  ALTER TABLE "_san_pham_v" DROP COLUMN IF EXISTS "version_xac_minh_ngay";
  ALTER TABLE "_san_pham_v" DROP COLUMN IF EXISTS "version_xac_minh_can_cu";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "ho_so_phan_phoi_trang_thai";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "ho_so_phan_phoi_don_vi_cap";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "ho_so_phan_phoi_pham_vi";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "ho_so_phan_phoi_hieu_luc_tu";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "ho_so_phan_phoi_hieu_luc_den";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "xac_minh_nguoi";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "xac_minh_vai_tro";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "xac_minh_ngay";
  ALTER TABLE "thuong_hieu" DROP COLUMN IF EXISTS "xac_minh_can_cu";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_ho_so_phan_phoi_trang_thai";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_ho_so_phan_phoi_don_vi_cap";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_ho_so_phan_phoi_pham_vi";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_ho_so_phan_phoi_hieu_luc_tu";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_ho_so_phan_phoi_hieu_luc_den";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_xac_minh_nguoi";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_xac_minh_vai_tro";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_xac_minh_ngay";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN IF EXISTS "version_xac_minh_can_cu";
  ALTER TABLE "tai_lieu" DROP COLUMN IF EXISTS "xac_minh_nguoi";
  ALTER TABLE "tai_lieu" DROP COLUMN IF EXISTS "xac_minh_vai_tro";
  ALTER TABLE "tai_lieu" DROP COLUMN IF EXISTS "xac_minh_ngay";
  ALTER TABLE "tai_lieu" DROP COLUMN IF EXISTS "xac_minh_can_cu";
  ALTER TABLE "_tai_lieu_v" DROP COLUMN IF EXISTS "version_xac_minh_nguoi";
  ALTER TABLE "_tai_lieu_v" DROP COLUMN IF EXISTS "version_xac_minh_vai_tro";
  ALTER TABLE "_tai_lieu_v" DROP COLUMN IF EXISTS "version_xac_minh_ngay";
  ALTER TABLE "_tai_lieu_v" DROP COLUMN IF EXISTS "version_xac_minh_can_cu";
  ALTER TABLE "cong_trinh" DROP COLUMN IF EXISTS "xac_minh_nguoi";
  ALTER TABLE "cong_trinh" DROP COLUMN IF EXISTS "xac_minh_vai_tro";
  ALTER TABLE "cong_trinh" DROP COLUMN IF EXISTS "xac_minh_ngay";
  ALTER TABLE "cong_trinh" DROP COLUMN IF EXISTS "xac_minh_can_cu";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN IF EXISTS "version_xac_minh_nguoi";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN IF EXISTS "version_xac_minh_vai_tro";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN IF EXISTS "version_xac_minh_ngay";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN IF EXISTS "version_xac_minh_can_cu";
  DROP TYPE "public"."enum_san_pham_xac_minh_vai_tro";
  DROP TYPE "public"."enum__san_pham_v_version_xac_minh_vai_tro";
  DROP TYPE IF EXISTS "public"."enum_thuong_hieu_ho_so_phan_phoi_trang_thai";
  DROP TYPE IF EXISTS "public"."enum_thuong_hieu_xac_minh_vai_tro";
  DROP TYPE IF EXISTS "public"."enum__thuong_hieu_v_version_ho_so_phan_phoi_trang_thai";
  DROP TYPE IF EXISTS "public"."enum__thuong_hieu_v_version_xac_minh_vai_tro";
  DROP TYPE "public"."enum_tai_lieu_xac_minh_vai_tro";
  DROP TYPE "public"."enum__tai_lieu_v_version_xac_minh_vai_tro";
  DROP TYPE "public"."enum_cong_trinh_xac_minh_vai_tro";
  DROP TYPE "public"."enum__cong_trinh_v_version_xac_minh_vai_tro";`)
}
