/**
 * Đọc báo cáo dọn dẹp v2 (T026) — CHỈ ĐỌC, không bao giờ ghi file xlsx.
 * Mỗi dòng → { loai, url, khoa, deXuat, sepDuyet, ghiChu, conBan, maThayThe, luotNhap }.
 * Khóa (khoa) là đường dẫn đã chuẩn hóa, dùng để ghép với dữ liệu WordPress theo URL (báo cáo không có mã WordPress).
 */
import ExcelJS from "exceljs";

import { khoaTra } from "../../src/lib/chuanHoaUrl";

export type DeXuat = "giu" | "cap-nhat" | "gop" | "go-301" | "cho-xac-nhan" | "khac";
export type DongBaoCao = {
  sheet: string;
  dong: number;
  loai: "bai-viet" | "san-pham" | "danh-muc" | "pdf";
  ten: string;
  url: string | null;
  khoa: string | null;
  deXuat: DeXuat;
  deXuatGoc: string;
  sepDuyet: string | null;
  ghiChu: string | null;
  conBan: boolean | null;
  maThayThe: string | null;
  luotNhap: number | null;
};

function docDeXuat(s: string): DeXuat {
  const t = s.normalize("NFC");
  if (t.includes("Giữ")) return "giu";
  if (t.includes("Cập nhật")) return "cap-nhat";
  if (t.includes("Gộp")) return "gop";
  if (t.includes("Gỡ")) return "go-301";
  if (t.includes("Chờ xác nhận")) return "cho-xac-nhan";
  return "khac";
}

const chu = (v: ExcelJS.CellValue): string => {
  if (v === null || v === undefined) return "";
  if (typeof v === "object" && "text" in v) return String((v as { text: unknown }).text ?? "");
  if (typeof v === "object" && "result" in v) return String((v as { result: unknown }).result ?? "");
  return String(v);
};
const lienKet = (c: ExcelJS.Cell): string | null => {
  const h = c.hyperlink ?? (typeof c.value === "object" && c.value && "hyperlink" in c.value ? (c.value as { hyperlink: string }).hyperlink : null);
  return h ? String(h) : null;
};
const khoaTuUrl = (url: string | null) => {
  if (!url) return null;
  try {
    return khoaTra(new URL(url.startsWith("http") ? url : `https://${url}`).pathname);
  } catch {
    return null;
  }
};

export async function docBaoCao(duongDan: string): Promise<DongBaoCao[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(duongDan);
  const kq: DongBaoCao[] = [];

  const bai = wb.getWorksheet("Bài viết");
  bai?.eachRow((row, i) => {
    if (i === 1) return;
    const url = lienKet(row.getCell(2));
    const dx = chu(row.getCell(6).value);
    kq.push({
      sheet: "Bài viết", dong: i, loai: "bai-viet", ten: chu(row.getCell(2).value), url, khoa: khoaTuUrl(url),
      deXuat: docDeXuat(dx), deXuatGoc: dx.trim(), sepDuyet: chu(row.getCell(9).value) || null, ghiChu: chu(row.getCell(10).value) || null,
      conBan: null, maThayThe: null, luotNhap: Number(chu(row.getCell(5).value)) || null,
    });
  });

  const sp = wb.getWorksheet("Sản phẩm");
  sp?.eachRow((row, i) => {
    if (i === 1) return;
    const url = lienKet(row.getCell(2));
    const dx = chu(row.getCell(7).value);
    const conBanO = chu(row.getCell(5).value).trim();
    kq.push({
      sheet: "Sản phẩm", dong: i, loai: "san-pham", ten: chu(row.getCell(2).value).replace(/ /g, " "), url, khoa: khoaTuUrl(url),
      deXuat: docDeXuat(dx), deXuatGoc: dx.trim(), sepDuyet: null, ghiChu: chu(row.getCell(9).value) || null,
      conBan: conBanO === "" ? true : !/ngừng/i.test(conBanO), // ô trống = còn bán
      maThayThe: chu(row.getCell(6).value) || null, luotNhap: Number(chu(row.getCell(4).value)) || null,
    });
  });

  const dm = wb.getWorksheet("Danh mục & thẻ");
  dm?.eachRow((row, i) => {
    if (i === 1) return;
    const duong = chu(row.getCell(3).value);
    const url = lienKet(row.getCell(3)) ?? (duong && duong !== "null" ? duong : null);
    const dx = chu(row.getCell(6).value);
    kq.push({
      sheet: "Danh mục & thẻ", dong: i, loai: "danh-muc", ten: `${chu(row.getCell(1).value)}: ${chu(row.getCell(2).value)}`, url, khoa: khoaTuUrl(url),
      deXuat: docDeXuat(dx), deXuatGoc: dx.trim(), sepDuyet: chu(row.getCell(8).value) || null, ghiChu: chu(row.getCell(7).value) || null,
      conBan: null, maThayThe: null, luotNhap: Number(chu(row.getCell(5).value)) || null,
    });
  });

  const pdf = wb.getWorksheet("Catalog PDF giữ lại");
  pdf?.eachRow((row, i) => {
    if (i === 1) return;
    const url = lienKet(row.getCell(2));
    kq.push({
      sheet: "Catalog PDF giữ lại", dong: i, loai: "pdf", ten: chu(row.getCell(2).value), url, khoa: khoaTuUrl(url),
      deXuat: "giu", deXuatGoc: "Giữ", sepDuyet: null, ghiChu: null, conBan: null, maThayThe: null, luotNhap: Number(chu(row.getCell(3).value)) || null,
    });
  });

  return kq;
}
