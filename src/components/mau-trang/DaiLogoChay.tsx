import { laHangMucThuongHieu, thuTuHang } from "@/lib/hangChinhThuc";

import { layPayload } from "./chung";
import { duongDanTrangHang } from "./KhoiLienQuan";
import d from "./dai-logo.module.css";

/**
 * Dải logo thương hiệu chạy ngang (trang /san-pham/, 25/11, theo dải "Thương hiệu" của Nam Long AV). Chỉ CSS, không cần
 * JavaScript: hai bản danh sách nối đuôi, dịch -50% trong 60 s (~34 px/giây), lặp liền. Rê chuột hoặc focus bàn phím → dừng; focus còn
 * chuyển dải sang cuộn thường để logo đang chọn nằm trong khung. Màn cảm ứng và chế độ giảm chuyển động: dải tĩnh, vuốt/cuộn
 * ngang. Người dùng 25/11: dải nền sáng hòa với trang, logo màu gốc bản cho nền sáng (rà soát 07/12 mục 8: dùng bản webp thu nhỏ
 * public/images/menu/logo-sang/*.webp, ~84 KB cả 11 hãng, thay PNG gốc *-light.png ~700 KB; đủ nét ở màn 2x,
 * ưu tiên ThuongHieu.logoNenSang nếu đã tải lên).
 * Cỡ logo cân theo diện tích (logo dài hẹp lại, logo vuông cao lên) để các hãng trông ngang nhau.
 */
const TI_LE: Record<string, number> = {
  boe: 2.24,
  djpower: 1.95,
  filmbase: 5.23,
  "g-energy": 4.36,
  gloshine: 8.34,
  ledman: 2.38,
  magnimage: 10.88,
  muxwave: 4.28,
  novastar: 5.38,
  pixelhue: 1.11,
  "yellow-river": 4.68,
};
const DIEN_TICH = 2600; // px² mỗi logo
function coLogo(slug: string) {
  const r = TI_LE[slug.replace(/-mled$/, "")] ?? 4;
  const h = Math.min(40, Math.max(14, Math.sqrt(DIEN_TICH / r)));
  return { w: Math.round(h * r), h: Math.round(h) };
}

export async function DaiLogoChay() {
  const payload = await layPayload();
  const [r, dd] = await Promise.all([
    payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 1, overrideAccess: false, select: { ten: true, slug: true, logoNenSang: true } }),
    duongDanTrangHang(payload),
  ]);
  const ds = (r.docs as unknown as { id: number; ten: string; slug: string; logoNenSang?: { url?: string | null } | number | null }[])
    .filter((h) => laHangMucThuongHieu(h.slug))
    .sort((a, b) => thuTuHang(a.slug) - thuTuHang(b.slug))
    .map((h) => {
      const cms = h.logoNenSang && typeof h.logoNenSang === "object" ? h.logoNenSang.url : null;
      const goc = h.slug.replace(/-mled$/, "");
      return { ...h, logo: cms || (TI_LE[goc] ? `/images/menu/logo-sang/${goc}.webp` : null), href: dd.get(h.slug) ?? "/thuong-hieu/" };
    });
  if (!ds.length) return null;
  const danhSach = (phu: boolean) => (
    <ul className={d.ds} aria-hidden={phu || undefined}>
      {ds.map((h) => {
        const c = coLogo(h.slug);
        return (
          <li key={h.id}>
            <a href={h.href} className={d.o} tabIndex={phu ? -1 : undefined} aria-label={phu ? undefined : `Sản phẩm ${h.ten}`} title={h.ten}>
              {h.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/
                <img src={h.logo} alt="" width={c.w} height={c.h} style={{ width: c.w, height: c.h }} loading="eager" decoding="async" />
              ) : (
                <span className={d.ten}>{h.ten}</span>
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
  // Rà 28/11 (WCAG 2.2.2): nút tạm dừng nhìn thấy được, không cần JavaScript — ô chọn ẩn + nhãn; chọn thì dải đứng yên.
  return (
    <div className={d.vo}>
      <input type="checkbox" id="dung-dai-logo" className={`${d.dung} sr-only`} />
      <section className={d.dai} aria-label="Thương hiệu SKV cung cấp">
        <div className={d.ray}>
          {danhSach(false)}
          {danhSach(true)}
        </div>
      </section>
      <label htmlFor="dung-dai-logo" className={d.nutDung}>
        <span className={d.chuDung}>Tạm dừng dải logo</span>
        <span className={d.chuChay}>Cho dải logo chạy tiếp</span>
      </label>
    </div>
  );
}
