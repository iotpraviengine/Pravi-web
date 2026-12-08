# Implementation Plan: Web SKV giai đoạn 2

**Branch**: `001-web-skv-giai-doan-2` | **Date**: 2026-11-19 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-web-skv-giai-doan-2/spec.md`

## Summary

Thay WordPress skv.lighting bằng web Next.js (bản tháng 10) có công cụ quản trị nội dung, chuyển toàn bộ nội dung được
giữ một lần rồi tắt WordPress. Cách làm (xem [research.md](research.md)): Payload CMS 3 cài thẳng vào ứng dụng Next.js 16,
dữ liệu trong PostgreSQL 17, chạy bằng Docker trên VPS SKV hiện tại sau Cloudflare + Caddy. Mọi URL cũ giữ nguyên nhờ một
bảng Đường dẫn + tuyến bắt tất cả ở gốc; ảnh/PDF phục vụ tĩnh ở đúng `/wp-content/uploads/`. Thông số sản phẩm chỉ hiện
khi có nguồn tài liệu hãng. Trang chủ chuyển nguyên bản "từng cảnh" đã duyệt sang React.

## Technical Context

**Language/Version**: TypeScript 5, Node.js 22 LTS (container), React 19.3

**Primary Dependencies**: Next.js **≥ 16.4.5, < 17** (repo đang 16.4.2, phải nâng — yêu cầu của Payload), Payload CMS 3
(bộ phiên bản chốt ở cổng kỹ thuật T009; `@payloadcms/db-postgres`, `@payloadcms/richtext-lexical`,
plugin SEO và search; chuyển hướng tự làm, không dùng plugin redirects), sharp, nodemailer (SMTP), three r170 (cảnh 3D trang chủ)

**Storage**: PostgreSQL 17 (container, mạng Docker nội bộ); ảnh/PDF trên ổ VPS (`/srv/skv-web/uploads` gắn vào
`/wp-content/uploads`, ảnh mới vào `/media`); sao lưu `pg_dump` + thư mục ảnh lên Drive hằng đêm

**Testing**: Playwright (e2e, phân quyền qua API; ca không JS cũ còn chạy nhưng không bắt buộc từ 21/11), axe-core (WCAG 2.2 AA, quét toàn bộ sitemap ở 390 và 1440 px),
Lighthouse CI (LCP/CLS), Vitest (chuẩn hóa URL, vòng đời URL, kiểm số điện thoại, quy tắc thông số), kịch bản quét URL
cũ qua Caddy (mã, `Location`, một bước, thực thể, canonical, robots), đối soát uploads (checksum)

**Target Platform**: Ubuntu 24.04 VPS (4 nhân / 4 GB / 35 GB), Docker Compose, Caddy; trình duyệt điện thoại và máy tính
phổ biến tại Việt Nam

**Project Type**: web application một khối (Next.js + Payload cùng tiến trình)

**Performance Goals**: LCP < 2,5 s trên điện thoại 4G (SC-003), CLS < 0,1 — đo bằng Core Web Vitals người dùng thật, p75 (ADR 0001); trang sản phẩm/bài trả HTML có bộ nhớ đệm,
làm mới ≤ 1 phút sau khi xuất bản; ~1.000 lượt xem/ngày hiện tại, chịu được gấp 10

**Constraints**: không build trên VPS (build trên máy tính → image Docker); sức chứa VPS phải **đo** trước khi chép dữ liệu
lên (điều kiện dừng ở research 9), không dựa vào ước lượng; proxy không truy vấn Postgres mỗi yêu cầu (bản chụp trong
bộ nhớ); mọi chuyển hướng 301 một bước, giữ "/" cuối; mọi URL cũ giữ nguyên (hiến pháp I); thông số chỉ từ tài liệu hãng (II); nội dung đọc được khi chặn JS (V);
mọi bước DNS/Caddy/xóa dữ liệu trên VPS chờ người dùng xác nhận

**Scale/Scope**: 537 sản phẩm, ~522 bài, ~67 nhóm, 5 chuyên mục, ~25 trang, 43 công trình, 53 PDF, ~10.100 ảnh;
~1.430 đường dẫn + chuyển hướng; 2 vai quản trị; chỉ tiếng Việt

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Đối chiếu hiến pháp v1.1.0 ([constitution.md](../../.specify/memory/constitution.md)). Bảng dưới đã cập nhật sau rà soát
chéo Claude ↔ Codex 19/11 ([ra-soat-claude-codex.md](ra-soat-claude-codex.md)): các điểm "Đạt" phụ thuộc vào các cổng
kiểm tra mới trong tasks.md (cổng kỹ thuật T009, danh mục URL hợp nhất, đối soát uploads, chặn thông số lọt).

| Nguyên tắc | Trước Phase 0 | Sau Phase 1 (thiết kế) |
|---|---|---|
| I. Giữ nguyên đường dẫn cũ (NON-NEGOTIABLE) | Đạt có điều kiện: bản tháng 10 dùng `/[lang]/…` và `legacy-redirects.json` gộp 1.497 URL về 79 đích → phải bỏ | **Đạt**: bảng `duong-dan` + `[...duongdan]` ở gốc, ảnh/PDF ở đường dẫn cũ, chuyển hướng một bước, quét 100 % URL ([contracts/duong-dan.md](contracts/duong-dan.md), quickstart 2) |
| I (bổ sung 1.1.0): sau phát hành | — | **Đạt**: đổi slug tự 301 một bước; gỡ trang đã xuất bản do quản trị viên duyệt ([contracts/quyen-quan-tri.md](contracts/quyen-quan-tri.md), data-model Chuyển trạng thái) |
| II. Thông số chỉ từ tài liệu hãng | Đạt | **Đạt**: hàng thông số có `nguon` thuộc tài liệu hãng + `trangThai`; thông số cũ trong mô tả/tab được tách ra khi nhập; mọi đầu ra đọc qua `thongSoCongKhai()`; có bài kiểm bắt thông số lọt ([data-model.md](data-model.md), quickstart 3) |
| III. Tiếng Việt trước | Đạt | **Đạt**: chỉ tiếng Việt, nhãn quản trị tiếng Việt, thông báo lỗi tiếng Việt ([contracts/bao-gia-api.md](contracts/bao-gia-api.md)) |
| IV. Theo thiết kế đã duyệt | Đạt | **Đạt**: trang chủ chuyển nguyên bản "từng cảnh", so ảnh chụp 1440/390 px (quickstart 8) |
| V. Nhanh, dễ dùng (hiến pháp 2.0.0, 21/11: bỏ yêu cầu không JS) | Đạt | **Đạt**: Server Components, axe quét toàn bộ trang ở 390 + 1440 px, Lighthouse, kiểm không JS (quickstart 7) |
| VI. Nội dung tách khỏi code | Đạt (chính là mục tiêu) | **Đạt**: mọi nội dung, kể cả chữ trang chủ và thông tin liên hệ, nằm trong Payload |
| Quy trình: thay đổi máy thật cần xác nhận | Đạt | **Đạt**: môi trường thử noindex, diễn tập ngày chuyển, bước DNS/Caddy chờ xác nhận (research 9) |

Không có vi phạm cần biện minh. Hai mục bỏ ngỏ của hiến pháp (HOSTING, CMS) đã đóng ở v1.0.1 (VPS, Payload).

## Project Structure

### Documentation (this feature)

```text
specs/001-web-skv-giai-doan-2/
├── plan.md              # File này
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── duong-dan.md     # URL công khai, thứ tự xử lý, chuyển hướng
│   ├── bao-gia-api.md   # POST /api/bao-gia
│   └── quyen-quan-tri.md
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks — chưa tạo)
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── (site)/                      # web công khai
│   │   ├── layout.tsx
│   │   ├── page.tsx                 # trang chủ "từng cảnh"
│   │   ├── san-pham/page.tsx        # tất cả nhóm + bộ lọc
│   │   ├── tin-tuc/page.tsx
│   │   ├── cong-trinh/page.tsx
│   │   ├── lien-he/page.tsx
│   │   ├── tim-kiem/page.tsx
│   │   ├── [...duongdan]/page.tsx   # tra bảng duong-dan → mẫu trang
│   │   └── not-found.tsx
│   ├── (payload)/admin/             # trang quản trị Payload
│   ├── api/bao-gia/route.ts
│   ├── sitemap.ts, robots.ts
│   └── llms.txt/                    # giữ từ bản tháng 10
├── collections/                     # SanPham, NhomSanPham, ThuongHieu, BaiViet, ChuyenMuc, Trang,
│                                    # CongTrinh, TaiLieu, Media, YeuCauBaoGia, DuongDan, ChuyenHuong, NguoiDung
├── globals/                         # TrangChu, LienHe
├── access/                          # quanTri, bienTap
├── hooks/                           # sinh duong-dan, 301 khi đổi slug, revalidate tag
├── components/
│   ├── trang-chu/                   # cảnh từng cảnh, HoiTruong3D (client)
│   └── ...                          # tái dùng từ bản tháng 10
├── lib/                             # chuanHoaUrl, tuyenDanhRieng, bangUrl (bản chụp cho proxy), thongSoCongKhai,
│                                    # dinhDangSo, kiemSoDienThoai, guiEmail, gioiHanTanSuat, revalidate
├── fields/                          # truongDungChung (slug, wpId, dichKhiGo, deNghiGo)
├── jobs/                            # guiLaiEmail
├── migrations/                      # migration Postgres của Payload (commit vào git)
├── proxy.ts                         # đã có sẵn — viết lại: một lần phân giải, 301 một bước
└── payload.config.ts
scripts/
├── danh-muc-url/                    # gộp URL cũ từ mọi nguồn → du-lieu/url-cu.csv, chặn dòng chưa phân loại
├── nhap-wordpress/                  # đọc dump MariaDB → Payload (định danh wpId), làm sạch HTML, tách thông số
├── doi-soat-uploads/                # kiểm kê + chép uploads, kiểm checksum qua Caddy
├── quet-url/                        # quét danh mục URL qua Caddy: mã, Location, một bước, thực thể, canonical
└── quet-a11y/                       # axe toàn bộ sitemap theo lô, chạy tiếp được khi dừng giữa chừng
tests/
├── unit/                            # Vitest
├── e2e/                             # Playwright: bao-gia, quan-tri, khong-js
└── a11y/                            # axe, Lighthouse
docker/
├── dev.yml                          # Postgres + Caddy cho máy tính (quét URL/PDF qua Caddy như production)
└── vps/                             # compose + Caddyfile cho VPS
```

Xóa khi làm: `src/app/[lang]/`, `src/i18n/`, `content/en`, `content/zh`, `content/legacy-redirects.json`, `src/app/api/contact`
(thay bằng `api/bao-gia`). Các file JSON trong `content/` thành dữ liệu nhập ban đầu rồi bỏ khỏi đường chạy.

**Structure Decision**: một ứng dụng Next.js duy nhất ở gốc repo (bản tháng 10 đã ở đây) có Payload gắn vào; không tách
frontend/backend vì Payload 3 chạy trong Next và VPS chỉ 4 GB RAM. Script nhập và quét URL ở `scripts/`, chạy từ máy tính.

## Complexity Tracking

Không có vi phạm hiến pháp. Ghi lại hai phần thêm so với bản tháng 10 để người duyệt thấy rõ:

| Phần thêm | Vì sao cần | Phương án đơn giản hơn bị loại vì |
|---|---|---|
| Container PostgreSQL trên VPS | Payload cần cơ sở dữ liệu; nhiều người sửa cùng lúc, sao lưu/khôi phục chuẩn | SQLite: khóa ghi khi nhiều người sửa, công cụ sao lưu kém quen; file JSON trong git: biên tập viên không lập trình không sửa được (hiến pháp VI) |
| Bảng `duong-dan` + middleware | URL cũ đều ở cấp gốc, nhiều loại nội dung dùng chung không gian slug | Thư mục route cố định (`/san-pham/[slug]`): đổi toàn bộ URL cũ, vi phạm hiến pháp I |
