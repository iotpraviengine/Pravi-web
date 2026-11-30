import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh: "Làm 10 hãng" theo mẫu NovaStar đã duyệt). Dữ liệu trong du-lieu/trang-hang/<hãng>/, viết lại tiếng Việt theo
 * trang chính thức của từng hãng (nguon.md: trang nguồn của từng ý, chỗ các trang hãng lệch nhau và con số đã chọn):
 * - mo-ta-ngan.txt → "Giới thiệu" (mô tả ngắn): chỉ thay khi còn đúng câu cũ (mo-ta-cu.json); đã sửa tay thì giữ.
 * - gioi-thieu.html → "Tìm hiểu thêm" (gioiThieuDayDu): chỉ ghi khi trống.
 * - anh/ + ds.json → "Ảnh giới thiệu hãng" (ảnh hãng đăng: trụ sở, nhà xưởng, đội ngũ, sự kiện, chứng nhận; đã thu về ≤ 1600 px):
 *   chỉ ghi khi trống.
 * MUXWAVE chưa có: muxwave.com không truy cập được 30/11.
 * BOE: giấy BVD Mạnh gửi (HO GIA ITS., JSC — LED products and companion devices — Distributor / Vietnam — No. 364965 —
 * 2026.04.13–2026.12.31, BOE MLED Technology Co., Ltd.), ảnh đã đăng ở bài tin skv.lighting. Chép đúng chữ "Distributor": huy hiệu
 * "Nhà phân phối độc quyền" → "Nhà phân phối chính hãng" (giấy không ghi độc quyền).
 * Magnimage nằm trong 11 hãng SKV làm trang hãng → "Đang bán" bật lại.
 */
const HANG = ["pixelhue", "boe", "ledman", "djpower", "gloshine", "yellow-river", "magnimage", "filmbase", "g-energy"];
const GOC = "src/migrations/du-lieu/trang-hang";
type Muc = { tep: string; chuThich: string; nguonUrl: string };
type Th = { id: number; ten: string; gioiThieu?: string | null; gioiThieuDayDu?: string | null; anhGioiThieu?: unknown[] | null; huyHieu?: string | null; dangBan?: boolean | null; hoSoPhanPhoi?: { trangThai?: string | null } | null };
const ANH_GIAY_BOE = "/wp-content/uploads/2026/05/SKV-Lighting-dai-ly-uy-quyen-chinh-thuc-cua-hang-BOE-tai-thi-truong-Viet-Nam.jpg";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const cu = JSON.parse(readFileSync(path.resolve(GOC, "mo-ta-cu.json"), "utf8")) as Record<string, string>;
  const tim = async (slug: string) => (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: slug } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as Th | undefined;
  for (const hang of HANG) {
    const th = await tim(hang);
    if (!th) {
      payload.logger.info(`trang_hang ${hang}: không có thương hiệu, bỏ qua`);
      continue;
    }
    const thuMuc = path.resolve(GOC, hang);
    const data: Record<string, unknown> = {};
    const ghi: string[] = [];
    if ((th.gioiThieu ?? "").trim() === (cu[hang] ?? "").trim()) {
      data.gioiThieu = readFileSync(path.join(thuMuc, "mo-ta-ngan.txt"), "utf8").trim();
      ghi.push("mô tả ngắn");
    }
    if (!(th.gioiThieuDayDu ?? "").trim()) {
      data.gioiThieuDayDu = readFileSync(path.join(thuMuc, "gioi-thieu.html"), "utf8").trim();
      ghi.push("tìm hiểu thêm");
    }
    if (!(th.anhGioiThieu ?? []).length) {
      const ds = JSON.parse(readFileSync(path.join(thuMuc, "ds.json"), "utf8")) as Muc[];
      const anh: { anh: number; chuThich: string; nguonUrl: string }[] = [];
      for (const m of ds) {
        const ten = `${hang}-gioi-thieu-${m.tep}`;
        const co = (await payload.find({ collection: "media", where: { filename: { equals: ten } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
        const media =
          co ??
          ((await payload.create({
            collection: "media",
            data: { alt: `${m.chuThich} (ảnh: ${th.ten})` } as never,
            file: (() => {
              const buf = readFileSync(path.join(thuMuc, "anh", m.tep));
              return { data: buf, mimetype: "image/jpeg", name: ten, size: buf.length };
            })(),
            req,
            overrideAccess: true,
            context: { heThong: true },
          })) as unknown as { id: number });
        anh.push({ anh: Number(media.id), chuThich: m.chuThich, nguonUrl: m.nguonUrl });
      }
      data.anhGioiThieu = anh;
      ghi.push(`${anh.length} ảnh`);
    }
    if (hang === "magnimage" && th.dangBan === false) {
      data.dangBan = true;
      ghi.push("bật đang bán");
    }
    if (hang === "boe") {
      if ((th.huyHieu ?? "").includes("độc quyền")) {
        data.huyHieu = "Nhà phân phối chính hãng";
        ghi.push("huy hiệu");
      }
      if (th.hoSoPhanPhoi?.trangThai !== "co-giay") {
        const co = (await payload.find({ collection: "media", where: { duongDanCu: { equals: ANH_GIAY_BOE } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
        const media =
          co ??
          ((await payload.create({
            collection: "media",
            data: {
              alt: "Giấy chứng nhận BOE MLED (BVD): HO GIA ITS., JSC là nhà phân phối sản phẩm LED và thiết bị đi kèm tại Việt Nam, số 364965, hiệu lực 13/04/2026 – 31/12/2026",
              duongDanCu: ANH_GIAY_BOE,
              filename: "boe-giay-nha-phan-phoi-2026.jpg",
              mimeType: "image/jpeg",
              width: 1000,
              height: 1477,
            } as never,
            req,
            overrideAccess: true,
            context: { heThong: true },
          })) as unknown as { id: number });
        data.hoSoPhanPhoi = {
          trangThai: "co-giay",
          donViCap: "BOE MLED Technology Co., Ltd.",
          phamVi: "Nhà phân phối tại Việt Nam (Distributor / Vietnam)",
          hieuLucTu: "2026-04-13T00:00:00.000Z",
          hieuLucDen: "2026-12-31T00:00:00.000Z",
          anhGiay: [media.id],
        };
        data.xacMinh = { nguoi: "Nguyễn Đức Mạnh", vaiTro: "khac", ngay: "2026-11-30T00:00:00.000Z", canCu: "Ảnh giấy chứng nhận BOE MLED (BVD) số 364965 Mạnh gửi 30/11/2026" };
        ghi.push("giấy nhà phân phối");
      }
    }
    if (ghi.length) await payload.update({ collection: "thuong-hieu", id: th.id, data: data as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
    payload.logger.info(`trang_hang ${hang}: ${ghi.length ? ghi.join(", ") : "đã có, giữ nguyên"}`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Thương hiệu).
}
