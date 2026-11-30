import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ADD COLUMN "bao_gia_ma_bao_gia" varchar;
  ALTER TABLE "san_pham" ADD COLUMN "bao_gia_ngan" varchar;
  ALTER TABLE "san_pham" ADD COLUMN "bao_gia_day_du" varchar;
  ALTER TABLE "san_pham" ADD COLUMN "bao_gia_nguon" varchar;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_bao_gia_ma_bao_gia" varchar;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_bao_gia_ngan" varchar;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_bao_gia_day_du" varchar;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_bao_gia_nguon" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" DROP COLUMN "bao_gia_ma_bao_gia";
  ALTER TABLE "san_pham" DROP COLUMN "bao_gia_ngan";
  ALTER TABLE "san_pham" DROP COLUMN "bao_gia_day_du";
  ALTER TABLE "san_pham" DROP COLUMN "bao_gia_nguon";
  ALTER TABLE "_san_pham_v" DROP COLUMN "version_bao_gia_ma_bao_gia";
  ALTER TABLE "_san_pham_v" DROP COLUMN "version_bao_gia_ngan";
  ALTER TABLE "_san_pham_v" DROP COLUMN "version_bao_gia_day_du";
  ALTER TABLE "_san_pham_v" DROP COLUMN "version_bao_gia_nguon";`)
}
