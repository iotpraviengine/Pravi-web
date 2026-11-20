import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh" AS ENUM('Hội trường', 'Phòng họp', 'Sân khấu, sự kiện', 'Bar, karaoke', 'Tiệc cưới, nhà hàng', 'Trường học, cơ quan', 'Ngoài trời, mặt tiền', 'Khác');
  CREATE TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can" AS ENUM('Càng sớm càng tốt', 'Trong tháng này', '1–3 tháng tới', 'Đang tham khảo');
  CREATE TYPE "public"."enum_yeu_cau_bao_gia_trang_thai" AS ENUM('moi', 'da-goi', 'dang-bao-gia', 'xong', 'rac');
  CREATE TYPE "public"."enum_trang_chu_o_san_pham_loai" AS ENUM('xu-ly', 'hieu-ung', 'tuyet', 'bong-bong');
  CREATE TABLE "yeu_cau_bao_gia" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"so_dien_thoai" varchar NOT NULL,
  	"loai_cong_trinh" "enum_yeu_cau_bao_gia_loai_cong_trinh",
  	"dien_tich" numeric,
  	"khi_nao_can" "enum_yeu_cau_bao_gia_khi_nao_can",
  	"trang_gui" varchar,
  	"thoi_diem" timestamp(3) with time zone NOT NULL,
  	"ip_bam" varchar,
  	"trang_thai" "enum_yeu_cau_bao_gia_trang_thai" DEFAULT 'moi' NOT NULL,
  	"ghi_chu" varchar,
  	"email_da_gui" boolean DEFAULT false,
  	"email_lan_thu" numeric DEFAULT 0,
  	"email_loi_cuoi" varchar,
  	"email_dang_gui_den" timestamp(3) with time zone,
  	"email_message_id" varchar,
  	"email_gui_luc" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "trang_chu_o_san_pham" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"loai" "enum_trang_chu_o_san_pham_loai" NOT NULL,
  	"tieu_de" varchar NOT NULL,
  	"mieu_ta" varchar,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "trang_chu_cong_trinh" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"anh" varchar NOT NULL,
  	"url" varchar
  );
  
  CREATE TABLE "trang_chu_tin_noi_bat" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tieu_de" varchar NOT NULL,
  	"ngay" timestamp(3) with time zone NOT NULL,
  	"nhan" varchar,
  	"anh" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "trang_chu_buoc" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL
  );
  
  CREATE TABLE "trang_chu_cam_ket" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"noi_dung" varchar
  );
  
  CREATE TABLE "trang_chu" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"dong_nho" varchar DEFAULT 'Màn hình LED · Đèn sân khấu · Thiết bị hiệu ứng',
  	"tieu_de" varchar DEFAULT 'Sống động' NOT NULL,
  	"tieu_de_nhan" varchar DEFAULT 'đến từng điểm ảnh.',
  	"doan_dau" varchar DEFAULT 'SKV Lighting cung cấp và thi công trọn gói cho hội trường, sân khấu, sự kiện. Nhà phân phối NovaStar chính hãng tại Việt Nam.',
  	"chu_thich_cong_trinh" varchar DEFAULT 'Bộ Y tế · Học viện Quốc phòng · Bến xe Mỹ Đình',
  	"video" varchar DEFAULT '/trang-chu/dau-trang.mp4',
  	"video_dien_thoai" varchar DEFAULT '/trang-chu/dau-trang-m.mp4',
  	"anh_dau" varchar DEFAULT '/trang-chu/hoi-truong-poster.webp',
  	"lien_ket_man_led" varchar DEFAULT '/man-hinh-led/',
  	"lien_ket_den_san_khau" varchar DEFAULT '/den-san-khau/',
  	"lien_ket_cong_trinh" varchar DEFAULT '/du-an-thi-cong/',
  	"lien_ket_tin_tuc" varchar DEFAULT '/tin-tuc/',
  	"tieu_de_bao_gia" varchar DEFAULT 'Bắt đầu dự án của bạn.',
  	"doan_bao_gia" varchar DEFAULT 'Gọi hotline, nhắn Zalo hoặc gửi vài thông tin để nhận báo giá. Kỹ thuật SKV gọi lại để hỏi thêm.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "lien_he_mang_xa_hoi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ten" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "lien_he" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hotline" varchar DEFAULT '0968 240 789' NOT NULL,
  	"dien_thoai" varchar DEFAULT '024 6686 3633',
  	"zalo" varchar DEFAULT '0968240789' NOT NULL,
  	"email" varchar DEFAULT 'ceo@skv.lighting' NOT NULL,
  	"cong_ty" varchar DEFAULT 'Công ty Cổ phần Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia',
  	"mst" varchar DEFAULT '0108234451',
  	"tru_so" varchar DEFAULT 'Số 2, ngách 20, ngõ 77 Phố Lụa, phường Vạn Phúc, quận Hà Đông, Hà Nội',
  	"van_phong" varchar DEFAULT 'Vinhomes Ocean Park 3, Hưng Yên',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "cau_hinh_email_nhan_bao_gia" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL
  );
  
  CREATE TABLE "cau_hinh" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "yeu_cau_bao_gia_id" integer;
  ALTER TABLE "trang_chu_o_san_pham" ADD CONSTRAINT "trang_chu_o_san_pham_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trang_chu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trang_chu_cong_trinh" ADD CONSTRAINT "trang_chu_cong_trinh_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trang_chu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trang_chu_tin_noi_bat" ADD CONSTRAINT "trang_chu_tin_noi_bat_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trang_chu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trang_chu_buoc" ADD CONSTRAINT "trang_chu_buoc_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trang_chu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trang_chu_cam_ket" ADD CONSTRAINT "trang_chu_cam_ket_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trang_chu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lien_he_mang_xa_hoi" ADD CONSTRAINT "lien_he_mang_xa_hoi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lien_he"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cau_hinh_email_nhan_bao_gia" ADD CONSTRAINT "cau_hinh_email_nhan_bao_gia_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cau_hinh"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "yeu_cau_bao_gia_so_dien_thoai_idx" ON "yeu_cau_bao_gia" USING btree ("so_dien_thoai");
  CREATE INDEX "yeu_cau_bao_gia_thoi_diem_idx" ON "yeu_cau_bao_gia" USING btree ("thoi_diem");
  CREATE INDEX "yeu_cau_bao_gia_trang_thai_idx" ON "yeu_cau_bao_gia" USING btree ("trang_thai");
  CREATE INDEX "yeu_cau_bao_gia_email_email_da_gui_idx" ON "yeu_cau_bao_gia" USING btree ("email_da_gui");
  CREATE INDEX "yeu_cau_bao_gia_updated_at_idx" ON "yeu_cau_bao_gia" USING btree ("updated_at");
  CREATE INDEX "yeu_cau_bao_gia_created_at_idx" ON "yeu_cau_bao_gia" USING btree ("created_at");
  CREATE INDEX "trang_chu_o_san_pham_order_idx" ON "trang_chu_o_san_pham" USING btree ("_order");
  CREATE INDEX "trang_chu_o_san_pham_parent_id_idx" ON "trang_chu_o_san_pham" USING btree ("_parent_id");
  CREATE INDEX "trang_chu_cong_trinh_order_idx" ON "trang_chu_cong_trinh" USING btree ("_order");
  CREATE INDEX "trang_chu_cong_trinh_parent_id_idx" ON "trang_chu_cong_trinh" USING btree ("_parent_id");
  CREATE INDEX "trang_chu_tin_noi_bat_order_idx" ON "trang_chu_tin_noi_bat" USING btree ("_order");
  CREATE INDEX "trang_chu_tin_noi_bat_parent_id_idx" ON "trang_chu_tin_noi_bat" USING btree ("_parent_id");
  CREATE INDEX "trang_chu_buoc_order_idx" ON "trang_chu_buoc" USING btree ("_order");
  CREATE INDEX "trang_chu_buoc_parent_id_idx" ON "trang_chu_buoc" USING btree ("_parent_id");
  CREATE INDEX "trang_chu_cam_ket_order_idx" ON "trang_chu_cam_ket" USING btree ("_order");
  CREATE INDEX "trang_chu_cam_ket_parent_id_idx" ON "trang_chu_cam_ket" USING btree ("_parent_id");
  CREATE INDEX "lien_he_mang_xa_hoi_order_idx" ON "lien_he_mang_xa_hoi" USING btree ("_order");
  CREATE INDEX "lien_he_mang_xa_hoi_parent_id_idx" ON "lien_he_mang_xa_hoi" USING btree ("_parent_id");
  CREATE INDEX "cau_hinh_email_nhan_bao_gia_order_idx" ON "cau_hinh_email_nhan_bao_gia" USING btree ("_order");
  CREATE INDEX "cau_hinh_email_nhan_bao_gia_parent_id_idx" ON "cau_hinh_email_nhan_bao_gia" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_yeu_cau_bao_gia_fk" FOREIGN KEY ("yeu_cau_bao_gia_id") REFERENCES "public"."yeu_cau_bao_gia"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_yeu_cau_bao_gia_id_idx" ON "payload_locked_documents_rels" USING btree ("yeu_cau_bao_gia_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "yeu_cau_bao_gia" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang_chu_o_san_pham" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang_chu_cong_trinh" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang_chu_tin_noi_bat" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang_chu_buoc" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang_chu_cam_ket" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trang_chu" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lien_he_mang_xa_hoi" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lien_he" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cau_hinh_email_nhan_bao_gia" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cau_hinh" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "yeu_cau_bao_gia" CASCADE;
  DROP TABLE "trang_chu_o_san_pham" CASCADE;
  DROP TABLE "trang_chu_cong_trinh" CASCADE;
  DROP TABLE "trang_chu_tin_noi_bat" CASCADE;
  DROP TABLE "trang_chu_buoc" CASCADE;
  DROP TABLE "trang_chu_cam_ket" CASCADE;
  DROP TABLE "trang_chu" CASCADE;
  DROP TABLE "lien_he_mang_xa_hoi" CASCADE;
  DROP TABLE "lien_he" CASCADE;
  DROP TABLE "cau_hinh_email_nhan_bao_gia" CASCADE;
  DROP TABLE "cau_hinh" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_yeu_cau_bao_gia_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_yeu_cau_bao_gia_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "yeu_cau_bao_gia_id";
  DROP TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh";
  DROP TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can";
  DROP TYPE "public"."enum_yeu_cau_bao_gia_trang_thai";
  DROP TYPE "public"."enum_trang_chu_o_san_pham_loai";`)
}
