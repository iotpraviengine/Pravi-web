import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ADD COLUMN "suon_da_ap" jsonb;
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_suon_da_ap" jsonb;
  ALTER TABLE "nhom_san_pham" ADD COLUMN "suon_da_ap" jsonb;
  ALTER TABLE "nhom_san_pham" ADD COLUMN "ma_suon" varchar;
  ALTER TABLE "_nhom_san_pham_v" ADD COLUMN "version_suon_da_ap" jsonb;
  ALTER TABLE "_nhom_san_pham_v" ADD COLUMN "version_ma_suon" varchar;
  CREATE INDEX "nhom_san_pham_ma_suon_idx" ON "nhom_san_pham" USING btree ("ma_suon");
  CREATE INDEX "_nhom_san_pham_v_version_version_ma_suon_idx" ON "_nhom_san_pham_v" USING btree ("version_ma_suon");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "nhom_san_pham_ma_suon_idx";
  DROP INDEX IF EXISTS "_nhom_san_pham_v_version_version_ma_suon_idx";
  ALTER TABLE "san_pham" DROP COLUMN IF EXISTS "suon_da_ap";
  ALTER TABLE "_san_pham_v" DROP COLUMN IF EXISTS "version_suon_da_ap";
  ALTER TABLE "nhom_san_pham" DROP COLUMN IF EXISTS "suon_da_ap";
  ALTER TABLE "nhom_san_pham" DROP COLUMN IF EXISTS "ma_suon";
  ALTER TABLE "_nhom_san_pham_v" DROP COLUMN IF EXISTS "version_suon_da_ap";
  ALTER TABLE "_nhom_san_pham_v" DROP COLUMN IF EXISTS "version_ma_suon";`)
}
