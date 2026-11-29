import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 28/11 (Mạnh chốt chiều 28/11, bảng xếp trong PDF kế hoạch tuần gửi sếp — phiên "Sườn website SKV"): "kho sản phẩm giờ không
 * để phần màn hình led trong đó vì đó không phải sản phẩm". Màn bán nguyên tấm có sẵn điều khiển → mục RIÊNG
 * "Màn LED trong suốt & poster", ngang hàng Module LED, Cabin LED (dưới Linh kiện màn LED); không gộp vào Cabin.
 * - MUXWAVE (14), FilmBase LED Film, FilmBase Media Glass → nhóm mới.
 * - Gloshine lưới VA → Cabin LED (VA MAX đã ở Cabin LED).
 * - 4 "Module Led …" có nhóm chính man-hinh-led → Module LED.
 * Không đụng: các trang "Màn hình LED Px", hai sản phẩm chưa rõ hãng, P3.91 trong suốt, Bay FilmBase (chờ trang gom / hỏi kỹ thuật).
 * Chọn sản phẩm theo slug; nhóm `nhom` bỏ man-hinh-led, man-hinh-led-trong-suot, thêm nhóm đích + Linh kiện màn LED; giữ nhóm
 * hãng và nhóm ứng dụng. Chạy lại an toàn (nhóm mới đã có thì dùng lại; sản phẩm đã đúng nhóm thì bỏ qua).
 */
type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : x == null ? null : Number(x));

const SLUG_MOI = "man-led-trong-suot-poster";
const VAO_MOI = [
  "man-hinh-led-muxwave-m6-pro",
  "man-hinh-led-muxwave-m3-pro",
  "man-hinh-led-muxwave-s10",
  "man-hinh-led-muxwave-s6",
  "man-hinh-led-muxwave-s3",
  "man-hinh-led-muxwave-f6",
  "muxwave-f3",
  "man-hinh-led-muxwave-p3-poster-led",
  "muxwave-p2-poster-led",
  "muxwave-a6",
  "muxwave-a3",
  "muxwave-m6",
  "muxwave-m3",
  "muxwave-m2",
  "man-hinh-led-dan-kinh-filmbase-led-film",
  "man-hinh-led-kinh-filmbase-media-glass",
];
const VAO_CABIN = ["man-hinh-led-luoi-va-outdoor-series-gloshine"];
const VAO_MODULE = ["module-led-sv3-leyard", "module-led-sv2-leyard", "module-led-gxy2-glux", "module-led-p2-5-skv-indoor"];

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const nhomR = await payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { slug: true } });
  const idNhom = new Map((nhomR.docs as unknown as { id: number; slug: string }[]).map((n) => [n.slug, Number(n.id)]));
  const pk = idNhom.get("phu-kien-man-led");
  const cabin = idNhom.get("cabin-led");
  const module = idNhom.get("module-led");
  if (!pk || !cabin || !module) {
    payload.logger.warn("man_led_trong_suot: thiếu nhóm phu-kien-man-led / cabin-led / module-led, bỏ qua");
    return;
  }
  let moi = idNhom.get(SLUG_MOI);
  if (!moi) {
    const tao = await payload.create({
      collection: "nhom-san-pham",
      data: { ten: "Màn LED trong suốt & poster", slug: SLUG_MOI, cha: pk, loaiNhom: "loai-thiet-bi", thuTu: 4, _status: "published" } as never,
      depth: 0,
      req,
      overrideAccess: true,
      context: { nhapWordPress: true },
    });
    moi = Number(tao.id);
    payload.logger.info(`man_led_trong_suot: tạo nhóm ${SLUG_MOI} (#${moi})`);
  }
  const bo = new Set([idNhom.get("man-hinh-led"), idNhom.get("man-hinh-led-trong-suot")].filter((x): x is number => x !== undefined));
  const chuyen = async (slugs: string[], dich: number) => {
    const r = await payload.find({ collection: "san-pham", where: { slug: { in: slugs } }, limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { slug: true, nhomChinh: true, nhom: true } });
    let n = 0;
    for (const sp of r.docs as unknown as { id: number; slug: string; nhomChinh?: Ref; nhom?: Ref[] | null }[]) {
      const cu = (sp.nhom ?? []).map(idCua).filter((x): x is number => x !== null && !Number.isNaN(x));
      const nhom = [...new Set([...cu.filter((x) => !bo.has(x)), dich, pk])];
      if (idCua(sp.nhomChinh) === dich && nhom.length === cu.length && nhom.every((x) => cu.includes(x))) continue;
      await payload.update({ collection: "san-pham", id: sp.id, data: { nhomChinh: dich, nhom, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
      n++;
    }
    const thieu = slugs.filter((s) => !(r.docs as unknown as { slug: string }[]).some((d) => d.slug === s));
    return { n, thieu };
  };
  for (const [ten, slugs, dich] of [
    ["Màn LED trong suốt & poster", VAO_MOI, moi],
    ["Cabin LED", VAO_CABIN, cabin],
    ["Module LED", VAO_MODULE, module],
  ] as const) {
    const { n, thieu } = await chuyen([...slugs], dich);
    payload.logger.info(`man_led_trong_suot: ${ten} ← ${n} sản phẩm${thieu.length ? `; không có: ${thieu.join(", ")}` : ""}`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: quay lui bằng bản sao lưu CSDL.
}
