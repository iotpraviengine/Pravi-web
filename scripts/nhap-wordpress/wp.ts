/**
 * Đọc bản sao DB WordPress (MariaDB tạm, docker/dev.yml profile "nhap") — dùng chung cho các script nhập.
 */
import mysql from "mysql2/promise";

export const KET_NOI = { host: "127.0.0.1", port: 3307, user: "wp", password: "wp-dev-only", database: "wp", charset: "utf8mb4" };

export type Wp = { db: mysql.Connection; p: string };

export async function moWp(): Promise<Wp> {
  const db = await mysql.createConnection(KET_NOI);
  const [rows] = await db.query<mysql.RowDataPacket[]>("SHOW TABLES LIKE '%posts'");
  const ten = String(Object.values(rows[0] ?? {})[0] ?? "wp_posts");
  return { db, p: ten.replace(/posts$/, "") };
}

export async function truyVan<T = mysql.RowDataPacket>(wp: Wp, sql: string, thamSo: unknown[] = []): Promise<T[]> {
  const [rows] = await wp.db.query<mysql.RowDataPacket[]>(sql.replace(/\{p\}/g, wp.p), thamSo);
  return rows as unknown as T[];
}

/** Meta của nhiều bài một lần: Map<post_id, Map<meta_key, meta_value>>. */
export async function layMeta(wp: Wp, ids: number[], khoa: string[]): Promise<Map<number, Map<string, string>>> {
  const kq = new Map<number, Map<string, string>>();
  if (!ids.length) return kq;
  for (let i = 0; i < ids.length; i += 500) {
    const lo = ids.slice(i, i + 500);
    const rows = await truyVan<{ post_id: number; meta_key: string; meta_value: string }>(
      wp,
      `SELECT post_id, meta_key, meta_value FROM {p}postmeta WHERE post_id IN (${lo.map(() => "?").join(",")}) AND meta_key IN (${khoa.map(() => "?").join(",")})`,
      [...lo, ...khoa],
    );
    for (const r of rows) {
      if (!kq.has(r.post_id)) kq.set(r.post_id, new Map());
      kq.get(r.post_id)!.set(r.meta_key, r.meta_value);
    }
  }
  return kq;
}

/** Giải mã chuỗi PHP serialize (a, s, i, d, b, N) — độ dài chuỗi tính theo BYTE UTF-8. */
export function phpUnserialize(chuoi: string): unknown {
  const buf = Buffer.from(chuoi, "utf8");
  let i = 0;
  const docDen = (kyTu: string) => {
    const j = buf.indexOf(kyTu, i);
    const s = buf.subarray(i, j).toString("utf8");
    i = j + 1;
    return s;
  };
  const doc = (): unknown => {
    const loai = String.fromCharCode(buf[i]);
    i += 2; // "x:"
    switch (loai) {
      case "N":
        return null;
      case "b":
        return docDen(";") === "1";
      case "i":
        return Number(docDen(";"));
      case "d":
        return Number(docDen(";"));
      case "s": {
        const n = Number(docDen(":"));
        i += 1; // "
        const s = buf.subarray(i, i + n).toString("utf8");
        i += n + 2; // ";
        return s;
      }
      case "a": {
        const n = Number(docDen(":"));
        i += 1; // {
        const o: Record<string, unknown> = {};
        for (let k = 0; k < n; k++) {
          const key = doc();
          o[String(key)] = doc();
        }
        i += 1; // }
        return o;
      }
      default:
        throw new Error(`PHP serialize: kiểu lạ "${loai}" tại byte ${i}`);
    }
  };
  return doc();
}

/** Đường dẫn công khai của tệp đính kèm từ meta _wp_attached_file. */
export const duongDanTep = (attached: string) => `/wp-content/uploads/${attached.replace(/^\/+/, "")}`;

/** MIME theo đuôi tệp — bản ghi Media nhập không kèm tệp vẫn phải qua kiểm `upload.mimeTypes`. */
export function mimeTuTen(tenTep: string): string {
  const d = tenTep.toLowerCase().split(".").pop() ?? "";
  const bang: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml", avif: "image/avif", pdf: "application/pdf" };
  return bang[d] ?? "application/octet-stream";
}
