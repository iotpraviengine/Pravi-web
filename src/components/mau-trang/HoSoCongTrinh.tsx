/* eslint-disable @next/next/no-html-link-for-pages -- liên kết nội bộ dùng thẻ a thường (không prefetch), như phần còn lại của khung hub */
import type { CSSProperties } from "react";
import type { Where } from "payload";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { thamChieuToChuc } from "@/lib/duLieuCauTruc";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { absolute } from "@/lib/site";

import XAC_NHAN from "@/components/khung-hub/du-lieu/da-xac-nhan.json";
import { KhoiDauMo, KhungHub, LienHeGon, Mui, NutZalo } from "@/components/khung-hub/KhungHub";
import { CHON_CT, TheCongTrinh, type CtThe } from "@/components/khung-hub/TheCongTrinh";
import { TheTin } from "@/components/khung-hub/TheKhung";

import { AlbumCongTrinh, type AnhAlbum } from "./AlbumCongTrinh";
import { anhDau, idCua, idsCua, laySanPhamCongKhai, layPayload, ngayVN, type Ref } from "./chung";
import { anhBiaCongTrinh, dichCongTrinh, nhanKhongGian, srcAnhAlbum, type AnhAlbumCt } from "./TrangCongTrinh";

/**
 * Chi tiết dự án theo mẫu g2-chi-tiet-du-an.html (12/12, Mạnh: "giống hệt 8093"): khối đầu (đường dẫn + H1 + câu dẫn, dải 4 thông tin,
 * ảnh bìa 16:9 + bảng thông số), "SKV đã làm gì" (yêu cầu, giải pháp, kết quả), "Quá trình lắp đặt" (ảnh 2 cột + nút xem video),
 * "Dự án SKV khác" (3 thẻ), khối Zalo. Dùng khi công trình đã có "Hồ sơ công trình" trong CMS (01/12). Mục trống thì không hiện.
 * Bước điểm ảnh, diện tích, năm, sản phẩm đã dùng: chỉ có khi kỹ thuật đã xác minh (collection tự ẩn với khách).
 * Mẫu không có "Thiết bị đã dùng/tham khảo" (liên kết sản phẩm) — web thật giữ lại một hàng thẻ nhỏ vì là liên kết nội bộ có giá trị.
 */
export type CongTrinhHoSo = {
  id: number;
  ten: string;
  diaDiem?: string | null;
  loaiKhongGian?: string | null;
  buocDiemAnh?: string | null;
  dienTich?: number | null;
  nam?: number | null;
  anh?: unknown;
  sanPhamDaDung?: Ref[] | null;
  vaiTro?: string | null;
  hangMuc?: string | null;
  moDau?: string | null;
  thongTinNhanh?: { nhan: string; giaTri: string }[] | null;
  yeuCau?: { doan: string }[] | null;
  giaiPhap?: { doan: string }[] | null;
  ketQua?: { doan: string }[] | null;
  cauHinh?: { hangMuc: string; thietBi: string }[] | null;
  moRong?: { tieuDe?: string | null; bang?: unknown } | null;
  video?: { youtubeId: string; moTa?: string | null }[] | null;
  album?: AnhAlbumCt[] | null;
};
export const coHoSo = (ct: CongTrinhHoSo) => Boolean(ct.moDau?.trim() || ct.giaiPhap?.length || ct.cauHinh?.length || ct.album?.length);

type BaiGon = { id: number | string; tieuDe: string; slug: string; ngayDang?: string | null; sanPhamLienQuan?: Ref[] | null };

const NHAN_LOAI_ANH: Record<string, string> = { "ban-ve": "Bản vẽ", "hoan-thien": "Hoàn thiện", "thi-cong": "Thi công", "thiet-bi": "Thiết bị", khac: "" };
const THU_TU_ANH = ["thi-cong", "thiet-bi", "ban-ve", "hoan-thien", "khac"];

function BangCuon({ bang, nhan }: { bang: string[][]; nhan: string }) {
  if (!bang.length) return null;
  const [dau, ...than] = bang;
  return (
    <div className="bang-cuon-ct" role="region" aria-label={nhan} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {dau.map((c, i) => (
              <th key={i} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {than.map((h, i) => (
            <tr key={i}>
              {h.map((c, k) =>
                k === 0 ? (
                  <th key={k} scope="row">
                    {c}
                  </th>
                ) : (
                  <td key={k}>{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Doan = ({ ds }: { ds: { doan: string }[] }) => (
  <>
    {ds.map((d, i) => (
      <p key={i}>{d.doan}</p>
    ))}
  </>
);

export async function HoSoCongTrinh({ ct, bai, url }: { ct: CongTrinhHoSo; bai: BaiGon; url: string }) {
  const payload = await layPayload();
  const bia = anhBiaCongTrinh(ct);
  const album = (ct.album ?? [])
    .map((a) => ({ src: srcAnhAlbum(a), chuThich: a.chuThich?.trim() ?? "", loai: a.loai ?? "khac", laBia: Boolean(a.laBia) }))
    .filter((a): a is AnhAlbum & { laBia: boolean } => Boolean(a.src))
    .filter((a) => !(a.laBia && a.src === bia?.url))
    // Ảnh không có chú thích: ghi tên nhóm (Bản vẽ, Thi công…) để dưới ảnh luôn có chữ như mẫu.
    .map((a) => ({ ...a, chuThich: a.chuThich || NHAN_LOAI_ANH[a.loai] || "" }))
    .sort((x, y) => THU_TU_ANH.indexOf(x.loai) - THU_TU_ANH.indexOf(y.loai));
  const video = (ct.video ?? []).filter((v) => /^[\w-]{6,20}$/.test(v.youtubeId ?? ""));
  const bang = Array.isArray(ct.moRong?.bang) ? (ct.moRong!.bang as unknown[]).filter(Array.isArray).map((h) => (h as unknown[]).map((c) => String(c ?? ""))) : [];

  // Sản phẩm: đã dùng (đã xác minh) trước, rồi sản phẩm gắn với bài; bỏ trùng.
  const idsSp = [...new Set([...idsCua(ct.sanPhamDaDung), ...idsCua(bai.sanPhamLienQuan)].map(String))];
  const sp = idsSp.length ? (await laySanPhamCongKhai({ id: { in: idsSp } }, 12)).docs : [];
  const spTheoThuTu = idsSp.map((i) => sp.find((x) => String(x.id) === i)).filter((x): x is (typeof sp)[number] => Boolean(x));
  // Họp 03/12 (Mạnh chốt): chỉ ghi "đã dùng" khi đã xác nhận; sản phẩm gắn với bài là thiết bị tham khảo.
  const idsDaDung = new Set(idsCua(ct.sanPhamDaDung).map(String));
  const nhomSp = [
    { ten: "Thiết bị đã dùng", ds: spTheoThuTu.filter((x) => idsDaDung.has(String(x.id))) },
    { ten: "Thiết bị tham khảo", ds: spTheoThuTu.filter((x) => !idsDaDung.has(String(x.id))) },
  ].filter((n) => n.ds.length);

  // Dải 4 thông tin (mẫu: Không gian · Địa điểm · Năm · Hạng mục): lấy đủ 4 ô có dữ liệu, thiếu thì lấy tiếp ô khác.
  const viTriLap = (ct.thongTinNhanh ?? []).find((t) => t.nhan === "Vị trí lắp")?.giaTri;
  const namXacNhan = ct.nam ?? ((XAC_NHAN as { nam: Record<string, string> }).nam[String(ct.id)] ? Number((XAC_NHAN as { nam: Record<string, string> }).nam[String(ct.id)]) : null);
  const hangMucSkv = ct.vaiTro === "cung-cap" ? [ct.hangMuc, "cung cấp thiết bị cho đối tác"].filter(Boolean).join(" — ") : (ct.hangMuc ?? "");
  const ketQuaNgan = ct.ketQua?.length === 1 && ct.ketQua[0].doan.length <= 140 ? ct.ketQua[0].doan : null;
  // Astra 17/12 (chữ lặp): đoạn "Giải pháp" chỉ kể lại thiết bị đã có trong bảng cấu hình (≥2 thiết bị, ngắn) thì không nhắc lại.
  const tbCauHinh = (ct.cauHinh ?? []).map((c) => c.thietBi.trim().toLowerCase()).filter((x) => x.length >= 3);
  const giaiPhapLoc = (ct.giaiPhap ?? []).filter((g) => !(g.doan.length <= 220 && tbCauHinh.filter((t) => g.doan.toLowerCase().includes(t)).length >= 2));
  const ungVien: { ten: string; gt: string }[] = [
    { ten: "Không gian", gt: nhanKhongGian(ct.loaiKhongGian) ?? "" },
    { ten: "Địa điểm", gt: viTriLap ?? ct.diaDiem ?? "" },
    { ten: "Năm", gt: namXacNhan ? String(namXacNhan) : "" },
    { ten: "Hạng mục", gt: hangMucSkv },
    { ten: "Bước điểm ảnh", gt: ct.buocDiemAnh ?? "" },
    { ten: "Diện tích màn", gt: typeof ct.dienTich === "number" ? `${dinhDangSo(ct.dienTich)} m²` : "" },
  ].filter((x) => x.gt.trim());
  const meta = ungVien.slice(0, 4);
  const daNeu = new Set(meta.map((x) => x.ten));
  // Bảng thông số bên phải ảnh bìa (mẫu: Màn hình, Kích thước, Card nhận, Bộ xử lý, Bộ nguồn, Thời gian thi công): các dòng còn lại.
  const dongBang: { ten: string; gt: string }[] = [
    ...ungVien.filter((x) => !daNeu.has(x.ten)),
    ...(ct.thongTinNhanh ?? []).filter((t) => t.nhan !== "Vị trí lắp").map((t) => ({ ten: t.nhan, gt: t.giaTri })),
    ...(ct.cauHinh ?? []).map((c) => ({ ten: c.hangMuc, gt: c.thietBi })),
    // Bỏ "Kết quả bàn giao" khi chỉ nhắc lại một giá trị đã có (vd "Hoàn thiện trong 02 ngày" ↔ Thời gian thi công 02 ngày).
    ...(ketQuaNgan && !(ct.thongTinNhanh ?? []).some((t) => t.giaTri.trim().length >= 2 && ketQuaNgan.toLowerCase().includes(t.giaTri.trim().toLowerCase())) ? [{ ten: "Kết quả bàn giao", gt: ketQuaNgan }] : []),
  ].filter((x, i, ds) => x.gt.trim() && x.ten.trim() && ds.findIndex((y) => y.ten === x.ten) === i && !meta.some((m) => m.gt.trim().toLowerCase() === x.gt.trim().toLowerCase()));
  const loaiTuVan = /đèn chiếu|đèn sân khấu/i.test(ct.ten) && !/LED/.test(ct.ten) ? "Đèn sân khấu" : "Màn hình LED";
  const [tuongTu, baiVe] = await Promise.all([congTrinhTuongTu(payload, ct), baiVeDuAn(payload, ct, bai.id)]);
  const coCongViec = Boolean(ct.yeuCau?.length || giaiPhapLoc.length || (ct.ketQua?.length && !ketQuaNgan) || bang.length);
  // Mục cuối của đường dẫn: tên nơi lắp ("nhà hàng Mỹ Hạnh Garden") thay cho cả tên dự án dài.
  const tenNgan = ct.ten.split(/ tại /i)[1]?.split(",")[0]?.trim() || ct.ten;
  const tenLienHe = nhanKhongGian(ct.loaiKhongGian);

  return (
    <KhungHub trang="ct">
      <JsonLd
        nodes={[
          {
            "@type": "Article",
            "@id": `${url}#bai`,
            headline: bai.tieuDe,
            url,
            mainEntityOfPage: url,
            ...(bai.ngayDang ? { datePublished: bai.ngayDang } : {}),
            ...(bia ? { image: absolute(bia.url) } : {}),
            ...(ct.moDau ? { description: ct.moDau } : {}),
            author: thamChieuToChuc,
            publisher: thamChieuToChuc,
          },
        ]}
      />
      <KhoiDauMo loai={loaiTuVan} sp={`Công trình tương tự: ${ct.ten}`}>
        <div className="da-dau" data-hien="">
          <div>
            <nav className="duong" aria-label="Đường dẫn">
              <a href="/">Trang chủ</a>
              <span aria-hidden="true">/</span>
              <a href="/cong-trinh/">Dự án</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{tenNgan}</span>
            </nav>
            {/* Astra D10 (14/12): H1 là tên công trình (gọn, đúng chính tả) thay tiêu đề bài cũ viết hoa từng chữ; title SEO giữ nguyên. */}
            <h1 id="t">{ct.ten || bai.tieuDe}</h1>
          </div>
          {ct.moDau ? <p className="dan">{ct.moDau}</p> : null}
        </div>
        {meta.length ? (
          <dl className="meta" data-hien="" style={{ "--i": 1 } as CSSProperties}>
            {meta.map((x) => (
              <div key={x.ten}>
                <dt>{x.ten}</dt>
                <dd>{x.gt}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {bia || dongBang.length ? (
          <div className="dau-ct" data-hien="" style={{ "--i": 2 } as CSSProperties}>
            {bia ? (
              <figure className="anh-dau">
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình */}
                <img src={bia.url} alt={bia.alt || ct.ten} fetchPriority="high" decoding="async" />
              </figure>
            ) : (
              <div />
            )}
            {dongBang.length ? (
              <div className="cot-bang">
                <table className="bang">
                  <tbody>
                    {dongBang.map((x) => (
                      <tr key={x.ten}>
                        <th>{x.ten}</th>
                        <td>{x.gt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {/* Astra D10: nút gửi mặt bằng ngay sau cấu hình, không đợi tới cuối trang. */}
                <NutZalo className="gui-mb">Gửi ảnh mặt bằng</NutZalo>
              </div>
            ) : null}
          </div>
        ) : null}
      </KhoiDauMo>

      {coCongViec ? (
        <section className="khoi sang tt" aria-labelledby="cv">
          <div data-hien="">
            <p className="nhan">Công việc</p>
            <h2 id="cv">SKV đã làm gì</h2>
          </div>
          <div data-hien="" style={{ "--i": 1 } as CSSProperties}>
            <ol className="buoc-da">
              {ct.yeuCau?.length ? (
                <li>
                  <h3>Yêu cầu</h3>
                  <div>
                    <Doan ds={ct.yeuCau} />
                  </div>
                </li>
              ) : null}
              {giaiPhapLoc.length ? (
                <li>
                  <h3>Giải pháp</h3>
                  <div>
                    <Doan ds={giaiPhapLoc} />
                  </div>
                </li>
              ) : null}
              {ct.ketQua?.length && !ketQuaNgan ? (
                <li>
                  <h3>Kết quả</h3>
                  <div>
                    <Doan ds={ct.ketQua} />
                  </div>
                </li>
              ) : null}
            </ol>
            {bang.length ? (
              <details className="mo-rong-ct">
                <summary>{ct.moRong?.tieuDe?.trim() || "Bảng tham khảo"}</summary>
                <BangCuon nhan={ct.moRong?.tieuDe?.trim() || "Bảng tham khảo"} bang={bang} />
              </details>
            ) : null}
          </div>
        </section>
      ) : null}

      {album.length || video.length ? (
        <section className="khoi trang" aria-labelledby="tc">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Thi công</p>
              <h2 id="tc">Quá trình lắp đặt</h2>
            </div>
            {video.length ? (
              <a className="nut-vien" href={`https://www.youtube.com/watch?v=${encodeURIComponent(video[0].youtubeId)}`}>
                Xem video dự án <Mui />
              </a>
            ) : null}
          </div>
          {album.length ? <AlbumCongTrinh anh={album} nhom="Ảnh công trình" /> : null}
        </section>
      ) : null}

      {nhomSp.length ? (
        <section className="khoi trang khoi-thiet-bi" aria-labelledby="thiet-bi" data-trong="">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Thiết bị</p>
              <h2 id="thiet-bi">{nhomSp.length === 1 ? nhomSp[0].ten : "Thiết bị trong công trình"}</h2>
            </div>
          </div>
          {nhomSp.map((n) => (
            <div key={n.ten}>
              {nhomSp.length > 1 ? <h3 className="ten-nhom-tb">{n.ten}</h3> : null}
              <div className="luoi-the">
                {n.ds.map((x, i) => {
                  const a = anhDau(x.anh);
                  const th = x.thuongHieu && typeof x.thuongHieu === "object" ? (x.thuongHieu as { ten?: string; slug?: string }) : null;
                  return (
                    <a key={x.id} className="the vuong" data-hien="" style={{ "--i": i % 3 } as CSSProperties} href={duongDanChuan(x.slug)}>
                      <div className="khung">
                        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh sản phẩm */}
                        {a?.url ? <img src={a.url} alt={x.ten} loading="lazy" decoding="async" /> : null}
                      </div>
                      <div className="chu">
                        {th && th.slug !== "chua-ro-hang" && th.ten ? <p className="phu">{th.ten}</p> : null}
                        <h3>{x.ten}</h3>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {baiVe.length ? (
        <section className="khoi trang" aria-labelledby="bai-ve" data-trong="">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Bài viết</p>
              <h2 id="bai-ve">Đọc thêm về dự án này</h2>
            </div>
          </div>
          <div className="luoi-the">
            {baiVe.map((b, i) => (
              <TheTin
                key={b.id}
                i={i}
                href={duongDanChuan(b.slug)}
                anhUrl={b.anh}
                tieuDe={b.tieuDe}
                ngay={[b.ngayDang ? ngayVN(b.ngayDang) : "", b.nhan].filter(Boolean).join(" · ")}
              />
            ))}
          </div>
        </section>
      ) : null}

      {tuongTu.length ? (
        <section className="khoi sang" aria-labelledby="khac" data-trong="">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Dự án khác</p>
              <h2 id="khac">Dự án SKV khác</h2>
            </div>
            <a className="nut-vien" href="/cong-trinh/">
              Tất cả dự án <Mui />
            </a>
          </div>
          <div className="luoi-the">
            {tuongTu.map((x, i) => (
              <TheCongTrinh key={x.ct.id} ct={x.ct} dich={x.dich} i={i} />
            ))}
          </div>
        </section>
      ) : null}

      <LienHeGon
        tieuDe={tenLienHe ? `Làm màn LED cho ${tenLienHe.toLowerCase()}?` : "Cần làm công trình tương tự?"}
        dan="Gửi SKV ảnh và kích thước vị trí lắp, kỹ thuật SKV đề xuất cấu hình màn và bộ xử lý."
        ds={["Kích thước vị trí lắp, ảnh mặt bằng", "Loại không gian, khoảng cách người xem", "Ngân sách dự kiến"]}
        nut="Gửi ảnh mặt bằng"
      />
    </KhungHub>
  );
}

type BaiVe = { id: number; tieuDe: string; slug: string; ngayDang?: string | null; anh?: string | null; nhan: string };
const khongDau = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
// Tên tỉnh/thành và tên chung chung: quá rộng để coi là "nói về dự án này".
const TEN_RONG = /^(ha noi|tp\.? ?hcm|bac ninh|bac giang|dien bien|hung yen|hoa binh|ninh binh|ha long|da nang|doi tac.*)$/;
// Bài chỉ nhắc tên công trình trong danh sách quảng cáo (mua ở đâu, tiêu chí chọn…): không tính.
const BAI_LIET_KE = /mua màn hình|ở đâu|địa chỉ|uy tín|tiêu chí|báo giá/i;

/**
 * Bài viết khác về dự án (Mạnh 12/12: thêm góc nhìn ngoài thiết bị và quá trình lắp): bài cùng nơi lắp (tên nơi lắp trong
 * tiêu đề), bài có nhắc tới nơi lắp trong nội dung (chỉ khi tên nơi lắp đủ riêng, từ 3 chữ: "Cầu Giấy" là cả quận), rồi tối đa
 * 2 bài về thiết bị của dự án (mã thiết bị đứng riêng trong tiêu đề: VC2 không khớp VC24). Chỉ ghép lúc hiển thị, không ghi
 * vào CSDL. Tối đa 4 bài.
 */
async function baiVeDuAn(payload: Awaited<ReturnType<typeof layPayload>>, ct: CongTrinhHoSo, idBai: number | string): Promise<BaiVe[]> {
  const tai = (ct.ten.split(/ tại /i)[1] ?? ct.ten.split(/ cho /i)[1] ?? "").trim();
  const noi = [tai.split(",")[0], ct.diaDiem?.split(",")[0]]
    .map((x) => x?.trim() ?? "")
    .filter((x, i, ds) => x.length >= 6 && !TEN_RONG.test(khongDau(x)) && ds.findIndex((y) => khongDau(y ?? "") === khongDau(x)) === i);
  const ma = [...new Set([ct.ten, ...(ct.cauHinh ?? []).map((c) => c.thietBi)].flatMap((s) => s.match(/\b[A-Z]{2,}[A-Z0-9]*\d[\w.]*\b/g) ?? []))].filter(
    (x) => !/^(SMD|IP|MBI)/.test(x),
  );
  if (!noi.length && !ma.length) return [];
  const tim = async (where: Where[]) =>
    where.length
      ? ((
          await payload.find({
            collection: "bai-viet",
            where: { and: [{ id: { not_equals: idBai } }, { or: where }] },
            limit: 12,
            depth: 0,
            sort: ["-ngayDang", "-id"],
            overrideAccess: false,
            select: { tieuDe: true, slug: true, ngayDang: true, anhDaiDien: true },
          })
        ).docs as unknown as { id: number; tieuDe: string; slug: string; ngayDang?: string | null; anhDaiDien?: number | null }[])
      : [];
  const [cungNoi, veThietBi, nhacToi] = await Promise.all([
    tim(noi.map((x) => ({ tieuDe: { contains: x } }))),
    tim(ma.map((x) => ({ tieuDe: { contains: x } }))),
    tim(noi.filter((x) => x.split(/\s+/).length >= 3).map((x) => ({ noiDung: { contains: x } }))),
  ]);
  const daCo = new Set<number>();
  const ds: (Omit<BaiVe, "anh"> & { idAnh?: number | null })[] = [];
  const them = (r: typeof cungNoi, nhan: string, loc?: (t: string) => boolean) => {
    for (const b of r) {
      if (daCo.has(b.id) || (loc && !loc(b.tieuDe))) continue;
      daCo.add(b.id);
      ds.push({ id: b.id, tieuDe: (b.tieuDe ?? "").trim(), slug: b.slug, ngayDang: b.ngayDang, nhan, idAnh: b.anhDaiDien });
    }
  };
  them(cungNoi, "Cùng nơi lắp");
  them(nhacToi, "Có nhắc tới dự án", (t) => !BAI_LIET_KE.test(t));
  const truocTb = ds.length;
  const dungMa = (t: string) => ma.some((m) => new RegExp(`(?<![\\w.])${m.replace(/\./g, "\\.")}(?![\\w.])`).test(t));
  them(veThietBi, "Về thiết bị", dungMa);
  const chon = [...ds.slice(0, Math.min(truocTb, 4)), ...ds.slice(truocTb, truocTb + 2)].slice(0, 4);
  const idsAnh = chon.map((b) => b.idAnh).filter((x): x is number => typeof x === "number");
  const anh = idsAnh.length
    ? new Map(
        ((await payload.find({ collection: "media", where: { id: { in: idsAnh } }, limit: idsAnh.length, depth: 0, overrideAccess: false, pagination: false, select: { url: true, duongDanCu: true, filename: true } })).docs as unknown as {
          id: number;
          url?: string | null;
        }[]).map((m) => [m.id, m.url ?? null]),
      )
    : new Map<number, string | null>();
  return chon.map(({ idAnh, ...b }) => ({ ...b, anh: typeof idAnh === "number" ? (anh.get(idAnh) ?? null) : null }));
}

/** Dòng phụ của thẻ công trình: không gian (hoặc "Cung cấp thiết bị") · địa điểm. */
export const dongPhuCongTrinh = (c: { vaiTro?: string | null; loaiKhongGian?: string | null; diaDiem?: string | null; buocDiemAnh?: string | null }, boKhongGian = false) =>
  [c.vaiTro === "cung-cap" ? "Cung cấp thiết bị" : boKhongGian ? null : nhanKhongGian(c.loaiKhongGian), c.diaDiem, c.buocDiemAnh].filter(Boolean).join(" · ");

/**
 * 3 công trình khác: cùng không gian (3 điểm), cùng bước điểm ảnh trong "Màn hình" (2), chung mã thiết bị trong cấu hình
 * (1), cùng vai trò (1); hoà điểm thì mới hơn trước. Chỉ công trình có đích sống (bài đang xuất bản hoặc trang riêng).
 */
async function congTrinhTuongTu(payload: Awaited<ReturnType<typeof layPayload>>, ct: CongTrinhHoSo): Promise<{ ct: CtThe; dich: string }[]> {
  const r = await payload.find({
    collection: "cong-trinh",
    where: { id: { not_equals: ct.id } },
    pagination: false,
    depth: 1,
    sort: ["-ngay", "-id"],
    overrideAccess: false,
    select: CHON_CT,
  });
  const buoc = (c: { thongTinNhanh?: { nhan: string; giaTri: string }[] | null }) =>
    (c.thongTinNhanh ?? []).find((t) => t.nhan === "Màn hình")?.giaTri.match(/P\s?(\d+(?:\.\d+)?)/i)?.[1] ?? null;
  const ma = (c: { cauHinh?: { thietBi: string }[] | null }) => new Set((c.cauHinh ?? []).flatMap((x) => x.thietBi.match(/\b[A-Z]{1,4}\d{2,5}[A-Z0-9-]*\b/g) ?? []));
  const b0 = buoc(ct);
  const m0 = ma(ct);
  const ds = (r.docs as unknown as (CongTrinhHoSo & CtThe)[])
    .map((c) => {
      let diem = 0;
      if (c.loaiKhongGian && c.loaiKhongGian === ct.loaiKhongGian) diem += 3;
      if (b0 && buoc(c) === b0) diem += 2;
      if ([...ma(c)].some((x) => m0.has(x))) diem += 1;
      if ((c.vaiTro ?? "thi-cong") === (ct.vaiTro ?? "thi-cong")) diem += 1;
      return { c, diem };
    })
    .filter((x) => x.diem >= 3)
    .sort((a, b) => b.diem - a.diem)
    .slice(0, 8);
  const idsBai = ds.map((x) => idCua(x.c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const bai = idsBai.length
    ? ((await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } })).docs as unknown as {
        id: number | string;
        slug: string;
      }[])
    : [];
  const baiSong = new Map(bai.map((b) => [String(b.id), b.slug]));
  return ds
    .map(({ c }) => ({ ct: c as unknown as CtThe, dich: dichCongTrinh(c as never, baiSong) }))
    .filter((x): x is { ct: CtThe; dich: string } => Boolean(x.dich))
    .slice(0, 3);
}
