import { describe, expect, it } from "vitest";

import { docBuocDiemAnh, docMoiTruong, khoaHang, suyThuocTinh } from "../../src/lib/chuanHoaBoLoc";
import type { HangThongSo } from "../../src/lib/thongSoCongKhai";

/** Giá trị lấy đúng từ dữ liệu nhập WordPress (rà 23/11). */
describe("chuẩn hóa bước điểm ảnh", () => {
  it("các cách viết khác nhau cùng ra một số", () => {
    for (const v of ["P2.5", "P 2.5", "2.5mm", "2,5 mm", "2,5"]) expect(docBuocDiemAnh(v, "mm"), v).toEqual([2.5]);
  });
  it("đọc mọi bước của model nhiều phiên bản, bỏ trùng, tăng dần", () => {
    expect(docBuocDiemAnh("1,25; 1,5; 1,9; 2,6; 2,9; 3,9", "mm")).toEqual([1.25, 1.5, 1.9, 2.6, 2.9, 3.9]);
    expect(docBuocDiemAnh("P1.5625/P1.953/P2.5/P2.604")).toEqual([1.5625, 1.953, 2.5, 2.604]);
    expect(docBuocDiemAnh("2,97 (trong nhà); 2,97; 3,91; 4,81 (ngoài trời)", "mm")).toEqual([2.97, 3.91, 4.81]);
    expect(docBuocDiemAnh("3,9-7,8; 3,91; 5,95", "mm")).toEqual([3.9, 3.91, 5.95, 7.8]);
    expect(docBuocDiemAnh("40 × 40", "mm")).toEqual([40]);
  });
  it("đơn vị cm đổi ra mm; không có số → rỗng", () => {
    expect(docBuocDiemAnh("1", "cm")).toEqual([10]);
    expect(docBuocDiemAnh("—")).toEqual([]);
    expect(docBuocDiemAnh(null)).toEqual([]);
  });
});

describe("chuẩn hóa môi trường lắp đặt", () => {
  it("tiếng Việt và tiếng Anh của tài liệu hãng", () => {
    expect(["Trong nhà", "Fully Indoor", "Only Indoor"].map(docMoiTruong)).toEqual(["trong-nha", "trong-nha", "trong-nha"]);
    expect(["Both indoor and outdoor", "Indoor and Outdoor", "Indoor/Outdoor (-40°~60°)", "Trong nhà / ngoài trời"].map(docMoiTruong)).toEqual(["ca-hai", "ca-hai", "ca-hai", "ca-hai"]);
    expect(docMoiTruong("Ngoài trời")).toBe("ngoai-troi");
    expect(docMoiTruong("≥20000:1")).toBeNull();
  });
});

describe("suyThuocTinh: chỉ hàng đã đối chiếu, đúng tên hàng", () => {
  const h = (ten: string, giaTri: string, trangThai: HangThongSo["trangThai"] = "da-doi-chieu", donVi = "mm"): HangThongSo => ({ ten, giaTri, donVi, trangThai });
  it("bỏ hàng chưa đối chiếu; gộp nhiều hàng bước điểm ảnh", () => {
    expect(suyThuocTinh([h("Khoảng cách điểm ảnh", "2,5"), h("Pixel pitch", "P3.91"), h("Bước điểm ảnh", "10", "chua-doi-chieu")])).toEqual({ buoc: [2.5, 3.91], moiTruong: null });
  });
  it("'Độ tương phản môi trường', 'Nhiệt độ môi trường', 'Ứng dụng máy tính bảng' không phải môi trường lắp đặt", () => {
    expect(suyThuocTinh([h("Độ tương phản môi trường", "Indoor 5000:1"), h("Nhiệt độ môi trường tối đa", "40"), h("Ứng dụng máy tính bảng", "VICP")]).moiTruong).toBeNull();
    expect(suyThuocTinh([h("Môi trường lắp đặt", "Trong nhà")]).moiTruong).toBe("trong-nha");
    expect(suyThuocTinh([h("Môi trường sử dụng", "Fully Indoor"), h("Ứng dụng", "Outdoor")]).moiTruong).toBe("ca-hai");
  });
  it("không có thông số → rỗng", () => {
    expect(suyThuocTinh(null)).toEqual({ buoc: [], moiTruong: null });
  });
});

describe("khóa tên hãng", () => {
  it("cùng hãng khác cách viết cùng khóa", () => {
    expect(new Set(["NovaStar", "Novastar", "NOVASTAR", "Nova Star"].map(khoaHang)).size).toBe(1);
    expect(new Set(["G-Energy", "G-energy", "G Energy"].map(khoaHang)).size).toBe(1);
    expect(khoaHang("BOE")).not.toBe(khoaHang("BOE MLED"));
  });
});
