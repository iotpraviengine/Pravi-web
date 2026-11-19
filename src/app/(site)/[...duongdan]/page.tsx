import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { layTrangTheoSlug, type TrangDaTra } from "@/lib/layTrang";
import { siteUrl } from "@/lib/site";

/**
 * Tuyến bắt tất cả (T022): tra bảng Đường dẫn rồi dựng mẫu theo `loai`.
 * Proxy đã quyết 404/410/301 trước khi tới đây; notFound() ở đây chỉ là chốt an toàn (với cacheComponents nó ra 200
 * + noindex — docs/cong-ky-thuat.md). Mẫu trang từng loại thêm ở Phase 3–5 (T043, T044, T068).
 */
type Props = { params: Promise<{ duongdan: string[] }> };

async function slugTu(params: Props["params"]) {
  const { duongdan } = await params;
  // Next đã giải mã params; không giải mã lần hai (SKV-11: slug chứa % sẽ ném URIError).
  return duongdan.join("/").normalize("NFC").toLowerCase();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = await slugTu(params);
  const trang = await layTrangTheoSlug(slug);
  if (!trang) return { robots: { index: false } };
  const tieuDe = String(trang.doc.tieuDe ?? trang.doc.ten ?? slug);
  return {
    title: tieuDe,
    alternates: { canonical: siteUrl + duongDanChuan(slug) },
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
  const slug = await slugTu(params);
  const trang = await layTrangTheoSlug(slug);
  if (!trang) notFound();
  switch (trang.loai) {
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
