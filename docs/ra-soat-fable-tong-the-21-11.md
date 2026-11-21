# Rà soát tổng thể trước khi lên VPS (Fable, 21/11/2026)

Phạm vi: bộ chạy VPS của Phase 8 (chưa commit), kế hoạch T090–T095, lỗ hổng toàn cục giữa spec / hiến pháp / tasks và code.
Cách làm: chỉ đọc. Đọc code, cấu hình, bộ cài WordPress ở `Dựng mô phỏng\vps-skv`, truy vấn đếm trên DB thử ở máy, gọi thử
bản đang chạy ở `localhost:8080`. Không chạm VPS, không chạm mạng ngoài. Số RAM bên dưới là **ước tính từ cấu hình**, chưa
đo; T090 phải đo thật.

## A. Kết luận ngắn

- Bộ chạy **chạy được cạnh WordPress ở tải thường** (ước 2,2–2,5 GB / 4 GB), nhưng **tổng các mức trần là ~3,9 GB**, vượt
  điều kiện dừng 3,2 GB của research 9. Chỉ kết luận được sau khi đo ở T090; cần swap và giới hạn tải khi quét.
- Có **10 mục chặn** phải xử lý trước khi chép gì lên VPS (mục B). Hai mục nặng nhất: DB ở máy lẫn dữ liệu thử, và đường dẫn
  có đuôi không tồn tại đang trả mã 200.
- Rủi ro lớn nhất cho SC-002 không nằm ở hạ tầng: **537/537 sản phẩm đang ẩn toàn bộ mô tả và nội dung** (văn chờ duyệt),
  chỉ 60 sản phẩm có thông số đã đối chiếu. Cần sếp quyết trước ngày chuyển (mục D-1).

## B. Mục chặn trước khi lên VPS

| # | Vấn đề | Chỗ | Đề xuất |
|---|---|---|---|
| B1 | DB thử ở máy lẫn dữ liệu thử: 884 yêu cầu báo giá (20–21/11), 2 tài khoản fixture, 2.146 dòng nhật ký, khóa API AI. Không được `pg_dump` DB này lên VPS. | DB `skv` ở máy; tasks T091 không nói DB nào đi lên | Dựng **DB phát hành** từ trắng: `payload migrate` → `nhap:wp` đủ các bước → `suon` → `gan-hang-theo-danh-muc` → quét URL 100 % → mới dump. Ghi thành một lệnh/tài liệu chạy lại được. |
| B2 | Đường dẫn **có đuôi** không tồn tại trả **200** (đo ở máy: `/wp-login.php`, `/sitemap_index.xml`, `/wp-content/themes/flatsome/style.css` đều 200; `/khong-co-trang-nay/` đúng 404). Matcher của proxy bỏ qua mọi thứ có đuôi, trang bắt-tất-cả gọi `notFound()` ra 200. Bot dò `.php`, `.xml` sẽ được 200 và tốn một lần dựng trang. | `src/proxy.ts` dòng `matcher`; `(site)/[...duongdan]/page.tsx` | Thu hẹp phần bỏ qua: chỉ `/_next/`, `/api`, `/admin`, tệp trong `public/`, `robots.txt`, `sitemap.xml`, `llms.txt`, icon. Còn lại đi qua proxy → 404 thật. Thêm ca e2e cho 3 URL trên. |
| B3 | Khối Caddy mới làm mất lớp chặn của WordPress: `skv_site` chặn `uploads/wpcf7_uploads/*`, `woocommerce_uploads/*`, `wc-logs/*`, `*.sql`, `*.zip`, `*.bak`, `*.log`; `skv_gd2` chỉ chặn `*.php`. Sau ngày chuyển các tệp đó (kể cả tệp khách gửi qua form cũ) mở công khai. | `docker/vps/Caddyfile` dòng 28–38 so với `vps-skv/conf/Caddyfile.cloudflare` `@blocked` | Chép nguyên `@blocked` (phần uploads và đuôi tệp) vào `handle /wp-content/uploads/*`. Thêm `respond 404` cho `/wp-includes/*`, `/wp-json/*`, `/wp-content/*` ngoài uploads. |
| B4 | `core.autocrlf=true`, không có `.gitattributes`: sau commit + checkout, `docker/vps/sao-luu.sh` và `scripts/dong-anh-docker.sh` thành CRLF → cron trên VPS lỗi `bash\r`. | gốc kho | Thêm `.gitattributes`: `*.sh text eol=lf`, `Dockerfile text eol=lf`, `Caddyfile text eol=lf`. Kiểm `file sao-luu.sh` trước khi chép. |
| B5 | Phase 8 chưa commit; ảnh `skv/web-gd2:88ec7b8-thu` đã build từ cây bẩn nên thẻ không khớp code. T082–T089 vẫn `[ ]`. | `git status`, `docker images` | Commit, đánh dấu tasks, build lại; chỉ đưa lên VPS ảnh có thẻ khớp commit sạch. |
| B6 | Chưa chọn cách chặn truy cập `moi.skv.lighting`. `basic_auth` Caddy đụng 3 thứ: `quet-url`, `quet-a11y`, Lighthouse chưa gửi được header `Authorization`; tài khoản AI biên tập dùng khóa API cũng ở header `Authorization`. Cloudflare gói Free chỉ 5 luật tùy biến, đang dùng 4, T091 cần thêm luật `/admin`. | `docker/vps/Caddyfile` dòng 78; `scripts/quet-url/index.ts`; `vps-skv/LUAT-CLOUDFLARE.md` | Đề xuất: gộp luật 1 + 2 (cùng Block) để có chỗ; thêm một luật chặn `moi.skv.lighting` với IP ngoài danh sách (văn phòng + nhà). Không dùng `basic_auth`. `noindex` đã có 2 lớp (meta + `X-Robots-Tag`). |
| B7 | Đĩa: ảnh migrate **2,78 GB**, ảnh web 0,43 GB. Hai môi trường (thu + chinh) cộng một thẻ cũ để quay lui ≈ 9,6 GB; đĩa trống 18 GB (18/11) → chạm ngưỡng dừng 8 GB. `image prune -f` hằng tuần không xóa ảnh có thẻ. | `Dockerfile` đích `dung`; cron `vps-skv/conf/cron-skv` | Xóa ảnh migrate ngay sau khi `migrate` xong; trên VPS giữ tối đa 2 thẻ ảnh web. Ghi vào `van-hanh-vps.md`. |
| B8 | Chưa có đường tạo quản trị viên thật trên VPS: Caddy chặn `first-register` (đúng), script có sẵn chỉ là fixture đọc `FIXTURE_*`. | `scripts/fixture-cong/index.ts`; `src/collections/NguoiDung.ts` dòng 32 | Viết script nhỏ `payload run` tạo 1 quản trị viên từ biến môi trường tạm, chạy bằng ảnh migrate; mật khẩu do bạn tự gõ trên VPS, đổi ngay sau lần đăng nhập đầu. |
| B9 | Thêm volume `/srv/skv-gd2/media` cho Caddy buộc **tạo lại container Caddy của web đang sống** (gián đoạn ~5–10 giây). Tệp `conf/Caddyfile` là bind-mount một tệp: sửa bằng `sed -i`/`mv` đổi inode, container vẫn thấy tệp cũ. | `vps-skv/compose.yml` dịch vụ `caddy` | Làm ngoài giờ, có bạn xác nhận. Sửa Caddyfile bằng `cp` đè (như `bat-cloudflare.sh`), `caddy validate` trước `reload`. Trong `/srv/skv` chỉ dùng `stop`, không `down` (mạng `skv_default` đang có `web` bám vào). |
| B10 | Chưa đo gì trên VPS: RAM nền, **có swap không**, đĩa trống hiện tại, cổng SMTP 465 đi ra. | T090 | Xem mục C bước 1. Không có swap → đề nghị tạo swapfile 2 GB (đổi cấu hình hệ thống, cần bạn đồng ý). |

## C. Đánh giá bộ chạy VPS

**RAM (ước tính, 4 GB):**

| Thành phần | Thường | Trần |
|---|---|---|
| Hệ điều hành + Docker | 0,35 GB | 0,4 GB |
| MariaDB (buffer pool 512 MB) | 0,65 GB | 0,75 GB |
| PHP-FPM (3–12 tiến trình × 60–80 MB + opcache 192 MB) | 0,4 GB | 1,1 GB |
| Redis + Caddy | 0,15 GB | 0,2 GB |
| `web` (Node heap 768 MB, `mem_limit` 1 GB) | 0,35–0,6 GB | 1,0 GB |
| `postgres` (`mem_limit` 640 MB) | 0,15–0,3 GB | 0,64 GB |
| **Tổng** | **2,1–2,5 GB** | **~4,1 GB** |

- Hai đỉnh khó trùng nhau: trước ngày chuyển khách ở WordPress, web mới chỉ có người thử; sau ngày chuyển PHP-FPM về mức
  rảnh. Lúc nguy hiểm: quét URL / a11y dồn vào `moi` giữa giờ làm, và 2:30–3:05 khi hai bộ sao lưu chạy nối nhau.
- `web` chạm 1 GB sẽ bị giết và tự chạy lại (~40 giây). Caddy không thử lại nên khách thấy 502. Đề xuất thêm
  `lb_try_duration 15s` vào `reverse_proxy`.
- Không có tối ưu ảnh lúc chạy (`anhWp.ts` chỉ đọc cỡ có sẵn), nên mục "đỉnh RAM khi tối ưu ảnh lạnh" của research 9 chỉ còn
  là lúc tải ảnh mới trong `/admin`.

**Từng điểm được hỏi:**

- **Mạng `skv_default`:** đúng. Bí danh `web-gd2`, Postgres chỉ ở mạng `rieng`. Route `/api/noi-bo` có mã suy từ
  `PAYLOAD_SECRET` nên container WordPress không gọi được. Điểm yếu nhỏ: container trong `skv_default` gọi thẳng `web:3000`
  và giả `CF-Connecting-IP` được (chỉ vượt giới hạn tần suất form).
- **Volume Caddy:** `/wp-content/uploads` dùng mount sẵn có, không cần thêm. `/media` cần thêm volume → B9.
- **Quyền thư mục:** `install -d -o 1001 -g 1001 media backup` đúng với UID trong ảnh. `backup` do root ghi (cron) cũng ổn.
  Uploads mount chỉ đọc, đọc được vì tệp WordPress mở quyền đọc cho mọi người; kiểm lại một thư mục con bằng `ls -ld`.
- **Migrate:** `push: false`, 29 migration ở máy đều có lô thật (1–26) → không gặp câu hỏi "dev mode" của Payload. Thứ tự
  bắt buộc: `postgres` → nạp dump → `migrate` → `web`.
- **`SITE_ENV`:** đóng cứng trong ảnh, đúng. Nhưng "gỡ noindex" ở T093 nghĩa là **đổi sang ảnh khác** (`-chinh`), không phải
  bật cờ. Ảnh `-chinh` phải được thử trước giờ chuyển.
- **`NEXT_PUBLIC_SITE_URL`:** đóng cứng lúc build, cả `serverURL` của Payload. Ảnh `-thu` chạy đủ trên `moi`. Ảnh `-chinh`
  chạy dưới `moi` thì trang công khai xem được (canonical trỏ `skv.lighting`) nhưng `/admin` không dùng được. `quet-url`
  với `--goc moi` sẽ báo sai canonical trên ảnh `-chinh` nếu công cụ so cả tên miền; cần kiểm trước diễn tập.
- **Build đọc DB ở máy:** trang dựng sẵn mang dữ liệu của DB lúc build, tự làm mới sau ~1 phút. Build ảnh phát hành trên
  DB phát hành (B1), không phải DB thử.
- **Cache Cloudflare:** gói Free, không có luật "cache everything" → HTML không bị cache; chỉ tệp tĩnh. Ngày chuyển "Purge
  Everything" một lần là đủ. `immutable` 1 năm cho `/media` chấp nhận được vì tên tệp mới không trùng.
- **Uploads đổi sau ngày dump:** không cần đồng bộ trên VPS vì `web` và Caddy đọc thẳng thư mục uploads của WordPress. Chỉ
  bản ở máy cũ đi (ở máy mới có 506 MB / 4,9 GB).
- **Sao lưu:** logic ổn (tệp tạm, kiểm đọc lại, giữ 7 bản). Thiếu: `.env` và **ảnh web** không nằm trong bản sao lưu nào, mà
  build lại ảnh cần DB → mỗi lần triển khai nên đẩy `docker save` ảnh web (0,43 GB) lên Drive. Kiểm `zstd` có trên máy chủ
  (bộ WordPress đã dùng nên chắc có).
- **Khôi phục:** mục 2 phụ thuộc bộ WordPress (Caddy, uploads). Ngày tắt hẳn WordPress phải tách Caddy và uploads ra trước
  (chưa có task, xem D-11).

## D. Lỗ hổng toàn cục (12 mục)

1. **Trang sản phẩm mỏng sau ngày chuyển — rủi ro SC-002.** 537/537 sản phẩm đã xuất bản có `canDuyetVan = true` →
   `TrangSanPham.tsx` dòng 116 ẩn cả mô tả ngắn lẫn nội dung; 23.086 hàng thông số chưa đối chiếu, chỉ 322 hàng của 60 sản
   phẩm đã đối chiếu; 69/71 nhóm sản phẩm cũng chờ duyệt văn. Sản phẩm mang 25,4 nghìn lượt nhấp, nhóm 14 nghìn. Không có
   task nào đặt ngưỡng duyệt trước ngày chuyển. Đề xuất: thêm cổng "duyệt văn + đối chiếu thông số cho 100 sản phẩm nhiều
   lượt nhấp nhất (76 % lượt nhấp sản phẩm; 60 sản phẩm đầu = 62 %) và 20 nhóm đầu" trước T095, hoặc sếp chấp nhận rủi ro
   bằng văn bản.
2. **Đường dẫn có đuôi trả 200** (B2) — trái contracts/duong-dan.md bước 8 "404 thật".
3. **Sitemap cũ của Rank Math.** `/sitemap_index.xml`, `/post-sitemap.xml`… đang khai trong Search Console; web mới trả
   HTML 200. Đề xuất: Caddy 301 `/sitemap_index.xml` và `/*-sitemap.xml` → `/sitemap.xml`; thêm bước "nộp sitemap mới" vào
   `ngay-chuyen.md`.
4. **Mất lớp chặn tệp nhạy cảm trong uploads** (B3).
5. **Đo lường và xác minh Search Console.** Trong `src/` và `public/` không có GA4/GTM, không có thẻ
   `google-site-verification`. Nếu Search Console đang xác minh bằng thẻ meta hoặc plugin WordPress thì mất quyền xem ngay
   sau khi chuyển → T094, T097 không làm được. Đề xuất: trước T094 kiểm cách xác minh, chuyển sang bản ghi DNS TXT; quyết có
   giữ GA4/pixel không rồi thêm task.
6. **DB nào là bản chính** (B1) chưa được viết ở đâu. Đề xuất ghi vào `ngay-chuyen.md`: từ T091, Postgres trên VPS là bản
   chính; máy tính không bao giờ ghi đè VPS sau khi nhân viên bắt đầu sửa.
7. **T087 đo LCP chưa đại diện.** `lighthouserc.json` đo `localhost:8080` trên máy không có ảnh sản phẩm (5 GB uploads chưa
   tải) → `anhWp` không ra `srcset`, ảnh LCP không tải. Đề xuất: đo lại 6 URL đó trên `moi` qua Cloudflare ở T092 và lấy số
   này làm kết quả SC-003.
8. **SC-004 chưa đo, T114 còn dở.** `bai-do-nhan-vien-moi.md` chưa có người đo; T114 còn "Theo ngành", trang firmware, gán
   mục chính cho 881 bài. Đề xuất: đo SC-004 với một nhân viên thật trên `moi` ở T092; ghi rõ T114 dời sau ngày chuyển.
9. **Ảnh `-chinh` không được nghiệm thu.** Mọi kiểm thử chạy trên ảnh `-thu`; ngày chuyển lại chạy ảnh build khác. Đề xuất:
   build cả hai từ cùng một commit, cùng DB; ở T093 đổi `WEB_TAG` của `moi` sang `-chinh` 15 phút (vẫn có `X-Robots-Tag` của
   Caddy và chặn IP), quét trang công khai, rồi đổi lại.
10. **Tên biến lệch.** Code đọc `SMTP_FROM`; `.env.example` và ghi chú `compose.yml` ghi `MAIL_FROM`, `MAIL_TO` (không ai
    đọc). `Dockerfile` dùng `node:22-alpine`, ghi chú Payload nói `node:24`, máy dev chạy Node 24. Đề xuất: sửa tên biến
    cho khớp; chốt một bản Node cho cả dev và ảnh.
11. **Chưa có task tắt WordPress** dù FR-011 yêu cầu. Caddy, chứng chỉ, uploads đều nằm trong `/srv/skv`. Đề xuất thêm T098:
    sau thời gian giữ để quay lui, dừng `wordpress`, `db`, `redis`, gỡ cron `wp-cron`, chuyển Caddy + uploads sang bộ gd2,
    cập nhật `khoi-phuc.md`.
12. **Luật Cloudflare sau ngày chuyển.** Luật 4 (`/wp-admin`) và giới hạn đăng nhập (`/wp-login.php`) hết tác dụng;
    `/admin` và `POST /api/nguoi-dung/login` chưa có gì che. Bot Fight Mode có thể thách thức công cụ quét chạy từ máy tính.
    Đề xuất: ngày chuyển sửa hai luật đó sang đường dẫn mới; trước T092 quét thử 100 URL qua Cloudflare, bị thách thức thì
    thêm ngoại lệ cho IP văn phòng.

## E. Kế hoạch T090 → T095

Ký hiệu: **[Máy]** làm trên máy tính, không cần hỏi. **[VPS-đọc]** lệnh chỉ đọc trên VPS, cần bạn đồng ý một lần.
**[VPS-ghi]** thay đổi máy thật: sao lưu trước, bạn xác nhận từng bước, ghi `KHOA-CLAUDE.md`. **[Bạn]** việc chỉ bạn làm.

### Bước 0 — Sửa mục chặn (0,5–1 ngày) [Máy]
B2, B3, B4, B5, B8, D-3, D-10; viết lệnh dựng DB phát hành (B1). Chạy lại unit + e2e + quét URL. Codex rà khối Caddy và
matcher proxy.

### T090 — Đo sức chứa (0,5 ngày)
1. **[Máy]** Tổng duyệt bộ VPS ngay trên máy: tạo mạng `skv_default` giả + một Caddy với Caddyfile ghép (`tls internal`),
   chạy `docker/vps/compose.yml` đúng giới hạn RAM trên DB phát hành. Đo `docker stats` khi: khởi động lạnh, quét 1.686 URL,
   quét a11y, tải 10 ảnh trong `/admin`, chạy `sao-luu.sh`. Ghi đỉnh RAM của `web`, `postgres`.
2. **[VPS-đọc]** `free -m`, `swapon --show`, `df -h /`, `docker stats --no-stream`, `docker system df`,
   `du -sh /srv/skv/backup`, kiểm cổng 465 đi ra, đếm tệp trong `uploads/wpcf7_uploads`. Lấy thêm một mẫu lúc 2:30–3:05.
3. Ghi `docs/van-hanh-vps.md`.

**Điều kiện dừng:** (đỉnh WordPress đo được + đỉnh web mới đo được) > 3,2 GB; hoặc đĩa trống sau khi trừ ảnh Docker, DB,
7 bản sao lưu < 8 GB; hoặc `web` bị giết vì hết RAM trong tổng duyệt. → trình bạn: nâng gói, hoặc hạ `pm.max_children`
12 → 6 và thêm swap.

### T091 — Dựng `moi.skv.lighting` (1,5–2 giờ, ngoài giờ làm)
1. **[Bạn]** Cloudflare: bản ghi A `moi` (mây cam); kiểm chứng chỉ gốc có phủ `*.skv.lighting` (không phủ thì tạo lại
   chứng chỉ gốc — dừng ở đây cho tới khi xong); gộp luật 1 + 2; thêm luật chặn `moi` theo IP và luật thách thức `/admin`
   ngoài Việt Nam.
2. **[VPS-ghi]** Sao lưu: chạy `sao-luu.sh` của WordPress, chép `conf/Caddyfile` và `compose.yml` vào `backup/` kèm giờ.
3. **[Máy → VPS]** `docker save | zstd | ssh | docker load` hai ảnh `-thu`; chép `compose.yml`, `sao-luu.sh` vào
   `/srv/skv-gd2`.
4. **[Bạn]** Viết `/srv/skv-gd2/.env` trên VPS (mật khẩu mới, không dùng lại của máy), `chmod 600`, lưu một bản vào trình
   quản lý mật khẩu.
5. **[VPS-ghi]** `install -d` thư mục → `up -d postgres` → nạp dump DB phát hành → `migrate` (kỳ vọng "không có gì để chạy")
   → tạo quản trị viên → `up -d web` → kiểm `docker logs`, gọi `robots.txt` trong container.
6. **[VPS-ghi]** Thêm volume `/srv/media` vào Caddy và khối `moi` vào Caddyfile bằng `cp` đè → `caddy validate` → tạo lại
   Caddy (web chính gián đoạn ~5–10 giây) → kiểm `skv.lighting` 200 ngay.
7. **[VPS-ghi]** Cài cron 2:40, chạy tay `sao-luu.sh` một lần, xem tệp trên Drive. Xóa ảnh migrate.

**Điều kiện dừng:** `caddy validate` lỗi; `skv.lighting` không về 200 trong 60 giây sau khi tạo lại Caddy; RAM trống
< 400 MB sau 10 phút. **Quay lui (≤ 2 phút):** `cp` Caddyfile và `compose.yml` cũ về, `up -d caddy`, `docker compose stop`
trong `/srv/skv-gd2`. WordPress không bị đụng tới ở bước nào.

**Mốc đồng bộ nội dung bắt đầu từ đây:** dump WordPress dùng cho DB phát hành là **mốc M0**. Từ M0: WordPress đóng băng mềm
(báo marketing không đăng, không sửa); nội dung mới làm trong `/admin` của `moi`. Postgres trên VPS là bản chính.

### T092 — Nghiệm thu trên `moi` (0,5–1 ngày) [Máy], đọc qua Cloudflare
Quickstart 3, 4, 9 với `--goc https://moi.skv.lighting --moi-truong thu`, chạy ngoài giờ cao điểm, giới hạn song song (theo
dõi `docker stats`); Lighthouse 6 URL (D-7); SC-004 với một nhân viên (D-8); gửi một yêu cầu báo giá thật, khởi động lại
`web` giữa chừng, xem email tới; khôi phục bản sao lưu đêm trước vào Postgres trắng ở máy (`khoi-phuc.md` mục 3).
Ghi `docs/ket-qua-nghiem-thu.md`. **Dừng:** SC-001 < 100 %, a11y còn lỗi, yêu cầu báo giá không lưu, khôi phục không khớp số.

### T093 — Viết `ngay-chuyen.md` và diễn tập (2–3 giờ)
Diễn tập đủ trên `moi`, bấm giờ từng bước: kiểm chênh lệch WordPress (bên dưới) → đổi `WEB_TAG` sang `-chinh` → quét trang
công khai → đổi lại `-thu` → diễn tập quay lui (tắt nhận form, xuất yêu cầu báo giá, gửi sales). Phần đổi khối
`skv.lighting` chỉ diễn tập bằng `caddy validate` trên tệp nháp, không nạp.

**Kiểm chênh lệch WordPress so với M0 (chỉ đọc, 5 phút):** bài / trang / sản phẩm có `post_modified` sau M0; quy tắc Rank
Math đổi sau M0; tệp trong uploads mới hơn M0. Xử lý: 0 mục → bỏ bước nhập. ≤ 10 mục → sửa tay trong `/admin` (nhanh và an
toàn hơn chạy bộ nhập trên bản chính). Nhiều hơn → đường vòng: dừng `web`, dump Postgres VPS về máy, `nhap:wp` chế độ mặc
định (không `--ghi-de`, giữ phần nhân viên đã sửa), quét URL ở máy, nạp lại VPS theo `khoi-phuc.md` mục 1 (+45–60 phút).

### T094 — Mốc Search Console (15 phút) [Bạn]
Xuất 8 tuần lượt nhấp theo trang → `docs/so-lieu-truoc-chuyen.md`. Cùng lúc: kiểm cách xác minh (D-5), chuyển sang DNS TXT.

### T095 — Ngày chuyển (cửa sổ 60–90 phút, tối hoặc cuối tuần; khách chỉ thấy gián đoạn < 1 phút)
Điều kiện vào: T092 đạt, cổng D-1 đã qua hoặc sếp đã ký chấp nhận, bạn duyệt giờ.

| Phút | Việc | Ai |
|---|---|---|
| 0 | Khóa ghi WordPress: sửa luật Cloudflare số 4 thành Block mọi nơi cho `/wp-admin`, `/wp-login.php` | Bạn |
| 5 | Sao lưu: WordPress (`sao-luu.sh`), Postgres (`sao-luu.sh` gd2), Caddyfile, `compose.yml` | VPS-ghi |
| 15 | Kiểm chênh lệch so với M0, xử lý như T093. Khóa sửa trong `/admin` nếu phải đi đường vòng | VPS-đọc / Máy |
| 25 | Nạp ảnh `-chinh`, `migrate`, đổi `WEB_TAG`, `up -d web`; quét `moi` phần trang công khai | VPS-ghi / Máy |
| 40 | Đổi `import skv_site` → `import skv_gd2` trong khối `skv.lighting` (bằng `cp` đè), `validate`, `reload` | VPS-ghi |
| 42 | Cloudflare: Purge Everything; sửa luật giới hạn đăng nhập sang `/api/nguoi-dung/login` | Bạn |
| 45 | Quét `--goc https://skv.lighting --moi-truong chinh` toàn bộ; kiểm robots, sitemap, không `noindex`; gửi thử một yêu cầu báo giá | Máy |
| 70 | Nộp `sitemap.xml` trong Search Console; ghi nhật ký VPS; đẩy `docker save` ảnh web lên Drive | Bạn / VPS-ghi |

**Điều kiện quay lui:** SC-001 lỗi > 5 URL có lượt nhấp mà không sửa được trong 30 phút; 5xx lặp lại; `web` bị giết vì RAM
hai lần; form không lưu. **Quay lui (≤ 5 phút):** tắt nhận form ở web mới → xuất và gửi sales mọi yêu cầu báo giá → `cp`
Caddyfile cũ, `reload` → Purge Everything → trả luật Cloudflare số 4 → quét lại. WordPress vẫn chạy nguyên, DB của nó không
đổi từ lúc khóa.

**Sau chuyển:** WordPress giữ chạy không công khai 2–4 tuần. Quay lui sau ngày thứ 2 sẽ mất nội dung nhân viên sửa trên web
mới, nên quyết định quay lui phải ra trong 48 giờ đầu; sau đó chỉ sửa tiến. T096, T097 theo tasks; T098 (D-11) khi hết thời
gian giữ.

## F. Chưa kiểm được trong lượt này

- Không có số đo thật nào từ VPS (RAM, swap, đĩa, SMTP). Bảng RAM là ước tính.
- Chưa chạy `docker/vps/compose.yml`; chỉ thấy hai ảnh đã build ở máy.
- Không xem được Cloudflare, Search Console, phạm vi tên miền của chứng chỉ gốc.
- Mã 200 của đường dẫn có đuôi đo trên bản đang chạy ở `localhost:8080` lúc rà, không chắc là bản build mới nhất.
