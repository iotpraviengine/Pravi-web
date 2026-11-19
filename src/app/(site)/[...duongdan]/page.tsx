import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { TrangNhomSanPham } from "@/components/mau-trang/TrangNhomSanPham";
import { TrangSanPham } from "@/components/mau-trang/TrangSanPham";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docHeaderTrang, HEADER_TRANG, layTrangDaXacThuc, type TrangDaTra } from "@/lib/layTrang";
import { moTaSeoSanPham } from "@/lib/sanPhamCongKhai";
import { siteUrl } from "@/lib/site";

/**
 * Tuyến bắt tất cả (T022). Proxy đã phân giải URL và XÁC THỰC trang sống, rồi gắn header `x-skv-trang` chứa mã phiên
 * bản đã xuất bản (bất biến). Trang và metadata dựng đúng phiên bản đó — không tra lại theo slug, nên một lần đổi slug
 * xảy ra giữa chừng không thể biến thành "không tìm thấy" với mã 200 (Codex lượt 4, mục 1).
 * Mẫu trang: sản phẩm (T043), nhóm sản phẩm (T044); bài viết và trang tĩnh thêm ở Phase 4–5 (T068).
 */
type Props = { params: Promise<{ duongdan: string[] }> };

async function layTrang(params: Props["params"]): Promise<TrangDaTra | null> {
  const { duongdan } = await params;
  // Next đã giải mã params; không giải mã lần hai (SKV-11).
  const slug = duongdan.join("/").normalize("NFC").toLowerCase();
  const xt = docHeaderTrang((await headers()).get(HEADER_TRANG));
  return xt ? layTrangDaXacThuc(xt, slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trang = await layTrang(params);
  if (!trang) return { robots: { index: false } };
  const d = trang.doc as Record<string, unknown> & { seo?: { tieuDe?: string | null; moTa?: string | null } | null };
  const tieuDe = String(d.seo?.tieuDe || d.tieuDe || d.ten || trang.slug);
  // Sản phẩm: mô tả không mang số liệu chưa đối chiếu (hiến pháp II). Nhóm: mô tả SEO hoặc mô tả nhóm.
  const moTa =
    trang.loai === "san-pham"
      ? moTaSeoSanPham(d as Parameters<typeof moTaSeoSanPham>[0])
      : trang.loai === "nhom-san-pham"
        ? String(d.seo?.moTa || d.moTa || "") || undefined
        : undefined;
  return {
    title: { absolute: d.seo?.tieuDe ? tieuDe : `${tieuDe} – SKV Lighting` },
    description: moTa,
    alternates: { canonical: siteUrl + duongDanChuan(trang.slug) },
    // Định danh cho trình quét: loai:wpId với tài liệu nhập từ WordPress, loai:payload-<id> với tài liệu tạo mới (SKV-21).
    other: { "skv:id": trang.doc.wpId ? `${trang.loai}:${trang.doc.wpId}` : `${trang.loai}:payload-${trang.doc.id}` },
  };
}

function MauTam({ trang }: { trang: TrangDaTra }) {
  return (
    <main style={{ padding: "4rem 1rem", maxWidth: 720, margin: "0 auto" }}>
      <h1>{String(trang.doc.tieuDe ?? trang.doc.ten ?? trang.slug)}</h1>
      <p>
        Trang {trang.loai} — đường dẫn {duongDanChuan(trang.slug)}
      </p>
    </main>
  );
}

async function NoiDung({ params }: Props) {
  const trang = await layTrang(params);
  if (!trang) notFound(); // chỉ khi thiếu header (không qua proxy) — proxy luôn gắn header cho trang sống
  switch (trang.loai) {
    case "san-pham":
      return <TrangSanPham doc={trang.doc} />;
    case "nhom-san-pham":
      return <TrangNhomSanPham doc={trang.doc} />;
    default:
      return <MauTam trang={trang} />;
  }
}

export default function Trang(props: Props) {
  return (
    <Suspense fallback={null}>
      <NoiDung {...props} />
    </Suspense>
  );
}
