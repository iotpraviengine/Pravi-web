import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";

import { AnhWp, KHUNG_THE, NGUONG_THE } from "@/components/AnhWp";
import { nhanChuyenMuc } from "@/lib/chuyenMucGon";

import { chuThuong, layBaiCongKhai, layPayload, ngayVN, PhanTrang, type AnhCongKhai, type TheBai } from "./chung";
import t from "./DanhSachBai.module.css";
import { DanhSachTrongMuc } from "./DanhSachTrongMuc";
import { BannerThuongHieu } from "@/components/BannerThuongHieu";

/**
 * Danh sách bài (T068, T069): dùng cho trang chuyên mục (`chuyenMuc` có giá trị) và tuyến cố định /tin-tuc/ (mọi bài).
 * Mã 404 cho ?trang vượt phạm vi do proxy quyết; notFound() ở đây chỉ là lớp phòng thủ khi gọi thẳng.
 * Làm lại 23/11 (người dùng): đầu trang thấp, căn trái trong khung chung; tab chuyên mục ngay dưới tiêu đề (nhãn gọn);
 * số bài và lưới 3/2/1 cột ngay dưới tab; thẻ gồm ảnh cùng tỷ lệ, chuyên mục nhỏ, tiêu đề, trích ngắn (khi có), ngày.
 * Đổi tab hoặc trang thì về neo #bai-viet (đầu vùng danh sách, tab vẫn trong tầm mắt).
 */
type CmTin = { id: number | string; ten: string; slug: string };

function TheTin({ bai, boMuc }: { bai: TheBai; boMuc?: number | string }) {
  const anh = bai.anhDaiDien && typeof bai.anhDaiDien === "object" ? (bai.anhDaiDien as AnhCongKhai) : null;
  const cm = (Array.isArray(bai.chuyenMuc) ? (bai.chuyenMuc as unknown[]) : []).filter(
    (c): c is CmTin => Boolean(c && typeof c === "object" && (c as CmTin).ten) && String((c as CmTin).id) !== String(boMuc),
  )[0];
  const tieuDe = bai.tieuDe.trim();
  const tomTat = bai.tomTat ? chuThuong(bai.tomTat) : "";
  // Trích chỉ hiện khi bổ sung thông tin: đủ dài và không lặp lại tiêu đề.
  const coTrich = tomTat.length >= 60 && !tomTat.toLowerCase().startsWith(tieuDe.toLowerCase().slice(0, 30));
  return (
    <a className={t.the} href={duongDanChuan(bai.slug)}>
      <span className={t.anh}>{anh?.url ? <AnhWp src={anh.url} alt="" khung={KHUNG_THE} nguong={NGUONG_THE} sizes="(min-width: 1024px) 380px, (min-width: 641px) 45vw, 100vw" /> : null}</span>
      <span className={t.than}>
        {cm ? <span className={t.muc}>{nhanChuyenMuc(cm.ten, cm.slug)}</span> : null}
        <h2 className={t.ten}>{tieuDe}</h2>
        {coTrich ? <span className={t.tomTat}>{tomTat}</span> : null}
        {bai.ngayDang ? (
          <time className={t.ngay} dateTime={bai.ngayDang}>
            {ngayVN(bai.ngayDang)}
          </time>
        ) : null}
      </span>
    </a>
  );
}

export async function DanhSachBai({
  tieuDe,
  moTa,
  goc,
  trang,
  chuyenMuc,
  banner = false,
}: {
  tieuDe: string;
  moTa?: string | null;
  goc: string;
  trang: number;
  chuyenMuc?: number | string;
  /** Trang tổng /tin-tuc/: hiện dải thương hiệu, ẩn đường dẫn + tên trang khỏi mắt (giữ cho trình đọc màn hình). */
  banner?: boolean;
}) {
  const payload = await layPayload();
  const [r, dh, cmR] = await Promise.all([
    layBaiCongKhai(chuyenMuc !== undefined ? { chuyenMuc: { in: [chuyenMuc] } } : {}, MOI_TRANG, trang),
    docDieuHuong(),
    payload.find({ collection: "chuyen-muc", limit: 20, depth: 0, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true } }),
  ]);
  // Chuyên mục là mục menu cấp 1 (Giải pháp) thì là trang tổng mục riêng: không nằm dưới Tin tức, giữ khối mục con.
  const laCap1 = tatCaMuc(dh).some((m) => m.href === goc);
  const laTin = !laCap1;
  // Mục cha trong menu của /tin-tuc/ (người dùng 23/11: Tin tức nằm trong Tài nguyên) — breadcrumb theo đúng menu.
  const chaTin = dh.muc.find((m) => m.con.some((c) => c.href === "/tin-tuc/"));
  // Chuyên mục có chỗ riêng trong menu (Hoạt động doanh nghiệp nằm trong Về SKV) → breadcrumb theo mục cha đó, khớp mục
  // menu đang sáng; chuyên mục không có trong menu → Tài nguyên › Tin tức › chuyên mục.
  const chaRieng = chuyenMuc !== undefined ? dh.muc.find((m) => m.con.some((c) => c.href === goc)) : undefined;
  const cha = chaRieng ?? chaTin;
  const soTrang = tongSoTrang(r.tong);
  if (trang < 1 || trang > soTrang) notFound();
  const dsCm = (cmR.docs as unknown as CmTin[]).map((c) => ({ ...c, href: duongDanChuan(c.slug) }));
  // URL của CHÍNH trang danh sách này (kể cả ?trang=N) — cùng quy tắc với canonical và liên kết phân trang (Codex P5-09).
  const url = absolute(goc) + (trang > 1 ? `?trang=${trang}` : "");
  return (
    <>
      {banner ? <BannerThuongHieu /> : null}
      <main className={`container ${t.trang}`}>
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
      <nav aria-label="Vị trí trang" className={banner ? "sr-only" : undefined}>
        <ol className="breadcrumb">
          <li>
            <Link href="/" prefetch={false}>
              Trang chủ
            </Link>
          </li>
          {laTin && cha?.href ? (
            <li>
              <Link href={cha.href} prefetch={false}>
                {cha.nhan}
              </Link>
            </li>
          ) : null}
          {chuyenMuc !== undefined && laTin && !chaRieng ? (
            <li>
              <Link href="/tin-tuc/" prefetch={false}>
                Tin tức
              </Link>
            </li>
          ) : null}
          <li aria-current="page">{tieuDe}</li>
        </ol>
      </nav>
      <header className={banner ? "sr-only" : t.dau}>
        <h1 className={t.tieuDe}>{tieuDe}</h1>
        {moTa ? <p className={t.moTa}>{moTa}</p> : null}
      </header>
      {trang === 1 && laCap1 ? <DanhSachTrongMuc href={goc} tieuDe={goc === "/giai-phap/" ? "Giải pháp theo ứng dụng" : "Trong mục này"} /> : null}
      <section id="bai-viet" className={t.vung} aria-label={`Bài viết: ${tieuDe}`}>
        {laTin && dsCm.length ? (
          <nav className={t.tab} aria-label="Chuyên mục">
            <ul>
              {[{ id: "tat-ca", ten: "Tất cả", slug: "", href: "/tin-tuc/" }, ...dsCm].map((c) => (
                <li key={c.href}>
                  <a href={`${c.href}#bai-viet`} aria-current={c.href === goc ? "page" : undefined}>
                    {c.slug ? nhanChuyenMuc(c.ten, c.slug) : c.ten}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        <p className={t.so}>
          {r.tong ? `${dinhDangSo(r.tong)} bài viết` : "Chưa có bài viết."}
          {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
        </p>
        <div className={t.luoi}>
          {r.docs.map((x) => (
            <TheTin key={x.id} bai={x} boMuc={chuyenMuc} />
          ))}
        </div>
        <div className={t.phan}>
          <PhanTrang goc={goc} trang={trang} soTrang={soTrang} neo="bai-viet" />
        </div>
      </section>
    </main>
      </>
  );
}

/** Mẫu trang chuyên mục (T068). */
export async function TrangChuyenMuc({ doc, trang = 1 }: { doc: Record<string, unknown>; trang?: number }) {
  const c = doc as unknown as { id: number | string; ten: string; slug: string; moTa?: string | null };
  return <DanhSachBai tieuDe={c.ten} moTa={c.moTa} goc={duongDanChuan(c.slug)} trang={trang} chuyenMuc={c.id} />;
}
