import { describe, expect, it, vi } from "vitest";

import { apLoc, chuoiLoc, coLoc, demLuaChon, docThamSo, trongKhoang, type NguCanh, type SpLoc } from "../../src/lib/boLocSanPham";
import type { CayNhom, NutNhom } from "../../src/lib/cayNhom";

vi.mock("@payload-config", () => ({ default: {} }));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
const { chuanHoaTim, diemTong } = await import("../../src/lib/timKiem");

/** Cây nhóm nhỏ: Màn hình LED (1) › LED ngoài trời (2), LED trong nhà (3); Đèn (4); Giải pháp phòng họp (9, ứng dụng). */
function cay(): CayNhom {
  const ds: NutNhom[] = [
    { id: 1, ten: "Màn hình LED", slug: "man-hinh-led", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 2, ten: "Màn hình LED ngoài trời", slug: "man-hinh-led-ngoai-troi", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 3, ten: "Màn hình LED trong nhà", slug: "man-hinh-led-trong-nha", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 4, ten: "Đèn sân khấu", slug: "den-san-khau", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 9, ten: "Phòng họp", slug: "man-hinh-led-phong-hop", cha: null, loaiNhom: "ung-dung", thuTu: 1 },
    // Nhóm con loại "dòng" dưới gốc loại thiết bị (P7-01): lọc theo gốc, như dieuKienSanPham.
    { id: 5, ten: "Dòng COB", slug: "dong-cob", cha: 1, loaiNhom: "dong", thuTu: 3 },
  ];
  const theoId = new Map(ds.map((n) => [n.id, n]));
  const con = (id: number | null) => ds.filter((n) => n.cha === id).sort((a, b) => a.thuTu - b.thuTu);
  const conChau = (id: number) => {
    const out = [id];
    for (let i = 0; i < out.length; i++) for (const c of ds) if (c.cha === out[i] && !out.includes(c.id)) out.push(c.id);
    return out;
  };
  const chuoiCha = (id: number) => {
    const out: NutNhom[] = [];
    for (let n = theoId.get(id); n; n = n.cha ? theoId.get(n.cha) : undefined) out.unshift(n);
    return out;
  };
  return { theoId, con, conChau, chuoiCha };
}

const nc: NguCanh = { cay: cay(), hangTheoSlug: new Map([["novastar", { id: 100, ten: "Novastar" }], ["boe", { id: 200, ten: "BOE" }]]) };
const ds: SpLoc[] = [
  { id: 1, ten: "LED P4 ngoài trời", nhomChinh: 2, thuongHieu: 200, boLoc: { trongNhaNgoaiTroi: "ngoai-troi", buocDiemAnh: 4 } },
  { id: 2, ten: "LED P2.5 trong nhà", nhomChinh: 3, thuongHieu: 200, boLoc: { trongNhaNgoaiTroi: "trong-nha", buocDiemAnh: 2.5 } },
  { id: 3, ten: "LED P6 hai môi trường", nhomChinh: 2, thuongHieu: 200, boLoc: { trongNhaNgoaiTroi: "ca-hai", buocDiemAnh: 6 } },
  { id: 4, ten: "LED P10 ngoài trời", nhomChinh: 2, thuongHieu: 200, boLoc: { trongNhaNgoaiTroi: "ngoai-troi", buocDiemAnh: 10 } },
  { id: 5, ten: "Cabin chưa đối chiếu", nhomChinh: 2, thuongHieu: 200, boLoc: { trongNhaNgoaiTroi: null, buocDiemAnh: null } },
  { id: 6, ten: "Đèn beam", nhomChinh: 4, thuongHieu: 100, boLoc: null },
  // Chưa có nhóm chính: thuộc nhóm theo `nhom` (quy tắc trang nhóm); nhóm ứng dụng không làm nó thuộc "Màn hình LED".
  { id: 7, ten: "LED cũ", nhom: [3, 9], thuongHieu: 200, boLoc: { trongNhaNgoaiTroi: "trong-nha", buocDiemAnh: 3 } },
  { id: 8, ten: "Cabin COB P1.25", nhomChinh: 5, thuongHieu: 200, boLoc: null },
];

describe("T079 đọc tham số lọc", () => {
  it("giá trị hợp lệ được nhận, giá trị lạ bị bỏ qua", () => {
    expect(docThamSo({ nhom: "man-hinh-led", hang: "boe", moiTruong: "ngoai-troi", buoc: "3-6", trang: "2" })).toEqual({ nhom: "man-hinh-led", hang: "boe", moiTruong: "ngoai-troi", buoc: "3-6", trang: 2 });
    expect(docThamSo({ nhom: "<script>", moiTruong: "tren-troi", buoc: "1-100", trang: "-3" })).toEqual({ nhom: null, hang: null, moiTruong: null, buoc: null, trang: 1 });
    expect(coLoc(docThamSo({}))).toBe(false);
  });
  it("chuỗi truy vấn có thứ tự cố định, bỏ ô trống và trang 1", () => {
    expect(chuoiLoc({ buoc: "3-6", nhom: "man-hinh-led", trang: 1 })).toBe("?nhom=man-hinh-led&buoc=3-6");
    expect(chuoiLoc({})).toBe("");
  });
  it("khoảng 3–6 mm gồm cả 3 và 6; 'trên 6 đến dưới 10' không gồm 6 và 10", () => {
    expect([3, 4, 6, 2.9, 6.1].map((b) => trongKhoang(b, "3-6"))).toEqual([true, true, true, false, false]);
    expect([6, 8, 10].map((b) => trongKhoang(b, "6-10"))).toEqual([false, true, false]);
    expect(trongKhoang(null, "3-6")).toBe(false);
  });
});

describe("T079 lọc: quickstart 8 — Màn hình LED + ngoài trời + 3–6 mm", () => {
  it("chỉ sản phẩm thỏa cả ba điều kiện (ca-hai tính là ngoài trời; chưa đối chiếu không lọt)", () => {
    const kq = apLoc(ds, docThamSo({ nhom: "man-hinh-led", moiTruong: "ngoai-troi", buoc: "3-6" }), nc).map((x) => x.id);
    expect(kq.sort()).toEqual([1, 3]);
  });
  it("nhóm lớn gồm nhóm con; sản phẩm chưa có nhóm chính theo trường nhóm", () => {
    expect(apLoc(ds, docThamSo({ nhom: "man-hinh-led" }), nc).map((x) => x.id).sort()).toEqual([1, 2, 3, 4, 5, 7, 8]);
    expect(apLoc(ds, docThamSo({ nhom: "man-hinh-led-trong-nha" }), nc).map((x) => x.id).sort()).toEqual([2, 7]);
  });
  it("lọc theo hãng; hãng không tồn tại → không có kết quả (không bỏ qua điều kiện)", () => {
    expect(apLoc(ds, docThamSo({ hang: "novastar" }), nc).map((x) => x.id)).toEqual([6]);
    expect(apLoc(ds, docThamSo({ hang: "khong-co" }), nc)).toEqual([]);
  });
  it("P7-01: nhóm con loại 'dòng' dưới gốc loại thiết bị lọc được, số đếm khớp kết quả", () => {
    expect(apLoc(ds, docThamSo({ nhom: "dong-cob" }), nc).map((x) => x.id)).toEqual([8]);
    expect(demLuaChon(ds, docThamSo({}), nc).nhom.find((n) => n.giaTri === "dong-cob")?.so).toBe(1);
  });
  it("nhóm ứng dụng không dùng làm bộ lọc nhóm thiết bị (giải pháp nằm ở /giai-phap/)", () => {
    expect(apLoc(ds, docThamSo({ nhom: "man-hinh-led-phong-hop" }), nc)).toEqual([]);
  });
});

describe("T079 số đếm từng lựa chọn khớp với kết quả khi chọn nó", () => {
  it("mỗi lựa chọn: số đếm = số kết quả khi bật thêm lựa chọn đó", () => {
    const t = docThamSo({ nhom: "man-hinh-led" });
    const lc = demLuaChon(ds, t, nc);
    for (const m of lc.moiTruong) expect(m.so, m.giaTri).toBe(apLoc(ds, { ...t, moiTruong: m.giaTri as "trong-nha" | "ngoai-troi" }, nc).length);
    for (const b of lc.buoc) expect(b.so, b.giaTri).toBe(apLoc(ds, { ...t, buoc: b.giaTri }, nc).length);
    for (const h of lc.hang) expect(h.so, h.giaTri).toBe(apLoc(ds, { ...t, hang: h.giaTri }, nc).length);
    // Đếm nhóm bỏ qua chính bộ lọc nhóm: đổi sang nhóm khác vẫn thấy số của nó.
    expect(lc.nhom.find((n) => n.giaTri === "den-san-khau")?.so).toBe(1);
    expect(lc.nhom.find((n) => n.giaTri === "man-hinh-led-trong-nha")?.nhan).toBe("Màn hình LED › Màn hình LED trong nhà");
  });
});

describe("T080 chỉ mục tìm kiếm: tên/mã trước, hãng, nhóm, thông số sau", () => {
  const muc = (ten: string, phu = "") => {
    const n = chuanHoaTim(ten), p = chuanHoaTim(phu);
    return { tu: n.split(" "), gon: n.replace(/ /g, ""), phu: { tu: p ? p.split(" ") : [], gon: p.replace(/ /g, "") } };
  };
  it("khớp ở tên luôn xếp trên khớp ở phần phụ", () => {
    const theoTen = diemTong(muc("Máy tạo khói DF-1500S"), "máy khói");
    const theoNhom = diemTong(muc("DJPOWER X-3", "Thiết bị hiệu ứng Máy tạo khói"), "máy khói");
    expect(theoTen).toBeGreaterThan(theoNhom);
    expect(theoNhom).toBeGreaterThan(0);
  });
  it("tìm được theo tên hãng và theo thông số đã đối chiếu", () => {
    expect(diemTong(muc("Cabin COB 600x337.5", "BOE MLED Khoảng cách điểm ảnh 1,25 mm"), "boe")).toBeGreaterThan(0);
    expect(diemTong(muc("Cabin COB 600x337.5", "BOE MLED Khoảng cách điểm ảnh 1,25 mm"), "1,25")).toBeGreaterThan(0);
    expect(diemTong(muc("Màn hình LED P2.5 trong nhà"), "P2.5")).toBeGreaterThan(3);
  });
  it("P7-03: 'P20' ra PIXELHUE P20 trước module P2.0, 'P2.0' ra module P2.0 trước PIXELHUE P20", () => {
    expect(diemTong(muc("PIXELHUE P20"), "P20")).toBeGreaterThan(diemTong(muc("Module LED P2.0 Indoor"), "P20"));
    expect(diemTong(muc("Module LED P2.0 Indoor"), "P2.0")).toBeGreaterThan(diemTong(muc("PIXELHUE P20"), "P2.0"));
  });
  it("P7-04: 'hãng + mã' khớp khi tên hãng chỉ nằm ở phần phụ; P7-09: truy vấn 1 ký tự không khớp phần phụ", () => {
    expect(diemTong(muc("H2", "Novastar Bộ xử lý hình ảnh"), "novastar h2")).toBeGreaterThan(0);
    expect(diemTong(muc("Cabin COB", "BOE MLED Khoảng cách điểm ảnh 1,25 mm"), "5")).toBe(0);
  });
  it("không khớp ở đâu → 0", () => {
    expect(diemTong(muc("Đèn beam 230", "Yellow River Đèn sân khấu"), "novastar")).toBe(0);
  });
});
