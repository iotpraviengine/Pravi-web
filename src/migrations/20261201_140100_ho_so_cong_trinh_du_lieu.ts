import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 01/12 (Mạnh: chuẩn hoá trang danh sách và trang con dự án thành hồ sơ công trình): điền "Hồ sơ công trình" cho 43 công
 * trình từ du-lieu/ho-so-cong-trinh/ho-so.json — biên tập lại từ chính bài dự án gốc (chỉ dữ kiện bài có; bỏ đoạn xu hướng,
 * "vì sao chọn SKV", lời quảng cáo). Album = ảnh công trình đang có (trỏ theo đường dẫn gốc duongDanCu của ảnh trong `anh` của chính công trình) + ảnh
 * chỉ có trong bài (đường dẫn /wp-content/… đang phục vụ), mỗi ảnh một loại (hoàn thiện / thi công / bản vẽ / thiết bị /
 * khác), chú thích riêng; ảnh đại diện = ảnh hoàn thiện rõ nhất (đã xem từng ảnh). Bỏ ảnh trùng, ảnh minh họa chung, ảnh của
 * công trình khác.
 * Ghi đè an toàn: hồ sơ chỉ ghi khi mọi trường hồ sơ còn trống; lùi chỉ xoá hồ sơ còn đúng như đã ghi; tên, địa điểm, loại không gian chỉ đổi
 * khi còn đúng giá trị cũ. Ảnh album không tìm thấy theo đường dẫn gốc thì bỏ ảnh đó (ghi log). KHÔNG đụng phần cần kỹ thuật xác minh
 * (bước điểm ảnh, diện tích, sản phẩm đã dùng, xác minh). Chạy lại an toàn.
 */
type HoSo = {
  id: number;
  slugBai: string;
  tenCu: string;
  ten: string | null;
  diaDiemCu: string | null;
  diaDiem: string;
  loaiKhongGianCu: string | null;
  loaiKhongGian: string | null;
  soAnh: number;
  vaiTro: string | null;
  hangMuc: string;
  moDau: string;
  thongTinNhanh: { nhan: string; giaTri: string }[];
  yeuCau: string[];
  giaiPhap: string[];
  ketQua: string[];
  cauHinh: { hangMuc: string; thietBi: string }[];
  moRong: { tieuDe?: string; bang?: unknown } | null;
  video: { youtubeId: string; moTa?: string }[];
  album: { viTriAnh?: number; duongCu?: string; duongDan?: string; loai: string; chuThich: string; laBia: boolean }[];
};
type CtDoc = {
  id: number;
  ten: string;
  diaDiem?: string | null;
  loaiKhongGian?: string | null;
  anh?: (number | { id: number; duongDanCu?: string | null })[] | null;
  vaiTro?: string | null;
  hangMuc?: string | null;
  moDau?: string | null;
  thongTinNhanh?: unknown[] | null;
  yeuCau?: unknown[] | null;
  giaiPhap?: { doan?: string }[] | null;
  ketQua?: unknown[] | null;
  cauHinh?: unknown[] | null;
  video?: unknown[] | null;
  album?: unknown[] | null;
  moRong?: { tieuDe?: string | null; bang?: unknown } | null;
};
/** Hồ sơ còn trống hoàn toàn (Codex 01/12: không chỉ moDau + album — tránh ghi đè phần người dùng đã điền tay). */
const hoSoTrong = (c: CtDoc) =>
  !c.vaiTro &&
  !(c.hangMuc ?? "").trim() &&
  !(c.moDau ?? "").trim() &&
  ![c.thongTinNhanh, c.yeuCau, c.giaiPhap, c.ketQua, c.cauHinh, c.video, c.album].some((x) => (x ?? []).length) &&
  !(c.moRong?.tieuDe ?? "").trim() &&
  !c.moRong?.bang;
/** Hồ sơ vẫn đúng như migration đã ghi (để lùi chỉ xoá phần của migration). */
const conNguyen = (c: CtDoc, h: HoSo) =>
  (c.moDau ?? "") === (h.moDau || "") && JSON.stringify((c.giaiPhap ?? []).map((g) => g.doan)) === JSON.stringify(h.giaiPhap) && (c.album ?? []).length <= h.album.length;

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ds = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/ho-so-cong-trinh/ho-so.json"), "utf8")) as HoSo[];
  let ghi = 0;
  const boAlbum: number[] = [];
  for (const h of ds) {
    const bai = (await payload.find({ collection: "bai-viet", where: { slug: { equals: h.slugBai } }, limit: 1, depth: 0, req, overrideAccess: true, select: { slug: true } })).docs[0];
    if (!bai) continue;
    // depth 1: lấy duongDanCu của từng ảnh để trỏ album đúng ảnh (không theo vị trí — Codex 01/12).
    const ct = (await payload.find({ collection: "cong-trinh", where: { baiViet: { equals: bai.id } }, limit: 1, depth: 1, req, overrideAccess: true })).docs[0] as unknown as CtDoc | undefined;
    if (!ct) continue;
    const data: Record<string, unknown> = {};
    if (h.ten && ct.ten === h.tenCu) data.ten = h.ten;
    if ((ct.diaDiem ?? null) === h.diaDiemCu && h.diaDiem !== h.diaDiemCu) data.diaDiem = h.diaDiem;
    if (h.loaiKhongGian && (ct.loaiKhongGian ?? null) === h.loaiKhongGianCu) data.loaiKhongGian = h.loaiKhongGian;
    if (hoSoTrong(ct)) {
      const theoDuong = new Map((ct.anh ?? []).filter((a): a is { id: number; duongDanCu?: string | null } => typeof a === "object").map((a) => [a.duongDanCu ?? "", a.id]));
      const album = h.album
        .map((a) => ({ anh: a.duongCu ? theoDuong.get(a.duongCu) : undefined, duongDan: a.duongDan, loai: a.loai, chuThich: a.chuThich, laBia: a.laBia, can: Boolean(a.duongCu) }))
        .filter((a) => {
          if (a.can && !a.anh) boAlbum.push(h.id);
          return a.anh || a.duongDan;
        })
        .map(({ can: _can, ...a }) => a);
      Object.assign(data, {
        vaiTro: h.vaiTro,
        hangMuc: h.hangMuc || null,
        moDau: h.moDau || null,
        thongTinNhanh: h.thongTinNhanh,
        yeuCau: h.yeuCau.map((doan) => ({ doan })),
        giaiPhap: h.giaiPhap.map((doan) => ({ doan })),
        ketQua: h.ketQua.map((doan) => ({ doan })),
        cauHinh: h.cauHinh,
        moRong: h.moRong ? { tieuDe: h.moRong.tieuDe ?? null, bang: h.moRong.bang ?? null } : { tieuDe: null, bang: null },
        video: h.video.map((v) => ({ youtubeId: v.youtubeId, moTa: v.moTa ?? null })),
        album,
      });
    }
    if (!Object.keys(data).length) continue;
    await payload.update({ collection: "cong-trinh", id: ct.id, data: data as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    ghi++;
  }
  payload.logger.info(`ho_so_cong_trinh_du_lieu: ghi ${ghi}/${ds.length} công trình${boAlbum.length ? `; ảnh album không tìm thấy (bỏ ảnh đó): ${boAlbum.join(", ")}` : ""}`);
}

export async function down({ payload, req }: MigrateDownArgs): Promise<void> {
  // Gỡ hồ sơ (bảng con do migration schema 140000 xoá khi lùi tiếp); tên / địa điểm / loại trả về giá trị cũ nếu còn giá trị mới.
  const ds = JSON.parse(readFileSync(path.resolve("src/migrations/du-lieu/ho-so-cong-trinh/ho-so.json"), "utf8")) as HoSo[];
  for (const h of ds) {
    const bai = (await payload.find({ collection: "bai-viet", where: { slug: { equals: h.slugBai } }, limit: 1, depth: 0, req, overrideAccess: true, select: { slug: true } })).docs[0];
    if (!bai) continue;
    const ct = (await payload.find({ collection: "cong-trinh", where: { baiViet: { equals: bai.id } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as CtDoc | undefined;
    if (!ct) continue;
    // Chỉ xoá hồ sơ còn đúng như migration đã ghi; hồ sơ đã sửa tay sau đó giữ nguyên.
    const data: Record<string, unknown> = conNguyen(ct, h)
      ? { vaiTro: null, hangMuc: null, moDau: null, thongTinNhanh: [], yeuCau: [], giaiPhap: [], ketQua: [], cauHinh: [], video: [], album: [], moRong: { tieuDe: null, bang: null } }
      : {};
    if (h.ten && ct.ten === h.ten) data.ten = h.tenCu;
    if (ct.diaDiem === h.diaDiem) data.diaDiem = h.diaDiemCu;
    if (h.loaiKhongGian && ct.loaiKhongGian === h.loaiKhongGian) data.loaiKhongGian = h.loaiKhongGianCu;
    if (Object.keys(data).length) await payload.update({ collection: "cong-trinh", id: ct.id, data: data as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  }
}
