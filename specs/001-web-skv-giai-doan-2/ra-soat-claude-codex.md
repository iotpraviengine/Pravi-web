# Rà soát chéo Claude ↔ Codex — 19/11/2026

Codex (codex-cli, chỉ đọc) tự chạy `/speckit-analyze` độc lập, không xem kết quả rà của Claude, rồi hai bên thảo luận
2 lượt. Bản ghi đầy đủ: phiên Codex `01a1f187-6899-7622-af1c-ca4493d11530`.

## Codex bắt được, Claude đã kiểm và xác nhận

- Payload chỉ hỗ trợ Next **16.4.5+** (trang cài đặt Payload); repo đang 16.4.2.
- `next.config.ts` không có `trailingSlash` → Next bỏ `/` cuối, ngược WordPress. Repo đã có `src/proxy.ts` (kế hoạch ghi
  nhầm `middleware.ts`), đang trả 308 và rewrite sang `/vi`.
- `next.config.ts` bật `cacheComponents` → `notFound()` sau khi stream có thể trả HTTP 200.
- Sitemap hiện sinh hreflang vi/en/zh; robots chưa chặn `/admin`.
- Thông số cũ trong mô tả HTML và Custom Product Tabs sẽ lọt ra trang, đi vòng qua quy tắc nguồn.
- Quickstart quét `url-cu.csv` nhưng không task nào tạo file đó; PDF chưa có task chép + đối soát qua Caddy.

## Điểm hai bên đã đổi ý sau thảo luận

| Mục | Codex lượt 1 | Claude | Chốt |
|---|---|---|---|
| C07 xóa vĩnh viễn | CRITICAL | LOW — mục Quy trình của hiến pháp nói về người làm dự án, không phải quyền CMS | **LOW** (Codex đồng ý) |
| C03 quyền đổi URL | CRITICAL | HIGH, tách hai trường hợp | Gỡ trang: **HIGH**, biên tập đề nghị, quản trị duyệt. Đổi slug sau phát hành: **cần Mạnh chốt** |
| E03 chất lượng nhập | HIGH | MEDIUM | Xử lý HTML nhập: **HIGH**; đối soát/shortcode/chạy lại: **MEDIUM** |
| E06 gửi lại email | HIGH | MEDIUM | **HIGH** (Claude đồng ý: chặn nghiệm thu SC-006) |
| I08 hợp đồng form | HIGH | MEDIUM | **MEDIUM** |
| E07 trích trường | HIGH | MEDIUM | **HIGH** theo quy tắc của skill |
| A01 SC-005 | HIGH | Quét toàn bộ ở 390 px | **HIGH**; "100% trang trên máy tính và điện thoại" cần quét toàn bộ 390 + 1440 px, hoặc Mạnh duyệt lấy mẫu |

Codex bổ sung khi thảo luận: `trailingSlash: true` riêng lẻ chưa đủ — cân nhắc `skipTrailingSlashRedirect` để proxy tự
phân giải một bước; snapshot chuyển hướng trong proxy phải tự đồng bộ theo TTL/số phiên bản ở mỗi tiến trình; kiểm cả
301 đã bị Cloudflare cache sau khi đổi slug hoặc quay lui.

## Danh sách sửa chung (đã áp ngày 19/11 — xem phần cuối)

◆ = cần Mạnh quyết định.

| ID | Mức | Việc sửa |
|---|---|---|
| C01, C04 | CRITICAL | Một lần phân giải: chuẩn hóa khóa → tra chuyển hướng → tra registry → một phản hồi 200/301. Một lớp sở hữu chuyển hướng slash. Dành trước `/admin`, `/api`; bảo vệ mọi URL Giữ/Cập nhật (không chỉ URL có lượt nhấp). Slug trùng: một chủ, bên kia nhận slug mới, không 301. |
| C02, C06 | CRITICAL | Một danh mục URL hợp nhất (dump/permalink, báo cáo v2, sitemap, Search Console, Rank Math, PDF), mỗi dòng có thực thể mong đợi. Task chép + kiểm uploads qua Caddy: đủ 53 PDF, kiểu nội dung, checksum. |
| C03 ◆ | CRITICAL/HIGH | Chốt phạm vi đổi slug sau phát hành; luồng gỡ: biên tập đề nghị, quản trị duyệt và chọn đích; áp ở UI và API. |
| C05 | CRITICAL | Kiểm nguồn hãng ở bảng thông số, mô tả, tab cũ, bộ lọc, JSON-LD; tách thông số chưa xác minh khỏi mọi đầu ra công khai. |
| I01–I03, I05 | HIGH | Cổng kỹ thuật đầu tiên: chốt bộ phiên bản (Next ≥ 16.4.5), production build có hai layout, admin/API, catch-all, 301 và 404 thật; snapshot proxy nhiều tiến trình; matcher; đo cập nhật khi cache nóng. |
| I04, I06 | HIGH | `ChuyenHuong.den` là đường dẫn chuẩn; một giao dịch: cập nhật registry → viết lại redirect cũ → tạo redirect mới; kiểm đổi ngược, sửa đồng thời, khôi phục. Thêm loại `cong-trinh`; nghiệm thu sửa đối tác hiện trên site. |
| E01, E02, E04 ◆ | HIGH | Đo RAM/đĩa trước khi chép dữ liệu; tách migrate schema, đồng bộ cuối, khôi phục, chuyển, quay lui; kiểm canonical, noindex, hreflang cũ, 301 cache trên tên miền chính. Mạnh duyệt nâng VPS nếu số đo cần. |
| E05, E06 | HIGH | Đồng bộ quyền xem chuyển hướng, preview có xác thực, audit log; runner job production, thử mất SMTP và restart. |
| I07, A02 | HIGH | Kiểm kê đầu vào (xlsx, dump, sitemap, bản thiết kế) trước; sửa `[P]` file chung (T002/T005); tách nhập nội dung và nối PDF. |
| A01 ◆ | HIGH | Đo thử lô nhỏ; quét toàn bộ theo SC-005 hoặc duyệt lấy mẫu; nối `test:lighthouse`; bài đo nhân viên mới. |
| E07 | HIGH | Trích từng `Entity.field`: `dichKhiGo` từng bộ, `daXoa` nếu tự làm, `wpId`. |
| E03 | HIGH/MEDIUM | Xử lý HTML nhập trước render (HIGH); đối soát 4 bài Cập nhật, shortcode, hai lượt nhập có ghi (MEDIUM). |
| I08, A03 | MEDIUM | Ví dụ số điện thoại, `dienTich ≥ 0`, lỗi không JS vào hợp đồng; phạm vi index tìm kiếm. |
| C07, D01 | LOW | Xóa vĩnh viễn: xác nhận hai bước, kiểm tham chiếu, nhật ký; gom quyền về một ma trận. |

## Kết quả áp dụng (19/11)

Người dùng chốt: biên tập viên được đổi slug sau phát hành (tự 301) → hiến pháp 1.1.0; SC-005 quét toàn bộ trang ở 390 +
1440 px. Claude áp danh sách vào hiến pháp, spec, contracts, data-model, research, plan, quickstart, tasks (viết lại,
97 việc). Codex kiểm thêm 3 lượt:

| Lượt | Codex tìm thấy | Đã sửa |
|---|---|---|
| 3 | 6 nhóm: tham số theo dõi gây 2 bước; đổi ngược slug làm URL thành 404; T008 làm gãy proxy; T009 chưa chạy trên DB sạch; thứ tự slug trùng; số trong câu văn lọt; email trùng; điều kiện tin IP | ✓ |
| 4 | 4 mục: schema tạm cho T009; cờ `--moi-truong`; `seo.moTa` lọt; tiêu chí email | ✓ |
| 5 | 1 mục chữ: email có thể trùng nhiều lần, không chỉ một | ✓ (sửa đúng câu Codex đề xuất) |

Claude tự bắt thêm khi sửa: danh sách "loại công trình" / "khi nào cần" phải lấy đúng form bản duyệt (dòng 253, 257).