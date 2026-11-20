/**
 * Bước `suon` (T103, FR-018): áp cây nhóm sản phẩm và nhóm chính của sản phẩm theo sườn web SKV mới v5.
 *   npm run nhap:wp -- --nhap suon            (chạy sau thuong-hieu,nhom,san-pham; chạy lại bao nhiêu lần cũng được)
 * - suon-nhom.json: tên hiển thị, nhóm cha, loại nhóm, thứ tự theo slug (URL giữ nguyên); tạo nhóm mới có `moi: true`.
 *   Nhóm hãng (danh sách `hang`) thành loại "hang", nhóm con trực tiếp của hãng thành "dong".
 * - nhom-chinh-sp.json: nhóm chính từng sản phẩm (theo wpId); nhóm chính cũng được thêm vào danh sách nhóm của sản phẩm.
 * - Chỉ ghi khi khác (không tạo phiên bản thừa); bỏ qua mục trong thùng rác, bản nháp (luuCoUrl).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { trongGiaoDichUrl } from "../../src/hooks/giaoDichUrl";
import { luuCoUrl, type ThongKe } from "./sanPham";

type DongNhom = { ten: string; cha: string | null; loai: string; thuTu: number; moi?: boolean };
type Nhom = { id: number; slug: string; wpId?: number | null; cha?: number | null; loaiNhom?: string; ten: string; thuTu?: number };

const docJson = <T>(ten: string): T => JSON.parse(readFileSync(path.resolve("scripts/nhap-wordpress", ten), "utf8")) as T;
const cong = (tk: ThongKe, k: string) => (tk[k] = (tk[k] ?? 0) + 1);

async function tatCaNhom(payload: Payload): Promise<Map<string, Nhom>> {
  const r = await payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: true, draft: true, select: { slug: true, wpId: true, cha: true, loaiNhom: true, ten: true, thuTu: true } });
  return new Map((r.docs as unknown as Nhom[]).map((n) => [n.slug, n]));
}

/** Thứ tự tạo/sửa: cha trước con. */
function theoDoSau(nhom: Record<string, DongNhom>): string[] {
  const sau = (s: string, d = 0): number => (nhom[s]?.cha && d < 10 ? 1 + sau(nhom[s].cha!, d + 1) : 0);
  return Object.keys(nhom).sort((a, b) => sau(a) - sau(b));
}

export async function apSuon(payload: Payload, tk: ThongKe) {
  const cfg = docJson<{ nhom: Record<string, DongNhom>; hang: string[] }>("suon-nhom.json");
  const chinh = docJson<{ sanPham: Record<string, string> }>("nhom-chinh-sp.json").sanPham;
  let ds = await tatCaNhom(payload);

  // 1. Nhóm mới (chưa có trên web cũ): tạo, cha gắn ở bước 2.
  for (const slug of theoDoSau(cfg.nhom)) {
    const d = cfg.nhom[slug];
    if (ds.has(slug)) continue;
    if (!d.moi) {
      console.error(`  ! suon: nhóm /${slug}/ không có trên web mới và không đánh dấu "moi" — bỏ qua`);
      cong(tk, "suon-loi-nhom-thieu");
      continue;
    }
    await trongGiaoDichUrl(payload, (req) =>
      payload.create({ collection: "nhom-san-pham", data: { ten: d.ten, slug, loaiNhom: d.loai, thuTu: d.thuTu, canDuyetVan: false, _status: "published" } as never, depth: 0, req }),
    );
    cong(tk, "suon-nhom-tao");
  }
  ds = await tatCaNhom(payload);
  const idCua = (slug: string | null) => (slug ? (ds.get(slug)?.id ?? null) : null);

  // 2. Tên, cha, loại, thứ tự theo sườn.
  const muon = new Map<string, Partial<Nhom>>();
  for (const [slug, d] of Object.entries(cfg.nhom)) muon.set(slug, { ten: d.ten, cha: idCua(d.cha), loaiNhom: d.loai, thuTu: d.thuTu });
  const idHang = new Set(cfg.hang.map(idCua).filter((x): x is number => x !== null));
  for (const slug of cfg.hang) muon.set(slug, { ...(muon.get(slug) ?? {}), cha: null, loaiNhom: "hang" });
  for (const n of ds.values()) if (n.cha && idHang.has(n.cha) && !cfg.nhom[n.slug]) muon.set(n.slug, { loaiNhom: "dong" });

  for (const [slug, m] of muon) {
    const n = ds.get(slug);
    if (!n) continue;
    const doi = Object.fromEntries(Object.entries(m).filter(([k, v]) => (n as Record<string, unknown>)[k] !== v));
    if (!Object.keys(doi).length) {
      cong(tk, "suon-nhom-khong-doi");
      continue;
    }
    if (n.wpId) await luuCoUrl(payload, "nhom-san-pham", n.wpId, {}, { tk, capNhat: () => doi });
    else
      await trongGiaoDichUrl(payload, (req) => payload.update({ collection: "nhom-san-pham", id: n.id, data: { ...doi, _status: "published" } as never, depth: 0, req }));
    cong(tk, "suon-nhom-sua");
  }

  // 3. Nhóm chính của sản phẩm. Chỉ sản phẩm đã nhập (luuCoUrl sẽ TẠO mới nếu chưa có wpId — không được dùng để tạo ở đây).
  const daNhap = new Set(
    ((await payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: true, draft: true, trash: true, select: { wpId: true } })).docs as unknown as { wpId?: number | null }[])
      .map((s) => s.wpId)
      .filter((x): x is number => typeof x === "number"),
  );
  for (const [wp, slug] of Object.entries(chinh)) {
    if (!daNhap.has(Number(wp))) {
      cong(tk, "suon-san-pham-chua-nhap");
      continue;
    }
    const idNhom = idCua(slug);
    if (!idNhom) {
      cong(tk, "suon-loi-nhom-chinh-thieu");
      continue;
    }
    try {
      await luuCoUrl(payload, "san-pham", Number(wp), {}, {
        tk,
        capNhat: (cu) => {
          const nhom = ((cu.nhom ?? []) as (number | { id: number })[]).map((x) => (typeof x === "object" ? x.id : x));
          return { nhomChinh: idNhom, nhom: nhom.includes(idNhom) ? nhom : [...nhom, idNhom] };
        },
      });
    } catch (e) {
      console.error(`  ! suon: sản phẩm wpId ${wp}: ${(e as Error).message.slice(0, 160)}`);
      cong(tk, "suon-loi-san-pham");
    }
  }
}
