# Ngày chuyển: thay skv.lighting (WordPress) bằng web mới (T093)

Theo research mục 9. Bản nháp 26/11, **diễn tập 08/12/2026** trên bản sao (kết quả và thời gian đo ở dưới). Ngày chuyển thật là
T095: **chờ người dùng duyệt thời điểm**; mọi bước đổi tên miền/Caddy phải được người dùng xác nhận ngay trong ngày chuyển.
Ghi nhật ký từng bước vào `vps-skv/KHOA-CLAUDE.md`.

Hai nguyên tắc rút ra từ diễn tập:

- **Không bước nào trước bước 8 (đổi Caddy) chạm vào web khách đang xem.** Hỏng ở bước 1–7 thì chỉ cần gỡ khóa ghi WordPress.
- **Caddy luôn tạo bản mới bằng `scripts/caddy-ngay-chuyen.sh` rồi validate, sau đó mới nạp.** Không sửa tay Caddyfile, không
  dùng `caddy reload --config /etc/caddy/Caddyfile` (lý do ở "Phát hiện" mục 1–2).

## Kết quả diễn tập 08/12/2026

Môi trường: VPS thật, bản thử `moi` đang chạy `5321d90-thu`. Bản sao CSDL `moi_thu` trong Postgres của `/srv/skv-gd2`, ảnh
`5321d90-chinh` dựng từ worktree sạch, container web tạm chỉ mở `127.0.0.1:3093`. Không đụng WordPress, MariaDB, Caddy đang
chạy, DB `skv` của moi; không đổi Cloudflare.

| Bước | Cách diễn tập | Thời gian đo | Kết quả |
|---|---|---|---|
| 1. Khóa ghi WordPress | **Chỉ kiểm**: `php -l` mu-plugin trong container dùng một lần từ ảnh `skv/wordpress:php8.3` | — (ước ~1 phút) | Không lỗi cú pháp. Hành vi chưa thử trên WordPress |
| 2. Sao lưu | Không chạy lại; đọc log đêm 08/12 | CSDL WP 11 s · Postgres gd2 7 s | Bản đêm có đủ |
| Sao chép CSDL (dùng cho diễn tập và bước 5) | `pg_dump \| pg_restore` vào `moi_thu` | 10,9 s | 537 sản phẩm, 862 bài |
| 3. `payload migrate` | Thật trên `moi_thu` (ảnh migrate `5321d90-thu`) | 8,6 s | Không có migration mới, "Done" |
| 4a. Lấy dump WP + dump web mới về máy | Thật (đọc bản sao lưu đêm, không đụng MariaDB) | 2 s (13 MB) + 6 s (17 MB) | |
| 4b. Nạp vào máy | Thật | pg_restore 27 s · nạp dump WP vào MariaDB tạm 60 s | |
| 4c. Nhập lần cuối (không `--ghi-de`) | Thật trên DB máy `skv_phat_hanh_dt093` | Phase 3: 87 s · Phase 5: 41 s | Mã 0, không lỗi/xung đột |
| 4d. So trước/sau | `scripts/so-sanh-db.sh` | ~40 s | Chỉ 4 bảng tài liệu đổi (lưu lại cùng nội dung, +57 phiên bản). **Không đổi nội dung nào** |
| 5. Đẩy lên VPS, nạp DB mới, đổi tên | Thật vào `moi_thu` (DB mới → đổi tên) | dump 5 s · đẩy + nạp + đổi tên 23 s | 537 / 862 / 1.496 đường dẫn / 169 chuyển hướng |
| 6. Quét URL `--moi-truong thu` qua `https://moi.skv.lighting` | Thật (đường Cloudflare như ngày chuyển) | 27 ph 29 s (1.835 URL gồm biến thể; có `--kiem-tai-nguyen`; chạy cùng lúc với lượt quét bước 10) | 1.829 đạt, 6 lỗi: 4 do danh mục URL chưa ghi quyết định mới, 2 là lỗi so mã hóa của công cụ quét (Phát hiện 10). noindex có trên mọi trang |
| 7. Gỡ noindex (ảnh `-chinh`) | Dựng `5321d90-chinh`, đẩy lên, chạy container tạm trên `moi_thu`; `doi-anh-vps.sh --chi-kiem` trong thư mục tạm | dựng 3 ph 26 s (có cache) · đẩy ảnh web 42 s (121 MB) · web sẵn sàng 3,2 s | noindex 0, GTM có, robots chặn /admin; `--chi-kiem` đạt (mã 0); thư mục thật còn `SITE_ENV=thu` → mã 5 đúng như chặn |
| 8. Đổi Caddy | **Chỉ kiểm** trên bản sao Caddyfile, validate trong container caddy dùng một lần | validate 0,5–0,7 s mỗi bản | Cách cũ (đổi một dòng) **bị từ chối**; cách mới hợp lệ (xem Phát hiện 1) |
| 9. Xóa cache Cloudflare | **Không diễn tập được** (không có khóa API Cloudflare trên VPS; không đổi Cloudflare) | ước ~1 phút, người dùng làm | |
| 10. Quét `--moi-truong chinh` | Thật vào container `-chinh` tạm qua đường hầm SSH (`--goc http://127.0.0.1:3093`) | 9 ph 37 s (không kiểm tài nguyên: `/wp-content/uploads`, `/media` do Caddy phục vụ) | Không trang nào noindex. 1.497 lỗi "canonical khác origin" là dự kiến (quét qua 127.0.0.1, canonical `https://skv.lighting`); ngoài ra đúng 4 lỗi danh mục như bước 6 |
| Q1. Khóa form | Validate bản `khoa`; chạy thử khối khóa trong Caddy dùng một lần | 0,5 s | JSON và form không JS đều 503, trang khác đi qua bình thường |
| Q2. Xuất yêu cầu báo giá | Thật trên `moi_thu` (`scripts/xuat-yeu-cau-bao-gia.sh`), tệp thử đã xóa | 0,3–1,1 s | 2 yêu cầu (đều là yêu cầu thử, đã gửi email) |
| Q3. Caddy về WordPress | Validate bản `quaylui` | 0,6 s | Trùng khít bản "dời snippet" (chỉ khác bản gốc ở vị trí snippet) |
| Q4. Xóa cache, quét lại | Không diễn tập (như bước 9) | | |

Ước tính cửa sổ khóa ghi (bước 1 → 10) từ số đo: **~25 phút thao tác + hai lượt quét** (xem bước 6, 10). Quay lui: **~10 phút**.

## Phát hiện từ diễn tập (phải xử lý)

1. **Đổi một dòng `import skv_site` → `import skv_gd2` sẽ hỏng.** Snippet `(skv_gd2)` khai báo *sau* khối `skv.lighting`; Caddy chỉ
   import được snippet khai báo trước chỗ dùng ("File to import not found: skv_gd2"). `scripts/caddy-ngay-chuyen.sh` dời snippet lên
   trước khối `skv.lighting` (bản `doi-cho`, hành vi không đổi) rồi mới đổi import. Nên nạp bản `doi-cho` **trước ngày chuyển**
   (cần người dùng duyệt, không đổi hành vi web nào) để ngày chuyển chỉ còn thay 3 dòng.
2. **Container Caddy đang thấy Caddyfile cũ.** `/srv/skv/conf/Caddyfile` gắn vào container theo từng tệp; lần sửa `sed -i` ngày
   07/12 tạo tệp mới, container vẫn giữ tệp cũ (md5 08/12: máy chủ `ba544d5c1bcf…`, trong container `e6f69b30a101…`). Cấu hình
   đang chạy = tệp trên máy chủ (nạp qua `docker cp`). Vì vậy **luôn nạp bằng `docker cp` + `caddy reload --config
   /tmp/Caddyfile.moi`**, rồi `cat` bản đó đè lên tệp máy chủ. Nạp `/etc/caddy/Caddyfile` trong container sẽ quay về bản trước
   07/12 (mất `lk.goi`, `bot`). Khởi động lại container Caddy (vài giây gián đoạn mọi tên miền) sẽ hết lệch: người dùng chọn làm
   vào giờ vắng trước ngày chuyển, hoặc để nguyên và theo đúng cách nạp trên.
3. **WordPress gửi HSTS 1 năm + Permissions-Policy, khối `skv_gd2` không có.** Next tự gửi `X-Frame-Options` và CSP
   `frame-ancestors` (đã kiểm trên ảnh `-chinh`). Bản `chuyen` thêm hai header kia vào khối `skv.lighting` (không vào snippet, vì
   snippet còn phục vụ `moi`).
4. **"3 bài mới sẽ vào ở lần nhập cuối" (bản nháp 26/11) là sai.** WordPress có 865 bài công khai, web mới 862: 3 bài thiếu là bài
   **cố ý không nhập** (trùng slug đã duyệt: `/man-hinh-led-dan-kinh/`, `/may-phun-kim-tuyen/`; đã gộp:
   `/giai-phap-man-hinh-led-lap-dat-trong-truong-hoc-co-so-giao-duc/`). Bài mới nhất trên WordPress lúc diễn tập: 06/11.
   Lần nhập cuối hiện **không đổi nội dung nào**. Bài/sản phẩm **mới** đăng sau này chỉ vào được khi có trong danh mục URL — xem
   điều kiện dừng ở bước 4.
5. **Code chưa có "chế độ gọi điện" cho form.** Quay lui khóa form bằng Caddy: `/api/bao-gia` trả 503 kèm hotline (form có
   JavaScript hiện câu lỗi của máy chủ; form không JS nhận trang HTML ngắn). Đã thử hành vi.
6. **Không có khóa API Cloudflare trên VPS** → xóa cache do người dùng làm trên bảng điều khiển. Muốn Claude làm: tạo token chỉ
   quyền *Zone → Cache Purge* cho skv.lighting, đặt trong tệp root 600 trên VPS (không gửi qua chat).
7. **CSDL web mới có 0 tài khoản quản trị và 2 yêu cầu báo giá thử.** Trước ngày chuyển: tạo tài khoản cho nhân viên
   (`scripts/tao-quan-tri.ts`), quyết định xóa hay giữ (ghi chú "thử") 2 yêu cầu thử.
8. **Container web chạy trên bản sao CSDL phải tắt gửi email** (`TAT_QUET_EMAIL=1`, không SMTP): vòng quét email sẽ gửi lại mọi
   yêu cầu chưa gửi trong bản sao.
9. **Quét URL chậm** (~1 URL/giây): do máy chủ dựng trang, không phải do Cloudflare (đi thẳng qua đường hầm cũng chậm). Lượt
   đầy đủ có tài nguyên làm ở bước 0; trong cửa sổ khóa chỉ quét phạm vi bị đổi.
10. **Danh mục URL (`du-lieu/url-cu.csv`) chưa theo kịp 4 quyết định đã lên moi**, cả hai lượt quét đều báo: `/cart/`, `/checkout/`
    (301 → /san-pham/, c0b1b49), `/file-cau-hinh-card-kystar-cho-man-hinh-led/` (301 → /card-led/, bỏ Kystar),
    `/man-hinh-led-p3-trong-nha/` (thành trang nhóm). Web chạy đúng ý; phải ghi các quyết định này vào danh mục (quyết định duyệt
    → chạy lại `npm run danh-muc-url`) trước ngày chuyển. Ngoài ra công cụ quét báo sai 2 biến thể (chữ hoa, thiếu "/") của
    `/boe-lap-ky-luc-toan-cau-voi-man-hinh-led-cob-600m²-tai-ai-cap/`: máy chủ trả 301 đúng đích dạng mã hóa `%C2%B2`, công cụ so
    với dạng chưa mã hóa. Biến thể chọn ngẫu nhiên nên lượt khác có thể không gặp.

## Điều kiện trước (phải đạt hết mới đặt lịch)

| Việc | Trạng thái |
|---|---|
| Mọi URL cũ trong sitemap WordPress mở được trên moi (200 hoặc 301 → 200) | 26/11: 1.457/1.457 · 08/12: 1.829/1.835 — **phải sửa danh mục URL** cho 4 quyết định mới (Phát hiện 10) để quét ra 0 lỗi |
| Sản phẩm, bài viết khớp | 537/537; bài 862/865 (3 bài cố ý không nhập, Phát hiện 4) |
| Email báo giá gửi được (SMTP + sales@skv.lighting) | Cấu hình 26/11, 2 email thử thành công; chờ người giữ hộp sales@ xác nhận đã nhận |
| GTM `GTM-NW53C6BK` chỉ bật ở site chính; GA4 trong GTM | Đạt 27/11 (chi tiết: d1b3c18, fe42b8a, GTM v9). 08/12: ảnh `-chinh` có GTM, ảnh `-thu` không. Kiểm sự kiện thật sau chuyển (bước 10) |
| Sao lưu hằng đêm web mới lên Drive + diễn tập khôi phục | Cron 02:40, khôi phục khớp số bản ghi 26/11 |
| `/feed/` không 404 | 301 về /tin-tuc/ |
| Số liệu Search Console 8 tuần (T094) → `docs/so-lieu-truoc-chuyen.md` | Có mốc 7 ngày; xuất bản 8 tuần ngay trước ngày chuyển |
| Người dùng chốt giao diện các trang chính | **Chưa** (mới chốt trang sản phẩm) |
| Lighthouse điện thoại + quét truy cập toàn site (T085, T087) | **Đang làm** (phiên riêng 08/12) |
| Tài khoản quản trị web mới cho nhân viên; xử lý 2 yêu cầu báo giá thử | **Chưa** (Phát hiện 7) |
| Caddyfile: nạp bản `doi-cho` (Phát hiện 1); quyết định có khởi động lại Caddy không (Phát hiện 2) | **Chưa**, cần người dùng duyệt |
| Cách xóa cache Cloudflare: người dùng trực, hoặc token Cache Purge | **Chưa** chọn |

## Chọn giờ

Tối hoặc cuối tuần, ít khách (giờ thấp điểm theo GA4). Tránh 02:20–03:40 (sao lưu WordPress 02:30, web mới 02:40, bot 02:50,
đẩy Drive 03:00). Báo nhân viên **ngừng sửa bài trên cả hai web** từ bước 1 tới hết bước 10. Người dùng trực ở bước 8 (xác
nhận) và bước 9 (xóa cache).

## Các bước

Ký hiệu: `C` = commit đã duyệt cho ngày chuyển; `vps` = `ssh -i ~/.ssh/claude_vps_tam3 skvadmin@45.252.249.201`. Lệnh VPS chạy
với `sudo`. Mỗi bước ghi giờ bắt đầu/kết thúc vào nhật ký.

### Bước 0 — hôm trước (không khóa gì, khách không thấy thay đổi)

1. `moi` chạy đúng `C-thu` (đổi bằng `scripts/doi-anh-vps.sh` như mọi lần, có migration thì chạy thử trên bản sao trước). Từ đây
   tới ngày chuyển không đổi ảnh `moi` nữa.
2. Dựng ảnh chính từ worktree sạch (không dựng từ thư mục đang có thay đổi dở):
   ```bash
   git worktree add --detach ../thu-speckit-chinh C && cp .env.local ../thu-speckit-chinh/
   cd ../thu-speckit-chinh && bash scripts/dong-anh-docker.sh chinh          # 3 ph 26 s lúc diễn tập (có cache)
   ```
3. Đẩy ảnh web lên VPS (đường ống liền mạch từng bị ngắt giữa chừng, nên dùng tệp chia phần):
   ```bash
   docker save skv/web-gd2:C-chinh | gzip -1 > anh.tar.gz && split -b 150m anh.tar.gz phan. && md5sum anh.tar.gz
   vps 'mkdir -p /tmp/anh' && for p in phan.*; do scp $p skvadmin@45.252.249.201:/tmp/anh/; done
   vps 'cd /tmp/anh && cat phan.* > anh.tar.gz && md5sum anh.tar.gz && gunzip -c anh.tar.gz | sudo docker load && rm -rf /tmp/anh'
   ```
   42 s lúc diễn tập. Ảnh migrate: `C-thu` và `C-chinh` cùng commit, cùng migration → trên VPS gắn tag
   `docker tag skv/web-gd2-migrate:C-thu skv/web-gd2-migrate:C-chinh` (đã làm khi diễn tập) thay vì chép 2,8 GB. **Chỉ** khi hai
   tag cùng commit.
4. Quét đầy đủ có tài nguyên trên `moi`: `npm run quet:url -- --goc https://moi.skv.lighting --moi-truong thu --kiem-tuyen-co-dinh
   --kiem-tai-nguyen` (27 ph 29 s lúc diễn tập). Phải 0 lỗi (trừ lỗi công cụ ở Phát hiện 10 nếu chưa sửa).
5. Chép lên VPS `/tmp/`: `scripts/caddy-ngay-chuyen.sh`, `scripts/doi-anh-vps.sh`, `scripts/xuat-yeu-cau-bao-gia.sh`,
   `docker/vps/wp-khoa-ghi.php`. Chạy thử `sudo bash /tmp/caddy-ngay-chuyen.sh /tmp/cnc` → bốn dòng "Valid configuration".
6. Xuất Search Console 8 tuần (T094). Báo nhân viên giờ khóa.

### Bước 1 — khóa ghi WordPress (mốc)

```bash
sudo install -o 33 -g 33 -m 644 /tmp/wp-khoa-ghi.php /srv/skv/html/wp-content/mu-plugins/skv-khoa-ghi.php
```
mu-plugin chặn mọi thao tác ghi của người đã đăng nhập (POST trang quản trị, REST ghi, XML-RPC), hiện thông báo đỏ; khách vẫn
xem và gửi form liên hệ WordPress bình thường. **Ghi giờ = mốc.** Kiểm: `skv.lighting` 200; đăng nhập wp-admin thấy thông báo
đỏ, bấm Lưu một bài → trang "Đang chuyển web" 503.
**Dừng nếu** web khách lỗi → `sudo rm /srv/skv/html/wp-content/mu-plugins/skv-khoa-ghi.php`, hoãn ngày chuyển.

### Bước 2 — sao lưu ba thứ (giữ ít nhất 8 tuần)

```bash
sudo /srv/skv/scripts/sao-luu.sh                 # CSDL WordPress SAU khi khóa → /srv/skv/backup/db-<ngày>_<giờ>.sql.zst (11 s)
sudo /srv/skv-gd2/sao-luu.sh                     # Postgres + media + bộ cài, đẩy Drive (phần dump 7 s)
sudo cp /srv/skv/conf/Caddyfile /srv/skv/backup/Caddyfile.truoc-chuyen-$(date +%F_%H%M)
```
**Dừng nếu** một lệnh báo lỗi hoặc tệp rỗng.

### Bước 3 — `payload migrate` (schema trước)

```bash
cd /srv/skv-gd2 && sudo docker compose --profile tools run --rm migrate      # 8,6 s, kỳ vọng không có migration mới
```
`moi` đã chạy `C-thu` từ bước 0 nên đây là bước xác nhận. **Dừng nếu** có migration chạy hoặc lỗi (nghĩa là bước 0 chưa xong).

### Bước 4 — nhập lần cuối (máy tính)

```bash
# 4a. Lấy bản dump WordPress vừa sao lưu và bản dump web mới (8 s)
vps 'sudo zstd -dc /srv/skv/backup/db-<ngày>_<giờ>.sql.zst | gzip -1' > du-lieu/nguon/skv-wp-<ngày>.sql.gz
vps 'cd /srv/skv-gd2 && sudo docker compose exec -T postgres pg_dump -U skv -d skv -Fc --no-owner' > du-lieu/phat-hanh/skv-truoc-nhap-<ngày>.dump
# 4b. Nạp vào máy (27 s + 60 s)
docker compose -f docker/dev.yml --profile nhap up -d postgres mariadb-nhap
PG="docker compose -f docker/dev.yml exec -T postgres"
$PG dropdb -U skv --if-exists skv_phat_hanh_chuyen && $PG createdb -U skv skv_phat_hanh_chuyen
$PG dropdb -U skv --if-exists skv_phat_hanh_chuyen_goc && $PG createdb -U skv skv_phat_hanh_chuyen_goc
for d in skv_phat_hanh_chuyen skv_phat_hanh_chuyen_goc; do
  $PG pg_restore -U skv -d $d --no-owner --single-transaction --exit-on-error < du-lieu/phat-hanh/skv-truoc-nhap-<ngày>.dump; done
npm run nhap:wp -- --dump du-lieu/nguon/skv-wp-<ngày>.sql.gz
# 4c. Nhập (không --ghi-de: giữ phần đã biên tập trên web mới) — 87 s + 41 s
GOC=$(grep -E '^DATABASE_URL=' .env.local | cut -d= -f2- | tr -d '"\r')
export DATABASE_URL=$(printf '%s' "$GOC" | sed -E 's#/[A-Za-z0-9_]+([?]|$)#/skv_phat_hanh_chuyen\1#') TAT_QUET_EMAIL=1
npm run nhap:wp -- --nhap thuong-hieu,nhom,san-pham,da-soat,tai-lieu,chuyen-huong
npm run nhap:wp -- --nhap chuyen-muc,trang,bai-viet,cong-trinh,chuyen-huong-bai,tai-lieu-bai
# 4d. So trước/sau
bash scripts/so-sanh-db.sh skv_phat_hanh_chuyen_goc skv_phat_hanh_chuyen
```
Kiểm có bài WordPress mới chưa vào web mới (ID công khai ở WordPress nhưng không có trong `bai_viet.wp_id`):
```bash
docker exec skv-web-dev-mariadb-nhap-1 mariadb -uwp -pwp-dev-only wp -N -e "select ID from xm5BEk_posts where post_type='post' and post_status='publish' and OCTET_LENGTH(post_password)=0" | sort > wp.txt
$PG psql -U skv -d skv_phat_hanh_chuyen -tAc "select wp_id from bai_viet where wp_id is not null" | sort > moi.txt
comm -23 wp.txt moi.txt          # diễn tập: đúng 3 ID cố ý không nhập: 3994, 4724, 15395
```
**Dừng nếu**: bộ nhập mã thoát ≠ 0; `comm` ra ID khác 3994, 4724, 15395 (bài mới: cần thêm vào danh mục URL, không làm trong
cửa sổ khóa — hoãn, hoặc chuyển với bài đó và nhập sau); `so-sanh-db.sh` ra bảng khác ngoài nhóm `tai_lieu` mà không giải thích
được.
**Bỏ qua bước 5** nếu 4d chỉ ra đúng 4 bảng `tai_lieu`/`_tai_lieu_v` (lưu lại cùng nội dung) và không có ID mới — DB trên VPS
đã đủ, đỡ một lần dừng web.

### Bước 5 — nạp DB đã nhập lên VPS (DB mới → đổi tên)

```bash
$PG pg_dump -U skv -d skv_phat_hanh_chuyen -Fc --no-owner > du-lieu/phat-hanh/skv-sau-nhap-<ngày>.dump          # 5 s
scp du-lieu/phat-hanh/skv-sau-nhap-<ngày>.dump skvadmin@45.252.249.201:/tmp/skv-sau-nhap.dump
# trên VPS (23 s lúc diễn tập):
cd /srv/skv-gd2 && P='sudo docker compose exec -T postgres'
$P sh -c 'dropdb -U skv --if-exists skv_moi && createdb -U skv skv_moi'
$P pg_restore -U skv -d skv_moi --no-owner --single-transaction --exit-on-error < /tmp/skv-sau-nhap.dump
$P psql -U skv -d skv_moi -tAc "select (select count(*) from san_pham),(select count(*) from bai_viet),(select count(*) from duong_dan),(select count(*) from chuyen_huong)"
sudo docker compose stop web
$P psql -U skv -d postgres -v ON_ERROR_STOP=1 -c "ALTER DATABASE skv RENAME TO skv_cu_$(date +%Y%m%d%H%M)" -c "ALTER DATABASE skv_moi RENAME TO skv"
sudo docker compose start web && rm /tmp/skv-sau-nhap.dump
```
Số đếm lúc diễn tập: `537|862|1496|169`. **Dừng nếu** pg_restore lỗi hoặc số đếm lệch (DB `skv` chưa bị đụng tới trước lệnh đổi
tên). Quay lại: dừng web, đổi tên ngược (`skv` → `skv_moi`, `skv_cu_…` → `skv`), chạy web.

### Bước 6 — quét URL qua tên miền thử (kỳ vọng có `noindex`)

```bash
npm run quet:url -- --goc https://moi.skv.lighting --moi-truong thu --kiem-tuyen-co-dinh
```
27 ph 29 s lúc diễn tập (có `--kiem-tai-nguyen`). Bước 4d không đổi nội dung → có thể chỉ quét phạm vi bị đổi
(`--pham-vi san-pham` / `--pham-vi bai-viet`), vì bản đầy đủ đã chạy ở bước 0.
**Dừng nếu** có dòng lỗi (`du-lieu/bao-cao/quet-url.csv`).

### Bước 7 — gỡ `noindex` (đổi `moi` sang ảnh `-chinh`)

```bash
cd /srv/skv-gd2
sudo cp .env backup/env-truoc-chinh-$(date +%Y%m%d-%H%M)
sudo sed -i 's/^SITE_ENV=thu$/SITE_ENV=chinh/' .env
sudo bash /tmp/doi-anh-vps.sh --chi-kiem C-chinh C-thu        # mã 0 (diễn tập); quên đổi SITE_ENV → mã 5
sudo bash /tmp/doi-anh-vps.sh C-chinh C-thu                   # sao lưu, migrate, đổi WEB_TAG, kiểm 5 trang + noindex = 0
curl -sk --resolve moi.skv.lighting:443:127.0.0.1 https://moi.skv.lighting/ | grep -c GTM-NW53C6BK    # ≥ 1 (diễn tập: 2)
```
Web mới sẵn sàng 3,2 s lúc diễn tập. `moi` vẫn ngoài chỉ mục nhờ header `X-Robots-Tag: noindex` của khối Caddy `moi`.
**Dừng nếu** script mã ≠ 0 (nó tự dừng, web cũ còn chạy): trả `.env` từ bản vừa chép, hoãn.

### Bước 8 — đổi Caddy (người dùng xác nhận ngay trước lệnh nạp)

```bash
sudo bash /tmp/caddy-ngay-chuyen.sh /tmp/cnc                  # 4 bản, mỗi bản "Valid configuration" (~0,6 s)
sudo diff /srv/skv/conf/Caddyfile /tmp/cnc/chuyen              # chỉ: dời snippet (nếu chưa dời) + 3 dòng trong khối skv.lighting
sudo docker cp /tmp/cnc/chuyen skv-caddy-1:/tmp/Caddyfile.moi
sudo docker exec skv-caddy-1 caddy reload --config /tmp/Caddyfile.moi --adapter caddyfile
sudo sh -c 'cat /tmp/cnc/chuyen > /srv/skv/conf/Caddyfile'      # tệp máy chủ khớp bản đang chạy
# kiểm ngay tại VPS (không qua cache Cloudflare):
curl -sk --resolve skv.lighting:443:127.0.0.1 https://skv.lighting/ | grep -c noindex                  # 0
curl -sk --resolve skv.lighting:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://skv.lighting/novastar-h2/   # 200
curl -skI --resolve skv.lighting:443:127.0.0.1 https://skv.lighting/ | grep -iE 'strict-transport|x-frame'
```
**Ghi giờ = giờ chuyển** (mốc cho quay lui bước 2). **Dừng nếu** validate lỗi (chưa nạp gì, web cũ chạy) hoặc kiểm tại VPS
không đạt → quay lui ngay.

### Bước 9 — xóa cache Cloudflare

Người dùng: Cloudflare → skv.lighting → Caching → Configuration → **Purge Everything** (~1 phút). Kiểm từ máy tính:
`curl -sI https://skv.lighting/ | grep -i cf-cache-status` và trang chủ hiện giao diện mới.

### Bước 10 — kiểm sau chuyển trên tên miền chính (T096)

1. Kiểm nhanh (2 phút, quyết định có quay lui không): trang chủ, `/san-pham/`, 5 sản phẩm, 5 bài, `/lien-he/`, `/bao-gia/`
   đều 200 và không `noindex`; `robots.txt` chặn `/admin`; `sitemap.xml` có `https://skv.lighting/…`, không hreflang en/zh.
2. Gửi một yêu cầu thử ở `/bao-gia/` → email về sales@; GA4 Realtime thấy `gui_bao_gia`; Tag Assistant thấy GTM.
3. Quét đầy đủ: `npm run quet:url -- --goc https://skv.lighting --moi-truong chinh --kiem-tuyen-co-dinh --kiem-tai-nguyen`
   (~30 phút qua Cloudflare, ước theo bước 6; bước 10.1 đủ để quyết định quay lui, không phải chờ lượt này). Ghi `docs/ket-qua-sau-chuyen.md`.

**Quay lui nếu**: trang chủ/sản phẩm/bài lỗi 5xx; form báo giá không lưu được; quét có lỗi chặn (404 URL cũ có lượt nhấp) mà
không sửa được trong 30 phút.

### Sau đó

- Search Console: gửi lại sitemap; theo dõi hằng tuần 8 tuần (T097), báo người dùng khi lượt nhấp tuần nào < 80 % mốc.
- WordPress giữ chạy, **giữ mu-plugin khóa ghi**, không nhận tên miền, vài tuần mới tắt.
- Dọn: `skv_cu_…` sau vài ngày; DB máy `skv_phat_hanh_chuyen*`; worktree `../thu-speckit-chinh`.

## Quay lui (khi bước 8–10 không đạt)

Không có khoảng hở nào nhận yêu cầu mà không xuất: khóa form trước, xuất sau, rồi mới trả tên miền.

| Bước | Lệnh (VPS) | Thời gian |
|---|---|---|
| Q1. Tắt nhận form = **mốc khóa** | `sudo bash /tmp/caddy-ngay-chuyen.sh /tmp/cnq` (từ bản đang chạy, tạo `khoa` và `quaylui`) → `sudo docker cp /tmp/cnq/khoa skv-caddy-1:/tmp/Caddyfile.moi && sudo docker exec skv-caddy-1 caddy reload --config /tmp/Caddyfile.moi --adapter caddyfile`. Ghi giờ | ~1 phút (validate 0,5 s) |
| Q2. Xuất và gửi mọi yêu cầu từ giờ chuyển tới mốc khóa | `sudo bash /tmp/xuat-yeu-cau-bao-gia.sh '<giờ chuyển, YYYY-MM-DD HH:MM>'` → chép CSV về máy (`scp`), gửi email đính kèm cho sales@; yêu cầu "chưa gửi được email" báo sales gọi ngay | 1 s + ~5 phút gửi |
| Q3. Caddy về WordPress | `sudo docker cp /tmp/cnq/quaylui skv-caddy-1:/tmp/Caddyfile.moi && sudo docker exec skv-caddy-1 caddy reload --config /tmp/Caddyfile.moi --adapter caddyfile && sudo sh -c 'cat /tmp/cnq/quaylui > /srv/skv/conf/Caddyfile'` | ~1 phút |
| Q4. Xóa cache, quét lại, mở khóa | Người dùng Purge Everything; kiểm 10 URL WordPress tại VPS (`curl -sk --resolve skv.lighting:443:127.0.0.1 …` 200, có `wp-content`); `sudo rm /srv/skv/html/wp-content/mu-plugins/skv-khoa-ghi.php` | ~3 phút |

Sau quay lui: web mới vẫn chạy ở `moi` (ảnh `-chinh`, vẫn noindex nhờ header Caddy). Muốn trả về `-thu`: `sed` lại
`SITE_ENV=thu` rồi `sudo bash /tmp/doi-anh-vps.sh --quay-lui C-thu C-chinh`. Yêu cầu báo giá đã nhận vẫn nằm trong DB web mới.

## Ai làm gì

- Người dùng: duyệt giờ chuyển và các việc "Chưa" ở bảng điều kiện; báo nhân viên ngừng sửa bài; xác nhận ở bước 8; xóa cache
  Cloudflare (bước 9, Q4); kiểm email sales@ ở bước 10.
- Claude: bước 0–8 và 10 trên VPS/máy tính, ghi nhật ký, báo kết quả từng bước.
