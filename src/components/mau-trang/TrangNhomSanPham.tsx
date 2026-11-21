import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { docLienHe } from "@/lib/lienHe";
import { absolute } from "@/lib/site";

import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { demSanPham, dieuKienSanPham, docCayNhom, viTriNhom } from "@/lib/cayNhom";

import { laySanPhamCongKhai, layPayload, ngayVN, TheSanPham, type Ref } from "./chung";
import { KhoiChungToiLaAi } from "./KhoiChungToiLaAi";
import { KhoiHoiDap } from "./KhoiHoiDap";
import { NutBaoGia } from "./NutBaoGia";
import s from "./mau-trang.module.css";

/**
 * Mẫu trang nhóm sản phẩm (T044, FR-018): breadcrumb theo cây sườn (Sản phẩm / Giải pháp / Thương hiệu → nhóm cha),
 * nhóm con kèm số sản phẩm (ẩn nhóm "khác" và nhóm chưa có sản phẩm), sản phẩm của nhóm và mọi nhóm con.
 */
export async function TrangNhomSanPham({ doc, trang = 1 }: { doc: Record<string, unknown>; trang?: number }) {
  const n0 = doc as unknown as { id: number; ten: string; slug: string; moTa?: string | null; cha?: Ref; canDuyetVan?: boolean | null; hoiDap?: CauHoi[] | null };
  // Văn nhóm chưa duyệt không hiện (Codex P3-18) — trang đọc phiên bản bằng overrideAccess nên lọc tại đây.
  // id ép về số: tài liệu đọc từ bảng phiên bản có thể mang id dạng chuỗi, cây nhóm khóa theo số.
  const n = { ...n0, id: Number(n0.id), moTa: n0.canDuyetVan === false ? n0.moTa : null };
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  const [conDem, spR] = await Promise.all([
    Promise.all(cay.con(n.id).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: await demSanPham(payload, cay, c.id) }))),
    // Fable F-07: xếp theo thứ tự nhóm con trong sườn rồi theo tên — ở "Đèn sân khấu", đèn đứng trước bàn điều khiển, phụ kiện.
    // Sếp 21/11: sản phẩm hãng chính (NovaStar, PixelHue, BOE, rồi LedMan, DJPower, Muxwave) lên đầu — theo thứ tự hãng.
    laySanPhamCongKhai(dieuKienSanPham(cay, n.id), MOI_TRANG, trang, ["thuongHieu.thuTu", "nhomChinh.thuTu", "ten", "id"]),
  ]);
  const viTri = viTriNhom(cay, n.id);
  const lh = await docLienHe();
  // Luxwave "Nhóm khác": các nhóm cùng cấp (cùng nhóm cha) có sản phẩm — nhóm lá không có nhóm con thì vẫn chuyển nhanh được.
  const cha = cay.theoId.get(n.id)?.cha ?? null;
  const cungCap = cha === null ? [] : await Promise.all(cay.con(cha).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: c.id === n.id ? 1 : await demSanPham(payload, cay, c.id) })));
  // Trang hãng (nhóm loại "hãng", sườn: "Thương hiệu"): hồ sơ phân phối của thương hiệu cùng slug — chỉ hiện khi có giấy đã
  // xác minh và còn hiệu lực (T112). Đọc nội bộ (khách không đọc được hồ sơ qua API), hiện đúng phần được phép.
  const laHang = cay.theoId.get(n.id)?.loaiNhom === "hang";
  const th = laHang
    ? ((await payload.find({ collection: "thuong-hieu", where: { or: [{ slug: { equals: n.slug } }, { slug: { equals: n.slug.replace(/-mled$/, "") } }] }, limit: 1, depth: 1, overrideAccess: true }))
        .docs[0] as unknown as (Parameters<typeof phanPhoiHien>[0] & { ten: string; hoiDap?: CauHoi[] | null; hoSoPhanPhoi?: { donViCap?: string | null; phamVi?: string | null; hieuLucDen?: string | null; anhGiay?: { url?: string | null; alt?: string | null }[] | null } | null }) | undefined)
    : undefined;
  const coGiay = th ? phanPhoiHien(th) : false;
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
              <Link href="/" prefetch={false}>Trang chủ</Link>
            </li>
            {viTri.map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.ten}</a>
              </li>
            ))}
            <li aria-current="page">{n.ten}</li>
          </ol>
        </nav>
        {/* Bố cục đầu trang nhóm theo luxwave.vn (sếp chốt 21/11): tên, mô tả, hàng nút báo giá · hotline · xem sản phẩm. */}
        <h1 className={s.tenSp}>{n.ten}</h1>
        {n.moTa ? <p className={s.moTaNhom}>{n.moTa}</p> : null}
        <div className={s.nhomCta}>
          <a className={s.spNutChinh} href={`/bao-gia/?nguon=${encodeURIComponent(n.slug)}`}>
            Nhận báo giá <span aria-hidden="true">→</span>
          </a>
          <a className={s.spNutPhu} href={lh.tel}>
            {lh.hotline}
          </a>
          {spR.tong ? (
            <a className={s.nhomXem} href="#san-pham">
              Xem sản phẩm ngay <span aria-hidden="true">↓</span>
            </a>
          ) : null}
        </div>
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

      {coGiay ? (
        <section className={s.phanPhoi} aria-labelledby="phan-phoi">
          <div>
            <h2 id="phan-phoi" style={{ margin: 0, fontSize: "var(--step-lead)" }}>
              Phân phối chính hãng {th!.ten}
            </h2>
            <p style={{ margin: "8px 0 0" }}>
              {[th!.hoSoPhanPhoi?.donViCap && `Cấp bởi ${th!.hoSoPhanPhoi.donViCap}`, th!.hoSoPhanPhoi?.phamVi, th!.hoSoPhanPhoi?.hieuLucDen && `hiệu lực đến ${ngayVN(th!.hoSoPhanPhoi.hieuLucDen)}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {th!.hoSoPhanPhoi?.anhGiay?.length ? (
              <div className={s.giayHang}>
                {th!.hoSoPhanPhoi.anhGiay
                  .filter((a) => a?.url)
                  .map((a) => (
                    <img key={a.url!} src={a.url!} alt={a.alt || `Giấy chứng nhận phân phối ${th!.ten}`} loading="lazy" />
                  ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      {cungCap.filter((c) => c.so > 0).length > 1 ? (
        <nav className={`${s.nhomKhac} ${s.dai}`} aria-label="Nhóm khác">
          <span>Nhóm khác:</span>
          <ul>
            {cungCap
              .filter((c) => c.so > 0)
              .map((c) => (
                <li key={c.id}>
                  {c.id === n.id ? <span aria-current="page">{c.ten}</span> : <a href={duongDanChuan(c.slug)}>{c.ten}</a>}
                </li>
              ))}
          </ul>
        </nav>
      ) : null}

      <section id="san-pham" className={`${s.khoi} section-sm`} style={{ paddingTop: 0 }} aria-label={`Sản phẩm thuộc ${n.ten}`}>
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
      <KhoiChungToiLaAi />
      <KhoiHoiDap ds={[...(n0.hoiDap ?? []), ...(th?.hoiDap ?? [])]} />
      <NutBaoGia nguon={n.slug} loiMoi={`Cần tư vấn cấu hình và báo giá ${n.ten}? Gửi nhu cầu, kỹ thuật SKV gọi lại.`} />
    </main>
  );
}
