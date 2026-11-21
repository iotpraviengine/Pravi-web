import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// 21/11: người dùng đổi mail liên hệ ceo@skv.lighting → info@skv.lighting ở mọi nơi.
// Ngoài mặc định của Liên hệ, thay luôn trong dữ liệu (Liên hệ, nội dung bài/trang/sản phẩm kể cả bản lưu),
// quét mọi cột chữ/jsonb của schema public để không sót cột nào.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lien_he" ALTER COLUMN "email" SET DEFAULT 'info@skv.lighting';
  ALTER TABLE "_lien_he_v" ALTER COLUMN "version_email" SET DEFAULT 'info@skv.lighting';
  DO $doi$
  DECLARE r record;
  BEGIN
    FOR r IN
      SELECT c.table_name, c.column_name, c.data_type, c.udt_name
      FROM information_schema.columns c
      JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
        AND c.data_type IN ('character varying', 'text', 'jsonb')
        AND c.table_name NOT LIKE 'payload_migrations%'
    LOOP
      EXECUTE format(
        'UPDATE %I SET %I = regexp_replace(%I::text, %L, %L, %L)::%s WHERE %I::text ~* %L',
        r.table_name, r.column_name, r.column_name,
        'ceo@skv\\.lighting', 'info@skv.lighting', 'gi',
        CASE WHEN r.data_type = 'jsonb' THEN 'jsonb' ELSE 'text' END,
        r.column_name, 'ceo@skv\\.lighting');
    END LOOP;
  END
  $doi$;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Chỉ trả lại mặc định; dữ liệu đã đổi sang info@ không đổi ngược.
  await db.execute(sql`
   ALTER TABLE "lien_he" ALTER COLUMN "email" SET DEFAULT 'ceo@skv.lighting';
  ALTER TABLE "_lien_he_v" ALTER COLUMN "version_email" SET DEFAULT 'ceo@skv.lighting';`)
}
