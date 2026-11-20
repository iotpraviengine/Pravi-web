/**
 * Chuyển hướng phạm vi bài viết/trang (T065, T066) từ du-lieu/url-cu.csv — chạy SAU khi nhập bài, trang, chuyên mục:
 * - Dòng `go` có đích (`den`) chưa được bước sản phẩm nhập (chuyenHuongSanPham.ts): bài Gộp/Gỡ đã duyệt, alias cũ, và quy
 *   tắc Rank Math (danh mục đã quy về đích cuối MỘT bước, kể cả khi Rank Math trỏ chuỗi — viết lại để đúng một bước với
 *   các bản ghi khác). `lyDo = rank-math` khi nguồn là quy tắc Rank Math, còn lại `go`.
 * - Dòng `xoa-han` (6 bài khử khuẩn/PRAVI, đợt dọn 1 đã trả 410): `lyDo = xoa-han`, không có đích.
 * Ghi qua collection ChuyenHuong trong giao dịch có khóa URL; lõi vòng đời URL kiểm đích sống, cấm chuỗi.
 * Đã có cùng đích/lý do → bỏ qua; khác → xung đột (mã thoát 1). Đích chưa sống → lỗi (mã thoát 1).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { trongGiaoDichUrl } from "../../src/hooks/giaoDichUrl";
import type { ThongKe } from "./sanPham";

const PHAM_VI_SAN_PHAM = /^(san-pham|nhom-san-pham):/;
const khoaCuaDich = (den: string) => den.replace(/^https?:\/\/[^/]+/, "").replace(/^\/+|\/+$/g, "").normalize("NFC").toLowerCase();

export async function nhapChuyenHuongBai(payload: Payload, tk: ThongKe) {
  const dem = (k: string) => (tk[k] = (tk[k] ?? 0) + 1);
  const t = readFileSync(path.resolve("du-lieu/url-cu.csv"), "utf8").replace(/^﻿/, "");
  for (const dong of t.split("\n").slice(1)) {
    const o = [...dong.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (o.length < 7) continue;
    const [khoa, , phanLoai, thucThe, den, , nguon] = o;
    const xoaHan = phanLoai === "xoa-han";
    if (!xoaHan && !(phanLoai === "go" && den)) continue;
    if (PHAM_VI_SAN_PHAM.test(thucThe)) continue; // bước sản phẩm
    const lyDo = xoaHan ? "xoa-han" : /rank-math:/.test(nguon) ? "rank-math" : "go";

    const co = (await payload.find({ collection: "chuyen-huong", where: { tu: { equals: khoa } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as
      | { den?: string | null; lyDo?: string }
      | undefined;
    if (co) {
      const cungDich = xoaHan ? co.lyDo === "xoa-han" : co.lyDo !== "xoa-han" && khoaCuaDich(co.den ?? "") === khoaCuaDich(den);
      if (cungDich) dem("chuyen-huong-bai-da-co");
      else {
        console.error(`  ✗ /${khoa}/: đã có ${co.lyDo} ${co.den ?? ""}, danh mục ghi ${xoaHan ? "410" : den}`);
        dem("chuyen-huong-bai-xung-dot");
      }
      continue;
    }
    try {
      await trongGiaoDichUrl(payload, (req) =>
        payload.create({
          collection: "chuyen-huong",
          data: { tu: khoa, den: xoaHan ? null : den, lyDo, ghiChu: `Nhập từ url-cu.csv (${thucThe || "alias"}; ${nguon})`.slice(0, 500) } as never,
          depth: 0,
          req,
          overrideAccess: true,
        }),
      );
      dem(`chuyen-huong-bai-moi-${lyDo}`);
    } catch (e) {
      console.error(`  ✗ /${khoa}/ → ${den || "410"}: ${(e as Error).message}`);
      dem("chuyen-huong-bai-loi");
    }
  }
}
