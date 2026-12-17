/* eslint-disable @next/next/no-html-link-for-pages -- liên kết nội bộ dùng thẻ a thường (không prefetch), như phần còn lại của khung hub */
import { BannerTrang } from "@/components/BannerTrang";
import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docDieuHuong, mucCuaTrang } from "@/lib/dieuHuong";
import { absolute } from "@/lib/site";

import type { CSSProperties } from "react";

import { KhoiBanner, KhungHub, LienHeGon, Mui } from "@/components/khung-hub/KhungHub";
import { TheGiaiPhap } from "@/components/khung-hub/TheKhung";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { layCongTrinhCoAnh } from "@/components/khung-hub/TheCongTrinh";

/**
 * /giai-phap/ theo mẫu g2-giai-phap.html (12/12, Mạnh: "giống hệt 8093"): khối đầu "Giải pháp theo không gian", lưới thẻ không gian
 * (ảnh 4:3, logo + dải "SKV Group · Giải pháp" + câu ngắn, tên dưới ảnh) cùng hai ô liên kết cuối lưới, rồi khối Zalo cuối trang.
 * Mẫu không có "Công trình SKV đã bàn giao" và "Tư vấn và hướng dẫn" nên đã bỏ khỏi trang (bài tư vấn vẫn vào được qua tìm kiếm,
 * chuyên mục và liên kết trong trang không gian).
 * Ảnh: ảnh công trình / sân khấu SKV trong public/images. Tên bài chỉ chuẩn hóa khi hiển thị (xem tieuDeGon).
 */

/** Tên ngắn, phạm vi (phân biệt nhóm gần nhau, vd Sân khấu ↔ Sự kiện), ảnh — theo đường dẫn trang nhóm. */
export const KHONG_GIAN: Record<string, { ten: string; phamVi: string; cau: string; anh: string; w: number; h: number; viTri?: string }> = {
  "/man-hinh-led-hoi-truong/": { cau: "Rõ nét đến tận hàng ghế cuối.", ten: "Hội trường", phamVi: "Phòng lễ, hội nghị nhiều hàng ghế", anh: "/images/solutions/hoi-truong.webp", w: 800, h: 600 },
  "/man-hinh-led-phong-hop/": { cau: "Mọi chi tiết đều hiện rõ.", ten: "Phòng họp", phamVi: "Họp nội bộ, họp trực tuyến", anh: "/images/solutions/phong-hop.webp", w: 800, h: 600 },
  "/giai-phap-man-hinh-led-truong-hoc/": { cau: "Truyền thông rõ ràng, bền bỉ mỗi ngày.", ten: "Trường học", phamVi: "Hội trường, sân trường, lớp học", anh: "/trang-chu/khong-gian-g2/truong-hoc.webp", w: 800, h: 600 },
  "/man-hinh-led-san-khau/": {
    cau: "Ánh sáng làm nên khoảnh khắc.",
    ten: "Sân khấu",
    phamVi: "Sân khấu biểu diễn lắp cố định",
    anh: "/images/projects/skv-lighting-cung-cap-lap-dat-man-hinh-led-va-den-san-khau-tai-trung-tam-van-hoa-tinh-dien-bien/0.webp",
    w: 1400,
    h: 788,
  },
  "/man-hinh-led-su-kien/": { cau: "Dựng nhanh, tháo gọn sau mỗi chương trình.", ten: "Sự kiện", phamVi: "Triển lãm, lễ ra mắt dựng tạm rồi tháo", anh: "/images/solutions/san-khau-su-kien.webp", w: 800, h: 534, viTri: "50% 40%" },
  "/man-hinh-led-quang-cao/": { cau: "Sáng rõ giữa ban ngày.", ten: "Quảng cáo", phamVi: "Biển quảng cáo trong nhà và ngoài trời", anh: "/images/solutions/quang-cao-ngoai-troi-3.webp", w: 809, h: 609 },
  "/man-hinh-led-karaoke-bar/": { cau: "Hình và nhạc cùng nhịp mỗi đêm.", ten: "Karaoke, bar", phamVi: "Màn LED phòng hát, sân khấu DJ", anh: "/images/solutions/bar-karaoke-3.webp", w: 512, h: 341 },
  // 3 trang giải pháp mới 09/12 (src/migrations/20261209_100000_giai_phap_khong_gian_moi.ts).
  "/man-hinh-led-truong-hoc/": { cau: "Truyền thông rõ ràng, bền bỉ mỗi ngày.", ten: "Trường học", phamVi: "Hội trường, sân trường, giảng đường", anh: "/trang-chu/khong-gian-g2/truong-hoc.webp", w: 800, h: 600 },
  "/man-hinh-led-the-thao-cong-cong/": { cau: "Thông tin đến đúng người, đúng lúc.", ten: "Thể thao, công cộng", phamVi: "Nhà thi đấu, sân vận động, bến xe", anh: "/images/solutions/the-thao-cong-cong.webp", w: 800, h: 450 },
  "/man-hinh-led-nha-hang-tiec-cuoi/": { cau: "Mỗi khoảnh khắc đều đáng nhớ.", ten: "Nhà hàng, tiệc cưới", phamVi: "Sảnh tiệc cưới, sân khấu nhà hàng", anh: "/trang-chu/khong-gian-g2/nha-hang.webp", w: 800, h: 450 },
  "/den-karaoke-ktv/": { cau: "Đổi màu theo từng bài hát.", ten: "Đèn karaoke – KTV", phamVi: "Đèn đổi màu, laser cho phòng hát", anh: "/images/solutions/bar-karaoke.webp", w: 800, h: 1067, viTri: "50% 30%" },
};

/** Tên bài: bỏ nhãn đầu "[Tư vấn]", câu viết hoa từng từ → viết hoa chữ đầu (giữ từ viết tắt), "Led" → "LED". */
export function tieuDeGon(t: string): string {
  let s = t.replace(/^\s*\[[^\]]{1,20}\]\s*/, "").trim();
  const tu = s.split(/(\s+)/);
  const chu = tu.filter((w) => /\p{L}/u.test(w));
  const hoaDau = (w: string) => /^\p{Lu}\p{Ll}+$/u.test(w);
  if (chu.length > 2 && chu.slice(1).filter(hoaDau).length >= Math.ceil((chu.length - 1) * 0.6)) {
    let dau = true;
    s = tu
      .map((w) => {
        if (!/\p{L}/u.test(w)) return w;
        const giu = dau || !hoaDau(w);
        dau = false;
        return giu ? w : w.toLocaleLowerCase("vi");
      })
      .join("");
  }
  // Sau dấu gạch nối hai vế ("Tòa nhà - Cao ốc"): vế sau viết thường chữ đầu (từ viết tắt như LED, SKV giữ nguyên).
  s = s.replace(/([-–]\s+)(\p{Lu})(\p{Ll})/gu, (_m, a: string, b: string, c: string) => a + b.toLocaleLowerCase("vi") + c);
  return s.replace(/\bLed\b/g, "LED").replace(/\bled\b/g, "LED");
}

export async function TrangGiaiPhapTong({ doc }: { doc: Record<string, unknown> }) {
  const c = doc as unknown as { id: number | string; ten: string; slug: string };
  const goc = duongDanChuan(c.slug);
  const [dh, ct] = await Promise.all([docDieuHuong(), layCongTrinhCoAnh(1)]);
  const muc = mucCuaTrang(dh, goc);
  const kg = (muc?.con ?? []).map((x) => ({ href: x.href, ...(KHONG_GIAN[x.href] ?? { ten: x.nhan, phamVi: "", cau: "", anh: "", w: 4, h: 3 }) }));
  const url = absolute(goc);
  return (
    <KhungHub>
      {/* Banner moi (chốt 05/12) — Mạnh 12/12: giữ banner moi khi đưa GUDRIX 2 lên. */}
      <KhoiBanner>
        <BannerTrang loai="giai-phap" />
      </KhoiBanner>
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#giai-phap`,
            name: "Giải pháp",
            url,
            mainEntity: { "@type": "ItemList", numberOfItems: kg.length, itemListElement: kg.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.ten, url: absolute(x.href) })) },
          },
        ]}
      />

      <section className="khoi sang" aria-labelledby="kg" data-trong="">
        <div className="dau-muc" data-hien="">
          <div>
            <p className="nhan">{kg.length} không gian</p>
            <h2 id="kg">Bạn cần màn LED cho không gian nào?</h2>
          </div>
        </div>
        <div className="luoi-the">
          {kg.map((x, i) => (
            <TheGiaiPhap
              key={x.href}
              i={i}
              href={x.href}
              ten={x.ten}
              moTa={x.phamVi}
              anh={
                x.anh ? (
                  // T087 (08/12): ô rộng ≤ 46vw (điện thoại) / ~280 px (máy tính) — cỡ 600 px đủ nét ở màn 3x.
                  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/
                  <img
                    src={x.anh}
                    srcSet={x.w > 600 ? `${x.anh.replace(/\.webp$/, "-600.webp")} 600w, ${x.anh} ${x.w}w` : undefined}
                    sizes={x.w > 600 ? "(max-width: 680px) 46vw, 360px" : undefined}
                    alt={`Màn hình LED ${x.ten.toLocaleLowerCase("vi")}`}
                    width={x.w}
                    height={x.h}
                    loading={i < 3 ? undefined : "lazy"}
                    decoding="async"
                  />
                ) : null
              }
            />
          ))}
          <div className="dai-them" data-hien="" style={{ "--i": 1 } as CSSProperties}>
            <a href="/lien-he/">
              <span>
                <b>Chưa thấy không gian của bạn?</b>
                <small>Gửi mặt bằng, kỹ thuật SKV đề xuất cấu hình theo không gian thật.</small>
              </span>
              <Mui />
            </a>
            <a href="/cong-trinh/">
              <span>
                <b>Xem {dinhDangSo(ct.tong)} dự án đã làm</b>
                <small>Lọc theo không gian, xem ảnh tại công trình.</small>
              </span>
              <Mui />
            </a>
          </div>
        </div>
      </section>

      <LienHeGon
        tieuDe="Gửi mặt bằng, SKV đề xuất cấu hình"
        dan="Kỹ thuật SKV tính màn, bộ xử lý, đèn phù hợp với không gian và ngân sách của bạn."
        ds={["Kích thước vị trí lắp, ảnh mặt bằng", "Loại không gian, khoảng cách người xem", "Ngân sách dự kiến"]}
        nut="Gửi mặt bằng cho SKV"
      />
    </KhungHub>
  );
}
