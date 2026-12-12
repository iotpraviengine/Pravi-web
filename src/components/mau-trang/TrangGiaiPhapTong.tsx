import Link from "next/link";

import { AnhWp, KHUNG_THE, NGUONG_THE } from "@/components/AnhWp";
import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docDieuHuong, mucCuaTrang } from "@/lib/dieuHuong";
import { absolute } from "@/lib/site";

import { layBaiCongKhai, ngayVN, type AnhCongKhai, type TheBai } from "./chung";
import { BannerTrang } from "@/components/BannerTrang";
import { kh, KhoiBanner, KhoiTran, KhungHub } from "@/components/khung-hub/KhungHub";
import { GhiChuDauDuAn, lopThe, TheKhung } from "@/components/khung-hub/TheKhung";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { layCongTrinhCoAnh, TheCongTrinh } from "@/components/khung-hub/TheCongTrinh";

/**
 * /giai-phap/ (25/11, người dùng; tham khảo cách Nam Long AV chia giải pháp theo ứng dụng): đầu trang gọn (Trang chủ › Giải
 * pháp, tiêu đề, một câu), lưới ảnh 8 không gian sử dụng (mục con của "Giải pháp" trong menu — trang nhóm ứng dụng có cấu
 * hình gợi ý và công trình), rồi "Tư vấn và hướng dẫn": bài của chuyên mục Giải pháp, 6 bài đầu, còn lại trong "Xem thêm".
 * Ảnh: ảnh công trình / sân khấu SKV trong public/images (ít chữ chèn). Tên bài chỉ chuẩn hóa khi hiển thị (bỏ nhãn "[Tư vấn]",
 * viết hoa từng từ → viết hoa chữ đầu, "Led" → "LED"); dữ liệu bài giữ nguyên.
 */

/** Tên ngắn, phạm vi (phân biệt nhóm gần nhau, vd Sân khấu ↔ Sự kiện), ảnh — theo đường dẫn trang nhóm. */
const KHONG_GIAN: Record<string, { ten: string; phamVi: string; anh: string; w: number; h: number; viTri?: string }> = {
  "/man-hinh-led-hoi-truong/": { ten: "Hội trường", phamVi: "Phòng lễ, hội nghị nhiều hàng ghế", anh: "/images/solutions/hoi-truong.webp", w: 800, h: 600 },
  "/man-hinh-led-phong-hop/": { ten: "Phòng họp", phamVi: "Họp nội bộ, họp trực tuyến", anh: "/images/solutions/phong-hop.webp", w: 800, h: 600 },
  "/giai-phap-man-hinh-led-truong-hoc/": { ten: "Trường học", phamVi: "Hội trường, sân trường, lớp học", anh: "/images/solutions/truong-hoc-co-quan.webp", w: 800, h: 450 },
  "/man-hinh-led-san-khau/": {
    ten: "Sân khấu",
    phamVi: "Sân khấu biểu diễn lắp cố định",
    anh: "/images/projects/skv-lighting-cung-cap-lap-dat-man-hinh-led-va-den-san-khau-tai-trung-tam-van-hoa-tinh-dien-bien/0.webp",
    w: 1400,
    h: 788,
  },
  "/man-hinh-led-su-kien/": { ten: "Sự kiện", phamVi: "Triển lãm, lễ ra mắt dựng tạm rồi tháo", anh: "/images/solutions/san-khau-su-kien.webp", w: 800, h: 534, viTri: "50% 40%" },
  "/man-hinh-led-quang-cao/": { ten: "Quảng cáo", phamVi: "Biển quảng cáo trong nhà và ngoài trời", anh: "/images/solutions/quang-cao-ngoai-troi-3.webp", w: 809, h: 609 },
  "/man-hinh-led-karaoke-bar/": { ten: "Karaoke, bar", phamVi: "Màn LED phòng hát, sân khấu DJ", anh: "/images/solutions/bar-karaoke-3.webp", w: 512, h: 341 },
  // 3 trang giải pháp mới 09/12 (src/migrations/20261209_100000_giai_phap_khong_gian_moi.ts).
  "/man-hinh-led-truong-hoc/": { ten: "Trường học", phamVi: "Hội trường, sân trường, giảng đường", anh: "/images/solutions/truong-hoc-co-quan.webp", w: 800, h: 450 },
  "/man-hinh-led-the-thao-cong-cong/": { ten: "Thể thao, công cộng", phamVi: "Nhà thi đấu, sân vận động, bến xe", anh: "/images/solutions/the-thao-cong-cong.webp", w: 800, h: 450 },
  "/man-hinh-led-nha-hang-tiec-cuoi/": { ten: "Nhà hàng, tiệc cưới", phamVi: "Sảnh tiệc cưới, sân khấu nhà hàng", anh: "/images/solutions/tiec-cuoi-nha-hang-4.webp", w: 900, h: 1126, viTri: "50% 55%" },
  "/den-karaoke-ktv/": { ten: "Đèn karaoke – KTV", phamVi: "Đèn đổi màu, laser cho phòng hát", anh: "/images/solutions/bar-karaoke.webp", w: 800, h: 1067, viTri: "50% 30%" },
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

/** Thẻ bài (cùng khung thẻ với công trình): ảnh 16:9, ngày đăng dạng nhãn nhỏ, tiêu đề. */
function TheBaiGp({ bai }: { bai: TheBai }) {
  const anh = bai.anhDaiDien && typeof bai.anhDaiDien === "object" ? (bai.anhDaiDien as AnhCongKhai) : null;
  return (
    <li>
      <TheKhung
        href={duongDanChuan(bai.slug)}
        anhUrl={anh?.url}
        anh={anh?.url ? <AnhWp src={anh.url} alt="" khung={KHUNG_THE} nguong={NGUONG_THE} sizes="(min-width: 1100px) 380px, (min-width: 641px) 45vw, 100vw" /> : null}
        truocTieuDe={bai.ngayDang ? <time dateTime={bai.ngayDang}>{ngayVN(bai.ngayDang)}</time> : null}
        tieuDe={tieuDeGon(bai.tieuDe)}
      />
    </li>
  );
}

export async function TrangGiaiPhapTong({ doc }: { doc: Record<string, unknown> }) {
  const c = doc as unknown as { id: number | string; ten: string; slug: string };
  const goc = duongDanChuan(c.slug);
  const [dh, r, ct] = await Promise.all([docDieuHuong(), layBaiCongKhai({ chuyenMuc: { in: [c.id] } }, 60, 1), layCongTrinhCoAnh(3)]);
  const muc = mucCuaTrang(dh, goc);
  const kg = (muc?.con ?? []).map((x) => ({ href: x.href, ...(KHONG_GIAN[x.href] ?? { ten: x.nhan, phamVi: "", anh: "", w: 4, h: 3 }) }));
  // Bài đã là một ô không gian (Trường học chưa có nhóm ứng dụng, ô dẫn thẳng tới bài tư vấn) thì không lặp ở danh sách bài.
  const daCo = new Set(kg.map((x) => x.href));
  const bai = r.docs.filter((b) => !daCo.has(duongDanChuan(b.slug)));
  const DAU = 6;
  const url = absolute(goc);
  return (
    <KhungHub>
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
      <nav aria-label="Vị trí trang" className="sr-only">
        <ol className="breadcrumb">
          <li>
            <Link href="/" prefetch={false}>
              Trang chủ
            </Link>
          </li>
          <li aria-current="page">Giải pháp</li>
        </ol>
      </nav>

      {kg.length ? (
        <KhoiTran tieuDe="Theo không gian sử dụng" idTieuDe="khong-gian">
          {/* Ô ảnh nhỏ đồng đều: 4 cột máy tính, 2 cột điện thoại; mỗi ô là một thẻ trắng riêng. */}
          <ul className={`${kh.luoi} ${kh.luoi4} ${kh.hai}`}>
            {kg.map((x, i) => (
              <li key={x.href}>
                <TheKhung
                  href={x.href}
                  anhUrl={x.anh}
                  oNho
                  anLogoNeuCoNhanDien
                  them={lopThe.gp}
                  anh={
                    x.anh ? (
                      // T087 (08/12): ô rộng ≤ 46vw (điện thoại) / ~280 px (máy tính) — cỡ 600 px đủ nét ở màn 3x.
                      // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/
                      <img
                        src={x.anh}
                        srcSet={x.w > 600 ? `${x.anh.replace(/\.webp$/, "-600.webp")} 600w, ${x.anh} ${x.w}w` : undefined}
                        sizes={x.w > 600 ? "(max-width: 680px) 46vw, 300px" : undefined}
                        alt=""
                        width={x.w}
                        height={x.h}
                        loading={i < 8 ? undefined : "lazy"}
                        decoding="async"
                      />
                    ) : null
                  }
                  tieuDe={x.ten}
                  sauTieuDe={x.phamVi ? <p>{x.phamVi}</p> : null}
                />
              </li>
            ))}
          </ul>
        </KhoiTran>
      ) : null}

      {ct.ds.length ? (
        <KhoiTran
          tieuDe="Công trình SKV đã bàn giao"
          idTieuDe="cong-trinh"
          moTa="Ảnh chụp tại công trình."
          phai={
            <Link className={kh.lkVien} href="/cong-trinh/" prefetch={false}>
              Xem tất cả {dinhDangSo(ct.tong)} dự án
            </Link>
          }
        >
          <GhiChuDauDuAn />
          <ul className={`${kh.luoi} ${lopThe.luoiDuAn}`}>
            {ct.ds.map((x, i) => (
              <li key={x.id}>
                <TheCongTrinh ct={x} baiSong={ct.baiSong} i={i + 3} />
              </li>
            ))}
          </ul>
        </KhoiTran>
      ) : null}

      {bai.length ? (
        <KhoiTran tieuDe="Tư vấn và hướng dẫn" idTieuDe="tu-van" moTa={`${bai.length} bài`}>
          <ul className={kh.luoi}>
            {bai.slice(0, DAU).map((b) => (
              <TheBaiGp key={b.id} bai={b} />
            ))}
          </ul>
          {bai.length > DAU ? (
            <details className={kh.xemThem}>
              <summary>Xem thêm {bai.length - DAU} bài</summary>
              <ul className={kh.luoi}>
                {bai.slice(DAU).map((b) => (
                  <TheBaiGp key={b.id} bai={b} />
                ))}
              </ul>
            </details>
          ) : null}
        </KhoiTran>
      ) : null}
    </KhungHub>
  );
}
