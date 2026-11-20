import type { Payload, PayloadRequest } from "payload";

/**
 * T072 — "Đề nghị gỡ đang chờ" trên bảng điều khiển quản trị (beforeDashboard, server component).
 * Biên tập viên đề nghị gỡ bằng nhóm trường "Đề nghị gỡ trang" trong từng trang (lý do + trang thay thế gợi ý); trang vẫn mở.
 * Quản trị viên duyệt: mở trang → chọn "Cách gỡ" (gộp 301 + trang đích, hoặc gỡ hẳn 410) → đưa vào thùng rác; hook vòng đời
 * URL làm phần còn lại và ghi nhật ký. Từ chối: xóa trống ô Lý do. Đọc với quyền của người đang đăng nhập.
 */
const BO: { slug: "san-pham" | "nhom-san-pham" | "bai-viet" | "chuyen-muc" | "trang" | "cong-trinh"; ten: string; tieuDe: string }[] = [
  { slug: "san-pham", ten: "Sản phẩm", tieuDe: "ten" },
  { slug: "nhom-san-pham", ten: "Nhóm sản phẩm", tieuDe: "ten" },
  { slug: "bai-viet", ten: "Bài viết", tieuDe: "tieuDe" },
  { slug: "chuyen-muc", ten: "Chuyên mục", tieuDe: "ten" },
  { slug: "trang", ten: "Trang", tieuDe: "tieuDe" },
  { slug: "cong-trinh", ten: "Công trình", tieuDe: "ten" },
];

type DeNghi = { bo: string; tenBo: string; id: number; ten: string; slug: string; lyDo: string; goiY?: string | null; thoiDiem?: string | null };

export async function DuyetGo({ payload, user }: { payload: Payload; user?: PayloadRequest["user"] }) {
  if (!user) return null;
  const quanTri = (user as { vaiTro?: string }).vaiTro === "quan-tri";
  const ds: DeNghi[] = [];
  for (const b of BO) {
    const r = await payload.find({
      collection: b.slug,
      where: { "deNghiGo.lyDo": { exists: true } } as never,
      limit: 50,
      depth: 0,
      overrideAccess: false,
      user,
      select: { [b.tieuDe]: true, slug: true, deNghiGo: true } as never,
    });
    for (const d of r.docs as unknown as (Record<string, unknown> & { id: number; slug: string; deNghiGo?: { lyDo?: string | null; dichGoiY?: string | null; thoiDiem?: string | null } })[]) {
      const lyDo = d.deNghiGo?.lyDo?.trim();
      if (!lyDo) continue;
      ds.push({ bo: b.slug, tenBo: b.ten, id: d.id, ten: String(d[b.tieuDe] ?? d.slug), slug: d.slug, lyDo, goiY: d.deNghiGo?.dichGoiY, thoiDiem: d.deNghiGo?.thoiDiem });
    }
  }
  return (
    <section aria-labelledby="de-nghi-go" style={{ marginBottom: 32, padding: 16, border: "1px solid var(--theme-elevation-150)", borderRadius: 4 }}>
      <h2 id="de-nghi-go" style={{ margin: "0 0 8px", fontSize: 18 }}>
        Đề nghị gỡ đang chờ ({ds.length})
      </h2>
      <p style={{ margin: "0 0 12px", color: "var(--theme-elevation-600)" }}>
        {quanTri
          ? "Duyệt: mở trang, chọn Cách gỡ (gộp vào trang tương đương, hoặc gỡ hẳn khi không có trang thay thế) rồi đưa vào thùng rác. Từ chối: xóa trống ô Lý do."
          : "Trang đề nghị gỡ vẫn mở cho tới khi quản trị viên duyệt."}
      </p>
      {ds.length ? (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["Trang", "Loại", "Lý do", "Trang thay thế gợi ý", "Ngày đề nghị"].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "6px 8px", borderBottom: "1px solid var(--theme-elevation-150)" }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ds.map((d) => (
              <tr key={`${d.bo}-${d.id}`}>
                <td style={{ padding: "6px 8px" }}>
                  <a href={`/admin/collections/${d.bo}/${d.id}`}>{d.ten}</a>
                  <div style={{ fontSize: 12, color: "var(--theme-elevation-500)" }}>/{d.slug}/</div>
                </td>
                <td style={{ padding: "6px 8px" }}>{d.tenBo}</td>
                <td style={{ padding: "6px 8px" }}>{d.lyDo}</td>
                <td style={{ padding: "6px 8px" }}>{d.goiY || "—"}</td>
                <td style={{ padding: "6px 8px" }}>{d.thoiDiem ? new Date(d.thoiDiem).toLocaleDateString("vi-VN") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p style={{ margin: 0 }}>Không có đề nghị nào.</p>
      )}
    </section>
  );
}
