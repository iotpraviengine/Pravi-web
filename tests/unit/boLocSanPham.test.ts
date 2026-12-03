import { describe, expect, it, vi } from "vitest";

import { apLoc, chuoiLoc, coLoc, doiTruong, docThamSo, sapXep, tinhBoLoc, trongKhoang, type NguCanh, type SpLoc, type ThamSoLoc } from "../../src/lib/boLocSanPham";
import type { CayNhom, NutNhom } from "../../src/lib/cayNhom";

vi.mock("@payload-config", () => ({ default: {} }));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
const { chuanHoaTim, diemTong } = await import("../../src/lib/timKiem");

/**
 * Cây nhóm nhỏ: Màn hình LED (1) › LED ngoài trời (2), LED trong nhà (3), Dòng COB (5, loại "dòng"); Đèn sân khấu (4) › Đèn
 * beam (6); Phòng họp (9, ứng dụng); Novastar (10, nhóm hãng) › H-Series (11, dòng); Sản phẩm khác (12, khác).
 */
function cay(): CayNhom {
  const ds: NutNhom[] = [
    { id: 1, ten: "Màn hình LED", slug: "man-hinh-led", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 2, ten: "Màn hình LED ngoài trời", slug: "man-hinh-led-ngoai-troi", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 3, ten: "Màn hình LED trong nhà", slug: "man-hinh-led-trong-nha", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 5, ten: "Dòng COB", slug: "dong-cob", cha: 1, loaiNhom: "dong", thuTu: 3 },
    { id: 4, ten: "Đèn sân khấu", slug: "den-san-khau", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 6, ten: "Đèn beam", slug: "den-beam", cha: 4, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 9, ten: "Phòng họp", slug: "man-hinh-led-phong-hop", cha: null, loaiNhom: "ung-dung", thuTu: 1 },
    { id: 10, ten: "Novastar", slug: "novastar", cha: null, loaiNhom: "hang", thuTu: 1 },
    { id: 11, ten: "H-Series", slug: "h-series", cha: 10, loaiNhom: "dong", thuTu: 1 },
    { id: 12, ten: "Sản phẩm khác", slug: "san-pham-khac", cha: null, loaiNhom: "khac", thuTu: 9 },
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

// Hãng 100 và 101 là hai bản ghi cùng tên khác cách viết ("Novastar", "NovaStar") — đã gộp thành một lựa chọn.
const hang = new Map([
  ["novastar", { ids: [100, 101], ten: "Novastar" }],
  ["boe", { ids: [200], ten: "BOE" }],
  ["yellow-river", { ids: [300], ten: "Yellow River" }],
]);
const nc: NguCanh = { cay: cay(), hangTheoSlug: hang, phamVi: null };
const ncNhom = (phamVi: number): NguCanh => ({ ...nc, phamVi });
const ds: SpLoc[] = [
  { id: 1, ten: "LED P4 ngoài trời", nhomChinh: 2, thuongHieu: 200, moiTruong: "ngoai-troi", buoc: [4] },
  { id: 2, ten: "LED P2.5 trong nhà", nhomChinh: 3, thuongHieu: 200, moiTruong: "trong-nha", buoc: [2.5] },
  { id: 3, ten: "LED P6 hai môi trường", nhomChinh: 2, thuongHieu: 200, moiTruong: "ca-hai", buoc: [6] },
  { id: 4, ten: "LED P10 ngoài trời", nhomChinh: 2, thuongHieu: 100, moiTruong: "ngoai-troi", buoc: [10] },
  { id: 5, ten: "Cabin chưa đối chiếu", nhomChinh: 2, thuongHieu: 200, moiTruong: null, buoc: [] },
  { id: 6, ten: "Đèn beam", nhomChinh: 6, thuongHieu: 300 },
  // Chưa có nhóm chính: thuộc nhóm theo `nhom` (quy tắc trang nhóm); nhóm ứng dụng không làm nó thuộc "Màn hình LED".
  { id: 7, ten: "LED cũ", nhom: [3, 9], thuongHieu: 101, moiTruong: "trong-nha", buoc: [3] },
  // Cabin nhiều phiên bản: 1,25 / 1,5 / 2,6 mm.
  { id: 8, ten: "Cabin COB nhiều bước", nhomChinh: 5, thuongHieu: 200, buoc: [1.25, 1.5, 2.6] },
  { id: 9, ten: "Bộ xử lý H5", nhomChinh: 4, nhom: [10, 11], thuongHieu: 100 },
];
const T = (x: Partial<ThamSoLoc> = {}): ThamSoLoc => ({ nhom: null, hang: null, moiTruong: null, buoc: null, trang: 1, ...x });
const ids = (xs: SpLoc[]) => xs.map((x) => x.id).sort((a, b) => a - b);
const o = (r: ReturnType<typeof tinhBoLoc>, khoa: string) => r.truong.find((f) => f.khoa === khoa);

describe("T079 đọc tham số lọc", () => {
  it("giá trị hợp lệ được nhận, giá trị lạ bị bỏ qua", () => {
    expect(docThamSo({ nhom: "man-hinh-led", hang: "boe", moiTruong: "ngoai-troi", buoc: "3-6", trang: "2" })).toEqual(T({ nhom: "man-hinh-led", hang: "boe", moiTruong: "ngoai-troi", buoc: "3-6", trang: 2 }));
    expect(docThamSo({ nhom: "<script>", moiTruong: "tren-troi", buoc: "1-100", trang: "-3" })).toEqual(T());
    expect(coLoc(docThamSo({}))).toBe(false);
  });
  it("form GET không JavaScript gửi hai ô nhom: Loại (giá trị không rỗng cuối) thắng", () => {
    expect(docThamSo({ nhom: ["man-hinh-led", "man-hinh-led-trong-nha"] }).nhom).toBe("man-hinh-led-trong-nha");
    expect(docThamSo({ nhom: ["man-hinh-led", ""] }).nhom).toBe("man-hinh-led");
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

describe("T079 lọc: AND giữa các ô, toàn bộ dữ liệu", () => {
  it("quickstart 8: Màn hình LED + ngoài trời + 3–6 mm (ca-hai tính là ngoài trời; chưa đối chiếu không lọt)", () => {
    expect(ids(apLoc(ds, T({ nhom: "man-hinh-led", moiTruong: "ngoai-troi", buoc: "3-6" }), nc))).toEqual([1, 3]);
  });
  it("nhóm lớn gồm nhóm con (kể cả loại 'dòng' — P7-01); sản phẩm chưa có nhóm chính theo trường nhóm", () => {
    expect(ids(apLoc(ds, T({ nhom: "man-hinh-led" }), nc))).toEqual([1, 2, 3, 4, 5, 7, 8]);
    expect(ids(apLoc(ds, T({ nhom: "man-hinh-led-trong-nha" }), nc))).toEqual([2, 7]);
  });
  it("hãng gộp các bản ghi trùng tên; hãng lạ → không có kết quả (không bỏ qua điều kiện)", () => {
    expect(ids(apLoc(ds, T({ hang: "novastar" }), nc))).toEqual([4, 7, 9]);
    expect(apLoc(ds, T({ hang: "khong-co" }), nc)).toEqual([]);
  });
  it("model nhiều bước điểm ảnh khớp mọi khoảng chứa một bước của nó", () => {
    expect(ids(apLoc(ds, T({ buoc: "duoi-2" }), nc))).toEqual([8]);
    expect(ids(apLoc(ds, T({ buoc: "2-3" }), nc))).toEqual([2, 8]);
  });
  it("nhóm ứng dụng, nhóm hãng, nhóm 'khác' không phải giá trị của ô Nhóm thiết bị ở /san-pham/", () => {
    for (const nhom of ["man-hinh-led-phong-hop", "novastar", "san-pham-khac"]) expect(tinhBoLoc(ds, T({ nhom }), nc).t.nhom, nhom).toBeNull();
  });
});

describe("T079 số đếm faceted: lựa chọn của ô X đếm với mọi điều kiện trừ X", () => {
  const kiem = (t: ThamSoLoc, n: NguCanh) => {
    const r = tinhBoLoc(ds, t, n);
    for (const f of r.truong)
      for (const x of f.ds) {
        const chon = doiTruong(r.t, f, x.giaTri);
        expect(x.so, `${f.khoa}=${x.giaTri}`).toBe(tinhBoLoc(ds, chon, n).kq.length);
      }
  };
  it("mỗi lựa chọn: số đếm = số kết quả khi chọn nó (nhiều tổ hợp, /san-pham/ và trang nhóm)", () => {
    for (const t of [T(), T({ nhom: "man-hinh-led" }), T({ nhom: "man-hinh-led", hang: "boe" }), T({ nhom: "man-hinh-led-ngoai-troi", moiTruong: "ngoai-troi" }), T({ hang: "novastar" })]) kiem(t, nc);
    kiem(T(), ncNhom(1));
    kiem(T({ hang: "boe", buoc: "3-6" }), ncNhom(1));
    kiem(T(), ncNhom(10));
  });
  it("chỉ hiện lựa chọn có sản phẩm, kèm số", () => {
    const r = tinhBoLoc(ds, T({ nhom: "den-san-khau" }), nc);
    expect(o(r, "hang")?.ds.map((x) => x.giaTri)).toEqual(["novastar", "yellow-river"]);
    for (const f of r.truong) for (const x of f.ds) expect(x.so, `${f.khoa}=${x.giaTri}`).toBeGreaterThan(0);
  });
});

describe("T079 ô liên kết theo nhóm", () => {
  it("/san-pham/ chưa chọn nhóm: chỉ Nhóm thiết bị và Hãng — chưa hiện thuộc tính thông số", () => {
    const r = tinhBoLoc(ds, T(), nc);
    expect(r.truong.map((f) => f.khoa)).toEqual(["nhom", "hang"]);
    expect(o(r, "nhom")?.ds.map((x) => [x.giaTri, x.so])).toEqual([
      ["man-hinh-led", 7],
      ["den-san-khau", 2],
    ]);
  });
  it("chọn nhóm: hiện Loại (nhóm con có sản phẩm), Hãng, và thuộc tính có dữ liệu trong nhóm", () => {
    const r = tinhBoLoc(ds, T({ nhom: "man-hinh-led" }), nc);
    expect(r.truong.map((f) => f.khoa)).toEqual(["nhom", "loai", "hang", "moiTruong", "buoc"]);
    expect(o(r, "loai")?.ds.map((x) => x.giaTri)).toEqual(["man-hinh-led-ngoai-troi", "man-hinh-led-trong-nha", "dong-cob"]);
    expect(o(r, "buoc")?.phu).toBe("6/7 sản phẩm có dữ liệu");
  });
  it("nhóm không có dữ liệu bước điểm ảnh / môi trường: không hiện hai ô đó", () => {
    const r = tinhBoLoc(ds, T({ nhom: "den-san-khau" }), nc);
    expect(r.truong.map((f) => f.khoa)).not.toContain("buoc");
    expect(r.truong.map((f) => f.khoa)).not.toContain("moiTruong");
  });
  it("ô Loại ở /san-pham/: 'Tất cả loại' trả về nhóm lớn; giá trị Loại hiện đúng ô", () => {
    const r = tinhBoLoc(ds, T({ nhom: "man-hinh-led-trong-nha" }), nc);
    expect(o(r, "nhom")?.giaTri).toBe("man-hinh-led");
    const loai = o(r, "loai")!;
    expect(loai.giaTri).toBe("man-hinh-led-trong-nha");
    expect(doiTruong(r.t, loai, "").nhom).toBe("man-hinh-led");
    expect(doiTruong(r.t, o(r, "nhom")!, "den-san-khau").nhom).toBe("den-san-khau");
  });
  it("trang nhóm: Loại là nhóm con của nhóm đang xem; nhóm ngoài phạm vi bị bỏ", () => {
    const r = tinhBoLoc(ds, T({ nhom: "man-hinh-led-ngoai-troi" }), ncNhom(1));
    expect(r.tong).toBe(7);
    expect(r.truong[0].khoa).toBe("loai");
    expect(ids(r.kq)).toEqual([1, 3, 4, 5]);
    expect(tinhBoLoc(ds, T({ nhom: "den-beam" }), ncNhom(1)).t.nhom).toBeNull();
  });
  it("trang nhóm hãng (theo trường nhom): Loại = dòng của hãng; ô Hãng ẩn vì chỉ một hãng", () => {
    const r = tinhBoLoc(ds, T(), ncNhom(10));
    expect(ids(r.kq)).toEqual([9]);
    expect(r.truong.map((f) => f.khoa)).not.toContain("hang");
  });
});

describe("T079 làm sạch: điều kiện không còn khớp bị bỏ và báo", () => {
  it("đổi nhóm làm hãng, bước cũ không còn sản phẩm → bỏ, báo; điều kiện còn khớp giữ nguyên", () => {
    const r = tinhBoLoc(ds, T({ nhom: "den-san-khau", hang: "boe", buoc: "3-6" }), nc);
    expect(r.t).toEqual(T({ nhom: "den-san-khau" }));
    expect(r.boDi).toEqual(["BOE", "bước 3 đến 6 mm"]);
    expect(ids(r.kq)).toEqual([6, 9]);
  });
  it("đang lọc hãng/bước: ô Nhóm vẫn đưa nhóm khác, số là số kết quả sau khi bỏ bớt điều kiện", () => {
    const r = tinhBoLoc(ds, T({ nhom: "man-hinh-led", buoc: "3-6" }), nc);
    const den = o(r, "nhom")?.ds.find((x) => x.giaTri === "den-san-khau");
    expect(den).toEqual({ giaTri: "den-san-khau", nhan: "Đèn sân khấu", so: 2, boBot: true });
    expect(tinhBoLoc(ds, doiTruong(r.t, o(r, "nhom")!, "den-san-khau"), nc).kq.length).toBe(2);
  });
  it("tổ hợp rỗng: giữ điều kiện ưu tiên hơn (nhóm → hãng → môi trường → bước)", () => {
    const r = tinhBoLoc(ds, T({ nhom: "man-hinh-led", hang: "novastar", buoc: "duoi-2" }), nc);
    expect(r.t.hang).toBe("novastar");
    expect(r.t.buoc).toBeNull();
    expect(r.boDi).toHaveLength(1);
  });
  it("giá trị lạ bị bỏ im lặng; bỏ điều kiện thì về trang 1", () => {
    const r = tinhBoLoc(ds, T({ hang: "hang-thu-x", trang: 3 }), nc);
    expect(r.boDi).toEqual([]);
    expect(r.t).toEqual(T({ trang: 3 }));
    expect(tinhBoLoc(ds, T({ nhom: "den-san-khau", hang: "boe", trang: 2 }), nc).t.trang).toBe(1);
  });
});

describe("T079 chip và thứ tự", () => {
  it("chip mỗi điều kiện; bỏ Loại về nhóm lớn, bỏ Nhóm bỏ cả Loại", () => {
    const r = tinhBoLoc(ds, T({ nhom: "man-hinh-led-ngoai-troi", hang: "boe" }), nc);
    expect(r.chip.map((c) => [c.khoa, c.nhan, chuoiLoc(c.t)])).toEqual([
      ["nhom", "Màn hình LED", "?hang=boe"],
      ["loai", "Màn hình LED ngoài trời", "?nhom=man-hinh-led&hang=boe"],
      ["hang", "BOE", "?nhom=man-hinh-led-ngoai-troi"],
    ]);
  });
  it("hãng theo thứ tự ô Hãng (sản phẩm chưa rõ hãng cuối), rồi nhóm, tên", () => {
    const x = sapXep([...ds, { id: 20, ten: "A chưa rõ hãng", nhomChinh: 2, thuongHieu: 999 }], nc).map((s) => s.id);
    // Novastar trước; trong hãng theo thứ tự nhóm chính (7 chưa có nhóm chính → sau cùng của hãng).
    expect(x.slice(0, 3)).toEqual([4, 9, 7]);
    expect(x.at(-1)).toBe(20);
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

describe("sắp tên có số thập phân (rà 28/11)", () => {
  it("P0.9 < P1.25 < P1.5625 < P1.875 < P2 < P2.5 < P10", async () => {
    const { soSanhTen } = await import("../../src/lib/boLocSanPham");
    const ds = ["Màn Hình Led P10 Trong Nhà", "Màn Hình Led P1.875 Trong Nhà", "Màn Hình Led P2 Trong Nhà", "Màn hình Led P1.5625 trong nhà", "Màn hình LED P2.5 Trong Nhà", "Màn hình LED P0.9 trong nhà", "Màn hình Led P1.25 trong nhà"];
    expect([...ds].sort(soSanhTen).map((t) => t.match(/P[\d.]+/)![0])).toEqual(["P0.9", "P1.25", "P1.5625", "P1.875", "P2", "P2.5", "P10"]);
  });
});

describe("cách xếp ở trang nhóm (03/12)", () => {
  it("sx hợp lệ vào URL sau các điều kiện lọc, không tính là đang lọc; giá trị lạ bị bỏ", () => {
    expect(docThamSo({ hang: "boe", sx: "ten", trang: "2" })).toEqual(T({ hang: "boe", sx: "ten", trang: 2 }));
    expect(docThamSo({ sx: "gia" }).sx).toBeUndefined();
    expect(coLoc(docThamSo({ sx: "buoc" }))).toBe(false);
    expect(chuoiLoc({ hang: "boe", sx: "ten", trang: 2 })).toBe("?hang=boe&sx=ten&trang=2");
  });
  it("làm sạch điều kiện giữ cách xếp", async () => {
    const { lamSach } = await import("../../src/lib/boLocSanPham");
    const nc0: NguCanh = { cay: cay(), hangTheoSlug: new Map(), phamVi: null };
    expect(lamSach([], T({ hang: "khong-co", sx: "ten" }), nc0).t.sx).toBe("ten");
  });
  it("xếp theo tên và theo bước điểm ảnh nhỏ nhất (chưa có bước xuống cuối)", async () => {
    const { sapXepTheo } = await import("../../src/lib/boLocSanPham");
    const nc0: NguCanh = { cay: cay(), hangTheoSlug: new Map(), phamVi: null };
    const ds: SpLoc[] = [
      { id: 1, ten: "B P10", buoc: [10] },
      { id: 2, ten: "A không bước" },
      { id: 3, ten: "C P2.5", buoc: [2.5, 3.9] },
    ];
    expect(sapXepTheo(ds, nc0, "ten").map((x) => x.id)).toEqual([2, 1, 3]);
    expect(sapXepTheo(ds, nc0, "buoc").map((x) => x.id)).toEqual([3, 1, 2]);
  });
});
