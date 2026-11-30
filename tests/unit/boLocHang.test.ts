import { describe, expect, it } from "vitest";

import { chuMa, chuoiHang, coLocHang, docThamSoHang, loaiCua, seriesCuaHang, tinhLocHang } from "@/lib/boLocHang";
import type { SpLoc } from "@/lib/boLocSanPham";
import type { CayNhom, NutNhom } from "@/lib/cayNhom";

// Cây giống NovaStar thật: loại thiết bị (BXL & ĐK → Bộ xử lý, Card nhận) và nhóm hãng (NovaStar → 2 dòng lớn + 2 series).
const NUT: NutNhom[] = [
  { id: 1, ten: "Bộ xử lý hình ảnh & điều khiển", slug: "bxl-dk", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 1 },
  { id: 2, ten: "Bộ xử lý hình ảnh", slug: "bo-xu-ly-hinh-anh", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 1 },
  { id: 3, ten: "Card nhận", slug: "card-nhan", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 2 },
  { id: 10, ten: "NovaStar", slug: "novastar", cha: null, loaiNhom: "hang", thuTu: 1 },
  { id: 11, ten: "Bộ xử lý hình ảnh NovaStar", slug: "bo-xu-ly-hinh-anh-novastar", cha: 10, loaiNhom: "dong", thuTu: 1 },
  { id: 12, ten: "Card màn hình LED NovaStar", slug: "card-man-hinh-led-novastar", cha: 10, loaiNhom: "dong", thuTu: 2 },
  { id: 13, ten: "VX-Series", slug: "vx-series", cha: 10, loaiNhom: "dong", thuTu: 3 },
  { id: 14, ten: "H-Series", slug: "h-series", cha: 10, loaiNhom: "dong", thuTu: 4 },
];
const theoId = new Map(NUT.map((n) => [n.id, n]));
const cay: CayNhom = {
  theoId,
  con: (id) => NUT.filter((n) => n.cha === id),
  chuoiCha: (id) => {
    const out: NutNhom[] = [];
    for (let n = theoId.get(id); n; n = n.cha === null ? undefined : theoId.get(n.cha)) out.unshift(n);
    return out;
  },
  conChau: (id) => {
    const out = [id];
    for (let i = 0; i < out.length; i++) NUT.filter((n) => n.cha === out[i]).forEach((n) => out.push(n.id));
    return out;
  },
};
const sp = (id: number, ten: string, chinh: number, nhom: number[]): SpLoc => ({ id, ten, nhomChinh: chinh, nhom: [10, ...nhom], thuongHieu: 1 });
const DS: SpLoc[] = [
  sp(1, "NovaStar VX400", 2, [11, 13]),
  sp(2, "NovaStar VX1000", 2, [11, 13]),
  sp(3, "NovaStar VX1000 Pro", 2, [11, 13]),
  sp(4, "NovaStar H2", 2, [11, 14]),
  sp(5, "NovaStar H5", 2, [11, 14]),
  sp(6, "NovaStar MCTRL4K", 2, [11]),
  sp(7, "NovaStar A10s Pro", 3, [12]),
  sp(8, "NovaStar MRV416", 3, [12]),
];
const t0 = { loai: null, dong: null, q: "", trang: 1 };

describe("boLocHang", () => {
  it("đọc và ghi tham số URL; giá trị lạ bị bỏ", () => {
    expect(docThamSoHang({ loai: "card-nhan", dong: "VX SERIES", q: "  vx  1000 ", trang: "3" })).toEqual({ loai: "card-nhan", dong: null, q: "vx 1000", trang: 3 });
    expect(chuoiHang({ loai: "card-nhan", q: "h5", trang: 1 })).toBe("?loai=card-nhan&q=h5");
    expect(chuoiHang({ dong: "vx-series", trang: 2 })).toBe("?dong=vx-series&trang=2");
    expect(coLocHang({ q: "vx" })).toBe(true);
    expect(coLocHang({ trang: "2" })).toBe(false);
  });
  it("loại thiết bị theo nhóm chính; series là nhóm con của hãng nằm gọn trong dòng lớn", () => {
    expect(loaiCua(DS[0], cay)?.slug).toBe("bo-xu-ly-hinh-anh");
    expect(loaiCua(DS[6], cay)?.slug).toBe("card-nhan");
    expect(seriesCuaHang(DS, cay, 10).map((s) => s.slug)).toEqual(["vx-series", "h-series"]);
  });
  it("số đếm khớp danh sách; tổ hợp vô nghĩa không hiện", () => {
    const r = tinhLocHang(DS, { ...t0, loai: "card-nhan" }, cay, 10);
    expect(r.kq.map((x) => x.id)).toEqual([7, 8]);
    expect(r.dong).toEqual([]); // không series nào có card nhận
    expect(r.loai.find((x) => x.giaTri === "bo-xu-ly-hinh-anh")?.so).toBe(6);
    const v = tinhLocHang(DS, { ...t0, dong: "vx-series" }, cay, 10);
    expect(v.kq).toHaveLength(3);
    expect(v.loai).toEqual([{ giaTri: "bo-xu-ly-hinh-anh", nhan: "Bộ xử lý hình ảnh", so: 3 }]);
    for (const l of v.loai) expect(tinhLocHang(DS, { ...t0, dong: "vx-series", loai: l.giaTri }, cay, 10).kq).toHaveLength(l.so);
  });
  it("tìm mã không phân biệt hoa thường, khoảng trắng, dấu gạch", () => {
    expect(chuMa("NovaStar VX-1000 Pro")).toBe("novastarvx1000pro");
    expect(tinhLocHang(DS, { ...t0, q: "vx 1000" }, cay, 10).kq.map((x) => x.id)).toEqual([2, 3]);
    expect(tinhLocHang(DS, { ...t0, q: "zzz" }, cay, 10).kq).toEqual([]);
  });
});
