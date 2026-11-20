import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Lựa chọn lưu dạng không dấu (tên enum GraphQL hợp lệ); đổi giá trị cũ trước khi đổi kiểu. */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "loai_cong_trinh" SET DATA TYPE text;
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'hoi-truong' WHERE "loai_cong_trinh" = 'Hội trường';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'phong-hop' WHERE "loai_cong_trinh" = 'Phòng họp';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'san-khau-su-kien' WHERE "loai_cong_trinh" = 'Sân khấu, sự kiện';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'bar-karaoke' WHERE "loai_cong_trinh" = 'Bar, karaoke';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'tiec-cuoi-nha-hang' WHERE "loai_cong_trinh" = 'Tiệc cưới, nhà hàng';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'truong-hoc-co-quan' WHERE "loai_cong_trinh" = 'Trường học, cơ quan';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'ngoai-troi-mat-tien' WHERE "loai_cong_trinh" = 'Ngoài trời, mặt tiền';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'khac' WHERE "loai_cong_trinh" = 'Khác';
  DROP TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh";
  CREATE TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh" AS ENUM('hoi-truong', 'phong-hop', 'san-khau-su-kien', 'bar-karaoke', 'tiec-cuoi-nha-hang', 'truong-hoc-co-quan', 'ngoai-troi-mat-tien', 'khac');
  ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "loai_cong_trinh" SET DATA TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh" USING "loai_cong_trinh"::"public"."enum_yeu_cau_bao_gia_loai_cong_trinh";
  ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "khi_nao_can" SET DATA TYPE text;
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = 'cang-som-cang-tot' WHERE "khi_nao_can" = 'Càng sớm càng tốt';
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = 'trong-thang-nay' WHERE "khi_nao_can" = 'Trong tháng này';
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = '1-3-thang-toi' WHERE "khi_nao_can" = '1–3 tháng tới';
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = 'dang-tham-khao' WHERE "khi_nao_can" = 'Đang tham khảo';
  DROP TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can";
  CREATE TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can" AS ENUM('cang-som-cang-tot', 'trong-thang-nay', '1-3-thang-toi', 'dang-tham-khao');
  ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "khi_nao_can" SET DATA TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can" USING "khi_nao_can"::"public"."enum_yeu_cau_bao_gia_khi_nao_can";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "loai_cong_trinh" SET DATA TYPE text;
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Hội trường' WHERE "loai_cong_trinh" = 'hoi-truong';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Phòng họp' WHERE "loai_cong_trinh" = 'phong-hop';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Sân khấu, sự kiện' WHERE "loai_cong_trinh" = 'san-khau-su-kien';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Bar, karaoke' WHERE "loai_cong_trinh" = 'bar-karaoke';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Tiệc cưới, nhà hàng' WHERE "loai_cong_trinh" = 'tiec-cuoi-nha-hang';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Trường học, cơ quan' WHERE "loai_cong_trinh" = 'truong-hoc-co-quan';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Ngoài trời, mặt tiền' WHERE "loai_cong_trinh" = 'ngoai-troi-mat-tien';
  UPDATE "yeu_cau_bao_gia" SET "loai_cong_trinh" = 'Khác' WHERE "loai_cong_trinh" = 'khac';
  DROP TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh";
  CREATE TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh" AS ENUM('Hội trường', 'Phòng họp', 'Sân khấu, sự kiện', 'Bar, karaoke', 'Tiệc cưới, nhà hàng', 'Trường học, cơ quan', 'Ngoài trời, mặt tiền', 'Khác');
  ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "loai_cong_trinh" SET DATA TYPE "public"."enum_yeu_cau_bao_gia_loai_cong_trinh" USING "loai_cong_trinh"::"public"."enum_yeu_cau_bao_gia_loai_cong_trinh";
  ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "khi_nao_can" SET DATA TYPE text;
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = 'Càng sớm càng tốt' WHERE "khi_nao_can" = 'cang-som-cang-tot';
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = 'Trong tháng này' WHERE "khi_nao_can" = 'trong-thang-nay';
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = '1–3 tháng tới' WHERE "khi_nao_can" = '1-3-thang-toi';
  UPDATE "yeu_cau_bao_gia" SET "khi_nao_can" = 'Đang tham khảo' WHERE "khi_nao_can" = 'dang-tham-khao';
  DROP TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can";
  CREATE TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can" AS ENUM('Càng sớm càng tốt', 'Trong tháng này', '1–3 tháng tới', 'Đang tham khảo');
  ALTER TABLE "yeu_cau_bao_gia" ALTER COLUMN "khi_nao_can" SET DATA TYPE "public"."enum_yeu_cau_bao_gia_khi_nao_can" USING "khi_nao_can"::"public"."enum_yeu_cau_bao_gia_khi_nao_can";`)
}
