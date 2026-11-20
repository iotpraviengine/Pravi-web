import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_san_pham_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum__san_pham_v_version_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum_nhom_san_pham_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum__nhom_san_pham_v_version_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum_bai_viet_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum__bai_viet_v_version_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum_chuyen_muc_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum__chuyen_muc_v_version_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum_trang_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum__trang_v_version_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum_cong_trinh_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum__cong_trinh_v_version_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum_cong_thu_cach_go" AS ENUM('gop', 'go-han');
  CREATE TYPE "public"."enum__cong_thu_v_version_cach_go" AS ENUM('gop', 'go-han');
  ALTER TABLE "san_pham" ADD COLUMN "cach_go" "enum_san_pham_cach_go" DEFAULT 'gop';
  ALTER TABLE "_san_pham_v" ADD COLUMN "version_cach_go" "enum__san_pham_v_version_cach_go" DEFAULT 'gop';
  ALTER TABLE "nhom_san_pham" ADD COLUMN "cach_go" "enum_nhom_san_pham_cach_go" DEFAULT 'gop';
  ALTER TABLE "_nhom_san_pham_v" ADD COLUMN "version_cach_go" "enum__nhom_san_pham_v_version_cach_go" DEFAULT 'gop';
  ALTER TABLE "bai_viet" ADD COLUMN "cach_go" "enum_bai_viet_cach_go" DEFAULT 'gop';
  ALTER TABLE "_bai_viet_v" ADD COLUMN "version_cach_go" "enum__bai_viet_v_version_cach_go" DEFAULT 'gop';
  ALTER TABLE "chuyen_muc" ADD COLUMN "cach_go" "enum_chuyen_muc_cach_go" DEFAULT 'gop';
  ALTER TABLE "_chuyen_muc_v" ADD COLUMN "version_cach_go" "enum__chuyen_muc_v_version_cach_go" DEFAULT 'gop';
  ALTER TABLE "trang" ADD COLUMN "cach_go" "enum_trang_cach_go" DEFAULT 'gop';
  ALTER TABLE "_trang_v" ADD COLUMN "version_cach_go" "enum__trang_v_version_cach_go" DEFAULT 'gop';
  ALTER TABLE "cong_trinh" ADD COLUMN "cach_go" "enum_cong_trinh_cach_go" DEFAULT 'gop';
  ALTER TABLE "_cong_trinh_v" ADD COLUMN "version_cach_go" "enum__cong_trinh_v_version_cach_go" DEFAULT 'gop';
  ALTER TABLE "cong_thu" ADD COLUMN "cach_go" "enum_cong_thu_cach_go" DEFAULT 'gop';
  ALTER TABLE "_cong_thu_v" ADD COLUMN "version_cach_go" "enum__cong_thu_v_version_cach_go" DEFAULT 'gop';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "san_pham" DROP COLUMN IF EXISTS "cach_go";
  ALTER TABLE "_san_pham_v" DROP COLUMN IF EXISTS "version_cach_go";
  ALTER TABLE "nhom_san_pham" DROP COLUMN IF EXISTS "cach_go";
  ALTER TABLE "_nhom_san_pham_v" DROP COLUMN IF EXISTS "version_cach_go";
  ALTER TABLE "bai_viet" DROP COLUMN IF EXISTS "cach_go";
  ALTER TABLE "_bai_viet_v" DROP COLUMN IF EXISTS "version_cach_go";
  ALTER TABLE "chuyen_muc" DROP COLUMN IF EXISTS "cach_go";
  ALTER TABLE "_chuyen_muc_v" DROP COLUMN IF EXISTS "version_cach_go";
  ALTER TABLE "trang" DROP COLUMN IF EXISTS "cach_go";
  ALTER TABLE "_trang_v" DROP COLUMN IF EXISTS "version_cach_go";
  ALTER TABLE "cong_trinh" DROP COLUMN IF EXISTS "cach_go";
  ALTER TABLE "_cong_trinh_v" DROP COLUMN IF EXISTS "version_cach_go";
  ALTER TABLE "cong_thu" DROP COLUMN IF EXISTS "cach_go";
  ALTER TABLE "_cong_thu_v" DROP COLUMN IF EXISTS "version_cach_go";
  DROP TYPE IF EXISTS "public"."enum_san_pham_cach_go";
  DROP TYPE IF EXISTS "public"."enum__san_pham_v_version_cach_go";
  DROP TYPE IF EXISTS "public"."enum_nhom_san_pham_cach_go";
  DROP TYPE IF EXISTS "public"."enum__nhom_san_pham_v_version_cach_go";
  DROP TYPE IF EXISTS "public"."enum_bai_viet_cach_go";
  DROP TYPE IF EXISTS "public"."enum__bai_viet_v_version_cach_go";
  DROP TYPE IF EXISTS "public"."enum_chuyen_muc_cach_go";
  DROP TYPE IF EXISTS "public"."enum__chuyen_muc_v_version_cach_go";
  DROP TYPE IF EXISTS "public"."enum_trang_cach_go";
  DROP TYPE IF EXISTS "public"."enum__trang_v_version_cach_go";
  DROP TYPE IF EXISTS "public"."enum_cong_trinh_cach_go";
  DROP TYPE IF EXISTS "public"."enum__cong_trinh_v_version_cach_go";
  DROP TYPE IF EXISTS "public"."enum_cong_thu_cach_go";
  DROP TYPE IF EXISTS "public"."enum__cong_thu_v_version_cach_go";`)
}
