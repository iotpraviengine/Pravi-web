import { describe, expect, it } from "vitest";

import { TEN_HIEN_THI, tieuDeTab } from "@/lib/site";

describe("tieuDeTab (bản thử nhận diện SKV Group, 01/12)", () => {
  it("thay hậu tố SKV Lighting của SEO cũ bằng tên hiển thị", () => {
    expect(TEN_HIEN_THI).toBe("SKV Group");
    expect(tieuDeTab("Hỏi đáp – SKV Lighting")).toBe("Hỏi đáp – SKV Group");
    expect(tieuDeTab("Màn hình LED P2 - SKV Lighting")).toBe("Màn hình LED P2 – SKV Group");
    expect(tieuDeTab("Ledman | SKV Lighting")).toBe("Ledman – SKV Group");
  });

  it("không đụng chữ SKV Lighting nằm giữa tiêu đề", () => {
    expect(tieuDeTab("SKV Lighting tại InfoComm 2026")).toBe("SKV Lighting tại InfoComm 2026");
    expect(tieuDeTab("Màn hình LED – trang 2")).toBe("Màn hình LED – trang 2");
  });
});
