import { APIError, type GlobalConfig } from "payload";

import { nhanVien } from "../access/quyen";
import { danhDauKhoiPhuc, ghiNguoiKhoiPhuc, ghiNguoiSua, truongNguoiSua } from "../fields/nguoiSua";
import { dichDangSong, khoaNoiBo } from "../lib/dichSong";
import { lamMoi, tag } from "../lib/revalidate";

/** Nguồn tự động cho mục con (FR-018): lấy từ cây nhóm sản phẩm thay vì nhập tay. */
export const TU_DONG = [
  { giaTri: "khong", nhan: "Không — dùng menu con nhập tay" },
  { giaTri: "san-pham", nhan: "Nhóm lớn → nhóm nhỏ (loại thiết bị)" },
  { giaTri: "giai-phap", nhan: "Nhóm ứng dụng (giải pháp)" },
  { giaTri: "thuong-hieu", nhan: "Nhóm hãng (thương hiệu)" },
] as const;
export type TuDong = (typeof TU_DONG)[number]["giaTri"];

export type MucMenu = { nhan: string; url: string; tuDong?: TuDong | null; con?: { nhan: string; url: string }[] | null };
export type LienKet = { nhan: string; url: string };

/**
 * Menu mặc định (FR-018) — theo sườn web SKV mới v5, phương án A cho câu "menu cấp 1" (khung bấm thử cũng theo A).
 * Mục chưa có trang (Kiến thức, Thuật ngữ, Tin đối ngoại…) không đưa vào: menu chỉ nhận trang đang sống.
 */
export const MENU_MAC_DINH: MucMenu[] = [
  { nhan: "Sản phẩm", url: "/san-pham/", tuDong: "san-pham" },
  { nhan: "Giải pháp", url: "/giai-phap/", tuDong: "giai-phap" },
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
  { nhan: "Dự án", url: "/cong-trinh/" },
  { nhan: "Thương hiệu", url: "/thuong-hieu/", tuDong: "thuong-hieu" },
  {
    nhan: "Tài nguyên",
    url: "/tai-nguyen/",
    con: [
      { nhan: "Phần mềm, dữ liệu tải về", url: "/download-3/" },
      { nhan: "Video", url: "/video/" },
      { nhan: "Hỏi đáp", url: "/faq/" },
    ],
  },
  {
    nhan: "Tin tức",
    url: "/tin-tuc/",
    con: [{ nhan: "Hoạt động nội bộ", url: "/hoat-dong-doanh-nghiep/" }],
  },
  {
    nhan: "Về SKV",
    url: "/ve-skv-lighting/",
    con: [
      { nhan: "Lời giới thiệu", url: "/ve-skv-lighting/loi-gioi-thieu/" },
      { nhan: "Đội ngũ", url: "/doi-ngu-nhan-su/" },
      { nhan: "Tuyển dụng", url: "/ve-skv-lighting/tuyen-dung/" },
    ],
  },
  { nhan: "Liên hệ", url: "/lien-he/" },
];

/** Chân trang: chính sách (sườn: "Chính sách … đưa xuống chân trang"). */
export const CHAN_TRANG_MAC_DINH: LienKet[] = [
  { nhan: "Bảo hành, đổi trả", url: "/chinh-sach-bao-hanh-doi-tra/" },
  { nhan: "Giao hàng", url: "/chinh-sach-giao-hang/" },
  { nhan: "Thanh toán", url: "/hinh-thuc-thanh-toan/" },
  { nhan: "Bảo mật thông tin", url: "/chinh-sach-bao-mat-thong-tin/" },
  { nhan: "Hướng dẫn mua hàng", url: "/huong-dan-mua-hang/" },
];

const truongUrl = { name: "url", label: "Đường dẫn trên web (ví dụ /den-san-khau/)", type: "text", required: true } as const;
const truongNhan = { name: "nhan", label: "Chữ hiển thị", type: "text", required: true } as const;

/**
 * Điều hướng (T098, T104 — FR-017, FR-018): menu đầu trang, cột chân trang, danh sách con trên trang tổng mục. Lưu chỉ nhận
 * đường dẫn nội bộ ĐANG SỐNG (tuyến cố định đã dựng hoặc có trong bảng Đường dẫn); khi hiển thị, mục nào hết sống tự ẩn.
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
        const tatCa: LienKet[] = [...muc.flatMap((m) => [m, ...(m.con ?? [])]), ...((data.chanTrang ?? []) as LienKet[])];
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
      labels: { singular: "Mục menu", plural: "Mục menu" },
      label: "Menu đầu trang",
      type: "array",
      maxRows: 10,
      defaultValue: MENU_MAC_DINH,
      admin: { description: "Thứ tự trên web theo thứ tự ở đây. Trang tổng mục (Dịch vụ, Về SKV…) liệt kê đúng menu con của mục đó." },
      fields: [
        truongNhan,
        truongUrl,
        {
          name: "tuDong",
          label: "Menu con tự động",
          type: "select",
          defaultValue: "khong",
          options: TU_DONG.map((x) => ({ label: x.nhan, value: x.giaTri })),
          admin: { description: "Chọn nguồn tự động thì menu con nhập tay bên dưới bị bỏ qua." },
        },
        { name: "con", label: "Menu con", labels: { singular: "Mục con", plural: "Mục con" }, type: "array", maxRows: 12, fields: [truongNhan, truongUrl] },
      ],
    },
    { name: "chanTrang", label: "Chân trang: chính sách", labels: { singular: "Liên kết", plural: "Liên kết" }, type: "array", maxRows: 10, defaultValue: CHAN_TRANG_MAC_DINH, fields: [truongNhan, truongUrl] },
  ],
};
