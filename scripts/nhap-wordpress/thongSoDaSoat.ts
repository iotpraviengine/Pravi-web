/**
 * Thông số đã đối chiếu tài liệu hãng (T041) — NovaStar H2, H5, H9, H15.
 * Nguồn: bảng tab "Thông số kỹ thuật" viết lại từ bảng thông số chính hãng (đối chiếu 17/11/2026),
 * chụp vào du-lieu/nguon/doi-chieu-H-series/ban-moi-4-trang.json. Mỗi sản phẩm:
 * - một TaiLieu loại datasheet của hãng NovaStar (tên + phiên bản lấy từ dòng "Nguồn chuẩn" trong H*.md);
 * - thay TOÀN BỘ thongSo bằng các hàng `da-doi-chieu` trỏ về TaiLieu đó.
 * Mô tả và nội dung giữ như bản nhập (bản sửa chữ chưa được duyệt để đăng).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { luuCoUrl, type ThongKe } from "./sanPham";
import { hangTuBang } from "./tachThongSo";

const THU_MUC = path.resolve("du-lieu/nguon/doi-chieu-H-series");

/** Tài liệu hãng dùng làm nguồn cho từng model: tên + phiên bản, ngày phát hành (theo dòng "Nguồn chuẩn"/"Đối chiếu với"). */
// urlHang: "Link gốc" của trung tâm tải tài liệu NovaStar, chép trong Kho du lieu NovaStar PixelHue\NovaStar\01 Tai lieu hang\
// 00 - Danh muc tai lieu.md (mục Processors / Video Splicing Processor) — Codex P3-10.
const OSS = "https://en-website001.oss-us-east-1.aliyuncs.com/Specification/";
const NGUON: Record<string, { wpId: number; ten: string; tenBan: string; urlHang: string }> = {
  H2: { wpId: 4989, ten: "NovaStar H2 Video Wall Splicer Specifications", tenBan: "V1.17.0, 30/05/2026", urlHang: `${OSS}H2%20Video%20Wall%20Splicer%20Specifications%20%20V1.17.0.pdf` },
  H5: { wpId: 5003, ten: "NovaStar H5 Video Wall Splicer Specifications", tenBan: "V1.17.0, 30/05/2026", urlHang: `${OSS}H5%20Video%20Wall%20Splicer%20Specifications-V1.17.0.pdf` },
  H9: { wpId: 10104, ten: "NovaStar H9 Video Wall Splicer Specifications", tenBan: "V1.17.0, 30/05/2026", urlHang: `${OSS}H9%20Video%20Wall%20Splicer%20Specifications-V1.17.0.pdf` },
  H15: { wpId: 10115, ten: "NovaStar H15 Video Wall Splicer Specifications", tenBan: "V1.15.0, 30/05/2026", urlHang: `${OSS}H15%20Video%20Wall%20Splicer%20Specifications-V1.15.0.pdf` },
};

/** Kiểm lại phiên bản trong H*.md để không ghi sai nguồn nếu file soát được làm lại. */
function kiemPhienBan(model: string, tenBan: string) {
  const md = readFileSync(path.join(THU_MUC, `${model}.md`), "utf8");
  const ban = tenBan.split(",")[0];
  if (!md.includes(ban)) throw new Error(`${model}.md không nhắc tới phiên bản ${ban} — kiểm lại nguồn trước khi nhập.`);
}

export async function nhapThongSoDaSoat(payload: Payload, tk: ThongKe, ghiDe = false) {
  const banMoi = JSON.parse(readFileSync(path.join(THU_MUC, "ban-moi-4-trang.json"), "utf8")) as Record<string, { tab: string }>;
  const novastar = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "novastar" } }, limit: 1, depth: 0 })).docs[0];
  if (!novastar) throw new Error("Chưa có thương hiệu novastar — chạy bước thuong-hieu trước.");
  // urlHang các datasheet H-series nằm ở kho tải tài liệu của NovaStar — host đó phải là tên miền hãng đã duyệt (P3-22).
  const tm = ((novastar as { tenMienHang?: { tenMien?: string }[] }).tenMienHang ?? []).map((x) => ({ tenMien: x.tenMien }));
  if (!tm.some((x) => x.tenMien === new URL(OSS).hostname)) {
    await payload.update({ collection: "thuong-hieu", id: novastar.id, data: { tenMienHang: [...tm, { tenMien: new URL(OSS).hostname }] }, depth: 0 });
    tk["ten-mien-novastar-them"] = 1;
  }

  for (const [model, n] of Object.entries(NGUON)) {
    kiemPhienBan(model, n.tenBan);
    const sp = (await payload.find({ collection: "san-pham", where: { wpId: { equals: n.wpId } }, limit: 1, depth: 0, draft: true })).docs[0];
    if (!sp) {
      tk["da-soat-thieu-san-pham"] = (tk["da-soat-thieu-san-pham"] ?? 0) + 1;
      continue;
    }
    const hangs = hangTuBang(banMoi[model]?.tab ?? "");
    if (hangs.length < 20) throw new Error(`${model}: bảng đã soát chỉ có ${hangs.length} hàng — nghi đọc sai.`);

    const coTl = await payload.find({ collection: "tai-lieu", where: { ten: { equals: n.ten } }, limit: 1, depth: 0 });
    const dataTl = { ten: n.ten, loai: "datasheet" as const, hang: novastar.id, tenBan: n.tenBan, urlHang: n.urlHang, sanPham: [sp.id] };
    const tl = coTl.docs[0]
      ? await payload.update({ collection: "tai-lieu", id: coTl.docs[0].id, data: dataTl, depth: 0 })
      : await payload.create({ collection: "tai-lieu", data: dataTl, depth: 0 });

    // Đã có bảng đối chiếu (bước này chạy rồi, hoặc nhân viên đã soát) → giữ nguyên, trừ khi --ghi-de (Codex P3-07).
    const thongSo = hangs.map((h) => ({ ...h, trangThai: "da-doi-chieu", nguonTaiLieu: tl.id }));
    const daCo = ((sp as { thongSo?: { trangThai?: string }[] }).thongSo ?? []).some((h) => h.trangThai === "da-doi-chieu");
    if (daCo && !ghiDe) {
      tk["da-soat-giu-nguyen"] = (tk["da-soat-giu-nguyen"] ?? 0) + 1;
      continue;
    }
    await luuCoUrl(payload, "san-pham", n.wpId, { thongSo }, { tk, capNhat: () => ({ thongSo }) });
    tk["da-soat-san-pham"] = (tk["da-soat-san-pham"] ?? 0) + 1;
    tk["da-soat-hang"] = (tk["da-soat-hang"] ?? 0) + hangs.length;
  }
}
