import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Rà /impeccable 21/11: tên sản phẩm gõ sai "Novarstar MCTRL660 PRO" → "Novastar MCTRL660 PRO" (cả bản lưu). Không đổi slug.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  UPDATE "san_pham" SET "ten" = regexp_replace("ten", 'Novarstar', 'Novastar', 'g') WHERE "ten" LIKE '%Novarstar%';
  UPDATE "_san_pham_v" SET "version_ten" = regexp_replace("version_ten", 'Novarstar', 'Novastar', 'g') WHERE "version_ten" LIKE '%Novarstar%';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Sửa lỗi chính tả, không đổi ngược.
  await db.execute(sql`SELECT 1;`)
}
