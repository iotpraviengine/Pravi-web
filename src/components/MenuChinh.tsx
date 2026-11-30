import Link from "next/link";

import { ANH_NHOM } from "@/lib/anhNhom";
import { chuCau } from "@/lib/chuCau";
import type { MucCon, MucHienThi } from "@/lib/dieuHuong";
import { ANH_DOI_NGU, MO_TA_MUC } from "@/lib/noi-dung-ve-skv";

import { MenuDong } from "./MenuDong";
import s from "./MenuChinh.module.css";

/** Ô tìm kiếm đầu trang (FR-018): form GET tới /tim-kiem/, chạy khi tắt JavaScript. */
export function OTimKiem({ id, nhan = "Tìm trên website" }: { id: string; nhan?: string }) {
  return (
    <form className={s.tim} action="/tim-kiem/" method="get" role="search" aria-label={nhan}>
      <label className="sr-only" htmlFor={id}>
        Tìm sản phẩm, bài viết
      </label>
      <input className={s.oTim} id={id} name="q" type="search" placeholder="Tìm sản phẩm, bài viết… (ví dụ: H2)" autoComplete="off" />
      <button className={s.nutTim} type="submit" aria-label="Tìm">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m13 13 4 4" />
        </svg>
      </button>
    </form>
  );
}

/* ---------- dữ liệu trình bày ---------- */

/** Logo hãng (bản chữ sáng cho nền tối, như ô hãng ở trang Thương hiệu). Hãng chưa có logo thì hiện tên. */
const LOGO: Record<string, string> = {
  novastar: "novastar",
  "g-energy": "g-energy",
  pixelhue: "pixelhue",
  "boe-mled": "boe",
  ledman: "ledman",
  djpower: "djpower",
  muxwave: "muxwave",
  gloshine: "gloshine",
  "yellow-river": "yellow-river",
  magnimage: "magnimage",
  filmbase: "filmbase",
};
const slugCua = (href: string) => href.replace(/^\/|\/$/g, "");
/**
 * Ảnh nhỏ cho menu (rà 28/11, phiếu 07): logo và ảnh nhóm bản gốc 1000–2600 px (~700 KB mỗi lần mở bảng Sản phẩm) cho ô
 * 60–76 px → bản webp ≤ 280×64 (logo) và ≤ 240×180 (ảnh nhóm) trong public/images/menu/, tổng ~110 KB. Tạo lại bằng
 * scripts/anh-menu.mjs khi đổi ảnh gốc.
 */
const ANH_MENU = new Set(["man-hinh-led", "bo-xu-ly-hinh-anh-va-dieu-khien", "phu-kien-man-led", "den-san-khau", "thiet-bi-hieu-ung-san-khau", "thiet-bi-phu-tro"]);

/** Giải pháp nhóm theo bối cảnh sử dụng (theo tên mục). Mục không khớp vào "Ứng dụng khác". */
const BOI_CANH: { ten: string; khop: RegExp }[] = [
  { ten: "Hội nghị, giáo dục", khop: /hội trường|phòng họp|trường học|hội nghị|giáo dục/i },
  { ten: "Sân khấu, sự kiện", khop: /sân khấu|sự kiện|biểu diễn|concert/i },
  { ten: "Quảng cáo, giải trí", khop: /quảng cáo|karaoke|bar|ktv|nhà hàng|showroom|bán lẻ/i },
];
function nhomBoiCanh(ds: MucCon[]) {
  const ra = BOI_CANH.map((b) => ({ ten: b.ten, ds: ds.filter((c) => b.khop.test(c.nhan)) }));
  const da = new Set(ra.flatMap((g) => g.ds.map((c) => c.href)));
  const khac = ds.filter((c) => !da.has(c.href));
  return [...ra, { ten: "Ứng dụng khác", ds: khac }].filter((g) => g.ds.length);
}

type Kieu = "san-pham" | "thuong-hieu" | "giai-phap" | "gioi-thieu" | "danh-sach";
/** Tài nguyên và Về SKV (23/11): bảng có mô tả một dòng cho mỗi mục; Về SKV thêm ảnh thật của đội ngũ. */
const MUC_GIOI_THIEU = new Set(["/tai-nguyen/", "/ve-skv-lighting/"]);
const kieuCua = (m: MucHienThi): Kieu =>
  m.href === "/san-pham/" || m.con.some((c) => c.con.length)
    ? "san-pham"
    : m.href === "/thuong-hieu/"
      ? "thuong-hieu"
      : m.href === "/giai-phap/" && m.con.length > 3
        ? "giai-phap"
        : m.href && MUC_GIOI_THIEU.has(m.href)
          ? "gioi-thieu"
          : "danh-sach";

function LuoiLogo({ ds, cls }: { ds: MucCon[]; cls: string }) {
  return (
    <ul className={cls}>
      {ds.map((c) => {
        const logo = LOGO[slugCua(c.href)];
        return (
          <li key={c.href}>
            <a href={c.href} className={s.oHang} aria-label={c.nhan} title={c.nhan}>
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/
                <img src={`/images/menu/logo/${logo}.webp`} alt="" loading="lazy" decoding="async" />
              ) : (
                <span className={s.tenHang}>{c.nhan}</span>
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Cột "Thương hiệu" ở mép trái bảng Sản phẩm (người dùng 25/11, theo kiểu menu Nam Long AV): lưới logo hãng hai cột.
 * Mạnh 30/11: bỏ liên kết "Tất cả thương hiệu →" cuối cột; chính tiêu đề "Thương hiệu" là liên kết tới trang tổng /thuong-hieu/
 * (vùng bấm cao 44px, hover/focus đổi màu + gạch chân, mũi tên nhỏ để điện thoại cũng thấy là bấm được). Mục Thương hiệu vẫn
 * nằm trong global Điều hướng (breadcrumb trang hãng, trang tổng mục dựa vào nó) — chỉ không còn là mục riêng trên thanh menu.
 */
function CotHang({ hang }: { hang: MucHienThi }) {
  return (
    <div className={s.cotHang}>
      {hang.href ? (
        <a href={hang.href} className={s.tieuDeHang}>
          {hang.nhan}
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h9.5M8.5 4 12.5 8l-4 4" />
          </svg>
        </a>
      ) : (
        <p className={s.tieuDeNhom}>{hang.nhan}</p>
      )}
      <LuoiLogo ds={hang.con} cls={s.luoiHangCot} />
    </div>
  );
}

/** Nội dung bảng xổ (dùng chung máy tính và ngăn kéo điện thoại; `diDong` bỏ ảnh nhỏ, bố cục đổi bằng CSS). */
function NoiDung({ m, diDong = false, hang }: { m: MucHienThi; diDong?: boolean; hang?: MucHienThi }) {
  const kieu = kieuCua(m);
  if (kieu === "san-pham")
    return (
      <div className={hang ? s.spVaHang : undefined}>
        {hang ? <CotHang hang={hang} /> : null}
        <ul className={s.luoiSp}>
          {m.con.map((c) => {
            const a = ANH_NHOM[slugCua(c.href)];
            return (
              <li key={c.href} className={s.nhomSp}>
                <a href={c.href} className={s.dauNhomSp}>
                  {!diDong ? (
                    <span className={`${s.thuNho} ${a?.kieu === "vat" ? s.thuNhoVat : ""}`} aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/ */}
                      {a ? <img src={ANH_MENU.has(slugCua(c.href)) ? `/images/menu/nhom/${slugCua(c.href)}.webp` : a.src} alt="" width={a.w} height={a.h} loading="lazy" decoding="async" style={a.viTri ? { objectPosition: a.viTri } : undefined} /> : null}
                    </span>
                  ) : null}
                  <span>{c.nhan}</span>
                </a>
                {c.con.length ? (
                  <ul className={s.dsCap3}>
                    {c.con.map((x) => (
                      <li key={x.href}>
                        <a href={x.href} className={s.lkCap3}>
                          {chuCau(x.nhan)}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    );

  if (kieu === "thuong-hieu") return <LuoiLogo ds={m.con} cls={s.luoiHang} />;

  if (kieu === "giai-phap")
    return (
      <>
        <div className={s.luoiGp}>
          {nhomBoiCanh(m.con).map((g) => (
            <div key={g.ten} className={s.nhomGp}>
              <p className={s.tieuDeNhom}>{g.ten}</p>
              <ul>
                {g.ds.map((c) => (
                  <li key={c.href}>
                    <a href={c.href} className={s.lkCon}>
                      {c.nhan}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </>
    );

  if (kieu === "gioi-thieu") {
    const coAnh = !diDong && m.href === "/ve-skv-lighting/";
    return (
      <div className={`${s.gioiThieu} ${coAnh ? s.gioiThieuAnh : ""}`}>
        <div className={s.gtCot}>
          <ul className={s.danhSach}>
            {m.con.map((c) => (
              <li key={c.href}>
                <a href={c.href} className={s.lkMoTa}>
                  <span className={s.lkMoTaTen}>{c.nhan}</span>
                  {MO_TA_MUC[c.href] ? <span className={s.lkMoTaVan}>{MO_TA_MUC[c.href]}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        </div>
        {coAnh ? (
          <figure className={s.gtAnh}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/ */}
            <img src={ANH_DOI_NGU.src} width={ANH_DOI_NGU.w} height={ANH_DOI_NGU.h} alt={ANH_DOI_NGU.alt} loading="lazy" decoding="async" />
            <figcaption>Tập thể SKV Lighting</figcaption>
          </figure>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <ul className={s.danhSach}>
        {m.con.map((c) => (
          <li key={c.href}>
            <a href={c.href} className={s.lkCon}>
              {c.nhan}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

const BANG: Record<Kieu, string> = { "san-pham": s.bangSp, "thuong-hieu": s.bangHang, "giai-phap": s.bangGp, "gioi-thieu": s.bangGt, "danh-sach": s.bangNho };

/**
 * Menu chính trang con (T099, T104 — FR-017, FR-018), thiết kế lại 23/11 đồng bộ trang danh mục /san-pham/.
 * Không cần JavaScript: bảng xổ và ngăn kéo điện thoại là `<details>`. Máy tính (≥ 1100 px) mỗi mục có bố cục theo nội
 * dung: Sản phẩm rộng bằng khung nội dung (cột logo hãng bên trái + 6 nhóm, ảnh nhỏ như trang danh mục), Giải pháp chia theo
 * bối cảnh dùng, mục còn lại danh sách gọn. Điện thoại: ngăn kéo, mỗi mục có con là một nhóm mở rộng.
 * Mục có trang riêng (23/11): bấm tên là tới trang tổng của mục; mũi tên bên cạnh (hoặc rê chuột) mở bảng xổ, nên bảng
 * không còn nút "Xem tất cả".
 * MenuDong (client) thêm: rê chuột mở/đóng có trễ, một bảng mở mỗi lúc, Esc, bấm ra ngoài, phím mũi tên, trang đang xem.
 */
export function MenuChinh({ muc, phu = [] }: { muc: MucHienThi[]; phu?: MucHienThi[] }) {
  if (!muc.length) return null;
  // 25/11: Thương hiệu gộp vào bảng Sản phẩm (cột logo bên trái); chỉ gộp khi có mục Sản phẩm để nhận.
  const hang = muc.some((m) => kieuCua(m) === "san-pham") ? muc.find((m) => kieuCua(m) === "thuong-hieu" && m.con.length) : undefined;
  const hien = hang ? muc.filter((m) => m !== hang) : muc;
  return (
    <>
      <nav className={s.ngang} aria-label="Menu chính" data-menu>
        <ul className={s.hang}>
          {hien.map((m) => {
            if (!m.con.length)
              return (
                <li key={m.nhan}>
                  <a href={m.href!} className={s.muc}>
                    {m.nhan}
                  </a>
                </li>
              );
            const kieu = kieuCua(m);
            return (
              <li key={m.nhan} className={`${s.coCon} ${kieu === "san-pham" ? s.coConRong : ""}`} data-tha>
                {m.href ? (
                  <a href={m.href} className={`${s.muc} ${s.mucTen}`} data-ten-muc>
                    {m.nhan}
                  </a>
                ) : null}
                <details className={s.tha} data-goc={m.href ?? undefined}>
                  <summary className={`${s.muc} ${m.href ? s.mucMui : ""}`}>
                    {m.href ? <span className="sr-only">Mở danh sách {m.nhan}</span> : m.nhan}
                    <svg className={s.mui} viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2.5 4.5 6 8l3.5-3.5" />
                    </svg>
                  </summary>
                  <div className={`${s.bang} ${BANG[kieu]}`}>
                    <NoiDung m={m} hang={kieu === "san-pham" ? hang : undefined} />
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </nav>

      <details className={s.diDong} data-menu>
        <summary className={s.nutMenu}>
          <svg className={s.bieuMo} viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 6h14M3 10h14M3 14h14" />
          </svg>
          <svg className={s.bieuDong} viewBox="0 0 20 20" aria-hidden="true">
            <path d="m5 5 10 10M15 5 5 15" />
          </svg>
          Menu
        </summary>
        <div className={s.tamDiDong}>
          <OTimKiem id="tim-di-dong" />
          <nav aria-label="Menu chính">
            <ul className={s.dsDiDong}>
              {hien.map((m) => (
                <li key={m.nhan} className={m.con.length && m.href ? s.coConDiDong : undefined}>
                  {m.con.length && m.href ? (
                    <a href={m.href} className={s.lkDiDong}>
                      {m.nhan}
                    </a>
                  ) : null}
                  {m.con.length ? (
                    <details className={s.nhomDiDong}>
                      <summary className={`${s.lkDiDong} ${m.href ? s.muiDiDong : ""}`}>
                        {m.href ? <span className="sr-only">Mở danh sách {m.nhan}</span> : m.nhan}
                        <svg className={s.mui} viewBox="0 0 12 12" aria-hidden="true">
                          <path d="M2.5 4.5 6 8l3.5-3.5" />
                        </svg>
                      </summary>
                      <div className={`${s.noiDungDiDong} ${BANG[kieuCua(m)]}`}>
                        <NoiDung m={m} diDong hang={kieuCua(m) === "san-pham" ? hang : undefined} />
                      </div>
                    </details>
                  ) : m.href ? (
                    <a href={m.href} className={s.lkDiDong}>
                      {m.nhan}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </nav>
          {/* Fable F-01: mục chỉ ở chân trang (phương án B) vẫn có lối vào trên điện thoại, kèm nút báo giá. */}
          {phu.some((m) => m.href) ? (
            <nav aria-label="Trang khác" className={s.phuDiDong}>
              {phu.map((m) =>
                m.href ? (
                  <a key={m.href} href={m.href} className={s.lkPhu}>
                    {m.nhan}
                  </a>
                ) : null,
              )}
            </nav>
          ) : null}
        </div>
      </details>
      <MenuDong />
    </>
  );
}
