import { describe, expect, it } from "vitest";

import { cachGoiSanPham, ganLienKetSanPham, taoBoKhop, type SpLienKet } from "@/lib/lienKetSanPham";

const KHO: SpLienKet[] = [
  { ten: "PIXELHUE U5 MINI", slug: "pixelhue-u5-mini", hang: "Pixelhue" },
  { ten: "PixelHue U5", slug: "pixelhue-u5", hang: "Pixelhue" },
  { ten: "PixelHue U5 Pro", slug: "pixelhue-u5-pro", hang: "Pixelhue" },
  { ten: "PIXELHUE P10", slug: "pixelhue-p10", hang: "Pixelhue" },
  { ten: "PIXELHUE GO 4K", slug: "pixelhue-go-4k", hang: "Pixelhue" },
  { ten: "NovaStar H2", slug: "novastar-h2", hang: "NovaStar" },
  { ten: "NovaStar VC2", slug: "novastar-vc2", hang: "NovaStar" },
  { ten: "NovaStar VC24", slug: "novastar-vc24", hang: "NovaStar" },
  { ten: "NovaStar VX600", slug: "novastar-vx600", hang: "NovaStar" },
  { ten: "NovaStar VX600 Pro", slug: "novastar-vx600-pro", hang: "NovaStar" },
  { ten: "NovaStar MSD300", slug: "novastar-msd300", hang: "NovaStar" },
  { ten: "NovaStar MSD300-1", slug: "novastar-msd300-1", hang: "NovaStar" },
  { ten: "NovaStar MX40 Pro", slug: "novastar-mx40-pro", hang: "NovaStar" },
  { ten: "Cabin Led Ledman KCII P1.2 Indoor", slug: "cabin-kcii-p12", hang: "Ledman" },
  { ten: "Module Led Ledman KCII P1.2 Indoor", slug: "module-kcii-p12", hang: "Ledman" },
  { ten: "Cabin Led BOE BYH015 Pro P1.5", slug: "boe-byh015-pro-p1-5", hang: "BOE" },
];
const bo = taoBoKhop(KHO);
const gan = (html: string) => ganLienKetSanPham(html, bo, (s) => `/${s}/`);

describe("lienKetSanPham", () => {
  it("danh sách trưng bày: link đúng từng sản phẩm, PRAVI không có trong kho để nguyên", () => {
    const r = gan(
      "<ul><li>Bộ điều khiển sự kiện <strong>PixelHue U5 MINI</strong>.</li><li>Bộ điều khiển sự kiện <strong>PixelHue U5</strong>.</li>" +
        "<li>Bộ xử lý hình ảnh <strong>PixelHue P10</strong>.</li><li>Video Switcher <strong>PIXELHUE GO 4K</strong>.</li>" +
        "<li>Bộ xử lý LED <strong>NovaStar VX600 Pro</strong>.</li><li>Cabin màn hình LED <strong>PRAVI</strong>.</li></ul>",
    );
    expect(r.da.map((d) => d.slug)).toEqual(["pixelhue-u5-mini", "pixelhue-u5", "pixelhue-p10", "pixelhue-go-4k", "novastar-vx600-pro"]);
    expect(r.html).toContain('<strong><a href="/pixelhue-u5-mini/" class="lk-sp" data-lk="san-pham">PixelHue U5 MINI</a></strong>');
    expect(r.html).toContain("<strong>PRAVI</strong>");
  });

  it("không khớp nhầm mã gần giống", () => {
    expect(gan("<p>NovaStar VC24 và NovaStar VC2.</p>").da.map((d) => d.slug)).toEqual(["novastar-vc24", "novastar-vc2"]);
    expect(gan("<p>Dùng MSD300-1 cho màn nhỏ.</p>").da.map((d) => d.slug)).toEqual(["novastar-msd300-1"]);
    expect(gan("<p>NovaStar H2 Pro mới ra.</p>").da).toEqual([]);
    expect(gan("<p>PixelHue U5 Ultra</p>").da).toEqual([]);
  });

  it("mã ngắn phải có tên hãng; P10 đứng riêng là khoảng cách điểm ảnh", () => {
    expect(gan("<p>Màn P10 ngoài trời dùng bộ H2.</p>").da).toEqual([]);
    expect(gan("<p>Bộ VX600 Pro đủ cho màn này.</p>").da.map((d) => d.slug)).toEqual(["novastar-vx600-pro"]);
  });

  it("cách gọi trùng hai sản phẩm thì bỏ", () => {
    expect(cachGoiSanPham(KHO[13]!)).toContain("Ledman KCII P1.2");
    expect(gan("<p>Ledman KCII P1.2 cho phòng họp.</p>").da).toEqual([]);
    expect(gan("<p>BOE BYH015 Pro cho phòng họp.</p>").da.map((d) => d.slug)).toEqual(["boe-byh015-pro-p1-5"]);
  });

  it("chỉ lần nhắc đầu, không link tiêu đề, không đè link sẵn có", () => {
    const r = gan('<h2>NovaStar H2 là gì</h2><p>NovaStar H2 rất mạnh. NovaStar H2 lần nữa.</p>');
    expect(r.html).toBe('<h2>NovaStar H2 là gì</h2><p><a href="/novastar-h2/" class="lk-sp" data-lk="san-pham">NovaStar H2</a> rất mạnh. NovaStar H2 lần nữa.</p>');
    expect(gan('<p><a href="/khac/">NovaStar MX40 Pro</a> và NovaStar MX40 Pro.</p>').da.length).toBe(1);
    expect(gan('<p><a href="https://skv.lighting/novastar-mx40-pro/">xem</a> NovaStar MX40 Pro.</p>').da).toEqual([]);
  });

  it("tên chung chung (không hãng, không mã) không tự gắn", () => {
    const b2 = taoBoKhop([...KHO, { ten: "Màn hình LED COB", slug: "man-hinh-led-cob", hang: "Chưa rõ hãng" }]);
    expect(ganLienKetSanPham("<p>Màn hình LED COB bền hơn SMD.</p>", b2, (s) => `/${s}/`).da).toEqual([]);
  });

  it("chịu &nbsp; giữa hãng và mã", () => {
    expect(gan("<p>NovaStar&nbsp;H2</p>").da.map((d) => d.slug)).toEqual(["novastar-h2"]);
  });
});
