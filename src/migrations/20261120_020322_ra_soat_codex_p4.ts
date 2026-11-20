import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum__trang_chu_v_version_o_san_pham_loai" AS ENUM('xu-ly', 'hieu-ung', 'tuyet', 'bong-bong');
  CREATE TABLE "dem_gui" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"khoa" varchar NOT NULL,
  	"luc" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_trang_chu_v_version_o_san_pham" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"loai" "enum__trang_chu_v_version_o_san_pham_loai" NOT NULL,
  	"tieu_de" varchar NOT NULL,
  	"mieu_ta" varchar,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_trang_chu_v_version_cong_trinh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"anh" varchar NOT NULL,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_trang_chu_v_version_tin_noi_bat" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tieu_de" varchar NOT NULL,
  	"ngay" timestamp(3) with time zone NOT NULL,
  	"nhan" varchar,
  	"anh" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_trang_chu_v_version_buoc" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_trang_chu_v_version_cam_ket" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"noi_dung" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_trang_chu_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_dong_nho" varchar DEFAULT 'Màn hình LED · Đèn sân khấu · Thiết bị hiệu ứng',
  	"version_tieu_de" varchar DEFAULT 'Sống động' NOT NULL,
  	"version_tieu_de_nhan" varchar DEFAULT 'đến từng điểm ảnh.',
  	"version_doan_dau" varchar DEFAULT 'SKV Lighting cung cấp và thi công trọn gói cho hội trường, sân khấu, sự kiện. Nhà phân phối NovaStar chính hãng tại Việt Nam.',
  	"version_chu_thich_cong_trinh" varchar DEFAULT 'Bộ Y tế · Học viện Quốc phòng · Bến xe Mỹ Đình',
  	"version_video" varchar DEFAULT '/trang-chu/dau-trang.mp4',
  	"version_video_dien_thoai" varchar DEFAULT '/trang-chu/dau-trang-m.mp4',
  	"version_anh_dau" varchar DEFAULT '/trang-chu/hoi-truong-poster.webp',
  	"version_lien_ket_man_led" varchar DEFAULT '/man-hinh-led/',
  	"version_lien_ket_den_san_khau" varchar DEFAULT '/den-san-khau/',
  	"version_lien_ket_cong_trinh" varchar DEFAULT '/du-an-thi-cong/',
  	"version_lien_ket_tin_tuc" varchar DEFAULT '/tin-tuc/',
  	"version_tieu_de_bao_gia" varchar DEFAULT 'Bắt đầu dự án của bạn.',
  	"version_doan_bao_gia" varchar DEFAULT 'Gọi hotline, nhắn Zalo hoặc gửi vài thông tin để nhận báo giá. Kỹ thuật SKV gọi lại để hỏi thêm.',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_lien_he_v_version_mang_xa_hoi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_lien_he_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_hotline" varchar DEFAULT '0968 240 789' NOT NULL,
  	"version_dien_thoai" varchar DEFAULT '024 6686 3633',
  	"version_zalo" varchar DEFAULT '0968240789' NOT NULL,
  	"version_email" varchar DEFAULT 'ceo@skv.lighting' NOT NULL,
  	"version_cong_ty" varchar DEFAULT 'Công ty Cổ phần Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia',
  	"version_mst" varchar DEFAULT '0108234451',
  	"version_tru_so" varchar DEFAULT 'Số 2, ngách 20, ngõ 77 Phố Lụa, phường Vạn Phúc, quận Hà Đông, Hà Nội',
  	"version_van_phong" varchar DEFAULT 'Vinhomes Ocean Park 3, Hưng Yên',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "email_thu_tiep_luc" timestamp(3) with time zone;
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "email_nguoi_nhan_loi" numeric DEFAULT 0;
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "email_khoa" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "dem_gui_id" integer;
  ALTER TABLE "_trang_chu_v_version_o_san_pham" ADD CONSTRAINT "_trang_chu_v_version_o_san_pham_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_trang_chu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_trang_chu_v_version_cong_trinh" ADD CONSTRAINT "_trang_chu_v_version_cong_trinh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_trang_chu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_trang_chu_v_version_tin_noi_bat" ADD CONSTRAINT "_trang_chu_v_version_tin_noi_bat_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_trang_chu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_trang_chu_v_version_buoc" ADD CONSTRAINT "_trang_chu_v_version_buoc_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_trang_chu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_trang_chu_v_version_cam_ket" ADD CONSTRAINT "_trang_chu_v_version_cam_ket_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_trang_chu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lien_he_v_version_mang_xa_hoi" ADD CONSTRAINT "_lien_he_v_version_mang_xa_hoi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lien_he_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "dem_gui_khoa_idx" ON "dem_gui" USING btree ("khoa");
  CREATE INDEX "dem_gui_luc_idx" ON "dem_gui" USING btree ("luc");
  CREATE INDEX "dem_gui_updated_at_idx" ON "dem_gui" USING btree ("updated_at");
  CREATE INDEX "dem_gui_created_at_idx" ON "dem_gui" USING btree ("created_at");
  CREATE INDEX "_trang_chu_v_version_o_san_pham_order_idx" ON "_trang_chu_v_version_o_san_pham" USING btree ("_order");
  CREATE INDEX "_trang_chu_v_version_o_san_pham_parent_id_idx" ON "_trang_chu_v_version_o_san_pham" USING btree ("_parent_id");
  CREATE INDEX "_trang_chu_v_version_cong_trinh_order_idx" ON "_trang_chu_v_version_cong_trinh" USING btree ("_order");
  CREATE INDEX "_trang_chu_v_version_cong_trinh_parent_id_idx" ON "_trang_chu_v_version_cong_trinh" USING btree ("_parent_id");
  CREATE INDEX "_trang_chu_v_version_tin_noi_bat_order_idx" ON "_trang_chu_v_version_tin_noi_bat" USING btree ("_order");
  CREATE INDEX "_trang_chu_v_version_tin_noi_bat_parent_id_idx" ON "_trang_chu_v_version_tin_noi_bat" USING btree ("_parent_id");
  CREATE INDEX "_trang_chu_v_version_buoc_order_idx" ON "_trang_chu_v_version_buoc" USING btree ("_order");
  CREATE INDEX "_trang_chu_v_version_buoc_parent_id_idx" ON "_trang_chu_v_version_buoc" USING btree ("_parent_id");
  CREATE INDEX "_trang_chu_v_version_cam_ket_order_idx" ON "_trang_chu_v_version_cam_ket" USING btree ("_order");
  CREATE INDEX "_trang_chu_v_version_cam_ket_parent_id_idx" ON "_trang_chu_v_version_cam_ket" USING btree ("_parent_id");
  CREATE INDEX "_trang_chu_v_created_at_idx" ON "_trang_chu_v" USING btree ("created_at");
  CREATE INDEX "_trang_chu_v_updated_at_idx" ON "_trang_chu_v" USING btree ("updated_at");
  CREATE INDEX "_lien_he_v_version_mang_xa_hoi_order_idx" ON "_lien_he_v_version_mang_xa_hoi" USING btree ("_order");
  CREATE INDEX "_lien_he_v_version_mang_xa_hoi_parent_id_idx" ON "_lien_he_v_version_mang_xa_hoi" USING btree ("_parent_id");
  CREATE INDEX "_lien_he_v_created_at_idx" ON "_lien_he_v" USING btree ("created_at");
  CREATE INDEX "_lien_he_v_updated_at_idx" ON "_lien_he_v" USING btree ("updated_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_dem_gui_fk" FOREIGN KEY ("dem_gui_id") REFERENCES "public"."dem_gui"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_dem_gui_id_idx" ON "payload_locked_documents_rels" USING btree ("dem_gui_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "dem_gui" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_chu_v_version_o_san_pham" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_chu_v_version_cong_trinh" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_chu_v_version_tin_noi_bat" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_chu_v_version_buoc" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_chu_v_version_cam_ket" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_trang_chu_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lien_he_v_version_mang_xa_hoi" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lien_he_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "dem_gui" CASCADE;
  DROP TABLE "_trang_chu_v_version_o_san_pham" CASCADE;
  DROP TABLE "_trang_chu_v_version_cong_trinh" CASCADE;
  DROP TABLE "_trang_chu_v_version_tin_noi_bat" CASCADE;
  DROP TABLE "_trang_chu_v_version_buoc" CASCADE;
  DROP TABLE "_trang_chu_v_version_cam_ket" CASCADE;
  DROP TABLE "_trang_chu_v" CASCADE;
  DROP TABLE "_lien_he_v_version_mang_xa_hoi" CASCADE;
  DROP TABLE "_lien_he_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_dem_gui_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_dem_gui_id_idx";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "email_thu_tiep_luc";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "email_nguoi_nhan_loi";
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN IF EXISTS "email_khoa";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "dem_gui_id";
  DROP TYPE "public"."enum__trang_chu_v_version_o_san_pham_loai";`)
}
