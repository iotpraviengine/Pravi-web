import config from "@payload-config";
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getPayload } from "payload";

import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { absolute, siteUrl } from "@/lib/site";

/**
 * Sitemap (T082, FR-012): mọi trang đang sống mà khách đọc được (bản đã xuất bản, chưa vào thùng rác), URL chuẩn có "/" cuối,
 * KHÔNG còn hreflang en/zh của bản tháng 10. Nguồn: bảng `duong-dan` (đường dẫn sống của từng tài liệu) giao với tài liệu khách
 * đọc được (overrideAccess: false) — bản nháp, bản đã gỡ, URL đã 301/410 không vào sitemap. Đọc mỗi lần gọi (vài truy vấn,
 * bot gọi thưa), nên không có độ trễ làm mới.
 */
const LOAI = ["san-pham", "bai-viet", "nhom-san-pham", "chuyen-muc", "trang", "cong-trinh"] as const;
type Loai = (typeof LOAI)[number];

/** Trang cố định (không nằm trong bảng đường dẫn). Không gồm /tim-kiem/, /xem-truoc/, /lien-he/da-nhan/ (noindex). */
const CO_DINH = ["/", "/san-pham/", "/tin-tuc/", "/cong-trinh/", "/tai-nguyen/", "/lien-he/", "/bao-gia/", "/so-do-trang/"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const payload = await getPayload({ config });
  const congKhai = new Map<Loai, Map<string, string | undefined>>();
  await Promise.all(
    LOAI.map(async (loai) => {
      const r = await payload.find({ collection: loai, limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { updatedAt: true } as never });
      congKhai.set(loai, new Map((r.docs as unknown as { id: number | string; updatedAt?: string }[]).map((d) => [String(d.id), d.updatedAt])));
    }),
  );
  const dd = await payload.find({ collection: "duong-dan", limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { slug: true, loai: true, tro: true } });

  const ra = new Map<string, MetadataRoute.Sitemap[number]>();
  // Trang chủ có "/" như canonical (rà 03/12).
  for (const p of CO_DINH) ra.set(p, { url: p === "/" ? `${siteUrl}/` : absolute(p), changeFrequency: p === "/" ? "weekly" : "daily", priority: p === "/" ? 1 : 0.8 });
  for (const d of dd.docs as unknown as { slug: string; loai: string; tro: string }[]) {
    const bang = congKhai.get(d.loai as Loai);
    if (!bang?.has(String(d.tro))) continue; // loại không công khai (cổng thử) hoặc tài liệu khách không đọc được
    const p = duongDanChuan(d.slug);
    if (ra.has(p)) continue;
    const sua = bang.get(String(d.tro));
    ra.set(p, {
      // Chuẩn sitemap: URL phải mã hoá % (slug cũ có "²", "㎡", chữ Trung, "&") — mã hoá TỪNG đoạn (Codex P8 lượt 3).
      url: absolute(p.split("/").map(encodeURIComponent).join("/")),
      ...(sua ? { lastModified: sua } : {}),
      priority: d.loai === "nhom-san-pham" || d.loai === "chuyen-muc" ? 0.7 : d.loai === "san-pham" ? 0.6 : 0.5,
    });
  }
  return [...ra.values()];
}
