import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { anhDau, idCua, layPayload, PhanTrang } from "@/components/mau-trang/chung";
import s from "@/components/mau-trang/mau-trang.module.css";
import { dichCongTrinh, nhanKhongGian, SoLieuCongTrinh, type CongTrinhCongKhai } from "@/components/mau-trang/TrangCongTrinh";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docSoTrang, MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { siteUrl } from "@/lib/site";

/**
 * /cong-trinh/ (T069): thẻ công trình đã xuất bản. Thẻ trỏ tới bài dự án gốc (khi bài đang xuất bản) hoặc trang riêng của
 * công trình; không có đích sống thì thẻ không có liên kết (không dẫn tới 404).
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const trangSo = async (sp: Props["searchParams"]) => docSoTrang((await sp).trang) ?? 1;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const n = await trangSo(searchParams);
  return {
    title: n > 1 ? `Công trình – trang ${n}` : "Công trình đã thi công",
    description: "Công trình màn hình LED, đèn sân khấu SKV Lighting đã cung cấp và thi công cho hội trường, phòng họp, sân khấu, sự kiện trên toàn quốc.",
    alternates: { canonical: `${siteUrl}/cong-trinh/${n > 1 ? `?trang=${n}` : ""}` },
    other: { "skv:id": "tuyen-co-dinh:cong-trinh" },
  };
}

export const instant = false;

export default async function CongTrinhPage({ searchParams }: Props) {
  const trang = await trangSo(searchParams);
  const payload = await layPayload();
  const r = await payload.find({
    collection: "cong-trinh",
    limit: MOI_TRANG,
    page: trang,
    sort: ["-ngay", "-id"],
    depth: 1,
    overrideAccess: false,
    select: { ten: true, diaDiem: true, loaiKhongGian: true, buocDiemAnh: true, dienTich: true, nam: true, tomTat: true, anh: true, slug: true, baiViet: true, xacMinh: true },
  });
  const soTrang = tongSoTrang(r.totalDocs);
  if (trang > soTrang) notFound();
  const ds = r.docs as unknown as CongTrinhCongKhai[];
  // Bài dự án gắn với công trình: chỉ trỏ tới khi bài đang xuất bản (đọc với quyền khách).
  const idsBai = ds.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiR = idsBai.length
    ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } })
    : null;
  const baiSong = new Map(((baiR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));

  return (
    <main className="container">
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Công trình</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>Công trình đã thi công</h1>
      </div>
      <section className={`${s.khoi} section-sm`} style={{ paddingTop: 0 }} aria-label="Danh sách công trình">
        <p className="muted small" style={{ marginBottom: 16 }}>
          {r.totalDocs ? `${dinhDangSo(r.totalDocs)} công trình` : "Chưa có công trình."}
          {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
        </p>
        <div className={s.luoi}>
          {ds.map((ct) => {
            const dich = dichCongTrinh(ct, baiSong);
            const anh = anhDau(ct.anh);
            const than = (
              <>
                <span className={s.theAnh}>{anh ? <img src={anh.url!} alt="" loading="lazy" decoding="async" /> : null}</span>
                <span className={s.theThan}>
                  <h2>{ct.ten}</h2>
                  <p className={s.theHang}>{[ct.diaDiem, nhanKhongGian(ct.loaiKhongGian)].filter(Boolean).join(" · ")}</p>
                  <SoLieuCongTrinh ct={ct} />
                </span>
              </>
            );
            return dich ? (
              <a key={ct.id} className={s.the} href={dich}>
                {than}
              </a>
            ) : (
              <div key={ct.id} className={s.the}>
                {than}
              </div>
            );
          })}
        </div>
        <PhanTrang goc="/cong-trinh/" trang={trang} soTrang={soTrang} />
      </section>
    </main>
  );
}
