import { createHash } from "node:crypto";

/** Mã cho các route nội bộ (/api/noi-bo/*) — suy từ PAYLOAD_SECRET, không gửi ra ngoài. */
export function maNoiBo(): string {
  return createHash("sha256").update(`noi-bo:${process.env.PAYLOAD_SECRET ?? ""}`).digest("hex").slice(0, 32);
}
