import Link from "next/link";

import { thuocNhom, type SpLoc } from "@/lib/boLocSanPham";
import type { CayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";

import c from "./chon-theo-nhu-cau.module.css";

/**
 * "Chọn thiết bị theo nhu cầu" ở đầu /san-pham/ (Mạnh chọn 03/12: một mục mới giúp khách đỡ chọn sai, là điểm chạm liên hệ;
 * duyệt PA A 05/12 — mẫu .scratch/chon-theo-nhu-cau/). Sáu lối vào theo việc khách cần, mỗi lối mở trang nhóm / giải pháp có sẵn.
 * Không ô gõ tự do. Số sản phẩm đếm từ dữ liệu bộ lọc (sản phẩm công khai), không ghi cứng; nhóm chưa xuất bản thì bỏ lối đó.
 * Chỉ hiện ở trạng thái mặc định (trang 1, chưa chọn nhóm/lọc) — khi đó thay dải "Tìm giải pháp màn hình LED".
 * 05/12 (Mạnh chê bản 6 ô viền "lạc với hub cũ", chọn PA A): trình bày như dải chữ gợi ý cũ — đặt trong cột kết quả, phía trên
 * hàng "Tất cả sản phẩm · Sắp xếp", chữ đậm + số xám, không khung/thẻ; bộ lọc và lưới sản phẩm vẫn là phần chính.
 */
type Loi = { can: string; slug: string; mo: (dem: (slug: string) => number | null) => string | null };

const sp = (n: number | null, don = "sản phẩm") => (n ? `${dinhDangSo(n)} ${don}` : null);
const noi = (...x: (string | null)[]) => x.filter(Boolean).join(" · ") || null;

const LOI: Loi[] = [
  { can: "Làm màn LED cho hội trường, phòng họp", slug: "man-hinh-led-hoi-truong", mo: () => "Giải pháp + sản phẩm gợi ý" },
  { can: "Màn LED cho sân khấu, sự kiện", slug: "man-hinh-led-san-khau", mo: () => "Giải pháp + sản phẩm gợi ý" },
  { can: "Bộ xử lý cho màn LED đang có", slug: "bo-xu-ly-hinh-anh", mo: (d) => noi(sp(d("bo-xu-ly-hinh-anh")), "lọc theo tải điểm ảnh, cổng ra") },
  { can: "Thay module, nguồn, card nhận", slug: "phu-kien-man-led", mo: (d) => sp(d("phu-kien-man-led"), "linh kiện màn LED") },
  { can: "Đèn cho sân khấu, sự kiện", slug: "den-san-khau", mo: (d) => noi(sp(d("den-san-khau")), "par, beam, logo, follow") },
  {
    can: "Khói, tuyết, lửa, pháo và vật tư",
    slug: "thiet-bi-hieu-ung-san-khau",
    mo: (d) => noi(sp(d("thiet-bi-hieu-ung-san-khau"), "thiết bị"), sp(d("thiet-bi-phu-tro"), "vật tư")),
  },
];

export function ChonTheoNhuCau({ cay, ds }: { cay: CayNhom; ds: SpLoc[] }) {
  const theoSlug = new Map([...cay.theoId.values()].map((n) => [n.slug, n]));
  const dem = (slug: string) => {
    const n = theoSlug.get(slug);
    return n ? ds.filter((x) => thuocNhom(x, cay, n.id)).length : null;
  };
  const o = LOI.filter((x) => theoSlug.has(x.slug));
  if (o.length < 3) return null;
  return (
    <nav className={c.dai} aria-labelledby="chon-theo-nhu-cau">
      <span id="chon-theo-nhu-cau" className={c.nhan}>
        Chọn theo nhu cầu:
      </span>
      <ul className={c.ds}>
        {o.map((x) => {
          const mo = x.mo(dem);
          return (
            <li key={x.slug}>
              <Link href={duongDanChuan(x.slug)} className={c.lk} prefetch={false}>
                {x.can}
              </Link>
              {mo ? <span className={c.so}>{mo}</span> : null}
            </li>
          );
        })}
      </ul>
      <p className={c.lienHe}>
        Chưa chắc chọn gì? <Link href="/bao-gia/?nguon=chon-theo-nhu-cau" prefetch={false}>
          Gửi nhu cầu để SKV tư vấn
        </Link>
      </p>
    </nav>
  );
}
