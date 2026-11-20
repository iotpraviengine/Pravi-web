import { describe, expect, it } from "vitest";

import { taoSlug } from "../../src/lib/taoSlug";

describe("taoSlug (bài đo Fable V1)", () => {
  it("bỏ dấu, đ → d, gạch ngang", () => {
    expect(taoSlug("Bộ xử lý thử Fable")).toBe("bo-xu-ly-thu-fable");
    expect(taoSlug("Đèn sân khấu  LED — 200W!")).toBe("den-san-khau-led-200w");
    expect(taoSlug("  NovaStar H5 ")).toBe("novastar-h5");
  });
});
