/**
 * Gửi thông báo email cho yêu cầu báo giá (T053) — data-model.md YeuCauBaoGia.email.
 * - Nhận việc NGUYÊN TỬ: một câu UPDATE đặt `dangGuiDen = now() + 2 phút` chỉ khi chưa gửi và khóa trống/đã hết hạn;
 *   tiến trình nào UPDATE được thì gửi. Khóa tự hết hạn sau 2 phút, tách khỏi nhịp quét 1 phút, nên việc của tiến trình
 *   đã chết được nhận lại.
 * - `Message-ID` cố định theo id yêu cầu → hộp thư gộp luồng và nhận ra bản trùng.
 * - Bảo đảm ít nhất một lần: nếu SMTP đã nhận thư mà tiến trình chết trước khi ghi `daGui`, thư có thể gửi trùng.
 *   Không bao giờ mất yêu cầu (yêu cầu đã lưu trước khi gửi). Ghi ở docs/van-hanh-vps.md.
 */
import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";

import { guiEmail } from "../lib/guiEmail";
import { nhanLuaChon } from "../lib/kiemSoDienThoai";

type Drizzle = { execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> };
const db = (payload: Payload) => (payload.db as unknown as { drizzle: Drizzle }).drizzle;

export const KHOA_PHUT = 2;
export const messageIdCua = (id: number | string) => `<bao-gia-${id}@skv.lighting>`;

/** Nhận việc một yêu cầu (nguyên tử). Trả true nếu tiến trình này được gửi. */
async function nhanViec(payload: Payload, id: number | string): Promise<boolean> {
  const r = await db(payload).execute(
    sql`UPDATE yeu_cau_bao_gia SET email_dang_gui_den = now() + make_interval(mins => ${KHOA_PHUT})
        WHERE id = ${Number(id)} AND coalesce(email_da_gui, false) = false
          AND (email_dang_gui_den IS NULL OR email_dang_gui_den < now())
        RETURNING id`,
  );
  return r.rows.length === 1;
}

function noiDungThu(d: Record<string, unknown>) {
  const dong = [
    `Số điện thoại / Zalo: ${d.soDienThoai}`,
    `Loại công trình: ${nhanLuaChon(d.loaiCongTrinh as string) ?? "—"}`,
    `Diện tích màn: ${d.dienTich ?? "—"} m²`,
    `Khi nào cần: ${nhanLuaChon(d.khiNaoCan as string) ?? "—"}`,
    `Trang khách đang xem: ${d.trangGui ?? "—"}`,
    `Thời điểm: ${d.thoiDiem}`,
    "",
    `Xem và cập nhật trạng thái: ${(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}/admin/collections/yeu-cau-bao-gia/${d.id}`,
  ];
  return dong.join("\n");
}

/** Gửi một yêu cầu nếu nhận được việc. Lỗi được ghi vào bản ghi (lanThu, loiCuoi), không ném ra ngoài. */
export async function guiMot(payload: Payload, id: number | string): Promise<"da-gui" | "loi" | "bo-qua"> {
  if (!(await nhanViec(payload, id))) return "bo-qua";
  const d = (await payload.findByID({ collection: "yeu-cau-bao-gia", id, depth: 0, overrideAccess: true })) as unknown as Record<string, unknown> & {
    email?: { lanThu?: number };
  };
  const capNhat = (email: Record<string, unknown>) =>
    payload.update({ collection: "yeu-cau-bao-gia", id, data: { email: { ...(d.email ?? {}), ...email } } as never, depth: 0, overrideAccess: true });
  try {
    const cauHinh = (await payload.findGlobal({ slug: "cau-hinh", depth: 0, overrideAccess: true })) as { emailNhanBaoGia?: { email: string }[] };
    const den = (cauHinh.emailNhanBaoGia ?? []).map((x) => x.email).filter(Boolean);
    if (!den.length) throw new Error("Chưa có email nhận thông báo trong Cấu hình");
    const messageId = await guiEmail({
      den,
      tieuDe: `[Báo giá] ${d.soDienThoai}${d.loaiCongTrinh ? ` · ${nhanLuaChon(d.loaiCongTrinh as string)}` : ""}`,
      noiDung: noiDungThu(d),
      messageId: messageIdCua(id),
    });
    await capNhat({ daGui: true, lanThu: (d.email?.lanThu ?? 0) + 1, loiCuoi: null, dangGuiDen: null, messageId, guiLuc: new Date().toISOString() });
    return "da-gui";
  } catch (e) {
    await capNhat({ lanThu: (d.email?.lanThu ?? 0) + 1, loiCuoi: String((e as Error).message).slice(0, 500), dangGuiDen: null }).catch(() => undefined);
    return "loi";
  }
}

/** Một lượt quét: mọi yêu cầu chưa gửi và không đang bị khóa. */
export async function quetGuiLai(payload: Payload): Promise<{ daGui: number; loi: number }> {
  const r = await db(payload).execute(
    sql`SELECT id FROM yeu_cau_bao_gia WHERE coalesce(email_da_gui, false) = false AND (email_dang_gui_den IS NULL OR email_dang_gui_den < now()) ORDER BY id LIMIT 50`,
  );
  let daGui = 0,
    loi = 0;
  for (const { id } of r.rows) {
    const k = await guiMot(payload, id as number);
    if (k === "da-gui") daGui++;
    else if (k === "loi") loi++;
  }
  return { daGui, loi };
}
