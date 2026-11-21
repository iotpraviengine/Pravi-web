# Rà soát LCP trang sản phẩm trên điện thoại (SC-003) — Fable, 21/11

Phạm vi: chỉ đọc và đo, không sửa mã, không commit, không đụng VPS. Đo bằng Lighthouse 13.6 (điện thoại, 4G chậm mô phỏng,
cùng cấu hình `lighthouserc.moi.json`) trên https://moi.skv.lighting.

## Kết luận ngắn

Nguyên nhân lớn nhất KHÔNG phải JS, font hay CSS. Đó là header `Critical-CH: Sec-CH-Prefers-Color-Scheme` do
`withPayload()` gắn vào mọi đường dẫn: Chrome nhận header này ở lần vào đầu tiên thì bỏ kết quả và tải lại trang từ đầu.
Lighthouse ghi là "Had redirects (1 redirects, +458 ms)"; bản mô phỏng tính lượt đó thành khoảng 800 ms.

Đo thử bỏ được lượt tải lại (gửi sẵn header gợi ý, không sửa gì trên web), trung vị 3 lần:

| Trang | Hiện tại | Không còn lượt tải lại | Giảm |
|---|---|---|---|
| /may-phun-khoi-1000w/ | 3,85 s | 2,51 s | 1,34 s |
| /boe-byh012-ultra-p1-25/ | 3,58 s | 2,67 s | 0,91 s |
| /novastar-h5/ | 3,43 s | 2,75 s | 0,68 s |
| /pixelhue-p10/ | 4,02 s (đo lại 4,05 s) | 2,74 s và 2,89 s (hai đợt) | khoảng 1,2 s |
| /den-chieu-logo-15w/ | 3,96 s | 2,91 s | 1,05 s |

Riêng thay đổi này chưa đủ: các trang còn 2,5–2,9 s, cần thêm 0,1–0,4 s từ các mục 2–4 bên dưới.

## Lighthouse mô phỏng ra 3,4–4 s như thế nào

Dòng thời gian mô phỏng của /pixelhue-p10/ (lần chạy 3,60 s, lấy từ đồ thị Lantern của chính Lighthouse):

| Mốc | Việc |
|---|---|
| 0 – 0,80 s | Lượt vào đầu bị bỏ vì `Critical-CH` (79 byte, HTTP/1.1) |
| 0,80 – 1,30 s | Tải HTML (15 KB nén) |
| 1,30 – 3,60 s | Ảnh sản phẩm 123 KB, tải chung băng thông với mọi thứ bên dưới |
| 0,80 – 1,75 s | 2 font preload (7 + 19 KB), 2 CSS (6 + 10 KB) |
| 1,30 – 2,70 s | Logo `skv-logo.png` 32 KB, ưu tiên High |
| 1,45 – 3,34 s | 7 tệp JS Next/React, khoảng 150 KB nén (tệp lớn nhất 71 KB xong lúc 3,34 s) |
| 3,34 – 3,52 s | Chạy JS (175 ms sau khi nhân 4 lần CPU) |

Quy tắc của Lantern: mọi yêu cầu tải XONG trước lúc LCP thật (trừ ảnh ưu tiên thấp) đều được coi là cản LCP và chia nhau
1,6 Mbit/s. Ở lần đo thật, JS xong lúc 1,17 s, ảnh xong lúc 1,5 s, nên toàn bộ JS bị tính vào. Vì vậy:

- Trang có ảnh nhỏ (H5 48 KB webp, máy khói 45 KB webp) vẫn 3,4 s: mốc chặn là JS 150 KB tải xong + chạy.
- Trang có ảnh JPG lớn (P10 123 KB, BOE 100 KB, đèn logo 84 KB — ảnh năm 2026 và một số ảnh cũ không có bản .webp): mốc
  chặn là ảnh.
- Lần chạy xấu bất thường (P10 6,26 s, BOE 5,11 s, máy khói 4,15 s): `<Link>` trỏ về trang chủ được Next tải trước
  (`/?_rsc=…` hai lần) kéo theo CSS của trang chủ (`1e_wu_su0-6oi.css`, 10 KB nén). Khi nó về kịp trước LCP thì bị tính
  là CSS chặn hiển thị. Xảy ra ở 4 trên 15 lần chạy trang sản phẩm.

## Những thứ đã nghi nhưng không phải nút thắt

- **CSS / globals.css**: trang sản phẩm chỉ tải 2 tệp, tổng 16 KB nén; Lighthouse không báo CSS thừa. Dọn `globals.css`
  (2.641 dòng) được dưới 100 ms, không đáng làm vì LCP.
- **Client component** (`MenuDong`, `ThanhGoiNhanh`): mã rất nhỏ. 150 KB JS là phần lõi Next/React, bỏ hai component này
  không giảm được.
- **Font**: 26 KB cho 2 tệp preload, đã `display: swap`, không chặn hiển thị.
- **Preload ảnh LCP bằng `imagesrcset`**: React đã tự chèn `<link rel="preload" as="image" imageSrcSet … fetchPriority="high">`
  trong `<head>`. Không cần thêm.
- **HTTP/3**: đo thử tắt QUIC thì tệ hơn (3,33 s so với 2,74 s). Giữ nguyên.
- **Dãy 8 ảnh nhỏ**: tải xong sau LCP nên không bị tính.

## Đề xuất (xếp theo hiệu quả)

### 1. Bỏ `Critical-CH` — ước giảm 700–1.300 ms (đã đo)

- Tệp: `next.config.ts`. `withPayload` (node_modules/@payloadcms/next/dist/withPayload/withPayload.js, dòng 87–101) gắn
  `Accept-CH`, `Vary`, `Critical-CH` cho `/:path*`.
- Sửa: bọc kết quả `withPayload(nextConfig)`, lọc header `Critical-CH` khỏi hàm `headers()`:

  ```ts
  const cauHinh = withPayload(nextConfig);
  const headersGoc = cauHinh.headers;
  cauHinh.headers = async () =>
    ((await headersGoc?.()) ?? []).map((r) => ({ ...r, headers: r.headers.filter((h) => h.key.toLowerCase() !== "critical-ch") }));
  export default cauHinh;
  ```

- Giữ `Accept-CH` để trang quản trị vẫn nhận gợi ý sáng/tối từ yêu cầu thứ hai.
- Rủi ro: thấp. Trang quản trị Payload có thể nháy sai giao diện sáng/tối ở lần mở đầu tiên. Trang công khai không dùng
  header này.
- Lợi cho khách thật: lượt tải lại này xảy ra với mọi khách Chrome vào lần đầu, tốn 380–830 ms thật trong các lần đo.
- Kiểm: `curl -sI https://moi.skv.lighting/pixelhue-p10/` không còn `critical-ch`; Lighthouse hết dòng "Had redirects".

### 2. Logo đầu trang — ước giảm 150–250 ms (ước tính, chưa đo riêng)

- Tệp: `src/app/(site)/layout.tsx` (thẻ `<img src="/trang-chu/skv-logo.png" width={256} height={212}>`), tệp ảnh
  `public/trang-chu/skv-logo.png`.
- Hiện: PNG 256×212, 32 KB, hiển thị rộng 30 px. React tự chèn `<link rel="preload" as="image">` cho logo, đứng TRƯỚC
  preload ảnh sản phẩm trong `<head>`, cùng ưu tiên High.
- Sửa: xuất bản logo rộng 96 px dạng WebP (khoảng 2–4 KB) cho đầu trang; thêm `fetchPriority="low"` vào thẻ `<img>` để
  React không preload nó.
- Rủi ro: thấp. Cần xem lại logo trên màn hình mật độ 3x (96 px đủ cho 30 px × 3). Tôi chưa chạy thử việc React bỏ
  preload khi `fetchPriority="low"`, cần xem lại HTML sau khi sửa.

### 3. Tắt tải trước cho `<Link>` về trang chủ — bỏ các lần chạy xấu 4–6 s, trung vị giảm 0–100 ms

- Tệp: `src/app/(site)/layout.tsx` (logo `<Link href="/">`), `src/components/mau-trang/TrangSanPham.tsx` (breadcrumb
  `<Link href="/">Trang chủ</Link>`), và các mẫu trang khác có breadcrumb tương tự.
- Sửa: đổi thành `<a href="/">`. Trang chủ dùng root layout khác (`(trang-chu)`), bấm vào là tải lại cả trang, nên tải
  trước không có ích.
- Tùy chọn: `prefetch={false}` cho `<Link href="/bao-gia/">` và `/lien-he/` ở đầu trang, chân trang, `MenuChinh.tsx`.
- Rủi ro: gần như không với "/". Với `/bao-gia/` thì bấm vào chậm hơn một chút vì không còn dữ liệu tải sẵn.

### 4. Bản WebP cho ảnh chưa có — ước giảm 300–400 ms ở P10, BOE, đèn logo (ước tính)

- Hiện: `du-lieu/uploads` có 60.160 tệp .jpg, 44.759 tệp .webp; thư mục 2026/03 không có .webp nào. Điện thoại mật độ 3x
  luôn chọn cỡ 800w, nên P10 tải JPG gốc 123 KB, BOE 100 KB, đèn logo 84 KB (các trang có webp chỉ 45–48 KB).
- Sửa: chạy một lần (trên máy, không phải lúc web chạy) tạo `ten.jpg.webp` cạnh các tệp còn thiếu, đúng quy ước plugin
  WebP cũ. `src/lib/anhWp.ts` đã tự chọn bản .webp khi có, không cần sửa mã.
- Rủi ro: trung bình. Khoảng 15.000 tệp mới phải đưa lên VPS (dung lượng, thời gian đồng bộ) — cần bạn quyết. Chất lượng
  nén nên xem bằng mắt với ảnh sản phẩm nền trắng.
- Có thể làm hẹp trước: chỉ ảnh đầu của sản phẩm (ảnh LCP).

### 5. Cloudflare: tắt Email Address Obfuscation — ước giảm 0–100 ms, việc trên bảng điều khiển

- Hiện: Cloudflare chèn `cdn-cgi/scripts/…/email-decode.min.js` vì chân trang có `mailto:`. Tệp này nằm trong nhóm bị
  tính cản LCP. Thêm nữa, `challenge-platform/…/jsd/main.js` (JavaScript Detections) chiếm 315 ms luồng chính, ảnh hưởng
  TBT chứ không phải LCP.
- Sửa: tắt Email Address Obfuscation trong Scrape Shield của vùng. Tôi không đụng vào Cloudflare.
- Rủi ro: địa chỉ email hiện rõ trong HTML cho bot thu thập (email này vốn đã công khai trên web).

## Dự đoán sau khi làm

- Chỉ mục 1: 2,5–2,9 s (đã đo bằng cách giả lập).
- Mục 1 + 2 + 3 + 4: ước 2,2–2,5 s. Đây là ước tính từ dòng thời gian mô phỏng, sát ngưỡng, phải đo lại sau khi sửa.
- Nếu vẫn sát 2,5 s: phần còn lại là 150 KB JS lõi của Next, không có cách rẻ để bỏ.

## Giới hạn của lần rà soát này

- Mục 1 đo bằng cách cho Lighthouse gửi sẵn header `Sec-CH-Prefers-Color-Scheme` (Chrome không tải lại nữa), chưa phải
  bản đã sửa mã.
- Thử chặn từng nhóm tệp (`--blocked-url-patterns`: ảnh nhỏ, JS, font, script Cloudflare) cho kết quả ngược (LCP tăng),
  vì yêu cầu bị chặn làm méo đồ thị mô phỏng. Tôi bỏ các số này, nên mục 2, 4, 5 là ước tính, không phải số đo.
- Mỗi biến thể chỉ 3 lần chạy; dao động giữa các lần khoảng 300–600 ms.
