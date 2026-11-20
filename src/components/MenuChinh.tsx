import type { MucHienThi } from "@/lib/dieuHuong";

import { MenuDong } from "./MenuDong";
import s from "./MenuChinh.module.css";

/**
 * Menu chính của trang con (T099, FR-017). Không cần JavaScript: menu con và menu điện thoại là `<details>`.
 * Máy tính (≥ 1100 px): hàng ngang, mục có menu con mở danh sách thả xuống. Nhỏ hơn: nút "Menu" mở bảng đầy đủ.
 * MenuDong (client) chỉ thêm: đóng khi bấm ra ngoài / Esc, mở một menu con mỗi lúc, đánh dấu trang hiện tại.
 */
export function MenuChinh({ muc }: { muc: MucHienThi[] }) {
  if (!muc.length) return null;
  return (
    <>
      <nav className={s.ngang} aria-label="Menu chính" data-menu>
        <ul className={s.hang}>
          {muc.map((m) =>
            m.con.length ? (
              <li key={m.nhan} className={s.coCon}>
                <details className={s.tha}>
                  <summary className={s.muc}>
                    {m.nhan}
                    <svg className={s.mui} viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2.5 4.5 6 8l3.5-3.5" />
                    </svg>
                  </summary>
                  <ul className={s.bang}>
                    {m.href ? (
                      <li>
                        <a href={m.href} className={s.lkCon}>
                          Tất cả {m.nhan.toLowerCase()}
                        </a>
                      </li>
                    ) : null}
                    {m.con.map((c) => (
                      <li key={c.href}>
                        <a href={c.href} className={s.lkCon}>
                          {c.nhan}
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ) : (
              <li key={m.nhan}>
                <a href={m.href!} className={s.muc}>
                  {m.nhan}
                </a>
              </li>
            ),
          )}
        </ul>
      </nav>

      <details className={s.diDong} data-menu>
        <summary className={s.nutMenu}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 6h14M3 10h14M3 14h14" />
          </svg>
          Menu
        </summary>
        <nav className={s.tamDiDong} aria-label="Menu chính">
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
                    {m.con.map((c) => (
                      <li key={c.href}>
                        <a href={c.href} className={s.lkConDiDong}>
                          {c.nhan}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>
      </details>
      <MenuDong />
    </>
  );
}
