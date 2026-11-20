import type { CollectionConfig } from "payload";

import { chiHeThong } from "../access/quyen";

/**
 * Bộ đếm giới hạn tần suất form báo giá (Codex P4-04) — dùng chung giữa các tiến trình. Chỉ hệ thống ghi/đọc bằng SQL
 * trong src/lib/gioiHanTanSuat.ts; ẩn khỏi trang quản trị, khóa mọi quyền qua API. `khoa` là IP đã băm.
 */
export const DemGui: CollectionConfig = {
  slug: "dem-gui",
  admin: { hidden: true },
  access: { read: chiHeThong, create: chiHeThong, update: chiHeThong, delete: chiHeThong },
  graphQL: false,
  fields: [
    { name: "khoa", label: "Khóa đếm (IP đã băm)", type: "text", required: true, index: true },
    { name: "luc", label: "Thời điểm gửi", type: "date", required: true, index: true },
  ],
};
