# syntax=docker/dockerfile:1
# Web SKV giai đoạn 2 (T088) — BUILD TRÊN MÁY TÍNH, chỉ đẩy ảnh lên VPS (VPS 4 GB RAM không đủ để `next build`).
#   bash scripts/dong-anh-docker.sh [thu|chinh]      (build ảnh web + ảnh migrate, thẻ = commit)
#   docker save skv/web-gd2:<tag> skv/web-gd2-migrate:<tag> | zstd -T0 | ssh vps 'zstd -d | docker load'
# Next chạy chế độ standalone (chỉ gói node_modules cần thiết). Ảnh WordPress (/wp-content/uploads) và ảnh tải lên mới
# (/media) KHÔNG nằm trong ảnh: Caddy phục vụ từ thư mục trên VPS (docker/vps/Caddyfile).
# Lưu ý: NEXT_PUBLIC_SITE_URL được nhúng lúc build → build riêng cho môi trường thử (moi.skv.lighting) và chính thức.

FROM node:22-alpine AS goc
RUN apk add --no-cache libc6-compat
WORKDIR /app

FROM goc AS phu-thuoc
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM goc AS dung
ARG NEXT_PUBLIC_SITE_URL=https://skv.lighting
# "thu" = noindex toàn site (moi.skv.lighting); "chinh" chỉ khi build cho ngày chuyển (layout đọc lúc build).
ARG SITE_ENV=thu
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    SITE_ENV=$SITE_ENV \
    NEXT_TELEMETRY_DISABLED=1 \
    BUILD_STANDALONE=1
COPY --from=phu-thuoc /app/node_modules ./node_modules
COPY . .
# Build cần DB thật: vài trang được dựng sẵn từ dữ liệu (ISR, tự làm mới sau 1 phút khi chạy). Chuỗi kết nối đưa vào bằng
# BuildKit secret — không lưu trong lịch sử ảnh. Trên máy tính: DB thử qua host.docker.internal (xem scripts/dong-anh-docker.sh).
RUN --mount=type=secret,id=db_url,required=true     PAYLOAD_SECRET=build-only DATABASE_URL="$(cat /run/secrets/db_url)" npm run build

FROM goc AS chay
# Codex P8-01: phần dựng động đọc SITE_ENV lúc chạy — giữ đúng giá trị của lần build (không phụ thuộc .env trên VPS).
ARG SITE_ENV=thu
ENV SITE_ENV=$SITE_ENV \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 skv && adduser -S -u 1001 -G skv skv
COPY --from=dung --chown=skv:skv /app/.next/standalone ./
COPY --from=dung --chown=skv:skv /app/.next/static ./.next/static
COPY --from=dung --chown=skv:skv /app/public ./public
USER skv
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 CMD wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null || exit 1
CMD ["node", "server.js"]
