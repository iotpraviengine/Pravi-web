/** Fixture dương cho bộ kiểm T046: mỗi kiểu lọt phải bị bắt (Codex P3-11). */
import { describe, expect, it } from "vitest";

import { giaTriCam, kiemTrang, tachTrang, type SpKiem } from "../ho-tro/kiemLot";

const SP: SpKiem = {
  ten: "Đèn chiếu LOGO 15W",
  slug: "den-15w",
  canDuyetVan: true,
  thongSo: [
    { ten: "Quang thông", giaTri: "2200 lumen", trangThai: "chua-doi-chieu" },
    { ten: "Khoảng chiếu", giaTri: "2-8 Mét", trangThai: "chua-doi-chieu" },
    { ten: "Điện áp", giaTri: "220 V", trangThai: "da-doi-chieu" },
  ],
  tenHang: "SKV",
  tenNhom: ["Đèn Chiếu Logo"],
  tenCatalog: ["Catalog den logo"],
};
const hien = (h: { giaTri: string }) => h.giaTri;
const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const trang = (head: string, main: string) =>
  `<html><head><title>${head}</title><meta name="description" content="Đèn chiếu LOGO 15W của SKV"></head><body><main>${main}<section aria-labelledby="thong-so"><table><tr><th>Điện áp</th><td>220 V</td></tr></table></section></main></body></html>`;
const loiCua = (html: string, sp = SP, them: string[] = []) => kiemTrang(sp, giaTriCam(sp, them), tachTrang(html), hien);

describe("bộ kiểm không lọt", () => {
  it("trang sạch không có lỗi; tên sản phẩm (có 15W) được phép", () => {
    expect(loiCua(trang("Đèn chiếu LOGO 15W – SKV", "<h1>Đèn chiếu LOGO 15W</h1>") + ld({ "@type": "Product", name: "Đèn chiếu LOGO 15W", additionalProperty: [{ name: "Điện áp", value: "220 V" }] }))).toEqual([]);
  });
  it("bắt giá trị chưa đối chiếu trong <title>", () => {
    expect(loiCua(trang("Đèn 2200 lumen", "")).join()).toMatch(/title/);
  });
  it("bắt alt và aria-label của ảnh", () => {
    expect(loiCua(trang("x", '<img alt="chiếu xa 2-8 mét" src="a.jpg">')).join()).toMatch(/alt/);
    expect(loiCua(trang("x", '<a aria-label="Ảnh 2: 2200 lumen" href="#">.</a>')).join()).toMatch(/alt/);
  });
  it("bắt JSON-LD (mô tả) nhưng không báo nhầm theo URL ảnh", () => {
    expect(loiCua(trang("x", "") + ld({ "@type": "Product", description: "Sáng 2200 lumen", additionalProperty: [{ name: "Điện áp", value: "220 V" }] })).join()).toMatch(/JSON-LD/);
    expect(loiCua(trang("x", "") + ld({ "@type": "Product", image: ["/a/2200-lumen.jpg"], additionalProperty: [{ name: "Điện áp", value: "220 V" }] }))).toEqual([]);
  });
  it("bảng thông số thừa một hàng chưa đối chiếu → lỗi (không miễn theo chuỗi con)", () => {
    const html = trang("x", "").replace("</table>", "<tr><th>Quang thông</th><td>2200 lumen</td></tr></table>");
    expect(loiCua(html).join()).toMatch(/bảng thông số có hàng chưa đối chiếu/);
  });
  it("thiếu hàng đã đối chiếu → lỗi", () => {
    expect(loiCua(trang("x", "").replace("<tr><th>Điện áp</th><td>220 V</td></tr>", "")).join()).toMatch(/thiếu hàng đã đối chiếu/);
  });
  it("văn chưa duyệt ngắn vẫn bị bắt qua phần tử data-van", () => {
    expect(loiCua(trang("x", '<div data-van="mo-ta-ngan">Ngắn.</div>')).join()).toMatch(/văn chưa duyệt/);
  });
  it("số liệu trong văn/SEO từ báo cáo CSV cũng là giá trị cấm", () => {
    expect(loiCua(trang("x", "<p>Dùng 5L dung dịch</p>"), SP, ["5L"]).join()).toMatch(/chữ trang/);
  });
  it("giá trị chỉ mang mã model của tên sản phẩm không bị coi là thông số", () => {
    const sp = { ...SP, ten: "DJPOWER DJ-200", thongSo: [{ ten: "Model", giaTri: "DJ-200 Mini Haze Machine", trangThai: "chua-doi-chieu" }] };
    expect(giaTriCam(sp)).toEqual([]);
  });
  it("số trần / số + đơn vị trùng số trong tên vẫn là giá trị cấm", () => {
    const sp = { ...SP, ten: "Mẫu 60", thongSo: [{ ten: "Công suất", giaTri: "60 W", trangThai: "chua-doi-chieu" }, { ten: "Mã", giaTri: "60W", trangThai: "chua-doi-chieu" }] };
    expect(giaTriCam(sp)).toEqual(["60 w", "60w"]);
  });
  it("JSON-LD: lá kiểu số cũng được kiểm", () => {
    const sp = { ...SP, thongSo: [...SP.thongSo, { ten: "Quang thông", giaTri: "2200", trangThai: "chua-doi-chieu" }] };
    expect(loiCua(trang("x", "") + ld({ "@type": "Product", weight: 2200, additionalProperty: [{ name: "Điện áp", value: "220 V" }] }), sp).join()).toMatch(/JSON-LD/);
  });
  it("dòng nguồn: chỉ tên + phiên bản tài liệu; số khác → lỗi", () => {
    const sp = { ...SP, tenNguon: ["H5 Specifications", "V1.17.0, 30/05/2026"] };
    const ok =
      trang("x", '<p data-nguon="">Theo tài liệu hãng: H5 Specifications (V1.17.0, 30/05/2026).</p>') +
      ld({ "@type": "Product", additionalProperty: [{ name: "Điện áp", value: "220 V" }] });
    expect(loiCua(ok, sp)).toEqual([]);
    expect(loiCua(ok.replace("Specifications (", "Specifications 2200 lumen ("), sp).join()).toMatch(/dòng nguồn/);
  });
  it("tải về có liên kết không phải catalog của sản phẩm → lỗi", () => {
    expect(loiCua(trang("x", '<section aria-labelledby="tai-ve"><a href="/a.pdf">Tài liệu lạ (PDF)</a></section>')).join()).toMatch(/liên kết lạ/);
  });
});
