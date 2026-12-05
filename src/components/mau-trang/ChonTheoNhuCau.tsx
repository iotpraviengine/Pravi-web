import Link from "next/link";

import type { CayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";

import g from "./goi-y-giai-phap.module.css";

/**
 * "Chọn theo nhu cầu" ở /san-pham/ (Mạnh chọn 03/12: lối vào theo việc khách cần, giúp đỡ chọn sai). 05/12, sau hai vòng góp ý
 * ("ban đầu chỗ này chỉ có mấy cái hub nhỏ, dài khoảng 1 dòng, gọn lắm"): MỘT dòng liên kết chữ ngắn, cùng kiểu dải gợi ý giải
 * pháp cũ (goi-y-giai-phap.module.css) — không số đếm, không mô tả, không khung. Đặt trong cột kết quả, trên hàng "Tất cả sản phẩm
 * · Sắp xếp"; chỉ ở trạng thái mặc định (trang 1, chưa chọn nhóm/lọc), khi đó thay dải "Tìm giải pháp màn hình LED".
 * Mỗi lối mở trang giải pháp / nhóm có sẵn; nhóm chưa xuất bản thì bỏ lối đó.
 */
const LOI = [
  { ten: "Hội trường, phòng họp", slug: "man-hinh-led-hoi-truong" },
  { ten: "Sân khấu, sự kiện", slug: "man-hinh-led-san-khau" },
  { ten: "Bộ xử lý hình ảnh", slug: "bo-xu-ly-hinh-anh" },
  { ten: "Linh kiện màn LED", slug: "phu-kien-man-led" },
  { ten: "Đèn sân khấu", slug: "den-san-khau" },
  { ten: "Khói, tuyết, lửa, pháo", slug: "thiet-bi-hieu-ung-san-khau" },
];

export function ChonTheoNhuCau({ cay }: { cay: CayNhom }) {
  const coSlug = new Set([...cay.theoId.values()].map((n) => n.slug));
  const o = LOI.filter((x) => coSlug.has(x.slug));
  if (o.length < 3) return null;
  return (
    <nav className={g.dai} aria-labelledby="chon-theo-nhu-cau">
      <span id="chon-theo-nhu-cau" className={g.nhan}>
        Chọn theo nhu cầu:
      </span>
      <ul className={g.ds}>
        {o.map((x, i) => (
          <li key={x.slug}>
            <Link className={g.lk} href={duongDanChuan(x.slug)} prefetch={false}>
              {x.ten}
            </Link>
            {i < o.length - 1 ? (
              <span className={g.cham} aria-hidden="true">
                ·
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}
