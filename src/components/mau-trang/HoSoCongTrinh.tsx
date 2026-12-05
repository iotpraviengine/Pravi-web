import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { thamChieuToChuc } from "@/lib/duLieuCauTruc";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { absolute } from "@/lib/site";

import { AlbumCongTrinh, type AnhAlbum } from "./AlbumCongTrinh";
import { anhDau, idCua, idsCua, laySanPhamCongKhai, layPayload, ngayVN, type Ref } from "./chung";
import s from "./ho-so-cong-trinh.module.css";
import { anhBiaCongTrinh, nhanKhongGian, srcAnhAlbum, type AnhAlbumCt } from "./TrangCongTrinh";
import { VideoYoutube } from "./VideoYoutube";

/**
 * Hồ sơ công trình (01/12, Mạnh): trang của bài dự án khi công trình đã có "Hồ sơ công trình" trong CMS. Mạch đọc:
 * vị trí ngắn → tên dự án → ảnh hoàn thiện + "Thông tin dự án" (cạnh nhau trên máy tính) + nút tư vấn → yêu cầu → giải pháp
 * (kèm bản vẽ) → kết quả → hình ảnh, video → cấu hình kỹ thuật + sản phẩm → nút tư vấn → công trình tương tự.
 * Mục trống thì không hiện (không có tiêu đề rỗng). Nội dung bài cũ giữ nguyên trong CMS, không hiện ở mẫu này.
 * Bước điểm ảnh, diện tích, năm, sản phẩm đã dùng: chỉ có khi kỹ thuật đã xác minh (collection tự ẩn với khách).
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

const NHOM_ANH: { loai: string; ten: string }[] = [
  { loai: "hoan-thien", ten: "Hoàn thiện" },
  { loai: "thi-cong", ten: "Thi công" },
  { loai: "thiet-bi", ten: "Thiết bị" },
  { loai: "khac", ten: "Khác" },
];

function BangCuon({ bang, nhan }: { bang: string[][]; nhan: string }) {
  if (!bang.length) return null;
  const [dau, ...than] = bang;
  return (
    <div className={s.bangCuon} role="region" aria-label={nhan} tabIndex={0}>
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

function NutTuVan({ ten, phu }: { ten: string; phu?: boolean }) {
  // Mở hộp liên hệ chung (nút nổi): Zalo · Gọi điện · Để lại số. Tên dự án đi theo [data-tu-van-sp] vào ô "Model quan tâm".
  return (
    <button type="button" className={`${s.nutTuVan} ${phu ? s.nutTuVanPhu : ""}`} popoverTarget="hop-zalo" aria-label={`Tư vấn công trình tương tự ${ten}`}>
      Tư vấn công trình tương tự
    </button>
  );
}

export async function HoSoCongTrinh({ ct, bai, url }: { ct: CongTrinhHoSo; bai: BaiGon; url: string }) {
  const payload = await layPayload();
  const bia = anhBiaCongTrinh(ct);
  const album = (ct.album ?? [])
    .map((a) => ({ src: srcAnhAlbum(a), chuThich: a.chuThich?.trim() ?? "", loai: a.loai ?? "khac", laBia: Boolean(a.laBia) }))
    .filter((a): a is AnhAlbum & { laBia: boolean } => Boolean(a.src));
  const banVe = album.filter((a) => a.loai === "ban-ve");
  const nhomAnh = NHOM_ANH.map((n) => ({ ...n, anh: album.filter((a) => a.loai === n.loai && !(a.laBia && a.src === bia?.url)) })).filter((n) => n.anh.length);
  const video = (ct.video ?? []).filter((v) => /^[\w-]{6,20}$/.test(v.youtubeId ?? ""));
  const bang = Array.isArray(ct.moRong?.bang) ? (ct.moRong!.bang as unknown[]).filter(Array.isArray).map((h) => (h as unknown[]).map((c) => String(c ?? ""))) : [];

  // Sản phẩm: đã dùng (đã xác minh) trước, rồi sản phẩm gắn với bài; bỏ trùng.
  const idsSp = [...new Set([...idsCua(ct.sanPhamDaDung), ...idsCua(bai.sanPhamLienQuan)].map(String))];
  const sp = idsSp.length ? (await laySanPhamCongKhai({ id: { in: idsSp } }, 12)).docs : [];
  const spTheoThuTu = idsSp.map((i) => sp.find((x) => String(x.id) === i)).filter((x): x is (typeof sp)[number] => Boolean(x));
  // Họp 03/12 (Mạnh chốt): chỉ ghi "đã dùng" khi đã xác nhận. `sanPhamDaDung` chỉ còn khi công trình đã xác minh (hook beforeRead
  // xóa với khách); sản phẩm gắn với bài là thiết bị tham khảo, không khẳng định đã lắp ở công trình này.
  const idsDaDung = new Set(idsCua(ct.sanPhamDaDung).map(String));
  const nhomSp = [
    { ten: "Thiết bị đã dùng", ds: spTheoThuTu.filter((x) => idsDaDung.has(String(x.id))) },
    { ten: "Thiết bị tham khảo", ds: spTheoThuTu.filter((x) => !idsDaDung.has(String(x.id))) },
  ].filter((n) => n.ds.length);

  // Fable 02/12: "Địa điểm" và "Vị trí lắp" gần như trùng → có vị trí lắp (cụ thể hơn) thì hiện nó dưới nhãn "Địa điểm".
  const viTriLap = (ct.thongTinNhanh ?? []).find((t) => t.nhan === "Vị trí lắp")?.giaTri;
  // Kết quả chỉ một câu ngắn: đưa vào khối thông tin, không dựng mục riêng có tiêu đề cho một dòng.
  const ketQuaNgan = ct.ketQua?.length === 1 && ct.ketQua[0].doan.length <= 140 ? ct.ketQua[0].doan : null;
  const thongTin: { ten: string; gt: string }[] = [
    { ten: "Địa điểm", gt: viTriLap ?? ct.diaDiem ?? "" },
    { ten: "Không gian", gt: nhanKhongGian(ct.loaiKhongGian) ?? "" },
    ...(ct.thongTinNhanh ?? []).filter((t) => t.nhan !== "Vị trí lắp").map((t) => ({ ten: t.nhan, gt: t.giaTri })),
    { ten: "Bước điểm ảnh", gt: ct.buocDiemAnh ?? "" },
    { ten: "Diện tích màn", gt: typeof ct.dienTich === "number" ? `${dinhDangSo(ct.dienTich)} m²` : "" },
    { ten: "Năm", gt: typeof ct.nam === "number" ? String(ct.nam) : "" },
    { ten: "Hạng mục SKV thực hiện", gt: ct.vaiTro === "cung-cap" ? [ct.hangMuc, "cung cấp thiết bị cho đối tác"].filter(Boolean).join(" — ") : (ct.hangMuc ?? "") },
    { ten: "Kết quả bàn giao", gt: ketQuaNgan ?? "" },
  ].filter((x, i, ds) => x.gt.trim() && ds.findIndex((y) => y.ten === x.ten) === i);

  // Cấu hình: bỏ dòng lặp lại đúng giá trị đã có ở "Thông tin dự án" (rà trình bày 01/12).
  const daCo = new Set(thongTin.map((x) => x.gt.trim().toLowerCase()));
  const cauHinh = (ct.cauHinh ?? []).filter((c) => !daCo.has(c.thietBi.trim().toLowerCase()));
  const loaiTuVan = /đèn chiếu|đèn sân khấu/i.test(ct.ten) && !/LED/.test(ct.ten) ? "Đèn sân khấu" : "Màn hình LED";
  const tuongTu = await congTrinhTuongTu(payload, ct);

  return (
    <main className={s.trang}>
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
      <div className={s.khung} data-tu-van-loai={loaiTuVan} data-tu-van-sp={`Công trình tương tự: ${ct.ten}`}>
        <nav aria-label="Vị trí trang" className={s.viTri}>
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>
                Trang chủ
              </Link>
            </li>
            <li>
              <Link href="/cong-trinh/" prefetch={false}>
                Dự án
              </Link>
            </li>
            {/* Tên dự án đứng ngay dưới (H1): mục cuối chỉ cho trình đọc màn hình, vị trí trang nhìn thấy gọn "Trang chủ › Dự án". */}
            <li aria-current="page" className="sr-only">
              {ct.ten}
            </li>
          </ol>
        </nav>

        <header className={s.dau}>
          <h1>{ct.ten}</h1>
          {ct.moDau ? <p className={s.moDau}>{ct.moDau}</p> : null}
        </header>

        <section className={s.tongQuan} aria-labelledby="thong-tin-du-an">
          {bia ? (
            <figure className={s.bia}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình */}
              <img src={bia.url} alt={bia.alt || ct.ten} decoding="async" fetchPriority="high" />
            </figure>
          ) : null}
          <div className={s.thongTin}>
            <h2 id="thong-tin-du-an">Thông tin dự án</h2>
            <dl>
              {thongTin.map((x) => (
                <div key={x.ten}>
                  <dt>{x.ten}</dt>
                  <dd>{x.gt}</dd>
                </div>
              ))}
            </dl>
            <NutTuVan ten={ct.ten} />
          </div>
        </section>

        {ct.yeuCau?.length ? (
          <section className={s.muc} aria-labelledby="yeu-cau">
            <h2 id="yeu-cau">Yêu cầu của công trình</h2>
            <div className={s.chu}>
              {ct.yeuCau.map((d, i) => (
                <p key={i}>{d.doan}</p>
              ))}
            </div>
          </section>
        ) : null}

        {ct.giaiPhap?.length || banVe.length ? (
          <section className={`${s.muc} ${banVe.length ? s.giaiPhapBanVe : ""}`} aria-labelledby="giai-phap">
            <h2 id="giai-phap">Giải pháp SKV triển khai</h2>
            {/* Có bản vẽ: chữ trái, bản vẽ phải trên máy tính (Fable 02/12: nửa phải bỏ trống); điện thoại mỗi bản vẽ một hàng. */}
            <div className={s.chu}>
              {(ct.giaiPhap ?? []).map((d, i) => (
                <p key={i}>{d.doan}</p>
              ))}
            </div>
            {banVe.length ? <AlbumCongTrinh anh={banVe} nhom="Bản vẽ" cot={2} /> : null}
          </section>
        ) : null}

        {ct.ketQua?.length && !ketQuaNgan ? (
          <section className={s.muc} aria-labelledby="ket-qua">
            <h2 id="ket-qua">Kết quả bàn giao</h2>
            <div className={s.chu}>
              {ct.ketQua.map((d, i) => (
                <p key={i}>{d.doan}</p>
              ))}
            </div>
          </section>
        ) : null}

        {nhomAnh.length || video.length ? (
          <section className={s.muc} aria-labelledby="hinh-anh">
            <h2 id="hinh-anh">{video.length && nhomAnh.length ? "Hình ảnh và video" : video.length ? "Video" : "Hình ảnh"}</h2>
            {video.length ? (
              <div className={`${s.dsVideo} ${video.length === 1 ? s.motVideo : ""}`}>
                {video.map((v) => (
                  <VideoYoutube key={v.youtubeId} id={v.youtubeId} moTa={v.moTa?.trim() || `Video công trình ${ct.ten}`} />
                ))}
              </div>
            ) : null}
            {nhomAnh.map((n) => (
              <div key={n.loai} className={s.nhomAnh}>
                {nhomAnh.length > 1 ? <h3>{n.ten}</h3> : null}
                <AlbumCongTrinh anh={n.anh} nhom={`Ảnh ${n.ten.toLowerCase()}`} />
              </div>
            ))}
          </section>
        ) : null}

        {cauHinh.length || spTheoThuTu.length || bang.length ? (
          <section className={s.muc} aria-labelledby="cau-hinh">
            <h2 id="cau-hinh">Cấu hình kỹ thuật</h2>
            {cauHinh.length ? (
              <dl className={s.dsNhan}>
                {cauHinh.map((c, i) => (
                  <div key={i}>
                    <dt>{c.hangMuc}</dt>
                    <dd>{c.thietBi}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {nhomSp.map((n) => (
              <div key={n.ten}>
                <h3 className={s.tieuDePhu}>{n.ten}</h3>
                <ul className={s.dsSp}>
                  {n.ds.map((x) => {
                    const a = anhDau(x.anh);
                    const th = x.thuongHieu && typeof x.thuongHieu === "object" ? (x.thuongHieu as { ten?: string; slug?: string }) : null;
                    return (
                      <li key={x.id}>
                        <a href={duongDanChuan(x.slug)}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh sản phẩm */}
                          <span className={s.dsSpAnh}>{a?.url ? <img src={a.url} alt="" loading="lazy" decoding="async" /> : null}</span>
                          <span>
                            <b>{x.ten}</b>
                            {th && th.slug !== "chua-ro-hang" && th.ten ? <span className={s.dsSpHang}>{th.ten}</span> : null}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {bang.length ? (
              <details className={s.moRong}>
                <summary>{ct.moRong?.tieuDe?.trim() || "Bảng tham khảo"}</summary>
                <p className={s.goiY}>Vuốt ngang trong bảng để xem đủ các cột.</p>
                <BangCuon nhan={ct.moRong?.tieuDe?.trim() || "Bảng tham khảo"} bang={bang} />
              </details>
            ) : null}
          </section>
        ) : null}

        <section className={s.ketThuc} aria-labelledby="tu-van">
          <div>
            <h2 id="tu-van">Cần làm công trình tương tự?</h2>
            <p>Gửi kích thước, ảnh hiện trạng hoặc yêu cầu sử dụng, kỹ thuật SKV tư vấn cấu hình phù hợp.</p>
          </div>
          <NutTuVan ten={ct.ten} />
        </section>
      </div>

      {tuongTu.length ? (
        <section className={s.tuongTu} aria-labelledby="cong-trinh-tuong-tu">
          <div className={s.khung}>
            <h2 id="cong-trinh-tuong-tu">Công trình tương tự</h2>
            <ul>
              {tuongTu.map((x) => (
                <li key={x.id}>
                  <a href={x.dich}>
                    <span className={s.tuongTuAnh}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh công trình */}
                      {x.anh ? <img src={x.anh} alt="" loading="lazy" decoding="async" /> : null}
                    </span>
                    <b>{x.ten}</b>
                    <span className={s.tuongTuPhu}>{x.phu}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      {bai.ngayDang ? (
        <p className={`${s.khung} ${s.ngay}`}>
          Đăng ngày <time dateTime={bai.ngayDang}>{ngayVN(bai.ngayDang)}</time>
        </p>
      ) : null}
    </main>
  );
}

/** Dòng phụ của thẻ công trình: không gian (hoặc "Cung cấp thiết bị") · địa điểm. */
export const dongPhuCongTrinh = (c: { vaiTro?: string | null; loaiKhongGian?: string | null; diaDiem?: string | null; buocDiemAnh?: string | null }, boKhongGian = false) =>
  [c.vaiTro === "cung-cap" ? "Cung cấp thiết bị" : boKhongGian ? null : nhanKhongGian(c.loaiKhongGian), c.diaDiem, c.buocDiemAnh].filter(Boolean).join(" · ");

/**
 * 3 công trình tương tự: cùng không gian (3 điểm), cùng bước điểm ảnh trong "Màn hình" (2), chung mã thiết bị trong cấu hình
 * (1), cùng vai trò (1); hoà điểm thì mới hơn trước. Chỉ công trình có bài đang xuất bản.
 */
async function congTrinhTuongTu(payload: Awaited<ReturnType<typeof layPayload>>, ct: CongTrinhHoSo) {
  const r = await payload.find({
    collection: "cong-trinh",
    where: { id: { not_equals: ct.id } },
    pagination: false,
    depth: 1,
    sort: ["-ngay", "-id"],
    overrideAccess: false,
    select: { ten: true, diaDiem: true, loaiKhongGian: true, vaiTro: true, thongTinNhanh: true, cauHinh: true, album: true, anh: true, anhDaiDien: true, baiViet: true, buocDiemAnh: true, xacMinh: true },
  });
  const buoc = (c: { thongTinNhanh?: { nhan: string; giaTri: string }[] | null }) =>
    (c.thongTinNhanh ?? []).find((t) => t.nhan === "Màn hình")?.giaTri.match(/P\s?(\d+(?:\.\d+)?)/i)?.[1] ?? null;
  const ma = (c: { cauHinh?: { thietBi: string }[] | null }) => new Set((c.cauHinh ?? []).flatMap((x) => x.thietBi.match(/\b[A-Z]{1,4}\d{2,5}[A-Z0-9-]*\b/g) ?? []));
  const b0 = buoc(ct);
  const m0 = ma(ct);
  const ds = (r.docs as unknown as (CongTrinhHoSo & { baiViet?: unknown })[])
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
    .slice(0, 6);
  const idsBai = ds.map((x) => idCua(x.c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const bai = idsBai.length
    ? ((await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } })).docs as unknown as {
        id: number | string;
        slug: string;
      }[])
    : [];
  return ds
    .map(({ c }) => {
      const b = bai.find((x) => String(x.id) === String(idCua(c.baiViet as never)));
      return b ? { id: c.id, ten: c.ten, dich: duongDanChuan(b.slug), anh: anhBiaCongTrinh(c)?.url ?? null, phu: dongPhuCongTrinh(c) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .slice(0, 3);
}
