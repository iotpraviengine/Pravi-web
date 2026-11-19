import { describe, expect, it } from "vitest";

import { dinhDangSo, docSo } from "@/lib/dinhDangSo";

describe("dinhDangSo", () => {
  it("kiểu Việt Nam", () => {
    expect(dinhDangSo(2.5)).toBe("2,5");
    expect(dinhDangSo(1600)).toBe("1.600");
    expect(dinhDangSo(0.9375)).toBe("0,9375");
  });
});

describe("docSo", () => {
  it("đọc nhiều kiểu gõ", () => {
    expect(docSo("7,5")).toBe(7.5);
    expect(docSo("7.5")).toBe(7.5);
    expect(docSo("1.600")).toBe(1600);
    expect(docSo("1.600,5")).toBe(1600.5);
    expect(docSo(" 16 ")).toBe(16);
  });
  it("từ chối chuỗi không phải số", () => {
    expect(docSo("1,2,3")).toBeNull();
    expect(docSo("abc")).toBeNull();
    expect(docSo("-5")).toBeNull();
    expect(docSo("")).toBeNull();
  });
});
