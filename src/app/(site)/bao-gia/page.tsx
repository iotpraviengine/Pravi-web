import type { Metadata } from "next";
import Link from "next/link";

import s from "./bao-gia.module.css";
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
    title: "Yêu cầu báo giá",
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
  // Người dùng 27/11: nút ở trang chi tiết tự điền tên + mã sản phẩm vào ô Model ("NovaStar H2 (H2)" nếu tên chưa chứa mã).
  let model: { ten: string; href: string; dien: string } | null = null;
  const slugSp = mot(sp.sp);
  if (slugSp && /^[a-z0-9-]{1,200}$/.test(slugSp)) {
    const r = await payload.find({ collection: "san-pham", where: { slug: { equals: slugSp } }, limit: 1, depth: 0, overrideAccess: false, select: { ten: true, slug: true, ma: true } });
    const d = r.docs[0] as unknown as { ten: string; slug: string; ma?: string | null } | undefined;
    if (d) {
      const ma = (d.ma ?? "").trim();
      const coMa = ma && !d.ten.toLowerCase().includes(ma.toLowerCase());
      model = { ten: d.ten, href: duongDanChuan(d.slug), dien: coMa ? `${d.ten} (${ma})` : d.ten };
    }
  }
  const nguon = mot(sp.nguon);
  const dichNguon = nguon ? hrefSong(`/${nguon.replace(/^\/+|\/+$/g, "")}/`, await dichDangSong(payload, [`/${nguon.replace(/^\/+|\/+$/g, "")}/`])) : null;
  const trangGui = model?.href ?? dichNguon ?? "/bao-gia/";

  // Bố cục theo trang /quote của luxwave.vn (sếp chốt 21/11): một cột hẹp — nhãn, tiêu đề, form ngắn, liên hệ trực tiếp.
  return (
    <main className="container section-sm">
      <nav aria-label="Vị trí trang">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Trang chủ</Link>
          </li>
          <li aria-current="page">Yêu cầu báo giá</li>
        </ol>
      </nav>
      <div className={s.cot}>
        <h1 className={s.tieuDe}>Vài thông tin, kỹ thuật SKV gọi lại.</h1>
        {model ? (
          <p className={s.dan}>
            Báo giá cho <a href={model.href}>{model.ten}</a>. Họ tên và số điện thoại là đủ để bắt đầu; số lượng, cấu hình và lắp đặt kỹ thuật SKV sẽ trao đổi khi gọi lại.
          </p>
        ) : (
          <p className={s.dan}>Họ tên và số điện thoại là đủ để bắt đầu. Kỹ thuật SKV gọi lại, hỏi về công trình rồi mới báo giá.</p>
        )}

        <section aria-label="Gửi yêu cầu" className={s.khoiForm}>
          <FormBaoGia trangGui={trangGui} hotline={lh.hotline} nguCanh={model ? { loai: "thiet-bi", model: model.dien } : { loai: "cong-trinh" }} />
        </section>

        <section aria-labelledby="can-ngay" className={s.lienHe}>
          <h2 id="can-ngay" className={s.tieuDeNho}>
            Cần phản hồi ngay? Liên hệ trực tiếp
          </h2>
          <div className={s.oLienHe}>
            <a href={lh.tel}>
              <span className={s.oNhan}>Hotline</span>
              <span className={s.oGiaTri}>{lh.hotline}</span>
              <span aria-hidden="true">→</span>
            </a>
            <a href={lh.zaloUrl}>
              <span className={s.oNhan}>Zalo</span>
              <span className={s.oGiaTri}>Nhắn trực tiếp</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
          <p className="muted small" style={{ marginTop: 16 }}>
            Việc chung (hợp tác, hỗ trợ kỹ thuật, bảo hành) xem ở trang <Link href="/lien-he/">Liên hệ</Link>.
          </p>
        </section>
      </div>
    </main>
  );
}
