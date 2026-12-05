import Link from "next/link";

import { anCongTrinhChuaXacMinh, type CauHoi } from "@/fields/xacMinh";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { lamSachHtml } from "@/lib/lamSachHtml";

import { anhDau, idCua, idsCua, laySanPhamCongKhai, layPayload, TheSanPham, type Ref } from "./chung";
import { KhoiHoiDap } from "./KhoiHoiDap";
import s from "./mau-trang.module.css";


export const NHAN_KHONG_GIAN: Record<string, string> = {
  "hoi-truong": "Hội trường",
  "phong-hop": "Phòng họp",
  "san-khau-su-kien": "Sân khấu, sự kiện",
  "quang-cao-ngoai-troi": "Quảng cáo ngoài trời",
  "truong-hoc-co-quan": "Trường học, cơ quan",
  "tiec-cuoi-nha-hang": "Tiệc cưới, nhà hàng",
  "the-thao-cong-cong": "Thể thao, công cộng",
  "bar-karaoke": "Bar, karaoke",
  "nha-xuong": "Nhà xưởng",
};
export const nhanKhongGian = (v?: string | null) => (v ? (NHAN_KHONG_GIAN[v] ?? v) : null);

export type CongTrinhCongKhai = {
  id: number | string;
  ten: string;
  diaDiem?: string | null;
  loaiKhongGian?: string | null;
  buocDiemAnh?: string | null;
  dienTich?: number | null;
  nam?: number | null;
  tomTat?: string | null;
  anh?: unknown;
  slug?: string | null;
  baiViet?: Ref | { id: number | string; slug?: string; _status?: string };
  sanPhamDaDung?: Ref[] | null;
  noiDung?: string | null;
};

/**
 * Ô số liệu công trình (bước điểm ảnh, diện tích, năm). 23/11: ô thiếu dữ liệu thì ẨN (trước đây hiện "Chờ sếp điền" — là
 * ghi chú nội bộ, không cho khách thấy); không ô nào có dữ liệu thì không hiện khối.
 */
export function SoLieuCongTrinh({ ct }: { ct: CongTrinhCongKhai }) {
  const o = [
    { ten: "Bước điểm ảnh", gt: ct.buocDiemAnh || null },
    { ten: "Diện tích màn", gt: typeof ct.dienTich === "number" ? `${dinhDangSo(ct.dienTich)} m²` : null },
    { ten: "Năm", gt: typeof ct.nam === "number" ? String(ct.nam) : null },
  ].filter((x): x is { ten: string; gt: string } => Boolean(x.gt));
  if (!o.length) return null;
  return (
    <dl className={s.thongTin}>
      {o.map((x) => (
        <div key={x.ten}>
          <dt>{x.ten}</dt>
          <dd>{x.gt}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Mẫu trang riêng của công trình KHÔNG gắn bài dự án (T068). Công trình có bài thì không có trang này. */
export async function TrangCongTrinh({ doc }: { doc: Record<string, unknown> }) {
  const ct = anCongTrinhChuaXacMinh(doc) as unknown as CongTrinhCongKhai;
  const anh = anhDau(ct.anh);
  const idsSp = idsCua(ct.sanPhamDaDung);
  const spR = idsSp.length ? await laySanPhamCongKhai({ id: { in: idsSp } }, 12) : null;
  const noiDung = ct.noiDung ? lamSachHtml(ct.noiDung).html : "";
  return (
    <main className="container">
      <article className="container-narrow section-sm" style={{ paddingInline: 0 }}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>Trang chủ</Link>
            </li>
            <li>
              <Link href="/cong-trinh/">Dự án</Link>
            </li>
            <li aria-current="page">{ct.ten}</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>{ct.ten}</h1>
        <p className="muted small" style={{ marginTop: 8 }}>
          {[ct.diaDiem, nhanKhongGian(ct.loaiKhongGian)].filter(Boolean).join(" · ")}
        </p>
        {anh ? (
          <p style={{ marginTop: 24 }}>
            <img src={anh.url!} alt={anh.alt || ""} style={{ width: "100%", height: "auto", borderRadius: 12 }} decoding="async" />
          </p>
        ) : null}
        <SoLieuCongTrinh ct={ct} />
        {noiDung ? <div className="prose" style={{ marginTop: 24 }} dangerouslySetInnerHTML={{ __html: noiDung }} /> : ct.tomTat ? <p style={{ marginTop: 24 }}>{ct.tomTat}</p> : null}
      </article>
      {spR?.docs.length ? (
        <section className={`${s.khoi} section-sm`} aria-labelledby="sp-da-dung">
          <h2 id="sp-da-dung">Cấu hình thiết bị đã dùng</h2>
          <div className={s.luoi}>
            {spR.docs.map((x) => (
              <TheSanPham key={x.id} sp={x} />
            ))}
          </div>
        </section>
      ) : null}
      <DuAnTuongTu ct={ct} />
      <KhoiHoiDap ds={(doc as { hoiDap?: CauHoi[] | null }).hoiDap} />
    </main>
  );
}

/** Bản trình sếp, trang dự án: "Dự án tương tự" — 3 công trình cùng loại không gian, mới nhất trước, chỉ đích còn sống. */
async function DuAnTuongTu({ ct }: { ct: CongTrinhCongKhai }) {
  if (!ct.loaiKhongGian) return null;
  const payload = await layPayload();
  const r = await payload.find({
    collection: "cong-trinh",
    where: { and: [{ loaiKhongGian: { equals: ct.loaiKhongGian } }, { id: { not_equals: ct.id } }] },
    limit: 6,
    depth: 0,
    sort: ["-ngay", "-id"],
    overrideAccess: false,
    select: { ten: true, diaDiem: true, nam: true, slug: true, baiViet: true },
  });
  const ds0 = r.docs as unknown as CongTrinhCongKhai[];
  const idsBai = ds0.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiR = idsBai.length ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } }) : null;
  const baiSong = new Map(((baiR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const ds = ds0
    .map((c) => ({ c, dich: dichCongTrinh(c, baiSong) }))
    .filter((x): x is { c: CongTrinhCongKhai; dich: string } => Boolean(x.dich))
    .slice(0, 3);
  if (!ds.length) return null;
  return (
    <section className={s.khoiLon} aria-labelledby="du-an-tuong-tu">
      <h2 id="du-an-tuong-tu" className={s.tieuDeKhoi}>
        Dự án tương tự
      </h2>
      <ul className={s.luoiTaiLieu}>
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

/** Đường dẫn của một công trình: bài dự án (nếu bài đang xuất bản) hoặc trang riêng; null nếu không có đích sống. */
export function dichCongTrinh(ct: CongTrinhCongKhai, baiSong: Map<string, string>): string | null {
  const idBai = ct.baiViet && typeof ct.baiViet === "object" ? ct.baiViet.id : ct.baiViet;
  if (idBai !== null && idBai !== undefined) {
    const slug = baiSong.get(String(idBai));
    return slug ? duongDanChuan(slug) : null;
  }
  return ct.slug ? duongDanChuan(ct.slug) : null;
}


/** Ảnh đại diện công trình: ô `anhDaiDien` (05/12, người chọn từ gợi ý) → ảnh album đánh dấu "Ảnh đại diện" (01/12) → ảnh đầu của `anh`. */
export type AnhAlbumCt = { anh?: unknown; duongDan?: string | null; loai?: string | null; chuThich?: string | null; laBia?: boolean | null };
export function srcAnhAlbum(a: AnhAlbumCt): string | null {
  if (a.anh && typeof a.anh === "object" && (a.anh as { url?: string }).url) return (a.anh as { url: string }).url;
  return a.duongDan?.trim() || null;
}
export function anhBiaCongTrinh(ct: { album?: AnhAlbumCt[] | null; anh?: unknown; anhDaiDien?: unknown }): { url: string; alt: string } | null {
  const dd = ct.anhDaiDien && typeof ct.anhDaiDien === "object" ? (ct.anhDaiDien as { url?: string | null; alt?: string | null }) : null;
  if (dd?.url) return { url: dd.url, alt: dd.alt ?? "" };
  const bia = (ct.album ?? []).find((a) => a.laBia && srcAnhAlbum(a));
  if (bia) return { url: srcAnhAlbum(bia)!, alt: bia.chuThich ?? "" };
  const a = anhDau(ct.anh);
  return a?.url ? { url: a.url, alt: a.alt ?? "" } : null;
}
