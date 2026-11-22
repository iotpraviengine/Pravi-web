import { describe, expect, it } from "vitest";

import { HANG_MUC_THUONG_HIEU, laHangMucThuongHieu, thuTuHang } from "@/lib/hangChinhThuc";

describe("mục Thương hiệu: đúng 11 hãng của sườn v5", () => {
  it("đủ 11 hãng, đúng thứ tự sườn", () => {
    expect(HANG_MUC_THUONG_HIEU).toEqual(["novastar", "g-energy", "pixelhue", "ledman", "yellow-river", "magnimage", "filmbase", "boe-mled", "gloshine", "djpower", "muxwave"]);
  });
  it("BOE khớp cả nhóm boe-mled lẫn bản ghi boe", () => {
    expect(laHangMucThuongHieu("boe")).toBe(true);
    expect(thuTuHang("boe")).toBe(thuTuHang("boe-mled"));
  });
  it("hãng ngoài danh sách không lên mục Thương hiệu", () => {
    for (const h of ["skv", "leyard", "lemass", "czcl", "uad", "glux", "kystar", "antari", "chua-ro-hang"]) expect(laHangMucThuongHieu(h), h).toBe(false);
  });
});
