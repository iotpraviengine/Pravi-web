/**
 * Nhập công trình (T066) từ `content/projects/*.md` (bản web tháng 10, 43 công trình) + chuyên mục dự án WordPress.
 * - Mỗi tệp trùng slug một bài dự án đã nhập → `baiViet` = bài đó (công trình KHÔNG có trang riêng, thẻ trỏ tới bài);
 *   `wpId` = id bài WordPress (định danh khi nhập lại). Không thấy bài → lỗi (mã thoát 1), không tự tạo trang riêng.
 * - Ảnh: cover + gallery của bản tháng 10 (public/images/projects) → Media trỏ đường dẫn đó.
 * - Bước điểm ảnh chỉ điền khi thẻ (P2, P2.5…) cũng có trong tiêu đề; diện tích, năm để trống → "Chờ sếp điền"
 *   (không suy đoán số liệu).
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import matter from "gray-matter";
import type { Payload } from "payload";

import { LOAI_KHONG_GIAN } from "../../src/collections/CongTrinh";
import { luuCoUrl, tenTepDuyNhat, type ThongKe } from "./sanPham";

type DauTep = { title?: string; date?: string; location?: string; solution?: string; tags?: string[]; cover?: string; gallery?: string[]; summary?: string };

async function mediaTheoDuong(payload: Payload, duong: string, alt: string): Promise<number | string> {
  const co = await payload.find({ collection: "media", where: { duongDanCu: { equals: duong } }, limit: 1, depth: 0, overrideAccess: true });
  if (co.docs[0]) return co.docs[0].id;
  const ten = path.posix.basename(duong);
  const duoi = ten.split(".").pop()?.toLowerCase();
  const mime = duoi === "webp" ? "image/webp" : duoi === "png" ? "image/png" : "image/jpeg";
  return (await payload.create({ collection: "media", data: { duongDanCu: duong, alt, altTuDong: true, filename: await tenTepDuyNhat(payload, duong), mimeType: mime } as never, depth: 0, overrideAccess: true })).id;
}

export async function nhapCongTrinh(payload: Payload, tk: ThongKe, ghiDe = false) {
  const thuMuc = path.resolve("content/projects");
  const loaiHopLe = new Set(LOAI_KHONG_GIAN.map((l) => l.value));
  for (const tep of readdirSync(thuMuc).filter((f) => f.endsWith(".md")).sort()) {
    const slug = tep.replace(/\.md$/, "");
    const { data } = matter(readFileSync(path.join(thuMuc, tep), "utf8")) as unknown as { data: DauTep };
    const bai = (await payload.find({ collection: "bai-viet", where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true, overrideAccess: true, select: { wpId: true } }))
      .docs[0] as unknown as { id: number; wpId?: number } | undefined;
    if (!bai?.wpId) {
      console.error(`  ✗ công trình ${slug}: không thấy bài dự án cùng slug`);
      tk["cong-trinh-loi-thieu-bai"] = (tk["cong-trinh-loi-thieu-bai"] ?? 0) + 1;
      continue;
    }
    const tieuDe = String(data.title ?? slug);
    const anhDuong = [...new Set([data.cover, ...(data.gallery ?? [])].filter((x): x is string => Boolean(x)))];
    const anh: (number | string)[] = [];
    for (const d of anhDuong) anh.push(await mediaTheoDuong(payload, d, tieuDe));
    const p = (data.tags ?? []).find((t) => /^P\d+(\.\d+)?$/i.test(String(t)) && new RegExp(`(^|[^0-9A-Za-z.])${String(t).replace(".", "\\.")}([^0-9]|$)`, "i").test(tieuDe));
    const ngay = data.date ? new Date(`${data.date}T00:00:00+07:00`) : null;
    const ban = {
      ten: tieuDe,
      diaDiem: data.location || undefined,
      loaiKhongGian: data.solution && loaiHopLe.has(data.solution) ? data.solution : undefined,
      ngay: ngay && !Number.isNaN(ngay.getTime()) ? ngay.toISOString() : undefined,
      buocDiemAnh: p ? String(p).toUpperCase() : undefined,
      tomTat: data.summary ? String(data.summary).replace(/\s+/g, " ").trim() : undefined,
      anh,
      baiViet: bai.id,
      wpId: bai.wpId,
      _status: "published",
    };
    if (data.solution && !loaiHopLe.has(data.solution)) tk["cong-trinh-loai-khong-gian-la"] = (tk["cong-trinh-loai-khong-gian-la"] ?? 0) + 1;
    // Đã có: số liệu công trình là của biên tập (sếp điền) — chỉ gắn lại bài khi đang trống; --ghi-de ghi lại toàn bộ.
    await luuCoUrl(payload, "cong-trinh", bai.wpId, ban, { ghiDe, tk, capNhat: (cu) => (!cu.baiViet ? { baiViet: bai.id } : null) });
    tk["cong-trinh"] = (tk["cong-trinh"] ?? 0) + 1;
  }
}
