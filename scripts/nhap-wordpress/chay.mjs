// `payload run` bỏ tham số dòng lệnh → chuyển qua biến môi trường NHAP_ARGS.
import { spawnSync } from "node:child_process";
const r = spawnSync("npx", ["payload", "run", "scripts/nhap-wordpress/index.ts"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, NHAP_ARGS: JSON.stringify(process.argv.slice(2)) },
});
process.exit(r.status ?? 1);
