/**
 * Vòng đời URL — phần lõi thuần (T019), theo data-model.md "Chuyển trạng thái" và contracts/duong-dan.md "Quy tắc một bước".
 * Không phụ thuộc Payload: thao tác qua giao diện KhoUrl để kiểm thử bằng kho trong bộ nhớ.
 * Bên gọi chịu trách nhiệm chạy cả một thao tác trong MỘT giao dịch có khóa URL (src/hooks/giaoDichUrl.ts).
 *
 * Sửa sau rà soát Codex 19/11: đích phải là trang sống (SKV-06), chuyển hướng có chủ sở hữu — xuất bản chỉ được thu hồi
 * chuyển hướng của chính thực thể đó, không đè 410 hay chuyển hướng của thực thể khác (SKV-09), nguồn không được là
 * tuyến dành riêng (SKV-10), quy tắc ký tự slug (SKV-11), đích không có query (SKV-13).
 */
import { duongDanChuan, khoaTra } from "./chuanHoaUrl";
import { laTuyenCoDinhDaDung, laTuyenDanhRieng } from "./tuyenDanhRieng";

export type LoaiTrang = "san-pham" | "bai-viet" | "nhom-san-pham" | "chuyen-muc" | "trang" | "cong-trinh" | "cong-thu";
export type LyDo = "go" | "gop" | "doi-slug" | "rank-math" | "xoa-han";

export type BanGhiDuongDan = { id: string | number; slug: string; loai: LoaiTrang; tro: string | number };
export type BanGhiChuyenHuong = { id: string | number; tu: string; den: string | null; lyDo: LyDo; thucThe?: string | null };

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

export const thucTheCua = (loai: LoaiTrang, tro: string | number) => `${loai}:${tro}`;

/** Slug mới đặt trong CMS: chữ thường không dấu, số, gạch ngang; nhiều tầng ngăn bằng "/". */
const SLUG_MOI = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
/** Slug cũ nhập từ WordPress (đã duyệt giữ): cho mọi ký tự trừ những ký tự làm hỏng URL. */
const KY_TU_CAM = /[?#%.\\\s\u0000-\u001f\u007f]/;

/**
 * Chuẩn hóa và kiểm slug. `choPhepKyTuCu`: giữ được slug WordPress cũ có ký tự ngoài ASCII (㎡, 你好, ², _).
 */
export function slugHopLe(slugNhap: string, choPhepKyTuCu = false): string {
  if (/[?#%]/.test(slugNhap)) throw new LoiUrl("Đường dẫn không được chứa ? # %.");
  const slug = khoaTra(`/${slugNhap}`);
  if (!slug) throw new LoiUrl("Đường dẫn không hợp lệ.");
  if (slug.split("/").some((d) => d === "")) throw new LoiUrl("Đường dẫn có đoạn rỗng.");
  if (choPhepKyTuCu ? KY_TU_CAM.test(slug) : !SLUG_MOI.test(slug))
    throw new LoiUrl(choPhepKyTuCu ? "Đường dẫn chứa ký tự không dùng được." : "Đường dẫn chỉ gồm chữ thường không dấu, số và gạch ngang (ví dụ novastar-h5).");
  if (laTuyenDanhRieng(slug)) throw new LoiUrl(`Đường dẫn "/${slug}/" dành cho hệ thống, chọn đường dẫn khác.`);
  return slug;
}

const khoaCuaDich = (den: string) => khoaTra(new URL(den, "https://x").pathname) ?? "";

/**
 * Đích cuối cùng của một URL đích: chuẩn hóa, không có query/fragment, nếu là nguồn của một chuyển hướng thì lấy đích
 * đó (một bước), và BẮT BUỘC là trang đang sống hoặc tuyến cố định đã dựng (không gỡ sang 404/410).
 */
async function dichCuoi(kho: KhoUrl, den: string): Promise<string> {
  const u = new URL(den.trim(), "https://skv.lighting");
  if (u.search || u.hash) throw new LoiUrl("Trang đích không được có tham số (?…) hay neo (#…).");
  let khoa = khoaTra(u.pathname);
  if (khoa === null) throw new LoiUrl("Trang đích không hợp lệ.");
  const ch = await kho.timChuyenHuongTheoTu(khoa);
  if (ch?.lyDo === "xoa-han") throw new LoiUrl(`Đích "/${khoa}/" là trang đã gỡ hẳn.`);
  if (ch?.den) khoa = khoaCuaDich(ch.den);
  if (!laTuyenCoDinhDaDung(khoa) && !(await kho.timDuongDanTheoSlug(khoa)))
    throw new LoiUrl(`Trang đích "${duongDanChuan(khoa)}" không tồn tại. Chọn một trang đang xuất bản.`);
  return duongDanChuan(khoa);
}

/** Viết lại mọi chuyển hướng đang trỏ tới URL cũ sang đích mới (giữ một bước, tránh vòng). */
async function vietLaiDen(kho: KhoUrl, slugCu: string, denMoi: string) {
  for (const ch of await kho.timChuyenHuongTheoDen(duongDanChuan(slugCu))) {
    if (ch.tu === khoaCuaDich(denMoi)) await kho.xoaChuyenHuong(ch.id);
    else await kho.suaDenChuyenHuong(ch.id, denMoi);
  }
}

/**
 * Slug trở thành trang sống của `chuSoHuu`: chỉ được thu hồi chuyển hướng do CHÍNH thực thể đó tạo (đổi slug ngược, khôi
 * phục sau khi gỡ). 410 hoặc chuyển hướng của thực thể khác / thủ công → chặn.
 */
async function giaiPhongSlug(kho: KhoUrl, slug: string, chuSoHuu: string) {
  const ch = await kho.timChuyenHuongTheoTu(slug);
  if (!ch) return;
  // 410 do CHÍNH trang này gỡ hẳn (cachGo = go-han) → khôi phục trang là thu hồi quyết định đó; 410 khác (đợt dọn, trang
  // khác, thủ công) thì chặn.
  if (ch.lyDo === "xoa-han" && ch.thucThe !== chuSoHuu) throw new LoiUrl(`"/${slug}/" là trang đã gỡ hẳn (410). Quản trị viên phải xóa quyết định đó trước.`);
  if (ch.thucThe !== chuSoHuu) throw new LoiUrl(`"/${slug}/" đang chuyển hướng tới ${ch.den}. Quản trị viên phải xóa chuyển hướng đó trước.`);
  await kho.xoaChuyenHuong(ch.id);
}

async function kiemSlugTrong(kho: KhoUrl, slug: string, loai: LoaiTrang, tro: string | number) {
  const dang = await kho.timDuongDanTheoSlug(slug);
  if (dang && !(dang.loai === loai && String(dang.tro) === String(tro)))
    throw new LoiUrl(`Đường dẫn "/${slug}/" đang được trang khác dùng.`);
}

/** Xuất bản (lần đầu, hoặc lại sau khi khôi phục): ghi slug vào bảng Đường dẫn. */
export async function xuatBan(kho: KhoUrl, slugNhap: string, loai: LoaiTrang, tro: string | number, choPhepKyTuCu = false) {
  const daCo = await kho.timDuongDanTheoTro(loai, tro);
  if (daCo) return doiSlug(kho, daCo, slugNhap, choPhepKyTuCu);
  const slug = slugHopLe(slugNhap, choPhepKyTuCu);
  await kiemSlugTrong(kho, slug, loai, tro);
  await giaiPhongSlug(kho, slug, thucTheCua(loai, tro));
  await kho.themDuongDan({ slug, loai, tro });
  await kho.tangPhienBan();
}

/** Đổi slug của trang đã xuất bản: A → B, tự sinh 301 A → B, giữ một bước, không vòng. */
export async function doiSlug(kho: KhoUrl, banGhi: BanGhiDuongDan, slugMoiNhap: string, choPhepKyTuCu = false) {
  const cu = banGhi.slug;
  const moi = slugHopLe(slugMoiNhap, choPhepKyTuCu || khoaTra(`/${slugMoiNhap}`) === cu);
  if (moi === cu) return;
  const chu = thucTheCua(banGhi.loai, banGhi.tro);
  await kiemSlugTrong(kho, moi, banGhi.loai, banGhi.tro);
  await giaiPhongSlug(kho, moi, chu); // (3) — đổi ngược B → A: thu hồi A → B của chính nó; đè 410/của người khác: chặn
  const denMoi = duongDanChuan(moi);
  await kho.suaSlugDuongDan(banGhi.id, moi); // (1)
  await vietLaiDen(kho, cu, denMoi); // (2)
  await kho.themChuyenHuong({ tu: cu, den: denMoi, lyDo: "doi-slug", thucThe: chu }); // (4)
  await kho.tangPhienBan();
}

/** Quản trị viên duyệt gỡ trang đã xuất bản, chọn đích 301 (đích phải đang sống). */
export async function duyetGo(kho: KhoUrl, loai: LoaiTrang, tro: string | number, dichKhiGo: string | null | undefined) {
  const banGhi = await kho.timDuongDanTheoTro(loai, tro);
  if (!banGhi) return; // chưa từng xuất bản → không có URL để giữ
  if (!dichKhiGo?.trim()) throw new LoiUrl("Gỡ trang đã xuất bản phải chọn trang đích để chuyển 301.");
  if (khoaCuaDich(dichKhiGo) === banGhi.slug) throw new LoiUrl("Trang đích không được là chính trang này.");
  const dich = await dichCuoi(kho, dichKhiGo);
  if (khoaCuaDich(dich) === banGhi.slug) throw new LoiUrl("Trang đích không được là chính trang này.");
  await kho.xoaDuongDan(banGhi.id);
  await vietLaiDen(kho, banGhi.slug, dich);
  await kho.themChuyenHuong({ tu: banGhi.slug, den: dich, lyDo: "go", thucThe: thucTheCua(loai, tro) });
  await kho.tangPhienBan();
}

/**
 * Quản trị viên gỡ HẲN trang đã xuất bản (cachGo = go-han, bổ sung 20/11 — lệch số 8 giữa sườn và thiết kế 19/11): không
 * có trang tương đương nên URL trả 410. Chặn khi còn chuyển hướng trỏ vào URL này (đổi đích chúng trước, không để chuỗi
 * kết thúc ở 410). 410 gắn với chính thực thể: khôi phục trang từ thùng rác sẽ thu hồi nó.
 */
export async function goHan(kho: KhoUrl, loai: LoaiTrang, tro: string | number) {
  const banGhi = await kho.timDuongDanTheoTro(loai, tro);
  if (!banGhi) return;
  const troVao = await kho.timChuyenHuongTheoDen(duongDanChuan(banGhi.slug));
  if (troVao.length)
    throw new LoiUrl(
      `Còn ${troVao.length} chuyển hướng trỏ vào "/${banGhi.slug}/" (${troVao.slice(0, 5).map((c) => `/${c.tu}/`).join(", ")}). Chọn "gộp" vào trang tương đương, hoặc đổi đích các chuyển hướng đó trước khi gỡ hẳn.`,
    );
  await kho.xoaDuongDan(banGhi.id);
  await kho.themChuyenHuong({ tu: banGhi.slug, den: null, lyDo: "xoa-han", thucThe: thucTheCua(loai, tro) });
  await kho.tangPhienBan();
}

/** Thêm chuyển hướng thủ công (quản trị viên) hoặc từ script nhập — luôn chuẩn hóa và đúng một bước. */
export async function themChuyenHuongThuCong(kho: KhoUrl, tuNhap: string, den: string | null, lyDo: LyDo) {
  const ch = await chuanBiChuyenHuong(kho, tuNhap, den, lyDo);
  await kho.themChuyenHuong({ ...ch, lyDo, thucThe: null });
  await kho.tangPhienBan();
}

/**
 * Kiểm và chuẩn hóa một chuyển hướng sắp ghi (không ghi bản ghi đó): nguồn hợp lệ, không phải tuyến dành riêng, không
 * trùng trang sống/chuyển hướng khác, đích là trang sống (một bước); 410 không được tạo khi còn chuyển hướng trỏ vào
 * nguồn; viết lại các chuyển hướng đang trỏ tới nguồn này. `boQuaId`: bản ghi đang sửa.
 */
export async function chuanBiChuyenHuong(
  kho: KhoUrl,
  tuNhap: string,
  den: string | null,
  lyDo: LyDo,
  boQuaId?: string | number,
): Promise<{ tu: string; den: string | null }> {
  if (/[?#]/.test(tuNhap)) throw new LoiUrl("Đường dẫn nguồn không được chứa ? hay #.");
  const tu = khoaTra(`/${tuNhap}`);
  if (tu === null || tu === "") throw new LoiUrl("Đường dẫn nguồn không hợp lệ.");
  if (laTuyenDanhRieng(tu) || laTuyenCoDinhDaDung(tu)) throw new LoiUrl(`"/${tu}/" là tuyến của hệ thống, không thể chuyển hướng.`);
  if (await kho.timDuongDanTheoSlug(tu)) throw new LoiUrl(`"/${tu}/" đang là trang sống, không thể chuyển hướng.`);
  const daCo = await kho.timChuyenHuongTheoTu(tu);
  if (daCo && String(daCo.id) !== String(boQuaId)) throw new LoiUrl(`"/${tu}/" đã có chuyển hướng.`);
  if (lyDo === "xoa-han") {
    const troVao = (await kho.timChuyenHuongTheoDen(duongDanChuan(tu))).filter((c) => String(c.id) !== String(boQuaId));
    if (troVao.length) throw new LoiUrl(`Còn ${troVao.length} chuyển hướng trỏ vào "/${tu}/" (${troVao.slice(0, 5).map((c) => `/${c.tu}/`).join(", ")}). Đổi đích các chuyển hướng đó trước khi đặt 410.`);
    return { tu, den: null };
  }
  if (!den) throw new LoiUrl("Chuyển hướng 301 cần đích.");
  if (khoaCuaDich(den) === tu) throw new LoiUrl("Đích không được trùng nguồn.");
  const dich = await dichCuoi(kho, den);
  if (khoaCuaDich(dich) === tu) throw new LoiUrl("Đích không được trùng nguồn.");
  await vietLaiDen(kho, tu, dich);
  return { tu, den: dich };
}
