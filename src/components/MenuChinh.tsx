import Link from "next/link";

import type { MucHienThi } from "@/lib/dieuHuong";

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

/**
 * Menu chính trang con (T099, T104 — FR-017, FR-018). Không cần JavaScript: menu con và menu điện thoại là `<details>`.
 * Máy tính (≥ 1100 px): hàng menu riêng dưới hàng logo/tìm kiếm; mục có cấp 3 (Sản phẩm: nhóm lớn → nhóm nhỏ) mở bảng
 * nhiều cột. Nhỏ hơn: nút "Menu" mở bảng đầy đủ kèm ô tìm kiếm. MenuDong (client) chỉ thêm: đóng khi bấm ra ngoài / Esc,
 * mở một menu con mỗi lúc, đánh dấu trang hiện tại.
 */
export function MenuChinh({ muc, phu = [] }: { muc: MucHienThi[]; phu?: MucHienThi[] }) {
  if (!muc.length) return null;
  return (
    <>
      <nav className={s.ngang} aria-label="Menu chính" data-menu>
        <ul className={s.hang}>
          {muc.map((m) => {
            if (!m.con.length)
              return (
                <li key={m.nhan}>
                  <a href={m.href!} className={s.muc}>
                    {m.nhan}
                  </a>
                </li>
              );
            // Cấp 3 (Sản phẩm) hoặc danh sách dài (Thương hiệu: 17 hãng) → bảng rộng nhiều cột, không tràn đáy màn hình (S-05).
            const nhieuCot = m.con.some((c) => c.con.length) || m.con.length > 8;
            return (
              <li key={m.nhan} className={s.coCon}>
                <details className={s.tha}>
                  <summary className={s.muc}>
                    {m.nhan}
                    <svg className={s.mui} viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2.5 4.5 6 8l3.5-3.5" />
                    </svg>
                  </summary>
                  <div className={`${s.bang} ${nhieuCot ? s.bangRong : ""}`}>
                    {m.href ? (
                      <a href={m.href} className={s.tatCa}>
                        Xem mục {m.nhan} →
                      </a>
                    ) : null}
                    <ul className={nhieuCot ? s.cot : s.danhSach}>
                      {m.con.map((c) => (
                        <li key={c.href}>
                          <a href={c.href} className={c.con.length ? s.lkNhom : s.lkCon}>
                            {c.nhan}
                          </a>
                          {c.con.length ? (
                            <ul className={s.cap3}>
                              {c.con.map((x) => (
                                <li key={x.href}>
                                  <a href={x.href} className={s.lkCap3}>
                                    {x.nhan}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </nav>

      <details className={s.diDong} data-menu>
        <summary className={s.nutMenu}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 6h14M3 10h14M3 14h14" />
          </svg>
          Menu
        </summary>
        <div className={s.tamDiDong}>
          <OTimKiem id="tim-di-dong" />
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
          <Link href="/bao-gia/" className={s.nutBaoGiaDiDong}>
            Nhận báo giá
          </Link>
          <nav aria-label="Menu chính">
            <ul>
              {muc.map((m) => (
                <li key={m.nhan}>
                  {m.href ? (
                    <a href={m.href} className={s.lkDiDong}>
                      {m.nhan}
                    </a>
                  ) : (
                    <span className={s.nhanDiDong}>{m.nhan}</span>
                  )}
                  {m.con.length ? (
                    <ul className={s.conDiDong}>
                      {/* Fable F-01: danh sách dài (17 hãng) chỉ hiện 8 mục đầu + "Xem tất cả" để bảng điện thoại không dài 2.000 px. */}
                      {m.con.slice(0, m.con.length > 8 && m.href ? 8 : m.con.length).map((c) => (
                        <li key={c.href}>
                          <a href={c.href} className={s.lkConDiDong}>
                            {c.nhan}
                          </a>
                        </li>
                      ))}
                      {m.con.length > 8 && m.href ? (
                        <li>
                          <a href={m.href} className={s.lkConDiDong}>
                            Xem tất cả {m.nhan.toLocaleLowerCase("vi")} →
                          </a>
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </details>
      <MenuDong />
    </>
  );
}
