import { dayTrang } from "@/lib/phanTrang";
import p from "./thanh-phan-trang.module.css";

/**
 * Thanh phân trang dùng chung (08/12, Mạnh: "không thể để 1 cụm các dãy số dài ntn được để thành 1 hàng thôi").
 * Luôn một hàng: ← Trước · 1 · … · trang ±1 · … · cuối · Sau →. Khung hẹp (đo theo bề rộng thanh, không theo màn hình)
 * chỉ còn ← Trước · 20/43 · Sau →. Liên kết thường, chạy khi tắt JavaScript.
 * `dh`: gắn data-dh cho liên kết để trang tìm kiếm chuyển trang trong transition.
 */
export function ThanhPhanTrang({
  trang,
  soTrang,
  lienKet,
  nhan = "Phân trang",
  dh = false,
}: {
  trang: number;
  soTrang: number;
  lienKet: (k: number) => string;
  nhan?: string;
  dh?: boolean;
}) {
  if (soTrang <= 1) return null;
  const d = dh ? { "data-dh": "" } : {};
  const day = dayTrang(trang, soTrang);
  // Bề rộng ước tính (ô 44px, "…" 20px, nút chữ ~90px, khe 4/8px). Dãy ngắn vừa khung 320px thì không bao giờ rút gọn.
  const uoc = day.reduce<number>((t, k) => t + (k === null ? 20 : 44) + 4, 0) + (trang > 1 ? 98 : 0) + (trang < soTrang ? 98 : 0);
  return (
    <nav className={uoc <= 320 ? `${p.khung} ${p.vua}` : p.khung} aria-label={nhan}>
      <div className={p.hang}>
        {trang > 1 ? (
          <a href={lienKet(trang - 1)} rel="prev" className={p.nut} {...d}>
            <span aria-hidden="true">←</span> Trước
          </a>
        ) : null}
        <ol className={p.so}>
          {day.map((k, i) =>
            k === null ? (
              <li key={`c${i}`} className={p.cach} aria-hidden="true">
                …
              </li>
            ) : (
              <li key={k}>
                {k === trang ? (
                  <span className={p.o} aria-current="page">
                    {k}
                  </span>
                ) : (
                  <a href={lienKet(k)} className={p.o} aria-label={`Trang ${k}`} {...d}>
                    {k}
                  </a>
                )}
              </li>
            ),
          )}
        </ol>
        <span className={p.gon} aria-current="page">
          <span className="sr-only">Trang </span>
          {trang}
          <span aria-hidden="true">/</span>
          <span className="sr-only"> trên </span>
          {soTrang}
        </span>
        {trang < soTrang ? (
          <a href={lienKet(trang + 1)} rel="next" className={p.nut} {...d}>
            Sau <span aria-hidden="true">→</span>
          </a>
        ) : null}
      </div>
    </nav>
  );
}
