import { describe, expect, it } from "vitest";

import { conSoDaXacMinh } from "../../src/globals/GioiThieuSKV";
import { coChuSo, soLieuTrongVan } from "../../src/lib/phatHienSoLieu";

describe("rà Codex 21/11", () => {
  it("R-01: lm, lux là số liệu; văn tạo mới có chữ số bất kỳ thì nhận ra", () => {
    expect(soLieuTrongVan("<p>Độ sáng đạt 3000 lm</p>")).toEqual(["3000 lm"]);
    expect(soLieuTrongVan("<p>Độ rọi 500 lux</p>").length).toBe(1);
    expect(coChuSo("<p>Model NovaStar H5 cho hội trường</p>")).toBe(true);
    expect(coChuSo("<p>Bộ xử lý cho hội trường vừa và nhỏ.</p>")).toBe(false);
  });
  it("R-02: con số chỉ hiện khi có căn cứ, người và ngày xác nhận", () => {
    expect(conSoDaXacMinh({ so: "999+", nhan: "Dự án" })).toBe(false);
    expect(conSoDaXacMinh({ so: "2015", nhan: "Năm thành lập", canCu: "Giấy phép KD", nguoiXacMinh: "Hưng", ngayXacMinh: "2026-11-21" })).toBe(true);
  });
});
