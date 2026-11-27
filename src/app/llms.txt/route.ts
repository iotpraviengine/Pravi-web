import config from "@payload-config";
import { connection } from "next/server";
import { getPayload } from "payload";

import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docCayNhom } from "@/lib/cayNhom";
import { docLienHe } from "@/lib/lienHe";
import { absolute } from "@/lib/site";

/**
 * /llms.txt (llmstxt.org, T082): bản tóm tắt cho trợ lý AI đọc trước khi trích web — SKV là ai, nhóm sản phẩm nào ở đâu, hãng
 * chính, cách liên hệ. Viết lại từ bản tháng 10 (`_bo/thang-10/src/app/llms.txt/`), bỏ i18n, đọc từ CMS (quyền khách).
 * Chỉ nêu điều có trong CMS — không thêm số liệu, chứng nhận chưa đưa giấy lên.
 */
export async function GET() {
  await connection();
  const payload = await getPayload({ config });
  const [lh, cay, hangR] = await Promise.all([
    docLienHe(),
    docCayNhom(payload),
    payload.find({ collection: "thuong-hieu", limit: 24, depth: 0, overrideAccess: false, sort: ["thuTu", "ten"], where: { hienTrangChu: { equals: true } }, select: { ten: true } }),
  ]);
  const link = (ten: string, duong: string, ghiChu?: string) => `- [${ten}](${absolute(duong)})${ghiChu ? `: ${ghiChu}` : ""}`;
  const nhom = cay.con(null).filter((n) => n.loaiNhom === "loai-thiet-bi");
  const hang = (hangR.docs as unknown as { ten: string }[]).map((h) => h.ten);

  const dong = [
    "# SKV Lighting",
    "",
    "> Cung cấp màn hình LED, bộ xử lý hình ảnh, linh kiện màn LED, đèn sân khấu và thiết bị hiệu ứng; tư vấn, lắp đặt cho hội trường, phòng họp, trường học, sân khấu, sự kiện tại Việt Nam.",
    "",
    `Liên hệ: hotline ${lh.hotline}${lh.email ? `, email ${lh.email}` : ""}${lh.vanPhong ? `. Văn phòng: ${lh.vanPhong}` : ""}.`,
    hang.length ? `Hãng chính: ${hang.join(", ")}.` : "",
    "",
    "## Sản phẩm",
    "",
    link("Tất cả sản phẩm", "/san-pham/", "chia theo loại thiết bị và theo hãng, có bộ lọc"),
    ...nhom.flatMap((n) => [
      link(n.ten, duongDanChuan(n.slug)),
      ...cay
        .con(n.id)
        .filter((c) => c.loaiNhom !== "khac")
        .map((c) => `  ${link(c.ten, duongDanChuan(c.slug))}`),
    ]),
    "",
    "## Trang chính",
    "",
    link("Yêu cầu báo giá", "/bao-gia/", "gửi nhu cầu, kỹ thuật SKV gọi lại"),
    link("Công trình", "/cong-trinh/", "các công trình SKV đã làm"),
    link("Tin tức và kiến thức", "/tin-tuc/"),
    link("Tài liệu kỹ thuật", "/tai-nguyen/"),
    link("Liên hệ", "/lien-he/"),
    "",
    "## Optional",
    "",
    link("Sitemap", "/sitemap.xml", "mọi trang đang có"),
    "",
  ].filter((x, i, a) => !(x === "" && a[i - 1] === ""));

  return new Response(dong.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
