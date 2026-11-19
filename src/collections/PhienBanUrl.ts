import type { GlobalConfig } from "payload";

/**
 * Số phiên bản bảng URL (T018) — tăng sau mỗi giao dịch đổi URL. Proxy so số này để biết khi nào nạp lại bản chụp.
 * Làm dạng global (một hàng duy nhất). Chỉ hệ thống ghi.
 */
export const PhienBanUrl: GlobalConfig = {
  slug: "phien-ban-url",
  label: "Phiên bản bảng URL",
  admin: { group: "Hệ thống" },
  access: { read: () => true, update: () => false },
  fields: [{ name: "so", label: "Số phiên bản", type: "number", defaultValue: 0, required: true }],
};
