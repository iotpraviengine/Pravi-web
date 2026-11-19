import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { absolute } from "@/lib/site";

import { idCua, laySanPhamCongKhai, layPayload, TheSanPham, type Ref } from "./chung";
import s from "./mau-trang.module.css";

/** Số thẻ tối đa trên một trang nhóm; nhóm lớn hơn phân trang ở bước giao diện (T054 trở đi). */
const TOI_DA = 120;

/** Mẫu trang nhóm sản phẩm (T044): nhóm cha, nhóm con, thẻ sản phẩm đã xuất bản. */
export async function TrangNhomSanPham({ doc }: { doc: Record<string, unknown> }) {
  const n = doc as unknown as { id: number | string; ten: string; slug: string; moTa?: string | null; cha?: Ref };
  const payload = await layPayload();
  const [chaR, conR, spR] = await Promise.all([
    idCua(n.cha) ? payload.find({ collection: "nhom-san-pham", where: { id: { equals: idCua(n.cha) } }, limit: 1, depth: 0, overrideAccess: false, select: { ten: true, slug: true } }) : null,
    payload.find({ collection: "nhom-san-pham", where: { cha: { equals: n.id } }, limit: 50, depth: 0, sort: "thuTu", overrideAccess: false, select: { ten: true, slug: true } }),
    laySanPhamCongKhai({ nhom: { in: [n.id] } }, TOI_DA),
  ]);
  const cha = chaR?.docs[0] as unknown as { ten: string; slug: string } | undefined;
  const con = conR.docs as unknown as { id: number | string; ten: string; slug: string }[];
  const url = absolute(duongDanChuan(n.slug));

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#nhom`,
            name: n.ten,
            url,
            ...(n.moTa ? { description: n.moTa } : {}),
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: spR.tong,
              itemListElement: spR.docs.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: absolute(duongDanChuan(x.slug)), name: x.ten })),
            },
          },
        ]}
      />
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            {cha ? (
              <li>
                <a href={duongDanChuan(cha.slug)}>{cha.ten}</a>
              </li>
            ) : null}
            <li aria-current="page">{n.ten}</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>{n.ten}</h1>
        {n.moTa ? <p className={s.moTaNhom}>{n.moTa}</p> : null}
        {con.length ? (
          <ul className={s.nhomCon} aria-label="Nhóm con">
            {con.map((c) => (
              <li key={c.id}>
                <a href={duongDanChuan(c.slug)}>{c.ten}</a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <section className={`${s.khoi} section-sm`} style={{ paddingTop: 0 }} aria-label={`Sản phẩm thuộc ${n.ten}`}>
        <p className="muted small" style={{ marginBottom: 16 }}>
          {spR.tong ? `${spR.tong} sản phẩm` : "Nhóm này chưa có sản phẩm đang bán."}
          {spR.tong > TOI_DA ? ` · đang hiện ${TOI_DA} sản phẩm đầu` : ""}
        </p>
        <div className={s.luoi}>
          {spR.docs.map((x) => (
            <TheSanPham key={x.id} sp={x} />
          ))}
        </div>
      </section>
    </main>
  );
}
