import { APIError, type CollectionConfig } from "payload";

import { chiHeThong, laQuanTri, nhanVien, quanTri } from "../access/quyen";
import { giaTriLuaChon, KHI_NAO_CAN, LOAI_CONG_TRINH, MOI_TRUONG, nhanLuaChon } from "../lib/kiemSoDienThoai";
import { ghiNhatKy } from "./NhatKy";

/**
 * Yêu cầu báo giá (T049) — data-model.md `yeu-cau-bao-gia`, contracts/bao-gia-api.md, contracts/quyen-quan-tri.md.
 * - Khách không đọc được; chỉ API `/api/bao-gia` tạo (Local API, overrideAccess).
 * - Biên tập viên xem và xử lý (trạng thái, ghi chú); dữ liệu khách gửi không sửa được.
 * - Chỉ quản trị xuất CSV (`GET /api/yeu-cau-bao-gia/xuat-csv`), mỗi lần ghi nhật ký `xuat-bao-gia`.
 * - Không lưu IP thô (ipBam). `email`: trạng thái gửi thông báo, tác vụ nền src/jobs/guiLaiEmail.ts quản lý.
 */
const chiDoc = { create: () => false, update: () => false };

export const YeuCauBaoGia: CollectionConfig = {
  slug: "yeu-cau-bao-gia",
  labels: { singular: "Yêu cầu báo giá", plural: "Yêu cầu báo giá" },
  admin: {
    useAsTitle: "soDienThoai",
    group: "Khách hàng",
    defaultColumns: ["thoiDiem", "soDienThoai", "loaiCongTrinh", "dienTich", "khiNaoCan", "trangThai"],
    components: { beforeListTable: ["/components/admin/NutXuatCsv#NutXuatCsv"] },
  },
  access: { read: nhanVien, create: chiHeThong, update: nhanVien, delete: quanTri },
  defaultSort: "-thoiDiem",
  fields: [
    { name: "soDienThoai", label: "Số điện thoại / Zalo", type: "text", required: true, index: true, access: chiDoc },
    { name: "loaiCongTrinh", label: "Loại công trình", type: "select", options: LOAI_CONG_TRINH.map((v) => ({ label: v, value: giaTriLuaChon(v) })), access: chiDoc },
    { name: "dienTich", label: "Diện tích màn (m²)", type: "number", min: 0, max: 10000, access: chiDoc },
    { name: "khiNaoCan", label: "Khi nào cần", type: "select", options: KHI_NAO_CAN.map((v) => ({ label: v, value: giaTriLuaChon(v) })), access: chiDoc },
    { name: "trangGui", label: "Trang khách đang xem", type: "text", access: chiDoc },
    // T113 (sườn: một form, hai ngữ cảnh — thiết bị: model + số lượng; công trình: diện tích, môi trường, khu vực, tiến độ).
    { name: "hoTen", label: "Họ tên", type: "text", access: chiDoc },
    { name: "moTa", label: "Mô tả nhu cầu", type: "textarea", access: chiDoc },
    { name: "sanPham", label: "Model quan tâm", type: "text", access: chiDoc },
    { name: "soLuong", label: "Số lượng", type: "number", min: 1, access: chiDoc },
    { name: "moiTruong", label: "Môi trường lắp", type: "select", options: MOI_TRUONG.map((v) => ({ label: v, value: giaTriLuaChon(v) })), access: chiDoc },
    { name: "khuVuc", label: "Khu vực (tỉnh, thành)", type: "text", access: chiDoc },
    { name: "emailKhach", label: "Email của khách (không bắt buộc)", type: "text", access: chiDoc },
    { name: "thoiDiem", label: "Thời điểm", type: "date", required: true, index: true, admin: { date: { pickerAppearance: "dayAndTime" } }, access: chiDoc },
    { name: "ipBam", label: "IP (đã băm)", type: "text", admin: { hidden: true }, access: { ...chiDoc, read: ({ req }) => laQuanTri(req) } },
    {
      name: "trangThai",
      label: "Trạng thái",
      type: "select",
      required: true,
      defaultValue: "moi",
      index: true,
      admin: { position: "sidebar" },
      options: [
        { label: "Mới", value: "moi" },
        { label: "Đã gọi", value: "da-goi" },
        { label: "Đang báo giá", value: "dang-bao-gia" },
        { label: "Xong", value: "xong" },
        { label: "Rác", value: "rac" },
      ],
    },
    { name: "ghiChu", label: "Ghi chú xử lý", type: "textarea" },
    {
      name: "email",
      label: "Thông báo email",
      type: "group",
      admin: { position: "sidebar", readOnly: true },
      access: chiDoc,
      fields: [
        { name: "daGui", label: "Đã gửi", type: "checkbox", defaultValue: false, index: true },
        { name: "lanThu", label: "Số lần thử", type: "number", defaultValue: 0 },
        { name: "loiCuoi", label: "Lỗi lần cuối", type: "text" },
        { name: "dangGuiDen", label: "Đang gửi (khóa tới)", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
        { name: "messageId", label: "Message-ID", type: "text" },
        { name: "guiLuc", label: "Gửi lúc", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
        { name: "thuTiepLuc", label: "Thử lại lúc", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
        { name: "nguoiNhanLoi", label: "Số người nhận bị từ chối", type: "number", defaultValue: 0 },
        { name: "khoa", label: "Token khóa gửi", type: "text", admin: { hidden: true } },
      ],
    },
  ],
  endpoints: [
    {
      path: "/xuat-csv",
      method: "get",
      handler: async (req) => {
        if (!laQuanTri(req)) throw new APIError("Chỉ quản trị viên được xuất danh sách báo giá.", 403, null, true);
        const r = await req.payload.find({ collection: "yeu-cau-bao-gia", limit: 0, pagination: false, depth: 0, sort: "-thoiDiem", overrideAccess: true, req });
        const cot = ["thoiDiem", "soDienThoai", "hoTen", "loaiCongTrinh", "dienTich", "moiTruong", "khuVuc", "khiNaoCan", "sanPham", "soLuong", "emailKhach", "moTa", "trangGui", "trangThai", "ghiChu"] as const;
        // Chống chèn công thức (Codex P4-05): bỏ ký tự điều khiển (trừ xuống dòng), ô bắt đầu bằng = + - @ tab CR (kể cả
        // sau khoảng trắng) thì thêm dấu nháy để bảng tính coi là chữ.
        const o = (v: unknown) => {
          let s = String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
          if (/^[\s]*[=+\-@\t\r]/.test(s) || /^[\t\r]/.test(s)) s = `'${s}`;
          return `"${s.replace(/"/g, '""')}"`;
        };
        const csv = [cot.join(","), ...r.docs.map((d) => cot.map((c) => {
                const v = (d as unknown as Record<string, unknown>)[c];
                return o(c === "loaiCongTrinh" || c === "khiNaoCan" || c === "moiTruong" ? nhanLuaChon(v as string) : v);
              }).join(","))].join("\r\n");
        await ghiNhatKy(req.payload, req, "xuat-bao-gia", "yeu-cau-bao-gia", { soDong: r.docs.length });
        return new Response(`﻿${csv}`, {
          headers: {
            "content-type": "text/csv; charset=utf-8",
            "content-disposition": `attachment; filename="yeu-cau-bao-gia-${new Date().toISOString().slice(0, 10)}.csv"`,
            "cache-control": "no-store",
          },
        });
      },
    },
  ],
};
