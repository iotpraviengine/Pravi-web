import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_nguoi_dung_vai_tro" AS ENUM('quan-tri', 'bien-tap');
  CREATE TYPE "public"."enum_nhat_ky_hanh_dong" AS ENUM('doi-slug', 'de-nghi-go', 'duyet-go', 'tu-choi-go', 'xoa-vinh-vien', 'sua-chuyen-huong', 'xuat-bao-gia', 'sua-cau-hinh');
  CREATE TYPE "public"."enum_duong_dan_loai" AS ENUM('san-pham', 'bai-viet', 'nhom-san-pham', 'chuyen-muc', 'trang', 'cong-trinh', 'cong-thu');
  CREATE TYPE "public"."enum_chuyen_huong_ly_do" AS ENUM('go', 'gop', 'doi-slug', 'rank-math', 'xoa-han');
  CREATE TYPE "public"."enum_cong_thu_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__cong_thu_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "nguoi_dung_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "nguoi_dung" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar,
  	"vai_tro" "enum_nguoi_dung_vai_tro" DEFAULT 'bien-tap' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "nhat_ky" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"thoi_diem" timestamp(3) with time zone NOT NULL,
  	"nguoi_id" integer,
  	"hanh_dong" "enum_nhat_ky_hanh_dong" NOT NULL,
  	"doi_tuong" varchar,
  	"chi_tiet" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"alt_tu_dong" boolean DEFAULT false,
  	"duong_dan_cu" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "duong_dan" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"loai" "enum_duong_dan_loai" NOT NULL,
  	"tro" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "chuyen_huong" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tu" varchar NOT NULL,
  	"den" varchar,
  	"ly_do" "enum_chuyen_huong_ly_do" NOT NULL,
  	"nguoi_tao_id" integer,
  	"ghi_chu" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cong_thu" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tieu_de" varchar,
  	"slug" varchar,
  	"wp_id" numeric,
  	"de_nghi_go_ly_do" varchar,
  	"de_nghi_go_dich_goi_y" varchar,
  	"de_nghi_go_nguoi_de_nghi_id" integer,
  	"de_nghi_go_thoi_diem" timestamp(3) with time zone,
  	"dich_khi_go" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_cong_thu_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_cong_thu_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_tieu_de" varchar,
  	"version_slug" varchar,
  	"version_wp_id" numeric,
  	"version_de_nghi_go_ly_do" varchar,
  	"version_de_nghi_go_dich_goi_y" varchar,
  	"version_de_nghi_go_nguoi_de_nghi_id" integer,
  	"version_de_nghi_go_thoi_diem" timestamp(3) with time zone,
  	"version_dich_khi_go" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__cong_thu_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"nguoi_dung_id" integer,
  	"nhat_ky_id" integer,
  	"media_id" integer,
  	"duong_dan_id" integer,
  	"chuyen_huong_id" integer,
  	"cong_thu_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"nguoi_dung_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "phien_ban_url" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"so" numeric DEFAULT 0 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "nguoi_dung_sessions" ADD CONSTRAINT "nguoi_dung_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nhat_ky" ADD CONSTRAINT "nhat_ky_nguoi_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "chuyen_huong" ADD CONSTRAINT "chuyen_huong_nguoi_tao_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_tao_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cong_thu" ADD CONSTRAINT "cong_thu_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_thu_v" ADD CONSTRAINT "_cong_thu_v_parent_id_cong_thu_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cong_thu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_thu_v" ADD CONSTRAINT "_cong_thu_v_version_de_nghi_go_nguoi_de_nghi_id_nguoi_dung_id_fk" FOREIGN KEY ("version_de_nghi_go_nguoi_de_nghi_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_nguoi_dung_fk" FOREIGN KEY ("nguoi_dung_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_nhat_ky_fk" FOREIGN KEY ("nhat_ky_id") REFERENCES "public"."nhat_ky"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_duong_dan_fk" FOREIGN KEY ("duong_dan_id") REFERENCES "public"."duong_dan"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_chuyen_huong_fk" FOREIGN KEY ("chuyen_huong_id") REFERENCES "public"."chuyen_huong"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cong_thu_fk" FOREIGN KEY ("cong_thu_id") REFERENCES "public"."cong_thu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_nguoi_dung_fk" FOREIGN KEY ("nguoi_dung_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "nguoi_dung_sessions_order_idx" ON "nguoi_dung_sessions" USING btree ("_order");
  CREATE INDEX "nguoi_dung_sessions_parent_id_idx" ON "nguoi_dung_sessions" USING btree ("_parent_id");
  CREATE INDEX "nguoi_dung_updated_at_idx" ON "nguoi_dung" USING btree ("updated_at");
  CREATE INDEX "nguoi_dung_created_at_idx" ON "nguoi_dung" USING btree ("created_at");
  CREATE UNIQUE INDEX "nguoi_dung_email_idx" ON "nguoi_dung" USING btree ("email");
  CREATE INDEX "nhat_ky_nguoi_idx" ON "nhat_ky" USING btree ("nguoi_id");
  CREATE INDEX "nhat_ky_updated_at_idx" ON "nhat_ky" USING btree ("updated_at");
  CREATE INDEX "nhat_ky_created_at_idx" ON "nhat_ky" USING btree ("created_at");
  CREATE INDEX "media_duong_dan_cu_idx" ON "media" USING btree ("duong_dan_cu");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE INDEX "media_deleted_at_idx" ON "media" USING btree ("deleted_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE UNIQUE INDEX "duong_dan_slug_idx" ON "duong_dan" USING btree ("slug");
  CREATE INDEX "duong_dan_loai_idx" ON "duong_dan" USING btree ("loai");
  CREATE INDEX "duong_dan_tro_idx" ON "duong_dan" USING btree ("tro");
  CREATE INDEX "duong_dan_updated_at_idx" ON "duong_dan" USING btree ("updated_at");
  CREATE INDEX "duong_dan_created_at_idx" ON "duong_dan" USING btree ("created_at");
  CREATE UNIQUE INDEX "chuyen_huong_tu_idx" ON "chuyen_huong" USING btree ("tu");
  CREATE INDEX "chuyen_huong_den_idx" ON "chuyen_huong" USING btree ("den");
  CREATE INDEX "chuyen_huong_nguoi_tao_idx" ON "chuyen_huong" USING btree ("nguoi_tao_id");
  CREATE INDEX "chuyen_huong_updated_at_idx" ON "chuyen_huong" USING btree ("updated_at");
  CREATE INDEX "chuyen_huong_created_at_idx" ON "chuyen_huong" USING btree ("created_at");
  CREATE INDEX "cong_thu_slug_idx" ON "cong_thu" USING btree ("slug");
  CREATE INDEX "cong_thu_wp_id_idx" ON "cong_thu" USING btree ("wp_id");
  CREATE INDEX "cong_thu_de_nghi_go_de_nghi_go_nguoi_de_nghi_idx" ON "cong_thu" USING btree ("de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "cong_thu_updated_at_idx" ON "cong_thu" USING btree ("updated_at");
  CREATE INDEX "cong_thu_created_at_idx" ON "cong_thu" USING btree ("created_at");
  CREATE INDEX "cong_thu_deleted_at_idx" ON "cong_thu" USING btree ("deleted_at");
  CREATE INDEX "cong_thu__status_idx" ON "cong_thu" USING btree ("_status");
  CREATE INDEX "_cong_thu_v_parent_idx" ON "_cong_thu_v" USING btree ("parent_id");
  CREATE INDEX "_cong_thu_v_version_version_slug_idx" ON "_cong_thu_v" USING btree ("version_slug");
  CREATE INDEX "_cong_thu_v_version_version_wp_id_idx" ON "_cong_thu_v" USING btree ("version_wp_id");
  CREATE INDEX "_cong_thu_v_version_de_nghi_go_version_de_nghi_go_nguoi__idx" ON "_cong_thu_v" USING btree ("version_de_nghi_go_nguoi_de_nghi_id");
  CREATE INDEX "_cong_thu_v_version_version_updated_at_idx" ON "_cong_thu_v" USING btree ("version_updated_at");
  CREATE INDEX "_cong_thu_v_version_version_created_at_idx" ON "_cong_thu_v" USING btree ("version_created_at");
  CREATE INDEX "_cong_thu_v_version_version_deleted_at_idx" ON "_cong_thu_v" USING btree ("version_deleted_at");
  CREATE INDEX "_cong_thu_v_version_version__status_idx" ON "_cong_thu_v" USING btree ("version__status");
  CREATE INDEX "_cong_thu_v_created_at_idx" ON "_cong_thu_v" USING btree ("created_at");
  CREATE INDEX "_cong_thu_v_updated_at_idx" ON "_cong_thu_v" USING btree ("updated_at");
  CREATE INDEX "_cong_thu_v_latest_idx" ON "_cong_thu_v" USING btree ("latest");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_nguoi_dung_id_idx" ON "payload_locked_documents_rels" USING btree ("nguoi_dung_id");
  CREATE INDEX "payload_locked_documents_rels_nhat_ky_id_idx" ON "payload_locked_documents_rels" USING btree ("nhat_ky_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_duong_dan_id_idx" ON "payload_locked_documents_rels" USING btree ("duong_dan_id");
  CREATE INDEX "payload_locked_documents_rels_chuyen_huong_id_idx" ON "payload_locked_documents_rels" USING btree ("chuyen_huong_id");
  CREATE INDEX "payload_locked_documents_rels_cong_thu_id_idx" ON "payload_locked_documents_rels" USING btree ("cong_thu_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_nguoi_dung_id_idx" ON "payload_preferences_rels" USING btree ("nguoi_dung_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "nguoi_dung_sessions" CASCADE;
  DROP TABLE "nguoi_dung" CASCADE;
  DROP TABLE "nhat_ky" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "duong_dan" CASCADE;
  DROP TABLE "chuyen_huong" CASCADE;
  DROP TABLE "cong_thu" CASCADE;
  DROP TABLE "_cong_thu_v" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "phien_ban_url" CASCADE;
  DROP TYPE "public"."enum_nguoi_dung_vai_tro";
  DROP TYPE "public"."enum_nhat_ky_hanh_dong";
  DROP TYPE "public"."enum_duong_dan_loai";
  DROP TYPE "public"."enum_chuyen_huong_ly_do";
  DROP TYPE "public"."enum_cong_thu_status";
  DROP TYPE "public"."enum__cong_thu_v_version_status";`)
}
