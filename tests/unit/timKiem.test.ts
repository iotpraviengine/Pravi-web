import { describe, expect, it } from "vitest";

import { chuanHoaTim, dungMuc, mucBai, mucSanPham, tachTruong, tachTruyVan, xepHang, type SpTho } from "../../src/lib/timKiemLoi";

/** Sản phẩm mẫu lấy theo tên thật trong dữ liệu 23/11 (bản nhập WordPress). */
let id = 0;
const sp = (ten: string, them: Partial<SpTho> = {}) => mucSanPham({ id: ++id, ten, slug: `sp-${id}`, ...them });
const bai = (tieuDe: string, noiDung = "", tomTat = "") => mucBai({ id: ++id, tieuDe, slug: `bai-${id}`, noiDung, tomTat });
const hang = (ten: string) => ({ ten });
const ts = (ten: string, giaTri: string, donVi = "", trangThai = "da-doi-chieu") => ({ ten, giaTri, donVi, trangThai });

const DU_LIEU = [
  sp("Novastar H2", { thuongHieu: hang("Novastar"), nhomChinh: hang("Bộ xử lý hình ảnh") }),
  sp("Novastar H5", { thuongHieu: hang("Novastar"), thongSo: [ts("Cổng ra", "20x RJ45"), ts("Cổng mạng", "2x RJ45")] }),
  sp("Máy Tạo Khói Đứng DJPOWER H-20V", { thuongHieu: hang("DJPOWER"), nhomChinh: hang("Máy tạo khói") }),
  sp("Máy Tạo Khói Đứng DJPOWER H-22V", { nhomChinh: hang("Máy tạo khói") }),
  sp("Máy Tạo Khói Đứng DJPOWER H-2VSD", { nhomChinh: hang("Máy tạo khói") }),
  sp("DJPOWER H-IP3000", { nhomChinh: hang("Máy tạo khói"), thongSo: [ts("Trọng lượng tịnh", "23", "kg")] }),
  sp("Máy Phun Khói 1500W", { nhomChinh: hang("Máy tạo khói") }),
  sp("NovaStar KU20", { thuongHieu: hang("Novastar") }),
  sp("Novastar CVT10-S", { thuongHieu: hang("Novastar") }),
  sp("Novastar VX1000", { thuongHieu: hang("Novastar") }),
  sp("Novastar VX1000 Pro", { thuongHieu: hang("Novastar") }),
  sp("PIXELHUE P20", { thuongHieu: hang("PixelHue") }),
  sp("Module LED P2.0 Indoor", { nhomChinh: hang("Module LED") }),
  sp("Màn hình LED P2.5 Trong Nhà", { nhomChinh: hang("Màn hình LED") }),
  sp("Cabin Led Ledman KCII P2.5 Indoor", { thuongHieu: hang("Ledman"), nhomChinh: hang("Màn hình LED") }),
  sp("Bàn Điều Khiển Ánh Sáng Grand MA 2 Pro", { nhomChinh: hang("Bàn điều khiển") }),
  sp("Đèn Moving Head Beam 450 I YellowRiver YR-450B", { nhomChinh: hang("Đèn sân khấu") }),
  sp("Đèn Moving Head Beam 230", { nhomChinh: hang("Đèn sân khấu") }),
  sp("Đèn Par Led 64 Full Color", { nhomChinh: hang("Đèn sân khấu") }),
  sp("Thử thông số chưa đối chiếu", { thongSo: [ts("Model", "H2", "", "chua-doi-chieu")] }),
  bai("Review - Đánh Giá Về Bộ Xử Lý Hình Ảnh Novastar H2"),
  bai("SKV Lighting Có Hẹn Tại Plase Show Hồ Chí Minh 2023"),
  bai("THÔNG BÁO LỊCH NGHỈ TẾT DƯƠNG LỊCH 2024"),
  bai("Tổng quan Novastar H Series", "<p>Dòng H gồm <strong>H2</strong>, H5, H9, H15.</p>"),
  bai("Giải Pháp Màn Hình Led Hội Trường", "<p>Màn hình LED cho hội trường…</p>"),
  bai("Tin công ty", "<p>Đơn vị cung cấp màn hình led uy tín.</p>"),
].map(dungMuc);

const tim = (q: string) => {
  const r = xepHang(DU_LIEU, q);
  return { sp: r.sanPham.map((x) => x.m.tenGoc), bai: r.baiViet.map((x) => x.m.tenGoc), r };
};

describe("chuẩn hóa, tách từ, mã model", () => {
  it("bỏ dấu, đ, hoa thường", () => {
    expect(chuanHoaTim("Đèn Sân Khấu – Moving-Head")).toBe("den san khau moving head");
    expect(tachTruyVan("MÁY PHUN KHÓI").chuoi).toBe(tachTruyVan("may phun khoi").chuoi);
  });
  it("mã nối '-' thành một mã (dữ liệu: H-20V, YR-450B, CVT10-S); '.' không ghép (P2.5 ≠ P25)", () => {
    expect([...tachTruong("DJPOWER H-20V").ma]).toContain("h20v");
    expect([...tachTruong("YR-450B").ma]).toContain("yr450b");
    expect([...tachTruong("Novastar CVT10-S").ma]).toEqual(expect.arrayContaining(["cvt10", "cvt10s"]));
    expect([...tachTruong("Màn hình LED P2.5").ma]).not.toContain("p25");
    // Khoảng trắng phía dữ liệu không ghép: "Grand MA 2" không thành mã ma2.
    expect([...tachTruong("Grand MA 2 Pro").ma]).toEqual([]);
  });
  it("truy vấn mã viết rời / có gạch thành một mã: 'vx 1000', 'h 2', 'CVT-10'", () => {
    expect(tachTruyVan("vx 1000").ma).toBe("vx1000");
    expect(tachTruyVan("h 2").ma).toBe("h2");
    expect(tachTruyVan(" H-2 ").ma).toBe("h2");
    expect(tachTruyVan("CVT-10").ma).toBe("cvt10");
    expect(tachTruyVan("P2.5").ma).toBeNull();
    expect(tachTruyVan("máy phun khói").ma).toBeNull();
  });
});

describe("độ chính xác (H2 trước đây ra 51 kết quả)", () => {
  it("H2, h2, 'h 2', 'H-2' chỉ ra Novastar H2 — không H-20V, H-22V, H-2VSD, không '2,3 kg', không năm 2023/2024", () => {
    for (const q of ["H2", "h2", "h 2", "H-2"]) {
      const k = tim(q);
      expect(k.sp, q).toEqual(["Novastar H2"]);
      expect(k.bai[0], q).toBe("Review - Đánh Giá Về Bộ Xử Lý Hình Ảnh Novastar H2");
      expect(k.bai, q).not.toContain("SKV Lighting Có Hẹn Tại Plase Show Hồ Chí Minh 2023");
      expect(k.bai, q).not.toContain("THÔNG BÁO LỊCH NGHỈ TẾT DƯƠNG LỊCH 2024");
    }
  });
  it("bài chỉ nhắc mã trong nội dung vẫn có, nhưng xếp dưới bài có mã ở tiêu đề", () => {
    const k = tim("H2");
    expect(k.bai).toEqual(["Review - Đánh Giá Về Bộ Xử Lý Hình Ảnh Novastar H2", "Tổng quan Novastar H Series"]);
    expect(k.r.baiViet[0].d).toBeGreaterThan(k.r.baiViet[1].d * 5);
  });
  it("mã so nguyên mã: H20, H2S, H-20V khác nhau", () => {
    expect(tim("H20").sp).toEqual([]);
    expect(tim("H2S").sp).toEqual([]);
    expect(tim("H-20V").sp).toEqual(["Máy Tạo Khói Đứng DJPOWER H-20V"]);
    expect(tim("h20v").sp).toEqual(["Máy Tạo Khói Đứng DJPOWER H-20V"]);
  });
  it("'h 2' không kéo theo mục có chữ h và số 2 rời nhau (Grand MA 2)", () => {
    expect(tim("h 2").sp).not.toContain("Bàn Điều Khiển Ánh Sáng Grand MA 2 Pro");
  });
  it("thông số chưa đối chiếu không được tìm", () => {
    expect(tim("H2").sp).not.toContain("Thử thông số chưa đối chiếu");
  });
  it("KU20, CVT10, 'cvt-10', VX1000, 'vx 1000', YR450B", () => {
    expect(tim("KU20").sp).toEqual(["NovaStar KU20"]);
    expect(tim("CVT10").sp).toEqual(["Novastar CVT10-S"]);
    expect(tim("cvt-10").sp).toEqual(["Novastar CVT10-S"]);
    // Tên ít từ thừa hơn đứng trước.
    expect(tim("VX1000").sp).toEqual(["Novastar VX1000", "Novastar VX1000 Pro"]);
    expect(tim("vx 1000").sp).toEqual(["Novastar VX1000", "Novastar VX1000 Pro"]);
    expect(tim("yr450b").sp).toEqual(["Đèn Moving Head Beam 450 I YellowRiver YR-450B"]);
  });
  it("P20 ra PIXELHUE P20, không module P2.0; P2.0 ra module P2.0, không P20", () => {
    expect(tim("P20").sp).toEqual(["PIXELHUE P20"]);
    expect(tim("P2.0").sp).toEqual(["Module LED P2.0 Indoor"]);
    expect(tim("P2.5").sp).toEqual(expect.arrayContaining(["Màn hình LED P2.5 Trong Nhà", "Cabin Led Ledman KCII P2.5 Indoor"]));
  });
});

describe("rà trải nghiệm 28/11: truy vấn có chữ thường + số, mã viết liền hậu tố", () => {
  it("'đèn beam 230' không bị ghép thành mã, ra Đèn Moving Head Beam 230", () => {
    expect(tachTruyVan("đèn beam 230").ma).toBeNull();
    expect(tim("đèn beam 230").sp[0]).toBe("Đèn Moving Head Beam 230");
    expect(tim("den beam 230").sp[0]).toBe("Đèn Moving Head Beam 230");
    expect(tim("beam 230").sp[0]).toBe("Đèn Moving Head Beam 230");
  });
  it("'den par 64' ra đèn Par 64", () => {
    expect(tim("den par 64").sp[0]).toBe("Đèn Par Led 64 Full Color");
  });
  it("'VX1000Pro' (viết liền) ra Novastar VX1000 Pro; 'VX1000' vẫn ra cả hai", () => {
    expect(tim("VX1000Pro").sp).toEqual(["Novastar VX1000 Pro"]);
    expect(tim("vx1000 pro").sp[0]).toBe("Novastar VX1000 Pro");
    expect(tim("VX1000").sp).toEqual(["Novastar VX1000", "Novastar VX1000 Pro"]);
  });
  it("mã gạch nối + hậu tố: 'H-1 Plus' nhận h1plus", () => {
    expect([...tachTruong("Máy phun khói DJPOWER H-1 Plus").ma]).toContain("h1plus");
    expect([...tachTruong("Novastar VX1000 Pro").ma]).toContain("vx1000pro");
  });
  it("vẫn ghép mã viết rời: 'dsk 1500 v', 'h 2'", () => {
    expect(tachTruyVan("dsk 1500 v").ma).toBe("dsk1500v");
    expect(tim("h 2").sp).toEqual(["Novastar H2"]);
  });
});

describe("xếp hạng theo trường, tiếng Việt có/không dấu", () => {
  it("'máy phun khói' = 'may phun khoi'; tên trùng cụm trước, đồng nghĩa 'máy tạo khói' sau, nhóm sau cùng", () => {
    const a = tim("máy phun khói");
    expect(a.sp).toEqual(tim("may phun khoi").sp);
    expect(a.sp[0]).toBe("Máy Phun Khói 1500W");
    expect(a.sp).toContain("Máy Tạo Khói Đứng DJPOWER H-20V");
    // DJPOWER H-IP3000 chỉ khớp qua nhóm "Máy tạo khói" → sau các tên.
    expect(a.sp.at(-1)).toBe("DJPOWER H-IP3000");
  });
  it("'màn hình led' = 'man hinh led': tên trước, nhóm sau; bài chỉ nhắc cụm chung trong nội dung không độn kết quả", () => {
    const a = tim("màn hình led");
    expect(a.sp).toEqual(tim("man hinh led").sp);
    expect(a.sp.slice(0, 1)).toEqual(["Màn hình LED P2.5 Trong Nhà"]);
    expect(a.sp).toContain("Cabin Led Ledman KCII P2.5 Indoor");
    expect(a.bai).toEqual(["Giải Pháp Màn Hình Led Hội Trường"]);
  });
  it("hãng + mã: 'novastar h2'", () => {
    expect(tim("novastar h2").sp).toEqual(["Novastar H2"]);
  });
  it("đầu từ cho chữ (≥ 3): 'novas' → Novastar…; số trơn nối chữ: '1500' → 1500W", () => {
    expect(tim("novas").sp).toContain("Novastar H2");
    expect(tim("1500").sp).toContain("Máy Phun Khói 1500W");
  });
  it("không khớp → rỗng; truy vấn rỗng → rỗng", () => {
    expect(tim("khongcogi123").sp).toEqual([]);
    expect(tim("   ").sp).toEqual([]);
  });
});

describe("02/12: tìm thông minh hơn khi truy vấn gốc không ra sản phẩm", () => {
  it("bỏ từ thừa: 'giá máy phun khói', 'báo giá novastar h2', 'gia man hinh led'", () => {
    expect(tim("giá máy phun khói").sp[0]).toBe("Máy Phun Khói 1500W");
    expect(tim("báo giá novastar h2").sp[0]).toBe("Novastar H2");
    expect(tim("gia man hinh led").sp[0]).toBe("Màn hình LED P2.5 Trong Nhà");
  });
  it("không bỏ 'bàn' (bàn điều khiển)", () => {
    expect(tim("bàn điều khiển").sp[0]).toBe("Bàn Điều Khiển Ánh Sáng Grand MA 2 Pro");
  });
  it("ghép chữ gõ rời: 'pixel hue p20', 'novastar h 2'", () => {
    const a = tim("pixel hue p20");
    expect(a.sp[0]).toBe("PIXELHUE P20");
    expect(a.r.sua).toBe("pixelhue p20");
    expect(tim("novastar h 2").sp[0]).toBe("Novastar H2");
  });
  it("sửa lỗi gõ: 'novastr h2', 'movng head'", () => {
    expect(tim("novastr h2").sp[0]).toBe("Novastar H2");
    expect(tim("movng head beam").sp).toContain("Đèn Moving Head Beam 230");
  });
  it("khớp một phần: 'khói lạnh' ra máy khói, có cờ gần đúng", () => {
    const k = tim("khói lạnh");
    expect(k.r.motPhan).toBe(true);
    expect(k.sp).toContain("Máy Phun Khói 1500W");
  });
  it("truy vấn khớp đúng thì không chỉnh, không gần đúng", () => {
    const k = tim("novastar h2");
    expect(k.r.sua).toBeUndefined();
    expect(k.r.motPhan).toBeUndefined();
  });
});
