/**
 * Tách thông số khỏi HTML WordPress (T039/T040) — hiến pháp II, research 6.
 * - Mọi <table> trong mô tả ngắn, nội dung, tab tùy chỉnh → hàng thông số `chua-doi-chieu` (ẩn với khách).
 * - Phần chữ còn lại giữ lại (đã bỏ bảng). Còn số liệu trong văn (src/lib/phatHienSoLieu) → cờ cần duyệt văn.
 */
import { parse, type HTMLElement } from "node-html-parser";

import { canDuyet } from "../../src/lib/phatHienSoLieu";
import type { HangThongSo } from "../../src/lib/thongSoCongKhai";

const BIEU_TUONG = /[✅✔⭐★☆\u{1F31F}️]/gu; // ✅ ✔ ⭐ ★ ☆ 🌟 và bộ chọn biến thể
const sach = (s: string) => s.replace(BIEU_TUONG, "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
const LOI_RAC = /liên hệ ngay để có giá tốt nhất!?/gi;

/** Hàng thông số từ các bảng trong một đoạn HTML. 2 ô: tên | giá trị. 3 ô: nhóm | tên | giá trị (nhóm có thể rowspan). */
export function hangTuBang(html: string, nhomMacDinh?: string): HangThongSo[] {
  const goc = parse((html ?? "").replace(/<br\s*\/?>/gi, " · ")); // xuống dòng trong ô → dấu ngăn; textContent giải mã &lt; &amp; (innerText thì không)
  const kq: HangThongSo[] = [];
  for (const bang of goc.querySelectorAll("table")) {
    let nhomHienTai = nhomMacDinh ?? null;
    let conRowspan = 0;
    for (const tr of bang.querySelectorAll("tr")) {
      const o = tr.querySelectorAll("td,th") as HTMLElement[];
      const chu = o.map((c) => sach(c.textContent));
      if (!chu.some(Boolean)) continue;
      if (chu.length === 1) {
        nhomHienTai = chu[0]; // dòng tiêu đề nhóm (colspan)
        continue;
      }
      let nhom = nhomHienTai, ten: string, giaTri: string;
      if (chu.length >= 3) {
        nhom = chu[0] || nhomHienTai;
        ten = chu[1];
        giaTri = chu.slice(2).join(" · ");
        const rs = Number(o[0].getAttribute("rowspan") ?? "1");
        if (rs > 1) {
          nhomHienTai = nhom;
          conRowspan = rs - 1;
        }
      } else if (conRowspan > 0) {
        ten = chu[0];
        giaTri = chu[1];
        conRowspan--;
      } else {
        ten = chu[0];
        giaTri = chu[1];
      }
      if (!ten || !giaTri) continue;
      kq.push({ nhom: nhom ?? null, ten, giaTri, trangThai: "chua-doi-chieu" });
    }
  }
  return kq;
}

/**
 * Dòng "Nhãn : giá trị có số" viết thành đoạn văn (vd "Công suất : 15W") → hàng thông số chưa đối chiếu, và bỏ dòng đó
 * khỏi HTML. Một đoạn (p/li) chỉ bị tách khi MỌI dòng đều dạng "nhãn: giá trị" (nhãn 2–40 ký tự, không có số)
 * và ít nhất một giá trị có chữ số; đoạn lẫn câu văn thường giữ nguyên để cờ duyệt văn xử lý.
 */
const DONG_NHAN = /^([^:：\d]{2,40}?)\s*[:：]\s*(.+)$/;
export function tachDongNhan(html: string): { thongSo: HangThongSo[]; html: string } {
  const goc = parse((html ?? "").replace(/<br\s*\/?>/gi, "\n"));
  const thongSo: HangThongSo[] = [];
  for (const el of goc.querySelectorAll("p,li")) {
    if (el.querySelector("p,li,table")) continue;
    const dong = el.textContent.split("\n").map(sach).filter(Boolean);
    if (!dong.length) continue;
    const khop = dong.map((d) => d.match(DONG_NHAN));
    if (!khop.every(Boolean) || !khop.some((m) => /\d/.test(m![2]))) continue;
    for (const m of khop) thongSo.push({ nhom: null, ten: m![1].trim(), giaTri: m![2].trim(), trangThai: "chua-doi-chieu" });
    el.remove();
  }
  return { thongSo, html: goc.toString().replace(/\n/g, "<br>") };
}

/** Bỏ mọi bảng và lời rao "liên hệ ngay…" khỏi HTML; trả phần chữ còn lại. */
export function boBang(html: string): string {
  const goc = parse(html ?? "");
  for (const b of goc.querySelectorAll("table")) b.remove();
  return goc.toString().replace(LOI_RAC, "").replace(/<p>\s*(<span[^>]*>\s*(<em>\s*)?(<strong>\s*)?(<\/strong>\s*)?(<\/em>\s*)?<\/span>\s*)?<\/p>/gi, "").trim();
}

// Phát hiện số liệu trong văn: một nguồn duy nhất ở src/lib/phatHienSoLieu.ts (bộ nhập, hook CMS, test dùng chung).
export { canDuyet, conSoLieuTrongVan, soLieuTrongVan } from "../../src/lib/phatHienSoLieu";

export type KetQuaTach = { thongSo: HangThongSo[]; moTaNgan: string; noiDung: string; canDuyetVan: boolean };

/** Tách toàn bộ một sản phẩm: mô tả ngắn, nội dung, các tab (tiêu đề tab làm nhóm mặc định). */
export function tachSanPham(moTaNgan: string, noiDung: string, tabs: { title: string; content: string }[]): KetQuaTach {
  const dongMt = tachDongNhan(boBang(moTaNgan));
  const dongNd = tachDongNhan(boBang(noiDung));
  // Tab tùy chỉnh: cả bảng lẫn dòng "nhãn: giá trị" (Codex P3-08); tiêu đề tab làm nhóm mặc định.
  const tuTab = tabs.flatMap((t) => [...hangTuBang(t.content, sach(t.title)), ...tachDongNhan(boBang(t.content)).thongSo.map((h) => ({ ...h, nhom: sach(t.title) }))]);
  const thongSo = [...hangTuBang(moTaNgan), ...dongMt.thongSo, ...tuTab, ...hangTuBang(noiDung), ...dongNd.thongSo];
  // Bỏ trùng (cùng nhóm + tên + giá trị)
  const daCo = new Set<string>();
  const duyNhat = thongSo.filter((h) => {
    const k = `${h.nhom ?? ""}|${h.ten}|${h.giaTri}`.toLowerCase();
    if (daCo.has(k)) return false;
    daCo.add(k);
    return true;
  });
  const mt = dongMt.html.replace(/<p>\s*<\/p>/g, "").trim();
  const nd = dongNd.html.replace(/<p>\s*<\/p>/g, "").trim();
  return { thongSo: duyNhat, moTaNgan: mt, noiDung: nd, canDuyetVan: canDuyet(`${mt}\n${nd}`, duyNhat) };
}
