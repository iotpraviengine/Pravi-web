import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { idCua, laySanPhamCongKhai, layPayload, TheSanPham, type Ref } from "./chung";
import s from "./mau-trang.module.css";



/** Mẫu trang nhóm sản phẩm (T044): nhóm cha, nhóm con, thẻ sản phẩm đã xuất bản. */
export async function TrangNhomSanPham({ doc, trang = 1 }: { doc: Record<string, unknown>; trang?: number }) {
  const n0 = doc as unknown as { id: number | string; ten: string; slug: string; moTa?: string | null; cha?: Ref; canDuyetVan?: boolean | null };
  // Văn nhóm chưa duyệt không hiện (Codex P3-18) — trang đọc phiên bản bằng overrideAccess nên lọc tại đây.
  const n = { ...n0, moTa: n0.canDuyetVan === false ? n0.moTa : null };
  const payload = await layPayload();
  const [chaR, conR, spR] = await Promise.all([
    idCua(n.cha) ? payload.find({ collection: "nhom-san-pham", where: { id: { equals: idCua(n.cha) } }, limit: 1, depth: 0, overrideAccess: false, select: { ten: true, slug: true } }) : null,
    payload.find({ collection: "nhom-san-pham", where: { cha: { equals: n.id } }, limit: 50, depth: 0, sort: "thuTu", overrideAccess: false, select: { ten: true, slug: true } }),
    laySanPhamCongKhai({ nhom: { in: [n.id] } }, MOI_TRANG, trang),
  ]);
  const cha = chaR?.docs[0] as unknown as { ten: string; slug: string } | undefined;
  const con = conR.docs as unknown as { id: number | string; ten: string; slug: string }[];
  const url = absolute(duongDanChuan(n.slug));
  // Phân trang ?trang=N bằng liên kết thường (chạy khi tắt JavaScript — Codex P3-13). Mã 404 cho trang vượt phạm vi do
  // proxy quyết (P3-14); đây chỉ là lớp phòng thủ khi gọi thẳng không qua proxy.
  const soTrang = tongSoTrang(spR.tong);
  if (trang < 1 || trang > soTrang) notFound();
  const lienKet = (k: number) => duongDanChuan(n.slug) + (k > 1 ? `?trang=${k}` : "");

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
              itemListElement: spR.docs.map((x, i) => ({ "@type": "ListItem", position: (trang - 1) * MOI_TRANG + i + 1, url: absolute(duongDanChuan(x.slug)), name: x.ten })),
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
          {spR.tong ? `${dinhDangSo(spR.tong)} sản phẩm` : "Nhóm này chưa có sản phẩm đang bán."}
          {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
        </p>
        <div className={s.luoi}>
          {spR.docs.map((x) => (
            <TheSanPham key={x.id} sp={x} />
          ))}
        </div>
        {soTrang > 1 ? (
          <nav className={s.phanTrang} aria-label="Phân trang">
            {trang > 1 ? (
              <a href={lienKet(trang - 1)} rel="prev">
                ← Trang trước
              </a>
            ) : null}
            <ol>
              {Array.from({ length: soTrang }, (_, i) => i + 1).map((k) => (
                <li key={k}>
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
        ) : null}
      </section>
    </main>
  );
}
