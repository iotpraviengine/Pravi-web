---

description: "Danh sách việc cho Web SKV giai đoạn 2"
---

# Tasks: Web SKV giai đoạn 2

**Input**: Tài liệu thiết kế trong `/specs/001-web-skv-giai-doan-2/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/](contracts/), [quickstart.md](quickstart.md); hiến pháp v1.1.0; [ra-soat-claude-codex.md](ra-soat-claude-codex.md)

**Tests**: đặc tả không yêu cầu TDD. Chỉ có các việc kiểm tra mà hiến pháp (I, II, V, quy trình) và quickstart bắt buộc.
Riêng vòng đời URL (T019) và chuẩn hóa URL (T014) viết test đơn vị cùng lúc với code vì đây là chỗ dễ vi phạm nguyên tắc I.

**Organization**: chia theo câu chuyện người dùng để làm và kiểm từng phần riêng. Viết lại 19/11 sau rà soát chéo
Claude ↔ Codex: thêm cổng kỹ thuật, danh mục URL hợp nhất, đối soát uploads, chặn thông số lọt, luồng đề nghị/duyệt gỡ,
các bước chuyển và quay lui.

## Format: `[ID] [P?] [Story] Mô tả`

- **[P]**: làm song song được (khác file, không chờ việc chưa xong)
- **[Story]**: US1…US5 theo spec.md
- **◆**: cần người dùng quyết định hoặc xác nhận trước khi làm
- Đường dẫn tính từ gốc repo `thu-speckit/` (ứng dụng Next.js một khối, xem plan.md)

---

## Phase 1: Setup và cổng kỹ thuật

**Purpose**: chốt phiên bản, chứng minh kiến trúc chạy được trên bản production trước khi dựng gì thêm

- [X] T001 Chạy `npm install` theo `package.json` hiện có, đọc hướng dẫn Next 16 trong `node_modules/next/dist/docs/` như AGENTS.md yêu cầu; ghi vào `docs/ghi-chu-next16.md`: Proxy (`src/proxy.ts`, runtime, giới hạn cache trong Proxy), `trailingSlash` + `skipTrailingSlashRedirect`, route group, `cacheComponents` và mã trạng thái của `notFound()` khi streaming
- [X] T002 Kiểm kê đầu vào vào `docs/dau-vao.md` (vị trí, phiên bản, ngày chụp): `Bao-cao-don-dep-web-SKV-dep-v2.xlsx` (chỉ đọc, không ghi đè), `don-dep-web/du-lieu.json`, dump MariaDB mới nhất, thư mục `wp-content/uploads`, sitemap WordPress 18/11, xuất Search Console 16 tháng, 30 chuyển hướng Rank Math, danh sách 53 PDF, và **một** file trang chủ bản duyệt làm chuẩn so sánh; chép bản chụp chỉ đọc vào `du-lieu/nguon/` (thêm vào `.gitignore`)
- [X] T003 Nâng Next lên ≥ 16.4.5 (< 17) cùng `eslint-config-next`, cài Payload 3 (`payload`, `@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/richtext-lexical`, plugin SEO, plugin search; KHÔNG cài plugin redirects), nodemailer; ghim phiên bản chính xác, kiểm peer dependencies với React 19.3; ghi bộ phiên bản và kết luận "Payload có xóa mềm sẵn không" vào `docs/ghi-chu-payload.md` — sửa `package.json`
- [X] T004 [P] Tạo `docker/dev.yml`: PostgreSQL 17 (cổng chỉ 127.0.0.1) + Caddy `:8080` phục vụ `/wp-content/uploads` và `/media` tĩnh từ `du-lieu/uploads`, còn lại proxy về `:3000` — giống production
- [X] T005 [P] Viết `.env.example` mới: `DATABASE_URL`, `PAYLOAD_SECRET`, `SMTP_HOST/PORT/USER/PASS`, `MAIL_TO`, `SITE_URL`, `UPLOADS_DIR` — giá trị giả
- [X] T006 Cài Vitest, Playwright, `@axe-core/playwright`, `@lhci/cli`; thêm script `test`, `test:e2e`, `test:nojs`, `test:lighthouse`, `quet:a11y`, `quet:url`, `danh-muc-url`, `doi-soat-uploads`, `nhap:wp`, `nhap:wp:so-sanh` vào `package.json` (sau T003 vì cùng file)
- [X] T007 Tạo `src/payload.config.ts` (adapter Postgres, Lexical, quản trị tiếng Việt, migrations ở `src/migrations/`), route group `src/app/(payload)/` theo scaffold đúng bản Payload đã chốt (layout, `admin/[[...segments]]`, `api/[...slug]`, import map), bọc `next.config.ts` bằng `withPayload`
- [X] T008 (Đã làm 19/11: vì gần như toàn bộ giao diện tháng 10 phụ thuộc `src/i18n`, đã cất cả `[lang]`, `i18n`, các component và lib dùng i18n, `api/contact`, `llms.txt`, `sitemap.ts`, proxy cũ vào `_bo/thang-10/` bằng `git mv` để dùng làm mẫu khi dựng lại ở US2/US3; `(site)` hiện có layout + trang chủ tạm) Chuyển trang công khai sang `src/app/(site)/` với `layout.tsx` riêng; đặt `trailingSlash: true`, `skipTrailingSlashRedirect: true`, `skipProxyUrlNormalize: true` trong `next.config.ts` (theo `docs/ghi-chu-next16.md`; proxy cho qua yêu cầu RSC có header `rsc`/`next-router-prefetch`); chuyển `src/app/[lang]/`, `src/i18n/`, `content/en/`, `content/zh/`, `content/legacy-redirects.json` vào `_bo/` (không xóa vĩnh viễn); **cùng lúc** thay `src/proxy.ts` bằng bản tạm chỉ chuẩn hóa chữ hoa/dấu "/" (không import `@/i18n` hay file redirect cũ) và dọn mọi import tới các thư mục đã chuyển, để bản dựng không gãy giữa T008 và T021
- [X] T009 **Cổng kỹ thuật** (ĐẠT 19/11, chạy lại ĐẠT trên Node 24.22.3 — `docs/cong-ky-thuat.md`) trên **DB sạch**: tạo schema tạm cho cổng — collection auth tối thiểu `src/collections/NguoiDung.ts` (bản đầu, T010 hoàn thiện), collection thử `src/collections/_CongThu.ts` (slug một/nhiều tầng), route POST thử `src/app/api/bao-gia/route.ts` (trả 200 giả, T052 thay) — rồi `payload migrate:create cong-ky-thuat`, `payload migrate` trên Postgres trống, chạy `scripts/fixture-cong/index.ts` (tạo tài khoản quản trị từ biến môi trường, một tài liệu thử mỗi loại có slug một và nhiều tầng, một chuyển hướng thử, route `[...duongdan]` tạm đọc fixture); `npm run build && npm run start`, kiểm theo quickstart 1 và mục "Việc cho T009" trong `docs/ghi-chu-next16.md` (biến module trong proxy có giữ giữa yêu cầu không → chọn phương án bảng URL A/B/C; `/`, `/admin` đăng nhập, REST Payload, POST giả tới `/api/bao-gia`, tuyến cố định, slug một và nhiều tầng qua catch-all tạm, 301 một bước từ proxy tạm, **mã HTTP 404 thật** với `cacheComponents`); ghi kết quả `docs/cong-ky-thuat.md`. Không sang Phase 2 khi chưa đạt

---

## Phase 2: Foundational (điều kiện cho mọi câu chuyện)

**⚠️ CRITICAL**: chưa xong phase này thì chưa làm câu chuyện nào

- [X] T010 Tạo `src/collections/NguoiDung.ts` (auth, khóa tạm sau 5 lần sai) với `data-model.md` NguoiDung.vaiTro, và `src/collections/NhatKy.ts` (chỉ thêm) với `data-model.md` NhatKy.hanhDong; hàm `ghiNhatKy()` dùng chung cho mọi điểm ghi trong [contracts/quyen-quan-tri.md](contracts/quyen-quan-tri.md) (đổi slug, đề nghị/duyệt/từ chối gỡ, xóa vĩnh viễn, sửa chuyển hướng, xuất báo giá, sửa cấu hình)
- [X] T011 [P] Viết hàm quyền `src/access/quanTri.ts`, `src/access/bienTap.ts`, `src/access/congKhai.ts` (khách chỉ đọc bản đã xuất bản) theo ma trận [contracts/quyen-quan-tri.md](contracts/quyen-quan-tri.md); mọi collection tạo sau gắn quyền ngay lúc tạo
- [X] T012 [P] Tạo `src/collections/Media.ts` trỏ vào file có sẵn, không tải lại, với `data-model.md` Media.duongDanCu, Media.alt, Media.altTuDong; ảnh mới lưu vào `/media`
- [X] T013 [P] Viết `src/lib/tuyenDanhRieng.ts`: danh sách tuyến cố định + dành riêng (`admin`, `api`, `san-pham`, `tin-tuc`, `cong-trinh`, `lien-he`, `tim-kiem`, `_next`…) theo [contracts/duong-dan.md](contracts/duong-dan.md)
- [X] T014 [P] Viết `src/lib/chuanHoaUrl.ts` (khóa tra: giải mã `%xx`, chữ thường, bỏ `/` đầu cuối, bỏ `utm_*`/`fbclid`/`gclid`; URL chuẩn có `/` cuối, trừ tệp có đuôi) và `tests/unit/chuanHoaUrl.test.ts` với các biến thể trong Edge Cases của spec.md
- [X] T015 Tạo `src/fields/truongDungChung.ts` (slug, wpId, dichKhiGo, deNghiGo, daXoa nếu T003 kết luận cần tự làm) theo mục "Trường dùng chung" của `data-model.md`; slug kiểm không trùng `tuyenDanhRieng`. Nếu phải tự làm thùng rác, mỗi task tạo collection trích thêm `<Bộ>.daXoa` của bộ đó (SanPham.daXoa, NhomSanPham.daXoa, BaiViet.daXoa, ChuyenMuc.daXoa, Trang.daXoa, CongTrinh.daXoa) (depends T013)
- [X] T016 Tạo `src/collections/DuongDan.ts` (chỉ hệ thống ghi) với `data-model.md` DuongDan.slug, DuongDan.loai, DuongDan.tro
- [X] T017 Tạo `src/collections/ChuyenHuong.ts` (quản trị sửa, biên tập chỉ xem) với `data-model.md` ChuyenHuong.tu, ChuyenHuong.den, ChuyenHuong.lyDo (gồm `xoa-han` → 410, không có `den`); kiểm "cấm chuỗi" và "`tu` không trùng slug đang có" ở **cuối giao dịch**
- [X] T018 [P] Tạo bảng số phiên bản URL `src/collections/PhienBanUrl.ts` (làm dạng global một hàng, tăng sau mỗi giao dịch đổi URL)
- [X] T019 Viết `src/hooks/vongDoiUrl.ts` theo mục "Chuyển trạng thái" của `data-model.md`, mỗi thao tác một giao dịch (Payload `req.transactionID`): xuất bản lần đầu; đổi slug (cập nhật DuongDan → viết lại `den` cũ → xóa bản ghi có `tu` = slug mới → tạo bản ghi cũ → mới → nhật ký); chuyển về nháp chỉ quản trị kèm `dichKhiGo`; đề nghị gỡ; duyệt gỡ; khôi phục; tăng PhienBanUrl. Test `tests/unit/vongDoiUrl.test.ts`: X→A rồi A→B ra X→B và A→B; A→B rồi đổi về A ra **A trả 200, B→A, X→A** (không vòng); duyệt gỡ thiếu đích bị chặn; khôi phục; hai người đổi cùng lúc (một bên thất bại sạch); lỗi giữa chừng quay lại toàn bộ (depends T015–T018)
- [X] T020 Viết `src/lib/bangUrl.ts`: bản chụp bảng ChuyenHuong + DuongDan trong bộ nhớ mỗi tiến trình, kiểm PhienBanUrl mỗi 30 giây, nạp một lần cho yêu cầu đồng thời, khởi động lạnh chờ nạp, Postgres lỗi dùng bản cuối còn tốt hoặc 503; endpoint `src/app/api/noi-bo/lam-moi-url/route.ts` (chỉ gọi nội bộ) làm mới sớm; test chạy hai tiến trình `tests/unit/bangUrl.test.ts` (depends T018)
- [X] T021 Viết lại `src/proxy.ts` theo thứ tự trong [contracts/duong-dan.md](contracts/duong-dan.md): bỏ qua tuyến hệ thống (matcher), tính khóa → tra chuyển hướng → tra DuongDan/tuyến cố định → **một** phản hồi 301 hoặc cho qua; mã 301; bỏ rewrite `/vi` cũ (depends T013, T014, T020)
- [X] T022 Viết `src/app/(site)/[...duongdan]/page.tsx`: tra DuongDan, gọi `notFound()` **trước** mọi Suspense, dựng mẫu theo `loai`; `generateMetadata` đặt canonical = URL chuẩn và `<meta name="skv:id">`; không đặt `loading.tsx` phía trên tuyến này (depends T016)
- [X] T023 [P] (Đã có hàm + tag; gắn vào mẫu trang khi bật "use cache" ở Phase 3) Viết `src/lib/revalidate.ts`: tag cho từng đầu ra (tài liệu theo loại + id, tra slug, kết quả không tìm thấy, danh sách, global, sitemap, tìm kiếm), gọi sau khi giao dịch commit
- [X] T024 [P] Dựng khung giao diện dùng chung `src/app/(site)/layout.tsx`: đầu trang, chân trang, font Familjen Grotesk, token màu từ bản "từng cảnh"; thêm `src/lib/dinhDangSo.ts` (`Intl.NumberFormat('vi-VN')`: 2,5; 1.600) cho mọi số hiển thị (hiến pháp III)
- [X] T025 (Một phần — rà soát Codex SKV-23: khung + nạp dump + đếm xong; `--so-sanh` làm ở T070, `--uploads` ở T042, hiện trả mã lỗi "chưa hỗ trợ") Viết khung script nhập `scripts/nhap-wordpress/index.ts`: đọc dump MariaDB (DB tạm trong Docker), tìm bản ghi theo `wpId` để cập nhật thay vì tạo mới, in bảng đếm; tham số `--dump`, `--uploads`, `--chi-dem`; lệnh `nhap:wp:so-sanh` chạy hai lượt có ghi trên bản sao DB rồi so từng bản ghi
- [X] T026 [P] Viết `scripts/nhap-wordpress/danhSachBo.ts` đọc báo cáo dọn dẹp v2 (chỉ đọc): Giữ/Cập nhật/Gộp/Gỡ, đích đã duyệt, cột "Còn bán?" (trống = còn bán)
- [X] T027 [P] (Một phần — hàm làm sạch xong có test; báo cáo html.csv theo từng thực thể xuất khi chạy nhập ở Phase 3) Viết `scripts/nhap-wordpress/lamSachHtml.ts`: xử lý shortcode WordPress (thay hoặc bỏ có log), bỏ script/iframe lạ/thuộc tính sự kiện, liên kết nội bộ tuyệt đối → tương đối, xuất báo cáo shortcode và liên kết hỏng `du-lieu/bao-cao/html.csv`
- [X] T028 (Script xong 19/11; lần chạy đầu DỪNG đúng thiết kế: 370 URL cần người dùng quyết — xem du-lieu/bao-cao/danh-muc-url-tom-tat.md) Viết `scripts/danh-muc-url/index.ts` → `du-lieu/url-cu.csv`: gộp URL từ permalink trong dump, báo cáo v2, sitemap 18/11, Search Console, Rank Math, 53 PDF; mỗi dòng có `url`, nguồn, phân loại (giu | cap-nhat | go | gop | xoa-han | tep), thực thể mong đợi (`loai:wpId`) hoặc đích; **dừng với mã lỗi** nếu còn dòng chưa phân loại hoặc nguồn chưa đối soát (depends T026)
- [X] T029 Viết `scripts/quet-url/index.ts`: đọc `url-cu.csv`, gọi từng URL không theo chuyển hướng qua `--goc` (mặc định Caddy :8080); kiểm mã, `Location`, đúng một bước, đích trả 200, thực thể (`skv:id`), canonical, `noindex` (meta + header) theo cờ `--moi-truong thu|chinh` (thử: bắt buộc có; chính: bắt buộc không); thử biến thể cho 50 URL ngẫu nhiên (chữ hoa/thiếu "/" → một 301; `utm_*` → 200 với canonical sạch); `--kiem-tuyen-co-dinh` đối chiếu URL Giữ/Cập nhật với danh sách `tuyenDanhRieng` (T013 — theo danh sách, không cần tuyến đã dựng); xuất `du-lieu/bao-cao/quet-url.csv`
- [X] T030 (Script xong; chạy thật khi có thư mục ảnh ~5 GB) Viết `scripts/doi-soat-uploads/index.ts`: kiểm kê `wp-content/uploads` (đường dẫn, kích thước, sha256), chép sang `du-lieu/uploads`, rồi gọi qua Caddy kiểm đủ 53 PDF và mọi ảnh được nội dung tham chiếu: 200, đúng `Content-Type`, đúng sha256; xuất `du-lieu/bao-cao/uploads.csv`

**Checkpoint**: đăng nhập `/admin` được; đổi slug/gỡ thử trên dữ liệu giả cho ra đúng một 301; quét URL và đối soát uploads chạy được

---

## Phase 3: User Story 1 - Khách từ Google vào đúng trang sản phẩm cũ (Priority: P1) 🎯 MVP

**Goal**: 537 sản phẩm còn bán mở ở đúng URL cũ, thông số chỉ hiện khi có nguồn hãng, 23 sản phẩm ngừng bán chuyển 301

**Independent Test**: quickstart 3 (phần sản phẩm, nhóm), 4 (PDF catalog), 5 — 100 % đúng, không thông số nào lọt

### Implementation for User Story 1

- [X] T031 [P] [US1] Tạo `src/collections/ThuongHieu.ts` với `data-model.md` ThuongHieu.vaiTro, ThuongHieu.trongTam, ThuongHieu.dangBan, ThuongHieu.tenMienHang, ThuongHieu.hienTrangChu
- [X] T032 [P] [US1] Tạo `src/collections/NhomSanPham.ts` gắn trường dùng chung + hook T019 với `data-model.md` NhomSanPham.slug, NhomSanPham.wpId, NhomSanPham.dichKhiGo, NhomSanPham.deNghiGo, NhomSanPham.cha
- [X] T033 [P] [US1] Tạo `src/collections/TaiLieu.ts` với `data-model.md` TaiLieu.loai, TaiLieu.file, TaiLieu.hang, TaiLieu.checksum
- [X] T034 [US1] Tạo `src/collections/SanPham.ts` gắn trường dùng chung + hook T019, phiên bản nháp, với `data-model.md` SanPham.ten, SanPham.slug, SanPham.wpId, SanPham.dichKhiGo, SanPham.deNghiGo, SanPham.thuongHieu, SanPham.nhom, SanPham.trangThai, SanPham.thayThe, SanPham.moTaNgan, SanPham.noiDung, SanPham.noiDungGoc, SanPham.canDuyetVan (depends T031–T033)
- [X] T035 [US1] Thêm `data-model.md` SanPham.thongSo vào `src/collections/SanPham.ts`: hook chặn xuất bản khi hàng `da-doi-chieu` thiếu nguồn hoặc nguồn không hợp lệ theo **loại nguồn** (tai-lieu: hãng + loại tài liệu; url: tên miền hãng); suy `data-model.md` SanPham.boLoc từ hàng đã đối chiếu; test `tests/unit/thongSo.test.ts`
- [X] T036 [US1] Viết `src/lib/thongSoCongKhai.ts`: hàm duy nhất trả thông số cho mọi đầu ra công khai (trang, bộ lọc, JSON-LD, tìm kiếm) — chỉ hàng `da-doi-chieu`
- [X] T037 [P] [US1] Viết nhập thương hiệu từ `content/brands.json` trong `scripts/nhap-wordpress/thuongHieu.ts` (kèm `tenMienHang` cho 6 hãng trọng tâm) — *Làm 19/11 trong `sanPham.ts` (nhapThuongHieu, 22 hãng). Còn: `tenMienHang` mới điền cho NovaStar, PixelHue (chắc chắn); 4 hãng trọng tâm còn lại chờ nhân viên xác nhận tên miền chính thức.*
- [X] T038 [US1] Viết nhập nhóm sản phẩm (`product_cat`, SEO Rank Math) trong `scripts/nhap-wordpress/nhomSanPham.ts`; danh mục rỗng còn lượt nhấp (Đèn Skylight, Đèn Tạo Hiệu Ứng) thành ChuyenHuong `lyDo = gop` về Đèn Sân Khấu — *Làm 19/11 trong `sanPham.ts` (nhapNhom, 74 nhóm). Đèn Skylight đang "Tạm giữ" theo quyết định 19/11 nên chưa thành ChuyenHuong gop.*
- [X] T039 [US1] ◆ (Đã duyệt 19/11 — quyết định nằm ở `scripts/danh-muc-url/quyet-dinh.json`, phần slugTrung; script nhập T040 đọc từ đó) Lập `du-lieu/xung-dot-slug.csv` cho 2 slug trùng (`man-hinh-led-dan-kinh`, `may-phun-kim-tuyen`) theo [contracts/duong-dan.md](contracts/duong-dan.md) — bên giữ URL, slug mới cho bên kia, không 301 — trình người dùng duyệt **trước lần nhập sản phẩm đầu tiên** (T040)
- [X] T040 [US1] Viết nhập sản phẩm trong `scripts/nhap-wordpress/sanPham.ts`: tên, slug, nhóm, ảnh, SEO Rank Math; mô tả và Custom Product Tabs qua T027 rồi **tách bảng thông số và dòng "tên: giá trị đơn vị"** sang `thongSo` `chua-doi-chieu`, lưu HTML gốc vào `noiDungGoc`; liệt kê số + đơn vị còn sót trong câu văn, `moTaNgan`, `seo.moTa` vào `du-lieu/bao-cao/thong-so-trong-van.csv` và đặt `canDuyetVan = true` cho sản phẩm đó (khi đó `seo.moTa` công khai thay bằng câu tự sinh không có số: "<tên> — <hãng>, <nhóm>. Liên hệ SKV để nhận tư vấn và báo giá."); bỏ 23 sản phẩm ngừng bán và tạo ChuyenHuong `lyDo = go` tới đích đã duyệt (depends T025, T027, T034, T038, T039) — *Làm 19/11: 537 sản phẩm, 20.866 hàng chưa đối chiếu, 535 sản phẩm `canDuyetVan` (bắt cả giá trị chưa đối chiếu có đơn vị lạ và dòng "nhãn: số"); 24 ChuyenHuong cho sản phẩm/nhóm gỡ ở `chuyenHuongSanPham.ts`; nhập lại không ghi đè hàng đã đối chiếu.*
- [X] T041 [US1] Nhập 4 trang NovaStar H-series đã soát 17/11 thành hàng `da-doi-chieu` có nguồn tài liệu hãng trong `scripts/nhap-wordpress/thongSoDaSoat.ts` — *264 hàng cho H2/H5/H9/H15, nguồn 4 TaiLieu datasheet NovaStar (V1.17.0 / V1.15.0); dữ liệu chụp ở `du-lieu/nguon/doi-chieu-H-series/`.*
- [X] T042 [US1] Chạy T030 cho uploads; nhập 53 PDF vào TaiLieu (đường dẫn gốc, checksum) và gắn với sản phẩm trong `scripts/nhap-wordpress/taiLieu.ts` (phần gắn với bài làm ở T067) — *ĐẠT 19/11: 53 PDF tải từ skv.lighting (52,9 MB, người dùng đồng ý) vào `du-lieu/uploads`, đối soát T030 qua Caddy 0/53 lỗi; 53 TaiLieu có checksum SHA-256, 70 sản phẩm có catalog. Ảnh vẫn chờ thư mục uploads đầy đủ.*
- [X] T043 [US1] Viết mẫu `src/components/mau-trang/TrangSanPham.tsx`: tên, mã, hãng, nhóm, ảnh (không phóng quá cỡ gốc), bảng thông số qua `thongSoCongKhai()` (số qua `dinhDangSo`), ô thiếu ghi "chưa có tài liệu hãng", liên kết tài liệu hãng, catalog PDF, sản phẩm liên quan, nút liên hệ; `trangThai = ngung-ban` hiện nhãn "Đã ngừng kinh doanh" + thẻ `thayThe`; `noiDung` đã sạch thông số
- [X] T044 [P] [US1] Viết mẫu `src/components/mau-trang/TrangNhomSanPham.tsx` (thẻ sản phẩm, nhóm con)
- [X] T045 [US1] Nối hai mẫu vào `src/app/(site)/[...duongdan]/page.tsx`
- [X] T046 [US1] Viết `tests/e2e/thong-so-khong-lot.spec.ts` dùng fixture chứa **chính các giá trị chưa đối chiếu** của từng sản phẩm, lấy từ **cả** `thongSo` `chua-doi-chieu` **và** `du-lieu/bao-cao/thong-so-trong-van.csv` (bỏ các giá trị trùng tên model): HTML trang, `moTaNgan`, thẻ mô tả SEO, JSON-LD, kết quả lọc và kết quả tìm kiếm không chứa giá trị nào trong đó; sản phẩm `canDuyetVan` chưa duyệt không hiện `noiDung` — *ĐẠT 19/11: 537 trang, 14.631 giá trị; thêm kiểm API REST công khai (hook afterRead lọc hàng chưa đối chiếu, văn chưa duyệt). Bộ lọc và tìm kiếm kiểm khi dựng xong.*
- [X] T047 [US1] Chạy T028 rồi T029 với `--moi-truong thu --kiem-tuyen-co-dinh` trên phần sản phẩm + nhóm + PDF catalog của `url-cu.csv` qua Caddy; sửa tới khi 100 % đạt — *ĐẠT 19/11: 838/838 URL (sản phẩm, nhóm, 53 PDF, 24 chuyển hướng gỡ, biến thể).* *Rà soát Codex Phase 3 (6 lượt, 25 phát hiện) đạt cổng 19/11 — docs/ra-soat-code-codex-p3.md.*

**Checkpoint**: US1 chạy và kiểm được riêng — bản MVP

---

## Phase 4: User Story 2 - Khách mới hiểu SKV và liên hệ ngay (Priority: P1)

**Goal**: trang chủ "từng cảnh" chạy từ dữ liệu Payload; gọi/Zalo ở mọi trang; form báo giá không mất yêu cầu

**Independent Test**: quickstart 7 và 10

**Rà soát code Claude ↔ Codex (20/11)**: 5 lượt, 23 phát hiện (P4-01…P4-23) đã sửa, không còn mục chặn trước Phase 5 — biên bản `docs/ra-soat-code-codex-p4.md`. Còn nghiệm thu triển khai T075, T088.

### Implementation for User Story 2

- [X] T048 [P] [US2] Tạo global `src/globals/TrangChu.ts` (chữ đầu trang, chú thích công trình, khối sản phẩm, video, ô "Chờ sếp điền"), `src/globals/LienHe.ts` (hotline, Zalo, email, địa chỉ, MST, mạng xã hội) và `src/globals/CauHinh.ts` (chỉ quản trị: email nhận thông báo báo giá; sửa thì `ghiNhatKy` — khóa SMTP vẫn ở biến môi trường)
- [X] T049 [P] [US2] Tạo `src/collections/YeuCauBaoGia.ts` (khách không đọc được; biên tập xem/xử lý; chỉ quản trị xuất) với `data-model.md` YeuCauBaoGia.soDienThoai, YeuCauBaoGia.loaiCongTrinh, YeuCauBaoGia.dienTich, YeuCauBaoGia.khiNaoCan, YeuCauBaoGia.ipBam, YeuCauBaoGia.trangThai, YeuCauBaoGia.email; nút "Xuất CSV" chỉ quản trị, mỗi lần xuất `ghiNhatKy`
- [X] T050 [P] [US2] Viết `src/lib/kiemSoDienThoai.ts` + `tests/unit/kiemSoDienThoai.test.ts` dùng đúng bảng ví dụ hợp lệ/không hợp lệ của [contracts/bao-gia-api.md](contracts/bao-gia-api.md)
- [X] T051 [P] [US2] Viết `src/lib/gioiHanTanSuat.ts` (5 lần/10 phút; chỉ tin `CF-Connecting-IP` khi yêu cầu đến từ Caddy **và** Caddy chỉ nhận kết nối từ dải IP Cloudflare — cấu hình ở T088; trên máy tính dùng IP kết nối) và `src/lib/guiEmail.ts` (nodemailer SMTP, giới hạn thời gian 15 giây)
- [X] T052 [US2] Viết `src/app/api/bao-gia/route.ts` đúng [contracts/bao-gia-api.md](contracts/bao-gia-api.md): JSON và form không JS (303 / trả lại form 422), trường bẫy, danh sách cố định, `dienTich` 0–10.000, lưu trước rồi gửi email, mã 200/422/429/500 (depends T049–T051)
- [X] T053 [US2] Viết `src/jobs/guiLaiEmail.ts` theo `data-model.md` YeuCauBaoGia.email (quét mỗi phút; nhận việc nguyên tử bằng `dangGuiDen`; khóa hết hạn sau 2 phút, tách khỏi nhịp quét; `Message-ID` cố định theo id yêu cầu; bảo đảm ít nhất một lần, ghi rõ trong `docs/van-hanh-vps.md`; tăng `lanThu`, ghi `loiCuoi`) và cấu hình chạy job trong container production (`src/payload.config.ts` jobs autoRun hoặc tiến trình riêng — chốt theo tài liệu bản Payload đã ghim) — *Làm 20/11: quét trong `src/instrumentation.ts` (không dùng Payload jobs — lý do ở docs/van-hanh-vps.md).*
- [X] T054 [US2] Chuyển cảnh trang chủ từ bản duyệt ghi trong `docs/dau-vao.md` sang `src/components/trang-chu/` (Server Component cho chữ, Client Component cho canvas/video), dữ liệu từ global TrangChu, khối đối tác đọc ThuongHieu `hienTrangChu`; giữ nút dừng và phương án giảm chuyển động — *Làm 20/11: root layout riêng `src/app/(trang-chu)` chỉ nạp CSS bản duyệt; markup từ global TrangChu/LienHe; 10 đối tác theo bản duyệt (`hienTrangChu`); `canh.ts` chép nguyên hiệu ứng, form gửi thật.*
- [X] T055 [US2] Chuyển `hoi-truong-3d.js` thành `src/components/trang-chu/HoiTruong3D.tsx` (client, tải lười three r170 từ npm), rơi về canvas 2D khi không có WebGL hoặc bật giảm chuyển động
- [X] T056 [US2] Viết `src/app/(site)/page.tsx` và `src/components/FormBaoGia.tsx` (gửi được không JS, lỗi tiếng Việt cạnh ô, tóm tắt lỗi, `aria-live`)
- [X] T057 [P] [US2] Thêm thanh gọi + Zalo cố định trên điện thoại vào `src/app/(site)/layout.tsx` từ global LienHe (vùng chạm ≥ 44 px, ẩn ở đầu trang và cạnh form như bản duyệt); khi thanh ẩn, đầu trang trên điện thoại vẫn có link `tel:` và Zalo trong tối đa 2 lần chạm
- [X] T058 [P] [US2] Viết `src/app/(site)/lien-he/page.tsx` + `src/app/(site)/lien-he/da-nhan/page.tsx`; chuyển `src/app/api/contact/` vào `_bo/`
- [X] T059 [US2] Viết `tests/e2e/bao-gia.spec.ts` theo quickstart 7 (gồm ngắt SMTP rồi bật lại → được gửi ở lượt quét kế tiếp sau khi bản ghi đủ điều kiện nhận lại; khởi động lại container giữa chừng → không mất yêu cầu, chấp nhận có thể gửi trùng nếu SMTP đã nhận thư trước khi DB ghi `daGui`; đo mốc 1 phút khi SMTP hoạt động) và `tests/e2e/trang-chu.spec.ts` (1440/1024/390 px so với bản duyệt, 0 lỗi console, không tràn ngang, gọi/Zalo ≤ 2 chạm) — *Làm 20/11: bao-gia.spec (hộp thư SMTP giả, ngắt/bật SMTP, khóa hết hạn) + trang-chu.spec (3 khổ, console, tràn ngang, ≤2 chạm, không JS). So hình với bản duyệt: ảnh chụp du-lieu/bao-cao/trang-chu-*.png, xem bằng mắt.*

**Checkpoint**: US1 và US2 đều chạy độc lập

---

## Phase 5: User Story 3 - Khách đọc bài viết và công trình ở địa chỉ cũ (Priority: P2)

**Goal**: 522 bài, ~25 trang, 43 công trình, PDF đính kèm bài ở đúng đường dẫn cũ; bài gộp chuyển 301

**Independent Test**: quickstart 3 (phần bài, trang, chuyên mục, công trình), 4 (PDF đính kèm bài)

**Phụ thuộc thật**: cần `TaiLieu` (T033) và các sản phẩm đã nhập (T040) để gắn PDF và sản phẩm liên quan

### Implementation for User Story 3

- [X] T060 [P] [US3] Tạo `src/collections/ChuyenMuc.ts` gắn trường dùng chung + hook T019 với `data-model.md` ChuyenMuc.slug, ChuyenMuc.wpId, ChuyenMuc.dichKhiGo, ChuyenMuc.deNghiGo — *ĐẠT 20/11: `src/collections/ChuyenMuc.ts`, trang danh sách bài phân trang ?trang= (proxy đếm số trang).*
- [X] T061 [P] [US3] Tạo `src/collections/BaiViet.ts` gắn trường dùng chung + hook T019, phiên bản nháp, với `data-model.md` BaiViet.slug, BaiViet.wpId, BaiViet.dichKhiGo, BaiViet.deNghiGo, BaiViet.ngayDang, BaiViet.chuyenMuc, BaiViet.sanPhamLienQuan — *ĐẠT 20/11: `src/collections/BaiViet.ts` (nháp, thùng rác, tepDinhKem, sanPhamLienQuan, SEO).*
- [X] T062 [P] [US3] Tạo `src/collections/Trang.ts` gắn trường dùng chung + hook T019 với `data-model.md` Trang.slugDayDu, Trang.wpId, Trang.dichKhiGo, Trang.deNghiGo — *ĐẠT 20/11: `src/collections/Trang.ts`; `slugDayDu` = trường `slug` ghi đủ đường dẫn (một trường, không lưu hai nơi).*
- [X] T063 [P] [US3] Tạo `src/collections/CongTrinh.ts` với `data-model.md` CongTrinh.buocDiemAnh, CongTrinh.dienTich, CongTrinh.nam, CongTrinh.baiViet; khi không có `baiViet` thì bắt buộc `data-model.md` CongTrinh.slug, CongTrinh.wpId, CongTrinh.dichKhiGo, CongTrinh.deNghiGo và gắn hook T019 (`DuongDan.loai = cong-trinh`); có `baiViet` thì không tạo bản ghi Đường dẫn — *ĐẠT 20/11: `src/collections/CongTrinh.ts`; `vongDoiUrl(…, { coTrangRieng })` chỉ tạo Đường dẫn khi không có bài.*
- [X] T064 [US3] Viết nhập chuyên mục và trang trong `scripts/nhap-wordpress/trang.ts` (qua T027; bỏ trang LAMVT) (depends T060, T062) — *ĐẠT 20/11: `scripts/nhap-wordpress/trang.ts`: 4 chuyên mục, 25 trang (tuyến cố định và LAMVT không nhập).*
- [X] T065 [US3] Viết nhập bài trong `scripts/nhap-wordpress/baiViet.ts`: qua T027, ngày, ảnh đại diện, SEO Rank Math, bản đã sửa cho 4 bài Cập nhật, điền `BaiViet.sanPhamLienQuan` từ liên kết tới sản phẩm đã nhập; bỏ bài khử khuẩn/PRAVI (không nhập; 6 URL đã trả 410 từ đợt dọn 1 thành ChuyenHuong `lyDo = xoa-han`, lấy từ `du-lieu/nguon/dot1.json`); mục Gộp/Gỡ thành ChuyenHuong theo báo cáo v2 (depends T061, T064, T040) — *ĐẠT 20/11: `baiViet.ts` 863 bài (339 có sản phẩm liên quan); shortcode Flatsome mở rộng ở `shortcode.ts`; 4 bài Cập nhật chưa có bản sửa → giữ tạm bản WordPress (người dùng quyết 20/11); 6 bài 410; bài/trang có mật khẩu, khối nháp không nhập.*
- [X] T066 [US3] Viết nhập công trình từ `content/projects` + chuyên mục dự án trong `scripts/nhap-wordpress/congTrinh.ts` (gắn `baiViet` khi có bài đại diện), và 30 chuyển hướng Rank Math `lyDo = rank-math` trong `scripts/nhap-wordpress/chuyenHuongRankMath.ts` (viết lại để đúng một bước với các bản ghi khác) — *ĐẠT 20/11: `congTrinh.ts` 43 công trình gắn bài dự án; `chuyenHuongRankMath.ts` 48 Rank Math + 1 alias mới (đích cuối một bước), 45 đã có từ Phase 3.*
- [X] T067 [US3] Gắn PDF với bài trong `scripts/nhap-wordpress/taiLieu.ts` (bổ sung cho T042) (depends T033, T042, T065) — *ĐẠT 20/11: `nhapTepBai` trong `taiLieu.ts`; chỉ `/phan-mem-ledset/` có PDF, tệp không thuộc 53 TaiLieu → phục vụ như tệp thường ở đúng URL cũ (tải 4.581 tệp bài/trang tham chiếu, người dùng duyệt 20/11).*
- [X] T068 [P] [US3] Viết mẫu `src/components/mau-trang/TrangBaiViet.tsx` (khối "Sản phẩm liên quan", ẩn khi trống), `TrangChuyenMuc.tsx`, `TrangThuong.tsx`, `TrangCongTrinh.tsx`; nối vào `[...duongdan]` — *ĐẠT 20/11: TrangBaiViet (BlogPosting, sản phẩm liên quan ẩn khi trống), TrangChuyenMuc, TrangThuong (vị trí qua trang cha), TrangCongTrinh.*
- [X] T069 [P] [US3] Viết `src/app/(site)/tin-tuc/page.tsx` (phân trang `?trang=`) và `src/app/(site)/cong-trinh/page.tsx` (thẻ công trình trỏ tới bài gốc hoặc trang riêng) — *ĐẠT 20/11: `/tin-tuc/`, `/cong-trinh/` (tuyến cố định, ?trang= kiểm ở proxy, thẻ chỉ trỏ đích sống).*
- [X] T070 [US3] Chạy `npm run nhap:wp:so-sanh` (hai lượt có ghi, so từng bản ghi), kiểm 4 bài Cập nhật và báo cáo `html.csv` không còn mục chưa xử lý; ghi kết quả `docs/ket-qua-nhap.md` — *ĐẠT 20/11: hai lượt có ghi không khác bản ghi nào (15.609 mục, kể cả `updatedAt` và số phiên bản — sau rà soát Codex P5); html.csv 0 mục chưa xử lý; `docs/ket-qua-nhap.md`, `docs/ra-soat-code-codex-p5.md`.*
- [X] T071 [US3] Chạy T029 với `--moi-truong thu --kiem-tuyen-co-dinh` trên phần bài, trang, chuyên mục, công trình, PDF bài của `url-cu.csv` qua Caddy; sửa tới khi 100 % đạt — *ĐẠT 20/11: `quet:url --pham-vi bai-viet` 1.099/1.099 qua Caddy; sản phẩm vẫn 883/883. Trang chủ kế nhiệm trang:99 (người dùng xác nhận 20/11). Sau rà soát Codex: thêm `--kiem-tai-nguyen`, 1.099/1.099 kể cả ảnh/PDF trong nội dung.*

**Checkpoint**: US1–US3 chạy độc lập; đủ nội dung để thay WordPress

---

## Phase 5b: Điều hướng toàn site (FR-017, bổ sung 20/11 trước Phase 6)

**Goal**: khách đi được từ mọi trang tới các trang con chính; menu sửa được trong CMS

- [X] T098 Global `src/globals/DieuHuong.ts` (mục cấp 1 + mục con, chỉ nhận đường dẫn nội bộ đang sống, có phiên bản và người sửa); `src/lib/dieuHuong.ts` đọc menu (mặc định theo menu chính WordPress `Main-Menu`), bỏ liên kết không còn sống — *ĐẠT 20/11: `src/globals/DieuHuong.ts` (từ chối đường dẫn ngoài web hoặc chết, phiên bản, người sửa), `src/lib/dieuHuong.ts` + `src/lib/dichSong.ts`; mặc định theo `Main-Menu` WordPress.*
- [X] T099 Thanh menu trang con trong `src/app/(site)/layout.tsx` + `src/components/MenuChinh.tsx`: máy tính có menu con, điện thoại mở bằng nút; dùng `<details>` nên chạy khi tắt JavaScript; JS chỉ thêm đóng khi bấm ra ngoài hoặc Esc; vùng chạm ≥ 44 px — *ĐẠT 20/11: `src/components/MenuChinh.tsx` + `MenuDong.tsx`; ≥ 1100 px hàng ngang có menu con, nhỏ hơn nút "Menu"; chân trang lặp mục cấp 1.*
- [X] T100 `src/app/(site)/san-pham/page.tsx` bản danh sách nhóm sản phẩm (theo loại, theo hãng) với `skv:id tuyen-co-dinh:san-pham`; bộ lọc thêm ở T079 — *ĐẠT 20/11: 6 nhóm theo loại (kèm số sản phẩm, nhóm con), 17 nhóm theo hãng; quét phạm vi sản phẩm 884/884.*
- [X] T101 Trang chủ: mục thanh trên cùng trỏ tới trang thật (giữ giao diện, tô sáng mục khi cuộn qua `data-phan`), chân trang có danh sách menu — *ĐẠT 20/11: 5 mục trỏ /man-hinh-led/, /den-san-khau/, /san-pham/, /cong-trinh/, /lien-he/ (đích chết thì giữ neo cuộn); tô sáng khi cuộn bằng `data-dang-xem`.*
- [X] T102 `tests/e2e/dieu-huong.spec.ts`: mọi liên kết menu trả 200 ở 1440 và 390 px, mở menu con bằng bàn phím và khi tắt JavaScript, CMS từ chối đường dẫn chết — *ĐẠT 20/11: 16 qua ở 1440/1024/390 px (CMS chỉ chạy ở máy tính); toàn bộ e2e 156 qua.*

---

## Phase 5c: Khớp sườn web SKV mới bản 5 (FR-018, bổ sung 20/11)

**Goal**: cấu trúc, menu, loại trang khớp sườn trình sếp 21/11 (phương án A cho câu còn mở). Thứ tự theo sườn: đầu/chân trang → nhóm sản phẩm → các trang tổng mục → báo giá, tìm kiếm.

- [X] T103 `NhomSanPham.loaiNhom` (loại thiết bị · ứng dụng · hãng · dòng · khác) + cây nhóm theo sườn trong `scripts/nhap-wordpress/suon-nhom.json` (đổi tên hiển thị, nhóm cha, nhóm mới "Bộ xử lý hình ảnh & điều khiển", "Switcher"); `SanPham.nhomChinh` từ `scripts/nhap-wordpress/nhom-chinh-sp.json` (tab Bảng 560 SP); bước nhập `suon` chạy sau `nhom,san-pham`; breadcrumb sản phẩm theo nhóm chính; trang nhóm liệt kê sản phẩm của cả nhóm con — *ĐẠT 20/11: `loaiNhom`, `nhomChinh` (migration 20261120_082927), bước `suon` (`scripts/nhap-wordpress/suon.ts`, `suon-nhom.json`, `nhom-chinh-sp.json`): 2 nhóm mới, 69 nhóm sửa, 537 sản phẩm có nhóm chính; chạy lại không ghi gì.*
- [X] T104 Đầu trang theo sườn: menu cấp 1 phương án A, mục có `tuDong` lấy trang con từ dữ liệu (nhóm lớn → hub, giải pháp, thương hiệu); ô tìm kiếm; hotline; nút Nhận báo giá → `/bao-gia/`. Chân trang: công ty, cột Sản phẩm, Giải pháp, Tài nguyên, Về SKV, chính sách — *ĐẠT 20/11: menu 9 mục PA A (`tuDong` cho Sản phẩm/Giải pháp/Thương hiệu, migration 20261120_084503), đầu trang 2 hàng, chân trang cột + chính sách.*
- [X] T105 `/san-pham/` = 6 nhóm lớn → hub; trang nhóm lớn hiện hub con; trang `/giai-phap/` liệt kê nhóm ứng dụng + bài giải pháp; `/thuong-hieu/` liệt kê trang hãng; `/dich-vu/`, `/ve-skv-lighting/` liệt kê trang con — *ĐẠT 20/11: `DanhSachTrongMuc` trên trang thường và chuyên mục; `/san-pham/` 6 nhóm lớn; breadcrumb theo cây.*
- [X] T106 `/tai-nguyen/` (tuyến cố định): catalogue PDF, phần mềm và dữ liệu tải về, video, hỏi đáp; mục chưa có nội dung không hiện — *ĐẠT 20/11: `/tai-nguyen/` (phần mềm, video, hỏi đáp, catalogue PDF theo hãng). Kiến thức, so sánh, thuật ngữ chờ nội dung.*
- [X] T107 `/bao-gia/` (tuyến cố định): form báo giá dùng chung, điền sẵn theo `?sp=` (model) hoặc `?nguon=`; nút "Nhận báo giá" mọi trang trỏ về đây; `/lien-he/` giữ cho việc chung — *ĐẠT 20/11 (một phần): `/bao-gia/` dùng form hiện có + ngữ cảnh `?sp=`/`?nguon=`; thêm ô theo sườn cần sửa hợp đồng API (docs/khop-suon.md).*
- [X] T108 `/tim-kiem/` (đưa từ T080 lên): sản phẩm trước rồi bài; không phân biệt dấu, khoảng trắng, hoa thường; noindex — *ĐẠT 20/11: `/tim-kiem/` + `src/lib/timKiem.ts` (unit test), noindex.*
- [X] T109 Test e2e + quét URL + xem trên trình duyệt 1440/390 px; ghi `docs/khop-suon.md` (đã khớp gì, còn chờ dữ liệu gì) — *ĐẠT 20/11: dieu-huong.spec.ts 9 ca × 3 cỡ màn; quét 884 + 1.099; docs/khop-suon.md.*

---

## Phase 6: User Story 4 - Nhân viên SKV tự cập nhật nội dung (Priority: P2)

**Goal**: biên tập viên tự thêm/sửa; đổi slug tự 301; gỡ trang đã xuất bản qua đề nghị/duyệt (gộp 301 hoặc gỡ hẳn 410); quyền đúng ma trận ở cả API. Cập nhật 20/11 theo `Workflow-van-hanh-web-SKV.pdf` (12 luồng) và 8 chỗ lệch Codex tìm giữa sườn và thiết kế 19/11.

**Independent Test**: quickstart 6 + **đường đi của biên tập viên** (mỗi đường đi là một ca trong `tests/e2e/quan-tri.spec.ts`, bạn bấm thử lại bằng tay trước khi đóng phase):
1. Thêm sản phẩm: tra hãng + mã (tránh trùng) → bản nháp → thông số kèm nguồn hãng → nhóm chính → xem trước → xuất bản → hiện ở hub, menu, tìm kiếm.
2. Đổi đường dẫn trang đã đăng → đường dẫn cũ 301 một bước; nhật ký ghi.
3. Đề nghị gỡ (lý do + gợi ý đích) → trang vẫn mở → quản trị duyệt: gộp (301 tới đích) hoặc gỡ hẳn (410) → nhật ký.
4. Lỡ đưa nhầm vào thùng rác → khôi phục → URL sống lại đúng chỗ.
5. Sửa mục chung (Liên hệ, menu) → lên web ≤ 1 phút sau khi cache nóng.
6. Cập nhật yêu cầu báo giá: Mới → Đã gọi → Đang báo giá → Xong / Rác; chỉ quản trị xuất danh sách.
7. Quản trị xóa vĩnh viễn: xác nhận hai bước, bị chặn khi còn nội dung tham chiếu; nhật ký không sửa được.
8. Duyệt văn WordPress cũ: lọc sản phẩm "văn chưa duyệt" → bỏ số liệu thiếu nguồn, chuyển số liệu có nguồn sang bảng thông số → bỏ cờ → bản công khai hiện văn đã duyệt (luồng 8; Codex rà kế hoạch P6).
9. Khôi phục một phiên bản cũ của bài đã sửa → web hiện lại bản đó; lịch sử ghi người khôi phục.
10. Đăng dự án: gắn đúng model đã dùng, có bài dự án cũ thì giữ URL bài đó → trang model hiện dự án (luồng 5).

Nhánh gỡ hẳn 410 làm theo sườn (người dùng: "khớp hết theo sườn, sếp chốt thì chỉnh sau"); workflow còn ghi "chờ chốt" — nếu sếp không duyệt thì chỉ cần bỏ lựa chọn `go-han` ở trường `cachGo`. Đường đi số 1 phần "nhóm chính" thuộc T112 (lệch #2).

Làm ngay (không phụ thuộc buổi sếp chốt 21/11): T072, T073, T075, T076. Sau 21/11: T074 (phần trường chưa ổn định), T077 (ca phụ thuộc trường mới), T078 (ảnh, phần chờ chốt), T110–T114. Theo Codex: T077 viết trước các ca đã ổn định (đổi slug, gỡ 301/410, thùng rác, báo giá, duyệt văn, khôi phục phiên bản).

### Implementation for User Story 4

- [X] T072 [US4] Viết `src/components/admin/DeNghiGo.tsx` và `src/components/admin/DuyetGo.tsx`: biên tập điền lý do + gợi ý đích; quản trị xem danh sách đề nghị, chọn cách gỡ — **gộp** (`dichKhiGo`, 301 một bước) hoặc **gỡ hẳn** (410, khi không có trang tương đương; chặn nếu còn chuyển hướng trỏ vào) — duyệt hoặc từ chối (gọi hook T019). Thêm trường `cachGo` vào data model; sửa `contracts/quyen-quan-tri.md` (lệch số 8) — *ĐẠT 20/11: `cachGo` (gộp 301 / gỡ hẳn 410, migration 20261120_141144), `goHan()` trong `src/lib/vongDoiUrl.ts` (chặn khi còn chuyển hướng trỏ vào; khôi phục thu hồi đúng 410 của chính trang), khối "Đề nghị gỡ đang chờ" `src/components/admin/DuyetGo.tsx` trên bảng điều khiển. Đề nghị gỡ dùng nhóm trường sẵn có (không cần DeNghiGo.tsx riêng). Unit 4 ca + e2e.*
- [X] T073 [US4] Thùng rác và xóa vĩnh viễn trong `src/components/admin/ThungRac.tsx`: khôi phục; xóa vĩnh viễn chỉ quản trị, hộp xác nhận hai bước gõ lại tên, chặn khi còn tham chiếu, ghi NhatKy — *ĐẠT 20/11: `POST /api/xoa-vinh-vien` (`src/lib/xoaVinhVien.ts`, `src/endpoints/xoaVinhVien.ts`): chỉ quản trị, phải ở thùng rác, gõ lại đường dẫn/tên, dò tham chiếu tự động từ cấu hình mọi collection (kể cả mục trong thùng rác), ghi nhật ký; khối hai bước `src/components/admin/XoaVinhVien.tsx`. Nút xóa có sẵn của Payload và DELETE thẳng bị chặn. Media không xóa vĩnh viễn qua đây.*
- [X] T074 [US4] Nhãn và mô tả tiếng Việt cho mọi trường, nhóm trường theo thứ tự nhập thực tế, giá trị mặc định hợp lý trong `src/collections/*.ts` — xong 20/11: `npm run kiem:nhan` đọc cấu hình gốc, mọi trường + nhãn số ít của 12 mảng
- [X] T075 [P] [US4] Bật xem trước bản nháp có xác thực (Payload live preview) cho sản phẩm, bài, công trình trong `src/payload.config.ts`; truy vấn công khai không dùng `overrideAccess` — *ĐẠT 20/11: nút Xem trước → `/xem-truoc/?bo=&id=` (bản nháp mới nhất, chỉ người đăng nhập, quyền của chính người đó, noindex); không dùng Payload live preview vì URL công khai luôn là bản đã xuất bản.*
- [X] T076 [US4] Viết `tests/e2e/quyen-api.spec.ts`: gọi thẳng REST và GraphQL bằng khách, biên tập, quản trị cho từng dòng của ma trận quyền (nháp, preview, báo giá và đổi trạng thái Mới → Đã gọi → Đang báo giá → Xong / Rác, chuyển hướng, gỡ 301/410, xóa vĩnh viễn, người dùng, cấu hình, menu Điều hướng) — *ĐẠT 20/11: `tests/e2e/quyen-api.spec.ts` 6 ca (khách, biên tập, quản trị; REST + GraphQL; báo giá đổi trạng thái, CSV + nhật ký, gỡ 410, xóa vĩnh viễn, xem trước); toàn bộ e2e 184 qua.*
- [X] T077 [US4] Viết `tests/e2e/quan-tri.spec.ts` theo 7 đường đi của biên tập viên ở trên (sau 21/11 vì phụ thuộc nhãn, trường xác minh) — xong 20/11: 5 ca (1+8, T110, T111, 10, 3) qua REST biên tập/quản trị, đường đi 2/4/6/7/9 có ca riêng
- [X] T078 [P] [US4] Viết `docs/huong-dan-bien-tap.md` theo 12 luồng của `Workflow-van-hanh-web-SKV.pdf` (có ảnh chụp: thêm sản phẩm, thông số kèm nguồn hãng, nhóm chính, đăng công trình, sửa đối tác, menu, đề nghị gỡ, yêu cầu báo giá) và `docs/bai-do-nhan-vien-moi.md` (cách bấm giờ SC-004 với một người chưa dùng) — xong 20/11: 12 luồng + 8 ảnh `docs/anh-huong-dan/`; bài đo chưa có người đo
- [X] T110 [US4] (sau 21/11, chờ chốt) Trường xác minh cho sản phẩm, hãng, dự án, tài liệu, FAQ, khoảng giá: ai xác minh (tên sales/kỹ thuật/đầu mối hãng — họ không cần tài khoản), ngày, căn cứ; sửa phần đã xác minh thì bản sửa chờ xác minh lại (luồng "Vòng đời một nội dung", Bước tiếp 5c) — làm trước theo đề xuất sườn 20/11 (`src/fields/xacMinh.ts`), chờ sếp chốt; khoảng giá chưa có trường
- [X] T111 [US4] (sau 21/11, chờ chốt) FAQ đã xác minh: câu hỏi + trả lời + người duyệt trên sản phẩm, nhóm, giải pháp, dịch vụ, hãng, dự án, bài; chỉ câu đã duyệt hiện trên trang và trong FAQPage (lệch số 4) — làm trước 20/11 (`truongHoiDap`, `KhoiHoiDap`), chờ chốt
- [X] T112 [US4] (sau 21/11, chờ chốt) Trạng thái bán thêm "chưa xác minh" (bỏ mặc định "còn bán", chưa xác minh thì không hiện nhãn); hồ sơ giấy chứng nhận hãng: đơn vị cấp, phạm vi, thời hạn, ảnh bản gốc (lệch số 2, 3) — làm trước 20/11 (654 sản phẩm về "chưa xác minh", `truongHoSoPhanPhoi`), chờ chốt
- [ ] T114 [US4] (sau 21/11, chờ chốt) Lệch #5–#7: quan hệ ngành – giải pháp – dự án ("Theo ngành"); bài so sánh, trang HTML cho từng PDF, trang phần mềm/firmware (bản hiện hành, bản cũ, model tương thích); mục hiển thị chính cho bài cũ (881 bài: Tin tức / Kiến thức / Dự án) — một phần 20/11: loại bài (có "so sánh") + mục hiển thị chính; CÒN: "Theo ngành", trang HTML từng PDF, trang firmware, gán mục chính cho 881 bài cũ
- [X] T113 [US4] (sau 21/11, chờ chốt vị trí form) Form báo giá theo sườn: tên, mô tả, model + số lượng (thiết bị) hoặc ứng dụng + diện tích, môi trường, khu vực, tiến độ (công trình); sửa `contracts/bao-gia-api.md`, YeuCauBaoGia, email (lệch số 1) — làm trước 20/11 (tên, mô tả bắt buộc phía khách; ngữ cảnh thiết bị/công trình), chờ chốt vị trí form

**Checkpoint**: US1–US4 chạy độc lập

---

## Phase 7: User Story 5 - Lọc sản phẩm và tìm kiếm (Priority: P3)

**Goal**: lọc theo nhóm, hãng, trong nhà/ngoài trời, khoảng bước điểm ảnh; tìm toàn site

**Independent Test**: quickstart 8

### Implementation for User Story 5

- [X] T079 [US5] Viết `src/app/(site)/san-pham/page.tsx` + `src/components/BoLocSanPham.tsx`: lọc bằng tham số URL (form GET, chạy được không JS) trên `data-model.md` SanPham.boLoc (đã suy từ thông số đối chiếu ở T035), số lượng kết quả đúng — *ĐẠT 21/11 (nhánh 002-p7-loc-tim, làm song song Phase 6): `src/lib/boLocSanPham.ts` (nhóm loại thiết bị theo đúng quy tắc trang nhóm, hãng, trong nhà/ngoài trời — "cả hai" tính cho cả hai, 5 khoảng bước điểm ảnh, 3–6 gồm hai đầu), đếm từng lựa chọn theo các bộ lọc khác; trang lọc noindex, canonical /san-pham/. Môi trường và bước điểm ảnh hiện chưa có sản phẩm nào có thông số đã đối chiếu → ô bị khóa kèm ghi chú, không bịa giá trị.*
- [X] T080 [US5] Cấu hình plugin search trong `src/payload.config.ts`: sản phẩm (tên, mã, hãng, nhóm, thông số qua `thongSoCongKhai`), bài (tiêu đề); cập nhật chỉ mục khi xuất bản, đổi slug, gỡ, khôi phục; viết `src/app/(site)/tim-kiem/page.tsx` — *ĐẠT 21/11, KHÔNG dùng plugin-search (tính hợp lệ của thông số quyết định lúc đọc — nguồn có thể hết hợp lệ sau khi lưu — nên bản chép sang collection riêng sẽ lệch; 654 mục quét trong bộ nhớ là đủ; rà Fable P7, docs/ra-soat-fable-p7.md): chỉ mục `src/lib/timKiem.ts` đọc bằng quyền khách, thêm hãng, nhóm, thông số đã đối chiếu (khớp tên/mã luôn xếp trên); hook `vongDoiUrl` + ThuongHieu làm mới tag `tim-kiem` sau commit; đúng nguyên một từ xếp trên từ ghép ("P20" ra PIXELHUE P20 trước "P2.0").*
- [X] T081 [US5] Viết `tests/fixtures/tim-kiem.json` (truy vấn → kết quả mong đợi top 3) và `tests/e2e/loc-tim.spec.ts` theo quickstart 8 — *ĐẠT 21/11: 6 truy vấn fixture, lọc + đếm + hãng + không JS; unit `tests/unit/boLocSanPham.test.ts` (quickstart 8 trên dữ liệu mẫu có giá trị lọc). Kiểm ở :3007 trên DB riêng skv_p7.*

**Checkpoint**: mọi câu chuyện chạy độc lập

---

## Phase 8: Polish, nghiệm thu, chuyển đổi

- [X] T082 [P] Viết lại `src/app/sitemap.ts` (chỉ bản đã xuất bản, URL chuẩn có "/", **bỏ hreflang en/zh**) và `src/app/robots.ts` (thêm chặn `/admin/`, giữ quy tắc bot AI hiện có); viết lại `src/app/llms.txt/` và sitemap từ bản cũ trong `_bo/thang-10/src/app/` (bỏ i18n) (FR-012) — *ĐẠT 21/11: `src/app/sitemap.ts` (bảng duong-dan ∩ tài liệu khách đọc được + 7 trang cố định, ~1.505 URL, không hreflang), `robots.ts` chặn /admin, /api, /tim-kiem, /xem-truoc; `src/app/llms.txt/route.ts` đọc CMS (hãng trang chủ, nhóm thiết bị). Kiểm ở `tests/e2e/mau-trang.spec.ts`.*
- [X] T083 [P] Thêm JSON-LD Product (thông số qua `thongSoCongKhai`), Article, Organization/LocalBusiness trong `src/lib/duLieuCauTruc.ts` và các mẫu trang (FR-012) — *ĐẠT 21/11: `src/lib/duLieuCauTruc.ts` — Organization + LocalBusiness và WebSite (SearchAction /tim-kiem/) trên trang chủ; bài viết tham chiếu publisher bằng @id; Product + BreadcrumbList, Article/NewsArticle, CollectionPage có sẵn trong mẫu trang.*
- [X] T084 [P] Viết `src/app/(site)/not-found.tsx` (gợi ý tìm kiếm, nhóm sản phẩm, hotline; mã 404 thật) — *ĐẠT 21/11: 404/410 thật do proxy trả trang viết sẵn (không đọc DB) có ô tìm kiếm, 5 nhóm sản phẩm, hotline; `khong-tim-thay/page.tsx` cùng nội dung.*
- [x] T085 Viết `scripts/quet-a11y/index.ts`: lấy toàn bộ URL từ sitemap, chạy axe theo lô ở 390 và 1440 px, mọi mẫu trang thêm 1024 px; mỗi trang kiểm 0 lỗi WCAG 2.2 AA, 0 lỗi console, không tràn ngang; lưu tiến độ để chạy tiếp khi dừng; xuất `du-lieu/bao-cao/a11y.csv`. Chạy `--thu 100` để ước thời gian, rồi chạy toàn bộ; sửa tới khi 0 lỗi (SC-005) — *XONG 08/12 (code): quét toàn bộ moi.skv.lighting 1.506 URL / 3.026 lượt (song song 2, ~60 phút): 714 lỗi trên 596 URL, gom 8 nguyên nhân dùng chung (nhãn nút xem ảnh 505, liên kết bài không gạch chân 150, bảng cuộn không focus 18, tương phản 11, dl ảnh WP 4, iframe YouTube thiếu allow 3, bảng lồng bảng gây React #418, URL dài tràn 11 px) — sửa ở `e108bf2`, `e7ded4c`, `9ea3c8d`; kiểm lại 668 lượt lỗi trên bản cục bộ: 0 axe, 0 tràn, 0 lỗi console do code. Còn 11 ảnh hotlink chết trong 7 bài cũ (sửa trong CMS). Chưa đưa lên moi: triển khai xong chạy `--lam-lai` để xác nhận trên moi. Báo cáo `.scratch/quet-a11y-08-12/bao-cao.md`.*
- [X] T086 ~~[P] Viết `tests/e2e/khong-js.spec.ts` cho mọi mẫu trang (FR-008)~~ — *KHÔNG ÁP DỤNG 21/11: người dùng bỏ nguyên tắc chạy khi tắt JavaScript (hiến pháp 2.0.0). Thay bằng `tests/e2e/mau-trang.spec.ts` (bật JS): mọi mẫu trang có H1, nội dung, liên hệ, không tràn ngang; sitemap, robots, llms.txt, JSON-LD, 404.*
- [X] T087 Cấu hình `lighthouserc.json` (điện thoại, 4G, trang chủ + 5 trang sản phẩm) cho `npm run test:lighthouse`; tối ưu ảnh/video/JS tới khi LCP < 2,5 s, CLS < 0,1 (SC-003) — *ĐẠT MỘT PHẦN 21/11: `lighthouserc.json` trang chủ + 5 sản phẩm; ảnh WordPress có srcset từ cỡ sẵn có (`src/lib/anhWp.ts`). CLS 0 cả 6; LCP mô phỏng 4G chậm: trang chủ 1,17 s, máy khói 2,34 s, 4 trang còn 3,4–3,9 s (JS Next/React + font). Đo lại trên moi.skv.lighting qua Cloudflare (T092).* **ĐO LẠI + SỬA 08/12 (chưa lên moi; báo cáo `.scratch/lighthouse-08-12/bao-cao.md`):** cấu hình đo 12 trang (thêm /san-pham/, nhóm /man-hinh-led/, hãng /novastar/, /giai-phap/, /cong-trinh/ — /du-an/ là 404 —, một bài tin). Sửa không đổi giao diện: trang chủ và trang sản phẩm có `"use cache"` (tag `tim-kiem` + global, cacheLife minutes; HTML local trang chủ 0,3–0,8 → 0,03 s, sản phẩm 0,3–0,7 → 0,13 s); preload font latin-ext; logo hãng webp thu nhỏ (trang chủ, đầu trang sản phẩm); ô /giai-phap/ srcset 600 px; sea-stars 1200 → 840 px; ảnh đầu bài tin giữ chỗ (CLS thật ở 4G 0,109 → 0, kể cả trên moi). LCP trước (moi, 5321d90) → sau (local HTTPS/HTTP2, máy đang tranh CPU): / 3,62 → 3,24; /san-pham/ 5,51 → 3,29; /man-hinh-led/ 1,14 → 1,32; /novastar/ 1,27 → 1,26; /giai-phap/ 6,03 → 3,61; /cong-trinh/ 3,97 → 3,05; bài tin 3,39 → 3,00; H5 2,68 → 2,82; P10 3,74 → 3,16; BOE 3,60 → 2,96; máy khói 3,35 → 2,73; đèn logo 3,76 → 2,81 s. CLS < 0,1 cả 12 (hãng 0,028). Chưa đạt LCP < 2,5 s ở 10 trang có ảnh LCP: sàn ~2,5–2,8 s do ~150 KB JS lõi Next + CSS/font; còn lại cần người dùng quyết (webp cho ảnh uploads 2026 trên VPS, tắt script Cloudflare, mật độ ảnh lưới) — xem báo cáo. **Đã lên moi 08/12 17:03 (`e68baac-thu`, quay lui `--quay-lui 5321d90-thu e68baac-thu`):** TTFB trang chủ 1,2 → 0,4 s, CLS thật bài tin 0,109 → 0 (giả lập 4G), lần tải thật nhanh hơn (máy khói LCP thật 1,50 → 0,88 s); nhưng LCP mô phỏng trên moi lại dao động 4,2–6,0 s ở trang ảnh (ảnh lazy về kịp trước LCP thật nên Lantern tính vào), giới hạn mạng thật (devtools) thì cả trang chữ 3,5 s — Lighthouse 4G chậm không đo ổn định được SC-003; đề xuất chốt bằng Core Web Vitals thực tế sau ngày chuyển (báo cáo). **XONG 08/12: người dùng chốt đo SC-003 bằng Core Web Vitals người dùng thật (ADR 0001) — ngưỡng kiểm ở T097; Lighthouse giữ để dò hồi quy.** Lưu ý: `lighthouserc.json` trỏ Caddy local HTTP/1.1 → LCP cao hơn thực 1–1,5 s.*
- [ ] T088 [P] Viết `Dockerfile` (build trên máy tính), `docker/vps/compose.yml` (web + Postgres, giới hạn RAM), `docker/vps/Caddyfile` (uploads tĩnh, còn lại proxy; chỉ nhận từ dải IP Cloudflare); tạo migration đầu `src/migrations/` bằng `payload migrate:create` — *ĐÃ VIẾT 21/11, chưa triển khai: `Dockerfile` (standalone, build đọc DB máy qua BuildKit secret — `scripts/dong-anh-docker.sh`; ảnh 429 MB, chạy thử 216 MB RAM), `docker/vps/compose.yml` (postgres 640 MB + web 1 GB, nối mạng skv_default của bộ WordPress), `docker/vps/Caddyfile` (khối skv_gd2 + moi.skv.lighting); migration có sẵn trong `src/migrations/`. Codex rà P8-01..09 đã sửa.*
- [ ] T089 [P] Viết `docker/vps/sao-luu.sh` (`pg_dump` + uploads lên Drive hằng đêm, cùng lịch WordPress) và `docs/khoi-phuc.md` — *ĐÃ VIẾT 21/11, chưa cài trên VPS: `docker/vps/sao-luu.sh` (2:40, pg_dump -Fc ghi .tmp rồi đổi tên, media.tar lên Drive tên tạm trước) và `docs/khoi-phuc.md` (khôi phục tại chỗ, máy trắng, diễn tập).*
- [X] T090 ◆ Đo sức chứa theo research 9: bản production với dữ liệu thật trên máy tính (đỉnh RAM khi tối ưu ảnh lạnh, nhập, job, sao lưu) + nền VPS hiện tại (chỉ đọc); ghi `docs/van-hanh-vps.md`; vượt điều kiện dừng → trình người dùng nâng gói. **Trước khi chép dữ liệu lên VPS** — *ĐẠT 21/11: tổng duyệt trên máy (`scripts/tong-duyet-vps.sh`, DB phát hành, 1.505 URL / 104 s): web đỉnh 407 MB, postgres 132 MB. VPS (chỉ đọc): RAM khả dụng 2.570 / 3.915 MB, swap 2 GB trống, đĩa trống 18 GB → dưới ngưỡng dừng. Sau khi dựng moi: web 118 MB, postgres 95 MB, còn 2.336 MB.*
- [ ] T091 ◆ Dựng môi trường thử `moi.skv.lighting` (noindex + chặn truy cập) và quy tắc Cloudflare thách thức `/admin` từ ngoài Việt Nam — sau khi người dùng xác nhận; sao lưu DB WordPress và cấu hình Caddy trước; ghi các bước vào `docs/van-hanh-vps.md` và nhật ký trên VPS — *PHẦN VPS XONG 21/11 16:25 (người dùng đồng ý; sao lưu db-2026-11-21_1614 + Caddyfile.truoc-moi-20261121-1614; Caddy reload nóng, web chính 200 trước/sau; nhật ký vps-skv/KHOA-CLAUDE.md). Còn: DNS `moi` + luật IP Cloudflare (người dùng), tài khoản quản trị, cron sao lưu.*
- [ ] T092 Chạy toàn bộ quickstart trên môi trường thử (mọi lệnh quét URL dùng `--moi-truong thu`), gồm khôi phục sao lưu Postgres + uploads vào máy trắng; ghi `docs/ket-qua-nghiem-thu.md`
- [X] T093 Viết `docs/ngay-chuyen.md` theo research 9 và diễn tập trên môi trường thử: khóa ghi WordPress → `payload migrate` → nhập lần cuối → quét URL `--moi-truong thu` (kỳ vọng có `noindex`) → gỡ `noindex` → đổi Caddy → xóa cache Cloudflare → quét `--moi-truong chinh`; **quay lui**: tắt nhận form (mốc khóa) → xuất và gửi email mọi yêu cầu báo giá trước mốc → đổi Caddy về WordPress → xóa cache → quét lại; ghi thời gian từng bước — *ĐẠT 08/12: diễn tập trên bản sao `moi_thu` + container ảnh `5321d90-chinh` tạm (không đụng skv.lighting, Caddy, WordPress); thời gian từng bước, điều kiện dừng, quay lui trong `docs/ngay-chuyen.md`. Thêm `scripts/caddy-ngay-chuyen.sh` (phát hiện: đổi một dòng import bị Caddy từ chối, phải dời snippet `skv_gd2`), `scripts/xuat-yeu-cau-bao-gia.sh`, `scripts/so-sanh-db.sh`, `docker/vps/wp-khoa-ghi.php`. Còn trước T095: sửa danh mục URL cho 4 quyết định mới, tài khoản quản trị, nạp bản Caddyfile dời snippet (cần duyệt).*
- [ ] T094 Xuất số liệu Search Console 8 tuần gần nhất (lượt nhấp theo trang) vào `docs/so-lieu-truoc-chuyen.md` làm mốc SC-002 — ngay trước ngày chuyển
- [ ] T095 ◆ Ngày chuyển (sau khi người dùng duyệt thời điểm): sao lưu WordPress, Postgres, cấu hình Caddy; làm theo `docs/ngay-chuyen.md`; ghi nhật ký trên VPS
- [ ] T096 Kiểm sau chuyển trên tên miền chính **qua Cloudflare**: xóa cache Cloudflare các URL liên quan trước, rồi chạy T029 toàn bộ với `--moi-truong chinh`, kiểm sitemap không còn hreflang en/zh, robots chặn `/admin`, không trang nào `noindex`; xóa cache Cloudflare các URL đổi; ghi `docs/ket-qua-sau-chuyen.md`; quay lui nếu SC-001 không đạt
- [ ] T097 Theo dõi Search Console hằng tuần trong 8 tuần so với mốc T094, ghi `docs/theo-doi-sau-chuyen.md`; báo người dùng khi lượt nhấp tuần nào dưới 80 % mốc. **SC-003 (ADR 0001):** sau 28 ngày ghi Core Web Vitals điện thoại (Search Console; thiếu dữ liệu thì Cloudflare Web Analytics) — đạt khi LCP p75 < 2,5 s và CLS p75 < 0,1 cho trang chủ và nhóm URL sản phẩm; nhóm nào chưa đạt thì báo người dùng kèm việc tối ưu tiếp (webp ảnh uploads 2026, script Cloudflare, `cacheMaxMemorySize` — `.scratch/lighthouse-08-12/bao-cao.md`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: bắt đầu ngay; **T009 là cổng** — chưa đạt thì dừng, sửa kiến trúc
- **Foundational (Phase 2)**: sau T009 — chặn mọi câu chuyện
- **Câu chuyện (Phase 3–7)**: sau Foundational
- **Polish (Phase 8)**: T082–T089 làm dần được; T090 trước mọi việc chép dữ liệu lên VPS; T091–T097 theo thứ tự, mỗi ◆ chờ người dùng

### User Story Dependencies

- **US1 (P1)**: chỉ cần Foundational
- **US2 (P1)**: cần Foundational; riêng khối đối tác trên trang chủ (T054) cần `ThuongHieu` (T031) và dữ liệu thương hiệu (T037) — làm T031, T037 trước hoặc để khối đối tác trống tới khi có; nút "nhận báo giá" trên trang sản phẩm (T043) trỏ tới form khi US2 xong, trước đó trỏ tới số điện thoại
- **US3 (P2)**: cần Foundational **và** T033, T040, T042 của US1 (PDF, sản phẩm liên quan)
- **US4 (P2)**: cần ít nhất một bộ nội dung (US1 hoặc US3) để kiểm
- **US5 (P3)**: cần US1 (sản phẩm, thông số đã đối chiếu)

### Within Each User Story

- Bộ sưu tập (gắn quyền ngay) → script nhập → mẫu trang → nối vào `[...duongdan]` → kiểm/quét qua Caddy

### Parallel Opportunities

- Setup: T004, T005 cùng lúc (T003 và T006 cùng sửa `package.json` nên tuần tự)
- Foundational: T011, T012, T013, T014, T018, T023, T024, T026, T027 cùng lúc
- Sau Foundational: US1 và US2 song song (khác file)
- Trong US1: T031–T033 cùng lúc; T037 và T044 song song với việc khác
- Trong US3: T060–T063 cùng lúc; T068 và T069 cùng lúc
- Polish: T082, T083, T084, T086, T088, T089 cùng lúc

---

## Parallel Example: User Story 1

```bash
Task: "Tạo src/collections/ThuongHieu.ts"
Task: "Tạo src/collections/NhomSanPham.ts"
Task: "Tạo src/collections/TaiLieu.ts"
```

## Parallel Example: User Story 2

```bash
Task: "Tạo src/globals/TrangChu.ts và LienHe.ts"
Task: "Tạo src/collections/YeuCauBaoGia.ts"
Task: "Viết src/lib/kiemSoDienThoai.ts + test"
Task: "Viết src/lib/gioiHanTanSuat.ts và guiEmail.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 (dừng ở cổng T009 nếu chưa đạt) + Phase 2
2. Phase 3 (US1): sản phẩm ở đúng URL cũ, thông số có nguồn hãng, không lọt
3. **DỪNG VÀ KIỂM**: quét URL sản phẩm 100 % qua Caddy, xem 10 trang sản phẩm trọng tâm cùng kỹ thuật
4. Chưa phát hành ra ngoài: chỉ chạy trên máy tính hoặc môi trường thử

### Incremental Delivery

1. Setup + cổng kỹ thuật + Foundational → nền sẵn
2. US1 → kiểm (MVP)
3. US2 → trang chủ + form → kiểm
4. US3 → bài viết → kiểm; đủ nội dung để thay WordPress
5. US4 → nhân viên tự sửa → kiểm
6. US5 → lọc/tìm
7. Polish → đo VPS → môi trường thử → nghiệm thu → diễn tập → ngày chuyển (chuyển hết một lần, không phát hành từng phần lên tên miền chính)

---

## Notes

- [P] = khác file, không chờ việc chưa xong
- Người làm dự án không xóa vĩnh viễn file hay dữ liệu: đưa vào `_bo/` hoặc thùng rác (hiến pháp — quy trình). Ngoại lệ có chủ đích: tính năng "xóa vĩnh viễn" của CMS cho quản trị viên (T073), có xác nhận hai bước và nhật ký
- Không đưa khóa thật, mật khẩu, `.env` vào git; không ghi đè `Bao-cao-don-dep-web-SKV-dep-v2.xlsx`
- Mọi việc trên VPS, DNS, gửi email thật: chờ người dùng xác nhận, sao lưu trước, ghi nhật ký
- Commit sau mỗi việc hoặc mỗi nhóm việc
