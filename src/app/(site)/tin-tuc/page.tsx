import type { Metadata } from "next";

import { DanhSachBai } from "@/components/mau-trang/TrangChuyenMuc";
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
  return (
    <DanhSachBai tieuDe="Tin tức SKV" moTa="Triển lãm, thương hiệu SKV phân phối, hàng mới về, hoạt động công ty và bài kiến thức." goc="/tin-tuc/" trang={trang} banner />
  );
}
