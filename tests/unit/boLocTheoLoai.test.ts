import { describe, expect, it } from "vitest";

import { chuoiNhieu, coLocNhieu, docThamSoNhieu, tinhNhieu } from "../../src/lib/boLocNhieu";
import { chuoiLoc, docThamSo, tinhBoLoc, type NguCanh, type SpLoc } from "../../src/lib/boLocSanPham";
import type { CayNhom, NutNhom } from "../../src/lib/cayNhom";

/** Bộ xử lý & điều khiển (1) › Bộ xử lý hình ảnh (2), Card nhận (3); Linh kiện màn LED (4) › Cabin (5). */
function cay(): CayNhom {
  const ds: NutNhom[] = [
    { id: 1, ten: "Bộ xử lý hình ảnh & điều khiển", slug: "bo-xu-ly-hinh-anh-va-dieu-khien", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 2, ten: "Bộ xử lý hình ảnh", slug: "bo-xu-ly-hinh-anh", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 3, ten: "Card nhận", slug: "card-led", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 4, ten: "Linh kiện màn LED", slug: "phu-kien-man-led", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 5, ten: "Cabin LED", slug: "cabin-led", cha: 4, loaiNhom: "loai-thiet-bi", thuTu: 1 },
  ];
  const theoId = new Map(ds.map((n) => [n.id, n]));
  const con = (id: number | null) => ds.filter((n) => n.cha === id).sort((a, b) => a.thuTu - b.thuTu);
  const conChau = (id: number): number[] => [id, ...con(id).flatMap((c) => conChau(c.id))];
  const chuoiCha = (id: number) => {
    const out: NutNhom[] = [];
    for (let n = theoId.get(id); n; n = n.cha === null ? undefined : theoId.get(n.cha)) out.unshift(n);
    return out;
  };
  return { theoId, con, conChau, chuoiCha };
}

const T = 1_000_000;
const nc: NguCanh = { cay: cay(), hangTheoSlug: new Map([["novastar", { ids: [100], ten: "NovaStar" }]]), phamVi: null };
// 6 bộ xử lý (5 có tải, 6 có cổng), 3 card nhận, 6 cabin có bước điểm ảnh.
const ds: SpLoc[] = [
  ...[0.65, 2.6, 3.9, 10.4, 13].map((t, i) => ({ id: 10 + i, ten: `BXL ${i}`, nhomChinh: 2, thuongHieu: 100, tt: { tai: [t * T], cong: [4 + i * 4] } })),
  { id: 15, ten: "BXL thiếu tải", nhomChinh: 2, thuongHieu: 100, tt: { cong: [2] } },
  ...[1, 2, 3].map((i) => ({ id: 20 + i, ten: `Card ${i}`, nhomChinh: 3, thuongHieu: 100 })),
  ...[1.5, 2.5, 3.9, 4, 6, 10].map((b, i) => ({ id: 30 + i, ten: `Cabin ${i}`, nhomChinh: 5, thuongHieu: 100, buoc: [b], moiTruong: "trong-nha" as const })),
];

describe("/san-pham/: thông số theo loại", () => {
  it("tích Bộ xử lý + Card nhận: không có ô Bước điểm ảnh; có ô tải điểm ảnh, cổng Ethernet ra của bộ xử lý", () => {
    const t = docThamSoNhieu({ nhom: "bo-xu-ly-hinh-anh-va-dieu-khien", loai: ["bo-xu-ly-hinh-anh", "card-led"] }, nc);
    const r = tinhNhieu(ds, t, nc);
    expect(r.buoc).toBeNull();
    expect(r.moiTruong).toBeNull();
    expect(r.thongSo.map((o) => o.url)).toEqual(["f.bxl.tai", "f.bxl.cong"]);
    expect(r.thongSo[0].phu).toBe("Có thông số ở 5/6 sản phẩm");
  });
  it("Linh kiện màn LED vẫn có Bước điểm ảnh; không có ô của bộ xử lý", () => {
    const r = tinhNhieu(ds, docThamSoNhieu({ nhom: "phu-kien-man-led" }, nc), nc);
    expect(r.buoc).not.toBeNull();
    expect(r.thongSo).toEqual([]);
  });
  it("lọc tải 8–13 triệu: chỉ thu hẹp bộ xử lý, card nhận còn; chip ghi đủ; có lối 'Chỉ xem Bộ xử lý'", () => {
    const t = docThamSoNhieu({ nhom: "bo-xu-ly-hinh-anh-va-dieu-khien", "f.bxl.tai": "8-13" }, nc);
    const r = tinhNhieu(ds, t, nc);
    expect(r.kq.map((x) => x.id).sort((a, b) => a - b)).toEqual([13, 21, 22, 23]);
    expect(r.chip.map((c) => c.nhan)).toContain("Bộ xử lý hình ảnh · Tải: từ 8 đến dưới 13 triệu");
    expect(r.ghiChuTT?.theoLoai).toEqual([
      { nhan: "Bộ xử lý hình ảnh", so: 1 },
      { nhan: "Card nhận", so: 3 },
    ]);
    expect(r.ghiChuTT?.chiXem.map((c) => chuoiNhieu(c.t))).toEqual(["?nhom=bo-xu-ly-hinh-anh-va-dieu-khien&loai=bo-xu-ly-hinh-anh&f.bxl.tai=8-13"]);
    expect(coLocNhieu(t)).toBe(true);
  });
  it("đổi sang nhóm không có bộ xử lý: điều kiện tải bị bỏ (một trạng thái, một URL)", () => {
    const r = tinhNhieu(ds, docThamSoNhieu({ nhom: "phu-kien-man-led", "f.bxl.tai": "8-13" }, nc), nc);
    expect(r.t.tt).toEqual({});
    expect(r.kq).toHaveLength(6);
  });
  it("chưa chọn nhóm: không ô thông số nào", () => {
    expect(tinhNhieu(ds, docThamSoNhieu({}, nc), nc).thongSo).toEqual([]);
  });
});

describe("trang nhóm: thông số theo loại", () => {
  it("trang Bộ xử lý hình ảnh: lọc tải, URL f.bxl.tai, bỏ khi về nhóm không có bộ xử lý", () => {
    const ncNhom = { ...nc, phamVi: 2 };
    const r = tinhBoLoc(ds, docThamSo({ "f.bxl.tai": "1-4" }), ncNhom);
    expect(r.kq.map((x) => x.id)).toEqual([11, 12]);
    expect(chuoiLoc(r.t)).toBe("?f.bxl.tai=1-4");
    const cabin = tinhBoLoc(ds, docThamSo({ "f.bxl.tai": "1-4" }), { ...nc, phamVi: 5 });
    expect(cabin.t.tt).toBeUndefined();
    expect(cabin.kq).toHaveLength(6);
  });
});
