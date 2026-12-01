import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { dongPhuCongTrinh } from "@/components/mau-trang/HoSoCongTrinh";
import { idCua, layPayload, PhanTrang } from "@/components/mau-trang/chung";
import s from "@/components/mau-trang/mau-trang.module.css";
import { anhBiaCongTrinh, dichCongTrinh, NHAN_KHONG_GIAN, type AnhAlbumCt, type CongTrinhCongKhai } from "@/components/mau-trang/TrangCongTrinh";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docSoTrang, MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { siteUrl } from "@/lib/site";

/**
 * /cong-trinh/ (T069; làm lại 01/12): lọc theo loại không gian (?khong-gian=…, liên kết thường, chạy khi tắt JavaScript),
 * lưới 3 cột ảnh 3:2 (DESIGN.md), thẻ = ảnh + tên + "không gian · địa điểm · bước điểm ảnh". Thẻ trỏ tới bài dự án gốc (khi bài
 * đang xuất bản) hoặc trang riêng của công trình; không có đích sống thì thẻ không có liên kết (không dẫn tới 404).
 * Trang lọc không đưa vào chỉ mục (noindex, follow) — canonical về /cong-trinh/.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const docLoc = async (sp: Props["searchParams"]) => {
  const q = await sp;
  const v = q["khong-gian"];
  const kg = typeof v === "string" && v in NHAN_KHONG_GIAN ? v : null;
  return { trang: docSoTrang(q.trang) ?? 1, kg };
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { trang: n, kg } = await docLoc(searchParams);
  const ten = kg ? `Dự án ${NHAN_KHONG_GIAN[kg].toLowerCase()}` : "Dự án đã thi công";
  return {
    title: n > 1 ? `${ten} – trang ${n}` : ten,
    description: "Công trình màn hình LED, đèn sân khấu SKV Lighting đã cung cấp và thi công cho hội trường, phòng họp, sân khấu, sự kiện trên toàn quốc.",
    alternates: { canonical: kg ? `${siteUrl}/cong-trinh/` : `${siteUrl}/cong-trinh/${n > 1 ? `?trang=${n}` : ""}` },
    ...(kg ? { robots: { index: false, follow: true } } : {}),
    other: { "skv:id": "tuyen-co-dinh:cong-trinh" },
  };
}

export const instant = false;

export default async function CongTrinhPage({ searchParams }: Props) {
  const { trang, kg } = await docLoc(searchParams);
  const payload = await layPayload();
  // Đếm theo loại không gian cho thanh lọc (chỉ đọc một trường; công trình đã xuất bản, quyền khách).
  const tatCa = await payload.find({ collection: "cong-trinh", pagination: false, depth: 0, overrideAccess: false, select: { loaiKhongGian: true } });
  const dem = new Map<string, number>();
  for (const c of tatCa.docs as unknown as { loaiKhongGian?: string | null }[]) if (c.loaiKhongGian) dem.set(c.loaiKhongGian, (dem.get(c.loaiKhongGian) ?? 0) + 1);
  const loc = Object.keys(NHAN_KHONG_GIAN).filter((k) => dem.get(k));

  const r = await payload.find({
    collection: "cong-trinh",
    ...(kg ? { where: { loaiKhongGian: { equals: kg } } } : {}),
    limit: MOI_TRANG,
    page: trang,
    sort: ["-ngay", "-id"],
    depth: 1,
    overrideAccess: false,
    select: { ten: true, diaDiem: true, loaiKhongGian: true, buocDiemAnh: true, anh: true, album: true, vaiTro: true, slug: true, baiViet: true, xacMinh: true },
  });
  const soTrang = tongSoTrang(r.totalDocs);
  if (trang > soTrang && trang > 1) notFound();
  // Bước điểm ảnh: collection tự ẩn với khách khi chưa xác minh (beforeRead cần xacMinh trong select).
  const ds = r.docs as unknown as (CongTrinhCongKhai & { album?: AnhAlbumCt[] | null; vaiTro?: string | null })[];
  // Bài dự án gắn với công trình: chỉ trỏ tới khi bài đang xuất bản (đọc với quyền khách).
  const idsBai = ds.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiR = idsBai.length
    ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } })
    : null;
  const baiSong = new Map(((baiR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const goc = kg ? `/cong-trinh/?khong-gian=${kg}` : "/cong-trinh/";

  return (
    <main className="container">
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Dự án</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>Dự án đã thi công</h1>
        <p className={s.danDuAn}>{dinhDangSo(tatCa.totalDocs)} công trình màn hình LED, đèn sân khấu SKV đã cung cấp và thi công trên toàn quốc.</p>
      </div>
      {loc.length > 1 ? (
        <nav className={s.locDuAn} aria-label="Lọc theo không gian" aria-describedby="goi-y-loc">
          <p id="goi-y-loc" className={s.goiYLoc}>
            Vuốt ngang để xem thêm nhóm
          </p>
          <ul>
            <li>
              <Link href="/cong-trinh/" prefetch={false} aria-current={kg ? undefined : "page"}>
                Tất cả <span>{dinhDangSo(tatCa.totalDocs)}</span>
              </Link>
            </li>
            {loc.map((k) => (
              <li key={k}>
                <Link href={`/cong-trinh/?khong-gian=${k}`} prefetch={false} aria-current={kg === k ? "page" : undefined}>
                  {NHAN_KHONG_GIAN[k]} <span>{dem.get(k)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <section className={s.khoiDuAn} aria-label={kg ? `Dự án ${NHAN_KHONG_GIAN[kg].toLowerCase()}` : "Danh sách dự án"}>
        {ds.length ? null : <p>Chưa có dự án.</p>}
        <div className={s.luoiDuAn}>
          {ds.map((ct, i) => {
            const dich = dichCongTrinh(ct, baiSong);
            // Ảnh đại diện: ảnh hoàn thiện đã chọn trong album (01/12), không có thì ảnh đầu.
            const anh = anhBiaCongTrinh(ct);
            const than = (
              <>
                <span className={s.anhDuAn}>{anh ? <img src={anh.url} alt="" loading={i < 6 ? undefined : "lazy"} decoding="async" /> : null}</span>
                <h2>{ct.ten}</h2>
                <p className={s.theHang}>{dongPhuCongTrinh(ct, Boolean(kg))}</p>
              </>
            );
            return dich ? (
              <a key={ct.id} className={s.theDuAn} href={dich}>
                {than}
              </a>
            ) : (
              <div key={ct.id} className={s.theDuAn}>
                {than}
              </div>
            );
          })}
        </div>
        <PhanTrang goc={goc} trang={trang} soTrang={soTrang} />
      </section>
    </main>
  );
}
