/** T050 — đúng bảng ví dụ của contracts/bao-gia-api.md. */
import { describe, expect, it } from "vitest";

import { chuanHoaSoDienThoai, docDienTich, giaTriLuaChon, KHI_NAO_CAN, kiemBaoGia, LOAI_CONG_TRINH, LOI_DIEN_TICH, LOI_SO_DIEN_THOAI, nhanLuaChon } from "@/lib/kiemSoDienThoai";

describe("số điện thoại", () => {
  it.each(["0912 345 678", "0912.345.678", "(024) 3856 1234", "+84 912 345 678", "84912345678"])("hợp lệ: %s", (s) => {
    expect(chuanHoaSoDienThoai(s)).not.toBeNull();
  });
  it.each(["912345678", "09123", "0912 345 678 999", "abc", ""])("không hợp lệ: %s", (s) => {
    expect(chuanHoaSoDienThoai(s)).toBeNull();
  });
  it("chuẩn hóa bỏ dấu", () => {
    expect(chuanHoaSoDienThoai("+84 912 345 678")).toBe("84912345678");
    expect(chuanHoaSoDienThoai("(024) 3856 1234")).toBe("02438561234");
  });
});

describe("diện tích", () => {
  it("nhận số, một dấu thập phân, 0–10.000", () => {
    expect(docDienTich("7,5")).toBe(7.5);
    expect(docDienTich("12")).toBe(12);
    expect(docDienTich("10000")).toBe(10000);
    expect(docDienTich("")).toBeNull();
  });
  it.each(["-5", "1,2,3", "abc", "10000,5"])("sai: %s", (s) => expect(docDienTich(s)).toBeUndefined());
});

describe("kiemBaoGia", () => {
  it("đúng hợp đồng", () => {
    const r = kiemBaoGia({ soDienThoai: "0912 345 678", loaiCongTrinh: "Hội trường", dienTich: "7,5", khiNaoCan: "1–3 tháng tới", trangGui: "/novastar-h5/" });
    expect(r).toMatchObject({ ok: true, duLieu: { soDienThoai: "0912345678", loaiCongTrinh: "Hội trường", dienTich: 7.5, khiNaoCan: "1–3 tháng tới", trangGui: "/novastar-h5/" } });
  });
  it("gom lỗi từng ô, giá trị ngoài danh sách bị từ chối", () => {
    const r = kiemBaoGia({ soDienThoai: "abc", dienTich: "-5", loaiCongTrinh: "Nhà kho" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.loi.soDienThoai).toBe(LOI_SO_DIEN_THOAI);
      expect(r.loi.dienTich).toBe(LOI_DIEN_TICH);
      expect(r.loi.loaiCongTrinh).toBeTruthy();
    }
  });
  it("trangGui chỉ nhận đường dẫn nội bộ", () => {
    const r = kiemBaoGia({ soDienThoai: "0912345678", trangGui: "https://evil.example/" });
    expect(r.ok && r.duLieu.trangGui).toBeNull();
  });
});

describe("giá trị lưu của lựa chọn", () => {
  it("không dấu, hợp lệ làm tên enum GraphQL, đổi ngược được", () => {
    for (const n of [...LOAI_CONG_TRINH, ...KHI_NAO_CAN]) {
      const v = giaTriLuaChon(n);
      expect(v).toMatch(/^[a-z0-9-]+$/);
      expect(nhanLuaChon(v)).toBe(n);
    }
    expect(giaTriLuaChon("1–3 tháng tới")).toBe("1-3-thang-toi");
    expect(new Set([...LOAI_CONG_TRINH, ...KHI_NAO_CAN].map(giaTriLuaChon)).size).toBe(LOAI_CONG_TRINH.length + KHI_NAO_CAN.length);
  });
});

/** T113 — trường ngữ cảnh của form báo giá theo sườn (tùy chọn ở máy chủ). */
describe("kiemBaoGia: trường ngữ cảnh T113", () => {
  it("nhận đủ trường, chuẩn hóa, bỏ ký tự điều khiển nhưng giữ xuống dòng", () => {
    const kq = kiemBaoGia({ soDienThoai: "0912345678", hoTen: "  Anh Minh ", moTa: "Hội trường 300 chỗ\nCần trong tháng", sanPham: "Novastar H5", soLuong: "4", moiTruong: "Trong nhà", khuVuc: "Bắc Ninh" });
    expect(kq.ok).toBe(true);
    if (!kq.ok) return;
    expect(kq.duLieu).toMatchObject({ hoTen: "Anh Minh", moTa: "Hội trường 300 chỗ\nCần trong tháng", sanPham: "Novastar H5", soLuong: 4, moiTruong: "Trong nhà", khuVuc: "Bắc Ninh" });
  });
  it("chỉ số điện thoại vẫn hợp lệ (form trang chủ không đổi)", () => {
    const kq = kiemBaoGia({ soDienThoai: "0912345678" });
    expect(kq.ok && kq.duLieu.hoTen === null && kq.duLieu.soLuong === null).toBe(true);
  });
  it("sai → lỗi cạnh ô", () => {
    const kq = kiemBaoGia({ soDienThoai: "0912345678", soLuong: "2,5", moiTruong: "Dưới nước", hoTen: "x".repeat(101) });
    expect(kq.ok).toBe(false);
    if (kq.ok) return;
    expect(Object.keys(kq.loi).sort()).toEqual(["hoTen", "moiTruong", "soLuong"]);
  });
  it("Fable X-01: form có ô họ tên mà để trống → lỗi ở máy chủ (gọi API thẳng cũng không lọt)", () => {
    const kq = kiemBaoGia({ soDienThoai: "0912345678", hoTen: "   " });
    expect(kq.ok).toBe(false);
    if (kq.ok) return;
    expect(Object.keys(kq.loi)).toEqual(["hoTen"]);
  });
});

describe("form nhanh ở nút nổi (28/11): số điện thoại + loại sản phẩm", () => {
  it("thiếu loại sản phẩm → lỗi loaiSanPham", () => {
    const kq = kiemBaoGia({ soDienThoai: "0912345678", loaiSanPham: "" });
    expect(kq.ok).toBe(false);
    if (kq.ok) return;
    expect(Object.keys(kq.loi)).toEqual(["loaiSanPham"]);
  });
  it("đủ hai ô → lưu loại + sản phẩm đang xem vào sanPham", () => {
    const kq = kiemBaoGia({ soDienThoai: "0912345678", loaiSanPham: "Màn hình LED", sanPham: "Màn hình Led P1.25 trong nhà" });
    expect(kq.ok).toBe(true);
    if (!kq.ok) return;
    expect(kq.duLieu.sanPham).toBe("Màn hình LED · Màn hình Led P1.25 trong nhà");
    expect(kq.duLieu.hoTen).toBeNull();
  });
  it("form /bao-gia/ không gửi loaiSanPham → không bắt buộc", () => {
    expect(kiemBaoGia({ soDienThoai: "0912345678", sanPham: "H2" }).ok).toBe(true);
  });
});
