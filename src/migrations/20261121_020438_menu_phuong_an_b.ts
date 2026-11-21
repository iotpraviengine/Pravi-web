import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "dieu_huong_muc_chan_con" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "dieu_huong_muc_chan" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "_dieu_huong_v_version_muc_chan_con" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_dieu_huong_v_version_muc_chan" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nhan" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  ALTER TABLE "dieu_huong_muc_chan_con" ADD CONSTRAINT "dieu_huong_muc_chan_con_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."dieu_huong_muc_chan"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "dieu_huong_muc_chan" ADD CONSTRAINT "dieu_huong_muc_chan_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."dieu_huong"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_dieu_huong_v_version_muc_chan_con" ADD CONSTRAINT "_dieu_huong_v_version_muc_chan_con_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_dieu_huong_v_version_muc_chan"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_dieu_huong_v_version_muc_chan" ADD CONSTRAINT "_dieu_huong_v_version_muc_chan_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_dieu_huong_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "dieu_huong_muc_chan_con_order_idx" ON "dieu_huong_muc_chan_con" USING btree ("_order");
  CREATE INDEX "dieu_huong_muc_chan_con_parent_id_idx" ON "dieu_huong_muc_chan_con" USING btree ("_parent_id");
  CREATE INDEX "dieu_huong_muc_chan_order_idx" ON "dieu_huong_muc_chan" USING btree ("_order");
  CREATE INDEX "dieu_huong_muc_chan_parent_id_idx" ON "dieu_huong_muc_chan" USING btree ("_parent_id");
  CREATE INDEX "_dieu_huong_v_version_muc_chan_con_order_idx" ON "_dieu_huong_v_version_muc_chan_con" USING btree ("_order");
  CREATE INDEX "_dieu_huong_v_version_muc_chan_con_parent_id_idx" ON "_dieu_huong_v_version_muc_chan_con" USING btree ("_parent_id");
  CREATE INDEX "_dieu_huong_v_version_muc_chan_order_idx" ON "_dieu_huong_v_version_muc_chan" USING btree ("_order");
  CREATE INDEX "_dieu_huong_v_version_muc_chan_parent_id_idx" ON "_dieu_huong_v_version_muc_chan" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "dieu_huong_muc_chan_con" CASCADE;
  DROP TABLE "dieu_huong_muc_chan" CASCADE;
  DROP TABLE "_dieu_huong_v_version_muc_chan_con" CASCADE;
  DROP TABLE "_dieu_huong_v_version_muc_chan" CASCADE;`)
}
