import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum__thuong_hieu_v_version_vai_tro" AS ENUM('nha-phan-phoi-chinh-thuc', 'dai-ly', 'doi-tac');
  CREATE TYPE "public"."enum__tai_lieu_v_version_loai" AS ENUM('catalog', 'datasheet', 'huong-dan');
  CREATE TABLE "_thuong_hieu_v_version_ten_mien_hang" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten_mien" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_thuong_hieu_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_ten" varchar NOT NULL,
  	"version_slug" varchar NOT NULL,
  	"version_vai_tro" "enum__thuong_hieu_v_version_vai_tro" DEFAULT 'doi-tac',
  	"version_huy_hieu" varchar,
  	"version_gioi_thieu" varchar,
  	"version_logo_nen_toi_id" integer,
  	"version_logo_nen_sang_id" integer,
  	"version_trong_tam" boolean DEFAULT false,
  	"version_dang_ban" boolean DEFAULT true,
  	"version_hien_trang_chu" boolean DEFAULT false,
  	"version_thu_tu" numeric DEFAULT 100,
  	"version_wp_term_id" numeric,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_tai_lieu_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_ten" varchar NOT NULL,
  	"version_loai" "enum__tai_lieu_v_version_loai" DEFAULT 'catalog' NOT NULL,
  	"version_hang_id" integer,
  	"version_file_id" integer,
  	"version_url_hang" varchar,
  	"version_ten_ban" varchar,
  	"version_checksum" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_tai_lieu_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"san_pham_id" integer
  );
  
  ALTER TABLE "_thuong_hieu_v_version_ten_mien_hang" ADD CONSTRAINT "_thuong_hieu_v_version_ten_mien_hang_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_thuong_hieu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v" ADD CONSTRAINT "_thuong_hieu_v_parent_id_thuong_hieu_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v" ADD CONSTRAINT "_thuong_hieu_v_version_logo_nen_toi_id_media_id_fk" FOREIGN KEY ("version_logo_nen_toi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_thuong_hieu_v" ADD CONSTRAINT "_thuong_hieu_v_version_logo_nen_sang_id_media_id_fk" FOREIGN KEY ("version_logo_nen_sang_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tai_lieu_v" ADD CONSTRAINT "_tai_lieu_v_parent_id_tai_lieu_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tai_lieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tai_lieu_v" ADD CONSTRAINT "_tai_lieu_v_version_hang_id_thuong_hieu_id_fk" FOREIGN KEY ("version_hang_id") REFERENCES "public"."thuong_hieu"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tai_lieu_v" ADD CONSTRAINT "_tai_lieu_v_version_file_id_media_id_fk" FOREIGN KEY ("version_file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tai_lieu_v_rels" ADD CONSTRAINT "_tai_lieu_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tai_lieu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tai_lieu_v_rels" ADD CONSTRAINT "_tai_lieu_v_rels_san_pham_fk" FOREIGN KEY ("san_pham_id") REFERENCES "public"."san_pham"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "_thuong_hieu_v_version_ten_mien_hang_order_idx" ON "_thuong_hieu_v_version_ten_mien_hang" USING btree ("_order");
  CREATE INDEX "_thuong_hieu_v_version_ten_mien_hang_parent_id_idx" ON "_thuong_hieu_v_version_ten_mien_hang" USING btree ("_parent_id");
  CREATE INDEX "_thuong_hieu_v_parent_idx" ON "_thuong_hieu_v" USING btree ("parent_id");
  CREATE INDEX "_thuong_hieu_v_version_version_slug_idx" ON "_thuong_hieu_v" USING btree ("version_slug");
  CREATE INDEX "_thuong_hieu_v_version_version_logo_nen_toi_idx" ON "_thuong_hieu_v" USING btree ("version_logo_nen_toi_id");
  CREATE INDEX "_thuong_hieu_v_version_version_logo_nen_sang_idx" ON "_thuong_hieu_v" USING btree ("version_logo_nen_sang_id");
  CREATE INDEX "_thuong_hieu_v_version_version_wp_term_id_idx" ON "_thuong_hieu_v" USING btree ("version_wp_term_id");
  CREATE INDEX "_thuong_hieu_v_version_version_updated_at_idx" ON "_thuong_hieu_v" USING btree ("version_updated_at");
  CREATE INDEX "_thuong_hieu_v_version_version_created_at_idx" ON "_thuong_hieu_v" USING btree ("version_created_at");
  CREATE INDEX "_thuong_hieu_v_version_version_deleted_at_idx" ON "_thuong_hieu_v" USING btree ("version_deleted_at");
  CREATE INDEX "_thuong_hieu_v_created_at_idx" ON "_thuong_hieu_v" USING btree ("created_at");
  CREATE INDEX "_thuong_hieu_v_updated_at_idx" ON "_thuong_hieu_v" USING btree ("updated_at");
  CREATE INDEX "_tai_lieu_v_parent_idx" ON "_tai_lieu_v" USING btree ("parent_id");
  CREATE INDEX "_tai_lieu_v_version_version_hang_idx" ON "_tai_lieu_v" USING btree ("version_hang_id");
  CREATE INDEX "_tai_lieu_v_version_version_file_idx" ON "_tai_lieu_v" USING btree ("version_file_id");
  CREATE INDEX "_tai_lieu_v_version_version_updated_at_idx" ON "_tai_lieu_v" USING btree ("version_updated_at");
  CREATE INDEX "_tai_lieu_v_version_version_created_at_idx" ON "_tai_lieu_v" USING btree ("version_created_at");
  CREATE INDEX "_tai_lieu_v_version_version_deleted_at_idx" ON "_tai_lieu_v" USING btree ("version_deleted_at");
  CREATE INDEX "_tai_lieu_v_created_at_idx" ON "_tai_lieu_v" USING btree ("created_at");
  CREATE INDEX "_tai_lieu_v_updated_at_idx" ON "_tai_lieu_v" USING btree ("updated_at");
  CREATE INDEX "_tai_lieu_v_rels_order_idx" ON "_tai_lieu_v_rels" USING btree ("order");
  CREATE INDEX "_tai_lieu_v_rels_parent_idx" ON "_tai_lieu_v_rels" USING btree ("parent_id");
  CREATE INDEX "_tai_lieu_v_rels_path_idx" ON "_tai_lieu_v_rels" USING btree ("path");
  CREATE INDEX "_tai_lieu_v_rels_san_pham_id_idx" ON "_tai_lieu_v_rels" USING btree ("san_pham_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "_thuong_hieu_v_version_ten_mien_hang" CASCADE;
  DROP TABLE "_thuong_hieu_v" CASCADE;
  DROP TABLE "_tai_lieu_v" CASCADE;
  DROP TABLE "_tai_lieu_v_rels" CASCADE;
  DROP TYPE "public"."enum__thuong_hieu_v_version_vai_tro";
  DROP TYPE "public"."enum__tai_lieu_v_version_loai";`)
}
