import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ALTER COLUMN "can_duyet_van" SET DEFAULT false;
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_can_duyet_van" SET DEFAULT false;
  ALTER TABLE "nhom_san_pham" ALTER COLUMN "can_duyet_van" SET DEFAULT false;
  ALTER TABLE "_nhom_san_pham_v" ALTER COLUMN "version_can_duyet_van" SET DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" ALTER COLUMN "can_duyet_van" SET DEFAULT true;
  ALTER TABLE "_san_pham_v" ALTER COLUMN "version_can_duyet_van" SET DEFAULT true;
  ALTER TABLE "nhom_san_pham" ALTER COLUMN "can_duyet_van" SET DEFAULT true;
  ALTER TABLE "_nhom_san_pham_v" ALTER COLUMN "version_can_duyet_van" SET DEFAULT true;`)
}
