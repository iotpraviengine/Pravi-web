import type { GlobalConfig } from "payload";

import { nhanVien } from "../access/quyen";
import { danhDauKhoiPhuc, ghiNguoiKhoiPhuc, ghiNguoiSua, truongNguoiSua } from "../fields/nguoiSua";
import { lamMoi, tag } from "../lib/revalidate";

/**
 * Liên hệ (T048) — data-model.md global `lien-he`. Dùng ở đầu trang, chân trang, thanh gọi/Zalo, trang liên hệ, form.
 * Giá trị mặc định lấy từ bản duyệt trang chủ (chân trang `canh-rieng.html`).
 */
export const LienHe: GlobalConfig = {
  slug: "lien-he",
  label: "Liên hệ",
  admin: { group: "Cấu hình trang" },
  access: { read: () => true, update: nhanVien, readVersions: nhanVien },
  // Hợp đồng quyền: mọi thay đổi nội dung có lịch sử phiên bản (người sửa, thời điểm, khôi phục) — Codex P4-08.
  versions: { max: 50 },
  hooks: {
    beforeOperation: [danhDauKhoiPhuc],
    beforeChange: [ghiNguoiSua],
    afterChange: [ghiNguoiKhoiPhuc("lien_he", "_lien_he_v"), () => lamMoi(tag.global("lien-he"))],
  },
  fields: [
    truongNguoiSua,
    { name: "hotline", label: "Hotline (hiển thị)", type: "text", required: true, defaultValue: "0968 240 789" },
    { name: "dienThoai", label: "Điện thoại bàn (hiển thị)", type: "text", defaultValue: "024 6686 3633" },
    { name: "zalo", label: "Số Zalo", type: "text", required: true, defaultValue: "0968240789" },
    { name: "email", label: "Email liên hệ", type: "email", required: true, defaultValue: "info@skv.lighting" },
    {
      name: "congTy",
      label: "Tên công ty",
      type: "text",
      defaultValue: "Công ty Cổ phần Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia",
    },
    { name: "mst", label: "Mã số thuế", type: "text", defaultValue: "0108234451" },
    { name: "truSo", label: "Địa chỉ trụ sở", type: "text", defaultValue: "Số 2, ngách 20, ngõ 77 Phố Lụa, phường Vạn Phúc, quận Hà Đông, Hà Nội" },
    { name: "vanPhong", label: "Văn phòng", type: "text", defaultValue: "Vinhomes Ocean Park 3, Hưng Yên" },
    {
      name: "mangXaHoi",
      labels: { singular: "Kênh", plural: "Kênh" },
      label: "Mạng xã hội",
      type: "array",
      fields: [
        { name: "ten", label: "Tên (Facebook, YouTube…)", type: "text", required: true },
        { name: "url", label: "Đường dẫn", type: "text", required: true },
      ],
    },
  ],
};

export type LienHeDuLieu = {
  hotline: string;
  dienThoai?: string | null;
  zalo: string;
  email: string;
  congTy?: string | null;
  mst?: string | null;
  truSo?: string | null;
  vanPhong?: string | null;
  mangXaHoi?: { ten: string; url: string }[] | null;
};

/** Số gọi được cho tel: (bỏ khoảng trắng, chấm). */
export const soTel = (s: string) => `tel:${s.replace(/[^\d+]/g, "")}`;
export const linkZalo = (s: string) => `https://zalo.me/${s.replace(/\D/g, "")}`;
