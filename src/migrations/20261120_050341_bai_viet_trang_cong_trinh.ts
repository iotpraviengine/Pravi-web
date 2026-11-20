import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_bai_viet_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__bai_viet_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_chuyen_muc_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__chuyen_muc_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_trang_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__trang_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_cong_trinh_loai_khong_gian" AS ENUM('hoi-truong', 'phong-hop', 'san-khau-su-kien', 'quang-cao-ngoai-troi', 'truong-hoc-co-quan', 'tiec-cuoi-nha-hang', 'the-thao-cong-cong', 'bar-karaoke', 'nha-xuong');
  CREATE TYPE "public"."enum_cong_trinh_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__cong_trinh_v_version_loai_khong_gian" AS ENUM('hoi-truong', 'phong-hop', 'san-khau-su-kien', 'quang-cao-ngoai-troi', 'truong-hoc-co-quan', 'tiec-cuoi-nha-hang', 'the-thao-cong-cong', 'bar-karaoke', 'nha-xuong');
  CREATE TYPE "public"."enum__cong_trinh_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "bai_viet" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tieu_de" varchar,
  	"ngay_dang" timestamp(3) with time zone,
  	"ngay_sua" timestamp(3) with time zone,
  	"anh_dai_dien_id" integer,
  	"tom_tat" varchar,
  	"noi_dung" varchar,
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
  	"_status" "enum_bai_viet_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "bai_viet_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"chuyen_muc_id" integer,
  	"tai_lieu_id" integer,
  	"san_pham_id" integer
  );
  
  CREATE TABLE "_bai_viet_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_tieu_de" varchar,
  	"version_ngay_dang" timestamp(3) with time zone,
  	"version_ngay_sua" timestamp(3) with time zone,
  	"version_anh_dai_dien_id" integer,
  	"version_tom_tat" varchar,
  	"version_noi_dung" varchar,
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
  	"version__status" "enum__bai_viet_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_bai_viet_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"chuyen_muc_id" integer,
  	"tai_lieu_id" integer,
  	"san_pham_id" integer
  );
  
  CREATE TABLE "chuyen_muc" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"mo_ta" varchar,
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
  	"_status" "enum_chuyen_muc_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_chuyen_muc_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_ten" varchar,
  	"version_mo_ta" varchar,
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
  	"version__status" "enum__chuyen_muc_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "trang" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tieu_de" varchar,
  	"noi_dung" varchar,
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
  	"_status" "enum_trang_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_trang_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_tieu_de" varchar,
  	"version_noi_dung" varchar,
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
  	"version__status" "enum__trang_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "cong_trinh" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"dia_diem" varchar,
  	"loai_khong_gian" "enum_cong_trinh_loai_khong_gian",
  	"ngay" timestamp(3) with time zone,
  	"buoc_diem_anh" varchar,
  	"dien_tich" numeric,
  	"nam" numeric,
  	"tom_tat" varchar,
  	"bai_viet_id" integer,
  	"noi_dung" varchar,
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
  	"_status" "enum_cong_trinh_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "cong_trinh_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"san_pham_id" integer
  );
  
  CREATE TABLE "_cong_trinh_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_ten" varchar,
  	"version_dia_diem" varchar,
  	"version_loai_khong_gian" "enum__cong_trinh_v_version_loai_khong_gian",
  	"version_ngay" timestamp(3) with time zone,
  	"version_buoc_diem_anh" varchar,
  	"version_dien_tich" numeric,
  	"version_nam" numeric,
  	"version_tom_tat" varchar,
  	"version_bai_viet_id" integer,
  	"version_noi_dung" varchar,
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
  	"version__status" "enum__cong_trinh_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_cong_trinh_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"san_pham_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "bai_viet_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "chuyen_muc_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "trang_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "cong_trinh_id" integer;
  ALTER TABLE "bai_viet" ADD CONSTRAINT "bai_viet_anh_dai_dien_id_media_id_fk" FOREIGN KEY ("anh_dai_dien_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "bai_viet" ADD CONSTRAINT "bai_viet_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "bai_viet" ADD CONSTRAINT "bai_viet_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "bai_viet_rels" ADD CONSTRAINT "bai_viet_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bai_viet_rels" ADD CONSTRAINT "bai_viet_rels_chuyen_muc_fk" FOREIGN KEY ("chuyen_muc_id") REFERENCES "public"."chuyen_muc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bai_viet_rels" ADD CONSTRAINT "bai_viet_rels_tai_lieu_fk" FOREIGN KEY ("tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bai_viet_rels" ADD CONSTRAINT "bai_viet_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v" ADD CONSTRAINT "_bai_viet_v_parent_id_bai_viet_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."bai_viet"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bai_viet_v" ADD CONSTRAINT "_bai_viet_v_version_anh_dai_dien_id_media_id_fk" FOREIGN KEY ("version_anh_dai_dien_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bai_viet_v" ADD CONSTRAINT "_bai_viet_v_version_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("version_de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bai_viet_v" ADD CONSTRAINT "_bai_viet_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_rels" ADD CONSTRAINT "_bai_viet_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_bai_viet_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_rels" ADD CONSTRAINT "_bai_viet_v_rels_chuyen_muc_fk" FOREIGN KEY ("chuyen_muc_id") REFERENCES "public"."chuyen_muc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_rels" ADD CONSTRAINT "_bai_viet_v_rels_tai_lieu_fk" FOREIGN KEY ("tai_lieu_id") REFERENCES "public"."tai_lieu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_bai_viet_v_rels" ADD CONSTRAINT "_bai_viet_v_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "chuyen_muc" ADD CONSTRAINT "chuyen_muc_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "chuyen_muc" ADD CONSTRAINT "chuyen_muc_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_chuyen_muc_v" ADD CONSTRAINT "_chuyen_muc_v_parent_id_chuyen_muc_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."chuyen_muc"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_chuyen_muc_v" ADD CONSTRAINT "_chuyen_muc_v_version_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("version_de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_chuyen_muc_v" ADD CONSTRAINT "_chuyen_muc_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trang" ADD CONSTRAINT "trang_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trang" ADD CONSTRAINT "trang_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_trang_v" ADD CONSTRAINT "_trang_v_parent_id_trang_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."trang"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_trang_v" ADD CONSTRAINT "_trang_v_version_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("version_de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_trang_v" ADD CONSTRAINT "_trang_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cong_trinh" ADD CONSTRAINT "cong_trinh_bai_viet_id_bai_viet_id_fk" FOREIGN KEY ("bai_viet_id") REFERENCES "public"."bai_viet"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cong_trinh" ADD CONSTRAINT "cong_trinh_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cong_trinh" ADD CONSTRAINT "cong_trinh_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cong_trinh_rels" ADD CONSTRAINT "cong_trinh_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_rels" ADD CONSTRAINT "cong_trinh_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cong_trinh_rels" ADD CONSTRAINT "cong_trinh_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v" ADD CONSTRAINT "_cong_trinh_v_parent_id_cong_trinh_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cong_trinh"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v" ADD CONSTRAINT "_cong_trinh_v_version_bai_viet_id_bai_viet_id_fk" FOREIGN KEY ("version_bai_viet_id") REFERENCES "public"."bai_viet"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v" ADD CONSTRAINT "_cong_trinh_v_version_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("version_de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v" ADD CONSTRAINT "_cong_trinh_v_version_nguoi_dua_vao_thung_rac_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_dua_vao_thung_rac_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_rels" ADD CONSTRAINT "_cong_trinh_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_cong_trinh_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_rels" ADD CONSTRAINT "_cong_trinh_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v_rels" ADD CONSTRAINT "_cong_trinh_v_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "bai_viet_ngay_dang_idx" ON "bai_viet" USING btree ("ngay_dang");
  CREATE INDEX "bai_viet_anh_dai_dien_idx" ON "bai_viet" USING btree ("anh_dai_dien_id");
  CREATE INDEX "bai_viet_slug_idx" ON "bai_viet" USING btree ("slug");
  CREATE INDEX "bai_viet_wp_id_idx" ON "bai_viet" USING btree ("wp_id");
  CREATE INDEX "bai_viet_de_nghi_go_de_nghi_go_nguoi_de_nghi_idx" ON "bai_viet" USING btree ("de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "bai_viet_nguoi_dua_vao_thung_rac_idx" ON "bai_viet" USING btree ("nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "bai_viet_updated_at_idx" ON "bai_viet" USING btree ("updated_at");
  CREATE INDEX "bai_viet_created_at_idx" ON "bai_viet" USING btree ("created_at");
  CREATE INDEX "bai_viet_deleted_at_idx" ON "bai_viet" USING btree ("deleted_at");
  CREATE INDEX "bai_viet__status_idx" ON "bai_viet" USING btree ("_status");
  CREATE INDEX "bai_viet_rels_order_idx" ON "bai_viet_rels" USING btree ("order");
  CREATE INDEX "bai_viet_rels_parent_idx" ON "bai_viet_rels" USING btree ("parent_id");
  CREATE INDEX "bai_viet_rels_path_idx" ON "bai_viet_rels" USING btree ("path");
  CREATE INDEX "bai_viet_rels_chuyen_muc_id_idx" ON "bai_viet_rels" USING btree ("chuyen_muc_id");
  CREATE INDEX "bai_viet_rels_tai_lieu_id_idx" ON "bai_viet_rels" USING btree ("tai_lieu_id");
  CREATE INDEX "bai_viet_rels_san_pham_id_idx" ON "bai_viet_rels" USING btree ("san_pham_id");
  CREATE INDEX "_bai_viet_v_parent_idx" ON "_bai_viet_v" USING btree ("parent_id");
  CREATE INDEX "_bai_viet_v_version_version_ngay_dang_idx" ON "_bai_viet_v" USING btree ("version_ngay_dang");
  CREATE INDEX "_bai_viet_v_version_version_anh_dai_dien_idx" ON "_bai_viet_v" USING btree ("version_anh_dai_dien_id");
  CREATE INDEX "_bai_viet_v_version_version_slug_idx" ON "_bai_viet_v" USING btree ("version_slug");
  CREATE INDEX "_bai_viet_v_version_version_wp_id_idx" ON "_bai_viet_v" USING btree ("version_wp_id");
  CREATE INDEX "_bai_viet_v_version_de_nghi_go_version_de_nghi_go_nguoi__idx" ON "_bai_viet_v" USING btree ("version_de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "_bai_viet_v_version_version_nguoi_dua_vao_thung_rac_idx" ON "_bai_viet_v" USING btree ("version_nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "_bai_viet_v_version_version_updated_at_idx" ON "_bai_viet_v" USING btree ("version_updated_at");
  CREATE INDEX "_bai_viet_v_version_version_created_at_idx" ON "_bai_viet_v" USING btree ("version_created_at");
  CREATE INDEX "_bai_viet_v_version_version_deleted_at_idx" ON "_bai_viet_v" USING btree ("version_deleted_at");
  CREATE INDEX "_bai_viet_v_version_version__status_idx" ON "_bai_viet_v" USING btree ("version__status");
  CREATE INDEX "_bai_viet_v_created_at_idx" ON "_bai_viet_v" USING btree ("created_at");
  CREATE INDEX "_bai_viet_v_updated_at_idx" ON "_bai_viet_v" USING btree ("updated_at");
  CREATE INDEX "_bai_viet_v_latest_idx" ON "_bai_viet_v" USING btree ("latest");
  CREATE INDEX "_bai_viet_v_rels_order_idx" ON "_bai_viet_v_rels" USING btree ("order");
  CREATE INDEX "_bai_viet_v_rels_parent_idx" ON "_bai_viet_v_rels" USING btree ("parent_id");
  CREATE INDEX "_bai_viet_v_rels_path_idx" ON "_bai_viet_v_rels" USING btree ("path");
  CREATE INDEX "_bai_viet_v_rels_chuyen_muc_id_idx" ON "_bai_viet_v_rels" USING btree ("chuyen_muc_id");
  CREATE INDEX "_bai_viet_v_rels_tai_lieu_id_idx" ON "_bai_viet_v_rels" USING btree ("tai_lieu_id");
  CREATE INDEX "_bai_viet_v_rels_san_pham_id_idx" ON "_bai_viet_v_rels" USING btree ("san_pham_id");
  CREATE INDEX "chuyen_muc_slug_idx" ON "chuyen_muc" USING btree ("slug");
  CREATE INDEX "chuyen_muc_wp_id_idx" ON "chuyen_muc" USING btree ("wp_id");
  CREATE INDEX "chuyen_muc_de_nghi_go_de_nghi_go_nguoi_de_nghi_idx" ON "chuyen_muc" USING btree ("de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "chuyen_muc_nguoi_dua_vao_thung_rac_idx" ON "chuyen_muc" USING btree ("nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "chuyen_muc_updated_at_idx" ON "chuyen_muc" USING btree ("updated_at");
  CREATE INDEX "chuyen_muc_created_at_idx" ON "chuyen_muc" USING btree ("created_at");
  CREATE INDEX "chuyen_muc_deleted_at_idx" ON "chuyen_muc" USING btree ("deleted_at");
  CREATE INDEX "chuyen_muc__status_idx" ON "chuyen_muc" USING btree ("_status");
  CREATE INDEX "_chuyen_muc_v_parent_idx" ON "_chuyen_muc_v" USING btree ("parent_id");
  CREATE INDEX "_chuyen_muc_v_version_version_slug_idx" ON "_chuyen_muc_v" USING btree ("version_slug");
  CREATE INDEX "_chuyen_muc_v_version_version_wp_id_idx" ON "_chuyen_muc_v" USING btree ("version_wp_id");
  CREATE INDEX "_chuyen_muc_v_version_de_nghi_go_version_de_nghi_go_nguo_idx" ON "_chuyen_muc_v" USING btree ("version_de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "_chuyen_muc_v_version_version_nguoi_dua_vao_thung_rac_idx" ON "_chuyen_muc_v" USING btree ("version_nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "_chuyen_muc_v_version_version_updated_at_idx" ON "_chuyen_muc_v" USING btree ("version_updated_at");
  CREATE INDEX "_chuyen_muc_v_version_version_created_at_idx" ON "_chuyen_muc_v" USING btree ("version_created_at");
  CREATE INDEX "_chuyen_muc_v_version_version_deleted_at_idx" ON "_chuyen_muc_v" USING btree ("version_deleted_at");
  CREATE INDEX "_chuyen_muc_v_version_version__status_idx" ON "_chuyen_muc_v" USING btree ("version__status");
  CREATE INDEX "_chuyen_muc_v_created_at_idx" ON "_chuyen_muc_v" USING btree ("created_at");
  CREATE INDEX "_chuyen_muc_v_updated_at_idx" ON "_chuyen_muc_v" USING btree ("updated_at");
  CREATE INDEX "_chuyen_muc_v_latest_idx" ON "_chuyen_muc_v" USING btree ("latest");
  CREATE INDEX "trang_slug_idx" ON "trang" USING btree ("slug");
  CREATE INDEX "trang_wp_id_idx" ON "trang" USING btree ("wp_id");
  CREATE INDEX "trang_de_nghi_go_de_nghi_go_nguoi_de_nghi_idx" ON "trang" USING btree ("de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "trang_nguoi_dua_vao_thung_rac_idx" ON "trang" USING btree ("nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "trang_updated_at_idx" ON "trang" USING btree ("updated_at");
  CREATE INDEX "trang_created_at_idx" ON "trang" USING btree ("created_at");
  CREATE INDEX "trang_deleted_at_idx" ON "trang" USING btree ("deleted_at");
  CREATE INDEX "trang__status_idx" ON "trang" USING btree ("_status");
  CREATE INDEX "_trang_v_parent_idx" ON "_trang_v" USING btree ("parent_id");
  CREATE INDEX "_trang_v_version_version_slug_idx" ON "_trang_v" USING btree ("version_slug");
  CREATE INDEX "_trang_v_version_version_wp_id_idx" ON "_trang_v" USING btree ("version_wp_id");
  CREATE INDEX "_trang_v_version_de_nghi_go_version_de_nghi_go_nguoi_de__idx" ON "_trang_v" USING btree ("version_de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "_trang_v_version_version_nguoi_dua_vao_thung_rac_idx" ON "_trang_v" USING btree ("version_nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "_trang_v_version_version_updated_at_idx" ON "_trang_v" USING btree ("version_updated_at");
  CREATE INDEX "_trang_v_version_version_created_at_idx" ON "_trang_v" USING btree ("version_created_at");
  CREATE INDEX "_trang_v_version_version_deleted_at_idx" ON "_trang_v" USING btree ("version_deleted_at");
  CREATE INDEX "_trang_v_version_version__status_idx" ON "_trang_v" USING btree ("version__status");
  CREATE INDEX "_trang_v_created_at_idx" ON "_trang_v" USING btree ("created_at");
  CREATE INDEX "_trang_v_updated_at_idx" ON "_trang_v" USING btree ("updated_at");
  CREATE INDEX "_trang_v_latest_idx" ON "_trang_v" USING btree ("latest");
  CREATE INDEX "cong_trinh_loai_khong_gian_idx" ON "cong_trinh" USING btree ("loai_khong_gian");
  CREATE INDEX "cong_trinh_ngay_idx" ON "cong_trinh" USING btree ("ngay");
  CREATE INDEX "cong_trinh_bai_viet_idx" ON "cong_trinh" USING btree ("bai_viet_id");
  CREATE INDEX "cong_trinh_slug_idx" ON "cong_trinh" USING btree ("slug");
  CREATE INDEX "cong_trinh_wp_id_idx" ON "cong_trinh" USING btree ("wp_id");
  CREATE INDEX "cong_trinh_de_nghi_go_de_nghi_go_nguoi_de_nghi_idx" ON "cong_trinh" USING btree ("de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "cong_trinh_nguoi_dua_vao_thung_rac_idx" ON "cong_trinh" USING btree ("nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "cong_trinh_updated_at_idx" ON "cong_trinh" USING btree ("updated_at");
  CREATE INDEX "cong_trinh_created_at_idx" ON "cong_trinh" USING btree ("created_at");
  CREATE INDEX "cong_trinh_deleted_at_idx" ON "cong_trinh" USING btree ("deleted_at");
  CREATE INDEX "cong_trinh__status_idx" ON "cong_trinh" USING btree ("_status");
  CREATE INDEX "cong_trinh_rels_order_idx" ON "cong_trinh_rels" USING btree ("order");
  CREATE INDEX "cong_trinh_rels_parent_idx" ON "cong_trinh_rels" USING btree ("parent_id");
  CREATE INDEX "cong_trinh_rels_path_idx" ON "cong_trinh_rels" USING btree ("path");
  CREATE INDEX "cong_trinh_rels_media_id_idx" ON "cong_trinh_rels" USING btree ("media_id");
  CREATE INDEX "cong_trinh_rels_san_pham_id_idx" ON "cong_trinh_rels" USING btree ("san_pham_id");
  CREATE INDEX "_cong_trinh_v_parent_idx" ON "_cong_trinh_v" USING btree ("parent_id");
  CREATE INDEX "_cong_trinh_v_version_version_loai_khong_gian_idx" ON "_cong_trinh_v" USING btree ("version_loai_khong_gian");
  CREATE INDEX "_cong_trinh_v_version_version_ngay_idx" ON "_cong_trinh_v" USING btree ("version_ngay");
  CREATE INDEX "_cong_trinh_v_version_version_bai_viet_idx" ON "_cong_trinh_v" USING btree ("version_bai_viet_id");
  CREATE INDEX "_cong_trinh_v_version_version_slug_idx" ON "_cong_trinh_v" USING btree ("version_slug");
  CREATE INDEX "_cong_trinh_v_version_version_wp_id_idx" ON "_cong_trinh_v" USING btree ("version_wp_id");
  CREATE INDEX "_cong_trinh_v_version_de_nghi_go_version_de_nghi_go_nguo_idx" ON "_cong_trinh_v" USING btree ("version_de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "_cong_trinh_v_version_version_nguoi_dua_vao_thung_rac_idx" ON "_cong_trinh_v" USING btree ("version_nguoi_dua_vao_thung_rac_id");
  CREATE INDEX "_cong_trinh_v_version_version_updated_at_idx" ON "_cong_trinh_v" USING btree ("version_updated_at");
  CREATE INDEX "_cong_trinh_v_version_version_created_at_idx" ON "_cong_trinh_v" USING btree ("version_created_at");
  CREATE INDEX "_cong_trinh_v_version_version_deleted_at_idx" ON "_cong_trinh_v" USING btree ("version_deleted_at");
  CREATE INDEX "_cong_trinh_v_version_version__status_idx" ON "_cong_trinh_v" USING btree ("version__status");
  CREATE INDEX "_cong_trinh_v_created_at_idx" ON "_cong_trinh_v" USING btree ("created_at");
  CREATE INDEX "_cong_trinh_v_updated_at_idx" ON "_cong_trinh_v" USING btree ("updated_at");
  CREATE INDEX "_cong_trinh_v_latest_idx" ON "_cong_trinh_v" USING btree ("latest");
  CREATE INDEX "_cong_trinh_v_rels_order_idx" ON "_cong_trinh_v_rels" USING btree ("order");
  CREATE INDEX "_cong_trinh_v_rels_parent_idx" ON "_cong_trinh_v_rels" USING btree ("parent_id");
  CREATE INDEX "_cong_trinh_v_rels_path_idx" ON "_cong_trinh_v_rels" USING btree ("path");
  CREATE INDEX "_cong_trinh_v_rels_media_id_idx" ON "_cong_trinh_v_rels" USING btree ("media_id");
  CREATE INDEX "_cong_trinh_v_rels_san_pham_id_idx" ON "_cong_trinh_v_rels" USING btree ("san_pham_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_bai_viet_fk" FOREIGN KEY ("bai_viet_id") REFERENCES "public"."bai_viet"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_chuyen_muc_fk" FOREIGN KEY ("chuyen_muc_id") REFERENCES "public"."chuyen_muc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trang_fk" FOREIGN KEY ("trang_id") REFERENCES "public"."trang"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cong_trinh_fk" FOREIGN KEY ("cong_trinh_id") REFERENCES "public"."cong_trinh"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_bai_viet_id_idx" ON "payload_locked_documents_rels" USING btree ("bai_viet_id");
  CREATE INDEX "payload_locked_documents_rels_chuyen_muc_id_idx" ON "payload_locked_documents_rels" USING btree ("chuyen_muc_id");
  CREATE INDEX "payload_locked_documents_rels_trang_id_idx" ON "payload_locked_documents_rels" USING btree ("trang_id");
  CREATE INDEX "payload_locked_documents_rels_cong_trinh_id_idx" ON "payload_locked_documents_rels" USING btree ("cong_trinh_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bai_viet" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "bai_viet_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_bai_viet_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_bai_viet_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "chuyen_muc" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_chuyen_muc_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cong_trinh" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cong_trinh_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_cong_trinh_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_cong_trinh_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE IF EXISTS "bai_viet" CASCADE;
  DROP TABLE IF EXISTS "bai_viet_rels" CASCADE;
  DROP TABLE IF EXISTS "_bai_viet_v" CASCADE;
  DROP TABLE IF EXISTS "_bai_viet_v_rels" CASCADE;
  DROP TABLE IF EXISTS "chuyen_muc" CASCADE;
  DROP TABLE IF EXISTS "_chuyen_muc_v" CASCADE;
  DROP TABLE IF EXISTS "trang" CASCADE;
  DROP TABLE IF EXISTS "_trang_v" CASCADE;
  DROP TABLE IF EXISTS "cong_trinh" CASCADE;
  DROP TABLE IF EXISTS "cong_trinh_rels" CASCADE;
  DROP TABLE IF EXISTS "_cong_trinh_v" CASCADE;
  DROP TABLE IF EXISTS "_cong_trinh_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_bai_viet_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_chuyen_muc_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_trang_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_cong_trinh_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_bai_viet_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_chuyen_muc_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_trang_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_cong_trinh_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "bai_viet_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "chuyen_muc_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "trang_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "cong_trinh_id";
  DROP TYPE IF EXISTS "public"."enum_bai_viet_status";
  DROP TYPE IF EXISTS "public"."enum__bai_viet_v_version_status";
  DROP TYPE IF EXISTS "public"."enum_chuyen_muc_status";
  DROP TYPE IF EXISTS "public"."enum__chuyen_muc_v_version_status";
  DROP TYPE IF EXISTS "public"."enum_trang_status";
  DROP TYPE IF EXISTS "public"."enum__trang_v_version_status";
  DROP TYPE IF EXISTS "public"."enum_cong_trinh_loai_khong_gian";
  DROP TYPE IF EXISTS "public"."enum_cong_trinh_status";
  DROP TYPE IF EXISTS "public"."enum__cong_trinh_v_version_loai_khong_gian";
  DROP TYPE IF EXISTS "public"."enum__cong_trinh_v_version_status";`)
}
