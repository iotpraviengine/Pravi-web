import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 23/11, người dùng: "bạn tự đưa phần dùng kèm với đi". Điền trường dungKem (mục "Dùng kèm với" của form trang sản phẩm)
 * theo cặp thiết bị đi cùng nhau trong thực tế, theo nhóm (slug, giống nhau giữa các CSDL):
 * - máy hiệu ứng ↔ vật tư của nó (khói ↔ dung dịch khói, tuyết ↔ dung dịch tuyết, bong bóng, lửa ↔ gas, kim tuyến ↔ giấy,
 *   pháo điện ↔ thuốc pháo), ưu tiên cùng hãng;
 * - bộ xử lý/bộ điều khiển ↔ card nhận cùng hãng (NovaStar);
 * - màn hình LED, cabin, module → card nhận + bộ xử lý NovaStar + nguồn LED;
 * - đèn sân khấu ↔ bàn điều khiển DMX.
 * Mỗi sản phẩm tối đa 4 mục, ưu tiên: đang bán, có thông số đối chiếu tài liệu hãng, cùng hãng, rồi theo tên.
 * Bỏ qua sản phẩm đã có dungKem (người đã chọn). Chạy lại an toàn.
 */
type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? x.id : x);
type Sp = {
  id: number;
  ten: string;
  thuongHieu: number | null;
  nhom: number[];
  trangThai?: string | null;
  coThongSo: boolean;
  dungKem: number[];
};

const KHOI = ["may-tao-khoi"], DD_KHOI = ["dung-dich-tao-khoi"];
const CAP_HIEU_UNG: [string[], string[]][] = [
  [KHOI, DD_KHOI],
  [["may-phun-tuyet"], ["dung-dich-tao-tuyet"]],
  [["may-phun-bong-bong"], ["dung-dich-tao-bong-bong"]],
  [["may-phun-lua"], ["gas-phun-lua"]],
  [["may-phun-kim-tuyen"], ["giay-ban-kim-tuyen"]],
  [["may-phun-phao-dien"], ["thuoc-phao-dien"]],
];
const MAN = ["man-hinh-led-trong-nha", "man-hinh-led-ngoai-troi", "man-hinh-led-trong-suot", "cabin-led", "module-led"];
const DEN = ["den-par-led", "den-moving-head", "den-follow", "den-laser", "den-chieu-logo"];
// Bộ điều khiển gửi tín hiệu tới card nhận (NovaStar): controller, sending box, player, bộ xử lý VX/H/CX.
const BO_DIEU_KHIEN = /\b(MCTRL|MSD|VX|TB\d|TU\d|CX\d|H\d|KU\d|MX\d)/i;
// Thứ tự gợi ý bộ điều khiển cho màn và card nhận: dòng bán nhiều trước.
const UU_DK = [/VX\d+\s*Pro/i, /MCTRL/i, /\bH\d+\b/i, /\bTB\d/i];
const hangDk = (t: string) => {
  const k = UU_DK.findIndex((r) => r.test(t));
  return k === -1 ? UU_DK.length : k;
};
/** Cùng "họ" theo chữ thương hiệu trong tên (SKV, DJPOWER, Antari): máy SKV đi với dung dịch SKV trước. */
const HO = /\b(SKV|DJPOWER|ANTARI|X-FORCE)\b/i;
const cungHo = (a: string, b: string) => {
  const x = a.match(HO)?.[1]?.toUpperCase();
  return Boolean(x) && b.toUpperCase().includes(x!);
};

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const nhomR = await payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, req, select: { slug: true } });
  const idTheoSlug = new Map((nhomR.docs as unknown as { id: number; slug: string }[]).map((n) => [n.slug, Number(n.id)]));
  const spR = await payload.find({
    collection: "san-pham",
    where: { _status: { equals: "published" } },
    limit: 0,
    pagination: false,
    depth: 0,
    req,
    overrideAccess: true,
    select: { ten: true, thuongHieu: true, nhom: true, trangThai: true, thongSo: true, dungKem: true },
  });
  const ds: Sp[] = (spR.docs as unknown as { id: number; ten: string; thuongHieu?: Ref; nhom?: Ref[]; trangThai?: string | null; thongSo?: { trangThai?: string }[]; dungKem?: Ref[] }[])
    .filter((d) => !/^(SP AI|Bộ xử lý thử|thu-)/i.test(d.ten))
    .map((d) => ({
      id: Number(d.id),
      ten: d.ten,
      thuongHieu: d.thuongHieu ? Number(idCua(d.thuongHieu)) : null,
      nhom: (d.nhom ?? []).map((x) => Number(idCua(x))),
      trangThai: d.trangThai,
      coThongSo: (d.thongSo ?? []).some((h) => h.trangThai === "da-doi-chieu"),
      dungKem: (d.dungKem ?? []).map((x) => Number(idCua(x))),
    }));
  const hangR = await payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0, req, select: { slug: true } });
  const idHang = new Map((hangR.docs as unknown as { id: number; slug: string }[]).map((h) => [h.slug, Number(h.id)]));
  const novastar = idHang.get("novastar");

  const trong = (sp: Sp, slugs: string[]) => slugs.some((sl) => idTheoSlug.has(sl) && sp.nhom.includes(idTheoSlug.get(sl)!));
  const thuocNhom = (slugs: string[]) => ds.filter((x) => trong(x, slugs));
  const xep = (sp: Sp, ung: Sp[], uuTien?: (x: Sp) => boolean) =>
    ung
      .filter((x) => x.id !== sp.id && x.trangThai !== "ngung-ban")
      .sort(
        (a, b) =>
          Number(uuTien ? uuTien(b) : 0) - Number(uuTien ? uuTien(a) : 0) ||
          Number(cungHo(sp.ten ?? "", b.ten)) - Number(cungHo(sp.ten ?? "", a.ten)) ||
          Number(b.thuongHieu === sp.thuongHieu) - Number(a.thuongHieu === sp.thuongHieu) ||
          Number(b.coThongSo) - Number(a.coThongSo) ||
          a.ten.localeCompare(b.ten, "vi"),
      );

  const cardNovastar = xep({ id: -1 } as Sp, thuocNhom(["card-led"]).filter((x) => x.thuongHieu === novastar));
  const dieuKhienNovastar = xep({ id: -1 } as Sp, thuocNhom(["bo-xu-ly-hinh-anh"]).filter((x) => x.thuongHieu === novastar && BO_DIEU_KHIEN.test(x.ten))).sort(
    (a, b) => hangDk(a.ten) - hangDk(b.ten),
  );
  const nguon = xep({ id: -1 } as Sp, thuocNhom(["nguon-led"]));
  const banDk = thuocNhom(["thiet-bi-dieu-khien"]).filter((x) => !trong(x, ["phu-kien-san-khau"]));

  const chon = new Map<number, number[]>();
  for (const sp of ds) {
    if (sp.dungKem.length) continue;
    let ung: Sp[] = [];
    for (const [may, vatTu] of CAP_HIEU_UNG) {
      if (trong(sp, may)) {
        const haze = /haze/i.test(sp.ten);
        ung = xep(sp, thuocNhom(vatTu), haze ? (x) => /haze/i.test(x.ten) : undefined);
        break;
      }
      if (trong(sp, vatTu)) {
        ung = xep(sp, thuocNhom(may));
        break;
      }
    }
    if (!ung.length && trong(sp, ["card-led"]) && sp.thuongHieu === novastar) ung = dieuKhienNovastar;
    else if (!ung.length && trong(sp, ["bo-xu-ly-hinh-anh"]) && sp.thuongHieu === novastar && BO_DIEU_KHIEN.test(sp.ten)) ung = cardNovastar;
    else if (!ung.length && trong(sp, MAN)) ung = [...cardNovastar.slice(0, 2), ...dieuKhienNovastar.slice(0, 1), ...nguon.slice(0, 1)];
    else if (!ung.length && trong(sp, DEN)) ung = xep(sp, banDk);
    else if (!ung.length && banDk.some((x) => x.id === sp.id)) ung = xep(sp, thuocNhom(["den-moving-head", "den-par-led"]));
    const ids = [...new Set(ung.filter((x) => x.id !== sp.id).map((x) => x.id))].slice(0, 4);
    if (ids.length) chon.set(sp.id, ids);
  }

  let n = 0;
  for (const [id, ids] of chon) {
    await payload.update({ collection: "san-pham", id, data: { dungKem: ids, _status: "published" } as never, depth: 0, req, context: { nhapWordPress: true } });
    n++;
  }
  payload.logger.info(`dung_kem: ${n} sản phẩm có mục Dùng kèm với`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: người có thể đã sửa sau đó. Quay lui bằng bản sao lưu CSDL.
}
