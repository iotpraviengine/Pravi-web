import { describe, expect, it } from "vitest";
import { dayTrang } from "@/lib/phanTrang";

const S = (t: number, n: number) => dayTrang(t, n).map((k) => (k === null ? "…" : String(k))).join(" ");

describe("dayTrang", () => {
  it("đầu, giữa, cuối của 43 trang", () => {
    expect(S(1, 43)).toBe("1 2 3 … 43");
    expect(S(2, 43)).toBe("1 2 3 … 43");
    expect(S(3, 43)).toBe("1 2 3 4 … 43");
    expect(S(20, 43)).toBe("1 … 19 20 21 … 43");
    expect(S(42, 43)).toBe("1 … 41 42 43");
    expect(S(43, 43)).toBe("1 … 41 42 43");
  });
  it("ít trang: hiện đủ, không có … thay cho một số", () => {
    expect(S(1, 1)).toBe("1");
    expect(S(1, 2)).toBe("1 2");
    expect(S(2, 4)).toBe("1 2 3 4");
    expect(S(4, 7)).toBe("1 2 3 4 5 6 7");
    expect(S(5, 9)).toBe("1 … 4 5 6 … 9");
    expect(S(3, 5)).toBe("1 2 3 4 5");
  });
  it("không quá 7 ô, số ngoài khoảng bị kẹp", () => {
    for (let n = 1; n <= 60; n++) for (let t = 1; t <= n; t++) expect(dayTrang(t, n).length).toBeLessThanOrEqual(7);
    expect(S(99, 43)).toBe("1 … 41 42 43");
    expect(dayTrang(1, 0)).toEqual([]);
  });
});
