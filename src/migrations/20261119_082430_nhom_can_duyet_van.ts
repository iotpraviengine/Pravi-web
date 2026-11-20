import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "nhom_san_pham" ADD COLUMN "can_duyet_van" boolean DEFAULT true;
  ALTER TABLE "_nhom_san_pham_v" ADD COLUMN "version_can_duyet_van" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "nhom_san_pham" DROP COLUMN IF EXISTS "can_duyet_van";
  ALTER TABLE "_nhom_san_pham_v" DROP COLUMN IF EXISTS "version_can_duyet_van";`)
}
