import { beforeEach, describe, expect, it } from "vitest";

import { doiSlug, duyetGo, goHan, LoiUrl, slugHopLe, themChuyenHuongThuCong, xuatBan } from "@/lib/vongDoiUrl";

import { KhoBoNho } from "./khoBoNho";

let kho: KhoBoNho;
beforeEach(() => {
  kho = new KhoBoNho();
});
const lay = async (tro: number) => (await kho.timDuongDanTheoTro("trang", tro))!;

describe("quy tắc slug (SKV-11)", () => {
  it("slug mới: chữ thường không dấu, số, gạch ngang, nhiều tầng", () => {
    expect(slugHopLe("Novastar-H5")).toBe("novastar-h5");
    expect(slugHopLe("ve-skv/tuyen-dung")).toBe("ve-skv/tuyen-dung");
    expect(slugHopLe("ve-skv//tuyen-dung/")).toBe("ve-skv/tuyen-dung"); // "//" được chuẩn hóa thành "/"
    for (const s of ["a?b", "a#b", "100%25", "a.b", "a b", "màn-hình", "a_b"]) expect(() => slugHopLe(s), s).toThrow(LoiUrl);
  });
  it("slug cũ WordPress (đã duyệt giữ) giữ được ký tự đặc biệt, vẫn cấm ? # % .", () => {
    expect(slugHopLe("trien-lam-boe-你好-boe-2025", true)).toBe("trien-lam-boe-你好-boe-2025");
    expect(slugHopLe("show-2-000㎡", true)).toBe("show-2-000㎡");
    expect(slugHopLe("tong_ket_su_kien", true)).toBe("tong_ket_su_kien");
    for (const s of ["a?b", "a#b", "a%b", "a.b"]) expect(() => slugHopLe(s, true), s).toThrow(LoiUrl);
  });
  it("tuyến dành riêng", () => {
    for (const s of ["admin", "api/x", "san-pham", "khong-tim-thay"]) expect(() => slugHopLe(s), s).toThrow(LoiUrl);
  });
});

describe("xuất bản", () => {
  it("ghi slug, tăng phiên bản", async () => {
    await xuatBan(kho, "novastar-h5", "san-pham", 1);
    expect(kho.phanGiai("novastar-h5")).toEqual({ ma: 200 });
    expect(kho.phienBan).toBe(1);
  });
  it("chặn slug đang dùng", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await expect(xuatBan(kho, "a", "bai-viet", 2)).rejects.toBeInstanceOf(LoiUrl);
  });
  it("SKV-09: không xuất bản đè lên chuyển hướng thủ công hay 410", async () => {
    await xuatBan(kho, "dich", "trang", 9);
    await themChuyenHuongThuCong(kho, "cu", "/dich/", "gop");
    await themChuyenHuongThuCong(kho, "da-go", null, "xoa-han");
    await expect(xuatBan(kho, "cu", "bai-viet", 2)).rejects.toBeInstanceOf(LoiUrl);
    await expect(xuatBan(kho, "da-go", "bai-viet", 3)).rejects.toBeInstanceOf(LoiUrl);
    expect(kho.phanGiai("cu")).toEqual({ ma: 301, den: "/dich/" });
    expect(kho.phanGiai("da-go")).toEqual({ ma: 410 });
  });
  it("SKV-09: không lấy URL đổi-slug của thực thể khác", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await doiSlug(kho, await lay(1), "b"); // a → b (của trang 1)
    await expect(xuatBan(kho, "a", "trang", 2)).rejects.toBeInstanceOf(LoiUrl);
  });
});

describe("đổi slug — một bước, không vòng", () => {
  it("X→A rồi đổi A→B cho ra X→B và A→B", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await themChuyenHuongThuCong(kho, "x", "/a/", "gop");
    await doiSlug(kho, await lay(1), "b");
    expect(kho.phanGiai("b")).toEqual({ ma: 200 });
    expect(kho.phanGiai("a")).toEqual({ ma: 301, den: "/b/" });
    expect(kho.phanGiai("x")).toEqual({ ma: 301, den: "/b/" });
    kho.kiemBatBien();
  });
  it("A→B rồi đổi về A: A 200, B→A, X→A", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await themChuyenHuongThuCong(kho, "x", "/a/", "gop");
    await doiSlug(kho, await lay(1), "b");
    await doiSlug(kho, await lay(1), "a");
    expect(kho.phanGiai("a")).toEqual({ ma: 200 });
    expect(kho.phanGiai("b")).toEqual({ ma: 301, den: "/a/" });
    expect(kho.phanGiai("x")).toEqual({ ma: 301, den: "/a/" });
    kho.kiemBatBien();
  });
  it("đổi ba lần liên tiếp vẫn một bước", async () => {
    await xuatBan(kho, "a", "trang", 1);
    for (const s of ["b", "c", "d"]) await doiSlug(kho, await lay(1), s);
    for (const s of ["a", "b", "c"]) expect(kho.phanGiai(s)).toEqual({ ma: 301, den: "/d/" });
    kho.kiemBatBien();
  });
  it("giữ slug cũ có ký tự đặc biệt khi không đổi", async () => {
    await xuatBan(kho, "show-2-000㎡", "bai-viet", 5, true);
    await expect(doiSlug(kho, (await kho.timDuongDanTheoTro("bai-viet", 5))!, "show-2-000㎡")).resolves.toBeUndefined();
  });
});

describe("gỡ và khôi phục (khôi phục đi qua xuatBan như hook thật)", () => {
  it("duyệt gỡ thiếu đích bị chặn", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await expect(duyetGo(kho, "trang", 1, "")).rejects.toBeInstanceOf(LoiUrl);
    expect(kho.phanGiai("a")).toEqual({ ma: 200 });
  });
  it("SKV-06: duyệt gỡ sang đích không tồn tại bị chặn", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await expect(duyetGo(kho, "trang", 1, "/chua-co/")).rejects.toBeInstanceOf(LoiUrl);
    await expect(duyetGo(kho, "trang", 1, "/d/?x=1")).rejects.toBeInstanceOf(LoiUrl);
  });
  it("duyệt gỡ: URL 301 tới đích; chuyển hướng cũ trỏ vào nó được viết lại", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await xuatBan(kho, "d", "trang", 2);
    await themChuyenHuongThuCong(kho, "x", "/a/", "gop");
    await duyetGo(kho, "trang", 1, "https://skv.lighting/D");
    expect(kho.phanGiai("a")).toEqual({ ma: 301, den: "/d/" });
    expect(kho.phanGiai("x")).toEqual({ ma: 301, den: "/d/" });
    kho.kiemBatBien();
  });
  it("đích là một chuyển hướng → lấy đích cuối", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await xuatBan(kho, "d", "trang", 2);
    await themChuyenHuongThuCong(kho, "e", "/d/", "gop");
    await duyetGo(kho, "trang", 1, "/e/");
    expect(kho.phanGiai("a")).toEqual({ ma: 301, den: "/d/" });
    kho.kiemBatBien();
  });
  it("khôi phục (xuất bản lại chính thực thể đó): thu hồi chuyển hướng gỡ của nó", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await xuatBan(kho, "d", "trang", 2);
    await duyetGo(kho, "trang", 1, "/d/");
    await xuatBan(kho, "a", "trang", 1);
    expect(kho.phanGiai("a")).toEqual({ ma: 200 });
    kho.kiemBatBien();
  });
  it("trang chưa từng xuất bản thì gỡ không cần đích", async () => {
    await expect(duyetGo(kho, "trang", 99, undefined)).resolves.toBeUndefined();
  });
});

describe("chuyển hướng thủ công và 410", () => {
  it("xóa hẳn → 410", async () => {
    await themChuyenHuongThuCong(kho, "khu-khuan", null, "xoa-han");
    expect(kho.phanGiai("khu-khuan")).toEqual({ ma: 410 });
  });
  it("không trỏ tới trang đã gỡ hẳn hay trang không tồn tại", async () => {
    await themChuyenHuongThuCong(kho, "khu-khuan", null, "xoa-han");
    await expect(themChuyenHuongThuCong(kho, "y", "/khu-khuan/", "gop")).rejects.toBeInstanceOf(LoiUrl);
    await expect(themChuyenHuongThuCong(kho, "y", "/chua-co/", "gop")).rejects.toBeInstanceOf(LoiUrl);
  });
  it("SKV-06: không đặt 410 cho nguồn đang có chuyển hướng trỏ vào (dữ liệu cũ)", async () => {
    await kho.themChuyenHuong({ tu: "x", den: "/q/", lyDo: "rank-math", thucThe: null }); // bản ghi cũ trỏ vào q
    await expect(themChuyenHuongThuCong(kho, "q", null, "xoa-han")).rejects.toBeInstanceOf(LoiUrl);
  });  it("SKV-10: không chuyển hướng tuyến hệ thống", async () => {
    for (const s of ["khong-tim-thay", "admin", "san-pham"]) await expect(themChuyenHuongThuCong(kho, s, null, "xoa-han"), s).rejects.toBeInstanceOf(LoiUrl);
  });
  it("không chuyển hướng từ trang sống", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await xuatBan(kho, "b", "trang", 2);
    await expect(themChuyenHuongThuCong(kho, "a", "/b/", "gop")).rejects.toBeInstanceOf(LoiUrl);
  });
});

/** T072 (bổ sung 20/11, lệch số 8): quản trị viên gỡ HẲN trang đã xuất bản → 410. */
describe("gỡ hẳn (410)", () => {
  it("URL trả 410, không còn trang sống; tăng phiên bản", async () => {
    await xuatBan(kho, "a", "trang", 1);
    const pb = kho.phienBan;
    await goHan(kho, "trang", 1);
    expect(kho.phanGiai("a")).toEqual({ ma: 410 });
    expect(kho.phienBan).toBe(pb + 1);
    kho.kiemBatBien();
  });
  it("còn chuyển hướng trỏ vào → chặn, trang vẫn sống", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await themChuyenHuongThuCong(kho, "x", "/a/", "gop");
    await expect(goHan(kho, "trang", 1)).rejects.toBeInstanceOf(LoiUrl);
    expect(kho.phanGiai("a")).toEqual({ ma: 200 });
    expect(kho.phanGiai("x")).toEqual({ ma: 301, den: "/a/" });
  });
  it("khôi phục chính trang đó → thu hồi 410, trang sống lại", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await goHan(kho, "trang", 1);
    await xuatBan(kho, "a", "trang", 1);
    expect(kho.phanGiai("a")).toEqual({ ma: 200 });
    kho.kiemBatBien();
  });
  it("410 của trang khác (hoặc đợt dọn) không bị trang mới chiếm slug", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await goHan(kho, "trang", 1);
    await expect(xuatBan(kho, "a", "bai-viet", 9)).rejects.toBeInstanceOf(LoiUrl);
    await themChuyenHuongThuCong(kho, "b", null, "xoa-han");
    await expect(xuatBan(kho, "b", "trang", 2)).rejects.toBeInstanceOf(LoiUrl);
  });
});
