import { parse } from "node-html-parser";
import config from "@payload-config";
import { getPayload } from "payload";

import { duongDanChuan } from "@/lib/chuanHoaUrl";

import { AnhWp } from "@/components/AnhWp";

import s from "./mau-trang.module.css";

/** Phần dùng chung của mẫu trang sản phẩm / nhóm. Dữ liệu liên quan luôn đọc lại với quyền KHÁCH (overrideAccess: false). */

export type Ref = number | string | { id: number | string } | null | undefined;
export const idCua = (x: Ref) => (x && typeof x === "object" ? x.id : x);
export const idsCua = (xs: Ref[] | null | undefined) => (xs ?? []).map(idCua).filter((x): x is number | string => x !== null && x !== undefined);

export type AnhCongKhai = { url?: string | null; alt?: string | null };
export const anhDau = (anh: unknown): AnhCongKhai | null => {
  const a = Array.isArray(anh) ? anh[0] : null;
  return a && typeof a === "object" && (a as AnhCongKhai).url ? (a as AnhCongKhai) : null;
};

export const layPayload = () => getPayload({ config });

export type TheSp = { id: number | string; ten: string; slug: string; anh?: unknown; thuongHieu?: unknown };

/** Sản phẩm đã xuất bản (quyền khách) để dựng thẻ. */
export async function laySanPhamCongKhai(where: Record<string, unknown>, limit: number, page = 1, sort: string[] = ["ten", "id"]): Promise<{ docs: TheSp[]; tong: number }> {
  const payload = await layPayload();
  const r = await payload.find({
    collection: "san-pham",
    where: where as never,
    limit,
    page,
    sort, // thứ tự ổn định giữa các trang (luôn kết thúc bằng id)
    depth: 1,
    overrideAccess: false,
    select: { ten: true, slug: true, anh: true, thuongHieu: true },
  });
  return { docs: r.docs as unknown as TheSp[], tong: r.totalDocs };
}

/**
 * Thẻ sản phẩm. `anhChon` (trang hãng, 27/11): ảnh thiết bị đã chọn (chonAnhThietBi) đặt trong khung 4:3 nền trắng, phóng để
 * thiết bị chiếm cỡ đều nhau giữa các thẻ; không truyền thì giữ thẻ vuông như các trang khác.
 */
// Rà 28/11: ô thẻ rộng ~322 px ở 1440 (ảnh còn phóng thêm tới 1,25 lần) — sizes cũ 240px làm trình duyệt chọn bản nhỏ, ảnh mờ.
// `som`: vài ô đầu lưới tải ngay (màn đầu không hiện ô xám).
// `phu` (trang hãng 30/11): thay dòng tên hãng dưới tên sản phẩm — chuỗi thì hiện chuỗi đó, null thì không hiện dòng phụ;
// không truyền thì giữ dòng tên hãng như mọi trang khác.
export function TheSanPham({ sp, anhChon, som, phu }: { sp: TheSp; anhChon?: { url: string; bienDoi?: string; phu?: boolean } | null; som?: boolean; phu?: string | null }) {
  const anh = anhChon ?? anhDau(sp.anh);
  const hang = sp.thuongHieu && typeof sp.thuongHieu === "object" ? (sp.thuongHieu as { ten?: string; slug?: string }) : null;
  return (
    <a className={`${s.the} ${anhChon ? s.theDeu : ""}`} href={duongDanChuan(sp.slug)}>
      <span className={s.theAnh}>
        {anh?.url ? (
          <AnhWp src={anh.url} alt="" som={som} sizes="(min-width: 1280px) 340px, (min-width: 1024px) 27vw, 46vw" style={anhChon?.bienDoi ? { transform: anhChon.bienDoi } : anhChon?.phu ? { objectFit: "cover" } : undefined} />
        ) : null}
      </span>
      <span className={s.theThan}>
        {/* Mã model (CVT10-S, ET16S-G) không bị tách ở dấu gạch hay giữa chừng: mỗi từ là một khối không ngắt (rà 30/11 trang
            hãng; 03/12 áp cho mọi trang). Từ dài hơn 14 ký tự vẫn được ngắt để không tràn thẻ hẹp 2 cột trên điện thoại. */}
        <h3>
          {sp.ten.split(/\s+/).map((tu, i) =>
            tu.length <= 14 ? (
              <span key={i} className={s.tuLien}>
                {i ? " " : ""}
                {tu}
              </span>
            ) : (
              <span key={i}>{(i ? " " : "") + tu}</span>
            ),
          )}
        </h3>
        {phu !== undefined ? (phu ? <p className={s.theHang}>{phu}</p> : null) : hang && hang.slug !== "chua-ro-hang" ? <p className={s.theHang}>{hang.ten}</p> : null}
      </span>
    </a>
  );
}

/* ---------- Bài viết, phân trang (Phase 5) ---------- */

export type TheBai = { id: number | string; tieuDe: string; slug: string; ngayDang?: string | null; tomTat?: string | null; anhDaiDien?: unknown; loaiBai?: string | null; chuyenMuc?: unknown };

/** Nhãn loại bài trên thẻ (kiểu luxwave.vn: "TIN TỨC", "KIẾN THỨC LED"…). */
export const NHAN_LOAI_BAI: Record<string, string> = { "tin-tuc": "Tin tức", "doi-ngoai": "Tin đối ngoại", "su-kien": "Sự kiện", "noi-bo": "Hoạt động doanh nghiệp", "kien-thuc": "Kiến thức", "so-sanh": "So sánh", "du-an": "Dự án" };
/** Chữ thuần từ HTML: bỏ thẻ, giải mã thực thể (&amp; → &, Fable X-02), gộp khoảng trắng. */
export const chuThuong = (v: string) => parse(v).textContent.replace(/ /g, " ").replace(/\s+/g, " ").trim();
const boThe = chuThuong;

/** Ngày dạng 20/11/2026 (múi giờ Việt Nam) — cùng một chuỗi ở máy chủ và mọi máy khách. */
export function ngayVN(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
}

/** Bài đã xuất bản (quyền khách), mới nhất trước. */
export async function layBaiCongKhai(where: Record<string, unknown>, limit: number, page = 1): Promise<{ docs: TheBai[]; tong: number }> {
  const payload = await layPayload();
  const r = await payload.find({
    collection: "bai-viet",
    where: where as never,
    limit,
    page,
    sort: ["-ngayDang", "-id"],
    depth: 1,
    overrideAccess: false,
    select: { tieuDe: true, slug: true, ngayDang: true, tomTat: true, anhDaiDien: true, loaiBai: true, chuyenMuc: true },
  });
  return { docs: r.docs as unknown as TheBai[], tong: r.totalDocs };
}

export function TheBaiViet({ bai, cap = "h2" }: { bai: TheBai; cap?: "h2" | "h3" }) {
  const TieuDe = cap;
  const anh = bai.anhDaiDien && typeof bai.anhDaiDien === "object" ? (bai.anhDaiDien as AnhCongKhai) : null;
  const tomTat = bai.tomTat ? boThe(bai.tomTat) : "";
  // Thẻ bài theo luxwave.vn (sếp chốt 21/11): ảnh + nhãn loại, tiêu đề, tóm tắt 3 dòng, ngày, "Đọc tiếp".
  return (
    <a className={s.theBai} href={duongDanChuan(bai.slug)}>
      <span className={s.theBaiAnh}>
        {anh?.url ? <AnhWp src={anh.url} alt="" khung={16 / 9} sizes="(min-width: 1024px) 400px, 100vw" /> : null}
        {/* Fable X-07: bài nhập từ WordPress đều mang loại mặc định "tin-tuc" → chỉ hiện nhãn khi biên tập đã chọn loại khác. */}
        {bai.loaiBai && bai.loaiBai !== "tin-tuc" && NHAN_LOAI_BAI[bai.loaiBai] ? <span className={s.theBaiNhan}>{NHAN_LOAI_BAI[bai.loaiBai]}</span> : null}
      </span>
      <span className={s.theBaiThan}>
        {/* Thẻ nằm ngay dưới h1 của trang danh sách → h2 (Codex P5-10). */}
        <TieuDe>{bai.tieuDe}</TieuDe>
        {tomTat ? <span className={s.theBaiTomTat}>{tomTat}</span> : null}
        <span className={s.theBaiChan}>
          {bai.ngayDang ? <time dateTime={bai.ngayDang}>{ngayVN(bai.ngayDang)}</time> : <span />}
          <span className={s.theBaiDoc}>
            Đọc tiếp <span aria-hidden="true">→</span>
          </span>
        </span>
      </span>
    </a>
  );
}

/** Phân trang ?trang=N bằng liên kết thường (chạy khi tắt JavaScript). `goc` là đường dẫn chuẩn của danh sách. */
export function PhanTrang({ goc, trang, soTrang, neo }: { goc: string; trang: number; soTrang: number; neo?: string }) {
  if (soTrang <= 1) return null;
  // `neo` (23/11): chuyển trang thì về thẳng đầu danh sách (ví dụ #bai-viet), không phải đầu trang.
  const lienKet = (k: number) => goc + (k > 1 ? `${goc.includes("?") ? "&" : "?"}trang=${k}` : "") + (neo ? `#${neo}` : "");
  // Danh sách dài: hiện trang đầu, cuối và lân cận trang hiện tại.
  const hien = Array.from({ length: soTrang }, (_, i) => i + 1).filter((k) => k === 1 || k === soTrang || Math.abs(k - trang) <= 2);
  return (
    <nav className={s.phanTrang} aria-label="Phân trang">
      {trang > 1 ? (
        <a href={lienKet(trang - 1)} rel="prev">
          ← Trang trước
        </a>
      ) : null}
      <ol>
        {hien.map((k, i) => (
          <li key={k}>
            {i > 0 && k - hien[i - 1] > 1 ? <span aria-hidden="true">…</span> : null}
            {k === trang ? (
              <span aria-current="page">{k}</span>
            ) : (
              <a href={lienKet(k)} aria-label={`Trang ${k}`}>
                {k}
              </a>
            )}
          </li>
        ))}
      </ol>
      {trang < soTrang ? (
        <a href={lienKet(trang + 1)} rel="next">
          Trang sau →
        </a>
      ) : null}
    </nav>
  );
}
