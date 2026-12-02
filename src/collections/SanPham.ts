import { APIError, type CollectionConfig, type FieldHook } from "payload";

import { docDaXuatBan, nhanVien, soanThao } from "../access/quyen";
import { aiChiSoanNhap, aiKhongXacMinh } from "../hooks/gioiHanAi";
import { truongDungChung } from "../fields/truongDungChung";
import { truongSuonDaAp } from "../fields/truongSuon";
import { truongHoiDap, truongXacMinh, xacMinhLaiKhiSua } from "../fields/xacMinh";
import { PHIEN_BAN_CO_URL, vongDoiUrl, xemTruoc } from "../hooks/vongDoiUrl";
import { lamSachHtml } from "../lib/lamSachHtml";
import { coChuSo, soLieuTrongVan } from "../lib/phatHienSoLieu";
import { thongSoHopLe } from "../lib/nguonHopLe";
import { docTaiLieuNguon } from "../lib/taiLieuNguon";
import { seoCongKhaiSanPham } from "../lib/sanPhamCongKhai";
import { kiemNguon, suyBoLoc, type HangThongSo } from "../lib/thongSoCongKhai";

/**
 * Sản phẩm (T034, T035). data-model.md: SanPham.ten, SanPham.slug, SanPham.wpId, SanPham.dichKhiGo, SanPham.deNghiGo,
 * SanPham.thuongHieu, SanPham.nhom, SanPham.trangThai, SanPham.thayThe, SanPham.moTaNgan, SanPham.noiDung,
 * SanPham.noiDungGoc, SanPham.canDuyetVan, SanPham.thongSo, SanPham.boLoc.
 * Hiến pháp II: thông số chỉ hiện khi đã đối chiếu tài liệu hãng (kiểm nguồn theo loại khi lưu); mô tả không chứa thông số
 * — khi nhập, thông số cũ được tách sang `thongSo` (chưa đối chiếu) và HTML gốc giữ ở `noiDungGoc` (ẩn).
 */
const vd = vongDoiUrl("san-pham", "san-pham");

/**
 * Ranh giới công khai (hiến pháp II; Codex P3-01, P3-03):
 * - Quyền ĐỌC TRƯỜNG là ranh giới — Payload dùng chính quyền này cho cả lọc (where, kể cả qua quan hệ) và sắp xếp. Quyền
 *   phụ thuộc dữ liệu tài liệu trả false khi không có tài liệu (lúc kiểm đường truy vấn), nên khách không lọc/sắp xếp
 *   được theo văn, thông số, SEO; vẫn đọc được phần đã duyệt.
 * - Văn: khách chỉ đọc khi cờ `canDuyetVan` được đọc và bằng false.
 * - Thông số, SEO: hook afterRead chiếu phần công khai (hàng có nguồn hợp lệ; SEO tự sinh khi văn chưa duyệt).
 * Local API (overrideAccess) và nhân viên thấy đủ.
 */
type DocAccess = { req: { user?: unknown }; doc?: Record<string, unknown> };
const docVanDaDuyet = ({ req, doc }: DocAccess) => Boolean(req.user) || doc?.canDuyetVan === false;
const docKhiCoTaiLieu = ({ req, doc }: DocAccess) => Boolean(req.user) || Boolean(doc);

const laKhach = (a: { req: { user?: unknown }; overrideAccess?: boolean }) => !a.req.user && !a.overrideAccess;
const chiThongSoHopLe: FieldHook = async (a) => {
  if (!laKhach(a)) return a.value;
  // Chọn trường (select) có thể bỏ `thuongHieu` — đọc nội bộ để vẫn kiểm được nguồn (Codex P3-19).
  let hang = a.siblingData?.thuongHieu;
  const id = a.siblingData?.id ?? (a.data as { id?: unknown } | undefined)?.id ?? (a.originalDoc as { id?: unknown } | undefined)?.id;
  if (hang === undefined && id !== undefined) {
    const r = await a.req.payload.find({ collection: "san-pham", where: { id: { equals: id } }, limit: 1, depth: 0, overrideAccess: true, select: { thuongHieu: true }, req: a.req });
    hang = (r.docs[0] as { thuongHieu?: unknown } | undefined)?.thuongHieu;
  }
  return (await thongSoHopLe(a.req.payload, a.value as HangThongSo[], hang as never, a.req)).hang;
};
const seoChoKhach: FieldHook = (a) => (laKhach(a) ? seoCongKhaiSanPham({ ...(a.siblingData ?? {}), seo: a.value }) : a.value);
// HTML lưu từ CMS qua cùng bộ làm sạch với bộ nhập (Codex P3-04).
const lamSach: FieldHook = ({ value }) => (typeof value === "string" ? lamSachHtml(value).html : value);

/** Tên + mã viết liền, chữ thường, bỏ gạch/khoảng trắng/ký tự đặc biệt — cùng công thức với migration điền dữ liệu cũ. */
export const chuoiTimSanPham = (ten: string, ma: string) => `${ten}${ma}`.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export const SanPham: CollectionConfig = {
  slug: "san-pham",
  labels: { singular: "Sản phẩm", plural: "Sản phẩm" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "thuongHieu", "trangThai", "_status"], listSearchableFields: ["ten", "ma", "timKiem"], preview: xemTruoc("san-pham") },
  access: { read: docDaXuatBan, create: soanThao, update: soanThao, delete: nhanVien },
  versions: PHIEN_BAN_CO_URL,
  trash: true,
  fields: [
    { name: "ten", label: "Tên sản phẩm", type: "text", required: true },
    { name: "ma", label: "Mã model", type: "text", admin: { description: "Ví dụ: H5, VX1000" } },
    // Fable F-11: ô tìm trong trang quản trị khớp cả khi gõ thiếu gạch, dấu cách ("dsk2000" ra "DSK-2000"). Tự tính, ẩn.
    {
      name: "timKiem",
      label: "Chuỗi tìm kiếm (tự tính)",
      type: "text",
      index: true,
      access: { read: ({ req }) => Boolean(req.user) },
      admin: { hidden: true },
      hooks: {
        beforeChange: [({ data, originalDoc }) => chuoiTimSanPham(String(data?.ten ?? originalDoc?.ten ?? ""), String(data?.ma ?? originalDoc?.ma ?? ""))],
      },
    },
    { name: "thuongHieu", label: "Hãng", type: "relationship", relationTo: "thuong-hieu", required: true },
    { name: "nhom", label: "Nhóm sản phẩm", type: "relationship", relationTo: "nhom-san-pham", hasMany: true, required: true, minRows: 1 },
    {
      // Sườn FR-018: mỗi model đúng một nhóm chính (dùng cho breadcrumb, menu); hãng, ứng dụng, đặc tính là thuộc tính.
      name: "nhomChinh",
      label: "Nhóm chính",
      type: "relationship",
      relationTo: "nhom-san-pham",
      filterOptions: { loaiNhom: { equals: "loai-thiet-bi" } },
      admin: { position: "sidebar", description: "Nhóm loại thiết bị nhỏ nhất của sản phẩm (ví dụ Module LED). Dùng cho đường dẫn vị trí." },
    },
    truongSuonDaAp,
    {
      name: "trangThai",
      label: "Tình trạng kinh doanh",
      type: "select",
      required: true,
      // Sếp chốt 21/11: mọi sản phẩm đang bán (tạm bỏ bước xác minh tình trạng bán); trang chỉ hiện nhãn khi ngừng bán.
      defaultValue: "con-ban",
      options: [
        { label: "Chưa xác minh", value: "chua-xac-minh" },
        { label: "Còn bán", value: "con-ban" },
        { label: "Ngừng bán", value: "ngung-ban" },
        { label: "Chưa bán", value: "chua-ban" },
      ],
    },
    { name: "thayThe", label: "Sản phẩm thay thế (khi ngừng bán)", type: "relationship", relationTo: "san-pham" },
    { name: "anh", label: "Ảnh (ảnh đầu là ảnh chính)", type: "upload", relationTo: "media", hasMany: true },
    // Mạnh 30/11 (mẫu trang hãng NovaStar): ảnh riêng cho lưới sản phẩm — ảnh cam SKV (một form thống nhất, thường là ảnh đầu
    // trong thư viện). Không đụng thứ tự trường "anh" của trang chi tiết. Trống → lưới tự chọn ảnh trong thư viện.
    {
      name: "anhDanhSach",
      label: "Ảnh danh sách (lưới sản phẩm)",
      type: "upload",
      relationTo: "media",
      admin: { position: "sidebar", description: "Ảnh cam SKV theo form thống nhất (ảnh vuông: tên model, ảnh thiết bị, thông số, logo hãng). Chỉ dùng ở lưới sản phẩm; trang chi tiết vẫn theo thứ tự trường Ảnh." },
    },
    { name: "moTaNgan", label: "Mô tả ngắn (không ghi thông số)", type: "textarea", access: { read: docVanDaDuyet }, hooks: { beforeChange: [lamSach] } },
    // Bài sản phẩm WordPress có thể dài hơn giới hạn mặc định 40.000 ký tự của Payload (chỉ là kiểm hợp lệ, cột không giới hạn).
    { name: "noiDung", label: "Nội dung (HTML, không ghi thông số)", type: "textarea", maxLength: 500_000, admin: { rows: 14 }, access: { read: docVanDaDuyet }, hooks: { beforeChange: [lamSach] } },
    {
      name: "canDuyetVan",
      label: "Văn chưa duyệt — chưa hiện mô tả, nội dung, SEO cũ cho khách",
      type: "checkbox",
      // Bài đo Fable V2: sản phẩm tạo mới mặc định KHÔNG bật cờ — hook beforeChange tự bật khi văn có số liệu; bộ nhập
      // WordPress luôn ghi true tường minh. Bỏ cờ là thao tác duyệt, bị từ chối nếu văn còn số liệu (Codex P3-04).
      defaultValue: false,
      admin: { position: "sidebar" },
    },
    {
      name: "noiDungGoc",
      label: "HTML gốc từ WordPress (chỉ đối chiếu)",
      type: "textarea",
      maxLength: 1_000_000,
      admin: { readOnly: true, condition: (d) => Boolean(d?.noiDungGoc) },
      access: { read: ({ req }) => Boolean(req.user) },
    },
    {
      name: "thongSo",
      labels: { singular: "Dòng thông số", plural: "Dòng thông số" },
      label: "Bảng thông số",
      type: "array",
      admin: { description: "Chỉ hàng ĐÃ ĐỐI CHIẾU (có nguồn: tài liệu hãng, trang hãng hoặc trang sản phẩm skv.lighting) mới hiện cho khách." },
      access: { read: docKhiCoTaiLieu },
      hooks: { afterRead: [chiThongSoHopLe] },
      fields: [
        { name: "nhom", label: "Nhóm thông số (tùy chọn, ví dụ Điện, Kích thước)", type: "text" },
        { name: "ten", label: "Thông số", type: "text", required: true },
        // 02/12: nhiều dòng — giá trị nhiều ý (danh sách card, độ phân giải theo chuẩn) mỗi ý một dòng, trang hiện thành danh sách.
        { name: "giaTri", label: "Giá trị (nhiều ý thì mỗi ý một dòng)", type: "textarea", required: true, admin: { rows: 2 } },
        { name: "donVi", label: "Đơn vị", type: "text" },
        { name: "nguonTaiLieu", label: "Nguồn: tài liệu hãng", type: "relationship", relationTo: "tai-lieu" },
        { name: "nguonUrl", label: "Nguồn: đường dẫn trên trang hãng hoặc trang sản phẩm skv.lighting", type: "text" },
        {
          name: "trangThai",
          label: "Trạng thái",
          type: "select",
          required: true,
          defaultValue: "chua-doi-chieu",
          options: [
            { label: "Chưa đối chiếu (ẩn với khách)", value: "chua-doi-chieu" },
            { label: "Đã đối chiếu (tài liệu hãng hoặc trang web SKV)", value: "da-doi-chieu" },
          ],
        },
      ],
    },
    // Kế hoạch tuần 30/11–04/12 (quyết định 28/11: thông số theo phần mềm báo giá): các dòng "Nhãn: giá trị" để đội kinh
    // doanh chép thẳng vào ô Thông số của phần mềm báo giá SKV. Lấy từ khối thông số tiếng Việt của gói FDE bằng
    // scripts/thong-so-bao-gia.py (bỏ phần phụ thuộc kích thước màn); sửa tay trong CMS được. Trống thì trang không hiện nút chép.
    {
      name: "baoGia",
      label: "Thông số cho báo giá",
      type: "group",
      admin: { description: "Mỗi ý một dòng, dạng \"Nhãn: giá trị\" — đúng ô Thông số của phần mềm báo giá. Trống thì trang không hiện nút chép." },
      fields: [
        { name: "maBaoGia", label: "Mã trong phần mềm báo giá", type: "text", admin: { description: "Ví dụ BTQ025, BYH012V1, H2." } },
        { name: "ngan", label: "Bản ngắn (nút \"Chép cho báo giá\", 6–8 dòng)", type: "textarea", admin: { rows: 8 } },
        { name: "dayDu", label: "Bản đầy đủ (nút \"Chép đầy đủ\")", type: "textarea", admin: { rows: 14 } },
        { name: "nguon", label: "Nguồn", type: "text", admin: { description: "Khối thông số nào của phần mềm báo giá, ngày báo giá gốc." } },
      ],
    },
    // Mẫu trang chi tiết 26/11 (bản H2 đã duyệt): mục "Đặc điểm nổi bật" — vài ô ngắn tóm từ tài liệu hãng. Không có trường
    // nào khác giữ nội dung này, nên trống thì trang ẩn mục. Mỗi ô bắt buộc có nguồn; trang chỉ hiện ô có nguồn còn hợp lệ
    // (cùng quy tắc với bảng thông số: tài liệu của đúng hãng, loại datasheet/catalog/hướng dẫn, truy nguyên được).
    {
      name: "diemNoiBat",
      label: "Đặc điểm nổi bật",
      labels: { singular: "Đặc điểm", plural: "Đặc điểm" },
      type: "array",
      maxRows: 6,
      admin: { description: "Tối đa 6 ô ngắn, chỉ tóm điều có trong tài liệu hãng; chọn tài liệu nguồn cho từng ô. Trống thì trang ẩn mục." },
      fields: [
        { name: "tieuDe", label: "Tiêu đề ngắn", type: "text", required: true, maxLength: 60 },
        { name: "moTa", label: "Mô tả (một, hai câu)", type: "textarea", maxLength: 260 },
        { name: "nguonTaiLieu", label: "Nguồn: tài liệu hãng", type: "relationship", relationTo: "tai-lieu", required: true },
      ],
    },
    // Bảng "Thông số chính" đầu trang trên điện thoại (người dùng 26/11): 4–6 dòng chọn tay theo loại máy, giá trị chép từ
    // tài liệu hãng làm nguồn. Trang chỉ hiện dòng có nguồn còn hợp lệ (cùng quy tắc bảng thông số); trống thì tự chọn.
    {
      name: "thongSoNoiBat",
      label: "Thông số nổi bật (chọn theo từng loại máy)",
      labels: { singular: "Dòng", plural: "Dòng" },
      type: "array",
      maxRows: 6,
      admin: {
        description:
          "Chọn 4–6 thông số quyết định việc chọn máy này; giá trị chép đúng từ tài liệu hãng chọn làm nguồn. Trống thì trang tự chọn từ bảng thông số đã đối chiếu.",
      },
      fields: [
        { name: "ten", label: "Thông số", type: "text", required: true, maxLength: 60 },
        { name: "giaTri", label: "Giá trị", type: "text", required: true, maxLength: 160 },
        { name: "nguonTaiLieu", label: "Nguồn: tài liệu hãng", type: "relationship", relationTo: "tai-lieu", required: true },
      ],
    },
    {
      name: "boLoc",
      label: "Giá trị lọc (tự suy từ thông số đã đối chiếu)",
      type: "group",
      admin: { readOnly: true },
      // P7-02 (Fable): giá trị lưu lúc ghi có thể cũ khi nguồn hết hợp lệ (tài liệu vào thùng rác, hãng đổi tên miền) — khách
      // KHÔNG đọc giá trị lưu qua API. Trang /san-pham/ đọc bằng context `docBoLoc` rồi tự suy lại từ hàng còn hợp lệ.
      // Trả nhóm rỗng (không trả null cho cả nhóm — Payload còn đọc tiếp các trường con).
      hooks: { afterRead: [({ value, req, context }) => (req.user || context?.docBoLoc ? value : { trongNhaNgoaiTroi: null, buocDiemAnh: null })] },
      fields: [
        { name: "trongNhaNgoaiTroi", label: "Trong nhà / ngoài trời", type: "select", options: [{ label: "Trong nhà", value: "trong-nha" }, { label: "Ngoài trời", value: "ngoai-troi" }, { label: "Cả hai", value: "ca-hai" }] },
        { name: "buocDiemAnh", label: "Bước điểm ảnh (mm)", type: "number" },
      ],
    },
    { name: "catalog", label: "Catalog / tài liệu tải về", type: "relationship", relationTo: "tai-lieu", hasMany: true },
    { name: "lienQuan", label: "Sản phẩm liên quan", type: "relationship", relationTo: "san-pham", hasMany: true },
    // Form trang sản phẩm (slide 7): mục "Dùng kèm với" — thiết bị thường đi cùng (card nhận, bộ xử lý, nguồn…). Lưu ở bảng rels sẵn có.
    { name: "dungKem", label: "Dùng kèm với", type: "relationship", relationTo: "san-pham", hasMany: true, admin: { description: "Thiết bị hay dùng cùng máy này. Trống thì trang ẩn mục." } },
    {
      name: "seo",
      label: "SEO",
      type: "group",
      access: { read: docKhiCoTaiLieu },
      hooks: { afterRead: [seoChoKhach] },
      fields: [
        { name: "tieuDe", label: "Tiêu đề SEO", type: "text" },
        { name: "moTa", label: "Mô tả SEO (không ghi thông số)", type: "textarea" },
      ],
    },
    ...truongDungChung,
    truongXacMinh("mã model, tình trạng bán và model thay thế"),
    truongHoiDap,
  ],
  hooks: {
    ...vd,
    // Tài khoản AI biên tập: chỉ soạn nháp, không đụng phần xác minh (src/hooks/gioiHanAi.ts).
    beforeOperation: [aiChiSoanNhap, ...vd.beforeOperation],
    beforeChange: [
      aiKhongXacMinh,
      ...vd.beforeChange,
      xacMinhLaiKhiSua(["ma", "trangThai", "thayThe"]),
      ({ data, originalDoc, req, operation }) => {
        // Văn (mô tả, nội dung, SEO) còn số liệu thì KHÔNG được công khai: tự bật cờ khi văn đổi; từ chối bỏ cờ khi văn
        // (sau làm sạch) vẫn còn số liệu — số liệu phải chuyển sang bảng thông số có nguồn (Codex P3-04). Bộ nhập tự tính.
        if (req.context?.nhapWordPress) return data;
        const lay = (k: string) => (data[k] !== undefined ? data[k] : originalDoc?.[k]);
        const seo = (lay("seo") ?? {}) as { tieuDe?: string | null; moTa?: string | null };
        const ten = String(lay("ten") ?? "");
        const seoVan = `<p>${[seo.tieuDe, seo.moTa].filter(Boolean).join(" ").split(ten).join(" ")}</p>`;
        const van = [lay("moTaNgan"), lay("noiDung"), seoVan].map((x) => String(x ?? "")).join("\n");
        const soLieu = soLieuTrongVan(van, (lay("thongSo") ?? []) as HangThongSo[]);
        // Sửa mà để cờ tắt (giao diện luôn gửi giá trị ô) trong khi văn còn số liệu → từ chối, báo con số. Tạo mới (mặc định cờ tắt,
        // bài đo Fable V2) thì không từ chối: có số liệu là tự bật cờ, văn ẩn với khách.
        const duyet = operation === "update" && data.canDuyetVan === false;
        if (duyet && soLieu.length)
          throw new APIError(`Chưa thể duyệt văn: còn số liệu ${soLieu.slice(0, 5).map((s) => `"${s}"`).join(", ")}. Chuyển số liệu sang bảng thông số có nguồn rồi duyệt lại.`, 400, null, true);
        // Còn số liệu không nguồn (văn mới, văn sửa, hay hàng thông số bị bỏ) → luôn ẩn văn chờ duyệt, không để lọt ra khách.
        // Tạo mới: có chữ số bất kỳ (kể cả đơn vị bộ dò chưa biết, ví dụ "3000 lm") cũng chờ duyệt — Codex R-01.
        if (soLieu.length || (operation === "create" && coChuSo(van))) data.canDuyetVan = true;
        return data;
      },
      async ({ data, originalDoc, req }) => {
        // Hiến pháp II: kiểm nguồn từng hàng đã đối chiếu theo loại nguồn; suy giá trị lọc.
        // P7-02: cập nhật một phần (khôi phục từ thùng rác, đổi trạng thái) không mang thongSo → lấy bản đang lưu.
        const thongSo = (data?.thongSo ?? originalDoc?.thongSo ?? []) as HangThongSo[];
        if (thongSo.some((h) => h.trangThai === "da-doi-chieu")) {
          const hangId = typeof data.thuongHieu === "object" ? data.thuongHieu?.id : data.thuongHieu;
          const hang = hangId ? await req.payload.findByID({ collection: "thuong-hieu", id: hangId, depth: 0, overrideAccess: true, req }) : null;
          const tenMien = ((hang?.tenMienHang ?? []) as { tenMien: string }[]).map((t) => t.tenMien);
          const loi: string[] = [];
          const idTl = (h: HangThongSo) => (typeof h.nguonTaiLieu === "object" && h.nguonTaiLieu ? h.nguonTaiLieu.id : h.nguonTaiLieu);
          const tlMap = await docTaiLieuNguon(req.payload, [...new Set(thongSo.map(idTl).filter((x): x is number | string => x !== null && x !== undefined))], req);
          for (const h of thongSo) {
            const id = idTl(h);
            const l = kiemNguon(h, hangId ?? null, id ? (tlMap.get(String(id))?.nguon ?? null) : null, tenMien);
            if (l) loi.push(l);
          }
          if (loi.length) throw new APIError(`Thông số chưa có nguồn hợp lệ: ${loi.slice(0, 5).join(" ")}`, 400, null, true);
        }
        data.boLoc = suyBoLoc(thongSo);
        return data;
      },
    ],
  },
};
