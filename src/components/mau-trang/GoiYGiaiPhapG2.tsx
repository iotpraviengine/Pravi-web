import Link from "next/link";

import type { CayNhom } from "@/lib/cayNhom";

/**
 * Dải "Giải pháp:" của /san-pham/ đúng markup mẫu g2-san-pham.html: `nav.gp-nhanh > span + a… + a.them-gp "Xem thêm →"`.
 * Ghép nhóm thiết bị → giải pháp theo dữ liệu thật (như GoiYGiaiPhap cũ, rà 03/12): bộ xử lý và linh kiện dẫn tới hội trường,
 * phòng họp, sân khấu…; đèn và hiệu ứng dẫn tới sân khấu, sự kiện, KTV; vật tư tiêu hao không có giải pháp thì ẩn dải. Trang
 * giải pháp chưa xuất bản (không có trong cây nhóm công khai) tự bỏ. Đang lọc (hãng, thông số…) mà chưa chọn nhóm → ẩn dải.
 */
type Muc = { slug: string; ten: string };
const HT: Muc = { slug: "man-hinh-led-hoi-truong", ten: "Hội trường" };
const PH: Muc = { slug: "man-hinh-led-phong-hop", ten: "Phòng họp" };
const SK: Muc = { slug: "man-hinh-led-san-khau", ten: "Sân khấu" };
const SV: Muc = { slug: "man-hinh-led-su-kien", ten: "Sự kiện" };
const QC: Muc = { slug: "man-hinh-led-quang-cao", ten: "Quảng cáo" };
const KTV: Muc = { slug: "den-karaoke-ktv", ten: "Đèn karaoke – KTV" };

const THEO_NHOM: Record<string, Muc[] | null> = {
  "": [HT, PH, SK, QC],
  "bo-xu-ly-hinh-anh-va-dieu-khien": [HT, PH, SK, SV],
  "phu-kien-man-led": [HT, PH, SK, SV, QC],
  "den-san-khau": [SK, SV, KTV],
  "thiet-bi-hieu-ung-san-khau": [SK, SV, KTV],
  "thiet-bi-phu-tro": null,
};

export function GoiYGiaiPhapG2({ cay, nhom, coLoc }: { cay: CayNhom; nhom: string | null; coLoc: boolean }) {
  if (coLoc && !nhom) return null;
  const congKhai = new Map([...cay.theoId.values()].map((n) => [n.slug, n]));
  const nut = nhom ? congKhai.get(nhom) : undefined;
  if (nhom && !nut) return null;
  const goc = nut ? (cay.chuoiCha(nut.id)[0]?.slug ?? nut.slug) : "";
  const ds = (THEO_NHOM[goc] ?? []).filter((x) => congKhai.get(x.slug)?.loaiNhom === "ung-dung");
  if (!ds.length) return null;
  return (
    <nav className="gp-nhanh" aria-label="Giải pháp">
      <span>Giải pháp:</span>
      {ds.map((x) => (
        <Link key={x.slug} href={`/${x.slug}/`}>
          {x.ten}
        </Link>
      ))}
      <Link className="them-gp" href="/giai-phap/">
        Xem thêm →
      </Link>
    </nav>
  );
}
