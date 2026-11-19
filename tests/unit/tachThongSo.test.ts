import { describe, expect, it } from "vitest";

import { boBang, canDuyet, conSoLieuTrongVan, hangTuBang, tachDongNhan, tachSanPham } from "../../scripts/nhap-wordpress/tachThongSo";
import { phpUnserialize } from "../../scripts/nhap-wordpress/wp";

describe("hangTuBang", () => {
  it("bảng 2 cột có biểu tượng ✔️ ⭐", () => {
    const r = hangTuBang("<table><tr><td>✔️ Thương hiệu</td><td>⭐ Novastar</td></tr><tr><td>✔️ Model</td><td>⭐ H5</td></tr></table>");
    expect(r.map((h) => [h.ten, h.giaTri, h.trangThai])).toEqual([
      ["Thương hiệu", "Novastar", "chua-doi-chieu"],
      ["Model", "H5", "chua-doi-chieu"],
    ]);
  });
  it("giải mã ký tự HTML trong ô (&lt; &amp;)", () => {
    expect(hangTuBang("<table><tr><td>Độ ồn</td><td>&lt;45 dB(A) &amp; êm</td></tr></table>")[0].giaTri).toBe("<45 dB(A) & êm");
  });
  it("bảng 3 cột có nhóm rowspan và dòng tiêu đề", () => {
    const r = hangTuBang(
      '<table><tr><td colspan="3">Tổng thể</td></tr><tr><td rowspan="2">Điện</td><td>Đầu nối</td><td>AC 100-240V</td></tr><tr><td>Công suất</td><td>60 W</td></tr></table>',
    );
    expect(r.map((h) => [h.nhom, h.ten, h.giaTri])).toEqual([
      ["Điện", "Đầu nối", "AC 100-240V"],
      ["Điện", "Công suất", "60 W"],
    ]);
  });
});

describe("boBang / conSoLieuTrongVan / tachSanPham", () => {
  it("bỏ bảng và lời rao", () => {
    const h = boBang('<p><span style="color:red"><em><strong>Liên hệ ngay để có giá tốt nhất!</strong></em></span></p><table><tr><td>a</td><td>b</td></tr></table><p>Bộ xử lý video.</p>');
    expect(h).not.toContain("table");
    expect(h).not.toMatch(/Liên hệ ngay/);
    expect(h).toContain("Bộ xử lý video.");
  });
  it("phát hiện số liệu trong câu văn", () => {
    expect(conSoLieuTrongVan("<p>Độ sáng 800 nits, tần số 3840Hz</p>")).toBe(true);
    expect(conSoLieuTrongVan("<p>Bộ xử lý dùng cho hội trường.</p>")).toBe(false);
  });
  it("tách một sản phẩm, tab làm nhóm mặc định, bỏ trùng", () => {
    const k = tachSanPham(
      "<table><tr><td>Model</td><td>H5</td></tr></table>",
      "<p>Giới thiệu.</p><table><tr><td>Model</td><td>H5</td></tr></table>",
      [{ title: "Thông số kỹ thuật", content: "<table><tr><td>Nặng</td><td>17 kg</td></tr></table>" }],
    );
    expect(k.thongSo.map((h) => `${h.nhom ?? ""}|${h.ten}`)).toEqual(["|Model", "Thông số kỹ thuật|Nặng"]);
    expect(k.noiDung).toBe("<p>Giới thiệu.</p>");
    expect(k.canDuyetVan).toBe(false);
  });
});

describe("canDuyet", () => {
  it("bắt giá trị chưa đối chiếu có đơn vị lạ và dòng nhãn: số", () => {
    const ts = [{ ten: "Bước cảnh", giaTri: "600", trangThai: "chua-doi-chieu" as const }];
    expect(canDuyet("<p>Bàn có 600 bước cảnh.</p>", ts)).toBe(true);
    expect(canDuyet("<p>Cảnh chạy đồng thời: 10</p>", [])).toBe(true);
    expect(canDuyet("<p>Bàn điều khiển cho sân khấu nhỏ.</p>", ts)).toBe(false);
  });
});

describe("tachDongNhan", () => {
  it("dòng nhãn : số thành thông số, câu văn giữ lại", () => {
    const r = tachDongNhan("<p>Công suất : 15W<br>Điện áp :  175 ~ 240 VAC</p><p>Chế độ: Xoay tĩnh</p><p>Đèn chiếu logo cho cửa hàng.</p>");
    expect(r.thongSo.map((h) => [h.ten, h.giaTri])).toEqual([
      ["Công suất", "15W"],
      ["Điện áp", "175 ~ 240 VAC"],
    ]);
    expect(r.html).toContain("Chế độ: Xoay tĩnh");
    expect(r.html).toContain("Đèn chiếu logo cho cửa hàng.");
    expect(r.html).not.toContain("15W");
  });
});

describe("phpUnserialize", () => {
  it("độ dài chuỗi theo byte UTF-8", () => {
    const tieuDe = "Thông số kỹ thuật";
    const s = `a:1:{i:0;a:2:{s:5:"title";s:${Buffer.byteLength(tieuDe)}:"${tieuDe}";s:7:"content";s:6:"<p>x;</p>".length}}`;
    const dung = `a:1:{i:0;a:2:{s:5:"title";s:${Buffer.byteLength(tieuDe)}:"${tieuDe}";s:7:"content";s:9:"<p>x;</p>";}}`;
    void s;
    expect(phpUnserialize(dung)).toEqual({ 0: { title: tieuDe, content: "<p>x;</p>" } });
  });
});
