import type { Metadata } from "next";
import Link from "next/link";

import { FormBaoGia } from "@/components/FormBaoGia";
import { layPayload } from "@/components/mau-trang/chung";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dichDangSong, hrefSong } from "@/lib/dichSong";
import { docLienHe } from "@/lib/lienHe";
import { siteUrl } from "@/lib/site";

/**
 * /bao-gia/ (T107, FR-018) — trang báo giá dùng chung theo sườn (phương án A: "một form, hai ngữ cảnh").
 * - `?sp=<slug>`: từ trang sản phẩm — hiện tên model, ghi URL sản phẩm vào "Trang khách đang xem" để sales biết model.
 * - `?nguon=<đường dẫn>`: từ trang giải pháp, dự án, dịch vụ… (chỉ nhận đường dẫn trong web đang sống).
 * Dùng lại form và API báo giá đang chạy (contracts/bao-gia-api.md); thêm ô tên, mô tả, số lượng theo sườn cần sửa hợp đồng.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// URL có ngữ cảnh (?sp=, ?nguon=) là URL phát sinh — noindex, follow (tab "Cho máy đọc" của sườn; Fable S-10).
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const coThamSo = sp.sp !== undefined || sp.nguon !== undefined;
  return {
    title: "Nhận báo giá",
    description: "Gửi nhu cầu màn hình LED, đèn sân khấu, thiết bị hiệu ứng để kỹ thuật SKV Lighting gọi lại tư vấn cấu hình và báo giá.",
    alternates: { canonical: `${siteUrl}/bao-gia/` },
    ...(coThamSo ? { robots: { index: false, follow: true } } : {}),
    other: { "skv:id": "tuyen-co-dinh:bao-gia" },
  };
}

export const instant = false;

const mot = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 300) : undefined);

export default async function BaoGia({ searchParams }: Props) {
  const sp = await searchParams;
  const [lh, payload] = await Promise.all([docLienHe(), layPayload()]);
  let model: { ten: string; href: string } | null = null;
  const slugSp = mot(sp.sp);
  if (slugSp && /^[a-z0-9-]{1,200}$/.test(slugSp)) {
    const r = await payload.find({ collection: "san-pham", where: { slug: { equals: slugSp } }, limit: 1, depth: 0, overrideAccess: false, select: { ten: true, slug: true } });
    const d = r.docs[0] as unknown as { ten: string; slug: string } | undefined;
    if (d) model = { ten: d.ten, href: duongDanChuan(d.slug) };
  }
  const nguon = mot(sp.nguon);
  const dichNguon = nguon ? hrefSong(`/${nguon.replace(/^\/+|\/+$/g, "")}/`, await dichDangSong(payload, [`/${nguon.replace(/^\/+|\/+$/g, "")}/`])) : null;
  const trangGui = model?.href ?? dichNguon ?? "/bao-gia/";

  return (
    <main className="container section-sm">
      <nav aria-label="Vị trí trang">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Trang chủ</Link>
          </li>
          <li aria-current="page">Nhận báo giá</li>
        </ol>
      </nav>
      <h1 className="headline">Nhận báo giá</h1>
      {model ? (
        <p className="lead" style={{ marginTop: 12, maxWidth: 680 }}>
          Báo giá cho <a href={model.href}>{model.ten}</a>. Gửi số điện thoại, kỹ thuật SKV gọi lại hỏi số lượng và báo giá.
        </p>
      ) : (
        <p className="lead" style={{ marginTop: 12, maxWidth: 680 }}>
          Gửi vài thông tin về công trình hoặc thiết bị cần mua. Kỹ thuật SKV gọi lại để hỏi thêm và báo giá.
        </p>
      )}
      <div className="grid grid-2" style={{ marginTop: 32, alignItems: "start" }}>
        <section aria-labelledby="gui-yeu-cau">
          <h2 id="gui-yeu-cau" className="title">
            Gửi yêu cầu
          </h2>
          <FormBaoGia trangGui={trangGui} hotline={lh.hotline} nguCanh={model ? { loai: "thiet-bi", model: model.ten } : { loai: "cong-trinh" }} />
        </section>
        <section aria-labelledby="can-ngay" className="card">
          <h2 id="can-ngay" className="title">
            Cần trả lời ngay
          </h2>
          <p style={{ marginTop: 12 }}>
            Gọi <a href={lh.tel}>{lh.hotline}</a> hoặc nhắn <a href={lh.zaloUrl}>Zalo</a>.
          </p>
          <p className="muted small" style={{ marginTop: 12 }}>
            Việc chung (hợp tác, hỗ trợ kỹ thuật, bảo hành) xem ở trang <Link href="/lien-he/">Liên hệ</Link>.
          </p>
        </section>
      </div>
    </main>
  );
}
