import { describe, expect, it } from "vitest";

import {
  docCongEthernet,
  docCongSuatDien,
  docDieuKienTT,
  docSoVi,
  docTaiDiemAnh,
  hopDieuKienTT,
  nhanChipTT,
  suyThuocTinhTheoLoai,
  tinhOThongSo,
} from "../../src/lib/hoSoLoc";
import type { CayNhom, NutNhom } from "../../src/lib/cayNhom";
import type { HangThongSo } from "../../src/lib/thongSoCongKhai";

const h = (ten: string, giaTri: string, donVi?: string, trangThai: HangThongSo["trangThai"] = "da-doi-chieu"): HangThongSo => ({ ten, giaTri, donVi, trangThai });

describe("đọc số kiểu Việt/Anh", () => {
  it("nghìn, thập phân, nguyên; '1,050' mơ hồ", () => {
    expect(docSoVi("2.000 W")).toBe(2000);
    expect(docSoVi("650.000 điểm ảnh")).toBe(650000);
    expect(docSoVi("10.4 triệu")).toBe(10.4);
    expect(docSoVi("6,5 triệu")).toBe(6.5);
    expect(docSoVi("35389440")).toBe(35389440);
    expect(docSoVi("1,050 W")).toBeNull();
    expect(docSoVi("không")).toBeNull();
  });
});

describe("tải điểm ảnh của cả máy (giá trị thật của bộ xử lý)", () => {
  it("triệu pixel / điểm ảnh, số kèm đơn vị tách riêng", () => {
    expect(docTaiDiemAnh([h("Khả năng tải", "10.4 triệu pixel – (W-H) 16.384-8192 pixel.")])).toEqual([10_400_000]);
    expect(docTaiDiemAnh([h("Dung lượng tải tối đa", "13", "triệu điểm ảnh")])).toEqual([13_000_000]);
    expect(docTaiDiemAnh([h("Dung lượng tải tối đa mỗi máy", "6,5", "triệu điểm ảnh")])).toEqual([6_500_000]);
    expect(docTaiDiemAnh([h("Dung lượng tải tối đa", "650.000", "điểm ảnh")])).toEqual([650_000]);
    expect(docTaiDiemAnh([h("Sức tải tối đa của thiết bị", "35389440", "pixel")])).toEqual([35_389_440]);
    expect(docTaiDiemAnh([h("Khả năng tải", "650.000 Pixel")])).toEqual([650_000]);
  });
  it("bỏ tải mỗi cổng, 4Kx2K, hàng chưa đối chiếu", () => {
    expect(docTaiDiemAnh([h("Sức tải tối đa mỗi cổng Ethernet (8bit@60Hz)", "659722", "pixel")])).toEqual([]);
    expect(docTaiDiemAnh([h("Dung lượng mỗi cổng Ethernet", "650.000", "điểm ảnh")])).toEqual([]);
    expect(docTaiDiemAnh([h("Khả năng tải", "4Kx2K")])).toEqual([]);
    expect(suyThuocTinhTheoLoai([h("Khả năng tải", "13 triệu pixel", undefined, "chua-doi-chieu")])).toEqual({});
  });
  it("hai hàng tải theo cổng vào (DP/HDMI, DVI) → hai giá trị", () => {
    expect(docTaiDiemAnh([h("Sức tải tối đa (DP/HDMI)", "8800000", "pixel"), h("Sức tải tối đa (DVI)", "8300000", "pixel")])).toEqual([8_300_000, 8_800_000]);
  });
});

describe("số cổng Ethernet ra", () => {
  it("các cách ghi thật", () => {
    expect(docCongEthernet([h("Cổng đầu ra", "16x Gigabit Ethernet")])).toEqual([16]);
    expect(docCongEthernet([h("Số cổng Gigabit Ethernet ra", "20", "cổng")])).toEqual([20]);
    expect(docCongEthernet([h("Cổng Ethernet ra", "1 cổng Gigabit")])).toEqual([1]);
    expect(docCongEthernet([h("Cổng ra", "6 Ethernet Gigabit, 2 cổng quang")])).toEqual([6]);
    expect(docCongEthernet([h("Cổng Ethernet Gigabit", "16 cổng mang – 4 cổng quang")])).toEqual([16]);
    expect(docCongEthernet([h("Số cổng Ethernet 5Gbps ra", "16")])).toEqual([16]);
  });
  it("bỏ cổng quang, HDMI, DVI, âm thanh, không có số", () => {
    expect(docCongEthernet([h("Cổng quang OPT ra", "2 (không kèm module quang)")])).toEqual([]);
    expect(docCongEthernet([h("Cổng đầu ra", "8xDVI, 1xDPloop, 1xGenlock")])).toEqual([]);
    expect(docCongEthernet([h("Số cổng HDMI 1.3 ra", "4")])).toEqual([]);
    expect(docCongEthernet([h("Cổng ra âm thanh", "1 jack 3,5 mm")])).toEqual([]);
    expect(docCongEthernet([h("Cổng tín hiệu ra", "Gigabit Ethernet, 1x Audio.")])).toEqual([]);
    expect(docCongEthernet([h("Số cổng ra tối đa", "H15: 40 · H15 Enhanced: 64")])).toEqual([]);
  });
});

describe("công suất điện cả máy", () => {
  it("các cách ghi thật của máy khói, đèn Par", () => {
    expect(docCongSuatDien([h("Công suất tiêu thụ tổng", "2.000", "W")])).toEqual([2000]);
    expect(docCongSuatDien([h("Công suất", "2.200 W")])).toEqual([2200]);
    expect(docCongSuatDien([h("Công suất", "180w")])).toEqual([180]);
    expect(docCongSuatDien([h("Công suất tiêu thụ tối đa", "180W")])).toEqual([180]);
    expect(docCongSuatDien([h("Công suất tiêu thụ tổng", "2600", "W")])).toEqual([2600]);
  });
  it("bỏ công suất LED, hệ số công suất, danh sách mức, W/m²", () => {
    expect(docCongSuatDien([h("Công suất mỗi LED", "3", "W"), h("Tổng công suất LED", "63", "W"), h("Công suất tiêu thụ tổng", "1.500", "W")])).toEqual([1500]);
    expect(docCongSuatDien([h("Hệ số công suất", "0.56")])).toEqual([]);
    expect(docCongSuatDien([h("Công suất LED", "5W x 24pcs")])).toEqual([]);
    expect(docCongSuatDien([h("Công suất", "15-25-35-50-80-100-150W")])).toEqual([]);
    expect(docCongSuatDien([h("Công suất trung bình", "100", "W/m²")])).toEqual([]);
  });
});

/** Cây nhỏ: Bộ xử lý & điều khiển (1) › Bộ xử lý hình ảnh (2), Card nhận (3); Thiết bị hiệu ứng (4) › Máy tạo khói (5). */
function cay(): CayNhom {
  const ds: NutNhom[] = [
    { id: 1, ten: "Bộ xử lý hình ảnh & điều khiển", slug: "bo-xu-ly-hinh-anh-va-dieu-khien", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 2, ten: "Bộ xử lý hình ảnh", slug: "bo-xu-ly-hinh-anh", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 3, ten: "Card nhận", slug: "card-led", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 4, ten: "Thiết bị hiệu ứng", slug: "thiet-bi-hieu-ung-san-khau", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 5, ten: "Máy tạo khói", slug: "may-tao-khoi", cha: 4, loaiNhom: "loai-thiet-bi", thuTu: 1 },
  ];
  const theoId = new Map(ds.map((n) => [n.id, n]));
  const con = (id: number | null) => ds.filter((n) => n.cha === id);
  const conChau = (id: number): number[] => [id, ...con(id).flatMap((c) => conChau(c.id))];
  const chuoiCha = (id: number) => {
    const out: NutNhom[] = [];
    for (let n = theoId.get(id); n; n = n.cha === null ? undefined : theoId.get(n.cha)) out.unshift(n);
    return out;
  };
  return { theoId, con, conChau, chuoiCha } as unknown as CayNhom;
}

const TRIEU = 1_000_000;
const sp = (id: number, nhomChinh: number, tt: Record<string, number[]> = {}) => ({ id, nhomChinh, tt });

describe("điều kiện thông số theo loại", () => {
  const c = cay();
  const ds = [sp(1, 2, { tai: [2.6 * TRIEU] }), sp(2, 2, { tai: [10.4 * TRIEU] }), sp(3, 2), sp(4, 3, { tai: [262144] }), sp(5, 5, { cs: [1500] })];
  it("URL: chỉ khóa và mã khoảng có trong hồ sơ", () => {
    expect(docDieuKienTT({ "f.bxl.tai": ["8-13", "la", "8-13"], "f.la.x": "1", "f.khoi.cs": "1000-2000" })).toEqual({ "f.bxl.tai": ["8-13"], "f.khoi.cs": ["1000-2000"] });
  });
  it("lọc tải bộ xử lý: chỉ thu hẹp bộ xử lý; card nhận, máy khói giữ nguyên; bộ xử lý thiếu dữ liệu bị loại", () => {
    const d = { "f.bxl.tai": ["8-13"] };
    expect(ds.filter((x) => hopDieuKienTT(x, d, c)).map((x) => x.id)).toEqual([2, 4, 5]);
  });
  it("hai khoảng trong một ô là HOẶC", () => {
    const d = { "f.bxl.tai": ["1-4", "8-13"] };
    expect(ds.filter((x) => hopDieuKienTT(x, d, c)).map((x) => x.id)).toEqual([1, 2, 4, 5]);
  });
  it("chip ghi đủ loại và khoảng", () => {
    expect(nhanChipTT("f.bxl.tai", "8-13")).toBe("Bộ xử lý hình ảnh · Tải: từ 8 đến dưới 13 triệu");
  });
  it("ô chỉ hiện khi đạt ngưỡng (≥5 sp, ≥50 % có dữ liệu, ≥2 khoảng); ô đang chọn luôn hiện", () => {
    const it6 = [1, 2, 3, 4, 5, 6].map((i) => sp(i, 2, i <= 3 ? { tai: [i * 3 * TRIEU] } : {}));
    expect(tinhOThongSo(it6, {}, c, () => it6).map((o) => o.url)).toEqual(["f.bxl.tai"]);
    const it4 = it6.slice(0, 4);
    expect(tinhOThongSo(it4, {}, c, () => it4)).toEqual([]);
    expect(tinhOThongSo(it4, { "f.bxl.tai": ["tu-13"] }, c, () => it4).map((o) => o.url)).toEqual(["f.bxl.tai"]);
    const it2dl = [1, 2, 3, 4, 5, 6].map((i) => sp(i, 2, i <= 2 ? { tai: [3 * TRIEU] } : {}));
    expect(tinhOThongSo(it2dl, {}, c, () => it2dl)).toEqual([]);
  });
});
