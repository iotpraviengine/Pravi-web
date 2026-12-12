import type { Metadata } from "next";

import { TrangTinTuc } from "@/components/mau-trang/TrangTinTuc";
import { laKhoaMucTin, MUC_TIN } from "@/lib/mucTin";
import { docSoTrang } from "@/lib/phanTrang";
import { siteUrl } from "@/lib/site";

/**
 * /tin-tuc/ (T069) — tuyến cố định kế nhiệm chuyên mục WordPress /tin-tuc/ (đã duyệt trong url-cu.csv). 12/12 (Mạnh): tin nổi bật
 * to + tin nhỏ quanh, chia mục Giải pháp · Hoạt động công ty · Triển lãm · Kiến thức sản phẩm · Khác (?muc=…), phân trang ?trang=.
 * Proxy trả 404 cho ?trang sai dạng hoặc vượt phạm vi tổng bài.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const trangSo = async (sp: Props["searchParams"]) => docSoTrang((await sp).trang) ?? 1;
const mucCua = async (sp: Props["searchParams"]) => {
  const m = (await sp).muc;
  return laKhoaMucTin(m) ? m : null;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [n, m] = await Promise.all([trangSo(searchParams), mucCua(searchParams)]);
  const ten = m ? `${MUC_TIN.find((x) => x.khoa === m)?.ten} – Tin tức` : "Tin tức";
  const q = new URLSearchParams();
  if (m) q.set("muc", m);
  if (n > 1) q.set("trang", String(n));
  const qs = q.toString();
  return {
    title: n > 1 ? `${ten} – trang ${n}` : ten,
    description: "Tin tức, kiến thức và dự án của SKV Lighting về màn hình LED, đèn sân khấu, bộ xử lý hình ảnh và thiết bị hiệu ứng.",
    alternates: { canonical: `${siteUrl}/tin-tuc/${qs ? `?${qs}` : ""}` },
    other: { "skv:id": "tuyen-co-dinh:tin-tuc" }, // định danh cho trình quét URL (kế nhiệm chuyen-muc:191)
  };
}

export const instant = false;

export default async function TinTuc({ searchParams }: Props) {
  const [trang, muc] = await Promise.all([trangSo(searchParams), mucCua(searchParams)]);
  return <TrangTinTuc trang={trang} muc={muc} />;
}
