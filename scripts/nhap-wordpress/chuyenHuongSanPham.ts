/**
 * Chuyển hướng phạm vi sản phẩm (T040, T038) từ du-lieu/url-cu.csv, dòng `go`/`gop` có đích đã duyệt (cột `den`):
 * - thực thể là san-pham / nhom-san-pham không nhập (23 sản phẩm ngừng bán, nhóm Kystar…), VÀ
 * - alias không có thực thể (vd /danh-muc-san-pham/den-san-khau/den-skylight/, /tu-khoa-san-pham/…) mà đích là một
 *   trang sản phẩm/nhóm đang sống (Codex P3-06). Alias trỏ tới bài viết, tác giả… chờ các bước nhập sau (đếm "cho-buoc-sau").
 * Ghi qua collection ChuyenHuong trong giao dịch có khóa URL; lõi vòng đời URL kiểm đích sống, đúng một bước.
 * Đã có với cùng đích → bỏ qua; khác đích → xung đột (mã thoát 1). Lỗi ghi → mã thoát 1.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { trongGiaoDichUrl } from "../../src/hooks/giaoDichUrl";
import type { ThongKe } from "./sanPham";

const PHAM_VI = /^(san-pham|nhom-san-pham):/;
const khoaCuaDich = (den: string) => den.replace(/^https?:\/\/[^/]+/, "").replace(/^\/+|\/+$/g, "").normalize("NFC").toLowerCase();

export async function nhapChuyenHuongSanPham(payload: Payload, tk: ThongKe) {
  const dem = (k: string) => (tk[k] = (tk[k] ?? 0) + 1);
  const t = readFileSync(path.resolve("du-lieu/url-cu.csv"), "utf8").replace(/^﻿/, "");
  for (const dong of t.split("\n").slice(1)) {
    const o = [...dong.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (o.length < 5) continue;
    const [khoa, , phanLoai, thucThe, den] = o;
    if (!["go", "gop"].includes(phanLoai) || !den) continue;
    if (!PHAM_VI.test(thucThe)) {
      if (thucThe) continue; // thực thể ngoài phạm vi sản phẩm (bài viết…) — bước nhập khác
      // Alias không thực thể: chỉ nhận khi đích là trang sản phẩm/nhóm đang sống.
      const dich = await payload.find({ collection: "duong-dan", where: { slug: { equals: khoaCuaDich(den) } }, limit: 1, depth: 0 });
      const loai = (dich.docs[0] as { loai?: string } | undefined)?.loai;
      if (loai !== "san-pham" && loai !== "nhom-san-pham") {
        dem("chuyen-huong-cho-buoc-sau");
        continue;
      }
    }
    const co = await payload.find({ collection: "chuyen-huong", where: { tu: { equals: khoa } }, limit: 1, depth: 0 });
    const daCo = co.docs[0] as { den?: string | null } | undefined;
    if (daCo) {
      if (khoaCuaDich(daCo.den ?? "") === khoaCuaDich(den)) dem("chuyen-huong-da-co");
      else {
        console.error(`  ✗ /${khoa}/: đã có chuyển hướng tới ${daCo.den}, danh mục ghi ${den}`);
        dem("chuyen-huong-xung-dot");
      }
      continue;
    }
    try {
      await trongGiaoDichUrl(payload, (req) =>
        payload.create({ collection: "chuyen-huong", data: { tu: khoa, den, lyDo: phanLoai as "go" | "gop", ghiChu: `Nhập từ url-cu.csv (${thucThe || "alias"})` }, depth: 0, req }),
      );
      dem("chuyen-huong-moi");
    } catch (e) {
      console.error(`  ✗ /${khoa}/ → ${den}: ${(e as Error).message}`);
      dem("chuyen-huong-loi");
    }
  }
}
