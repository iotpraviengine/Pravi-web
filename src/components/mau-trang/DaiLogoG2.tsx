import { laHangMucThuongHieu, thuTuHang } from "@/lib/hangChinhThuc";

import { layPayload } from "./chung";
import { NutDungDai } from "./NutDungDai";

/**
 * Dải logo thương hiệu chạy ngang, đúng markup mẫu g2-san-pham.html: `section.khoi.trang.dai-logo > .dai > .dai-chay > .nhom-logo ×2`
 * + nút `.dung-dai`. Logo thật của các hãng SKV cung cấp (bản nền sáng, webp thu nhỏ trong public/images/menu/logo-sang/, hoặc
 * logoNenSang trong CMS); hãng chưa có logo thì không có trong dải.
 */
const CO_LOGO = new Set(["boe", "djpower", "filmbase", "g-energy", "gloshine", "ledman", "magnimage", "muxwave", "novastar", "pixelhue", "yellow-river"]);

export async function DaiLogoG2() {
  const payload = await layPayload();
  const r = await payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 1, overrideAccess: false, select: { ten: true, slug: true, logoNenSang: true } });
  const ds = (r.docs as unknown as { id: number; ten: string; slug: string; logoNenSang?: { url?: string | null } | number | null }[])
    .filter((h) => laHangMucThuongHieu(h.slug))
    .sort((a, b) => thuTuHang(a.slug) - thuTuHang(b.slug))
    .map((h) => {
      const cms = h.logoNenSang && typeof h.logoNenSang === "object" ? h.logoNenSang.url : null;
      const goc = h.slug.replace(/-mled$/, "");
      return { id: h.id, ten: h.ten, logo: cms || (CO_LOGO.has(goc) ? `/images/menu/logo-sang/${goc}.webp` : null) };
    })
    .filter((h) => h.logo);
  if (!ds.length) return null;
  const nhom = (phu: boolean) => (
    <div className="nhom-logo" aria-hidden={phu || undefined}>
      {ds.map((h) => (
        // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/
        <img key={h.id} src={h.logo!} alt={phu ? "" : h.ten} loading="lazy" />
      ))}
    </div>
  );
  return (
    <section className="khoi trang dai-logo" aria-label="Thương hiệu SKV phân phối">
      <div className="dai">
        <div className="dai-chay">
          {nhom(false)}
          {nhom(true)}
        </div>
      </div>
      <NutDungDai />
    </section>
  );
}
