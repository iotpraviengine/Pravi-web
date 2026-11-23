import { describe, expect, it } from "vitest";

import { chuanHoaNoiDungCu } from "@/lib/noiDungCu";

const BAI = `<strong>KU20</strong> là bộ điều khiển màn hình LED với 6 cổng Ethernet. Bộ này có 1 cổng HDMI vào. Vậy KU20 có gì? hãy cùng SKV tìm hiểu nhé.
<br>
<br>https://www.youtube.com/watch?v=EbLiB3HGvJQ
<br><h2>Chứng nhận</h2>
<br>Đạt CE, FCC.
<br>
<br>>>> Xem nhiều hơn: <a href="/novastar/">bộ điều khiển novastar</a>
<br><ul>
<br> 	<li>Đầu vào 10-bit</li>
<br></ul>
<br><table><tr><td>Công suất</td><td>25 W</td></tr></table>
<br><iframe src="https://www.youtube.com/embed/abcdefghijk?autoplay=1"></iframe>
<br>Với tư cách là đơn vị phân phối chính hãng, SKV cam kết mang đến sản phẩm tốt.
<br>
<br><blockquote>>>> Xem nhiều hơn: <a href="/den-san-khau/">đèn</a></blockquote>
<br><h2>SKV Lighting – Nhà phân phối KU20 chính hãng</h2>
<br>SKV cam kết 100% chính hãng. Liên hệ ngay 0968 240 789.`;

describe("chuẩn hoá nội dung web cũ", () => {
  const r = chuanHoaNoiDungCu(BAI, { boBang: true });
  it("dựng đoạn từ <br> kiểu WordPress và lấy đoạn mở đầu làm mô tả ngắn (bỏ câu 'hãy cùng SKV')", () => {
    expect(r.doanDau).toBe("KU20 là bộ điều khiển màn hình LED với 6 cổng Ethernet. Bộ này có 1 cổng HDMI vào.");
    expect(r.html).toContain("<p>Đạt CE, FCC.</p>");
    expect(r.html).toContain("<ul><li>Đầu vào 10-bit</li></ul>");
  });
  it("bỏ link thô, dòng 'Xem nhiều hơn', bảng cũ, khối quảng cáo cuối bài", () => {
    expect(r.html).not.toMatch(/youtube\.com/);
    expect(r.html).not.toMatch(/Xem nhiều hơn/);
    expect(r.html).not.toMatch(/<table/);
    expect(r.html).not.toMatch(/Nhà phân phối|cam kết|0968/);
    expect(r.html).not.toMatch(/<iframe|<blockquote/);
  });
  it("hạ cấp tiêu đề dưới h2 của khối", () => {
    expect(r.html).toContain("<h3>Chứng nhận</h3>");
  });
  it("giữ bảng khi nội dung đã duyệt (boBang=false)", () => {
    expect(chuanHoaNoiDungCu(BAI).html).toMatch(/<table/);
  });
});
