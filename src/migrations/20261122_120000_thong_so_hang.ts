import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 22/11, người dùng: "tìm thêm thông số các sản phẩm còn lại". Thông số chép từ tài liệu/trang web CHÍNH HÃNG
 * (du-lieu/nguon/thong-so-hang: HUONG-DAN.md, ket-qua/*.json do agent chép, kiem.py máy kiểm). Chỉ những dòng qua máy kiểm
 * mới có ở đây: nguồn thuộc tên miền hãng đã duyệt, đoạn nguyên văn có trong tài liệu nguồn, mọi con số của giá trị có
 * trong nguyên văn. Mỗi URL nguồn thành một TaiLieu (urlHang, đúng hãng của sản phẩm); thông số của sản phẩm được thay
 * bằng các dòng "đã đối chiếu" trỏ về TaiLieu đó (dòng cũ từ WordPress chưa đối chiếu vẫn còn trong noiDungGoc).
 * Bỏ qua: sản phẩm không tìm thấy theo slug, bản nháp, trong thùng rác, hoặc đã có dòng đối chiếu (người đã soát).
 */
type Dong = { nhom?: string; ten: string; giaTri: string; donVi?: string; nguonUrl: string };
type Nguon = { url: string; ten?: string; tenBan?: string; loai?: string };
type Muc = { slug: string; ten: string; nguon: Nguon[]; thongSo: Dong[] };
type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? x.id : x);
const LOAI: Record<string, "datasheet" | "catalog" | "huong-dan"> = { datasheet: "datasheet", catalog: "catalog", "huong-dan": "huong-dan", "trang-san-pham": "datasheet" };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/thong-so-hang-20261122.json"), "utf8")) as Muc[];
  const tk = { sanPham: 0, dong: 0, taiLieuMoi: 0, boQua: 0 };
  const ctx = { nhapWordPress: true };
  for (const m of ds) {
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: m.slug } }, limit: 1, depth: 0, draft: true, req })).docs[0] as
      | { id: number | string; _status?: string; deletedAt?: string | null; thuongHieu?: Ref; thongSo?: { trangThai?: string }[] }
      | undefined;
    if (!sp || sp._status !== "published" || sp.deletedAt || (sp.thongSo ?? []).some((h) => h.trangThai === "da-doi-chieu")) {
      tk.boQua++;
      continue;
    }
    const hangId = idCua(sp.thuongHieu);
    if (!hangId) {
      tk.boQua++;
      continue;
    }
    // Tên miền nguồn phải nằm trong danh sách tên miền chính thức của hãng (kiểm khi hiển thị) — thêm đúng host cần dùng.
    const th = (await payload.findByID({ collection: "thuong-hieu", id: hangId, depth: 0, req })) as { tenMienHang?: { tenMien?: string }[] };
    const coSan = (th.tenMienHang ?? []).map((t) => (t.tenMien ?? "").toLowerCase()).filter(Boolean);
    const can = [...new Set(m.nguon.map((n) => new URL(n.url).hostname.toLowerCase()))].filter((h) => !coSan.some((t) => h === t || h.endsWith(`.${t}`)));
    if (can.length) {
      await payload.update({ collection: "thuong-hieu", id: hangId, data: { tenMienHang: [...coSan, ...can].map((tenMien) => ({ tenMien })) }, depth: 0, req, context: ctx });
    }
    const tlTheoUrl = new Map<string, number | string>();
    for (const n of m.nguon) {
      const co = (await payload.find({ collection: "tai-lieu", where: { and: [{ urlHang: { equals: n.url } }, { hang: { equals: hangId } }] }, limit: 1, depth: 0, req })).docs[0] as
        | { id: number | string; sanPham?: Ref[] }
        | undefined;
      if (co) {
        const ds2 = [...new Set([...(co.sanPham ?? []).map((x) => idCua(x)), sp.id].map(String))].map((x) => (Number.isNaN(Number(x)) ? x : Number(x)));
        await payload.update({ collection: "tai-lieu", id: co.id, data: { sanPham: ds2 as never }, depth: 0, req, context: ctx });
        tlTheoUrl.set(n.url, co.id);
      } else {
        const tl = await payload.create({
          collection: "tai-lieu",
          data: { ten: (n.ten || `${m.ten} — tài liệu hãng`).slice(0, 250), loai: LOAI[n.loai ?? "datasheet"] ?? "datasheet", hang: hangId, tenBan: n.tenBan || undefined, urlHang: n.url, sanPham: [sp.id] } as never,
          depth: 0,
          req,
          context: ctx,
        });
        tlTheoUrl.set(n.url, tl.id);
        tk.taiLieuMoi++;
      }
    }
    const thongSo = m.thongSo.map((d) => ({
      nhom: d.nhom || undefined,
      ten: d.ten,
      giaTri: d.giaTri,
      donVi: d.donVi || undefined,
      nguonTaiLieu: tlTheoUrl.get(d.nguonUrl),
      trangThai: "da-doi-chieu" as const,
    }));
    await payload.update({ collection: "san-pham", id: sp.id, data: { thongSo, _status: "published" } as never, depth: 0, req, context: ctx });
    tk.sanPham++;
    tk.dong += thongSo.length;
  }
  payload.logger.info(`thong_so_hang: ${JSON.stringify(tk)}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ tự động: thông số đã đối chiếu có thể đã được người sửa sau đó. Quay lui bằng bản sao lưu CSDL trước khi chạy.
}
