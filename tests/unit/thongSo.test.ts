import { describe, expect, it } from "vitest";

import { kiemNguon, suyBoLoc, thongSoCongKhai, type HangThongSo } from "@/lib/thongSoCongKhai";

const h = (ten: string, giaTri: string, trangThai: HangThongSo["trangThai"] = "da-doi-chieu", them: Partial<HangThongSo> = {}): HangThongSo => ({ ten, giaTri, trangThai, ...them });

describe("thongSoCongKhai", () => {
  it("chỉ trả hàng đã đối chiếu", () => {
    expect(thongSoCongKhai([h("A", "1"), h("B", "2", "chua-doi-chieu")]).map((x) => x.ten)).toEqual(["A"]);
    expect(thongSoCongKhai(null)).toEqual([]);
  });
});

describe("suyBoLoc", () => {
  it("suy từ hàng đã đối chiếu", () => {
    expect(suyBoLoc([h("Bước điểm ảnh", "P2,5 mm"), h("Môi trường sử dụng", "Trong nhà")])).toEqual({ buocDiemAnh: 2.5, trongNhaNgoaiTroi: "trong-nha" });
    expect(suyBoLoc([h("Pixel pitch", "3.91mm"), h("Ứng dụng", "Indoor / Outdoor")])).toEqual({ buocDiemAnh: 3.91, trongNhaNgoaiTroi: "ca-hai" });
  });
  it("bỏ qua hàng chưa đối chiếu (không đoán)", () => {
    expect(suyBoLoc([h("Bước điểm ảnh", "P2.5", "chua-doi-chieu")])).toEqual({ buocDiemAnh: null, trongNhaNgoaiTroi: null });
  });
});

describe("kiemNguon", () => {
  it("tài liệu đúng hãng, đúng loại", () => {
    const tl = (them: object = {}) => ({ hang: 7, loai: "datasheet", urlHang: "https://x/a.pdf", ...them });
    const coTl = h("A", "1", "da-doi-chieu", { nguonTaiLieu: 3 });
    const tm = ["x"];
    expect(kiemNguon(coTl, 7, tl(), tm)).toBeNull();
    expect(kiemNguon(coTl, 7, tl({ hang: 8 }), tm)).toMatch(/hãng/);
    expect(kiemNguon(coTl, 7, tl({ urlHang: null }), tm)).toMatch(/truy nguyên/);
    expect(kiemNguon(coTl, 7, tl({ urlHang: "not-a-url" }), tm)).toMatch(/truy nguyên/);
    expect(kiemNguon(coTl, 7, tl({ urlHang: "https://example.com/document.pdf" }), tm)).toMatch(/truy nguyên/);
    expect(kiemNguon(coTl, 7, tl({ urlHang: null, tepDung: true }), [])).toBeNull();
    expect(kiemNguon(coTl, 7, null, [])).toMatch(/không còn/);
    expect(kiemNguon({ ...coTl, nguonUrl: "rác" }, 7, tl(), [])).toMatch(/một loại nguồn/);
  });
  it("đường dẫn phải thuộc tên miền hãng", () => {
    expect(kiemNguon(h("A", "1", "da-doi-chieu", { nguonUrl: "https://www.novastar.tech/x.pdf" }), 7, null, ["novastar.tech"])).toBeNull();
    // 30/11 (Mạnh): trang sản phẩm skv.lighting là nguồn hợp lệ; tên miền con hay tên giả thì không.
    expect(kiemNguon(h("A", "1", "da-doi-chieu", { nguonUrl: "https://skv.lighting/x" }), 7, null, ["novastar.tech"])).toBeNull();
    expect(kiemNguon(h("A", "1", "da-doi-chieu", { nguonUrl: "https://skv.lighting.evil.com/x" }), 7, null, ["novastar.tech"])).toMatch(/tên miền/);
    expect(kiemNguon(h("A", "1", "da-doi-chieu", { nguonUrl: "http://skv.lighting/x" }), 7, null, ["novastar.tech"])).toMatch(/https/);
    expect(kiemNguon(h("A", "1", "da-doi-chieu", { nguonUrl: "http://www.novastar.tech/x.pdf" }), 7, null, ["novastar.tech"])).toMatch(/https/);
  });
  it("thiếu nguồn bị chặn; chưa đối chiếu thì không kiểm", () => {
    expect(kiemNguon(h("A", "1"), 7, null, [])).toMatch(/phải có nguồn/);
    expect(kiemNguon(h("A", "1", "chua-doi-chieu"), 7, null, [])).toBeNull();
  });
});
