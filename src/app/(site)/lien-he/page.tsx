import type { Metadata } from "next";
import { cacheTag } from "next/cache";
import QRCode from "qrcode";

import { FormBaoGia } from "@/components/FormBaoGia";
import { KhoiDau, KhungHub, Mui } from "@/components/khung-hub/KhungHub";
import { layPayload } from "@/components/mau-trang/chung";
import { docLienHe } from "@/lib/lienHe";
import { tag } from "@/lib/revalidate";
import { siteUrl, TEN_HIEN_THI } from "@/lib/site";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Liên hệ SKV Lighting: hotline, Zalo, email, địa chỉ. Gửi vài thông tin để kỹ thuật SKV gọi lại báo giá màn hình LED, đèn sân khấu, thiết bị hiệu ứng.",
  alternates: { canonical: `${siteUrl}/lien-he/` },
  other: { "skv:id": "tuyen-co-dinh:lien-he" }, // định danh cho trình quét URL (kế nhiệm trang:527)
};

/** Tên các hãng SKV là nhà phân phối chính thức (ThuongHieu.vaiTro) — dòng "Phân phối chính hãng" của bảng liên hệ. */
async function hangPhanPhoi(): Promise<string[]> {
  "use cache"; // bản production dựng sẵn /lien-he: đọc CSDL không cache làm hỏng prerender
  cacheTag(tag.timKiem); // ThuongHieu afterChange làm mới tag này
  try {
    const payload = await layPayload();
    const r = await payload.find({ collection: "thuong-hieu", where: { vaiTro: { equals: "nha-phan-phoi-chinh-thuc" } }, limit: 12, depth: 0, sort: ["ten"], overrideAccess: false, select: { ten: true } });
    return (r.docs as unknown as { ten: string }[]).map((h) => h.ten).filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Trang liên hệ (T058) — tuyến cố định kế nhiệm trang WordPress /lien-he/ (đã duyệt trong url-cu.csv).
 * 12/12: theo mẫu g2-lien-he.html — khối đầu "Nhắn Zalo cho SKV"; cột trái: ô Zalo có mã QR 200 px (điện thoại ẩn QR) và bảng thông tin;
 * cột phải: danh sách "Gửi kèm để SKV tính nhanh". Web thật có thêm form gửi yêu cầu (mẫu không có) ở khối sáng bên dưới.
 * QR vẽ sẵn ở máy chủ thành SVG (cùng cách với hộp liên hệ nút nổi, src/components/NutNoi.tsx).
 */
export default async function LienHe() {
  const [lh, hang] = await Promise.all([docLienHe(), hangPhanPhoi()]);
  const qr = await QRCode.toString(lh.zaloUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1d1d1f", light: "#ffffff" } }).catch(() => "");
  const maps = lh.truSo ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lh.truSo)}` : null;
  return (
    <KhungHub trang="lh">
      <KhoiDau
        muc={[{ ten: "Trang chủ", href: "/" }, { ten: "Liên hệ" }]}
        tieuDe="Nhắn Zalo cho SKV"
        dan="Gửi kích thước, ảnh mặt bằng và loại không gian. Kỹ thuật SKV đề xuất cấu hình và gửi lại trong ngày làm việc."
      />

      <div className="lh-luoi">
        <div className="lh-trai">
          <section className="khoi trang lh-zalo" aria-labelledby="zl">
            <div className="lh-tren">
              <p className="nhan">Cách nhanh nhất</p>
              <h2 id="zl">Zalo SKV</h2>
              <p className="dan">Gửi ảnh, bản vẽ, video hiện trạng trực tiếp trong khung chat.</p>
              <a className="nut-zalo" href={lh.zaloUrl}>
                <span className="cham-zalo" aria-hidden="true">
                  Zalo
                </span>
                Mở Zalo SKV
              </a>
            </div>
            {qr ? (
              <figure className="qr">
                {/* eslint-disable-next-line @next/next/no-img-element -- mã QR SVG dựng ở máy chủ */}
                <img src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`} alt="Mã QR mở Zalo SKV" width={200} height={200} />
                <figcaption>Đang dùng máy tính? Quét mã bằng Zalo trên điện thoại.</figcaption>
              </figure>
            ) : null}
          </section>
          <section className="khoi sang lh-ct" aria-labelledby="ct">
            <div>
              <p className="nhan">Thông tin liên hệ</p>
              <h2 id="ct">{TEN_HIEN_THI}</h2>
            </div>
            <table className="bang">
              <tbody>
                <tr>
                  <th>Hotline</th>
                  <td>
                    <a href={lh.tel}>{lh.hotline}</a>
                  </td>
                </tr>
                {lh.dienThoai ? (
                  <tr>
                    <th>Điện thoại</th>
                    <td>
                      <a href={`tel:${lh.dienThoai.replace(/[^\d+]/g, "")}`}>{lh.dienThoai}</a>
                    </td>
                  </tr>
                ) : null}
                <tr>
                  <th>Zalo</th>
                  <td>
                    <a className="lien-bd" href={lh.zaloUrl}>
                      Nhắn Zalo {lh.hotline} <Mui />
                    </a>
                  </td>
                </tr>
                <tr>
                  <th>Email</th>
                  <td>
                    <a href={`mailto:${lh.email}`}>{lh.email}</a>
                  </td>
                </tr>
                {lh.truSo ? (
                  <tr>
                    <th>Trụ sở</th>
                    <td>
                      {lh.truSo}
                      {maps ? (
                        <>
                          <br />
                          <a className="lien-bd" href={maps}>
                            Mở bản đồ <Mui />
                          </a>
                        </>
                      ) : null}
                    </td>
                  </tr>
                ) : null}
                {lh.vanPhong ? (
                  <tr>
                    <th>Văn phòng</th>
                    <td>{lh.vanPhong}</td>
                  </tr>
                ) : null}
                {lh.congTy ? (
                  <tr>
                    <th>Công ty</th>
                    <td>
                      {lh.congTy}
                      {lh.mst ? ` · MST ${lh.mst}` : ""}
                    </td>
                  </tr>
                ) : null}
                {hang.length ? (
                  <tr>
                    <th>Phân phối chính hãng</th>
                    <td>{hang.join(", ")}</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </section>
        </div>
        <section className="khoi trang lh-gui" aria-labelledby="gui">
          <p className="nhan">Chuẩn bị</p>
          <h2 id="gui">Gửi kèm để SKV tính nhanh</h2>
          <ol className="ds-gui">
            <li>
              <b>Kích thước vị trí lắp</b>
              <span>Rộng × cao của tường hoặc khung sân khấu.</span>
            </li>
            <li>
              <b>Ảnh mặt bằng, hiện trạng</b>
              <span>Chụp thẳng vị trí lắp và từ hàng ghế cuối nhìn lên.</span>
            </li>
            <li>
              <b>Loại không gian</b>
              <span>Hội trường, phòng họp, sân khấu, ngoài trời…</span>
            </li>
            <li>
              <b>Khoảng cách người xem</b>
              <span>Từ hàng ghế đầu tới màn.</span>
            </li>
            <li>
              <b>Ngân sách dự kiến</b>
              <span>Để SKV chọn cấu hình vừa ngân sách.</span>
            </li>
          </ol>
        </section>
      </div>

      {/* Web thật có form gửi yêu cầu (mẫu không có): khối sáng dưới cùng, cùng token của mẫu. */}
      <section className="khoi sang lh-form" aria-labelledby="gui-thong-tin">
        <div>
          <p className="nhan">Để SKV gọi lại</p>
          <h2 id="gui-thong-tin">Gửi yêu cầu</h2>
        </div>
        <FormBaoGia trangGui="/lien-he/" hotline={lh.hotline} />
      </section>
    </KhungHub>
  );
}
