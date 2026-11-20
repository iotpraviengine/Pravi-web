import { describe, expect, it } from "vitest";

import { anCongTrinhChuaXacMinh, cauHoiCongKhai, daXacMinh, phanPhoiHien, xacMinhLaiKhiSua } from "../../src/fields/xacMinh";

/** T110–T112 (sườn, "Vòng đời một nội dung"): chưa xác minh thì không hiện; sửa phần đã xác minh thì xác minh lại. */
const chay = (hook: ReturnType<typeof xacMinhLaiKhiSua>, data: Record<string, unknown>, originalDoc: Record<string, unknown> | undefined, nhap = false) =>
  hook({ data, originalDoc, req: { context: nhap ? { nhapWordPress: true } : {} } } as never) as Record<string, unknown>;

describe("xác minh", () => {
  const cu = { ma: "H5", trangThai: "con-ban", xacMinh: { nguoi: "Lan", vaiTro: "sales", ngay: "2026-11-20T00:00:00.000Z" } };
  const hook = xacMinhLaiKhiSua(["ma", "trangThai", "thayThe"]);

  it("đã xác minh khi có người và ngày", () => {
    expect(daXacMinh(cu)).toBe(true);
    expect(daXacMinh({ xacMinh: { nguoi: "Lan", ngay: null } })).toBe(false);
    expect(daXacMinh({})).toBe(false);
  });
  it("sửa phần đã xác minh mà không ghi lại → xóa ngày xác minh", () => {
    const d = chay(hook, { trangThai: "ngung-ban" }, cu);
    expect((d.xacMinh as { ngay: unknown }).ngay).toBeNull();
    expect((d.xacMinh as { nguoi: unknown }).nguoi).toBe("Lan");
  });
  it("sửa kèm ngày xác minh mới → giữ", () => {
    const d = chay(hook, { trangThai: "ngung-ban", xacMinh: { nguoi: "Hùng", ngay: "2026-11-21T00:00:00.000Z" } }, cu);
    expect((d.xacMinh as { ngay: unknown }).ngay).toBe("2026-11-21T00:00:00.000Z");
  });
  it("sửa trường khác, gửi lại giá trị cũ, quan hệ dạng đối tượng → không đổi xác minh", () => {
    expect(chay(hook, { moTaNgan: "x", ma: "H5" }, cu).xacMinh).toBeUndefined();
    const coQh = { ...cu, thayThe: 7 };
    expect(chay(hook, { thayThe: { id: 7 } }, coQh).xacMinh).toBeUndefined();
  });
  it("bộ nhập WordPress và bản ghi mới không bị chạm", () => {
    expect(chay(hook, { trangThai: "ngung-ban" }, cu, true).xacMinh).toBeUndefined();
    expect(chay(hook, { trangThai: "ngung-ban" }, undefined).xacMinh).toBeUndefined();
  });
});

describe("hỏi đáp đã xác minh", () => {
  it("chỉ câu đã đánh dấu, có người và ngày, đủ hỏi và đáp", () => {
    const ds = [
      { hoi: "A?", dap: "a", daXacMinh: true, nguoiXacMinh: "Lan", ngayXacMinh: "2026-11-20" },
      { hoi: "B?", dap: "b", daXacMinh: true, nguoiXacMinh: "", ngayXacMinh: "2026-11-20" },
      { hoi: "C?", dap: "c", daXacMinh: false, nguoiXacMinh: "Lan", ngayXacMinh: "2026-11-20" },
      { hoi: " ", dap: "d", daXacMinh: true, nguoiXacMinh: "Lan", ngayXacMinh: "2026-11-20" },
    ];
    expect(cauHoiCongKhai(ds).map((c) => c.hoi)).toEqual(["A?"]);
    expect(cauHoiCongKhai(null)).toEqual([]);
  });
});

describe("phân phối chính hãng", () => {
  const xm = { xacMinh: { nguoi: "Minh", ngay: "2026-11-01" } };
  const hom = new Date("2026-11-20");
  it("chỉ khi có giấy, đã xác minh, còn hiệu lực", () => {
    expect(phanPhoiHien({ ...xm, hoSoPhanPhoi: { trangThai: "co-giay", hieuLucDen: "2027-12-31" } }, hom)).toBe(true);
    expect(phanPhoiHien({ ...xm, hoSoPhanPhoi: { trangThai: "co-giay", hieuLucDen: null } }, hom)).toBe(true);
    expect(phanPhoiHien({ ...xm, hoSoPhanPhoi: { trangThai: "co-giay", hieuLucDen: "2026-10-31" } }, hom)).toBe(false);
    expect(phanPhoiHien({ ...xm, hoSoPhanPhoi: { trangThai: "ban-lai" } }, hom)).toBe(false);
    expect(phanPhoiHien({ hoSoPhanPhoi: { trangThai: "co-giay" } }, hom)).toBe(false);
    // Codex P6-04: giấy chưa tới ngày hiệu lực → chưa hiện.
    expect(phanPhoiHien({ ...xm, hoSoPhanPhoi: { trangThai: "co-giay", hieuLucTu: "2027-01-01", hieuLucDen: "2028-12-31" } }, hom)).toBe(false);
  });

  it("công trình chưa xác minh: ẩn cấu hình và model đã lắp, giữ phần còn lại (Codex P6-02)", () => {
    const ct = { ten: "Hội trường", nam: 2025, buocDiemAnh: "P3", dienTich: 20, sanPhamDaDung: [1] };
    expect(anCongTrinhChuaXacMinh(ct)).toEqual({ ten: "Hội trường", nam: 2025, buocDiemAnh: null, dienTich: null, sanPhamDaDung: null });
    const daXm = { ...ct, xacMinh: { nguoi: "Hùng", ngay: "2026-11-20" } };
    expect(anCongTrinhChuaXacMinh(daXm)).toBe(daXm);
  });
});
