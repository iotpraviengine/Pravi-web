import { APIError, type GlobalConfig } from "payload";

import { nhanVien } from "../access/quyen";
import { danhDauKhoiPhuc, ghiNguoiKhoiPhuc, ghiNguoiSua, truongNguoiSua } from "../fields/nguoiSua";
import { dichDangSong, khoaNoiBo } from "../lib/dichSong";
import { lamMoi, tag } from "../lib/revalidate";

export type MucMenu = { nhan: string; url: string; con?: { nhan: string; url: string }[] | null };

/**
 * Menu mặc định (FR-017) — theo menu chính WordPress `Main-Menu` (vị trí primary), chỉ giữ đường dẫn có trên web mới.
 * Dùng khi global chưa được lưu lần nào và làm giá trị mặc định cho form quản trị.
 */
export const MENU_MAC_DINH: MucMenu[] = [
  {
    nhan: "Sản phẩm",
    url: "/san-pham/",
    con: [
      { nhan: "Màn hình LED", url: "/man-hinh-led/" },
      { nhan: "Phụ kiện màn LED", url: "/phu-kien-man-led/" },
      { nhan: "Đèn sân khấu", url: "/den-san-khau/" },
      { nhan: "Thiết bị hiệu ứng", url: "/thiet-bi-hieu-ung-san-khau/" },
      { nhan: "Thiết bị điều khiển", url: "/thiet-bi-dieu-khien/" },
      { nhan: "Thương hiệu", url: "/thuong-hieu/" },
    ],
  },
  {
    nhan: "Dịch vụ",
    url: "/dich-vu/",
    con: [
      { nhan: "Lắp đặt màn hình LED", url: "/lap-dat-man-hinh-led/" },
      { nhan: "Lắp đặt đèn sân khấu", url: "/lap-dat-den-san-khau/" },
      { nhan: "Sửa chữa màn hình LED", url: "/sua-chua-man-hinh-led/" },
      { nhan: "Cho thuê màn hình LED", url: "/cho-thue-man-hinh-led/" },
    ],
  },
  { nhan: "Giải pháp", url: "/giai-phap/" },
  { nhan: "Công trình", url: "/cong-trinh/" },
  { nhan: "Tin tức", url: "/tin-tuc/" },
  {
    nhan: "Về SKV",
    url: "/ve-skv-lighting/",
    con: [
      { nhan: "Lời giới thiệu", url: "/ve-skv-lighting/loi-gioi-thieu/" },
      { nhan: "Tin nội bộ", url: "/hoat-dong-doanh-nghiep/" },
      { nhan: "Tuyển dụng", url: "/ve-skv-lighting/tuyen-dung/" },
      { nhan: "Tải tài liệu", url: "/download-3/" },
    ],
  },
  { nhan: "Liên hệ", url: "/lien-he/" },
];

const truongUrl = { name: "url", label: "Đường dẫn trên web (ví dụ /den-san-khau/)", type: "text", required: true } as const;

/**
 * Điều hướng (T098, FR-017) — menu trên cùng của trang con và danh sách ở chân trang chủ. Lưu chỉ nhận đường dẫn nội bộ
 * ĐANG SỐNG (tuyến cố định đã dựng hoặc có trong bảng Đường dẫn); khi hiển thị, mục nào hết sống sẽ tự ẩn.
 */
export const DieuHuong: GlobalConfig = {
  slug: "dieu-huong",
  label: "Điều hướng (menu)",
  admin: { group: "Cấu hình trang" },
  access: { read: () => true, update: nhanVien, readVersions: nhanVien },
  versions: { max: 50 },
  hooks: {
    beforeOperation: [danhDauKhoiPhuc],
    beforeChange: [
      ghiNguoiSua,
      async ({ data, req }) => {
        const muc = (data.muc ?? []) as MucMenu[];
        const tatCa = muc.flatMap((m) => [m, ...(m.con ?? [])]);
        const sai = tatCa.filter((m) => khoaNoiBo(m.url) === null).map((m) => `"${m.nhan}": ${m.url}`);
        if (sai.length) throw new APIError(`Chỉ nhận đường dẫn trong web, bắt đầu bằng "/": ${sai.join("; ")}`, 400, null, true);
        const song = await dichDangSong(req.payload, tatCa.map((m) => m.url));
        const chet = tatCa.filter((m) => !song.has(khoaNoiBo(m.url)!)).map((m) => `"${m.nhan}": ${m.url}`);
        if (chet.length) throw new APIError(`Trang chưa có hoặc đã gỡ (khách sẽ gặp 404): ${chet.join("; ")}`, 400, null, true);
        return data;
      },
    ],
    afterChange: [ghiNguoiKhoiPhuc("dieu_huong", "_dieu_huong_v"), () => lamMoi(tag.global("dieu-huong"))],
  },
  fields: [
    truongNguoiSua,
    {
      name: "muc",
      label: "Mục menu",
      type: "array",
      maxRows: 9,
      defaultValue: MENU_MAC_DINH,
      admin: { description: "Thứ tự trên web theo thứ tự ở đây. Mục có menu con: bấm vào mở danh sách con." },
      fields: [
        { name: "nhan", label: "Chữ hiển thị", type: "text", required: true },
        truongUrl,
        { name: "con", label: "Menu con", type: "array", maxRows: 12, fields: [{ name: "nhan", label: "Chữ hiển thị", type: "text", required: true }, truongUrl] },
      ],
    },
  ],
};
