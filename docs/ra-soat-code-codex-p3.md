# Rà soát code Phase 3: Claude ↔ Codex (19/11/2026)

Codex (chỉ đọc, phiên `01a1f2b0-93d5-74f2-be2d-304e08329e20`) rà độc lập code Phase 3 (sản phẩm, nhóm, thương hiệu, tài
liệu, bộ nhập WordPress, mẫu trang, test T046). Claude dựng lại từng phát hiện kiểm được trên hệ thống thật trước khi sửa.
Sáu lượt trao đổi. Hồi quy: `tests/e2e/ra-soat-codex-p3.spec.ts`, `tests/e2e/thong-so-khong-lot.spec.ts`,
`tests/unit/kiemLot.test.ts`.

## Phát hiện và cách sửa

| Mã | Mức | Vấn đề | Sửa |
|---|---|---|---|
| P3-01 | HIGH | SEO Rank Math (vd "-10°C") lộ ở `<title>`, meta, REST | `seoCongKhaiSanPham`: SEO cũ chỉ dùng khi văn ĐÃ duyệt; không thì câu tự sinh không số. Hook afterRead cho khách |
| P3-02 | HIGH | Alt ảnh WordPress mang thông số | `altAnToan` khi nhập (sửa cả Media cũ); mẫu trang dùng tên sản phẩm cho alt/aria-label; bộ dò xét alt/title/aria-label |
| P3-03 | HIGH | Văn lộ khi `select` bỏ cờ; khách dò giá trị qua lọc/sắp xếp | Quyền ĐỌC TRƯỜNG làm ranh giới (Payload dùng cho where, kể cả qua quan hệ, và sort): văn `req.user ‖ doc.canDuyetVan === false`; thông số, SEO `req.user ‖ doc` |
| P3-04 | HIGH | HTML từ CMS không làm sạch; duyệt được văn còn số liệu; bộ nhập tự công khai văn | `lamSachHtml` khi lưu và khi render; bỏ cờ khi còn số liệu → 400; `canDuyetVan` mặc định true; văn/SEO WordPress luôn chờ duyệt |
| P3-05 | HIGH | Nguồn đổi/mất mà hàng vẫn công khai | `kiemNguon`: một loại nguồn; tài liệu còn, đúng hãng/loại, truy nguyên được. Chặn đổi căn cứ của tài liệu đang làm nguồn; phiên bản cho TaiLieu/ThuongHieu |
| P3-06 | HIGH | 84 alias go/gop không thực thể, ví dụ Skylight, trả 404 | Nhập alias có đích là trang sản phẩm/nhóm sống (45); 39 alias trỏ bài viết để T065; quét `--pham-vi san-pham` |
| P3-07 | HIGH | Nhập lại ghi đè chỉnh sửa, xuất bản nháp | Cập nhật có giới hạn; không ghi slug/xuất bản/tình trạng; bỏ qua bản nháp; `--ghi-de` tường minh; hãng/catalog/TaiLieu hợp nhất |
| P3-08 | MEDIUM | Bỏ sót dòng "nhãn: số" trong tab, SEO | Tab qua cùng bộ tách; `soLieuTrongVan` một nguồn cho cờ, CSV, fixture |
| P3-09 | MEDIUM | Checksum lấy từ bản phục vụ; thiếu tệp vẫn thoát 0 | Hash bản nguồn; kiểm đủ nguồn + phục vụ trước khi ghi, sai → dừng |
| P3-10 | MEDIUM | Nguồn H-series không có link | urlHang = link gốc trong trung tâm tải NovaStar |
| P3-11 | HIGH | T046 đạt giả | Bộ kiểm tách hàm + fixture dương; bảng/JSON-LD so khớp đúng tập hàng; REST/GraphQL/populate/Media/nhóm |
| P3-12 | HIGH | Nội dung trang cần JavaScript (Suspense + `hidden`) | Bỏ Suspense, `export const instant = false` |
| P3-13 | MEDIUM | Trang nhóm cắt 155 sản phẩm | Phân trang `?trang=N` bằng liên kết thường |
| P3-14 | MEDIUM | `?trang` vượt phạm vi trả 200 | Proxy quyết 404 nhờ `soTrang` từ `/api/noi-bo/trang` (cùng snapshot) |
| P3-15/16 | MEDIUM/HIGH | Trần 20 tài liệu; render URL chưa kiểm | `thongSoHopLe` (lib/nguonHopLe) một quy tắc cho trang, JSON-LD, API |
| P3-18 | HIGH | Mô tả nhóm WordPress lộ thông số | `NhomSanPham.canDuyetVan` + quyền đọc trường + SEO tự sinh |
| P3-19 | MEDIUM | Chọn riêng `thongSo` trả rỗng | Hook đọc nội bộ hãng khi select bỏ trường |
| P3-20/24 | MEDIUM/LOW | 301 tới trang phân trang 404 | Mọi nhánh 301 kiểm đích cuối trước khi phát Location |
| P3-21 | HIGH | Guard Media chạy sau khi Payload ghi tệp | Guard ở `beforeOperation` + `beforeDelete`; test upload thật: byte không đổi |
| P3-22 | HIGH | `tepDung`/`urlHang` hợp thức hóa nguồn chưa xác minh | So SHA-256 byte thật trên đĩa với checksum (chỉ hệ thống ghi); urlHang phải thuộc tên miền hãng |
| P3-23 | MEDIUM | Ghi đồng thời CMS ↔ bộ nhập | Đọc lại trong giao dịch; còn lại quản lý bằng quy trình đóng băng biên tập (`docs/nhap-wordpress.md`) |
| P3-25 | HIGH | Bỏ tên miền hãng làm mất hàng dựa vào tài liệu chỉ có URL | Guard kiểm cả hai nhánh nguồn với danh sách cũ/mới |
| Claude | — | Ô thông số lưu `&lt;45 dB(A)` | node-html-parser `textContent` thay `innerText` |

## Kết luận

Lượt 6, Codex: **"Đạt cổng Phase 4 ngoài P3-17. Không còn mục chặn."** (đã chạy hook P3-25 với 6 ca giả lập; kiểm H5 64
hàng, PDF qua Caddy). Nghiệm thu qua Caddy: 70 unit, 71 e2e, quét `--pham-vi san-pham` 883/883, PDF 53/53 khớp SHA-256.

## Quyết định của chủ dự án

- **P3-17 — ĐÃ QUYẾT 20/11: GIỮ NGUYÊN TÊN** (người dùng xác nhận trực tiếp). 93/537 tên WordPress chứa cụm số + đơn vị
  (vd "Máy Phun Khói 1500W", "Đèn chiếu LOGO 50W Outdoor"). Tên là dữ liệu nhận diện sản phẩm — cách sales và khách gọi, và
  là từ khóa tìm kiếm — nên giữ nguyên ở H1, tiêu đề, JSON-LD, API; URL không đổi. Đây là **ngoại lệ có chủ đích** với
  nguyên tắc II, rủi ro chấp nhận: tên ghi sai công suất sẽ hiện tới khi được rà. Việc tiếp: kỹ thuật đối chiếu dần từng
  tên trong `du-lieu/bao-cao/ten-co-thong-so.csv` với tài liệu hãng, tên sai số thì sửa trong CMS (URL giữ nguyên).
  Codex nghiêng về tên hiển thị đã duyệt; quyết định này nằm ngoài cổng theo yêu cầu.

## Sự cố trong lúc kiểm

Một phiên fork chạy song song đã khởi động `next start` cũ ở cổng 3000. Lần test đầu của P3-21 đi qua bản cũ và xóa thật Media
"Catalog Novastar VC Series" trên DB dev (tệp trên đĩa còn). Bộ nhập được sửa để gắn lại tệp cho tài liệu cùng tên đang
thiếu tệp; đã khôi phục 53/53. Fork đã dừng, không còn ghi vào thư mục này.
