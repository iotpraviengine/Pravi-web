<!--
Sync Impact Report (2026-11-21)
- Version change: 1.1.0 → 2.0.0 (MAJOR: bỏ một yêu cầu của nguyên tắc V)
- Nguyên tắc sửa: V. "Nhanh, dễ dùng, không phụ thuộc JavaScript" → "Nhanh, dễ dùng". Bỏ yêu cầu nội dung chính hiện đủ
  khi trình xem chặn JavaScript và bước "kiểm tra bản chặn JavaScript" ở cổng kiểm tra. Giữ nguyên: WCAG 2.2 AA, vùng chạm,
  LCP/CLS, giảm chuyển động, gọi/Zalo từ mọi trang.
- Lý do: người dùng (Mạnh) quyết 2026-11-21: "bỏ nguyên tắc chạy được khi tắt Javascript đi". Trang quản trị và phần lớn
  khách dùng trình duyệt có JavaScript; giữ yêu cầu này làm chậm việc làm giao diện.
- Đồng bộ: spec.md (FR-008, US2 kịch bản 3, FR-017 menu), plan.md, quickstart mục 9, tasks.md (T086) ✅. Test không JS
  cũ vẫn để chạy (đang đạt) nhưng không còn là điều kiện; mẫu trang mới không cần chạy khi tắt JavaScript.
- TODO còn lại: không

Sync Impact Report (2026-11-19)
- Version change: 1.0.1 → 1.1.0 (MINOR: thêm quy định về đường dẫn sau ngày phát hành và mục tiêu nghiệm thu)
- Nguyên tắc sửa: I. Giữ nguyên đường dẫn cũ — tách hai giai đoạn: đợt chuyển từ WordPress (chỉ mục đã duyệt trong
  báo cáo dọn dẹp mới được chuyển hướng) và sau phát hành (đổi slug tự sinh 301 một bước; gỡ trang đã xuất bản do
  quản trị viên duyệt và chọn đích). Thêm: mọi chuyển hướng đúng một bước, mã 301, giữ dấu "/" cuối như WordPress.
- Nguyên tắc sửa: V. thêm "kiểm khả năng truy cập toàn bộ trang ở khổ điện thoại và máy tính trước phát hành".
- Mục thêm/bỏ: không
- Mẫu cần đồng bộ: plan-template.md ✅; spec-template.md ✅; tasks-template.md ✅;
  specs/001-web-skv-giai-doan-2 (spec, contracts, data-model, tasks) cập nhật cùng ngày ✅
- Nguồn quyết định: người dùng (Mạnh) chốt 2026-11-19 sau rà soát chéo Claude ↔ Codex
- TODO còn lại: không
-->

# Website SKV Lighting (giai đoạn 2) Constitution

## Core Principles

### I. Giữ nguyên đường dẫn cũ (NON-NEGOTIABLE)

- Mọi bài viết và sản phẩm được giữ lại từ skv.lighting MUST mở được ở đúng đường dẫn cũ (cùng slug, giữ dấu "/"
  cuối như WordPress).
- Trong đợt chuyển từ WordPress: chỉ những mục đã được người dùng duyệt "Gỡ + 301" hoặc "Gộp" trong báo cáo dọn dẹp
  mới được chuyển hướng, và MUST chuyển 301 tới trang thay thế gần nghĩa nhất, không dồn hàng loạt về /tin-tuc hay /san-pham.
- Sau ngày phát hành: biên tập viên được đổi slug của trang đã xuất bản, hệ thống MUST tự sinh 301 từ địa chỉ cũ.
  Gỡ một trang đã xuất bản MUST do quản trị viên duyệt và chọn trang đích 301; biên tập viên chỉ được đề nghị gỡ.
- Mọi chuyển hướng MUST là 301 và đúng một bước (không chuỗi, không vòng), kể cả khi URL nhận vào khác chữ hoa,
  thiếu/thừa dấu "/" hay có tham số theo dõi.
- Trang danh mục đang có lượt nhấp (kể cả danh mục rỗng như Đèn Skylight, Đèn Tạo Hiệu Ứng) MUST có 301.
- 53 file catalog PDF đính kèm bài viết MUST được giữ nguyên đường dẫn.
- Trước khi phát hành MUST chạy kiểm tra toàn bộ danh sách URL cũ: 200 cho mục giữ, 301 cho mục gỡ, 0 lỗi 404.

Lý do: bài viết (36,7 nghìn lượt nhấp) và sản phẩm (25,4 nghìn) trong 16 tháng là nguồn khách chính
từ Google; file `content/legacy-redirects.json` hiện gộp 1.497 URL về 79 đích, vi phạm nguyên tắc này và phải sửa.

### II. Thông số chỉ từ tài liệu hãng

- Thông số kỹ thuật sản phẩm MUST lấy từ tài liệu của nhà sản xuất (datasheet, sổ tay, trang hãng),
  và nguồn MUST được ghi lại cho từng sản phẩm.
- Thông số trên skv.lighting cũ không được coi là nguồn; khi chưa có tài liệu hãng MUST ghi "chưa có tài liệu hãng".
- Không được tự đặt ra con số (số công trình, năm kinh nghiệm, bảo hành, thời gian gọi lại);
  chỗ cần số thật MUST để ô "Chờ sếp điền" cho tới khi có dữ liệu.
- Câu chữ nêu thông số viết khẳng định, không viết "theo sổ tay"; nguồn để trong tệp nguồn riêng.

Lý do: đợt soát NovaStar H-series ngày 17/11 tìm thấy 37 lỗi sai trên 259 thông tin của trang cũ.

### III. Tiếng Việt trước, đúng dấu

- Tiếng Việt là ngôn ngữ mặc định và đầy đủ nhất; bản tiếng Anh/Trung chỉ là bổ sung.
- Font chữ MUST hiển thị đúng dấu tiếng Việt (mặc định Familjen Grotesk); không dùng font làm vỡ dấu.
- Số theo kiểu Việt Nam (2,5; 1.600), xưng hô với khách là "bạn" hoặc "quý khách" thống nhất.

### IV. Theo thiết kế đã duyệt

- Trang chủ MUST theo bản "từng cảnh" người dùng đã duyệt (tông tối, video màn LED đầu trang,
  soi điểm ảnh, đèn sân khấu, 4 khung sản phẩm, công trình, đối tác, liên hệ), giữ thứ tự các phần.
- Mọi phần dùng chung một lề và lưới; không để khoảng đen trống làm khung hình thiếu đầy.
- Khi người dùng đưa trang mẫu, chỉ lấy bố cục; giữ font, màu, cách viết của SKV.
- Ảnh sản phẩm là ảnh thật của SKV hoặc hãng; không dùng ảnh minh họa giả làm sản phẩm.

### V. Nhanh, dễ dùng

- Đạt WCAG 2.2 AA (axe 0 lỗi trên máy tính và điện thoại), vùng chạm ≥ 44 px trên điện thoại. Trước phát hành MUST
  quét toàn bộ trang công khai ở khổ điện thoại (390 px) và máy tính (1440 px).
- LCP < 2,5 s và CLS < 0,1 trên 4G; ảnh lớn tải lười, video nén lại trước khi đưa lên.
- Hiệu ứng chuyển động MUST có phương án cho người bật giảm chuyển động và có nút dừng nếu chạy quá 5 giây.
- Gọi điện và Zalo MUST bấm được từ mọi trang trên điện thoại.

### VI. Nội dung tách khỏi code

- Sản phẩm, bài viết, công trình, đối tác MUST lưu ở dạng dữ liệu (thư mục `content/` hoặc CMS),
  không viết cứng trong giao diện.
- Nhân viên SKV MUST sửa được nội dung mà không cần sửa code, qua trang quản trị Payload CMS tại `/admin`.

## Ràng buộc kỹ thuật và dữ liệu

- Nền tảng: Next.js 16 (React 19). Phiên bản này có thay đổi lớn; trước khi viết code MUST đọc hướng dẫn trong
  `node_modules/next/dist/docs/` như AGENTS.md yêu cầu.
- Dữ liệu nguồn: WordPress skv.lighting (881 bài, 560 sản phẩm) sau khi áp dụng quyết định trong báo cáo dọn dẹp
  v2 (bỏ toàn bộ bài khử khuẩn/PRAVI, 23 sản phẩm ngừng bán gồm 19 Kystar và 4 màn LED cũ). Ô "Còn bán?" để trống
  nghĩa là vẫn bán.
- Thương hiệu trọng tâm khi sửa thông số: LedMan, NovaStar, BOE, PixelHue, DJPower, Muxwave.
- Bài dự án thi công luôn được giữ (bằng chứng cho khách và cho AI tìm kiếm).
- Liên hệ: hotline 0968 240 789, Zalo cùng số; form báo giá MUST lưu yêu cầu trước rồi mới gửi email qua SMTP của hộp thư sales@ (khóa trong biến môi trường).
- Nơi chạy web: VPS SKV hiện tại (Docker, sau Cloudflare + Caddy). Không build trên VPS: build trên máy tính thành image rồi đưa lên.
- Công cụ quản trị nội dung: Payload CMS 3 cài trong ứng dụng Next.js, dữ liệu trong PostgreSQL, sao lưu hằng đêm cùng nơi với bản sao lưu WordPress.
- Không đưa khóa bí mật, mật khẩu, file .env thật vào kho code.

## Quy trình làm việc và cổng kiểm tra

- Mỗi tính năng đi theo Spec Kit: specify → (clarify) → plan → tasks → implement → converge.
- Mỗi thay đổi giao diện MUST được chụp kiểm tra ở máy tính (1440 px), máy tính bảng (1024 px) và điện thoại (390 px),
  chạy axe, không lỗi console, không tràn ngang.
- Việc ra bên ngoài (đưa lên mạng, đổi DNS, xóa dữ liệu, gửi email) MUST được người dùng xác nhận trước.
- Thay đổi trên máy chủ thật MUST sao lưu cơ sở dữ liệu trước và ghi nhật ký thay đổi.
- Xóa thì đưa vào thùng rác, không xóa vĩnh viễn, trừ khi người dùng yêu cầu rõ.

## Governance

- Hiến pháp này đứng trên các thói quen khác của dự án; khi mâu thuẫn, làm theo hiến pháp hoặc sửa hiến pháp.
- Sửa đổi qua `/speckit-constitution`, MUST được người dùng (Mạnh) đồng ý, ghi lý do trong Sync Impact Report.
- Đánh số phiên bản: MAJOR khi bỏ hoặc định nghĩa lại nguyên tắc; MINOR khi thêm nguyên tắc/mục;
  PATCH khi sửa câu chữ.
- `/speckit-analyze` và bước kiểm tra trước phát hành MUST đối chiếu với các nguyên tắc I–VI.
- Hướng dẫn chạy dự án hằng ngày: README.md và AGENTS.md.

**Version**: 2.0.0 | **Ratified**: 2026-11-19 | **Last Amended**: 2026-11-21
