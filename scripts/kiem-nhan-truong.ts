/**
 * T074 — liệt kê trường hiện trong trang quản trị mà chưa có nhãn tiếng Việt (label) trong cấu hình GỐC (Payload tự sinh
 * nhãn tiếng Anh từ tên trường khi chuẩn hóa, nên phải đọc tệp nguồn của collection/global, không đọc config đã build).
 *   npx tsx scripts/kiem-nhan-truong.ts      (mã thoát 1 nếu còn thiếu)
 */
import { readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { Field } from "payload";

// Trường nội bộ của cơ chế đăng nhập Payload và trường hệ thống: không hiện trong trang quản trị.
const BO_QUA = ["resetPasswordToken", "resetPasswordExpiration", "resetPasswordRequestedAt", "salt", "hash", "loginAttempts", "lockUntil", "id", "createdAt", "updatedAt", "deletedAt"];
const thieu: string[] = [];

function duyet(fields: Field[], tienTo: string) {
  for (const f of fields) {
    const ff = f as Field & { name?: string; label?: unknown; admin?: { hidden?: boolean; disabled?: boolean }; fields?: Field[]; tabs?: { fields: Field[] }[] };
    if (ff.admin?.hidden || ff.admin?.disabled) continue;
    const ten = ff.name ? `${tienTo}${ff.name}` : tienTo;
    if (ff.name && ff.type !== "ui" && !BO_QUA.includes(ff.name) && !ff.label) thieu.push(ten);
    // Mảng: nút "Thêm: …" dùng nhãn số ít — thiếu thì Payload hiện tên kỹ thuật (ví dụ "Thêm: Thong So").
    if (ff.type === "array" && !(ff as { labels?: { singular?: unknown } }).labels?.singular) thieu.push(`${ten} (nhãn số ít của mảng)`);
    if (ff.fields) duyet(ff.fields, ff.name ? `${ten}.` : tienTo);
    if (ff.tabs) for (const t of ff.tabs) duyet(t.fields, tienTo);
  }
}

for (const thuMuc of ["src/collections", "src/globals"]) {
  for (const tep of readdirSync(thuMuc).filter((t) => t.endsWith(".ts"))) {
    const m = (await import(pathToFileURL(path.resolve(thuMuc, tep)).href)) as Record<string, unknown>;
    for (const v of Object.values(m)) {
      const c = v as { slug?: string; fields?: Field[] };
      if (c && typeof c === "object" && typeof c.slug === "string" && Array.isArray(c.fields)) duyet(c.fields, `${c.slug}: `);
    }
  }
}
console.log(thieu.length ? `Thiếu nhãn (${thieu.length}):\n${thieu.join("\n")}` : "Mọi trường đều có nhãn.");
process.exit(thieu.length ? 1 : 0);
