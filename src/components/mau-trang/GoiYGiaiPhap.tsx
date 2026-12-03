import Link from "next/link";

import type { CayNhom } from "@/lib/cayNhom";

import { KHONG_GIAN } from "./TrangGiaiPhapTong";
import g from "./goi-y-giai-phap.module.css";

/**
 * Gợi ý giải pháp trên /san-pham/ (người dùng 03/12): khối tư vấn nhỏ phía trên lưới sản phẩm, tách khỏi bộ lọc — ô dẫn sang
 * trang giải pháp (nhóm "ứng dụng"), không đổi kết quả lọc, số đếm hay URL lọc.
 *
 * Bảng ghép nhóm thiết bị → giải pháp lấy theo dữ liệu thật (rà 03/12): "Cấu hình điển hình" của từng trang giải pháp
 * (src/lib/noi-dung-trang.json) có nhắc loại thiết bị đó, hoặc sản phẩm của nhóm đã gắn vào trang giải pháp.
 * - Bộ xử lý: cấu hình hội trường, phòng họp, sân khấu, sự kiện đều có bộ xử lý / switcher.
 * - Linh kiện màn LED: quảng cáo (module LED, 4 sản phẩm gắn chung), sự kiện (module, card nhận dự phòng).
 * - Đèn, hiệu ứng: sân khấu, sự kiện, karaoke-bar (moving head, haze), đèn karaoke-KTV (6 đèn gắn chung).
 * - Vật tư tiêu hao: chưa có giải pháp phù hợp → không hiện khối.
 * Trang giải pháp chưa xuất bản (không có trong cây nhóm công khai) thì tự bỏ ô.
 */
type BoGoiY = { cauHoi: string; slug: string[] };

const MAN_LED: BoGoiY = { cauHoi: "Bạn đang chọn màn hình LED cho không gian nào?", slug: ["man-hinh-led-hoi-truong", "man-hinh-led-phong-hop", "man-hinh-led-san-khau", "man-hinh-led-quang-cao"] };

const THEO_NHOM: Record<string, BoGoiY | null> = {
  "": MAN_LED,
  "bo-xu-ly-hinh-anh-va-dieu-khien": { cauHoi: "Bạn cần bộ xử lý cho không gian nào?", slug: ["man-hinh-led-hoi-truong", "man-hinh-led-phong-hop", "man-hinh-led-san-khau", "man-hinh-led-su-kien"] },
  "phu-kien-man-led": { cauHoi: "Màn LED của bạn dùng cho không gian nào?", slug: ["man-hinh-led-quang-cao", "man-hinh-led-su-kien"] },
  "den-san-khau": { cauHoi: "Bạn đang chọn đèn cho không gian nào?", slug: ["man-hinh-led-san-khau", "man-hinh-led-su-kien", "man-hinh-led-karaoke-bar", "den-karaoke-ktv"] },
  "thiet-bi-hieu-ung-san-khau": { cauHoi: "Bạn đang chọn thiết bị hiệu ứng cho không gian nào?", slug: ["man-hinh-led-san-khau", "man-hinh-led-su-kien", "man-hinh-led-karaoke-bar", "den-karaoke-ktv"] },
  "thiet-bi-phu-tro": null,
};

// Hub theo môi trường (màn LED trong nhà / ngoài trời) không đặt ở đây: không trộn với ô không gian, và bộ lọc /san-pham/ không có
// nhóm "Màn hình LED" (sếp chốt 28/11) nên không có ngữ cảnh màn LED để hiện riêng.

export function GoiYGiaiPhap({ cay, nhom }: { cay: CayNhom; nhom: string | null }) {
  const congKhai = new Map([...cay.theoId.values()].map((n) => [n.slug, n]));
  // Nhóm đang chọn có thể là nhóm con: lấy nhóm gốc của nó.
  const nut = nhom ? congKhai.get(nhom) : undefined;
  const goc = nut ? (cay.chuoiCha(nut.id)[0]?.slug ?? nut.slug) : "";
  const bo = nhom && !nut ? null : THEO_NHOM[goc];
  if (!bo) return null;
  const o = bo.slug
    .filter((s) => congKhai.get(s)?.loaiNhom === "ung-dung")
    .map((s) => ({ href: `/${s}/`, ...KHONG_GIAN[`/${s}/`] }))
    .filter((x) => x.ten && x.anh);
  if (!o.length) return null;

  return (
    <section className={g.khoi} aria-labelledby="goi-y-giai-phap">
      <div className={g.dau}>
        <div>
          <h2 id="goi-y-giai-phap" className={g.cauHoi}>
            {bo.cauHoi}
          </h2>
          <p className={g.moTa}>Xem cấu hình tham khảo và cách lựa chọn theo nhu cầu.</p>
        </div>
        <Link className={g.tatCa} href="/giai-phap/">
          Xem tất cả giải pháp
        </Link>
      </div>
      <ul className={g.luoi} data-so={o.length}>
        {o.map((x) => (
          <li key={x.href}>
            <Link className={g.o} href={x.href}>
              <span className={g.anh} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/, đã nén webp */}
                <img src={x.anh} alt="" width={x.w} height={x.h} loading="lazy" decoding="async" style={x.viTri ? { objectPosition: x.viTri } : undefined} />
              </span>
              <span className={g.ten}>{x.ten}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
