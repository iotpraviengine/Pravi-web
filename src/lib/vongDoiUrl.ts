/**
 * Vòng đời URL — phần lõi thuần (T019), theo data-model.md "Chuyển trạng thái" và contracts/duong-dan.md "Quy tắc một bước".
 * Không phụ thuộc Payload: thao tác qua giao diện KhoUrl để kiểm thử bằng kho trong bộ nhớ.
 * Bên gọi chịu trách nhiệm chạy cả một thao tác trong MỘT giao dịch.
 */
import { chuanHoaDich, duongDanChuan, khoaTra } from "./chuanHoaUrl";
import { laTuyenDanhRieng } from "./tuyenDanhRieng";

export type LoaiTrang = "san-pham" | "bai-viet" | "nhom-san-pham" | "chuyen-muc" | "trang" | "cong-trinh" | "cong-thu";
export type LyDo = "go" | "gop" | "doi-slug" | "rank-math" | "xoa-han";

export type BanGhiDuongDan = { id: string | number; slug: string; loai: LoaiTrang; tro: string | number };
export type BanGhiChuyenHuong = { id: string | number; tu: string; den: string | null; lyDo: LyDo };

export interface KhoUrl {
  timDuongDanTheoSlug(slug: string): Promise<BanGhiDuongDan | null>;
  timDuongDanTheoTro(loai: LoaiTrang, tro: string | number): Promise<BanGhiDuongDan | null>;
  themDuongDan(b: Omit<BanGhiDuongDan, "id">): Promise<void>;
  suaSlugDuongDan(id: string | number, slug: string): Promise<void>;
  xoaDuongDan(id: string | number): Promise<void>;
  timChuyenHuongTheoTu(tu: string): Promise<BanGhiChuyenHuong | null>;
  timChuyenHuongTheoDen(den: string): Promise<BanGhiChuyenHuong[]>;
  themChuyenHuong(b: Omit<BanGhiChuyenHuong, "id">): Promise<void>;
  suaDenChuyenHuong(id: string | number, den: string): Promise<void>;
  xoaChuyenHuong(id: string | number): Promise<void>;
  tangPhienBan(): Promise<void>;
}

export class LoiUrl extends Error {}

/** Chuẩn hóa slug nhập vào (bỏ / đầu cuối, chữ thường); báo lỗi nếu rỗng hoặc dành riêng. */
export function slugHopLe(slugNhap: string): string {
  const slug = khoaTra(`/${slugNhap}`);
  if (!slug) throw new LoiUrl("Đường dẫn không hợp lệ.");
  if (laTuyenDanhRieng(slug)) throw new LoiUrl(`Đường dẫn "/${slug}/" dành cho hệ thống, chọn đường dẫn khác.`);
  return slug;
}

/** Đích cuối cùng của một URL: nếu chính nó là nguồn của một chuyển hướng thì lấy đích đó (đảm bảo một bước). */
async function dichCuoi(kho: KhoUrl, den: string): Promise<string> {
  const chuan = chuanHoaDich(den);
  const khoa = khoaTra(new URL(chuan, "https://x").pathname) ?? "";
  const ch = await kho.timChuyenHuongTheoTu(khoa);
  if (ch?.lyDo === "xoa-han") throw new LoiUrl(`Đích "${chuan}" là trang đã gỡ hẳn.`);
  return ch?.den ?? chuan;
}

/** Viết lại mọi chuyển hướng đang trỏ tới URL cũ sang đích mới (giữ một bước). */
async function vietLaiDen(kho: KhoUrl, slugCu: string, denMoi: string) {
  for (const ch of await kho.timChuyenHuongTheoDen(duongDanChuan(slugCu))) {
    if (ch.tu === khoaTra(new URL(denMoi, "https://x").pathname)) await kho.xoaChuyenHuong(ch.id); // tránh vòng X → X
    else await kho.suaDenChuyenHuong(ch.id, denMoi);
  }
}

/** Slug trở thành trang sống: bỏ chuyển hướng nào đang dùng nó làm nguồn. */
async function giaiPhongSlug(kho: KhoUrl, slug: string) {
  const ch = await kho.timChuyenHuongTheoTu(slug);
  if (ch) await kho.xoaChuyenHuong(ch.id);
}

async function kiemSlugTrong(kho: KhoUrl, slug: string, loai: LoaiTrang, tro: string | number) {
  const dang = await kho.timDuongDanTheoSlug(slug);
  if (dang && !(dang.loai === loai && String(dang.tro) === String(tro)))
    throw new LoiUrl(`Đường dẫn "/${slug}/" đang được trang khác dùng.`);
}

/** Xuất bản (lần đầu hoặc lại sau khi khôi phục): ghi slug vào bảng Đường dẫn. */
export async function xuatBan(kho: KhoUrl, slugNhap: string, loai: LoaiTrang, tro: string | number) {
  const slug = slugHopLe(slugNhap);
  const daCo = await kho.timDuongDanTheoTro(loai, tro);
  if (daCo) return doiSlug(kho, daCo, slug);
  await kiemSlugTrong(kho, slug, loai, tro);
  await giaiPhongSlug(kho, slug);
  await kho.themDuongDan({ slug, loai, tro });
  await kho.tangPhienBan();
}

/** Đổi slug của trang đã xuất bản: A → B, tự sinh 301 A → B, giữ một bước, không vòng. */
export async function doiSlug(kho: KhoUrl, banGhi: BanGhiDuongDan, slugMoiNhap: string) {
  const moi = slugHopLe(slugMoiNhap);
  const cu = banGhi.slug;
  if (moi === cu) return;
  await kiemSlugTrong(kho, moi, banGhi.loai, banGhi.tro);
  const denMoi = duongDanChuan(moi);
  await kho.suaSlugDuongDan(banGhi.id, moi); // (1)
  await vietLaiDen(kho, cu, denMoi); // (2)
  await giaiPhongSlug(kho, moi); // (3) — ví dụ đổi ngược B → A: xóa A → B
  await kho.themChuyenHuong({ tu: cu, den: denMoi, lyDo: "doi-slug" }); // (4)
  await kho.tangPhienBan();
}

/** Quản trị viên duyệt gỡ trang đã xuất bản, chọn đích 301. */
export async function duyetGo(kho: KhoUrl, loai: LoaiTrang, tro: string | number, dichKhiGo: string | null | undefined) {
  const banGhi = await kho.timDuongDanTheoTro(loai, tro);
  if (!banGhi) return; // chưa từng xuất bản → không có URL để giữ
  if (!dichKhiGo?.trim()) throw new LoiUrl("Gỡ trang đã xuất bản phải chọn trang đích để chuyển 301.");
  const dich = await dichCuoi(kho, dichKhiGo);
  if (khoaTra(new URL(dich, "https://x").pathname) === banGhi.slug) throw new LoiUrl("Trang đích không được là chính trang này.");
  await kho.xoaDuongDan(banGhi.id);
  await vietLaiDen(kho, banGhi.slug, dich);
  await kho.themChuyenHuong({ tu: banGhi.slug, den: dich, lyDo: "go" });
  await kho.tangPhienBan();
}

/** Khôi phục trang từ thùng rác: bỏ chuyển hướng "go" của nó và ghi lại bảng Đường dẫn. */
export async function khoiPhuc(kho: KhoUrl, slugNhap: string, loai: LoaiTrang, tro: string | number) {
  const slug = slugHopLe(slugNhap);
  const ch = await kho.timChuyenHuongTheoTu(slug);
  if (ch && ch.lyDo !== "go") throw new LoiUrl(`Đường dẫn "/${slug}/" đang là chuyển hướng (${ch.lyDo}); đổi slug trước khi khôi phục.`);
  if (ch) await kho.xoaChuyenHuong(ch.id);
  await kiemSlugTrong(kho, slug, loai, tro);
  await kho.themDuongDan({ slug, loai, tro });
  await kho.tangPhienBan();
}

/** Thêm chuyển hướng thủ công (quản trị viên) hoặc từ script nhập — luôn chuẩn hóa và đúng một bước. */
export async function themChuyenHuongThuCong(kho: KhoUrl, tuNhap: string, den: string | null, lyDo: LyDo) {
  const ch = await chuanBiChuyenHuong(kho, tuNhap, den, lyDo);
  await kho.themChuyenHuong({ ...ch, lyDo });
  await kho.tangPhienBan();
}

/**
 * Kiểm và chuẩn hóa một chuyển hướng sắp ghi (không ghi bản ghi đó): nguồn hợp lệ, không trùng trang sống/chuyển hướng
 * khác, đích là đích cuối (một bước), không trùng nguồn; viết lại các chuyển hướng đang trỏ tới nguồn này.
 * Dùng cho thêm thủ công trong trang quản trị (hook beforeChange) và script nhập. `boQuaId`: bản ghi đang sửa.
 */
export async function chuanBiChuyenHuong(
  kho: KhoUrl,
  tuNhap: string,
  den: string | null,
  lyDo: LyDo,
  boQuaId?: string | number,
): Promise<{ tu: string; den: string | null }> {
  const tu = khoaTra(`/${tuNhap}`);
  if (tu === null || tu === "") throw new LoiUrl("Đường dẫn nguồn không hợp lệ.");
  if (await kho.timDuongDanTheoSlug(tu)) throw new LoiUrl(`"/${tu}/" đang là trang sống, không thể chuyển hướng.`);
  const daCo = await kho.timChuyenHuongTheoTu(tu);
  if (daCo && String(daCo.id) !== String(boQuaId)) throw new LoiUrl(`"/${tu}/" đã có chuyển hướng.`);
  if (lyDo === "xoa-han") return { tu, den: null };
  if (!den) throw new LoiUrl("Chuyển hướng 301 cần đích.");
  const dich = await dichCuoi(kho, den);
  if (khoaTra(new URL(dich, "https://x").pathname) === tu) throw new LoiUrl("Đích không được trùng nguồn.");
  await vietLaiDen(kho, tu, dich);
  return { tu, den: dich };
}
