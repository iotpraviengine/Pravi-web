import config from "@payload-config";
import { getPayload } from "payload";

import { guiMot } from "@/jobs/guiLaiEmail";
import { trangFormLoi } from "@/lib/formBaoGiaHtml";
import { bamIp, choPhep, layIp } from "@/lib/gioiHanTanSuat";
import { giaTriLuaChon, kiemBaoGia } from "@/lib/kiemSoDienThoai";

/**
 * POST /api/bao-gia (T052) — đúng specs/001-web-skv-giai-doan-2/contracts/bao-gia-api.md.
 * - JSON (có JavaScript) → JSON 200/422/429/500. Form `application/x-www-form-urlencoded` (không JavaScript) → 303 tới
 *   /lien-he/da-nhan/ khi đúng; sai → trả lại trang form 422 giữ giá trị, lỗi cạnh ô, tóm tắt lỗi.
 * - Trường bẫy `website` có giá trị → 200 giả (form: 303), không lưu.
 * - Giới hạn 5 lần/10 phút theo IP (src/lib/gioiHanTanSuat.ts).
 * - LƯU TRƯỚC rồi mới gửi email; gửi chạy nền, lỗi không làm hỏng phản hồi 200, tác vụ nền gửi lại (src/jobs/guiLaiEmail.ts).
 * - Không lưu IP thô; không trả dữ liệu khách trong phản hồi.
 */
const DA_NHAN = "Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn.";

async function hotline(): Promise<string> {
  try {
    const p = await getPayload({ config });
    return ((await p.findGlobal({ slug: "lien-he", depth: 0 })) as { hotline?: string }).hotline || "0968 240 789";
  } catch {
    return "0968 240 789";
  }
}

export async function POST(request: Request) {
  const laForm = !(request.headers.get("content-type") ?? "").includes("application/json");
  const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  const html = (status: number, body: string) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  const daNhanForm = () => new Response(null, { status: 303, headers: { location: "/lien-he/da-nhan/", "cache-control": "no-store" } });

  let nhap: Record<string, string>;
  try {
    if (laForm) nhap = Object.fromEntries([...(await request.formData()).entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
    else {
      const j = (await request.json()) as unknown;
      nhap = j && typeof j === "object" ? Object.fromEntries(Object.entries(j as Record<string, unknown>).map(([k, v]) => [k, v == null ? "" : String(v)])) : {};
    }
  } catch {
    return json(422, { ok: false, loi: { soDienThoai: "Không đọc được dữ liệu gửi lên." } });
  }

  const ip = layIp(request.headers);
  if (!choPhep(ip)) {
    const so = await hotline();
    const loi = `Bạn gửi hơi nhanh, thử lại sau ít phút hoặc gọi ${so}.`;
    return laForm ? html(429, trangFormLoi(nhap, { soDienThoai: loi }, so)) : json(429, { ok: false, loi });
  }

  // Trường bẫy: bot điền → giả như thành công, không lưu.
  if ((nhap.website ?? "").trim()) return laForm ? daNhanForm() : json(200, { ok: true, thongBao: DA_NHAN });

  const kq = kiemBaoGia(nhap);
  if (!kq.ok) return laForm ? html(422, trangFormLoi(nhap, kq.loi, await hotline())) : json(422, { ok: false, loi: kq.loi });

  try {
    const payload = await getPayload({ config });
    const doc = await payload.create({
      collection: "yeu-cau-bao-gia",
      data: {
        ...kq.duLieu,
        loaiCongTrinh: kq.duLieu.loaiCongTrinh ? giaTriLuaChon(kq.duLieu.loaiCongTrinh) : null,
        khiNaoCan: kq.duLieu.khiNaoCan ? giaTriLuaChon(kq.duLieu.khiNaoCan) : null,
        thoiDiem: new Date().toISOString(), ipBam: bamIp(ip), trangThai: "moi", email: { daGui: false, lanThu: 0 } } as never,
      depth: 0,
      overrideAccess: true,
    });
    // Gửi ngay ở nền (không chờ): lỗi SMTP đã được ghi vào bản ghi để tác vụ quét gửi lại.
    void guiMot(payload, doc.id).catch(() => undefined);
  } catch (err) {
    console.error("[bao-gia] không lưu được:", (err as Error).message);
    const so = await hotline();
    const loi = `Chưa gửi được. Vui lòng gọi ${so}.`;
    return laForm ? html(500, trangFormLoi(nhap, { soDienThoai: loi }, so)) : json(500, { ok: false, loi });
  }
  return laForm ? daNhanForm() : json(200, { ok: true, thongBao: DA_NHAN });
}
