import { dayTrang } from "@/lib/phanTrang";

/**
 * Phân trang đúng markup mẫu g2-san-pham.html: `nav.trang-so > a[aria-current] …  a.sau "Sau →"`. Liên kết thường (chạy khi tắt
 * JavaScript). Danh sách dài thì rút gọn bằng dayTrang (1 … 41 42 43); thêm "← Trước" (mẫu chỉ có hai trang nên không có).
 */
export function PhanTrangG2({ trang, soTrang, lienKet, nhan = "Phân trang sản phẩm" }: { trang: number; soTrang: number; lienKet: (k: number) => string; nhan?: string }) {
  if (soTrang <= 1) return <nav className="trang-so" aria-label={nhan} />;
  return (
    <nav className="trang-so" aria-label={nhan}>
      {trang > 1 ? (
        <a className="sau truoc" href={lienKet(trang - 1)} rel="prev">
          ← Trước
        </a>
      ) : null}
      {dayTrang(trang, soTrang).map((k, i) =>
        k === null ? (
          <span key={`c${i}`} className="cach" aria-hidden="true">
            …
          </span>
        ) : (
          <a key={k} href={lienKet(k)} aria-current={k === trang ? "page" : undefined} aria-label={`Trang ${k}`}>
            {k}
          </a>
        ),
      )}
      {trang < soTrang ? (
        <a className="sau" href={lienKet(trang + 1)} rel="next">
          Sau →
        </a>
      ) : null}
    </nav>
  );
}
