import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "thuong_hieu" ADD COLUMN "gioi_thieu_day_du" varchar;
  ALTER TABLE "_thuong_hieu_v" ADD COLUMN "version_gioi_thieu_day_du" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "thuong_hieu" DROP COLUMN "gioi_thieu_day_du";
  ALTER TABLE "_thuong_hieu_v" DROP COLUMN "version_gioi_thieu_day_du";`)
}
