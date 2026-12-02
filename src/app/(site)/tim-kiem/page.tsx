import type { Metadata } from "next";
import Link from "next/link";

import { AnhWp } from "@/components/AnhWp";
import { anhDau, chuThuong, layBaiCongKhai, layPayload, ngayVN, type AnhCongKhai, type TheBai } from "@/components/mau-trang/chung";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docSoTrang } from "@/lib/phanTrang";
import { siteUrl } from "@/lib/site";
import { timKiem, type KetQuaTim } from "@/lib/timKiem";

import { KhungTim } from "./KhungTim";
import k from "./tim-kiem.module.css";

/**
 * /tim-kiem/ (T108 — FR-014, FR-018; làm lại 23/11). Trạng thái nằm hết trên URL: ?q=&loai=san-pham|bai-viet&trang=N — form
 * GET, liên kết thường, chạy khi tắt JavaScript; Quay lại / Tiến tới khôi phục truy vấn, thẻ, trang. Tổng và số trang tính trên
 * mọi mục khớp (src/lib/timKiem.ts), mỗi trang chỉ đọc thẻ của mục đang hiện. Trang KHÔNG cho Google lập chỉ mục, canonical về
 * /tim-kiem/ không kèm truy vấn; robots chặn /tim-kiem/.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const metadata: Metadata = {
  title: "Tìm kiếm",
  robots: { index: false, follow: true },
  alternates: { canonical: `${siteUrl}/tim-kiem/` },
  other: { "skv:id": "tuyen-co-dinh:tim-kiem" },
};

export const instant = false;

type Loai = "tat-ca" | "san-pham" | "bai-viet";
type LoaiRieng = Exclude<Loai, "tat-ca">;
const MOI_TRANG: Record<LoaiRieng, number> = { "san-pham": 24, "bai-viet": 10 };
/** Thẻ "Tất cả": vài mục đầu mỗi loại + liên kết sang thẻ riêng. */
const XEM_TRUOC: Record<LoaiRieng, number> = { "san-pham": 12, "bai-viet": 5 };

const mot = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
function duongDan(q: string, loai: Loai = "tat-ca", trang = 1) {
  const p = new URLSearchParams({ q });
  if (loai !== "tat-ca") p.set("loai", loai);
  if (trang > 1) p.set("trang", String(trang));
  return `/tim-kiem/?${p}`;
}

type SpThe = { id: number; ten: string; slug: string; anh?: unknown; thuongHieu?: unknown; nhomChinh?: unknown };
const tenCua = (x: unknown) => (x && typeof x === "object" ? (x as { ten?: string; slug?: string }) : null);

/** Thẻ sản phẩm của các id đang hiện, giữ thứ tự xếp hạng; đọc bằng quyền khách. */
async function theSanPham(ds: KetQuaTim[]): Promise<SpThe[]> {
  if (!ds.length) return [];
  const payload = await layPayload();
  const r = await payload.find({
    collection: "san-pham",
    where: { id: { in: ds.map((x) => x.id) } },
    limit: ds.length,
    pagination: false,
    depth: 1,
    overrideAccess: false,
    select: { ten: true, slug: true, anh: true, thuongHieu: true, nhomChinh: true },
  });
  const theoId = new Map((r.docs as unknown as SpThe[]).map((x) => [Number(x.id), x]));
  return ds.map((x) => theoId.get(x.id)).filter((x): x is SpThe => Boolean(x));
}

async function theBai(ds: KetQuaTim[]): Promise<TheBai[]> {
  if (!ds.length) return [];
  const r = await layBaiCongKhai({ id: { in: ds.map((x) => x.id) } }, ds.length);
  const theoId = new Map(r.docs.map((x) => [Number(x.id), x]));
  return ds.map((x) => theoId.get(x.id)).filter((x): x is TheBai => Boolean(x));
}

function LuoiSanPham({ ds }: { ds: SpThe[] }) {
  return (
    <ul className={k.luoi}>
      {ds.map((sp) => {
        const anh = anhDau(sp.anh);
        const hang = tenCua(sp.thuongHieu);
        // Dòng phụ: hãng; sản phẩm "chưa rõ hãng" thì loại thiết bị (nhóm chính).
        const phu = hang?.ten && hang.slug !== "chua-ro-hang" ? hang.ten : (tenCua(sp.nhomChinh)?.ten ?? "");
        return (
          <li key={sp.id} className={k.the}>
            <span className={k.theAnh}>{anh?.url ? <AnhWp src={anh.url} alt="" sizes="(min-width: 1200px) 200px, (min-width: 700px) 30vw, 45vw" /> : null}</span>
            <h3 className={k.theTen}>
              <a href={duongDanChuan(sp.slug)}>{sp.ten}</a>
            </h3>
            {phu ? <p className={k.thePhu}>{phu}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

function DsBai({ ds }: { ds: TheBai[] }) {
  return (
    <ul className={k.dsBai}>
      {ds.map((b) => {
        const anh = b.anhDaiDien && typeof b.anhDaiDien === "object" ? (b.anhDaiDien as AnhCongKhai) : null;
        const tomTat = b.tomTat ? chuThuong(b.tomTat) : "";
        return (
          <li key={b.id} className={k.bai}>
            <span className={k.baiAnh}>{anh?.url ? <AnhWp src={anh.url} alt="" sizes="160px" /> : null}</span>
            <div className={k.baiThan}>
              <h3 className={k.baiTen}>
                <a href={duongDanChuan(b.slug)}>{b.tieuDe}</a>
              </h3>
              {tomTat ? <p className={k.baiTom}>{tomTat}</p> : null}
              {b.ngayDang ? (
                <time className={k.baiNgay} dateTime={b.ngayDang}>
                  {ngayVN(b.ngayDang)}
                </time>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PhanTrang({ q, loai, trang, soTrang }: { q: string; loai: LoaiRieng; trang: number; soTrang: number }) {
  if (soTrang <= 1) return null;
  const hien = Array.from({ length: soTrang }, (_, i) => i + 1).filter((n) => n === 1 || n === soTrang || Math.abs(n - trang) <= 1);
  return (
    <nav className={k.phanTrang} aria-label="Phân trang kết quả">
      {trang > 1 ? (
        <a href={duongDan(q, loai, trang - 1)} rel="prev" data-dh className={k.nutTrang}>
          <span aria-hidden="true">←</span> Trước
        </a>
      ) : null}
      <ol>
        {hien.map((n, i) => (
          <li key={n}>
            {i > 0 && n - hien[i - 1] > 1 ? (
              <span className={k.cach} aria-hidden="true">
                …
              </span>
            ) : null}
            {n === trang ? (
              <span aria-current="page">{n}</span>
            ) : (
              <a href={duongDan(q, loai, n)} aria-label={`Trang ${n}`} data-dh>
                {n}
              </a>
            )}
          </li>
        ))}
      </ol>
      {trang < soTrang ? (
        <a href={duongDan(q, loai, trang + 1)} rel="next" data-dh className={k.nutTrang}>
          Sau <span aria-hidden="true">→</span>
        </a>
      ) : null}
    </nav>
  );
}

export default async function TimKiem({ searchParams }: Props) {
  const sp = await searchParams;
  const q = mot(sp.q).slice(0, 100).trim();
  const loai: Loai = mot(sp.loai) === "san-pham" || mot(sp.loai) === "bai-viet" ? (mot(sp.loai) as Loai) : "tat-ca";
  const kq = await timKiem(q);
  const so: Record<LoaiRieng, number> = { "san-pham": kq.sanPham.length, "bai-viet": kq.baiViet.length };
  const tong = so["san-pham"] + so["bai-viet"];

  // Trang: sai dạng → 1; vượt số trang → trang cuối (trang tìm kiếm noindex, không cần 404).
  const soTrang = loai === "tat-ca" ? 1 : Math.max(1, Math.ceil(so[loai] / MOI_TRANG[loai]));
  const trang = loai === "tat-ca" ? 1 : Math.min(docSoTrang(sp.trang) ?? 1, soTrang);
  const cat = (ds: KetQuaTim[], l: LoaiRieng) => (loai === "tat-ca" ? ds.slice(0, XEM_TRUOC[l]) : loai === l ? ds.slice((trang - 1) * MOI_TRANG[l], trang * MOI_TRANG[l]) : []);
  const [theSp, theB] = await Promise.all([theSanPham(cat(kq.sanPham, "san-pham")), theBai(cat(kq.baiViet, "bai-viet"))]);

  const the: { loai: Loai; nhan: string; so: number }[] = [
    { loai: "tat-ca", nhan: "Tất cả", so: tong },
    { loai: "san-pham", nhan: "Sản phẩm", so: so["san-pham"] },
    { loai: "bai-viet", nhan: "Bài viết", so: so["bai-viet"] },
  ];

  return (
    <main className={`container ${k.trang}`}>
      <nav aria-label="Vị trí trang">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Trang chủ</Link>
          </li>
          <li aria-current="page">Tìm kiếm</li>
        </ol>
      </nav>
      <h1 className={k.h1}>Tìm kiếm</h1>
      <KhungTim q={q}>
        {!q ? (
          <p className={k.goiY}>Gõ tên sản phẩm, mã model (ví dụ: H2, VX1000) hoặc chủ đề bài viết rồi nhấn Enter.</p>
        ) : !tong ? (
          <div className={k.rong}>
            <p className={k.rongTieuDe} role="status">
              Không tìm thấy kết quả cho “{q}”
            </p>
            <p>
              Kiểm tra lại tên hoặc mã model (ví dụ: H2, CVT10, máy phun khói), thử ít chữ hơn, hoặc xem theo nhóm ở trang{" "}
              <Link href="/san-pham/">Sản phẩm</Link>.
            </p>
          </div>
        ) : (
          <>
            <p className={k.dem} role="status">
              {loai === "tat-ca" ? `${dinhDangSo(tong)} kết quả` : `${dinhDangSo(so[loai])} ${loai === "san-pham" ? "sản phẩm" : "bài viết"}`} cho “{q}”
              {soTrang > 1 ? (
                <span className={k.demPhu}>
                  {" "}
                  · trang {trang}/{soTrang}
                </span>
              ) : null}
            </p>
            {kq.sua ? (
              <p className={k.goiY}>
                Không có sản phẩm khớp đúng “{q}”, đang hiện kết quả cho “{kq.sua}”.
              </p>
            ) : kq.motPhan ? (
              <p className={k.goiY}>Không có sản phẩm khớp đủ mọi từ, đang hiện kết quả gần đúng.</p>
            ) : null}
            <nav className={k.dsThe} aria-label="Lọc kết quả theo loại">
              <ul>
                {the.map((t) => (
                  <li key={t.loai}>
                    {t.loai === loai ? (
                      <span aria-current="page">
                        {t.nhan} <span className={k.soThe}>{dinhDangSo(t.so)}</span>
                      </span>
                    ) : t.so ? (
                      <a href={duongDan(q, t.loai)} data-dh>
                        {t.nhan} <span className={k.soThe}>{dinhDangSo(t.so)}</span>
                      </a>
                    ) : (
                      <span aria-disabled="true" className={k.theRong}>
                        {t.nhan} <span className={k.soThe}>0</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            {theSp.length ? (
              <section className={k.khoi} aria-labelledby="kq-san-pham">
                <h2 id="kq-san-pham" className={loai === "tat-ca" ? k.h2 : "sr-only"}>
                  Sản phẩm
                </h2>
                <LuoiSanPham ds={theSp} />
                {loai === "tat-ca" && so["san-pham"] > theSp.length ? (
                  <a className={k.xemHet} href={duongDan(q, "san-pham")} data-dh>
                    Xem tất cả {dinhDangSo(so["san-pham"])} sản phẩm <span aria-hidden="true">→</span>
                  </a>
                ) : null}
                {loai === "san-pham" ? <PhanTrang q={q} loai="san-pham" trang={trang} soTrang={soTrang} /> : null}
              </section>
            ) : null}

            {theB.length ? (
              <section className={k.khoi} aria-labelledby="kq-bai-viet">
                <h2 id="kq-bai-viet" className={loai === "tat-ca" ? k.h2 : "sr-only"}>
                  Bài viết
                </h2>
                <DsBai ds={theB} />
                {loai === "tat-ca" && so["bai-viet"] > theB.length ? (
                  <a className={k.xemHet} href={duongDan(q, "bai-viet")} data-dh>
                    Xem tất cả {dinhDangSo(so["bai-viet"])} bài viết <span aria-hidden="true">→</span>
                  </a>
                ) : null}
                {loai === "bai-viet" ? <PhanTrang q={q} loai="bai-viet" trang={trang} soTrang={soTrang} /> : null}
              </section>
            ) : null}

            {loai !== "tat-ca" && !so[loai] ? (
              <p className={k.goiY}>
                Không có {loai === "san-pham" ? "sản phẩm" : "bài viết"} nào khớp.{" "}
                <a href={duongDan(q)} data-dh>
                  Xem tất cả kết quả
                </a>
                .
              </p>
            ) : null}
          </>
        )}
      </KhungTim>
    </main>
  );
}
