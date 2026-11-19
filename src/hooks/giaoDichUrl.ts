import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Payload, type PayloadRequest } from "payload";

/**
 * Cơ chế giao dịch DUY NHẤT cho mọi thao tác đổi URL (SKV-07/08, thống nhất với Codex 19/11):
 * - Mọi thao tác đổi bảng Đường dẫn / Chuyển hướng / số phiên bản chạy trong giao dịch Payload của yêu cầu (req).
 * - Ngay đầu thao tác, trước mọi lần đọc để quyết định, lấy khóa giao dịch toàn cục `pg_advisory_xact_lock` → các
 *   thao tác URL chạy tuần tự (lượng ghi rất thấp), không thể hai bên cùng nhận một URL, và tăng phiên bản an toàn.
 * - Khóa tự nhả khi giao dịch commit/rollback. `lock_timeout` 5 giây để không treo vô hạn.
 */
const KHOA_URL = 7_142_026; // hằng tùy chọn, chỉ dùng cho khóa URL

type PhienDrizzle = { db: { execute: (q: unknown) => Promise<{ rows?: Record<string, unknown>[] }> } };

function phien(req: PayloadRequest, id: string | number): PhienDrizzle | undefined {
  return (req.payload.db as unknown as { sessions?: Record<string, PhienDrizzle> }).sessions?.[String(id)];
}

/** Lấy khóa URL trong giao dịch của req (một lần mỗi giao dịch). Báo lỗi rõ nếu thiếu giao dịch. */
export async function khoaUrl(req: PayloadRequest): Promise<void> {
  const id = await req.transactionID;
  const s = id ? phien(req, id) : undefined;
  if (!id || !s) throw new Error("Thao tác đổi đường dẫn phải chạy trong giao dịch cơ sở dữ liệu.");
  if (req.context.daKhoaUrl === String(id)) return;
  await s.db.execute(sql`SET LOCAL lock_timeout = '5s'`);
  await s.db.execute(sql`SELECT pg_advisory_xact_lock(${KHOA_URL})`);
  req.context.daKhoaUrl = String(id);
}

/**
 * Chạy `fn` trong một giao dịch mới có khóa URL — dùng cho script (nhập dữ liệu, fixture) gọi Local API ngoài một yêu
 * cầu HTTP. Lỗi → rollback toàn bộ.
 */
export async function trongGiaoDichUrl<T>(payload: Payload, fn: (req: PayloadRequest) => Promise<T>, nguoiDung?: PayloadRequest["user"]): Promise<T> {
  const req = await createLocalReq({ user: nguoiDung ?? undefined }, payload);
  await initTransaction(req);
  try {
    await khoaUrl(req);
    const kq = await fn(req);
    await commitTransaction(req);
    return kq;
  } catch (e) {
    await killTransaction(req);
    throw e;
  }
}
