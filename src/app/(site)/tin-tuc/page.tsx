import type { Metadata } from "next";

import { layPayload } from "@/components/mau-trang/chung";
import { DanhSachBai } from "@/components/mau-trang/TrangChuyenMuc";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docSoTrang } from "@/lib/phanTrang";
import { siteUrl } from "@/lib/site";

/**
 * /tin-tuc/ (T069) — tuyến cố định kế nhiệm chuyên mục WordPress /tin-tuc/ (đã duyệt trong url-cu.csv): mọi bài đã xuất
 * bản, mới nhất trước, phân trang ?trang= bằng liên kết thường. Proxy trả 404 cho ?trang sai dạng hoặc vượt phạm vi.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const trangSo = async (sp: Props["searchParams"]) => docSoTrang((await sp).trang) ?? 1;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const n = await trangSo(searchParams);
  return {
    title: n > 1 ? `Tin tức – trang ${n}` : "Tin tức",
    description: "Tin tức, kiến thức và dự án của SKV Lighting về màn hình LED, đèn sân khấu, bộ xử lý hình ảnh và thiết bị hiệu ứng.",
    alternates: { canonical: `${siteUrl}/tin-tuc/${n > 1 ? `?trang=${n}` : ""}` },
    other: { "skv:id": "tuyen-co-dinh:tin-tuc" }, // định danh cho trình quét URL (kế nhiệm chuyen-muc:191)
  };
}

export const instant = false;

export default async function TinTuc({ searchParams }: Props) {
  const trang = await trangSo(searchParams);
  const payload = await layPayload();
  const cm = (await payload.find({ collection: "chuyen-muc", limit: 20, depth: 0, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true } })).docs as unknown as {
    id: number | string;
    ten: string;
    slug: string;
  }[];
  return (
    <>
      {cm.length ? (
        <nav className="container" aria-label="Chuyên mục" style={{ paddingTop: 24 }}>
          <ul style={{ display: "flex", flexWrap: "wrap", gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
            {cm.map((c) => (
              <li key={c.id}>
                <a className="btn btn--ghost" href={duongDanChuan(c.slug)} style={{ minHeight: 44 }}>
                  {c.ten}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <DanhSachBai tieuDe="Tin tức" goc="/tin-tuc/" trang={trang} />
    </>
  );
}
