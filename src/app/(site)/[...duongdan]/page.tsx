import config from "@payload-config";
import { notFound } from "next/navigation";
import { getPayload } from "payload";
import { Suspense } from "react";

/**
 * Tuyến bắt tất cả — bản THỬ cho cổng kỹ thuật T009 (đọc bộ `cong-thu`). T022 thay bằng bản tra bảng Đường dẫn.
 * Proxy đã quyết 404/410/301 trước khi tới đây (với cacheComponents, notFound() ở đây chỉ ra 200 + noindex).
 */
type Props = { params: Promise<{ duongdan: string[] }> };

async function NoiDung({ params }: Props) {
  const { duongdan } = await params;
  const slug = duongdan.map((s) => decodeURIComponent(s)).join("/").toLowerCase();
  const payload = await getPayload({ config });
  const kq = await payload.find({ collection: "cong-thu", where: { slug: { equals: slug } }, limit: 1, depth: 0 });
  const doc = kq.docs[0];
  if (!doc || doc.chuyenToi || doc.xoaHan) notFound();
  return (
    <main style={{ padding: "4rem 1rem", maxWidth: 720, margin: "0 auto" }}>
      <meta name="skv:id" content={`cong-thu:${doc.id}`} />
      <h1>{doc.tieuDe}</h1>
      <p>Trang thử cổng kỹ thuật — đường dẫn: /{slug}/</p>
    </main>
  );
}

export default function Trang(props: Props) {
  return (
    <Suspense fallback={null}>
      <NoiDung {...props} />
    </Suspense>
  );
}
