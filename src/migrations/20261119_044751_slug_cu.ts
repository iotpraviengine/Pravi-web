import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cong_thu" ADD COLUMN "slug_cu" varchar;
  ALTER TABLE "_cong_thu_v" ADD COLUMN "version_slug_cu" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cong_thu" DROP COLUMN IF EXISTS "slug_cu";
  ALTER TABLE "_cong_thu_v" DROP COLUMN IF EXISTS "version_slug_cu";`)
}
