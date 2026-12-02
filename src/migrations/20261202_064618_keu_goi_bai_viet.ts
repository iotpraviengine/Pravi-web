import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bai_viet" ADD COLUMN "keu_goi_tieu_de" varchar;
  ALTER TABLE "bai_viet" ADD COLUMN "keu_goi_mo_ta" varchar;
  ALTER TABLE "bai_viet" ADD COLUMN "keu_goi_nhan_lien_ket" varchar;
  ALTER TABLE "bai_viet" ADD COLUMN "keu_goi_lien_ket" varchar;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_keu_goi_tieu_de" varchar;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_keu_goi_mo_ta" varchar;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_keu_goi_nhan_lien_ket" varchar;
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_keu_goi_lien_ket" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bai_viet" DROP COLUMN "keu_goi_tieu_de";
  ALTER TABLE "bai_viet" DROP COLUMN "keu_goi_mo_ta";
  ALTER TABLE "bai_viet" DROP COLUMN "keu_goi_nhan_lien_ket";
  ALTER TABLE "bai_viet" DROP COLUMN "keu_goi_lien_ket";
  ALTER TABLE "_bai_viet_v" DROP COLUMN "version_keu_goi_tieu_de";
  ALTER TABLE "_bai_viet_v" DROP COLUMN "version_keu_goi_mo_ta";
  ALTER TABLE "_bai_viet_v" DROP COLUMN "version_keu_goi_nhan_lien_ket";
  ALTER TABLE "_bai_viet_v" DROP COLUMN "version_keu_goi_lien_ket";`)
}
