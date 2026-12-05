import { describe, expect, it } from "vitest";

import { type NguCanh, type SpLoc } from "../../src/lib/boLocSanPham";
import { apNhieu, boNhomAn, chuoiNhieu, coLocNhieu, docThamSoNhieu, tinhNhieu, type ThamSoNhieu } from "../../src/lib/boLocNhieu";
import type { CayNhom, NutNhom } from "../../src/lib/cayNhom";

/**
 * Cây nhóm nhỏ: Màn hình LED (1) › LED ngoài trời (2), LED trong nhà (3), Dòng COB (5, loại "dòng"); Đèn sân khấu (4) › Đèn
 * beam (6); Phòng họp (9, ứng dụng); Novastar (10, nhóm hãng) › H-Series (11, dòng); Sản phẩm khác (12, khác).
 */
function cay(): CayNhom {
  const ds: NutNhom[] = [
    { id: 1, ten: "Linh kiện màn LED", slug: "phu-kien-man-led", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 2, ten: "Màn hình LED ngoài trời", slug: "man-hinh-led-ngoai-troi", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 3, ten: "Màn hình LED trong nhà", slug: "man-hinh-led-trong-nha", cha: 1, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 5, ten: "Dòng COB", slug: "dong-cob", cha: 1, loaiNhom: "dong", thuTu: 3 },
    { id: 4, ten: "Đèn sân khấu", slug: "den-san-khau", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 2 },
    { id: 6, ten: "Đèn beam", slug: "den-beam", cha: 4, loaiNhom: "loai-thiet-bi", thuTu: 1 },
    { id: 9, ten: "Phòng họp", slug: "man-hinh-led-phong-hop", cha: null, loaiNhom: "ung-dung", thuTu: 1 },
    { id: 10, ten: "Novastar", slug: "novastar", cha: null, loaiNhom: "hang", thuTu: 1 },
    { id: 11, ten: "H-Series", slug: "h-series", cha: 10, loaiNhom: "dong", thuTu: 1 },
    { id: 12, ten: "Sản phẩm khác", slug: "san-pham-khac", cha: null, loaiNhom: "khac", thuTu: 9 },
    { id: 13, ten: "Màn hình LED", slug: "man-hinh-led", cha: null, loaiNhom: "loai-thiet-bi", thuTu: 0 },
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
  { id: 20, ten: "Màn hình LED P2.5 trong nhà", nhomChinh: 13, thuongHieu: 200, buoc: [2.5] },
];

const T = (x: Partial<ThamSoNhieu> = {}): ThamSoNhieu => ({ nhom: null, loai: [], hang: [], moiTruong: null, buoc: null, tt: {}, sx: "mac-dinh", trang: 1, ...x });
const ids = (a: SpLoc[]) => a.map((x) => x.id).sort((p, q) => p - q);

describe("bộ lọc nhiều lựa chọn /san-pham/ (28/11)", () => {
  it("đọc URL: hãng lặp tham số, loại chỉ giữ một; giá trị lạ bỏ; ?nhom=<nhóm con> cũ → nhóm lớn + loại", () => {
    expect(docThamSoNhieu({ nhom: "phu-kien-man-led", loai: ["man-hinh-led-trong-nha", "man-hinh-led-ngoai-troi"], hang: ["boe", "novastar", "khong-co"], sx: "ten", trang: "2" }, nc)).toEqual(
      // 05/12: danh mục con chọn một — link cũ nhiều giá trị lấy giá trị hợp lệ đầu tiên.
      T({ nhom: "phu-kien-man-led", loai: ["man-hinh-led-trong-nha"], hang: ["boe", "novastar"], sx: "ten", trang: 2 }),
    );
    expect(docThamSoNhieu({ nhom: "phu-kien-man-led", loai: ["khong-co", "man-hinh-led-ngoai-troi", "man-hinh-led-trong-nha"] }, nc)).toEqual(
      T({ nhom: "phu-kien-man-led", loai: ["man-hinh-led-ngoai-troi"] }),
    );
    expect(docThamSoNhieu({ nhom: "man-hinh-led-ngoai-troi" }, nc)).toEqual(T({ nhom: "phu-kien-man-led", loai: ["man-hinh-led-ngoai-troi"] }));
    // Nhóm ứng dụng, nhóm hãng không phải nhóm thiết bị: bỏ.
    expect(docThamSoNhieu({ nhom: "man-hinh-led-phong-hop" }, nc)).toEqual(T());
    expect(docThamSoNhieu({ hang: "boe" }, nc)).toEqual(T({ hang: ["boe"] }));
  });
  it("chuỗi URL ổn định, bỏ mặc định; sắp xếp không tính là đang lọc", () => {
    expect(chuoiNhieu(T({ nhom: "phu-kien-man-led", loai: ["a", "b"], hang: ["boe", "novastar"], sx: "buoc", trang: 3 }))).toBe("?nhom=phu-kien-man-led&loai=a&loai=b&hang=boe&hang=novastar&sx=buoc&trang=3");
    expect(chuoiNhieu(T())).toBe("");
    expect(coLocNhieu(T({ sx: "ten" }))).toBe(false);
  });
  it("trong một ô là HOẶC, giữa các ô là VÀ", () => {
    expect(ids(apNhieu(boNhomAn(ds, nc), T({ hang: ["boe", "yellow-river"] }), nc))).toEqual([1, 2, 3, 5, 6, 8]);
    expect(ids(apNhieu(ds, T({ nhom: "phu-kien-man-led", hang: ["novastar"] }), nc))).toEqual([4, 7]);
    expect(ids(apNhieu(ds, T({ nhom: "phu-kien-man-led", loai: ["man-hinh-led-trong-nha", "man-hinh-led-ngoai-troi"] }), nc))).toEqual([1, 2, 3, 4, 5, 7]);
  });
  it("số đếm của mỗi lựa chọn = số kết quả khi chọn thêm nó", () => {
    const t = T({ nhom: "phu-kien-man-led", hang: ["boe"] });
    const r = tinhNhieu(ds, t, nc);
    for (const h of r.hang.filter((x) => !x.chon)) expect(h.so).toBe(apNhieu(ds, { ...t, hang: [h.giaTri] }, nc).length);
    for (const l of r.nhom.find((n) => n.chon)!.con) expect(l.so).toBe(apNhieu(ds, { ...t, loai: [l.giaTri] }, nc).length);
    for (const b of r.buoc!.ds) expect(b.so).toBe(apNhieu(ds, { ...t, buoc: b.giaTri }, nc).length);
  });
  it("ô thông số chỉ hiện khi đã chọn nhóm có dữ liệu; chip bỏ từng điều kiện", () => {
    expect(tinhNhieu(ds, T(), nc).buoc).toBeNull();
    expect(tinhNhieu(ds, T({ nhom: "den-san-khau" }), nc).buoc).toBeNull();
    const r = tinhNhieu(ds, T({ nhom: "phu-kien-man-led", hang: ["boe", "novastar"], buoc: "3-6" }), nc);
    expect(r.chip.map((c) => [c.khoa, c.nhan, chuoiNhieu(c.t)])).toEqual([
      ["nhom", "Linh kiện màn LED", "?hang=boe&hang=novastar"],
      ["hang", "BOE", "?nhom=phu-kien-man-led&hang=novastar&buoc=3-6"],
      ["hang", "Novastar", "?nhom=phu-kien-man-led&hang=boe&buoc=3-6"],
      ["buoc", "Bước 3 đến 6 mm", "?nhom=phu-kien-man-led&hang=boe&hang=novastar"],
    ]);
  });
  it("sắp xếp: tên kiểu số, bước điểm ảnh nhỏ → lớn", () => {
    const r = tinhNhieu(ds, T({ nhom: "phu-kien-man-led", sx: "buoc" }), nc);
    expect(r.kq.filter((x) => x.buoc?.length).map((x) => x.id)).toEqual([8, 2, 7, 1, 3, 4]);
  });
  it("nhóm Màn hình LED không bày ở /san-pham/: không trong ô Nhóm, không vào lưới; ?nhom=man-hinh-led coi như không lọc", () => {
    const r = tinhNhieu(ds, T(), nc);
    expect(r.nhom.map((n) => n.giaTri)).not.toContain("man-hinh-led");
    expect(r.kq.map((x) => x.id)).not.toContain(20);
    expect(r.tong).toBe(ds.length - 1);
    expect(docThamSoNhieu({ nhom: "man-hinh-led" }, nc)).toEqual(T());
  });
});
