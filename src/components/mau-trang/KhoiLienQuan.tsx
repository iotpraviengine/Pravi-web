import type { Payload, Where } from "payload";

import { AnhWp } from "@/components/AnhWp";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { logoHang } from "@/lib/logoHang";

import { idCua, layBaiCongKhai, layPayload, ngayVN, TheBaiViet } from "./chung";
import { dichCongTrinh, type CongTrinhCongKhai } from "./TrangCongTrinh";
import s from "./mau-trang.module.css";
import { laHangMucThuongHieu } from "@/lib/hangChinhThuc";

/**
 * Các khối liên kết theo sườn (Khung trang, 21/11) dùng chung cho trang nhóm, trang hãng: chỉ hiện khi có dữ liệu thật
 * (khách đọc được), không đoán. Mỗi khối mở bằng một h2 nói rõ nó là gì.
 */

export type SpGon = { id: number; thuongHieu: number | null };

/** Mọi sản phẩm công khai thỏa điều kiện (chỉ id + hãng) — để tìm hãng, bài, dự án, tài liệu liên quan. */
export async function sanPhamGon(payload: Payload, where: Record<string, unknown>): Promise<SpGon[]> {
  const r = await payload.find({ collection: "san-pham", where: where as never, limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { thuongHieu: true } });
  return (r.docs as unknown as { id: number | string; thuongHieu?: unknown }[]).map((d) => ({ id: Number(d.id), thuongHieu: d.thuongHieu == null ? null : Number(idCua(d.thuongHieu as never)) }));
}

/** Đường dẫn trang hãng (nhóm loại "hãng" cùng slug, BOE là boe-mled) theo id thương hiệu. */
export async function duongDanTrangHang(payload: Payload): Promise<Map<string, string>> {
  const r = await payload.find({ collection: "nhom-san-pham", where: { loaiNhom: { equals: "hang" } }, limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { slug: true } });
  const m = new Map<string, string>();
  for (const n of r.docs as unknown as { slug: string }[]) {
    m.set(n.slug, duongDanChuan(n.slug));
    m.set(n.slug.replace(/-mled$/, ""), duongDanChuan(n.slug));
  }
  return m;
}

/** Sườn, trang nhóm khối 4 "SKV phân phối": các hãng có sản phẩm trong nhóm, hãng chính trước, kèm số sản phẩm. */
export async function KhoiHangTrongNhom({ sp, tenNhom, gon = false, tieuDe = "Hãng SKV cung cấp" }: { sp: SpGon[]; tenNhom: string; gon?: boolean; tieuDe?: string }) {
  const dem = new Map<number, number>();
  for (const x of sp) if (x.thuongHieu !== null) dem.set(x.thuongHieu, (dem.get(x.thuongHieu) ?? 0) + 1);
  if (!dem.size) return null;
  const payload = await layPayload();
  const [hR, dd] = await Promise.all([
    payload.find({ collection: "thuong-hieu", where: { id: { in: [...dem.keys()] } }, limit: 0, pagination: false, depth: 1, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true, logoNenToi: true } }),
    duongDanTrangHang(payload),
  ]);
  // Fable N2: xếp theo số sản phẩm trong nhóm (giảm dần), ẩn hãng chỉ có 1 sản phẩm — ô phản ánh đúng hãng chính của nhóm.
  const ds = (hR.docs as unknown as { id: number; ten: string; slug: string; logoNenToi?: unknown }[])
    .filter((h) => laHangMucThuongHieu(h.slug) && (dem.get(Number(h.id)) ?? 0) >= 2)
    .sort((a, b) => (dem.get(Number(b.id)) ?? 0) - (dem.get(Number(a.id)) ?? 0));
  if (!ds.length) return null;
  if (gon)
    return (
      <section className={`${s.oHang} theme-dark`} aria-labelledby="hang-trong-nhom">
        <h2 id="hang-trong-nhom" className={s.tieuDeO}>
          {tieuDe}
        </h2>
        <ul className={s.dsHangGon}>
          {ds.map((h) => {
            const logo = logoHang(h.slug, h.logoNenToi);
            const href = dd.get(h.slug);
            const noi = (
              <>
                {logo ? <img src={logo} alt={h.ten} loading="lazy" decoding="async" /> : <span className={s.tenHangChu}>{h.ten}</span>}
                <span className={s.demHang}>{dinhDangSo(dem.get(Number(h.id)) ?? 0)} sản phẩm</span>
              </>
            );
            return <li key={h.id}>{href ? <a href={href}>{noi}</a> : <span>{noi}</span>}</li>;
          })}
        </ul>
      </section>
    );
  return (
    <section className={s.khoiLon} aria-labelledby="hang-trong-nhom">
      <h2 id="hang-trong-nhom" className={s.tieuDeKhoi}>
        {tieuDe}
      </h2>
      <p className={s.dongDan}>
        {tenNhom} của {ds.length} hãng. Bấm vào hãng để xem giới thiệu, các dòng và tài liệu.
      </p>
      <ul className={s.daiHang}>
        {ds.map((h) => {
          const logo = logoHang(h.slug, h.logoNenToi);
          const href = dd.get(h.slug);
          const noi = (
            <>
              {logo ? <img src={logo} alt={h.ten} loading="lazy" decoding="async" /> : <span className={s.tenHangChu}>{h.ten}</span>}
              <span className={s.demHang}>{dinhDangSo(dem.get(Number(h.id)) ?? 0)} sản phẩm</span>
            </>
          );
          return <li key={h.id}>{href ? <a href={href} className="theme-dark">{noi}</a> : <span className="theme-dark">{noi}</span>}</li>;
        })}
      </ul>
    </section>
  );
}

/** Bài viết có gắn sản phẩm trong danh sách (sườn: "Tin của hãng", "Bài viết liên quan"), mới nhất trước. */
// `xemThem` (trang hãng 30/11): liên kết xem thêm thay số bài; `gon`: khoảng cách và tiêu đề nhỏ hơn (trang hãng).
export async function KhoiBaiLienQuan({ spIds, tieuDe, id, gioiHan = 3, xemThem, gon }: { spIds: number[]; tieuDe: string; id: string; gioiHan?: number; xemThem?: string; gon?: boolean }) {
  if (!spIds.length) return null;
  const r = await layBaiCongKhai({ sanPhamLienQuan: { in: spIds } }, gioiHan);
  if (!r.docs.length) return null;
  return (
    <section className={gon ? s.khoiGon : s.khoiLon} aria-labelledby={id}>
      <div className={s.dauKhoi}>
        <h2 id={id} className={gon ? s.tieuDeGon : s.tieuDeKhoi}>
          {tieuDe}
        </h2>
        {xemThem && r.tong > r.docs.length ? (
          // Đích là trang tìm bài theo tên hãng — số bài ở đó có thể khác số bài gắn sản phẩm, nên không ghi số (rà 30/11).
          <a className={s.xemTatCa} href={xemThem}>
            Xem thêm bài viết <span aria-hidden="true">→</span>
          </a>
        ) : r.tong > r.docs.length ? (
          <span className={s.demKhoi}>{dinhDangSo(r.tong)} bài</span>
        ) : null}
      </div>
      {gon ? (
        // Trang hãng (rà 30/11): ảnh nhỏ bên trái, tiêu đề + ngày bên phải; không mô tả dài, không nút riêng.
        <ul className={s.dsBaiGon}>
          {r.docs.map((b) => {
            const a = b.anhDaiDien && typeof b.anhDaiDien === "object" ? (b.anhDaiDien as { url?: string | null }) : null;
            return (
              <li key={b.id}>
                <a href={duongDanChuan(b.slug)}>
                  <span className={s.anhBaiGon} aria-hidden="true">
                    {a?.url ? <AnhWp src={a.url} alt="" sizes="112px" /> : null}
                  </span>
                  <span className={s.chuBaiGon}>
                    <span className={s.tenBaiGon}>{b.tieuDe}</span>
                    {b.ngayDang ? <span className={s.ngayBaiGon}>{ngayVN(b.ngayDang)}</span> : null}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={s.luoiBai}>
          {r.docs.map((b) => (
            <TheBaiViet key={b.id} bai={b} cap="h3" />
          ))}
        </div>
      )}
    </section>
  );
}

type TlGon = { id: number; ten: string; loai?: string | null; tenBan?: string | null; file?: { url?: string | null } | number | null };
const NHAN_LOAI_TL: Record<string, string> = { catalog: "Catalogue", datasheet: "Thông số hãng", "huong-dan": "Hướng dẫn sử dụng" };

/** Sườn, trang hãng khối 8 "Tài liệu": catalogue, hướng dẫn của hãng có tệp đăng trên web. */
// Trang hãng 30/11: tên "Tài liệu <hãng>" (chỉ có PDF, chưa có loại tài liệu "phần mềm"); xem toàn bộ → thư viện đã lọc sẵn hãng.
export async function KhoiTaiLieuHang({ hangId, tenHang, gioiHan = 8, gon }: { hangId: number; tenHang: string; gioiHan?: number; gon?: boolean }) {
  const payload = await layPayload();
  const r = await payload.find({
    collection: "tai-lieu",
    where: { and: [{ hang: { equals: hangId } }, { file: { exists: true } }] },
    limit: gioiHan,
    depth: 1,
    sort: ["ten"],
    overrideAccess: false,
    select: { ten: true, loai: true, tenBan: true, file: true },
  });
  const ds = (r.docs as unknown as TlGon[]).filter((t) => t.file && typeof t.file === "object" && t.file.url);
  if (!ds.length) return null;
  return (
    <section className={gon ? s.khoiGon : s.khoiLon} aria-labelledby="tai-lieu-hang">
      <div className={s.dauKhoi}>
        <h2 id="tai-lieu-hang" className={gon ? s.tieuDeGon : s.tieuDeKhoi}>
          Tài liệu {tenHang}
        </h2>
        <a className={s.xemTatCa} href={`/tai-nguyen/?hang=${encodeURIComponent(tenHang)}#thu-vien`}>
          {r.totalDocs > ds.length ? `Xem tất cả ${dinhDangSo(r.totalDocs)} tài liệu` : "Thư viện tài liệu"} <span aria-hidden="true">→</span>
        </a>
      </div>
      <ul className={gon ? s.dsTaiLieuGon : s.luoiTaiLieu}>
        {ds.map((t) => (
          <li key={t.id}>
            <a href={(t.file as { url: string }).url}>
              <span className={s.tenTaiLieu}>{t.ten}</span>
              <span className={s.moTaTaiLieu}>{[t.loai ? NHAN_LOAI_TL[t.loai] ?? null : null, t.tenBan, "PDF"].filter(Boolean).join(" · ")}</span>
              {gon ? (
                <svg className={s.taiVe} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" />
                </svg>
              ) : null}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Sườn "Dự án dùng hãng" / "Dự án tiêu biểu": công trình đã xác minh có sản phẩm trong danh sách, đích là trang sống. */
export async function KhoiDuAnDung({ spIds, tieuDe, khongGian = [] }: { spIds: number[]; tieuDe: string; khongGian?: string[] }) {
  if (!spIds.length && !khongGian.length) return null;
  const payload = await layPayload();
  // Trang giải pháp (rà 28/11): thêm công trình cùng loại không gian — cùng nguồn với số "N công trình" ở ô trang chủ.
  const dk: Where[] = [...(spIds.length ? [{ sanPhamDaDung: { in: spIds } }] : []), ...(khongGian.length ? [{ loaiKhongGian: { in: khongGian } }] : [])];
  const ctR = await payload.find({
    collection: "cong-trinh",
    where: dk.length > 1 ? { or: dk } : dk[0],
    limit: khongGian.length ? 12 : 6,
    depth: 0,
    sort: ["-ngay", "-id"],
    overrideAccess: false,
    select: { ten: true, diaDiem: true, nam: true, slug: true, baiViet: true, sanPhamDaDung: true, xacMinh: true, loaiKhongGian: true },
  });
  const tap = new Set(spIds.map(String));
  const kg = new Set(khongGian);
  // Công trình chưa xác minh: hook beforeRead xóa sanPhamDaDung → không nhận là "đã dùng" (Codex P6-02). Khớp loại không gian thì
  // không khẳng định đã dùng sản phẩm nào, chỉ là công trình cùng kiểu không gian.
  const ctDs = (ctR.docs as unknown as (CongTrinhCongKhai & { loaiKhongGian?: string | null })[]).filter(
    (c) => (c.loaiKhongGian && kg.has(c.loaiKhongGian)) || (c.sanPhamDaDung ?? []).some((x) => tap.has(String(idCua(x as never)))),
  );
  if (!ctDs.length) return null;
  const idsBai = ctDs.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiR = idsBai.length ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } }) : null;
  const baiSong = new Map(((baiR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const ds = ctDs.map((c) => ({ c, dich: dichCongTrinh(c, baiSong) })).filter((x): x is { c: CongTrinhCongKhai; dich: string } => Boolean(x.dich));
  if (!ds.length) return null;
  return (
    <section className={s.khoiLon} aria-labelledby="du-an-dung">
      <h2 id="du-an-dung" className={s.tieuDeKhoi}>
        {tieuDe}
      </h2>
      <ul className={`${s.luoiTaiLieu} ${s.luoiDuAnGon}`}>
        {ds.map(({ c, dich }) => (
          <li key={c.id}>
            <a href={dich}>
              <span className={s.tenTaiLieu}>{c.ten}</span>
              {[c.diaDiem, c.nam].filter(Boolean).length ? <span className={s.moTaTaiLieu}>{[c.diaDiem, c.nam].filter(Boolean).join(" · ")}</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Sườn, trang giải pháp khối 9 "Quy trình 5 bước" (bản trình sếp 21/11): khảo sát → chốt cấu hình, BOQ → duyệt mẫu → thi công →
 * nghiệm thu, bảo hành. Danh sách thật trong HTML (không dùng schema HowTo).
 */
// Mô tả chung cho mọi giải pháp (màn LED, đèn, hiệu ứng) — không thời hạn, không cam kết riêng (Codex 21/11).
const BUOC = [
  { ten: "Khảo sát", mo: "Kỹ thuật SKV xem không gian và nhu cầu sử dụng." },
  { ten: "Chốt cấu hình, BOQ", mo: "Đề xuất thiết bị, bảng khối lượng và báo giá." },
  { ten: "Duyệt mẫu", mo: "Khách duyệt thiết bị và phương án trước khi đặt hàng." },
  { ten: "Thi công", mo: "Lắp đặt, đi dây theo phương án đã duyệt." },
  { ten: "Nghiệm thu, bảo hành", mo: "Chạy thử, bàn giao, hướng dẫn vận hành, bảo hành." },
];

export function KhoiQuyTrinh() {
  return (
    <section className={s.khoiLon} aria-labelledby="quy-trinh">
      <h2 id="quy-trinh" className={s.tieuDeKhoi}>
        Quy trình 5 bước
      </h2>
      <ol className={s.quyTrinh}>
        {BUOC.map((b) => (
          <li key={b.ten}>
            <h3>{b.ten}</h3>
            <p>{b.mo}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

