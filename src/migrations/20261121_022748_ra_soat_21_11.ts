import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "nhom_san_pham" ADD COLUMN "ten_day_du" varchar;
  ALTER TABLE "_nhom_san_pham_v" ADD COLUMN "version_ten_day_du" varchar;
  ALTER TABLE "gioi_thieu_skv_con_so" ADD COLUMN "can_cu" varchar;
  ALTER TABLE "gioi_thieu_skv_con_so" ADD COLUMN "nguoi_xac_minh" varchar;
  ALTER TABLE "gioi_thieu_skv_con_so" ADD COLUMN "ngay_xac_minh" timestamp(3) with time zone;
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" ADD COLUMN "can_cu" varchar;
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" ADD COLUMN "nguoi_xac_minh" varchar;
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" ADD COLUMN "ngay_xac_minh" timestamp(3) with time zone;
  CREATE INDEX "nhom_san_pham_ten_day_du_idx" ON "nhom_san_pham" USING btree ("ten_day_du");
  CREATE INDEX "_nhom_san_pham_v_version_version_ten_day_du_idx" ON "_nhom_san_pham_v" USING btree ("version_ten_day_du");`)

  // Bài đo Fable V8: điền "Nhóm cha › Nhóm" cho dữ liệu đang có (bản chính + phiên bản).
  await db.execute(sql`
  UPDATE "nhom_san_pham" n SET "ten_day_du" = CASE WHEN c."id" IS NULL THEN n."ten" ELSE c."ten" || ' › ' || n."ten" END
    FROM "nhom_san_pham" n2 LEFT JOIN "nhom_san_pham" c ON c."id" = n2."cha_id" WHERE n."id" = n2."id";
  UPDATE "_nhom_san_pham_v" v SET "version_ten_day_du" = CASE WHEN c."id" IS NULL THEN v."version_ten" ELSE c."ten" || ' › ' || v."version_ten" END
    FROM "_nhom_san_pham_v" v2 LEFT JOIN "nhom_san_pham" c ON c."id" = v2."version_cha_id" WHERE v."id" = v2."id";`)

  // Codex R-04: nút "Xem tất cả dự án" của trang chủ còn lưu đích cũ đã gộp 301 → trỏ thẳng đích mới.
  await db.execute(sql`
  UPDATE "trang_chu" SET "lien_ket_cong_trinh" = '/cong-trinh/' WHERE "lien_ket_cong_trinh" = '/du-an-thi-cong/';`)

  // Codex R-03: DB đã lưu menu phương án A (Dịch vụ, Tin tức, Liên hệ ở đầu trang) và chưa có mục chân trang → chuyển ba mục
  // đó (kèm mục con, giữ thứ tự) xuống "Mục chỉ ở chân trang". Mục tự thêm khác giữ nguyên. DB mới hoặc đã ở B: không làm gì.
  await db.execute(sql`
  DO $$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM "dieu_huong_muc_chan")
       AND EXISTS (SELECT 1 FROM "dieu_huong_muc" WHERE "url" IN ('/dich-vu/', '/tin-tuc/', '/lien-he/')) THEN
      INSERT INTO "dieu_huong_muc_chan" ("_order", "_parent_id", "id", "nhan", "url")
        SELECT row_number() OVER (ORDER BY "_order"), "_parent_id", "id", "nhan", "url"
        FROM "dieu_huong_muc" WHERE "url" IN ('/dich-vu/', '/tin-tuc/', '/lien-he/');
      INSERT INTO "dieu_huong_muc_chan_con" ("_order", "_parent_id", "id", "nhan", "url")
        SELECT c."_order", c."_parent_id", c."id", c."nhan", c."url"
        FROM "dieu_huong_muc_con" c JOIN "dieu_huong_muc" m ON m."id" = c."_parent_id"
        WHERE m."url" IN ('/dich-vu/', '/tin-tuc/', '/lien-he/');
      DELETE FROM "dieu_huong_muc_con" WHERE "_parent_id" IN (SELECT "id" FROM "dieu_huong_muc" WHERE "url" IN ('/dich-vu/', '/tin-tuc/', '/lien-he/'));
      DELETE FROM "dieu_huong_muc" WHERE "url" IN ('/dich-vu/', '/tin-tuc/', '/lien-he/');
    END IF;
  END $$;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "nhom_san_pham_ten_day_du_idx";
  DROP INDEX "_nhom_san_pham_v_version_version_ten_day_du_idx";
  ALTER TABLE "nhom_san_pham" DROP COLUMN "ten_day_du";
  ALTER TABLE "_nhom_san_pham_v" DROP COLUMN "version_ten_day_du";
  ALTER TABLE "gioi_thieu_skv_con_so" DROP COLUMN "can_cu";
  ALTER TABLE "gioi_thieu_skv_con_so" DROP COLUMN "nguoi_xac_minh";
  ALTER TABLE "gioi_thieu_skv_con_so" DROP COLUMN "ngay_xac_minh";
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" DROP COLUMN "can_cu";
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" DROP COLUMN "nguoi_xac_minh";
  ALTER TABLE "_gioi_thieu_skv_v_version_con_so" DROP COLUMN "ngay_xac_minh";`)
}
