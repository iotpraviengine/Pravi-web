import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 03/12 (rà soát Codex, phiếu 15; quyết định A2: "bỏ chữ 'độc quyền' nếu giấy không ghi rõ"). Không giấy nào trong máy ghi
 * độc quyền: BOE "Distributor", NovaStar "Official Partner", Yellow River "Authorized Distributor — one of the representative",
 * DJPOWER "Strategic Partnership"; Filmbase, Gloshine, Kystar, UAD, Ledman chưa có giấy. Nên mọi câu "SKV phân phối độc quyền"
 * đổi thành "phân phối" (không thêm "chính hãng" vì nhiều hãng chưa có giấy).
 * Chỉ sửa câu nói SKV phân phối độc quyền; "công nghệ độc quyền của hãng" (Super Jet, Image Booster, PSE…) giữ nguyên.
 * URL bài giữ nguyên (chỉ đổi tiêu đề hiển thị). noiDungGoc (bản gốc lưu trữ) không đụng. Chạy lại an toàn (không còn chuỗi thì
 * không ghi). down không hoàn lại: sửa nội dung theo quyết định đã chốt.
 */
const LUAT: [RegExp, string][] = [
  [/Nhà Phân Phối Độc Quyền/g, "Nhà Phân Phối"],
  [/ủy quyền phân phối chính thức và độc quyền/g, "ủy quyền phân phối chính thức"],
  [/đơn vị phân phối độc quyền chính thức của/g, "đơn vị phân phối chính thức của"],
  [/phân phối độc quyền duy nhất/g, "phân phối"],
  [/(nhà|đơn vị|đối tác|Đối tác) phân ph(ối|ủ) độc quyền/g, "$1 phân phối"],
  [/được phân phối độc quyền bởi SKV Lighting/g, "được SKV Lighting phân phối"],
  [/\(Phân phối độc quyền bởi SKV Lighting\)/g, "(SKV Lighting phân phối)"],
  [/được SKV phân phối độc quyền từ/g, "được SKV phân phối từ"],
  [/dòng sản phẩm độc quyền phân phối bởi SKV/g, "dòng sản phẩm do SKV phân phối"],
  [/Đây là dòng sản phẩm độc quyền, được nhập khẩu và phân phối bởi SKV Lighting/g, "Đây là dòng sản phẩm do SKV Lighting nhập khẩu và phân phối"],
  [/ký kết phân phối độc quyền tại Thị Trường Việt Nam/g, "ký kết phân phối tại thị trường Việt Nam"],
  [/KING KONG phân phối độc quyền/g, "KING KONG"],
  [/(VH Plus Series) độc quyền (tại thị trường)/g, "$1 $2"],
  [/độc quyền độc quyền/g, "độc quyền"],
];

const sua = (s: unknown): string | undefined => {
  if (typeof s !== "string" || !s.includes("ộc quyền") && !s.includes("ộc Quyền")) return undefined;
  const moi = LUAT.reduce((v, [re, thay]) => v.replace(re, thay), s);
  return moi === s ? undefined : moi;
};

type Doc = Record<string, unknown> & { id: number; seo?: Record<string, unknown> | null };
const VIEC: { collection: "bai-viet" | "san-pham" | "media"; truong: string[]; seo?: string[] }[] = [
  { collection: "bai-viet", truong: ["tieuDe", "tomTat", "noiDung"], seo: ["tieuDe", "moTa"] },
  { collection: "san-pham", truong: ["moTaNgan", "noiDung"] },
  { collection: "media", truong: ["alt"] },
];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const v of VIEC) {
    const or = [...v.truong.map((t) => ({ [t]: { like: "ộc quyền" } })), ...v.truong.map((t) => ({ [t]: { like: "ộc Quyền" } })), ...(v.seo ?? []).map((t) => ({ [`seo.${t}`]: { like: "ộc quyền" } }))];
    const { docs } = await payload.find({ collection: v.collection, where: { or }, limit: 0, depth: 0, req, overrideAccess: true, pagination: false });
    for (const d of docs as unknown as Doc[]) {
      const data: Record<string, unknown> = {};
      for (const t of v.truong) {
        const m = sua(d[t]);
        if (m !== undefined) data[t] = m;
      }
      if (v.seo && d.seo) {
        const seo: Record<string, unknown> = { ...d.seo };
        let doi = false;
        for (const t of v.seo) {
          const m = sua(seo[t]);
          if (m === undefined) continue;
          seo[t] = m;
          doi = true;
        }
        if (doi) data.seo = seo;
      }
      if (!Object.keys(data).length) continue;
      await payload.update({ collection: v.collection, id: d.id, data: data as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
      payload.logger.info(`bo_doc_quyen_phan_phoi: ${v.collection} ${d.id} (${Object.keys(data).join(", ")})`);
    }
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info("bo_doc_quyen_phan_phoi: không hoàn lại (sửa nội dung theo A2)");
}
