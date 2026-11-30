import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh): "thông số thì cứ lấy thông số của skv sang là được rồi". Sản phẩm chưa có dòng thông số công khai nào được
 * điền bảng thông số chép từ trang sản phẩm của chính nó trên skv.lighting (du-lieu/thong-so-web-skv-20261130.json, tách từ
 * bảng HTML ngày 30/11). Mỗi dòng "đã đối chiếu", nguonUrl = trang skv.lighting đó (kiemNguon chấp nhận tên miền này) —
 * lọc nguonUrl chứa "skv.lighting" để rà lại theo tài liệu hãng sau. Bỏ qua: không tìm thấy slug, bản nháp, thùng rác, hoặc
 * đã có dòng đối chiếu (người đã soát / đã có thông số hãng). Chạy lại an toàn.
 */
type Muc = { slug: string; ten: string; nguonUrl: string; thongSo: { ten: string; giaTri: string }[] };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/thong-so-web-skv-20261130.json"), "utf8")) as Muc[];
  const tk = { sanPham: 0, dong: 0, boQua: 0 };
  for (const m of ds) {
    const sp = (await payload.find({ collection: "san-pham", where: { slug: { equals: m.slug } }, limit: 1, depth: 0, draft: true, req, overrideAccess: true })).docs[0] as
      | { id: number | string; _status?: string; deletedAt?: string | null; thongSo?: { trangThai?: string }[] }
      | undefined;
    if (!sp || sp._status !== "published" || sp.deletedAt || (sp.thongSo ?? []).some((h) => h.trangThai === "da-doi-chieu")) {
      tk.boQua++;
      continue;
    }
    const thongSo = m.thongSo.map((d) => ({ ten: d.ten, giaTri: d.giaTri, nguonUrl: m.nguonUrl, trangThai: "da-doi-chieu" as const }));
    await payload.update({ collection: "san-pham", id: sp.id, data: { thongSo, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    tk.sanPham++;
    tk.dong += thongSo.length;
  }
  payload.logger.info(`thong_so_web_skv: ${JSON.stringify(tk)}`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ tự động: quay lui bằng bản sao lưu CSDL trước khi chạy.
}
