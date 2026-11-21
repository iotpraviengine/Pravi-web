# Nhập dữ liệu WordPress (Phase 3)

Lệnh (đọc từ bản sao DB WordPress trong MariaDB tạm, `docker/dev.yml` profile `nhap`):

```
npm run nhap:wp -- --nhap thuong-hieu,nhom,san-pham,da-soat,tai-lieu,chuyen-huong [--gioi-han N] [--ghi-de]
```

## Quy tắc ghi (rà soát Codex Phase 3)

- **Bản ghi chưa có**: tạo đủ trường. Văn và SEO (sản phẩm, nhóm) luôn ở trạng thái **chờ duyệt** (`canDuyetVan = true`).
- **Bản ghi đã có, mặc định**: chỉ làm mới phần bộ nhập quản lý — HTML gốc và bảng thông số **chưa đối chiếu** của sản phẩm;
  nhóm cha khi còn trống; hợp nhất liên kết `TaiLieu.sanPham` và `SanPham.catalog` (không bỏ liên kết biên tập thêm).
  Không ghi lại tên, slug, trạng thái xuất bản, tình trạng kinh doanh, thông tin hãng, tên/hãng/loại tài liệu.
- **`--ghi-de`**: ghi lại nội dung từ WordPress, vẫn giữ slug, xuất bản, tình trạng kinh doanh, tên miền hãng hiện có.
- Bản mới nhất là **bản nháp** (nhân viên đang sửa) → bỏ qua.
- Không bao giờ thay hàng thông số **đã đối chiếu** bằng bảng cũ.
- PDF: kiểm đủ bản nguồn (`NGUON_PDF`), bản phục vụ (`UPLOADS_DIR`) và SHA-256 cho cả danh sách **trước khi ghi**; thiếu hoặc
  sai → dừng, mã thoát 1. Checksum chỉ bộ nhập ghi (khóa ghi qua API).
- Lỗi hoặc xung đột chuyển hướng → mã thoát 1.

## Đóng băng biên tập khi chạy bộ nhập

Payload không có khóa lạc quan cho ghi đồng thời từ CMS. Bộ nhập đọc lại bản ghi ngay trước khi ghi trong giao dịch, nhưng
một lần lưu từ CMS xen giữa vẫn có thể ghi đè (Codex P3-23). **Chỉ chạy bộ nhập có ghi khi đã tạm dừng biên tập** (trước
ngày chuyển, hoặc báo nhân viên ngừng sửa trong lúc chạy).

## Đối chiếu khi nhập từ bản sao WordPress mới (sau 17/11)

- **Đèn Skylight**: trên web thật, `/den-skylight/` đã 301 về `/den-san-khau/` (Rank Math id 426, từ đợt dọn trước). Ngày
  19/11 id 426 được thêm các nguồn `den-san-khau/den-skylight(/)` và `danh-muc-san-pham/den-san-khau/den-skylight(/)` (người
  dùng đồng ý; nhật ký ở `vps-skv/KHOA-CLAUDE.md`). Trong khi đó `du-lieu/url-cu.csv` (bản 16/11) vẫn ghi `den-skylight` là
  "giu" (tạm giữ) và alias `danh-muc-san-pham/den-san-khau/den-skylight` trỏ về `/den-skylight/`. Khi chạy lại
  `npm run danh-muc-url` trên dump mới, danh mục phải ra: `den-skylight` → 301 `/den-san-khau/` và alias → 301 thẳng
  `/den-san-khau/` (một bước), rồi nhập lại chuyển hướng và quét `--pham-vi san-pham`.

## Sau khi nhập: gán hãng theo danh mục hãng (21/11)

WordPress có ~230 sản phẩm không gắn thuộc tính hãng nhưng nằm trong danh mục hãng (BOE MLED, DJPOWER, NovaStar…). Sau bước
`san-pham` + `suon`, chạy `npx tsx scripts/gan-hang-theo-danh-muc.ts --ghi` (bỏ `--ghi` để xem trước): sản phẩm "Chưa rõ hãng"
thuộc đúng một nhóm hãng được gán hãng đó — để sản phẩm hãng chính lên đầu danh sách (sắp theo `thuongHieu.thuTu`).
