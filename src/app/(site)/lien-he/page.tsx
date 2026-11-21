import type { Metadata } from "next";
import Link from "next/link";

import { FormBaoGia } from "@/components/FormBaoGia";
import { docLienHe } from "@/lib/lienHe";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Liên hệ SKV Lighting: hotline, Zalo, email, địa chỉ. Gửi vài thông tin để kỹ thuật SKV gọi lại báo giá màn hình LED, đèn sân khấu, thiết bị hiệu ứng.",
  alternates: { canonical: `${siteUrl}/lien-he/` },
  other: { "skv:id": "tuyen-co-dinh:lien-he" }, // định danh cho trình quét URL (kế nhiệm trang:527)
};

/** Trang liên hệ (T058) — tuyến cố định kế nhiệm trang WordPress /lien-he/ (đã duyệt trong url-cu.csv). */
export default async function LienHe() {
  const lh = await docLienHe();
  return (
    <main className="container section-sm">
      {/* Người dùng 21/11: đầu trang căn giữa như các trang con khác; form và thông tin bên dưới vẫn hai cột. */}
      <h1 className="headline center">Liên hệ SKV Lighting</h1>
      <p className="lead center" style={{ marginTop: 12, maxWidth: 680, marginInline: "auto" }}>
        Gọi hotline, nhắn Zalo hoặc gửi vài thông tin bên dưới. Kỹ thuật SKV gọi lại để hỏi thêm. Cần báo giá thiết bị hay công trình,
        dùng trang <Link href="/bao-gia/">Nhận báo giá</Link>.
      </p>
      <div className="grid grid-2" style={{ marginTop: 32, alignItems: "start" }}>
        <section aria-labelledby="gui-thong-tin">
          {/* Sườn PA A: Liên hệ cho việc chung (form ngắn); báo giá ở /bao-gia/ (Fable S-11). */}
          <h2 id="gui-thong-tin" className="title">
            Gửi yêu cầu
          </h2>
          <FormBaoGia trangGui="/lien-he/" hotline={lh.hotline} />
        </section>
        <section aria-labelledby="thong-tin-lien-he" className="card">
          <h2 id="thong-tin-lien-he" className="title">
            Thông tin liên hệ
          </h2>
          <dl style={{ display: "grid", gap: 12, marginTop: 16 }}>
            <div>
              <dt className="muted small">Hotline</dt>
              <dd>
                <a href={lh.tel}>{lh.hotline}</a>
              </dd>
            </div>
            {lh.dienThoai ? (
              <div>
                <dt className="muted small">Điện thoại</dt>
                <dd>
                  <a href={`tel:${lh.dienThoai.replace(/[^\d+]/g, "")}`}>{lh.dienThoai}</a>
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="muted small">Zalo</dt>
              <dd>
                <a href={lh.zaloUrl}>Nhắn Zalo {lh.hotline}</a>
              </dd>
            </div>
            <div>
              <dt className="muted small">Email</dt>
              <dd>
                <a href={`mailto:${lh.email}`}>{lh.email}</a>
              </dd>
            </div>
            {lh.truSo ? (
              <div>
                <dt className="muted small">Trụ sở</dt>
                <dd>{lh.truSo}</dd>
              </div>
            ) : null}
            {lh.vanPhong ? (
              <div>
                <dt className="muted small">Văn phòng</dt>
                <dd>{lh.vanPhong}</dd>
              </div>
            ) : null}
            {lh.congTy ? (
              <div>
                <dt className="muted small">Công ty</dt>
                <dd>
                  {lh.congTy}
                  {lh.mst ? ` · MST ${lh.mst}` : ""}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>
    </main>
  );
}
