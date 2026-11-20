import type { GlobalConfig } from "payload";

import { nhanVien } from "../access/quyen";
import { danhDauKhoiPhuc, ghiNguoiKhoiPhuc, ghiNguoiSua, truongNguoiSua } from "../fields/nguoiSua";
import { lamMoi, tag } from "../lib/revalidate";

/**
 * Trang chủ (T048) — data-model.md global `trang-chu`: chữ đầu trang, chú thích công trình, khối sản phẩm, video đầu
 * trang, các ô "Chờ sếp điền" (gọi lại sau, bảo hành, hậu mãi). Mặc định lấy đúng chữ của bản duyệt "từng cảnh" (v17,
 * `Thiết kế web SKV\scrollcraft\builds\skv-trang-chu\canh-rieng.html`). Ảnh/video của bản duyệt nằm ở public/trang-chu.
 */
const lienKet = [
  { name: "nhan", label: "Chữ liên kết", type: "text" as const, required: true },
  { name: "url", label: "Đường dẫn (vd /man-hinh-led/)", type: "text" as const, required: true },
];

export const TrangChu: GlobalConfig = {
  slug: "trang-chu",
  label: "Trang chủ",
  admin: { group: "Cấu hình trang" },
  access: { read: () => true, update: nhanVien, readVersions: nhanVien },
  // Hợp đồng quyền: mọi thay đổi nội dung có lịch sử phiên bản (người sửa, thời điểm, khôi phục) — Codex P4-08.
  versions: { max: 50 },
  hooks: {
    beforeOperation: [danhDauKhoiPhuc],
    beforeChange: [ghiNguoiSua],
    afterChange: [ghiNguoiKhoiPhuc("trang_chu", "_trang_chu_v"), () => lamMoi(tag.global("trang-chu"))],
  },
  fields: [
    truongNguoiSua,
    {
      type: "collapsible",
      label: "Đầu trang",
      fields: [
        { name: "dongNho", label: "Dòng nhỏ trên tiêu đề", type: "text", defaultValue: "Màn hình LED · Đèn sân khấu · Thiết bị hiệu ứng" },
        { name: "tieuDe", label: "Tiêu đề (phần trước)", type: "text", required: true, defaultValue: "Sống động" },
        { name: "tieuDeNhan", label: "Tiêu đề (phần sau, in nghiêng ở cuối)", type: "text", defaultValue: "đến từng điểm ảnh." },
        {
          name: "doanDau",
          label: "Đoạn giới thiệu",
          type: "textarea",
          defaultValue: "SKV Lighting cung cấp và thi công trọn gói cho hội trường, sân khấu, sự kiện. Nhà phân phối NovaStar chính hãng tại Việt Nam.",
        },
        { name: "chuThichCongTrinh", label: "Chú thích “Đã thi công cho”", type: "text", defaultValue: "Bộ Y tế · Học viện Quốc phòng · Bến xe Mỹ Đình" },
        { name: "video", label: "Video đầu trang (máy tính)", type: "text", defaultValue: "/trang-chu/dau-trang.mp4" },
        { name: "videoDienThoai", label: "Video đầu trang (điện thoại)", type: "text", defaultValue: "/trang-chu/dau-trang-m.mp4" },
        { name: "anhDau", label: "Ảnh đầu trang (hiện trước video)", type: "text", defaultValue: "/trang-chu/hoi-truong-poster.webp" },
      ],
    },
    {
      type: "collapsible",
      label: "Liên kết các cảnh",
      fields: [
        { name: "lienKetManLed", label: "“Xem màn hình LED”", type: "text", defaultValue: "/man-hinh-led/" },
        { name: "lienKetDenSanKhau", label: "“Xem đèn sân khấu”", type: "text", defaultValue: "/den-san-khau/" },
        { name: "lienKetCongTrinh", label: "“Xem tất cả dự án”", type: "text", defaultValue: "/du-an-thi-cong/" },
        { name: "lienKetTinTuc", label: "“Tất cả tin”", type: "text", defaultValue: "/tin-tuc/" },
      ],
    },
    {
      name: "oSanPham",
      labels: { singular: "Ô sản phẩm", plural: "Ô sản phẩm" },
      label: "Ô sản phẩm",
      type: "array",
      minRows: 4,
      maxRows: 4,
      // Mỗi hiệu ứng đúng một ô — hiệu ứng trang chủ cần đủ 4 ô (Codex P4-10).
      validate: (v: unknown) => {
        const ds = (Array.isArray(v) ? v : []) as { loai?: string }[];
        const loai = ds.map((x) => x.loai);
        return ["xu-ly", "hieu-ung", "tuyet", "bong-bong"].every((l) => loai.filter((x) => x === l).length === 1) || "Cần đủ 4 ô, mỗi hiệu ứng (sơ đồ, video hiệu ứng, tuyết, bong bóng) đúng một ô.";
      },
      admin: { description: "Bốn ô theo bản duyệt: bộ xử lý, hiệu ứng, phun tuyết, bong bóng (thứ tự cố định theo hiệu ứng của từng ô)." },
      defaultValue: [
        { loai: "xu-ly", tieuDe: "Bộ xử lý hình ảnh", mieuTa: "Một máy, nối mọi thiết bị.", nhan: "NovaStar · PixelHue ›", url: "/bo-xu-ly-hinh-anh/" },
        { loai: "hieu-ung", tieuDe: "Thiết bị hiệu ứng", mieuTa: "Khói, CO2, kim tuyến.", nhan: "Xem thiết bị ›", url: "/thiet-bi-hieu-ung-san-khau/" },
        { loai: "tuyet", tieuDe: "Máy phun tuyết", mieuTa: "Tuyết bay cho tiệc cưới, Noel.", nhan: "Xem máy phun tuyết ›", url: "/may-phun-tuyet/" },
        { loai: "bong-bong", tieuDe: "Máy phun bong bóng", mieuTa: "Bong bóng bay cho tiệc cưới, khu vui chơi.", nhan: "Xem máy phun bong bóng ›", url: "/may-phun-bong-bong/" },
      ],
      fields: [
        {
          name: "loai",
          label: "Hiệu ứng của ô",
          type: "select",
          required: true,
          options: [
            { label: "Sơ đồ bộ xử lý", value: "xu-ly" },
            { label: "Video hiệu ứng", value: "hieu-ung" },
            { label: "Tuyết rơi", value: "tuyet" },
            { label: "Bong bóng", value: "bong-bong" },
          ],
        },
        { name: "tieuDe", label: "Tiêu đề", type: "text", required: true },
        { name: "mieuTa", label: "Một câu", type: "text" },
        ...lienKet,
      ],
    },
    {
      name: "congTrinh",
      labels: { singular: "Công trình", plural: "Công trình" },
      label: "Băng ảnh công trình",
      type: "array",
      admin: { description: "Ảnh + tên công trình chạy ngang. Khi có trang công trình (Phase 5) thì gắn đường dẫn." },
      defaultValue: [
        "TT Văn hóa tỉnh Ninh Bình",
        "Bộ Y tế",
        "Trường quay Bình Minh",
        "Học viện Quốc phòng",
        "Khách sạn Sea Stars Hạ Long",
        "Bến xe Mỹ Đình",
        "TT Văn hóa tỉnh Điện Biên",
        "TT Văn hóa huyện Việt Yên",
        "BIDV Quang Minh",
        "Nhà hàng Phương Đông",
        "Trường THCS Phượng Cách",
        "Học viện Chính sách và Phát triển",
        "Trung tâm Tổ chức sự kiện TP Vinh",
        "Nhà thi đấu huyện Thanh Trì",
      ].map((ten, i) => ({ ten, anh: `/trang-chu/ct/${i}.webp` })),
      fields: [
        { name: "ten", label: "Tên công trình", type: "text", required: true },
        { name: "anh", label: "Ảnh (đường dẫn)", type: "text", required: true },
        { name: "url", label: "Đường dẫn trang công trình", type: "text" },
      ],
    },
    {
      name: "tinNoiBat",
      labels: { singular: "Tin", plural: "Tin" },
      label: "Tin tức (tạm, tới khi nhập bài viết ở Phase 5)",
      type: "array",
      maxRows: 3,
      defaultValue: [
        { tieuDe: "Cùng SKV Lighting khám phá gian hàng BOE tại InfoComm Asia 2026", ngay: "2026-07-18", nhan: "Sự kiện", anh: "/trang-chu/tin/tin-0.webp" },
        { tieuDe: "SKV Lighting khép lại hành trình thành công tại Triển lãm NPSE Show 2026", ngay: "2026-07-17", nhan: "Sự kiện", anh: "/trang-chu/tin/tin-1.webp" },
        { tieuDe: "SKV Lighting chính thức trở thành nhà phân phối NovaStar chính hãng tại Việt Nam", ngay: "2026-05-15", nhan: "Tin công ty", anh: "/trang-chu/tin/tin-2.webp" },
      ],
      fields: [
        { name: "tieuDe", label: "Tiêu đề", type: "text", required: true },
        { name: "ngay", label: "Ngày", type: "date", required: true },
        { name: "nhan", label: "Chuyên mục", type: "text" },
        { name: "anh", label: "Ảnh", type: "text" },
        { name: "url", label: "Đường dẫn bài", type: "text" },
      ],
    },
    {
      name: "buoc",
      labels: { singular: "Bước", plural: "Bước" },
      label: "Các bước làm việc",
      type: "array",
      defaultValue: [{ ten: "Khảo sát" }, { ten: "Báo giá, thiết kế" }, { ten: "Thi công" }, { ten: "Bàn giao" }],
      fields: [{ name: "ten", label: "Bước", type: "text", required: true }],
    },
    {
      type: "collapsible",
      label: "Nhận báo giá",
      fields: [
        { name: "tieuDeBaoGia", label: "Tiêu đề", type: "text", defaultValue: "Bắt đầu dự án của bạn." },
        {
          name: "doanBaoGia",
          label: "Đoạn",
          type: "textarea",
          defaultValue: "Gọi hotline, nhắn Zalo hoặc gửi vài thông tin để nhận báo giá. Kỹ thuật SKV gọi lại để hỏi thêm.",
        },
        {
          name: "camKet",
          labels: { singular: "Cam kết", plural: "Cam kết" },
          label: "Cam kết (Chờ sếp điền)",
          type: "array",
          maxRows: 3,
          defaultValue: [
            { ten: "Gọi lại sau", noiDung: "" },
            { ten: "Bảo hành", noiDung: "" },
            { ten: "Hậu mãi", noiDung: "" },
          ],
          admin: { description: "Ô nào chưa có nội dung thì trang chủ không hiện ô đó (không hiện chữ “Chờ sếp điền” cho khách)." },
          fields: [
            { name: "ten", label: "Tên", type: "text", required: true },
            { name: "noiDung", label: "Nội dung (vd “trong 30 phút”)", type: "text" },
          ],
        },
      ],
    },
  ],
};

export type TrangChuDuLieu = {
  dongNho?: string | null;
  tieuDe: string;
  tieuDeNhan?: string | null;
  doanDau?: string | null;
  chuThichCongTrinh?: string | null;
  video?: string | null;
  videoDienThoai?: string | null;
  anhDau?: string | null;
  lienKetManLed?: string | null;
  lienKetDenSanKhau?: string | null;
  lienKetCongTrinh?: string | null;
  lienKetTinTuc?: string | null;
  oSanPham?: { loai: "xu-ly" | "hieu-ung" | "tuyet" | "bong-bong"; tieuDe: string; mieuTa?: string | null; nhan: string; url: string }[] | null;
  congTrinh?: { ten: string; anh: string; url?: string | null }[] | null;
  tinNoiBat?: { tieuDe: string; ngay: string; nhan?: string | null; anh?: string | null; url?: string | null }[] | null;
  buoc?: { ten: string }[] | null;
  tieuDeBaoGia?: string | null;
  doanBaoGia?: string | null;
  camKet?: { ten: string; noiDung?: string | null }[] | null;
};
