import { describe, expect, it } from "vitest";

import { BanChupUrl, type BangUrl, type NguonBang } from "@/lib/bangUrl";

function nguonGia(bang: BangUrl) {
  let so = bang.so;
  let hienTai = bang;
  let loi = false;
  const dem = { laySo: 0, layBang: 0 };
  const nguon: NguonBang = {
    async laySo() { dem.laySo++; if (loi) throw new Error("db"); return so; },
    async layBang() { dem.layBang++; if (loi) throw new Error("db"); await new Promise((r) => setTimeout(r, 5)); return hienTai; },
  };
  return {
    nguon,
    dem,
    doi(b: BangUrl) { hienTai = b; so = b.so; },
    hong(v: boolean) { loi = v; },
  };
}

const B1: BangUrl = { so: 1, duongDan: ["a", "ve/tuyen-dung"], chuyenHuong: [["x", "/a/"]], xoaHan: ["khu-khuan"] };

describe("BanChupUrl", () => {
  it("SKV-14: khóa trùng thuộc tính Object.prototype không bị coi là chuyển hướng", async () => {
    const b = new BanChupUrl(nguonGia(B1).nguon);
    await b.damBao();
    for (const k of ["constructor", "__proto__", "tostring", "hasownproperty"]) expect(b.phanGiai(k), k).toEqual({ loai: "khong-co" });
  });

  it("phân giải sống / chuyển / xóa hẳn / không có", async () => {
    const n = nguonGia(B1);
    const b = new BanChupUrl(n.nguon);
    await b.damBao();
    expect(b.phanGiai("a")).toEqual({ loai: "song" });
    expect(b.phanGiaiDuongDan("/Ve/Tuyen-Dung")).toEqual({ loai: "song" });
    expect(b.phanGiai("x")).toEqual({ loai: "chuyen", den: "/a/" });
    expect(b.phanGiai("khu-khuan")).toEqual({ loai: "xoa-han" });
    expect(b.phanGiai("zzz")).toEqual({ loai: "khong-co" });
  });

  it("nhiều yêu cầu đồng thời chỉ tải bảng một lần", async () => {
    const n = nguonGia(B1);
    const b = new BanChupUrl(n.nguon);
    await Promise.all(Array.from({ length: 20 }, () => b.damBao()));
    expect(n.dem.layBang).toBe(1);
  });

  it("mỗi yêu cầu hỏi số phiên bản; chỉ tải bảng khi số đổi", async () => {
    let t = 0;
    const n = nguonGia(B1);
    const b = new BanChupUrl(n.nguon, 30_000, () => t);
    await b.damBao();
    t = 10_000;
    await b.damBao(); // SKV-15: hỏi số ở mỗi yêu cầu, số chưa đổi → không tải bảng
    expect(n.dem.laySo).toBe(1);
    expect(n.dem.layBang).toBe(1);
    n.doi({ ...B1, so: 2, duongDan: ["a", "b"] });
    t = 11_000;
    await b.damBao(); // số đổi → tải ngay, không chờ chu kỳ
    expect(n.dem.layBang).toBe(2);
    expect(b.phanGiai("b")).toEqual({ loai: "song" });
  });

  it("DB lỗi: giữ bản cũ; chưa có bản nào thì ném lỗi", async () => {
    let t = 0;
    const n = nguonGia(B1);
    const b = new BanChupUrl(n.nguon, 30_000, () => t);
    await b.damBao();
    n.hong(true);
    t = 20_000;
    await expect(b.damBao()).resolves.toBe(1); // trong 30 giây từ lần kiểm thành công: dùng bản cũ
    expect(b.phanGiai("a")).toEqual({ loai: "song" });
    t = 40_000;
    await expect(b.damBao()).rejects.toThrow(); // quá 30 giây: báo lỗi → proxy trả 503

    const n2 = nguonGia(B1);
    n2.hong(true);
    await expect(new BanChupUrl(n2.nguon).damBao()).rejects.toThrow();
  });

  it("hai tiến trình (hai bản chụp) tự đồng bộ độc lập theo số phiên bản", async () => {
    let t = 0;
    const n = nguonGia(B1);
    const p1 = new BanChupUrl(n.nguon, 30_000, () => t);
    const p2 = new BanChupUrl(n.nguon, 30_000, () => t);
    await Promise.all([p1.damBao(), p2.damBao()]);
    n.doi({ ...B1, so: 2, chuyenHuong: [["x", "/b/"]] });
    t = 31_000;
    await Promise.all([p1.damBao(), p2.damBao()]);
    expect(p1.phanGiai("x")).toEqual({ loai: "chuyen", den: "/b/" });
    expect(p2.phanGiai("x")).toEqual({ loai: "chuyen", den: "/b/" });
  });
});
