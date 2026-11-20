import type { CollectionConfig } from "payload";

import { docDaXuatBan, nhanVien } from "../access/quyen";
import { truongDungChung } from "../fields/truongDungChung";
import { PHIEN_BAN_CO_URL, vongDoiUrl } from "../hooks/vongDoiUrl";

/**
 * Bộ sưu tập THỬ (cổng kỹ thuật T009, kiểm vòng đời URL ở Phase 2) — gỡ khi các bộ thật (Phase 3) có bài kiểm riêng.
 * Dùng đúng trường dùng chung, bản nháp, thùng rác và hook vòng đời URL như bộ thật.
 */
export const CongThu: CollectionConfig = {
  slug: "cong-thu",
  labels: { singular: "Trang thử", plural: "Trang thử (cổng kỹ thuật)" },
  admin: { useAsTitle: "tieuDe", group: "Hệ thống", defaultColumns: ["tieuDe", "slug", "_status"] },
  access: { read: docDaXuatBan, create: nhanVien, update: nhanVien, delete: nhanVien },
  versions: PHIEN_BAN_CO_URL,
  trash: true,
  fields: [{ name: "tieuDe", label: "Tiêu đề", type: "text", required: true }, ...truongDungChung],
  hooks: vongDoiUrl("cong-thu", "cong-thu"),
};
