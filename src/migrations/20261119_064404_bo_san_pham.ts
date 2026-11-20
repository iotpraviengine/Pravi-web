import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_san_pham_thong_so_trang_thai" AS ENUM('chua-doi-chieu', 'da-doi-chieu');
  CREATE TYPE "public"."enum_san_pham_trang_thai" AS ENUM('con-ban', 'ngung-ban', 'chua-ban');
  CREATE TYPE "public"."enum_san_pham_bo_loc_trong_nha_ngoai_troi" AS ENUM('trong-nha', 'ngoai-troi', 'ca-hai');
  CREATE TYPE "public"."enum_san_pham_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__san_pham_v_version_thong_so_trang_thai" AS ENUM('chua-doi-chieu', 'da-doi-chieu');
  CREATE TYPE "public"."enum__san_pham_v_version_trang_thai" AS ENUM('con-ban', 'ngung-ban', 'chua-ban');
  CREATE TYPE "public"."enum__san_pham_v_version_bo_loc_trong_nha_ngoai_troi" AS ENUM('trong-nha', 'ngoai-troi', 'ca-hai');
  CREATE TYPE "public"."enum__san_pham_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_nhom_san_pham_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__nhom_san_pham_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_thuong_hieu_vai_tro" AS ENUM('nha-phan-phoi-chinh-thuc', 'dai-ly', 'doi-tac');
  CREATE TYPE "public"."enum_tai_lieu_loai" AS ENUM('catalog', 'datasheet', 'huong-dan');
  CREATE TABLE "san_pham_thong_so" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nhom" varchar,
  	"ten" varchar,
  	"gia_tri" varchar,
  	"don_vi" varchar,
  	"nguon_tai_lieu_id" integer,
  	"nguon_url" varchar,
  	"trang_thai" "enum_san_pham_thong_so_trang_thai" DEFAULT 'chua-doi-chieu'
  );
  
  CREATE TABLE "san_pham" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"ma" varchar,
  	"thuong_hieu_id" integer,
  	"trang_thai" "enum_san_pham_trang_thai" DEFAULT 'con-ban',
  	"thay_the_id" integer,
  	"mo_ta_ngan" varchar,
  	"noi_dung" varchar,
  	"can_duyet_van" boolean DEFAULT false,
  	"noi_dung_goc" varchar,
  	"bo_loc_trong_nha_ngoai_troi" "enum_san_pham_bo_loc_trong_nha_ngoai_troi",
  	"bo_loc_buoc_diem_anh" numeric,
  	"seo_tieu_de" varchar,
  	"seo_mo_ta" varchar,
  	"slug" varchar,
  	"wp_id" numeric,
  	"slug_cu" varchar,
  	"de_nghi_go_ly_do" varchar,
  	"de_nghi_go_dich_goi_y" varchar,
  	"de_nghi_go_nguoi_de_nghi_id" integer,
  	"de_nghi_go_thoi_diem" timestamp(3) with time zone,
  	"dich_khi_go" varchar,
  	"tung_xuat_ban" boolean DEFAULT false,
  	"nguoi_dua_vao_thung_rac_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_san_pham_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "san_pham_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"nhom_san_pham_id" integer,
  	"media_id" integer,
  	"tai_lieu_id" integer,
  	"san_pham_id" integer
  );
  
  CREATE TABLE "_san_pham_v_version_thong_so" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nhom" varchar,
  	"ten" varchar,
  	"gia_tri" varchar,
  	"don_vi" varchar,
  	"nguon_tai_lieu_id" integer,
  	"nguon_url" varchar,
  	"trang_thai" "enum__san_pham_v_version_thong_so_trang_thai" DEFAULT 'chua-doi-chieu',
  	"_uuid" varchar
  );
  
  CREATE TABLE "_san_pham_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_ten" varchar,
  	"version_ma" varchar,
  	"version_thuong_hieu_id" integer,
  	"version_trang_thai" "enum__san_pham_v_version_trang_thai" DEFAULT 'con-ban',
  	"version_thay_the_id" integer,
  	"version_mo_ta_ngan" varchar,
  	"version_noi_dung" varchar,
  	"version_can_duyet_van" boolean DEFAULT false,
  	"version_noi_dung_goc" varchar,
  	"version_bo_loc_trong_nha_ngoai_troi" "enum__san_pham_v_version_bo_loc_trong_nha_ngoai_troi",
  	"version_bo_loc_buoc_diem_anh" numeric,
  	"version_seo_tieu_de" varchar,
  	"version_seo_mo_ta" varchar,
  	"version_slug" varchar,
  	"version_wp_id" numeric,
  	"version_slug_cu" varchar,
  	"version_de_nghi_go_ly_do" varchar,
  	"version_de_nghi_go_dich_goi_y" varchar,
  	"version_de_nghi_go_nguoi_de_nghi_id" integer,
  	"version_de_nghi_go_thoi_diem" timestamp(3) with time zone,
  	"version_dich_khi_go" varchar,
  	"version_tung_xuat_ban" boolean DEFAULT false,
  	"version_nguoi_dua_vao_thung_rac_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__san_pham_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_san_pham_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"nhom_san_pham_id" integer,
  	"media_id" integer,
  	"tai_lieu_id" integer,
  	"san_pham_id" integer
  );
  
  CREATE TABLE "nhom_san_pham" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"mo_ta" varchar,
  	"cha_id" integer,
  	"anh_id" integer,
  	"thu_tu" numeric DEFAULT 100,
  	"seo_tieu_de" varchar,
  	"seo_mo_ta" varchar,
  	"slug" varchar,
  	"wp_id" numeric,
  	"slug_cu" varchar,
  	"de_nghi_go_ly_do" varchar,
  	"de_nghi_go_dich_goi_y" varchar,
  	"de_nghi_go_nguoi_de_nghi_id" integer,
  	"de_nghi_go_thoi_diem" timestamp(3) with time zone,
  	"dich_khi_go" varchar,
  	"tung_xuat_ban" boolean DEFAULT false,
  	"nguoi_dua_vao_thung_rac_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_nhom_san_pham_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_nhom_san_pham_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_ten" varchar,
  	"version_mo_ta" varchar,
  	"version_cha_id" integer,
  	"version_anh_id" integer,
  	"version_thu_tu" numeric DEFAULT 100,
  	"version_seo_tieu_de" varchar,
  	"version_seo_mo_ta" varchar,
  	"version_slug" varchar,
  	"version_wp_id" numeric,
  	"version_slug_cu" varchar,
  	"version_de_nghi_go_ly_do" varchar,
  	"version_de_nghi_go_dich_goi_y" varchar,
  	"version_de_nghi_go_nguoi_de_nghi_id" integer,
  	"version_de_nghi_go_thoi_diem" timestamp(3) with time zone,
  	"version_dich_khi_go" varchar,
  	"version_tung_xuat_ban" boolean DEFAULT false,
  	"version_nguoi_dua_vao_thung_rac_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__nhom_san_pham_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "thuong_hieu_ten_mien_hang" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten_mien" varchar NOT NULL
  );
  
  CREATE TABLE "thuong_hieu" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"vai_tro" "enum_thuong_hieu_vai_tro" DEFAULT 'doi-tac',
  	"huy_hieu" varchar,
  	"gioi_thieu" varchar,
  	"logo_nen_toi_id" integer,
  	"logo_nen_sang_id" integer,
  	"trong_tam" boolean DEFAULT false,
  	"dang_ban" boolean DEFAULT true,
  	"hien_trang_chu" boolean DEFAULT false,
  	"thu_tu" numeric DEFAULT 100,
  	"wp_term_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "tai_lieu" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"loai" "enum_tai_lieu_loai" DEFAULT 'catalog' NOT NULL,
  	"hang_id" integer,
  	"file_id" integer,
  	"url_hang" varchar,
  	"ten_ban" varchar,
  	"checksum" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "tai_lieu_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"san_pham_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "san_pham_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "nhom_san_pham_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "thuong_hieu_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tai_lieu_id" integer;
  ALTER TABLE "san_pham_thong_so" ADD CONSTRAINT "san_pham_thong_so_nguon_tai_lieu_id_tai_lieu_id_fk" FOREIGN KEY ("nguon_tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "san_pham_thong_so" ADD CONSTRAINT "san_pham_thong_so_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "san_pham" ADD CONSTRAINT "san_pham_thuong_hieu_id_thuong_hieu_id_fk" FOREIGN KEY ("thuong_hieu_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "san_pham" ADD CONSTRAINT "san_pham_thay_the_id_san_pham_id_fk" FOREIGN KEY ("thay_the_id") REFERENCES "public"."san_pham"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "san_pham" ADD CONSTRAINT "san_pham_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "san_pham" ADD CONSTRAINT "san_pham_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "san_pham_rels" ADD CONSTRAINT "san_pham_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "san_pham_rels" ADD CONSTRAINT "san_pham_rels_nhom_san_pham_fk" FOREIGN KEY ("nhom_san_pham_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "san_pham_rels" ADD CONSTRAINT "san_pham_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "san_pham_rels" ADD CONSTRAINT "san_pham_rels_tai_lieu_fk" FOREIGN KEY ("tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "san_pham_rels" ADD CONSTRAINT "san_pham_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v_version_thong_so" ADD CONSTRAINT "_san_pham_v_version_thong_so_nguon_tai_lieu_id_tai_lieu_id_fk" FOREIGN KEY ("nguon_tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v_version_thong_so" ADD CONSTRAINT "_san_pham_v_version_thong_so_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_san_pham_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v" ADD CONSTRAINT "_san_pham_v_parent_id_san_pham_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."san_pham"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v" ADD CONSTRAINT "_san_pham_v_version_thuong_hieu_id_thuong_hieu_id_fk" FOREIGN KEY ("version_thuong_hieu_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v" ADD CONSTRAINT "_san_pham_v_version_thay_the_id_san_pham_id_fk" FOREIGN KEY ("version_thay_the_id") REFERENCES "public"."san_pham"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v" ADD CONSTRAINT "_san_pham_v_version_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("version_de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v" ADD CONSTRAINT "_san_pham_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_san_pham_v_rels" ADD CONSTRAINT "_san_pham_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_san_pham_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v_rels" ADD CONSTRAINT "_san_pham_v_rels_nhom_san_pham_fk" FOREIGN KEY ("nhom_san_pham_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v_rels" ADD CONSTRAINT "_san_pham_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v_rels" ADD CONSTRAINT "_san_pham_v_rels_tai_lieu_fk" FOREIGN KEY ("tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_san_pham_v_rels" ADD CONSTRAINT "_san_pham_v_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nhom_san_pham" ADD CONSTRAINT "nhom_san_pham_cha_id_nhom_san_pham_id_fk" FOREIGN KEY ("cha_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nhom_san_pham" ADD CONSTRAINT "nhom_san_pham_anh_id_media_id_fk" FOREIGN KEY ("anh_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nhom_san_pham" ADD CONSTRAINT "nhom_san_pham_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nhom_san_pham" ADD CONSTRAINT "nhom_san_pham_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_nhom_san_pham_v" ADD CONSTRAINT "_nhom_san_pham_v_parent_id_nhom_san_pham_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_nhom_san_pham_v" ADD CONSTRAINT "_nhom_san_pham_v_version_cha_id_nhom_san_pham_id_fk" FOREIGN KEY ("version_cha_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_nhom_san_pham_v" ADD CONSTRAINT "_nhom_san_pham_v_version_anh_id_media_id_fk" FOREIGN KEY ("version_anh_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_nhom_san_pham_v" ADD CONSTRAINT "_nhom_san_pham_v_version_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("version_de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_nhom_san_pham_v" ADD CONSTRAINT "_nhom_san_pham_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "thuong_hieu_ten_mien_hang" ADD CONSTRAINT "thuong_hieu_ten_mien_hang_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "thuong_hieu" ADD CONSTRAINT "thuong_hieu_logo_nen_toi_id_media_id_fk" FOREIGN KEY ("logo_nen_toi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "thuong_hieu" ADD CONSTRAINT "thuong_hieu_logo_nen_sang_id_media_id_fk" FOREIGN KEY ("logo_nen_sang_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tai_lieu" ADD CONSTRAINT "tai_lieu_hang_id_thuong_hieu_id_fk" FOREIGN KEY ("hang_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tai_lieu" ADD CONSTRAINT "tai_lieu_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tai_lieu_rels" ADD CONSTRAINT "tai_lieu_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tai_lieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tai_lieu_rels" ADD CONSTRAINT "tai_lieu_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "san_pham_thong_so_order_idx" ON "san_pham_thong_so" USING btree ("_order");
  CREATE INDEX "san_pham_thong_so_parent_id_idx" ON "san_pham_thong_so" USING btree ("_parent_id");
  CREATE INDEX "san_pham_thong_so_nguon_tai_lieu_idx" ON "san_pham_thong_so" USING btree ("nguon_tai_lieu_id");
  CREATE INDEX "san_pham_thuong_hieu_idx" ON "san_pham" USING btree ("thuong_hieu_id");
  CREATE INDEX "san_pham_thay_the_idx" ON "san_pham" USING btree ("thay_the_id");
  CREATE INDEX "san_pham_slug_idx" ON "san_pham" USING btree ("slug");
  CREATE INDEX "san_pham_wp_id_idx" ON "san_pham" USING btree ("wp_id");
  CREATE INDEX "san_pham_de_nghi_go_de_nghi_go_nguoi_de_nghi_idx" ON "san_pham" USING btree ("de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "san_pham_nguoi_dua_vao_thung_rac_idx" ON "san_pham" USING btree ("nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "san_pham_updated_at_idx" ON "san_pham" USING btree ("updated_at");
  CREATE INDEX "san_pham_created_at_idx" ON "san_pham" USING btree ("created_at");
  CREATE INDEX "san_pham_deleted_at_idx" ON "san_pham" USING btree ("deleted_at");
  CREATE INDEX "san_pham__status_idx" ON "san_pham" USING btree ("_status");
  CREATE INDEX "san_pham_rels_order_idx" ON "san_pham_rels" USING btree ("order");
  CREATE INDEX "san_pham_rels_parent_idx" ON "san_pham_rels" USING btree ("parent_id");
  CREATE INDEX "san_pham_rels_path_idx" ON "san_pham_rels" USING btree ("path");
  CREATE INDEX "san_pham_rels_nhom_san_pham_id_idx" ON "san_pham_rels" USING btree ("nhom_san_pham_id");
  CREATE INDEX "san_pham_rels_media_id_idx" ON "san_pham_rels" USING btree ("media_id");
  CREATE INDEX "san_pham_rels_tai_lieu_id_idx" ON "san_pham_rels" USING btree ("tai_lieu_id");
  CREATE INDEX "san_pham_rels_san_pham_id_idx" ON "san_pham_rels" USING btree ("san_pham_id");
  CREATE INDEX "_san_pham_v_version_thong_so_order_idx" ON "_san_pham_v_version_thong_so" USING btree ("_order");
  CREATE INDEX "_san_pham_v_version_thong_so_parent_id_idx" ON "_san_pham_v_version_thong_so" USING btree ("_parent_id");
  CREATE INDEX "_san_pham_v_version_thong_so_nguon_tai_lieu_idx" ON "_san_pham_v_version_thong_so" USING btree ("nguon_tai_lieu_id");
  CREATE INDEX "_san_pham_v_parent_idx" ON "_san_pham_v" USING btree ("parent_id");
  CREATE INDEX "_san_pham_v_version_version_thuong_hieu_idx" ON "_san_pham_v" USING btree ("version_thuong_hieu_id");
  CREATE INDEX "_san_pham_v_version_version_thay_the_idx" ON "_san_pham_v" USING btree ("version_thay_the_id");
  CREATE INDEX "_san_pham_v_version_version_slug_idx" ON "_san_pham_v" USING btree ("version_slug");
  CREATE INDEX "_san_pham_v_version_version_wp_id_idx" ON "_san_pham_v" USING btree ("version_wp_id");
  CREATE INDEX "_san_pham_v_version_de_nghi_go_version_de_nghi_go_nguoi__idx" ON "_san_pham_v" USING btree ("version_de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "_san_pham_v_version_version_nguoi_dua_vao_thung_rac_idx" ON "_san_pham_v" USING btree ("version_nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "_san_pham_v_version_version_updated_at_idx" ON "_san_pham_v" USING btree ("version_updated_at");
  CREATE INDEX "_san_pham_v_version_version_created_at_idx" ON "_san_pham_v" USING btree ("version_created_at");
  CREATE INDEX "_san_pham_v_version_version_deleted_at_idx" ON "_san_pham_v" USING btree ("version_deleted_at");
  CREATE INDEX "_san_pham_v_version_version__status_idx" ON "_san_pham_v" USING btree ("version__status");
  CREATE INDEX "_san_pham_v_created_at_idx" ON "_san_pham_v" USING btree ("created_at");
  CREATE INDEX "_san_pham_v_updated_at_idx" ON "_san_pham_v" USING btree ("updated_at");
  CREATE INDEX "_san_pham_v_latest_idx" ON "_san_pham_v" USING btree ("latest");
  CREATE INDEX "_san_pham_v_rels_order_idx" ON "_san_pham_v_rels" USING btree ("order");
  CREATE INDEX "_san_pham_v_rels_parent_idx" ON "_san_pham_v_rels" USING btree ("parent_id");
  CREATE INDEX "_san_pham_v_rels_path_idx" ON "_san_pham_v_rels" USING btree ("path");
  CREATE INDEX "_san_pham_v_rels_nhom_san_pham_id_idx" ON "_san_pham_v_rels" USING btree ("nhom_san_pham_id");
  CREATE INDEX "_san_pham_v_rels_media_id_idx" ON "_san_pham_v_rels" USING btree ("media_id");
  CREATE INDEX "_san_pham_v_rels_tai_lieu_id_idx" ON "_san_pham_v_rels" USING btree ("tai_lieu_id");
  CREATE INDEX "_san_pham_v_rels_san_pham_id_idx" ON "_san_pham_v_rels" USING btree ("san_pham_id");
  CREATE INDEX "nhom_san_pham_cha_idx" ON "nhom_san_pham" USING btree ("cha_id");
  CREATE INDEX "nhom_san_pham_anh_idx" ON "nhom_san_pham" USING btree ("anh_id");
  CREATE INDEX "nhom_san_pham_slug_idx" ON "nhom_san_pham" USING btree ("slug");
  CREATE INDEX "nhom_san_pham_wp_id_idx" ON "nhom_san_pham" USING btree ("wp_id");
  CREATE INDEX "nhom_san_pham_de_nghi_go_de_nghi_go_nguoi_de_nghi_idx" ON "nhom_san_pham" USING btree ("de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "nhom_san_pham_nguoi_dua_vao_thung_rac_idx" ON "nhom_san_pham" USING btree ("nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "nhom_san_pham_updated_at_idx" ON "nhom_san_pham" USING btree ("updated_at");
  CREATE INDEX "nhom_san_pham_created_at_idx" ON "nhom_san_pham" USING btree ("created_at");
  CREATE INDEX "nhom_san_pham_deleted_at_idx" ON "nhom_san_pham" USING btree ("deleted_at");
  CREATE INDEX "nhom_san_pham__status_idx" ON "nhom_san_pham" USING btree ("_status");
  CREATE INDEX "_nhom_san_pham_v_parent_idx" ON "_nhom_san_pham_v" USING btree ("parent_id");
  CREATE INDEX "_nhom_san_pham_v_version_version_cha_idx" ON "_nhom_san_pham_v" USING btree ("version_cha_id");
  CREATE INDEX "_nhom_san_pham_v_version_version_anh_idx" ON "_nhom_san_pham_v" USING btree ("version_anh_id");
  CREATE INDEX "_nhom_san_pham_v_version_version_slug_idx" ON "_nhom_san_pham_v" USING btree ("version_slug");
  CREATE INDEX "_nhom_san_pham_v_version_version_wp_id_idx" ON "_nhom_san_pham_v" USING btree ("version_wp_id");
  CREATE INDEX "_nhom_san_pham_v_version_de_nghi_go_version_de_nghi_go_n_idx" ON "_nhom_san_pham_v" USING btree ("version_de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "_nhom_san_pham_v_version_version_nguoi_dua_vao_thung_rac_idx" ON "_nhom_san_pham_v" USING btree ("version_nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "_nhom_san_pham_v_version_version_updated_at_idx" ON "_nhom_san_pham_v" USING btree ("version_updated_at");
  CREATE INDEX "_nhom_san_pham_v_version_version_created_at_idx" ON "_nhom_san_pham_v" USING btree ("version_created_at");
  CREATE INDEX "_nhom_san_pham_v_version_version_deleted_at_idx" ON "_nhom_san_pham_v" USING btree ("version_deleted_at");
  CREATE INDEX "_nhom_san_pham_v_version_version__status_idx" ON "_nhom_san_pham_v" USING btree ("version__status");
  CREATE INDEX "_nhom_san_pham_v_created_at_idx" ON "_nhom_san_pham_v" USING btree ("created_at");
  CREATE INDEX "_nhom_san_pham_v_updated_at_idx" ON "_nhom_san_pham_v" USING btree ("updated_at");
  CREATE INDEX "_nhom_san_pham_v_latest_idx" ON "_nhom_san_pham_v" USING btree ("latest");
  CREATE INDEX "thuong_hieu_ten_mien_hang_order_idx" ON "thuong_hieu_ten_mien_hang" USING btree ("_order");
  CREATE INDEX "thuong_hieu_ten_mien_hang_parent_id_idx" ON "thuong_hieu_ten_mien_hang" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "thuong_hieu_slug_idx" ON "thuong_hieu" USING btree ("slug");
  CREATE INDEX "thuong_hieu_logo_nen_toi_idx" ON "thuong_hieu" USING btree ("logo_nen_toi_id");
  CREATE INDEX "thuong_hieu_logo_nen_sang_idx" ON "thuong_hieu" USING btree ("logo_nen_sang_id");
  CREATE INDEX "thuong_hieu_wp_term_id_idx" ON "thuong_hieu" USING btree ("wp_term_id");
  CREATE INDEX "thuong_hieu_updated_at_idx" ON "thuong_hieu" USING btree ("updated_at");
  CREATE INDEX "thuong_hieu_created_at_idx" ON "thuong_hieu" USING btree ("created_at");
  CREATE INDEX "thuong_hieu_deleted_at_idx" ON "thuong_hieu" USING btree ("deleted_at");
  CREATE INDEX "tai_lieu_hang_idx" ON "tai_lieu" USING btree ("hang_id");
  CREATE INDEX "tai_lieu_file_idx" ON "tai_lieu" USING btree ("file_id");
  CREATE INDEX "tai_lieu_updated_at_idx" ON "tai_lieu" USING btree ("updated_at");
  CREATE INDEX "tai_lieu_created_at_idx" ON "tai_lieu" USING btree ("created_at");
  CREATE INDEX "tai_lieu_deleted_at_idx" ON "tai_lieu" USING btree ("deleted_at");
  CREATE INDEX "tai_lieu_rels_order_idx" ON "tai_lieu_rels" USING btree ("order");
  CREATE INDEX "tai_lieu_rels_parent_idx" ON "tai_lieu_rels" USING btree ("parent_id");
  CREATE INDEX "tai_lieu_rels_path_idx" ON "tai_lieu_rels" USING btree ("path");
  CREATE INDEX "tai_lieu_rels_san_pham_id_idx" ON "tai_lieu_rels" USING btree ("san_pham_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_nhom_san_pham_fk" FOREIGN KEY ("nhom_san_pham_id") REFERENCES "public"."nhom_san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_thuong_hieu_fk" FOREIGN KEY ("thuong_hieu_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tai_lieu_fk" FOREIGN KEY ("tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_san_pham_id_idx" ON "payload_locked_documents_rels" USING btree ("san_pham_id");
  CREATE INDEX "payload_locked_documents_rels_nhom_san_pham_id_idx" ON "payload_locked_documents_rels" USING btree ("nhom_san_pham_id");
  CREATE INDEX "payload_locked_documents_rels_thuong_hieu_id_idx" ON "payload_locked_documents_rels" USING btree ("thuong_hieu_id");
  CREATE INDEX "payload_locked_documents_rels_tai_lieu_id_idx" ON "payload_locked_documents_rels" USING btree ("tai_lieu_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham_thong_so" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "san_pham" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "san_pham_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_san_pham_v_version_thong_so" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_san_pham_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_san_pham_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "nhom_san_pham" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_nhom_san_pham_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "thuong_hieu_ten_mien_hang" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "thuong_hieu" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tai_lieu" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tai_lieu_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "san_pham_thong_so" CASCADE;
  DROP TABLE "san_pham" CASCADE;
  DROP TABLE "san_pham_rels" CASCADE;
  DROP TABLE "_san_pham_v_version_thong_so" CASCADE;
  DROP TABLE "_san_pham_v" CASCADE;
  DROP TABLE "_san_pham_v_rels" CASCADE;
  DROP TABLE "nhom_san_pham" CASCADE;
  DROP TABLE "_nhom_san_pham_v" CASCADE;
  DROP TABLE "thuong_hieu_ten_mien_hang" CASCADE;
  DROP TABLE "thuong_hieu" CASCADE;
  DROP TABLE "tai_lieu" CASCADE;
  DROP TABLE "tai_lieu_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_san_pham_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_nhom_san_pham_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_thuong_hieu_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_tai_lieu_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_san_pham_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_nhom_san_pham_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_thuong_hieu_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_tai_lieu_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "san_pham_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "nhom_san_pham_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "thuong_hieu_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "tai_lieu_id";
  DROP TYPE "public"."enum_san_pham_thong_so_trang_thai";
  DROP TYPE "public"."enum_san_pham_trang_thai";
  DROP TYPE "public"."enum_san_pham_bo_loc_trong_nha_ngoai_troi";
  DROP TYPE "public"."enum_san_pham_status";
  DROP TYPE "public"."enum__san_pham_v_version_thong_so_trang_thai";
  DROP TYPE "public"."enum__san_pham_v_version_trang_thai";
  DROP TYPE "public"."enum__san_pham_v_version_bo_loc_trong_nha_ngoai_troi";
  DROP TYPE "public"."enum__san_pham_v_version_status";
  DROP TYPE "public"."enum_nhom_san_pham_status";
  DROP TYPE "public"."enum__nhom_san_pham_v_version_status";
  DROP TYPE "public"."enum_thuong_hieu_vai_tro";
  DROP TYPE "public"."enum_tai_lieu_loai";`)
}
