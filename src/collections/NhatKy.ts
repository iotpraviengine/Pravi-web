import type { CollectionConfig, Payload, PayloadRequest } from "payload";

import type { Access } from "payload";

import { chiHeThong, laBienTap, laQuanTri } from "../access/quyen";

/** Quản trị đọc tất cả; biên tập chỉ đọc nhật ký nội dung (SKV-05). */
const docNhatKy: Access = ({ req }) => {
  if (laQuanTri(req)) return true;
  if (laBienTap(req)) return { hanhDong: { in: ["doi-slug", "de-nghi-go", "duyet-go", "tu-choi-go"] } };
  return false;
};

/** Nhật ký thao tác — chỉ thêm, không sửa/xóa (data-model.md NhatKy.hanhDong). */
export const HANH_DONG = [
  "doi-slug",
  "de-nghi-go",
  "duyet-go",
  "tu-choi-go",
  "xoa-vinh-vien",
  "sua-chuyen-huong",
  "xuat-bao-gia",
  "sua-cau-hinh",
] as const;
export type HanhDong = (typeof HANH_DONG)[number];

export const NhatKy: CollectionConfig = {
  slug: "nhat-ky",
  labels: { singular: "Nhật ký", plural: "Nhật ký thao tác" },
  admin: { useAsTitle: "hanhDong", group: "Hệ thống", defaultColumns: ["thoiDiem", "hanhDong", "doiTuong", "nguoi"] },
  access: { read: docNhatKy, create: chiHeThong, update: chiHeThong, delete: chiHeThong },
  fields: [
    { name: "thoiDiem", label: "Thời điểm", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
    { name: "nguoi", label: "Người làm", type: "relationship", relationTo: "nguoi-dung" },
    { name: "hanhDong", label: "Hành động", type: "select", required: true, options: HANH_DONG.map((v) => ({ label: v, value: v })) },
    { name: "doiTuong", label: "Đối tượng", type: "text" },
    { name: "chiTiet", label: "Chi tiết", type: "json" },
  ],
};

/** Ghi một dòng nhật ký trong cùng giao dịch với thao tác (truyền req). */
export async function ghiNhatKy(
  payload: Payload,
  req: PayloadRequest | undefined,
  hanhDong: HanhDong,
  doiTuong: string,
  chiTiet?: Record<string, unknown>,
) {
  await payload.create({
    collection: "nhat-ky",
    data: { thoiDiem: new Date().toISOString(), nguoi: req?.user?.id ?? null, hanhDong, doiTuong, chiTiet: chiTiet ?? null },
    overrideAccess: true,
    req,
  });
}
