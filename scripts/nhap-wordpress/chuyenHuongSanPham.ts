/**
 * Chuyển hướng cho sản phẩm / nhóm KHÔNG nhập (T040, T038): các dòng `go`/`gop` thuộc thực thể san-pham hoặc nhom-san-pham
 * trong du-lieu/url-cu.csv (23 sản phẩm ngừng bán, nhóm Kystar… — đã áp 301 trên web thật ở đợt dọn 1), tới đích đã duyệt
 * trong cột `den`. Ghi qua collection ChuyenHuong trong giao dịch có khóa URL, nên lõi vòng đời URL kiểm: đích phải là
 * trang sống, nguồn không trùng trang sống, đúng một bước. Đã có thì bỏ qua (chạy lại được).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { trongGiaoDichUrl } from "../../src/hooks/giaoDichUrl";
import type { ThongKe } from "./sanPham";

export async function nhapChuyenHuongSanPham(payload: Payload, tk: ThongKe) {
  const t = readFileSync(path.resolve("du-lieu/url-cu.csv"), "utf8").replace(/^﻿/, "");
  for (const dong of t.split("\n").slice(1)) {
    const o = [...dong.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (o.length < 5) continue;
    const [khoa, , phanLoai, thucThe, den] = o;
    if (!["go", "gop"].includes(phanLoai) || !/^(san-pham|nhom-san-pham):/.test(thucThe) || !den) continue;
    const co = await payload.find({ collection: "chuyen-huong", where: { tu: { equals: khoa } }, limit: 1, depth: 0 });
    if (co.docs[0]) {
      tk["chuyen-huong-da-co"] = (tk["chuyen-huong-da-co"] ?? 0) + 1;
      continue;
    }
    try {
      await trongGiaoDichUrl(payload, (req) =>
        payload.create({ collection: "chuyen-huong", data: { tu: khoa, den, lyDo: phanLoai as "go" | "gop", ghiChu: `Nhập từ url-cu.csv (${thucThe})` }, depth: 0, req }),
      );
      tk["chuyen-huong-moi"] = (tk["chuyen-huong-moi"] ?? 0) + 1;
    } catch (e) {
      console.error(`  ✗ /${khoa}/ → ${den}: ${(e as Error).message}`);
      tk["chuyen-huong-loi"] = (tk["chuyen-huong-loi"] ?? 0) + 1;
    }
  }
}
