import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "trang_chu" ADD COLUMN "nguoi_sua_id" integer;
  ALTER TABLE "_trang_chu_v" ADD COLUMN "version_nguoi_sua_id" integer;
  ALTER TABLE "lien_he" ADD COLUMN "nguoi_sua_id" integer;
  ALTER TABLE "_lien_he_v" ADD COLUMN "version_nguoi_sua_id" integer;
  ALTER TABLE "trang_chu" ADD CONSTRAINT "trang_chu_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_trang_chu_v" ADD CONSTRAINT "_trang_chu_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lien_he" ADD CONSTRAINT "lien_he_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lien_he_v" ADD CONSTRAINT "_lien_he_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "trang_chu_nguoi_sua_idx" ON "trang_chu" USING btree ("nguoi_sua_id");
  CREATE INDEX "_trang_chu_v_version_version_nguoi_sua_idx" ON "_trang_chu_v" USING btree ("version_nguoi_sua_id");
  CREATE INDEX "lien_he_nguoi_sua_idx" ON "lien_he" USING btree ("nguoi_sua_id");
  CREATE INDEX "_lien_he_v_version_version_nguoi_sua_idx" ON "_lien_he_v" USING btree ("version_nguoi_sua_id");`)

  // Codex P4-08 / P4-22: global đã có dữ liệu từ trước khi bật phiên bản → chụp một PHIÊN BẢN GỐC (người sửa = hệ thống)
  // để khôi phục được cấu hình trước lần sửa đầu tiên. Chép THẲNG bằng SQL trong transaction của migration (không qua
  // updateGlobal) nên dữ liệu cũ được giữ nguyên kể cả khi không qua validator mới (vd Trang chủ chỉ có 3 ô sản phẩm).
  // Chạy lại an toàn: chỉ chụp khi bảng phiên bản còn trống và global đã có hàng.
  for (const [bang, bangV] of [["trang_chu", "_trang_chu_v"], ["lien_he", "_lien_he_v"]] as const) {
    await chupBanGoc(db, bang, bangV)
  }
}

type Db = MigrateUpArgs['db']
const BO_QUA = new Set(['id', 'nguoi_sua_id', 'created_at', 'updated_at'])

async function cot(db: Db, bang: string): Promise<{ ten: string; kieu: string }[]> {
  const r = await db.execute(sql`SELECT column_name AS ten, udt_name AS kieu FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${bang} ORDER BY ordinal_position`)
  return r.rows as { ten: string; kieu: string }[]
}

async function chupBanGoc(db: Db, bang: string, bangV: string) {
  const n = await db.execute(sql`SELECT count(*)::int AS n FROM ${sql.identifier(bangV)}`)
  if (Number((n.rows[0] as { n: number }).n) > 0) return
  const goc = await db.execute(sql`SELECT id FROM ${sql.identifier(bang)} ORDER BY id LIMIT 1`)
  if (!goc.rows.length) return
  const idGoc = Number((goc.rows[0] as { id: number }).id)

  // Hàng chính: cột c → version_c (ép kiểu theo cột đích, vì enum của bảng phiên bản là kiểu riêng).
  const cotV = new Map((await cot(db, bangV)).map((c) => [c.ten, c.kieu]))
  const chung = (await cot(db, bang)).filter((c) => !BO_QUA.has(c.ten) && cotV.has(`version_${c.ten}`))
  const dich = [...chung.map((c) => `"version_${c.ten}"`), '"version_created_at"', '"version_updated_at"', '"created_at"', '"updated_at"']
  const nguon = [...chung.map((c) => `"${c.ten}"::text::"${cotV.get(`version_${c.ten}`)}"`), '"created_at"', '"updated_at"', 'now()', 'now()']
  const v = await db.execute(
    sql.raw(`INSERT INTO "${bangV}" (${dich.join(', ')}) SELECT ${nguon.join(', ')} FROM "${bang}" WHERE id = ${idGoc} RETURNING id`),
  )
  const idV = Number((v.rows[0] as { id: number }).id)

  // Mảng con: <bang>_<mang> → <bangV>_version_<mang>; id chuỗi của hàng cũ đi vào _uuid như Payload vẫn làm.
  const ds = await db.execute(sql`SELECT table_name AS ten FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = '_parent_id' AND table_name LIKE ${`${bang}\_%`}`)
  for (const { ten } of ds.rows as { ten: string }[]) {
    const tenV = `${bangV}_version_${ten.slice(bang.length + 1)}`
    const cotCon = new Map((await cot(db, tenV)).map((c) => [c.ten, c.kieu]))
    if (!cotCon.size) continue
    const truong = (await cot(db, ten)).filter((c) => !['_order', '_parent_id', 'id'].includes(c.ten) && cotCon.has(c.ten))
    const d2 = ['"_order"', '"_parent_id"', '"_uuid"', ...truong.map((c) => `"${c.ten}"`)]
    const n2 = ['"_order"', String(idV), '"id"', ...truong.map((c) => `"${c.ten}"::text::"${cotCon.get(c.ten)}"`)]
    await db.execute(sql.raw(`INSERT INTO "${tenV}" (${d2.join(', ')}) SELECT ${n2.join(', ')} FROM "${ten}" WHERE "_parent_id" = ${idGoc} ORDER BY "_order"`))
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "trang_chu" DROP CONSTRAINT IF EXISTS "trang_chu_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "_trang_chu_v" DROP CONSTRAINT IF EXISTS "_trang_chu_v_version_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "lien_he" DROP CONSTRAINT IF EXISTS "lien_he_nguoi_sua_id_nguoi_dung_id_fk";
  
  ALTER TABLE "_lien_he_v" DROP CONSTRAINT IF EXISTS "_lien_he_v_version_nguoi_sua_id_nguoi_dung_id_fk";
  
  DROP INDEX IF EXISTS "trang_chu_nguoi_sua_idx";
  DROP INDEX IF EXISTS "_trang_chu_v_version_version_nguoi_sua_idx";
  DROP INDEX IF EXISTS "lien_he_nguoi_sua_idx";
  DROP INDEX IF EXISTS "_lien_he_v_version_version_nguoi_sua_idx";
  ALTER TABLE "trang_chu" DROP COLUMN IF EXISTS "nguoi_sua_id";
  ALTER TABLE "_trang_chu_v" DROP COLUMN IF EXISTS "version_nguoi_sua_id";
  ALTER TABLE "lien_he" DROP COLUMN IF EXISTS "nguoi_sua_id";
  ALTER TABLE "_lien_he_v" DROP COLUMN IF EXISTS "version_nguoi_sua_id";`)
}
