import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeOperationHook } from "payload";

import { laAiBienTap } from "../access/quyen";

/**
 * Giới hạn tài khoản "AI biên tập" (21/11): AI chỉ SOẠN NHÁP, người thật xem lại rồi xuất bản. Chặn ở máy chủ — AI gửi gì
 * vượt quyền cũng bị từ chối, không phụ thuộc AI có tự giác hay không. Gắn vào các bộ AI được ghi (sản phẩm, nhóm, bài viết).
 *
 * - Chỉ lưu bản nháp (`?draft=true`); không xuất bản / hạ xuất bản / autosave / khôi phục phiên bản; không thùng rác, khôi
 *   phục, đề nghị gỡ, chọn cách gỡ.
 * - Không ghi phần xác minh (nguyên tắc mục B): nhóm Xác minh, tình trạng bán, model thay thế, kỹ thuật duyệt, câu hỏi đáp đã
 *   xác minh, hàng thông số "đã đối chiếu", và không đổi cờ "Văn chưa duyệt" đang bật.
 * - Gửi lại nguyên bản ghi (đọc rồi lưu) không bị chặn: chỉ từ chối THAY ĐỔI thật so với bản gốc (Codex A-05).
 */

const loi = (chu: string) => new APIError(`Tài khoản AI biên tập: ${chu}`, 403, null, true);

/** Chuẩn hóa để so: bỏ null/rỗng, sắp khóa, quan hệ đã populate → id. */
function chuanHoa(v: unknown): unknown {
  if (v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length)) return undefined;
  if (Array.isArray(v)) return v.map(chuanHoa);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("id" in o && ("updatedAt" in o || "createdAt" in o)) return o.id; // tài liệu quan hệ đã populate
    const ra: Record<string, unknown> = {};
    for (const k of Object.keys(o).sort()) {
      const x = chuanHoa(o[k]);
      if (x !== undefined) ra[k] = x;
    }
    return Object.keys(ra).length ? ra : undefined;
  }
  return v;
}
const giong = (a: unknown, b: unknown) => JSON.stringify(chuanHoa(a) ?? null) === JSON.stringify(chuanHoa(b) ?? null);
const rong = (v: unknown) => chuanHoa(v) === undefined;

/** Trường chỉ người thật được đổi (so với bản gốc). `cachGo` mặc định "gop" nên so sau khi điền mặc định. */
const TRUONG_KHOA = ["xacMinh", "trangThai", "thayThe", "kyThuatDuyet", "suonDaAp", "maSuon", "deNghiGo", "dichKhiGo", "cachGo"] as const;
const macDinh = (k: string, v: unknown) => (k === "cachGo" ? (v ?? "gop") : k === "trangThai" ? (v ?? "chua-xac-minh") : v);

export const aiChiSoanNhap: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (!laAiBienTap(req)) return args;
  // Khôi phục phiên bản dùng quyền "sửa" nhưng có thể đưa một bản đã xuất bản trở lại trang sống → AI không được làm.
  if (operation === "restoreVersion") throw loi("không được khôi phục phiên bản.");
  if (operation !== "create" && operation !== "update" && operation !== "updateByID") return args;
  const a = args as { draft?: boolean; autosave?: boolean; publishSpecificLocale?: unknown; unpublishAllLocales?: unknown; publishAllLocales?: unknown; data?: Record<string, unknown> };
  const d = a.data ?? {};
  if (!a.draft) throw loi("chỉ được lưu bản nháp (gửi kèm ?draft=true). Người thật xem lại rồi xuất bản.");
  // Codex A-01: các cờ xuất bản / hạ xuất bản / autosave có thể ghi đè phiên bản đang phục vụ trang công khai.
  if (a.autosave || a.publishSpecificLocale || a.unpublishAllLocales || a.publishAllLocales) throw loi("không được xuất bản, hạ xuất bản hay tự lưu.");
  if (d._status === "published") throw loi("không được xuất bản.");
  if (d.deletedAt) throw loi("không được đưa vào thùng rác.");
  return args;
};

type Hang = Record<string, unknown> & { id?: string };
const hoiDaXacMinh = (h: Hang) => Boolean(h.daXacMinh || h.nguoiXacMinh || h.ngayXacMinh);
const soDaDoiChieu = (h: Hang) => h.trangThai === "da-doi-chieu";

/**
 * Hàng được bảo vệ (FAQ đã xác minh, thông số đã đối chiếu): mọi hàng bảo vệ của bản gốc phải còn đúng một lần, giữ nguyên;
 * hàng mới hoặc hàng thường không được mang dấu bảo vệ (Codex A-02: xóa hàng hay bỏ dấu cũng là sửa).
 */
function kiemHang(ten: string, moi: unknown, cu: unknown, baoVe: (h: Hang) => boolean, chu: string) {
  if (moi === undefined) return; // không gửi mảng này → Payload giữ nguyên
  const dsMoi = (Array.isArray(moi) ? moi : []) as Hang[];
  const dsCu = (Array.isArray(cu) ? cu : []) as Hang[];
  for (const c of dsCu.filter(baoVe)) {
    const trung = dsMoi.filter((h) => h.id === c.id);
    if (trung.length !== 1 || !giong(trung[0], c)) throw loi(`không được xóa, bỏ dấu hay sửa ${chu} (${ten}).`);
  }
  const idBaoVe = new Set(dsCu.filter(baoVe).map((c) => c.id));
  for (const h of dsMoi) if (baoVe(h) && !idBaoVe.has(h.id)) throw loi(`không được đánh dấu ${chu} (${ten}).`);
}

export const aiKhongXacMinh: CollectionBeforeChangeHook = ({ data, originalDoc, operation, req }) => {
  if (!laAiBienTap(req)) return data;
  const goc = (originalDoc ?? {}) as Record<string, unknown>;

  for (const k of TRUONG_KHOA) {
    if (!(k in data)) continue;
    // Tạo mới: chỉ chấp nhận để trống hoặc đúng giá trị mặc định. Sửa: phải giữ nguyên như bản gốc.
    const ok =
      operation === "create"
        ? rong(data[k]) || giong(macDinh(k, data[k]), macDinh(k, undefined)) || (k === "suonDaAp" && !data[k])
        : giong(macDinh(k, data[k]), macDinh(k, goc[k]));
    if (!ok) throw loi(`không được ghi "${k}" — phần này do sales/kỹ thuật/quản trị viên xác nhận hoặc duyệt.`);
    // Tương đương ≠ giống hệt (ví dụ null ~ "chua-xac-minh"): luôn lưu đúng giá trị gốc / mặc định, không để null lọt xuống.
    data[k] = operation === "create" ? macDinh(k, rong(data[k]) ? undefined : data[k]) : goc[k];
  }

  // Khôi phục từ thùng rác = gửi deletedAt rỗng cho bản đang ở thùng rác.
  if (operation === "update" && goc.deletedAt && "deletedAt" in data && !data.deletedAt) throw loi("không được khôi phục từ thùng rác.");

  // Codex A-03: cờ "Văn chưa duyệt" đang bật thì AI không đổi được (false, null… đều là duyệt).
  if (operation === "update" && goc.canDuyetVan !== false && "canDuyetVan" in data && data.canDuyetVan !== true) throw loi('không được bỏ cờ "Văn chưa duyệt".');

  kiemHang("hoiDap", data.hoiDap, goc.hoiDap, hoiDaXacMinh, "câu hỏi đáp đã xác minh");
  kiemHang("thongSo", data.thongSo, goc.thongSo, soDaDoiChieu, 'hàng thông số "đã đối chiếu"');
  return data;
};

/** Codex A-04: AI tải ảnh lên được nhưng không tạo Media nằm sẵn trong thùng rác. */
export const aiTaoMedia: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (!laAiBienTap(req) || operation !== "create") return args;
  if ((args as { data?: Record<string, unknown> }).data?.deletedAt) throw loi("không được tạo tệp trong thùng rác.");
  return args;
};
