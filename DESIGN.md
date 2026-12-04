---
name: SKV Lighting
description: Website màn hình LED, bộ xử lý hình ảnh, đèn và thiết bị sân khấu cho khách B2B Việt Nam, xem chủ yếu trên điện thoại.
colors:
  accent: "#d23a1f"
  accent-hover: "#b8301a"
  link: "#c8321a"
  brand-logo: "#e85a0a"
  ink: "#1d1d1f"
  ink-2: "#6e6e73"
  ink-soft: "#424245"
  paper: "#ffffff"
  paper-alt: "#f5f5f7"
  hairline: "#d2d2d7"
  control: "#e8e8ed"
  control-line: "#86868b"
  stage-dark: "#0b0c0e"
  danger: "#d70015"
typography:
  display:
    fontFamily: "Familjen Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.5rem + 2vw, 3.25rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Familjen Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.35rem + 1.6vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Familjen Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Familjen Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Familjen Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  image: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "999px"
spacing:
  gutter: "clamp(16px, 4vw, 40px)"
  section-desktop: "clamp(72px, 6vw + 40px, 128px)"
  section-mobile: "44px"
  head-gap: "32px"
  head-gap-mobile: "16px"
  tap: "44px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 26px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.accent}"
  button-on-dark:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 26px"
    height: "52px"
  link-arrow:
    textColor: "{colors.accent}"
    typography: "{typography.label}"
    height: "44px"
  image-tile:
    backgroundColor: "{colors.paper-alt}"
    rounded: "{rounded.image}"
  panel:
    backgroundColor: "{colors.paper-alt}"
    rounded: "{rounded.sm}"
    padding: "56px"
---

# Design System: SKV Lighting

## Overview

**Creative North Star: "Phòng trưng bày kỹ thuật"**

Trang web là một showroom sáng và sạch, nơi ảnh công trình thật là nhân vật chính. Chữ ít, số liệu rõ, mọi khối đều dẫn tới một việc cụ thể: xem công trình, xem thiết bị, nhắn Zalo. Nền trắng và xám rất nhạt (`paper`, `paper-alt`) làm khung; màu đỏ SKV chỉ dùng để chỉ hướng (liên kết có mũi tên, trạng thái rê chuột), không dùng làm mảng trang trí.

Khách chủ yếu xem trên điện thoại. Khi "đẹp" và "thấy được nhiều thông tin" xung đột trên điện thoại, **thông tin thắng**: ảnh vừa phải, lưới dày, khoảng trắng gọn, khách lướt nhanh vẫn thấy nhiều nhóm và nhiều công trình. Máy tính được phép thoáng và điện ảnh hơn (video phủ toàn khung, khoảng cách phần lớn).

Nền tối (`stage-dark`) là ngoại lệ có chủ đích: video đầu trang trên máy tính và khối lời mời cuối trang. Nó không bao giờ là một tấm chắn ngang giữa các phần nền sáng.

**Key Characteristics:**
- Nền sáng, phẳng, phân lớp bằng tông (trắng / xám nhạt), gần như không dùng bóng đổ.
- Ảnh công trình thật, bo góc nhẹ, không lọc màu.
- Một phông duy nhất (Familjen Grotesk, có đủ dấu tiếng Việt), đậm 600 cho tiêu đề, chữ thường.
- Đỏ SKV chỉ cho liên kết và trạng thái; nút chính là viên thuốc tối.
- Điện thoại: dày thông tin, ít cuộn; máy tính: thoáng hơn.

## Colors

Bảng màu trung tính kiểu showroom, một màu nhấn đỏ dùng tiết kiệm.

### Primary
- **Đỏ SKV** (`accent`): liên kết có mũi tên ("Tất cả sản phẩm →"), chữ tiêu đề thẻ khi rê chuột, nền nút chính khi rê chuột. `accent-hover` cho trạng thái nhấn của nút đỏ hiếm hoi.
- **Đỏ liên kết** (`link`): liên kết trong đoạn văn trên nền trắng (tương phản 5,3:1).
- **Cam logo** (`brand-logo`, `#e85a0a`): màu của logo elip chính thức (`public/images/brand/skv-logo-chinh-thuc.svg`, chốt 04/12); chỉ trong logo, không dùng cho chữ hay nền.

### Neutral
- **Mực** (`ink`): chữ chính, nền nút chính trên nền sáng.
- **Mực phụ** (`ink-2`): mô tả dưới tiêu đề phần, ngày đăng, số sản phẩm.
- **Mực mềm** (`ink-soft`): chữ thân dài cần dịu hơn `ink`.
- **Giấy** (`paper`): nền trang.
- **Giấy xám** (`paper-alt`): nền ô ảnh khi chưa tải, nền khối nổi (khối phân phối), dải nền xen kẽ.
- **Đường mảnh** (`hairline`), **điều khiển** (`control`, `control-line`): viền ô nhập, nút phụ, đường chia.
- **Sân khấu tối** (`stage-dark`): nền video máy tính và khối kết. Chữ trên nó: `#f5f5f7` và `#a1a1a6`.

### Named Rules
**The No Dark Slab Rule.** Trên trang nền sáng, không đặt một mảng nền tối chiếm cả chiều ngang chỉ để chứa chữ. Nền tối chỉ hợp lệ khi phía sau là video/ảnh (chữ đè lên hình) hoặc là khối kết cuối trang. Kiểm: chụp 390 px, nếu thấy một dải đen không có hình nằm giữa hai phần trắng là sai.

**The Red On Grey Rule.** Chữ đỏ trên nền `paper-alt` dùng `link`, không dùng `accent`: `accent` trên `paper-alt` chỉ đạt 4,41:1 (cần 4,5:1).

**The Red Points The Way Rule.** Đỏ SKV chiếm dưới 5% diện tích một màn hình. Nó chỉ hướng, không trang trí: không nền đỏ cả khối, không viền đỏ, không chữ tiêu đề đỏ khi đứng yên.

## Typography

**Display Font:** Familjen Grotesk (dự phòng Segoe UI, system-ui)
**Body Font:** Familjen Grotesk
**Label Font:** Familjen Grotesk

**Character:** Một họ chữ grotesk gọn, hơi kỹ thuật, đủ dấu tiếng Việt; thứ bậc tạo bằng cỡ và độ đậm, không đổi phông.

### Hierarchy
- **Display** (600, 32–52 px, 1.05, -0.03em): chỉ H1 đầu trang. Điện thoại 28 px.
- **Headline** (600, 28–44 px, 1.08, -0.025em): tiêu đề phần (H2). Điện thoại 24 px.
- **Title** (600, 18 px, 1.35): tên công trình, tên bài, tên nhóm thiết bị. Điện thoại 14–15 px trong lưới dày.
- **Body** (400, 17 px, 1.55): văn thân, tối đa 52–65 ký tự mỗi dòng. Điện thoại 15–16 px cho mô tả phần.
- **Body đọc** (400, 19 px từ 640 px, 20 px từ 1024 px): riêng thân bài viết (trang để đọc lâu), cột đọc 640 px, khoảng 77 ký tự mỗi dòng. Điện thoại giữ 17 px. Người dùng chốt 26/11.
- **Label** (400, 13–14 px): ngày, số lượng, chú thích. Không nhỏ hơn 13 px.

### Named Rules
**The Reading Column Rule.** Trang bài viết: tiêu đề, chữ, ảnh, bảng, khối lưu ý, FAQ cùng một cột đọc 640 px, thẳng mép trái và phải; mục lục 224 px bên phải, khung căn giữa màn hình. Ảnh không kéo giãn quá cỡ gốc.

**The Balanced Head Rule.** Tiêu đề dùng `text-wrap: balance`, đoạn văn dùng `text-wrap: pretty`; không chữ in hoa toàn bộ, không giãn chữ cho tiêu đề.

## Layout

- **Khung:** rộng tối đa 1280 px + 2 lề; lề `gutter` 16 px (điện thoại) đến 40 px.
- **Điểm gãy:** ≤ 639 px (điện thoại), ≤ 1023 px (máy tính bảng), ≥ 1100 px (đầu trang đầy đủ).
- **Nhịp phần:** đầu phần là tên trái, liên kết "→" phải (xuống dòng trên điện thoại); khoảng giữa các phần 72–128 px trên máy tính, **44 px trên điện thoại**; khoảng từ đầu phần tới nội dung 32 px, **16 px trên điện thoại**.
- **Lưới máy tính:** công trình 3 cột (ảnh 3:2), thiết bị 6 cột (ảnh vuông), kiến thức 3 cột (ảnh 16:10).
- **Lưới điện thoại:**
  - Dải cuộn ngang: mỗi ô 42% bề ngang (thấy hơn 2 ô), cuộn bắt điểm.
  - Danh sách: ảnh trái 96–104 px, chữ phải (công trình, bài viết).
  - Nhóm thiết bị, logo hãng: 3 cột.

### Named Rules
**The First Screen Rule.** Trên điện thoại 390×844, màn hình đầu tiên phải thấy phần đầu trang và tiêu đề phần kế tiếp. Đầu trang điện thoại không cao quá khoảng 450 px.

**The Scroll Budget Rule.** Trang chủ ở 390 px không dài quá khoảng 4.200 px (không tính chân trang). Thêm một phần mới thì phải gọn phần khác.

**The Landscape Media Rule.** Video và ảnh nằm ngang không bị cắt vào khung dọc trên điện thoại (phóng 2 lần sẽ mờ). Trên điện thoại, video ngang hiện trọn khung 16:9 trong lề trang; chỉ dùng khung dọc khi có bản xuất dọc riêng.

## Elevation & Depth

Hệ thống phẳng. Chiều sâu đến từ phân lớp tông (`paper` trên `paper-alt`) và từ chính ảnh. Bóng đổ chỉ dùng cho thứ nổi trên nội dung: nút Zalo nổi và menu mở (`0 12px 32px rgba(0,0,0,.12)` ở nền sáng).

### Named Rules
**The Flat Page Rule.** Thẻ, ô ảnh và khối nội dung không có bóng đổ và không viền; tách nhau bằng khoảng trắng hoặc nền `paper-alt`.

## Shapes

- **Ô ảnh:** bo nhẹ 6 px, cắt `cover`; rê chuột phóng 1,035 lần trong 0,6 s.
- **Khối nổi** (khối phân phối, khung video điện thoại): 8 px.
- **Ô điều khiển, thẻ trang con:** 12–16 px.
- **Nút:** viên thuốc (999 px); nút tròn (dừng video) 50%.

## Components

### Buttons
- **Shape:** viên thuốc (999 px), cao 48 px trên nền sáng, 52 px trên nền tối, chữ 600.
- **Primary (nền sáng):** nền `ink`, chữ trắng; rê chuột chuyển sang `accent`.
- **Primary (nền tối/đè video):** nền trắng, chữ `ink`; rê chuột `#e9e9ee`.
- **Nhấn:** co 0,97; tắt khi bật giảm chuyển động.
- **Liên kết mũi tên:** chữ đỏ `accent` 600 + "→", cao tối thiểu 44 px; mũi tên trượt 4 px khi rê chuột. Trên nền tối dùng chữ trắng.

### Cards / Containers
- **Thẻ công trình / bài viết:** ô ảnh + tên (Title, tối đa 2–3 dòng) + dòng phụ (Label, `ink-2`); tên chuyển đỏ khi rê chuột hoặc focus.
- **Ô không gian:** ảnh 4:5, lớp chuyển tối ở 45% dưới, tên và số công trình chữ trắng đè lên.
- **Khối nổi:** nền `paper-alt`, bo 8 px, đệm 56 px (điện thoại 24/20 px).

### Navigation
- Đầu trang một hàng, nền kính mờ sáng; điện thoại: logo trái, "Zalo" và nút "Menu" phải.
- Chân trang tối; trên điện thoại các nhóm liên kết gập lại, mỗi dòng cao tối thiểu 44 px.
- Nút Zalo nổi góc phải dưới, có bóng đổ.

### Video đầu trang
- Máy tính: phủ toàn khung, chữ trắng đè lên với lớp chuyển tối chéo, nút dừng tròn 44 px ở góc phải dưới.
- Điện thoại: khung 16:9 bo 8 px trong lề trang, chữ nằm dưới trên nền sáng, nút dừng 44 px ở góc phải trên của khung video.
- Giảm chuyển động: không phát, chỉ hiện ảnh poster.

## Do's and Don'ts

### Do:
- **Do** kiểm mọi thay đổi giao diện bằng ảnh chụp ở 360 và 390 px (`npm run chup:giao-dien`) trước khi báo xong. Bộ chụp so 10 trang chính ở 360/390/1440 px với ảnh chuẩn trên máy (`tests/giao-dien/anh-chuan/`, không vào git), kiểm tràn ngang, vùng bấm, chữ ≥ 13 px, The First Screen Rule, The Scroll Budget Rule và axe. Xem trước/sau: `npx playwright show-report bao-cao-giao-dien`. Đã duyệt thay đổi bằng mắt thì ghi ảnh chuẩn mới: `npm run chup:giao-dien:cap-nhat`.
- **Do** giữ vùng bấm tối thiểu 44×44 px cho nút, liên kết đứng riêng, mục menu và mục chân trang trên điện thoại.
- **Do** dùng ảnh đủ nét: ảnh trong ô phải rộng ít nhất gấp 2 bề ngang ô hiển thị.
- **Do** ưu tiên mật độ trên điện thoại: dải cuộn 42%, lưới 3 cột, danh sách ảnh trái 96–104 px.
- **Do** để máy tính giữ nguyên khi sửa riêng cho điện thoại (đặt trong `@media (max-width: 639px)`).

### Don't:
- **Don't** đặt mảng nền tối cả chiều ngang không có hình giữa các phần nền sáng (The No Dark Slab Rule).
- **Don't** cắt video/ảnh ngang vào khung dọc trên điện thoại.
- **Don't** dùng đỏ SKV làm nền khối, viền hay chữ tiêu đề đứng yên.
- **Don't** thêm bóng đổ hay viền cho thẻ nội dung.
- **Don't** để chữ dưới 13 px, hoặc chữ trắng đè lên vùng video sáng mà không có lớp tối phía sau.
- **Don't** để trang tràn ngang ở 360 px.
