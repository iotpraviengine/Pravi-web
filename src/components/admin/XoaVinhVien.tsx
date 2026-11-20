"use client";

import { useAuth, useDocumentInfo, useFormFields } from "@payloadcms/ui";
import { useState } from "react";

/**
 * T073 — nút "Xóa vĩnh viễn" trong trang của mục đang ở thùng rác (chỉ quản trị viên). Hai bước: bấm nút → gõ lại đường dẫn
 * (hoặc tên) → xác nhận. Máy chủ kiểm lại quyền, thùng rác, chữ xác nhận, tham chiếu và ghi nhật ký (POST /api/xoa-vinh-vien).
 */
export function XoaVinhVien() {
  const { user } = useAuth<{ vaiTro?: string }>();
  const { id, collectionSlug } = useDocumentInfo();
  const slug = useFormFields(([f]) => f.slug?.value as string | undefined);
  const ten = useFormFields(([f]) => (f.ten?.value ?? f.tieuDe?.value) as string | undefined);
  const deletedAt = useFormFields(([f]) => f.deletedAt?.value);
  const [buoc, setBuoc] = useState<0 | 1>(0);
  const [go, setGo] = useState("");
  const [loi, setLoi] = useState("");
  const [dang, setDang] = useState(false);
  if (user?.vaiTro !== "quan-tri" || !id || !collectionSlug) return null;
  const can = String(slug ?? ten ?? "").trim();
  void deletedAt;

  async function xoa() {
    setDang(true);
    setLoi("");
    try {
      const r = await fetch("/api/xoa-vinh-vien", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ bo: collectionSlug, id, xacNhan: go }) });
      const j = (await r.json()) as { ok: boolean; loi?: string };
      if (r.ok && j.ok) window.location.assign(`/admin/collections/${collectionSlug}/trash`);
      else setLoi(j.loi ?? "Chưa xóa được.");
    } catch {
      setLoi("Mất kết nối, chưa xóa.");
    } finally {
      setDang(false);
    }
  }

  return (
    <div style={{ marginTop: 16, padding: 12, border: "1px solid var(--theme-error-500)", borderRadius: 4 }}>
      <p style={{ margin: "0 0 8px", fontWeight: 600 }}>Xóa vĩnh viễn</p>
      <p style={{ margin: "0 0 8px", fontSize: 13 }}>Không khôi phục được. Bị chặn nếu còn nội dung khác liên kết tới mục này.</p>
      {buoc === 0 ? (
        <button type="button" className="btn btn--style-secondary btn--size-small" onClick={() => setBuoc(1)}>
          Xóa vĩnh viễn…
        </button>
      ) : (
        <>
          <label htmlFor="xac-nhan-xoa" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
            Gõ lại <b>{can}</b> để xác nhận
          </label>
          <input id="xac-nhan-xoa" className="input" value={go} onChange={(e) => setGo(e.target.value)} autoComplete="off" style={{ width: "100%", marginBottom: 8 }} />
          <button type="button" className="btn btn--style-primary btn--size-small" disabled={dang || go.trim() !== can} onClick={xoa}>
            {dang ? "Đang xóa…" : "Xóa vĩnh viễn"}
          </button>{" "}
          <button type="button" className="btn btn--style-secondary btn--size-small" onClick={() => (setBuoc(0), setGo(""), setLoi(""))}>
            Hủy
          </button>
        </>
      )}
      {loi ? (
        <p role="alert" style={{ margin: "8px 0 0", color: "var(--theme-error-500)", fontSize: 13 }}>
          {loi}
        </p>
      ) : null}
    </div>
  );
}
