import Link from "next/link";

import type { CayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";

import g from "./chon-theo-nhu-cau.module.css";
import { DaiCuonNgang } from "./DaiCuonNgang";

/**
 * Hub giải pháp gọn trên /san-pham/, dưới thanh Bộ lọc / Sắp xếp, ngay trên lưới: bốn không gian và lối xem thêm, không lặp nhóm thiết bị đã có ở bộ lọc.
 * Chỉ hiện ở trạng thái mặc định, trang 1. Trang chưa xuất bản tự bỏ khỏi danh sách.
 * Liên kết chuyển trang (không phải nút lọc). "Sân khấu–sự kiện" → /man-hinh-led-san-khau/ (còn trang riêng /man-hinh-led-su-kien/
 * cho sự kiện dựng tạm — vào qua "Xem thêm"). Đối chiếu 07/12: cả 4 trang công khai, trả 200.
 */
const LOI = [
  { ten: "Hội trường", slug: "man-hinh-led-hoi-truong" },
  { ten: "Phòng họp", slug: "man-hinh-led-phong-hop" },
  { ten: "Sân khấu–sự kiện", slug: "man-hinh-led-san-khau" },
  { ten: "Quảng cáo", slug: "man-hinh-led-quang-cao" },
];

export function ChonTheoNhuCau({ cay }: { cay: CayNhom }) {
  const coSlug = new Set([...cay.theoId.values()].map((n) => n.slug));
  const o = LOI.filter((x) => coSlug.has(x.slug));
  if (o.length < 3) return null;
  return (
    <nav className={g.dai} aria-labelledby="chon-theo-nhu-cau">
      <span id="chon-theo-nhu-cau" className={g.nhan}>
        Giải pháp:
      </span>
      <DaiCuonNgang className={g.ds}>
        {o.map((x) => (
          <li key={x.slug}>
            <Link className={g.lk} href={duongDanChuan(x.slug)} prefetch={false}>
              {x.ten}
            </Link>
          </li>
        ))}
        <li>
          <Link className={g.them} href="/giai-phap/" prefetch={false}>
            Xem thêm<span className="sr-only"> giải pháp</span>
            <span aria-hidden="true">→</span>
          </Link>
        </li>
      </DaiCuonNgang>
    </nav>
  );
}
