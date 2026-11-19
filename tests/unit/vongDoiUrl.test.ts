import { beforeEach, describe, expect, it } from "vitest";

import { doiSlug, duyetGo, khoiPhuc, LoiUrl, themChuyenHuongThuCong, xuatBan } from "@/lib/vongDoiUrl";

import { KhoBoNho } from "./khoBoNho";

let kho: KhoBoNho;
beforeEach(() => {
  kho = new KhoBoNho();
});

describe("xuất bản", () => {
  it("ghi slug, tăng phiên bản", async () => {
    await xuatBan(kho, "novastar-h5", "san-pham", 1);
    expect(kho.phanGiai("novastar-h5")).toEqual({ ma: 200 });
    expect(kho.phienBan).toBe(1);
  });
  it("chặn slug dành riêng và slug đang dùng", async () => {
    await expect(xuatBan(kho, "admin", "trang", 1)).rejects.toBeInstanceOf(LoiUrl);
    await expect(xuatBan(kho, "san-pham", "trang", 1)).rejects.toBeInstanceOf(LoiUrl);
    await xuatBan(kho, "a", "trang", 1);
    await expect(xuatBan(kho, "a", "bai-viet", 2)).rejects.toBeInstanceOf(LoiUrl);
  });
  it("trang mới lấy slug đang là chuyển hướng → bỏ chuyển hướng đó", async () => {
    await xuatBan(kho, "dich", "trang", 9);
    await themChuyenHuongThuCong(kho, "cu", "/dich/", "gop");
    await xuatBan(kho, "cu", "bai-viet", 2);
    expect(kho.phanGiai("cu")).toEqual({ ma: 200 });
    kho.kiemBatBien();
  });
});

describe("đổi slug — một bước, không vòng", () => {
  it("X→A rồi đổi A→B cho ra X→B và A→B", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await themChuyenHuongThuCong(kho, "x", "/a/", "gop");
    await doiSlug(kho, (await kho.timDuongDanTheoTro("trang", 1))!, "b");
    expect(kho.phanGiai("b")).toEqual({ ma: 200 });
    expect(kho.phanGiai("a")).toEqual({ ma: 301, den: "/b/" });
    expect(kho.phanGiai("x")).toEqual({ ma: 301, den: "/b/" });
    kho.kiemBatBien();
  });
  it("A→B rồi đổi về A: A 200, B→A, X→A", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await themChuyenHuongThuCong(kho, "x", "/a/", "gop");
    await doiSlug(kho, (await kho.timDuongDanTheoTro("trang", 1))!, "b");
    await doiSlug(kho, (await kho.timDuongDanTheoTro("trang", 1))!, "a");
    expect(kho.phanGiai("a")).toEqual({ ma: 200 });
    expect(kho.phanGiai("b")).toEqual({ ma: 301, den: "/a/" });
    expect(kho.phanGiai("x")).toEqual({ ma: 301, den: "/a/" });
    kho.kiemBatBien();
  });
  it("đổi ba lần liên tiếp vẫn một bước", async () => {
    await xuatBan(kho, "a", "trang", 1);
    for (const s of ["b", "c", "d"]) await doiSlug(kho, (await kho.timDuongDanTheoTro("trang", 1))!, s);
    for (const s of ["a", "b", "c"]) expect(kho.phanGiai(s)).toEqual({ ma: 301, den: "/d/" });
    kho.kiemBatBien();
  });
  it("chặn đổi sang slug của trang khác", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await xuatBan(kho, "b", "trang", 2);
    await expect(doiSlug(kho, (await kho.timDuongDanTheoTro("trang", 1))!, "b")).rejects.toBeInstanceOf(LoiUrl);
  });
});

describe("gỡ và khôi phục", () => {
  it("duyệt gỡ thiếu đích bị chặn", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await expect(duyetGo(kho, "trang", 1, "")).rejects.toBeInstanceOf(LoiUrl);
    expect(kho.phanGiai("a")).toEqual({ ma: 200 });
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
  it("khôi phục: bỏ chuyển hướng gỡ, trang sống lại", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await xuatBan(kho, "d", "trang", 2);
    await duyetGo(kho, "trang", 1, "/d/");
    await khoiPhuc(kho, "a", "trang", 1);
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
  it("không cho trỏ tới trang đã gỡ hẳn", async () => {
    await themChuyenHuongThuCong(kho, "khu-khuan", null, "xoa-han");
    await expect(themChuyenHuongThuCong(kho, "y", "/khu-khuan/", "gop")).rejects.toBeInstanceOf(LoiUrl);
  });
  it("chuyển hướng mới làm đích của chuyển hướng cũ → viết lại cái cũ (một bước)", async () => {
    await xuatBan(kho, "d", "trang", 2);
    await themChuyenHuongThuCong(kho, "x", "/y/", "gop"); // y chưa tồn tại
    await themChuyenHuongThuCong(kho, "y", "/d/", "gop");
    expect(kho.phanGiai("x")).toEqual({ ma: 301, den: "/d/" });
    kho.kiemBatBien();
  });
  it("không chuyển hướng từ trang sống", async () => {
    await xuatBan(kho, "a", "trang", 1);
    await expect(themChuyenHuongThuCong(kho, "a", "/b/", "gop")).rejects.toBeInstanceOf(LoiUrl);
  });
});
