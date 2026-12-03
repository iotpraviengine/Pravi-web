import config from "@payload-config";
import { getPayload } from "payload";

import { guiMot } from "@/jobs/guiLaiEmail";
import { trangFormLoi } from "@/lib/formBaoGiaHtml";
import { bamIp, choPhep, layIp } from "@/lib/gioiHanTanSuat";
import { giaTriLuaChon, kiemBaoGia } from "@/lib/kiemSoDienThoai";

/**
 * POST /api/bao-gia (T052) — đúng specs/001-web-skv-giai-doan-2/contracts/bao-gia-api.md. Sau rà soát Codex P4-01/04/06:
 * - Giới hạn 5 lần/10 phút theo IP (bộ đếm dùng chung trong DB) kiểm TRƯỚC khi đọc body. Không kiểm được (DB lỗi) →
 *   503 kèm hotline, KHÔNG lưu (P4-19: hỏng an toàn). Body đếm byte trong lúc đọc, vượt 8 KB → hủy stream, 413.
 * - Chỉ nhận hai media type: `application/json` và `application/x-www-form-urlencoded`; loại khác → 415 (P4-06).
 * - JSON (có JavaScript) → JSON 200/422/429/500; giá trị phải là chuỗi (diện tích: chuỗi hoặc số) — mảng/đối tượng → 422.
 * - Form `application/x-www-form-urlencoded` (không JavaScript) → 303 tới /lien-he/da-nhan/ khi đúng; sai (kể cả lỗi đọc
 *   form) → trang form 422 giữ giá trị, lỗi cạnh ô, tóm tắt lỗi.
 * - Trường bẫy `website` có giá trị → 200 giả (form: 303), không lưu.
 * - LƯU TRƯỚC rồi mới gửi email (chạy nền); log chỉ ghi mã lỗi — không ghi dữ liệu khách.
 * - Không lưu IP thô; không trả dữ liệu khách trong phản hồi JSON.
 */
const DA_NHAN = "Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn.";
const TOI_DA_BYTE = 8 * 1024;
const TRUONG = ["soDienThoai", "loaiCongTrinh", "dienTich", "khiNaoCan", "trangGui", "website", "hoTen", "moTa", "sanPham", "soLuong", "moiTruong", "khuVuc", "emailKhach", "loaiSanPham"] as const;

async function hotline(): Promise<string> {
  try {
    const p = await getPayload({ config });
    return ((await p.findGlobal({ slug: "lien-he", depth: 0 })) as { hotline?: string }).hotline || "0968 240 789";
  } catch {
    return "0968 240 789";
  }
}

const maLoi = (err: unknown) => (err as { code?: string }).code ?? (err as Error)?.name ?? "LOI";
const quaLon = () => Object.assign(new Error("lớn"), { code: "QUA_LON" });

/** Đọc body tối đa `toiDa` byte: đếm trong lúc đọc, vượt ngưỡng thì hủy stream ngay (không đọc hết rồi mới từ chối). */
async function docCoGioiHan(request: Request, toiDa: number): Promise<string> {
  if (Number(request.headers.get("content-length") ?? 0) > toiDa) throw quaLon();
  const r = request.body?.getReader();
  if (!r) return "";
  const phan: Uint8Array[] = [];
  let tong = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    tong += value.byteLength;
    if (tong > toiDa) {
      await r.cancel().catch(() => undefined);
      throw quaLon();
    }
    phan.push(value);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(phan));
}

export async function POST(request: Request) {
  const kieu = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const laJson = kieu === "application/json";
  const laForm = !laJson; // trang lỗi HTML cho form trình duyệt (và loại lạ), JSON cho fetch
  const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  const html = (status: number, body: string) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  const daNhanForm = () => new Response(null, { status: 303, headers: { location: "/lien-he/da-nhan/", "cache-control": "no-store" } });

  let payload: Awaited<ReturnType<typeof getPayload>>;
  try {
    payload = await getPayload({ config });
  } catch (err) {
    console.error("[bao-gia] không kết nối được CMS:", maLoi(err));
    return laForm ? html(500, trangFormLoi({}, { soDienThoai: "Chưa gửi được. Vui lòng gọi 0968 240 789." }, "0968 240 789")) : json(500, { ok: false, loi: "Chưa gửi được. Vui lòng gọi 0968 240 789." });
  }

  // Rà 03/12 (phiếu 09): khi từ chối form trình duyệt (429/503) vẫn đọc lại chữ khách đã gõ để dựng lại form, không lưu gì.
  const nhapDeHien = async (): Promise<Record<string, string>> => {
    if (kieu !== "application/x-www-form-urlencoded") return {};
    try {
      const f = new URLSearchParams(await docCoGioiHan(request, TOI_DA_BYTE));
      const r: Record<string, string> = {};
      for (const k of TRUONG) {
        const ds = f.getAll(k);
        if (ds.length === 1 && k !== "website") r[k] = ds[0];
      }
      return r;
    } catch {
      return {};
    }
  };

  // 1) Giới hạn tần suất — trước khi đọc body (mọi lần gửi đều được tính, kể cả body lỗi).
  const ip = layIp(request.headers);
  let duocGui: boolean;
  try {
    duocGui = await choPhep(payload, ip);
  } catch (err) {
    // Không kiểm được hạn mức → không nhận (tránh mở cửa cho gửi ồ ạt khi DB chậm), chỉ dẫn khách gọi điện.
    console.error("[bao-gia] bộ đếm tần suất lỗi:", maLoi(err));
    const so = await hotline();
    const loi = `Chưa gửi được lúc này. Vui lòng thử lại sau ít phút hoặc gọi ${so}.`;
    return laForm ? html(503, trangFormLoi(await nhapDeHien(), { soDienThoai: loi }, so)) : json(503, { ok: false, loi });
  }
  if (!duocGui) {
    const so = await hotline();
    const loi = `Bạn gửi hơi nhanh, thử lại sau ít phút hoặc gọi ${so}.`;
    return laForm ? html(429, trangFormLoi(await nhapDeHien(), { soDienThoai: loi }, so)) : json(429, { ok: false, loi });
  }

  // 2) Chỉ hai media type được hỗ trợ.
  if (!laJson && kieu !== "application/x-www-form-urlencoded") {
    return json(415, { ok: false, loi: "Định dạng gửi lên không được hỗ trợ." });
  }

  // 3) Đọc body có giới hạn kích thước.
  let tho = "";
  try {
    tho = await docCoGioiHan(request, TOI_DA_BYTE);
  } catch (err) {
    if (maLoi(err) === "QUA_LON") return laForm ? html(413, trangFormLoi({}, { soDienThoai: "Dữ liệu gửi lên quá lớn." }, await hotline())) : json(413, { ok: false, loi: "Dữ liệu gửi lên quá lớn." });
    return laForm ? html(422, trangFormLoi({}, { soDienThoai: "Không đọc được dữ liệu gửi lên." }, await hotline())) : json(422, { ok: false, loi: { soDienThoai: "Không đọc được dữ liệu gửi lên." } });
  }

  // 4) Phân tích, giữ đúng kiểu.
  const nhap: Record<string, string> = {};
  const loiKieu: Record<string, string> = {};
  if (laForm) {
    const f = new URLSearchParams(tho);
    for (const k of TRUONG) {
      const ds = f.getAll(k);
      if (ds.length > 1) loiKieu[k] = "Dữ liệu không đúng kiểu.";
      else if (ds.length) nhap[k] = ds[0];
    }
  } else {
    let j: unknown;
    try {
      j = JSON.parse(tho);
    } catch {
      return json(422, { ok: false, loi: { soDienThoai: "Không đọc được dữ liệu gửi lên." } });
    }
    if (!j || typeof j !== "object" || Array.isArray(j)) return json(422, { ok: false, loi: { soDienThoai: "Không đọc được dữ liệu gửi lên." } });
    for (const k of TRUONG) {
      const v = (j as Record<string, unknown>)[k];
      if (v === undefined || v === null) continue;
      if (typeof v === "string") nhap[k] = v;
      else if (typeof v === "number" && (k === "dienTich" || k === "soLuong") && Number.isFinite(v)) nhap[k] = String(v);
      else loiKieu[k] = "Dữ liệu không đúng kiểu.";
    }
  }

  // Trường bẫy: bot điền → giả như thành công, không lưu.
  if ((nhap.website ?? "").trim()) return laForm ? daNhanForm() : json(200, { ok: true, thongBao: DA_NHAN });

  const kq = kiemBaoGia(nhap);
  if (!kq.ok || Object.keys(loiKieu).length) {
    const loi = { ...(kq.ok ? {} : kq.loi), ...loiKieu };
    return laForm ? html(422, trangFormLoi(nhap, loi, await hotline())) : json(422, { ok: false, loi });
  }

  try {
    const doc = await payload.create({
      collection: "yeu-cau-bao-gia",
      data: {
        ...kq.duLieu,
        loaiCongTrinh: kq.duLieu.loaiCongTrinh ? giaTriLuaChon(kq.duLieu.loaiCongTrinh) : null,
        khiNaoCan: kq.duLieu.khiNaoCan ? giaTriLuaChon(kq.duLieu.khiNaoCan) : null,
        moiTruong: kq.duLieu.moiTruong ? giaTriLuaChon(kq.duLieu.moiTruong) : null,
        thoiDiem: new Date().toISOString(),
        ipBam: bamIp(ip),
        trangThai: "moi",
        email: { daGui: false, lanThu: 0 },
      } as never,
      depth: 0,
      overrideAccess: true,
    });
    // Gửi ngay ở nền (không chờ): lỗi SMTP đã được ghi vào bản ghi để tác vụ quét gửi lại.
    void guiMot(payload, doc.id).catch(() => undefined);
  } catch (err) {
    console.error("[bao-gia] không lưu được:", maLoi(err)); // chỉ mã lỗi — thông điệp DB có thể chứa dữ liệu khách
    const so = await hotline();
    const loi = `Chưa gửi được. Vui lòng gọi ${so}.`;
    return laForm ? html(500, trangFormLoi(nhap, { soDienThoai: loi }, so)) : json(500, { ok: false, loi });
  }
  return laForm ? daNhanForm() : json(200, { ok: true, thongBao: DA_NHAN });
}
