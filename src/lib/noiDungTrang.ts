/**
 * Nội dung viết sẵn cho trang nhóm sản phẩm và trang giải pháp (21/11, người dùng: "viết hết các trang, bỏ phần sales với kỹ
 * thuật điền"). Viết từ tài liệu đào tạo nội bộ và kiến thức sản phẩm có nguồn — xem docs/nguon-noi-dung-trang.md. Không giá,
 * không cam kết, không số liệu doanh nghiệp. Mô tả nhóm đã duyệt trong CMS (NhomSanPham.moTa) vẫn được ưu tiên hơn câu mở đầu ở đây.
 */
import duLieu from "./noi-dung-trang.json";

export type MucChon = { tieuDe: string; noiDung: string };
export type NoiDungNhom = { moDau?: string; cachChon?: MucChon[] };
export type CauHinh = { ten: string; moTa?: string; thietBi?: string[] };
export type NoiDungGiaiPhap = { baiToan?: string; cauHinh?: CauHinh[]; luuY?: string[] };

const dl = duLieu as unknown as { nhom?: Record<string, NoiDungNhom>; giaiPhap?: Record<string, NoiDungGiaiPhap> };

export const noiDungNhom = (slug: string): NoiDungNhom | undefined => dl.nhom?.[slug];
export const noiDungGiaiPhap = (slug: string): NoiDungGiaiPhap | undefined => dl.giaiPhap?.[slug];
