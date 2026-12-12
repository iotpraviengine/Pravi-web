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
import { DanhSachTrongMuc } from "./DanhSachTrongMuc";
import { BannerThuongHieu } from "@/components/BannerThuongHieu";
import { HangChia, kh, KhoiBanner, KhoiGioiThieu, KhoiTran, KhungHub, lopHub } from "@/components/khung-hub/KhungHub";
import { TheKhung } from "@/components/khung-hub/TheKhung";

/**
 * Danh sách bài (T068, T069): dùng cho trang chuyên mục (`chuyenMuc` có giá trị) và tuyến cố định /tin-tuc/ (mọi bài).
 * Mã 404 cho ?trang vượt phạm vi do proxy quyết; notFound() ở đây chỉ là lớp phòng thủ khi gọi thẳng.
 * Làm lại 23/11 (người dùng): đầu trang thấp, căn trái trong khung chung; tab chuyên mục ngay dưới tiêu đề (nhãn gọn);
 * số bài và lưới 3/2/1 cột ngay dưới tab; thẻ gồm ảnh cùng tỷ lệ, chuyên mục nhỏ, tiêu đề, trích ngắn (khi có), ngày.
 * Đổi tab hoặc trang thì về neo #bai-viet (đầu vùng danh sách, tab vẫn trong tầm mắt).
 */
type CmTin = { id: number | string; ten: string; slug: string };

const anhCua = (bai: TheBai) => (bai.anhDaiDien && typeof bai.anhDaiDien === "object" ? (bai.anhDaiDien as AnhCongKhai) : null);
/** Thẻ bài (bản mẫu 12/12, quy tắc 7): khung ảnh chỉ có logo, không dải; dưới khung ngày đăng + tiêu đề (+ trích với tin nổi bật). */
function TheTin({ bai, sizes = "(min-width: 1100px) 380px, (min-width: 641px) 45vw, 100vw", noiBat = false }: { bai: TheBai; boMuc?: number | string; sizes?: string; noiBat?: boolean }) {
  const anh = anhCua(bai);
  const tieuDe = bai.tieuDe.trim();
  const tomTat = noiBat && bai.tomTat ? chuThuong(bai.tomTat) : "";
  const coTrich = tomTat.length >= 60 && !tomTat.toLowerCase().startsWith(tieuDe.toLowerCase().slice(0, 30));
  return (
    <TheKhung
      href={duongDanChuan(bai.slug)}
      anhUrl={anh?.url}
      anh={anh?.url ? <AnhWp src={anh.url} alt="" khung={KHUNG_THE} nguong={NGUONG_THE} sizes={sizes} /> : null}
      truocTieuDe={bai.ngayDang ? <time dateTime={bai.ngayDang}>{ngayVN(bai.ngayDang)}</time> : null}
      tieuDe={tieuDe}
      sauTieuDe={coTrich ? <p>{tomTat}</p> : null}
      them={noiBat ? kh.noiBat : ""}
    />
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
  // Trang /tin-tuc/ trang 1: tin nổi bật + "Mới nhất" (2 bài) thành hàng 2/3–1/3, lưới bên dưới là phần còn lại (mẫu duyệt).
  const coNoiBat = banner && trang === 1 && r.docs.length >= 4;
  const luoi = coNoiBat ? r.docs.slice(3) : r.docs;
  const duongDan = (
        <nav aria-label="Vị trí trang" className={banner ? "sr-only" : kh.dem}>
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
  );
  return (
    <KhungHub>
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
      {banner ? (
        <>
          {/* /tin-tuc/: dải thương hiệu (banner có sẵn) là khối đầu; đường dẫn + H1 giữ cho trình đọc màn hình như trước. */}
          <KhoiBanner>
            <BannerThuongHieu />
          </KhoiBanner>
          {duongDan}
          <header className="sr-only">
            <h1>{tieuDe}</h1>
            {moTa ? <p>{moTa}</p> : null}
          </header>
        </>
      ) : (
        <KhoiGioiThieu tieuDe={tieuDe} moTa={moTa} truoc={duongDan} rieng />
      )}
      {coNoiBat ? (
        <HangChia>
          <section aria-label="Tin nổi bật" style={{ display: "flex" }}>
            <TheTin bai={r.docs[0]} noiBat sizes="(min-width: 1100px) 780px, 92vw" />
          </section>
          <aside className={kh.moiNhat} aria-labelledby="moi-nhat">
            <h2 id="moi-nhat">Mới nhất</h2>
            {r.docs.slice(1, 3).map((x) => (
              <TheTin key={x.id} bai={x} sizes="(min-width: 1100px) 420px, (min-width: 641px) 45vw, 100vw" />
            ))}
          </aside>
        </HangChia>
      ) : null}
      {trang === 1 && laCap1 ? (
        <div className={lopHub} data-hub="">
          <DanhSachTrongMuc href={goc} tieuDe={goc === "/giai-phap/" ? "Giải pháp theo ứng dụng" : "Trong mục này"} />
        </div>
      ) : null}
      <KhoiTran id="bai-viet" nhan={`Bài viết: ${tieuDe}`}>
        <div className={kh.dauKhoi}>
          {laTin && dsCm.length ? (
            <nav aria-label="Chuyên mục">
              <ul className={kh.chon} data-chon="">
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
          <p className={kh.dem}>
            {r.tong ? `${dinhDangSo(r.tong)} bài viết` : "Chưa có bài viết."}
            {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
          </p>
        </div>
        {luoi.length ? (
          <ul className={kh.luoi}>
            {luoi.map((x) => (
              <li key={x.id}>
                <TheTin bai={x} boMuc={chuyenMuc} />
              </li>
            ))}
          </ul>
        ) : null}
        <div className={kh.phanTrang}>
          <PhanTrang goc={goc} trang={trang} soTrang={soTrang} neo="bai-viet" />
        </div>
      </KhoiTran>
    </KhungHub>
  );
}

/** Mẫu trang chuyên mục (T068). */
export async function TrangChuyenMuc({ doc, trang = 1 }: { doc: Record<string, unknown>; trang?: number }) {
  const c = doc as unknown as { id: number | string; ten: string; slug: string; moTa?: string | null };
  return <DanhSachBai tieuDe={c.ten} moTa={c.moTa} goc={duongDanChuan(c.slug)} trang={trang} chuyenMuc={c.id} />;
}
