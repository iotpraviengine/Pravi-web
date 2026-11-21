/**
 * Bước `suon` (T103, FR-018): áp cây nhóm sản phẩm và nhóm chính của sản phẩm theo sườn web SKV mới v5.
 *   npm run nhap:wp -- --nhap suon            (chạy sau thuong-hieu,nhom,san-pham; chạy lại bao nhiêu lần cũng được)
 * - suon-nhom.json: tên hiển thị, nhóm cha, loại nhóm, thứ tự theo slug (URL giữ nguyên); tạo nhóm mới có `moi: true`.
 *   Nhóm hãng (danh sách `hang`) thành loại "hang", nhóm con trực tiếp của hãng thành "dong".
 * - nhom-chinh-sp.json: nhóm chính từng sản phẩm (theo wpId).
 *
 * Tôn trọng sửa trong CMS (Fable S-01): mỗi bản ghi lưu `suonDaAp` = giá trị bước này đã áp. Lần sau chỉ ghi trường còn
 * đúng giá trị đó (hoặc chưa từng áp); trường biên tập đã sửa thì GIỮ và báo `suon-giu-sua-cms`. `--ghi-de` (ghi lại theo
 * nguồn) thì áp lại hết — index.ts tự chạy bước này sau `nhom`/`san-pham` có `--ghi-de` (Fable S-03).
 * Không đổi trạng thái xuất bản của bản ghi đã có; bỏ qua thùng rác, bản nháp (luuCoUrl).
 * Nhóm mới nhận diện bằng `maSuon` (mã cố định), không bằng slug: biên tập đổi slug hay gỡ (slug thành chuyển hướng) thì
 * không tạo lại (Fable S-02).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { trongGiaoDichUrl } from "../../src/hooks/giaoDichUrl";
import { giongNhau, luuCoUrl, type ThongKe } from "./sanPham";

type DongNhom = { ten: string; cha: string | null; loai: string; thuTu: number; moi?: boolean };
type DaAp = Record<string, unknown>;
type Nhom = {
  id: number;
  slug: string;
  wpId?: number | null;
  cha?: number | null;
  loaiNhom?: string;
  ten: string;
  thuTu?: number;
  maSuon?: string | null;
  suonDaAp?: DaAp | null;
  deletedAt?: string | null;
  _status?: string;
};

const docJson = <T>(ten: string): T => JSON.parse(readFileSync(path.resolve("scripts/nhap-wordpress", ten), "utf8")) as T;
const cong = (tk: ThongKe, k: string, n = 1) => (tk[k] = (tk[k] ?? 0) + n);

async function tatCaNhom(payload: Payload): Promise<Nhom[]> {
  const r = await payload.find({
    collection: "nhom-san-pham",
    limit: 0,
    pagination: false,
    depth: 0,
    overrideAccess: true,
    draft: true,
    trash: true,
    select: { slug: true, wpId: true, cha: true, loaiNhom: true, ten: true, thuTu: true, maSuon: true, suonDaAp: true, deletedAt: true, _status: true },
  });
  return r.docs as unknown as Nhom[];
}

/**
 * Trường nào được ghi: đã đúng → không ghi; `ghiDe` → ghi; chưa từng áp → ghi (lần áp đầu); còn đúng giá trị lần trước đã
 * áp → ghi (sườn đổi, biên tập chưa đụng); khác cả hai → biên tập đã sửa: giữ.
 */
export function quyetTruong(cu: unknown, muon: unknown, daAp: DaAp | null | undefined, k: string, ghiDe: boolean): "dung" | "ghi" | "giu" {
  if (giongNhau(cu, muon)) return "dung";
  if (ghiDe || !daAp || !(k in daAp)) return "ghi";
  return giongNhau(cu, daAp[k]) ? "ghi" : "giu";
}

/** Dữ liệu cập nhật cho một bản ghi theo quy tắc trên; null = không cần ghi gì. */
function capNhatTheoSuon(doc: Record<string, unknown> & { suonDaAp?: DaAp | null }, muon: DaAp, ghiDe: boolean, tk: ThongKe, nhan: string): DaAp | null {
  const ghi: DaAp = {};
  const daAp: DaAp = { ...(doc.suonDaAp ?? {}) };
  for (const [k, v] of Object.entries(muon)) {
    const q = quyetTruong(doc[k], v, doc.suonDaAp, k, ghiDe);
    if (q === "giu") {
      console.warn(`  · suon: giữ ${nhan}.${k} = ${JSON.stringify(doc[k])} (đã sửa trong CMS; sườn muốn ${JSON.stringify(v)})`);
      cong(tk, "suon-giu-sua-cms");
      continue;
    }
    if (q === "ghi") ghi[k] = v;
    daAp[k] = v;
  }
  if (!Object.keys(ghi).length && giongNhau(daAp, doc.suonDaAp ?? {})) return null;
  return { ...ghi, suonDaAp: daAp };
}

export async function apSuon(payload: Payload, tk: ThongKe, ghiDe = false) {
  const cfg = docJson<{ nhom: Record<string, DongNhom>; hang: string[] }>("suon-nhom.json");
  const chinh = docJson<{ sanPham: Record<string, string> }>("nhom-chinh-sp.json").sanPham;
  // Slug đang là nguồn của một chuyển hướng = trang đã gỡ hoặc đổi slug: không tạo lại, không báo lỗi.
  const daChuyen = new Set(
    ((await payload.find({ collection: "chuyen-huong", where: { tu: { in: Object.keys(cfg.nhom) } }, limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { tu: true } }))
      .docs as unknown as { tu: string }[]).map((c) => c.tu),
  );

  let ds = await tatCaNhom(payload);
  const tim = (key: string) => (cfg.nhom[key]?.moi && ds.find((n) => n.maSuon === key)) || ds.find((n) => n.slug === key);

  // 1. Nhóm mới (chưa có trên web cũ): tạo; cha, thứ tự gắn ở bước 2.
  for (const [key, d] of Object.entries(cfg.nhom)) {
    if (tim(key)) continue;
    if (daChuyen.has(key)) {
      cong(tk, "suon-bo-qua-da-go");
      continue;
    }
    if (!d.moi) {
      console.error(`  ! suon: nhóm /${key}/ không có trên web mới và không đánh dấu "moi" — sửa suon-nhom.json`);
      cong(tk, "suon-loi-nhom-thieu");
      continue;
    }
    try {
      await trongGiaoDichUrl(payload, (req) =>
        payload.create({
          collection: "nhom-san-pham",
          // canDuyetVan: true → trang dùng mô tả tự sinh khi chưa có văn (Fable S-09).
          data: { ten: d.ten, slug: key, maSuon: key, loaiNhom: d.loai, thuTu: d.thuTu, canDuyetVan: true, _status: "published" } as never,
          depth: 0,
          req,
        }),
      );
      cong(tk, "suon-nhom-tao");
    } catch (e) {
      console.error(`  ! suon: không tạo được nhóm /${key}/: ${(e as Error).message.slice(0, 160)}`);
      cong(tk, "suon-loi-tao-nhom");
    }
  }
  ds = await tatCaNhom(payload);
  const idCua = (key: string | null) => (key ? (tim(key)?.id ?? null) : null);

  // 2. Tên, cha, loại, thứ tự theo sườn — chỉ trường biên tập chưa sửa (S-01).
  const muon = new Map<number, DaAp>();
  for (const [key, d] of Object.entries(cfg.nhom)) {
    const n = tim(key);
    if (n) muon.set(n.id, { ten: d.ten, cha: idCua(d.cha), loaiNhom: d.loai, thuTu: d.thuTu, ...(d.moi ? { maSuon: key } : {}) });
  }
  const idHang = new Set(cfg.hang.map(idCua).filter((x): x is number => x !== null));
  // Thứ tự hãng = thứ tự trong danh sách `hang` (sếp 21/11: NovaStar, PixelHue, BOE, rồi các hãng trọng tâm LedMan, DJPower,
  // Muxwave, sau đó hãng khác) — menu Thương hiệu và trang /thuong-hieu/ xếp theo đây.
  cfg.hang.forEach((slug, i) => {
    const id = idCua(slug);
    if (id !== null) muon.set(id, { ...(muon.get(id) ?? {}), cha: null, loaiNhom: "hang", thuTu: (i + 1) * 10 });
  });
  for (const n of ds) if (n.cha && idHang.has(n.cha) && !muon.has(n.id)) muon.set(n.id, { loaiNhom: "dong" });

  for (const n of ds) {
    const m = muon.get(n.id);
    if (!m || n.deletedAt) continue;
    const du = capNhatTheoSuon(n as unknown as Record<string, unknown> & Nhom, m, ghiDe, tk, `/${n.slug}/`);
    if (!du) {
      cong(tk, "suon-nhom-khong-doi");
      continue;
    }
    if (n.wpId) await luuCoUrl(payload, "nhom-san-pham", n.wpId, {}, { tk, capNhat: () => du });
    else
      await trongGiaoDichUrl(payload, (req) =>
        payload.update({ collection: "nhom-san-pham", id: n.id, data: { ...du, _status: n._status } as never, depth: 0, req, draft: n._status === "draft" }),
      );
    cong(tk, "suon-nhom-ghi");
  }

  // 3. Nhóm chính của sản phẩm (không đụng danh sách `nhom` — hub loại thiết bị lọc theo nhóm chính, Fable S-04).
  const sp = new Map(
    (
      (await payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: true, draft: true, trash: true, select: { wpId: true, nhomChinh: true, suonDaAp: true, deletedAt: true } }))
        .docs as unknown as { wpId?: number | null; nhomChinh?: number | null; suonDaAp?: DaAp | null; deletedAt?: string | null }[]
    )
      .filter((s) => typeof s.wpId === "number")
      .map((s) => [s.wpId!, s]),
  );
  for (const [wp, key] of Object.entries(chinh)) {
    const s = sp.get(Number(wp));
    if (!s) {
      cong(tk, "suon-san-pham-chua-nhap"); // luuCoUrl sẽ TẠO mới nếu chưa có wpId — không dùng để tạo ở đây
      continue;
    }
    if (s.deletedAt) continue;
    const idNhom = idCua(key);
    if (!idNhom) {
      cong(tk, "suon-loi-nhom-chinh-thieu");
      continue;
    }
    const du = capNhatTheoSuon(s as unknown as Record<string, unknown>, { nhomChinh: idNhom }, ghiDe, tk, `sản phẩm wpId ${wp}`);
    if (!du) {
      cong(tk, "suon-san-pham-khong-doi");
      continue;
    }
    try {
      await luuCoUrl(payload, "san-pham", Number(wp), {}, { tk, capNhat: () => du });
      cong(tk, "suon-san-pham-ghi");
    } catch (e) {
      console.error(`  ! suon: sản phẩm wpId ${wp}: ${(e as Error).message.slice(0, 160)}`);
      cong(tk, "suon-loi-san-pham");
    }
  }
}
