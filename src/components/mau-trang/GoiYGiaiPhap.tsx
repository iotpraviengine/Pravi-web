import Link from "next/link";

import type { CayNhom } from "@/lib/cayNhom";

import g from "./goi-y-giai-phap.module.css";

/**
 * Lối tắt giải pháp trên /san-pham/ (người dùng 03/12, bản thu gọn): một dải liên kết chữ nhỏ phía trên hàng "Tất cả sản
 * phẩm · Sắp xếp", dẫn sang trang giải pháp (nhóm "ứng dụng"). Không đổi kết quả lọc, số đếm, sắp xếp hay phân trang.
 *
 * Ghép nhóm thiết bị → giải pháp theo dữ liệu thật: "Cấu hình điển hình" của trang giải pháp (src/lib/noi-dung-trang.json)
 * có nhắc loại thiết bị đó, hoặc sản phẩm của nhóm đã gắn vào trang giải pháp (rà 03/12, kèm góp ý Fable):
 * - Bộ xử lý: hội trường, phòng họp, sân khấu, sự kiện (đều có bộ xử lý / switcher).
 * - Linh kiện màn LED: card nhận có trong cấu hình hội trường, phòng họp, sân khấu, sự kiện; module trong quảng cáo.
 * - Đèn, hiệu ứng: sân khấu, sự kiện (moving head, haze) và đèn karaoke – KTV. Bỏ "Màn LED karaoke, bar" để không trùng nghĩa.
 * - Vật tư tiêu hao: chưa có giải pháp → ẩn dải.
 * Đang lọc (hãng, thông số…) mà không chọn nhóm → ẩn dải, không hỏi về màn LED khi khách đang xem máy khói.
 * Trang giải pháp chưa xuất bản (không có trong cây nhóm công khai) tự bỏ khỏi dải.
 */
type BoGoiY = { nhan: string; o: { slug: string; ten: string }[] };

const HT = { slug: "man-hinh-led-hoi-truong", ten: "Hội trường" };
const PH = { slug: "man-hinh-led-phong-hop", ten: "Phòng họp" };
const SK = { slug: "man-hinh-led-san-khau", ten: "Sân khấu" };
const SV = { slug: "man-hinh-led-su-kien", ten: "Sự kiện" };
const QC = { slug: "man-hinh-led-quang-cao", ten: "Quảng cáo" };
const KTV = { slug: "den-karaoke-ktv", ten: "Đèn karaoke – KTV" };

const NHAN_LED = "Tìm giải pháp màn hình LED:";
const NHAN_KHONG_GIAN = "Giải pháp theo không gian:";

const THEO_NHOM: Record<string, BoGoiY | null> = {
  "": { nhan: NHAN_LED, o: [HT, PH, SK, QC] },
  "bo-xu-ly-hinh-anh-va-dieu-khien": { nhan: NHAN_LED, o: [HT, PH, SK, SV] },
  "phu-kien-man-led": { nhan: NHAN_LED, o: [HT, PH, SK, SV, QC] },
  "den-san-khau": { nhan: NHAN_KHONG_GIAN, o: [SK, SV, KTV] },
  "thiet-bi-hieu-ung-san-khau": { nhan: NHAN_KHONG_GIAN, o: [SK, SV, KTV] },
  "thiet-bi-phu-tro": null,
};

export function GoiYGiaiPhap({
  cay,
  nhom,
  coLoc,
}: {
  cay: CayNhom;
  nhom: string | null;
  coLoc: boolean;
}) {
  if (coLoc && !nhom) return null;
  const congKhai = new Map([...cay.theoId.values()].map((n) => [n.slug, n]));
  // Nhóm đang chọn có thể là nhóm con: lấy nhóm gốc của nó.
  const nut = nhom ? congKhai.get(nhom) : undefined;
  if (nhom && !nut) return null;
  const goc = nut ? (cay.chuoiCha(nut.id)[0]?.slug ?? nut.slug) : "";
  const bo = THEO_NHOM[goc];
  if (!bo) return null;
  const o = bo.o.filter((x) => congKhai.get(x.slug)?.loaiNhom === "ung-dung");
  if (!o.length) return null;

  return (
    <nav className={g.dai} aria-labelledby="loi-tat-giai-phap">
      <span id="loi-tat-giai-phap" className={g.nhan}>
        {bo.nhan}
      </span>
      <ul className={g.ds}>
        {o.map((x) => (
          <li key={x.slug}>
            <Link className={g.lk} href={`/${x.slug}/`}>
              {x.ten}
              <span className={g.mui} aria-hidden="true">
                ↗
              </span>
            </Link>
            <span className={g.cham} aria-hidden="true">
              ·
            </span>
          </li>
        ))}
        <li>
          <Link className={g.lk} href="/giai-phap/">
            Xem thêm<span className="sr-only"> giải pháp</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
