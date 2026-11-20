import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "dieu_huong_muc_con" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "dieu_huong_muc" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "dieu_huong" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nguoi_sua_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_dieu_huong_v_version_muc_con" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_dieu_huong_v_version_muc" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_dieu_huong_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_nguoi_sua_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "dieu_huong_muc_con" ADD CONSTRAINT "dieu_huong_muc_con_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."dieu_huong_muc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "dieu_huong_muc" ADD CONSTRAINT "dieu_huong_muc_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."dieu_huong"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "dieu_huong" ADD CONSTRAINT "dieu_huong_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_dieu_huong_v_version_muc_con" ADD CONSTRAINT "_dieu_huong_v_version_muc_con_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_dieu_huong_v_version_muc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_dieu_huong_v_version_muc" ADD CONSTRAINT "_dieu_huong_v_version_muc_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_dieu_huong_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_dieu_huong_v" ADD CONSTRAINT "_dieu_huong_v_version_nguoi_sua_id_nguoi_dung_id_fk" FOREIGN KEY ("version_nguoi_sua_id") REFERENCES "public"."nguoi_dung"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "dieu_huong_muc_con_order_idx" ON "dieu_huong_muc_con" USING btree ("_order");
  CREATE INDEX "dieu_huong_muc_con_parent_id_idx" ON "dieu_huong_muc_con" USING btree ("_parent_id");
  CREATE INDEX "dieu_huong_muc_order_idx" ON "dieu_huong_muc" USING btree ("_order");
  CREATE INDEX "dieu_huong_muc_parent_id_idx" ON "dieu_huong_muc" USING btree ("_parent_id");
  CREATE INDEX "dieu_huong_nguoi_sua_idx" ON "dieu_huong" USING btree ("nguoi_sua_id");
  CREATE INDEX "_dieu_huong_v_version_muc_con_order_idx" ON "_dieu_huong_v_version_muc_con" USING btree ("_order");
  CREATE INDEX "_dieu_huong_v_version_muc_con_parent_id_idx" ON "_dieu_huong_v_version_muc_con" USING btree ("_parent_id");
  CREATE INDEX "_dieu_huong_v_version_muc_order_idx" ON "_dieu_huong_v_version_muc" USING btree ("_order");
  CREATE INDEX "_dieu_huong_v_version_muc_parent_id_idx" ON "_dieu_huong_v_version_muc" USING btree ("_parent_id");
  CREATE INDEX "_dieu_huong_v_version_version_nguoi_sua_idx" ON "_dieu_huong_v" USING btree ("version_nguoi_sua_id");
  CREATE INDEX "_dieu_huong_v_created_at_idx" ON "_dieu_huong_v" USING btree ("created_at");
  CREATE INDEX "_dieu_huong_v_updated_at_idx" ON "_dieu_huong_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "dieu_huong_muc_con" CASCADE;
  DROP TABLE IF EXISTS "dieu_huong_muc" CASCADE;
  DROP TABLE IF EXISTS "dieu_huong" CASCADE;
  DROP TABLE IF EXISTS "_dieu_huong_v_version_muc_con" CASCADE;
  DROP TABLE IF EXISTS "_dieu_huong_v_version_muc" CASCADE;
  DROP TABLE IF EXISTS "_dieu_huong_v" CASCADE;`)
}
