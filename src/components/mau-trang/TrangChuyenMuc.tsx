import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";

import { layBaiCongKhai, PhanTrang, TheBaiViet } from "./chung";
import { DanhSachTrongMuc } from "./DanhSachTrongMuc";
import s from "./mau-trang.module.css";

/**
 * Danh sách bài (T068, T069): dùng cho trang chuyên mục (`chuyenMuc` có giá trị) và tuyến cố định /tin-tuc/ (mọi bài).
 * Mã 404 cho ?trang vượt phạm vi do proxy quyết; notFound() ở đây chỉ là lớp phòng thủ khi gọi thẳng.
 */
export async function DanhSachBai({
  tieuDe,
  moTa,
  goc,
  trang,
  chuyenMuc,
  nhan,
  lienKetMuc,
}: {
  tieuDe: string;
  moTa?: string | null;
  goc: string;
  trang: number;
  chuyenMuc?: number | string;
  /** Nhãn nhỏ trên tiêu đề (kiểu Luxwave); mặc định "Tin tức" cho chuyên mục con, tên mục cho mục cấp 1. */
  nhan?: string;
  /** Hàng chuyên mục dưới đoạn dẫn (trang /tin-tuc/) — thay khối "Trong mục này" (Fable X-06). */
  lienKetMuc?: { ten: string; href: string }[];
}) {
  const [r, dh] = await Promise.all([layBaiCongKhai(chuyenMuc !== undefined ? { chuyenMuc: { in: [chuyenMuc] } } : {}, MOI_TRANG, trang), docDieuHuong()]);
  // Chuyên mục là mục menu cấp 1 (Giải pháp) thì không nằm dưới "Tin tức" trong breadcrumb (sườn FR-018).
  const laCap1 = tatCaMuc(dh).some((m) => m.href === goc);
  const soTrang = tongSoTrang(r.tong);
  if (trang < 1 || trang > soTrang) notFound();
  // URL của CHÍNH trang danh sách này (kể cả ?trang=N) — cùng quy tắc với canonical và liên kết phân trang (Codex P5-09).
  const url = absolute(goc) + (trang > 1 ? `?trang=${trang}` : "");
  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#danh-sach`,
            name: tieuDe,
            url,
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: r.tong,
              itemListElement: r.docs.map((x, i) => ({ "@type": "ListItem", position: (trang - 1) * MOI_TRANG + i + 1, url: absolute(duongDanChuan(x.slug)), name: x.tieuDe })),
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
            {chuyenMuc !== undefined && !laCap1 ? (
              <li>
                <Link href="/tin-tuc/">Tin tức</Link>
              </li>
            ) : null}
            <li aria-current="page">{tieuDe}</li>
          </ol>
        </nav>
        {/* Đầu trang danh sách tin theo luxwave.vn: nhãn mục, tiêu đề lớn, đoạn dẫn, căn giữa vùng hẹp. */}
        <div className={s.dsTinDau}>
          <p className={s.spMucTieuDe}>{nhan ?? (chuyenMuc !== undefined && !laCap1 ? "Tin tức" : tieuDe)}</p>
          <h1 className={s.tenSp}>{tieuDe}</h1>
          {moTa ? <p className={s.moTaNhom}>{moTa}</p> : null}
          {lienKetMuc?.length ? (
            <nav className={s.nhomKhac} aria-label="Chuyên mục">
              <span>Chuyên mục:</span>
              <ul>
                {lienKetMuc.map((c) => (
                  <li key={c.href}>
                    <a href={c.href}>{c.ten}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
        {trang === 1 && !lienKetMuc ? <DanhSachTrongMuc href={goc} tieuDe={goc === "/giai-phap/" ? "Giải pháp theo ứng dụng" : "Trong mục này"} /> : null}
      </div>
      <section className={`${s.khoi} section-sm`} style={{ paddingTop: 0 }} aria-label={`Bài viết: ${tieuDe}`}>
        <p className="muted small" style={{ marginBottom: 16 }}>
          {r.tong ? `${dinhDangSo(r.tong)} bài viết` : "Chưa có bài viết."}
          {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
        </p>
        <div className={s.luoiBai}>
          {r.docs.map((x) => (
            <TheBaiViet key={x.id} bai={x} />
          ))}
        </div>
        <PhanTrang goc={goc} trang={trang} soTrang={soTrang} />
      </section>
    </main>
  );
}

/** Mẫu trang chuyên mục (T068). */
export async function TrangChuyenMuc({ doc, trang = 1 }: { doc: Record<string, unknown>; trang?: number }) {
  const c = doc as unknown as { id: number | string; ten: string; slug: string; moTa?: string | null };
  return <DanhSachBai tieuDe={c.ten} moTa={c.moTa} goc={duongDanChuan(c.slug)} trang={trang} chuyenMuc={c.id} />;
}
