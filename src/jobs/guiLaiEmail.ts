/**
 * Gửi thông báo email cho yêu cầu báo giá (T053) — data-model.md YeuCauBaoGia.email. Sau rà soát Codex P4-01–P4-03:
 * - Nhận việc NGUYÊN TỬ bằng một câu UPDATE, kèm TOKEN riêng cho lần giữ khóa (`email_khoa`) và hạn khóa 2 phút.
 *   Mọi ghi kết quả đều `WHERE email_khoa = token` → tiến trình đã mất khóa (gửi quá lâu) không ghi đè được kết quả mới.
 * - Tổng thời gian một lần gửi có hạn 90 giây tính từ lúc nhận khóa (< hạn khóa); hết hạn thì HỦY phiên SMTP (P4-17).
 * - Lỗi → lùi dần (`email_thu_tiep_luc`: 1, 2, 4… tối đa 60 phút); quét theo thời điểm đến hạn, không kẹt ở 50 id nhỏ nhất.
 * - SMTP nhận một phần người nhận: đánh dấu đã gửi nếu có ít nhất một người nhận được, ghi số người nhận lỗi.
 * - Tiêu đề thư dùng mã yêu cầu, không có số điện thoại; lỗi lưu dạng mã (không lưu thông điệp có thể chứa dữ liệu).
 * - Bảo đảm ít nhất một lần: SMTP đã nhận mà tiến trình chết trước khi ghi → có thể gửi trùng; `Message-ID` cố định theo
 *   id để hộp thư gộp luồng. Không bao giờ mất yêu cầu. Ghi ở docs/van-hanh-vps.md.
 */
import { randomUUID } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";

import { guiEmail } from "../lib/guiEmail";
import { nhanLuaChon } from "../lib/kiemSoDienThoai";

type Drizzle = { execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> };
const db = (payload: Payload) => (payload.db as unknown as { drizzle: Drizzle }).drizzle;

export const KHOA_PHUT = 2;
export const messageIdCua = (id: number | string) => `<bao-gia-${id}@skv.lighting>`;

/** Nhận việc một yêu cầu (nguyên tử). Trả token nếu tiến trình này được gửi, null nếu không. */
async function nhanViec(payload: Payload, id: number | string): Promise<string | null> {
  const token = randomUUID();
  const r = await db(payload).execute(
    sql`UPDATE yeu_cau_bao_gia SET email_dang_gui_den = now() + make_interval(mins => ${KHOA_PHUT}), email_khoa = ${token}
        WHERE id = ${Number(id)} AND coalesce(email_da_gui, false) = false
          AND (email_dang_gui_den IS NULL OR email_dang_gui_den < now())
          AND (email_thu_tiep_luc IS NULL OR email_thu_tiep_luc <= now())
        RETURNING id`,
  );
  return r.rows.length === 1 ? token : null;
}

/** Mã lỗi gọn (không có nội dung thư, địa chỉ hay số điện thoại). */
function maLoi(e: unknown): string {
  const x = e as { code?: string; responseCode?: number; name?: string };
  return [x.code ?? x.name ?? "LOI", x.responseCode].filter(Boolean).join(" ").slice(0, 80);
}

function noiDungThu(d: Record<string, unknown>) {
  return [
    `Mã yêu cầu: #${d.id}`,
    `Số điện thoại / Zalo: ${d.soDienThoai}`,
    ...(d.hoTen ? [`Họ tên: ${d.hoTen}`] : []),
    ...(d.emailKhach ? [`Email: ${d.emailKhach}`] : []),
    ...(d.sanPham ? [`Model quan tâm: ${d.sanPham}${d.soLuong ? ` — số lượng ${d.soLuong}` : ""}`] : []),
    `Loại công trình: ${nhanLuaChon(d.loaiCongTrinh as string) ?? "—"}`,
    `Diện tích màn: ${d.dienTich ?? "—"} m²`,
    ...(d.moiTruong ? [`Môi trường lắp: ${nhanLuaChon(d.moiTruong as string)}`] : []),
    ...(d.khuVuc ? [`Khu vực: ${d.khuVuc}`] : []),
    `Khi nào cần: ${nhanLuaChon(d.khiNaoCan as string) ?? "—"}`,
    ...(d.moTa ? ["", "Mô tả nhu cầu:", String(d.moTa)] : []),
    `Trang khách đang xem: ${d.trangGui ?? "—"}`,
    `Thời điểm: ${d.thoiDiem}`,
    "",
    `Xem và cập nhật trạng thái: ${(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}/admin/collections/yeu-cau-bao-gia/${d.id}`,
  ].join("\n");
}

/** Hạn tổng một lần gửi, tính TỪ LÚC NHẬN KHÓA (Codex P4-17). Luôn < hạn khóa; test đặt ngắn qua HAN_GUI_EMAIL_MS. */
function hanGuiMs(): number {
  const v = Number(process.env.HAN_GUI_EMAIL_MS);
  return Number.isFinite(v) && v >= 3_000 && v <= 90_000 ? v : 90_000;
}

const loiCo = (code: string, msg: string) => Object.assign(new Error(msg), { code });

/**
 * Gửi một yêu cầu nếu nhận được việc. Lỗi được ghi vào bản ghi (theo token), không ném ra ngoài.
 * Hạn tổng chạy từ lúc nhận khóa; hết hạn → AbortSignal hủy hẳn phiên SMTP (đóng socket) TRƯỚC khi ghi lỗi và nhả khóa,
 * nên không còn phiên cũ nào có thể giao thư song song với lượt thử lại.
 */
export async function guiMot(payload: Payload, id: number | string): Promise<"da-gui" | "loi" | "bo-qua" | "mat-khoa"> {
  const token = await nhanViec(payload, id);
  if (!token) return "bo-qua";
  const huy = new AbortController();
  const hen = setTimeout(() => huy.abort(loiCo("QUA_HAN", "Quá hạn gửi")), hanGuiMs());
  let kq: Awaited<ReturnType<typeof guiEmail>>;
  try {
    const d = (await payload.findByID({ collection: "yeu-cau-bao-gia", id, depth: 0, overrideAccess: true })) as unknown as Record<string, unknown>;
    const cauHinh = (await payload.findGlobal({ slug: "cau-hinh", depth: 0, overrideAccess: true })) as { emailNhanBaoGia?: { email: string }[] };
    const den = (cauHinh.emailNhanBaoGia ?? []).map((x) => x.email).filter(Boolean);
    if (!den.length) throw loiCo("CHUA_CO_NGUOI_NHAN", "Chưa có email nhận");
    if (huy.signal.aborted) throw loiCo("QUA_HAN", "Quá hạn gửi");
    const loai = nhanLuaChon(d.loaiCongTrinh as string);
    kq = await guiEmail({ den, tieuDe: `[Báo giá #${id}]${loai ? ` ${loai}` : ""}`, noiDung: noiDungThu(d), messageId: messageIdCua(id), signal: huy.signal });
    if (!kq.nhan) throw loiCo("TU_CHOI_HET", "Không người nhận nào nhận thư");
  } catch (e) {
    clearTimeout(hen);
    // Phiên SMTP đã kết thúc (lỗi hoặc bị hủy) trước khi tới đây. Lùi dần 1, 2, 4… phút, tối đa 60: chặn SỐ MŨ trước khi
    // tính để lan_thu lớn không tràn kiểu integer (Codex P4-18).
    const lo = (await db(payload)
      .execute(
        sql`UPDATE yeu_cau_bao_gia SET email_lan_thu = coalesce(email_lan_thu, 0) + 1, email_loi_cuoi = ${maLoi(huy.signal.aborted ? huy.signal.reason : e)},
              email_thu_tiep_luc = now() + make_interval(mins => least(60, power(2, least(coalesce(email_lan_thu, 0), 6)))::int),
              email_dang_gui_den = NULL, email_khoa = NULL
            WHERE id = ${Number(id)} AND email_khoa = ${token} RETURNING id`,
      )
      .catch((le) => {
        payload.logger.error({ ma: "GHI_LICH_THU_LAI_LOI", id, loi: maLoi(le) }, "Không ghi được lịch thử lại email");
        return null;
      })) as { rows: unknown[] } | null;
    if (lo && lo.rows.length !== 1) payload.logger.warn({ ma: "MAT_KHOA_KHI_GHI_LOI", id }, "Mất khóa trước khi ghi lỗi email");
    return "loi";
  }
  clearTimeout(hen);
  // SMTP đã nhận thư. Ghi đã gửi theo token; không đi vào nhánh thử lại nếu bước ghi này lỗi (tránh gửi trùng chủ động).
  const xong = await db(payload)
    .execute(
      sql`UPDATE yeu_cau_bao_gia SET email_da_gui = true, email_lan_thu = coalesce(email_lan_thu, 0) + 1,
            email_loi_cuoi = ${kq.loi ? `NHAN_MOT_PHAN ${kq.loi}/${kq.nhan + kq.loi}` : null}, email_nguoi_nhan_loi = ${kq.loi},
            email_message_id = ${kq.messageId}, email_gui_luc = now(), email_dang_gui_den = NULL, email_khoa = NULL, email_thu_tiep_luc = NULL
          WHERE id = ${Number(id)} AND email_khoa = ${token} RETURNING id`,
    )
    .catch((le) => {
      payload.logger.error({ ma: "GHI_DA_GUI_LOI", id, loi: maLoi(le) }, "Thư đã gửi nhưng không ghi được trạng thái");
      return null;
    });
  if (!xong || xong.rows.length !== 1) {
    if (xong) payload.logger.warn({ ma: "MAT_KHOA_SAU_KHI_GUI", id }, "Thư đã gửi nhưng khóa đã mất");
    return "mat-khoa";
  }
  return "da-gui";
}

/** Một lượt quét: yêu cầu chưa gửi, không bị khóa, đã đến hạn thử — theo thứ tự đến hạn. */
export async function quetGuiLai(payload: Payload): Promise<{ daGui: number; loi: number }> {
  const r = await db(payload).execute(
    sql`SELECT id FROM yeu_cau_bao_gia
        WHERE coalesce(email_da_gui, false) = false AND (email_dang_gui_den IS NULL OR email_dang_gui_den < now())
          AND (email_thu_tiep_luc IS NULL OR email_thu_tiep_luc <= now())
        ORDER BY coalesce(email_thu_tiep_luc, thoi_diem), id LIMIT 50`,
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
