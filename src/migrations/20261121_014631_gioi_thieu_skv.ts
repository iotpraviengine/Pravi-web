import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "gioi_thieu_skv_viec_lam" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"mo_ta" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "gioi_thieu_skv_con_so" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"so" varchar NOT NULL,
  	"nhan" varchar NOT NULL
  );
  
  CREATE TABLE "gioi_thieu_skv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nguoi_sua_id" integer,
  	"tieu_de" varchar DEFAULT 'Chúng tôi là ai' NOT NULL,
  	"doan" varchar DEFAULT 'SKV Lighting cung cấp và thi công trọn gói màn hình LED, đèn sân khấu, thiết bị hiệu ứng cho hội trường, sân khấu, sự kiện. Sản phẩm chính hãng, nguồn gốc rõ ràng, nhập khẩu chính ngạch, có bảo hành.' NOT NULL,
  	"da_thi_cong_cho" varchar DEFAULT 'Bộ Y tế · Học viện Quốc phòng · Bến xe Mỹ Đình',
  	"lien_ket" varchar DEFAULT '/ve-skv-lighting/',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_gioi_thieu_skv_v_version_viec_lam" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"mo_ta" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_gioi_thieu_skv_v_version_con_so" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"so" varchar NOT NULL,
  	"nhan" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_gioi_thieu_skv_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_nguoi_sua_id" integer,
  	"version_tieu_de" varchar DEFAULT 'Chúng tôi là ai' NOT NULL,
  	"version_doan" varchar DEFAULT 'SKV Lighting cung cấp và thi công trọn gói màn hình LED, đèn sân khấu, thiết bị hiệu ứng cho hội trường, sân khấu, sự kiện. Sản phẩm chính hãng, nguồn gốc rõ ràng, nhập khẩu chính ngạch, có bảo hành.' NOT NULL,
  	"version_da_thi_cong_cho" varchar DEFAULT 'Bộ Y tế · Học viện Quốc phòng · Bến xe Mỹ Đình',
  	"version_lien_ket" varchar DEFAULT '/ve-skv-lighting/',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "trang_chu" ALTER COLUMN "lien_ket_cong_trinh" SET DEFAULT '/cong-trinh/';
  ALTER TABLE "_trang_chu_v" ALTER COLUMN "version_lien_ket_cong_trinh" SET DEFAULT '/cong-trinh/';
  ALTER TABLE "gioi_thieu_skv_viec_lam" ADD CONSTRAINT "gioi_thieu_skv_viec_lam_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."gioi_thieu_skv"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "gioi_thieu_skv_con_so" ADD CONSTRAINT "gioi_thieu_skv_con_so_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."gioi_thieu_skv"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "gioi_thieu_skv" ADD CONSTRAINT "gioi_thieu_skv_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gioi_thieu_skv_v_version_viec_lam" ADD CONSTRAINT "_gioi_thieu_skv_v_version_viec_lam_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_gioi_thieu_skv_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" ADD CONSTRAINT "_gioi_thieu_skv_v_version_con_so_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_gioi_thieu_skv_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_gioi_thieu_skv_v" ADD CONSTRAINT "_gioi_thieu_skv_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "gioi_thieu_skv_viec_lam_order_idx" ON "gioi_thieu_skv_viec_lam" USING btree ("_order");
  CREATE INDEX "gioi_thieu_skv_viec_lam_parent_id_idx" ON "gioi_thieu_skv_viec_lam" USING btree ("_parent_id");
  CREATE INDEX "gioi_thieu_skv_con_so_order_idx" ON "gioi_thieu_skv_con_so" USING btree ("_order");
  CREATE INDEX "gioi_thieu_skv_con_so_parent_id_idx" ON "gioi_thieu_skv_con_so" USING btree ("_parent_id");
  CREATE INDEX "gioi_thieu_skv_nguoi_sua_idx" ON "gioi_thieu_skv" USING btree ("nguoi_sua_id");
  CREATE INDEX "_gioi_thieu_skv_v_version_viec_lam_order_idx" ON "_gioi_thieu_skv_v_version_viec_lam" USING btree ("_order");
  CREATE INDEX "_gioi_thieu_skv_v_version_viec_lam_parent_id_idx" ON "_gioi_thieu_skv_v_version_viec_lam" USING btree ("_parent_id");
  CREATE INDEX "_gioi_thieu_skv_v_version_con_so_order_idx" ON "_gioi_thieu_skv_v_version_con_so" USING btree ("_order");
  CREATE INDEX "_gioi_thieu_skv_v_version_con_so_parent_id_idx" ON "_gioi_thieu_skv_v_version_con_so" USING btree ("_parent_id");
  CREATE INDEX "_gioi_thieu_skv_v_version_version_nguoi_sua_idx" ON "_gioi_thieu_skv_v" USING btree ("version_nguoi_sua_id");
  CREATE INDEX "_gioi_thieu_skv_v_created_at_idx" ON "_gioi_thieu_skv_v" USING btree ("created_at");
  CREATE INDEX "_gioi_thieu_skv_v_updated_at_idx" ON "_gioi_thieu_skv_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "gioi_thieu_skv_viec_lam" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "gioi_thieu_skv_con_so" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "gioi_thieu_skv" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_gioi_thieu_skv_v_version_viec_lam" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_gioi_thieu_skv_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "gioi_thieu_skv_viec_lam" CASCADE;
  DROP TABLE "gioi_thieu_skv_con_so" CASCADE;
  DROP TABLE "gioi_thieu_skv" CASCADE;
  DROP TABLE "_gioi_thieu_skv_v_version_viec_lam" CASCADE;
  DROP TABLE "_gioi_thieu_skv_v_version_con_so" CASCADE;
  DROP TABLE "_gioi_thieu_skv_v" CASCADE;
  ALTER TABLE "trang_chu" ALTER COLUMN "lien_ket_cong_trinh" SET DEFAULT '/du-an-thi-cong/';
  ALTER TABLE "_trang_chu_v" ALTER COLUMN "version_lien_ket_cong_trinh" SET DEFAULT '/du-an-thi-cong/';`)
}
