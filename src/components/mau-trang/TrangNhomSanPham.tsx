import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { demSanPham, dieuKienSanPham, docCayNhom, viTriNhom } from "@/lib/cayNhom";

import { laySanPhamCongKhai, layPayload, TheSanPham, type Ref } from "./chung";
import { NutBaoGia } from "./NutBaoGia";
import s from "./mau-trang.module.css";

/**
 * Mẫu trang nhóm sản phẩm (T044, FR-018): breadcrumb theo cây sườn (Sản phẩm / Giải pháp / Thương hiệu → nhóm cha),
 * nhóm con kèm số sản phẩm (ẩn nhóm "khác" và nhóm chưa có sản phẩm), sản phẩm của nhóm và mọi nhóm con.
 */
export async function TrangNhomSanPham({ doc, trang = 1 }: { doc: Record<string, unknown>; trang?: number }) {
  const n0 = doc as unknown as { id: number; ten: string; slug: string; moTa?: string | null; cha?: Ref; canDuyetVan?: boolean | null };
  // Văn nhóm chưa duyệt không hiện (Codex P3-18) — trang đọc phiên bản bằng overrideAccess nên lọc tại đây.
  // id ép về số: tài liệu đọc từ bảng phiên bản có thể mang id dạng chuỗi, cây nhóm khóa theo số.
  const n = { ...n0, id: Number(n0.id), moTa: n0.canDuyetVan === false ? n0.moTa : null };
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  const [conDem, spR] = await Promise.all([
    Promise.all(cay.con(n.id).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: await demSanPham(payload, cay, c.id) }))),
    laySanPhamCongKhai(dieuKienSanPham(cay, n.id), MOI_TRANG, trang),
  ]);
  const viTri = viTriNhom(cay, n.id);
  const con = conDem.filter((c) => c.so > 0);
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
            {viTri.map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.ten}</a>
              </li>
            ))}
            <li aria-current="page">{n.ten}</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>{n.ten}</h1>
        {n.moTa ? <p className={s.moTaNhom}>{n.moTa}</p> : null}
        {con.length ? (
          <ul className={s.nhomCon} aria-label="Nhóm con">
            {con.map((c) => (
              <li key={c.id}>
                <a href={duongDanChuan(c.slug)}>
                  {c.ten} <span className={s.demNhom}>{dinhDangSo(c.so)}</span>
                </a>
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
      <NutBaoGia nguon={n.slug} loiMoi={`Cần tư vấn cấu hình và báo giá ${n.ten}? Gửi nhu cầu, kỹ thuật SKV gọi lại.`} />
    </main>
  );
}
