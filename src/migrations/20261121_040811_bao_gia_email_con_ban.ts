import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DEFAULT 'con-ban';
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DEFAULT 'con-ban';
  ALTER TABLE "yeu_cau_bao_gia" ADD COLUMN "email_khach" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ALTER COLUMN "trang_thai" SET DEFAULT 'chua-xac-minh';
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_trang_thai" SET DEFAULT 'chua-xac-minh';
  ALTER TABLE "yeu_cau_bao_gia" DROP COLUMN "email_khach";`)
}
