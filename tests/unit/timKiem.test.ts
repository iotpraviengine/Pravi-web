import { describe, expect, it, vi } from "vitest";

vi.mock("@payload-config", () => ({ default: {} }));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const { chuanHoaTim, diemKhop } = await import("../../src/lib/timKiem");

const muc = (ten: string) => {
  const n = chuanHoaTim(ten);
  return { tu: n.split(" "), gon: n.replace(/ /g, "") };
};

/** T108 / sườn FR-018: "gõ H2 ra sản phẩm H2; gõ 'h 2', 'VC2' kiểu gì cũng hiểu". */
describe("tìm kiếm không phân biệt dấu, khoảng trắng", () => {
  it("chuẩn hóa dấu, đ, hoa thường, ký tự lạ", () => {
    expect(chuanHoaTim("Đèn Sân Khấu – Moving-Head")).toBe("den san khau moving head");
  });
  it("'h2', 'H2', 'h 2' đều khớp đúng mã NovaStar H2 (điểm cao nhất)", () => {
    for (const q of ["h2", "H2"]) expect(diemKhop(muc("NovaStar H2"), q), q).toBe(3);
    // "h 2", "H-2" tách khác cách viết trong tên → 2,8 (P7-03), vẫn trên mọi khớp "bắt đầu bằng" (H20 = 2).
    for (const q of ["h 2", " H-2 "]) expect(diemKhop(muc("NovaStar H2"), q), q).toBe(2.8);
  });
  it("khớp đúng xếp trên khớp đầu từ: H2 > H20", () => {
    expect(diemKhop(muc("NovaStar H2"), "h2")).toBeGreaterThan(diemKhop(muc("NovaStar H20"), "h2"));
    expect(diemKhop(muc("NovaStar H20"), "h2")).toBe(2);
  });
  it("vc2 khớp VC2; không dấu khớp có dấu", () => {
    expect(diemKhop(muc("Bộ xử lý NovaStar VC2"), "vc2")).toBe(3);
    expect(diemKhop(muc("Máy tạo khói 1500W"), "may tao khoi")).toBeGreaterThan(0);
  });
  it("'h 2' không kéo theo mục chỉ có chữ h và số 2 rời nhau", () => {
    expect(diemKhop(muc("Bàn điều khiển DMX-192"), "h 2")).toBe(0);
    expect(diemKhop(muc("Bàn Điều Khiển Ánh Sáng Grand MA 2 Pro"), "h 2")).toBe(0);
    expect(diemKhop(muc("Máy tạo khói DJPOWER 1500W"), "khoi 1500w")).toBe(1);
  });
  it("không khớp thì 0; truy vấn rỗng thì 0", () => {
    expect(diemKhop(muc("Đèn Par LED"), "vx1000")).toBe(0);
    expect(diemKhop(muc("Đèn Par LED"), "  ")).toBe(0);
  });
});
