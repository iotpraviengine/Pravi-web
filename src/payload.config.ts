import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { vi } from "@payloadcms/translations/languages/vi";
import { buildConfig } from "payload";
import sharp from "sharp";

import { CongThu } from "./collections/_CongThu";
import { NguoiDung } from "./collections/NguoiDung";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

/**
 * Cấu hình Payload (T007). Các bộ sưu tập nội dung được thêm ở Phase 2–7.
 * Production dùng migration (src/migrations), không tự đẩy schema — research 9.
 */
export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL,
  secret: process.env.PAYLOAD_SECRET ?? "",
  admin: {
    user: NguoiDung.slug,
    meta: { titleSuffix: " — Quản trị SKV" },
    importMap: { baseDir: path.resolve(dirname) },
  },
  i18n: {
    supportedLanguages: { vi },
    fallbackLanguage: "vi",
  },
  collections: [NguoiDung, CongThu],
  editor: lexicalEditor(),
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL ?? "" },
    migrationDir: path.resolve(dirname, "migrations"),
    // Không tự đẩy schema; mọi thay đổi đi qua `payload migrate:create` rồi `payload migrate`.
    push: false,
  }),
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  sharp,
});
