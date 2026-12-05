import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// 05/12 (Mạnh duyệt "máy gợi ý, người chọn"): ảnh đại diện riêng cho công trình. Trống thì giao diện dùng ảnh đầu của `anh` như cũ.
// Chỉ thêm cột, không đổi dữ liệu cũ.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cong_trinh" ADD COLUMN "anh_dai_dien_id" integer;
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_anh_dai_dien_id" integer;
  ALTER TABLE "cong_trinh" ADD CONSTRAINT "cong_trinh_anh_dai_dien_id_media_id_fk" FOREIGN KEY ("anh_dai_dien_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cong_trinh_v" ADD CONSTRAINT "_cong_trinh_v_version_anh_dai_dien_id_media_id_fk" FOREIGN KEY ("version_anh_dai_dien_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "cong_trinh_anh_dai_dien_idx" ON "cong_trinh" USING btree ("anh_dai_dien_id");
  CREATE INDEX "_cong_trinh_v_version_version_anh_dai_dien_idx" ON "_cong_trinh_v" USING btree ("version_anh_dai_dien_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cong_trinh" DROP COLUMN IF EXISTS "anh_dai_dien_id";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN IF EXISTS "version_anh_dai_dien_id";`)
}
