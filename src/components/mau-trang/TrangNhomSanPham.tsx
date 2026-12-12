import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { notFound, redirect } from "next/navigation";

import { BoLocSanPham } from "@/components/BoLocSanPham";
import { JsonLd } from "@/components/JsonLd";
import { apLoc, chuoiLoc, coLoc, docThamSo, lamSach, SAP_XEP_LOC, sapXepTheo, thuocNhom, tinhBoLoc, trongPhamVi, type SpLoc } from "@/lib/boLocSanPham";
import { docDuLieuLoc } from "@/lib/boLocMayChu";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { demSanPham, dieuKienSanPham, docCayNhom, viTriNhom } from "@/lib/cayNhom";

import { existsSync } from "node:fs";
import path from "node:path";

import { chonAnhThietBi } from "@/lib/anhThietBi";
import { tinhOThongSo } from "@/lib/hoSoLoc";
import { noiDungGiaiPhap, noiDungNhom } from "@/lib/noiDungTrang";
import { khongGianGiaiPhap } from "@/lib/heThongKhongGian";

import { anhDau, laySanPhamCongKhai, layPayload, ngayVN, TheSanPham, type Ref } from "./chung";
import { KhoiBaiLienQuan, KhoiDuAnDung, KhoiHangTrongNhom, KhoiQuyTrinh, KhoiTaiLieuHang, sanPhamGon } from "./KhoiLienQuan";
import { KhoiHoiDap } from "./KhoiHoiDap";
import { KhoiBoc, KhungHub } from "@/components/khung-hub/KhungHub";
import { TrangKhongGianG2 } from "@/components/khung-hub/KhongGianG2";
import { docKhongGian, moDauKhongGian, KhoiBaiKhongGian, KhoiDuAnKhongGian, KhoiHeThong, MucLucKhongGian } from "./KhoiKhongGian";
import { MoRong } from "./MoRong";
import { ThanhPhanTrang } from "./ThanhPhanTrang";
import s from "./mau-trang.module.css";
import h from "./hang.module.css";
import m from "./nhom.module.css";
import { CotDanhMuc } from "./CotDanhMuc";
import { HienDanG2 } from "./HienDanG2";
import { PhanTrangG2 } from "./PhanTrangG2";
import { layDongPhu } from "./dong-phu-sp";
import "@/app/(site)/g2/trang-san-pham.css";
import g from "./g2.module.css";
import { TheSpG2 } from "./TheSpG2";
import { TrangHang } from "./TrangHang";
import v from "./switcher.module.css";

/**
 * Mẫu trang nhóm sản phẩm (T044, FR-018): breadcrumb theo cây sườn (Sản phẩm / Giải pháp / Thương hiệu → nhóm cha),
 * nhóm con kèm số sản phẩm (ẩn nhóm "khác" và nhóm chưa có sản phẩm), sản phẩm của nhóm và mọi nhóm con.
 */
/** Viết thường chữ cái đầu (giữ chữ viết tắt: "Màn hình LED" → "màn hình LED"). */
const laGiaiPhapSom = (cay: Awaited<ReturnType<typeof docCayNhom>>, id: number) =>
  cay.theoId.get(id)?.loaiNhom === "ung-dung" || cay.chuoiCha(id)[0]?.loaiNhom === "ung-dung";
const thuongDau = (v: string) => v.charAt(0).toLocaleLowerCase("vi") + v.slice(1);


/** Khung bọc tùy chọn: không có lớp thì chỉ trả nội dung (các khối con trực tiếp thuộc <main> để lưới khe 10px của mẫu hoạt động). */
function Vo({ cls, children }: { cls?: string; children: ReactNode }) {
  return cls ? <div className={cls}>{children}</div> : <>{children}</>;
}

export async function TrangNhomSanPham({ doc, trang: trang0 = 1, loc }: { doc: Record<string, unknown>; trang?: number; loc?: Record<string, string | string[] | undefined> }) {
  const n0 = doc as unknown as { id: number; ten: string; slug: string; moTa?: string | null; cha?: Ref; canDuyetVan?: boolean | null; hoiDap?: CauHoi[] | null };
  // Văn nhóm chưa duyệt không hiện (Codex P3-18) — trang đọc phiên bản bằng overrideAccess nên lọc tại đây.
  // id ép về số: tài liệu đọc từ bảng phiên bản có thể mang id dạng chuỗi, cây nhóm khóa theo số.
  const n = { ...n0, id: Number(n0.id), moTa: n0.canDuyetVan === false ? n0.moTa : null };
  const mauSwitcher = n.slug === "switcher";
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  // Trang hãng (Mạnh chốt 30/11): mẫu riêng TrangHang — giới thiệu, chứng nhận, sản phẩm tiêu biểu; lọc toàn bộ ở kho /san-pham/.
  if (cay.theoId.get(n.id)?.loaiNhom === "hang") return <TrangHang n={{ ...n, hoiDap: n0.hoiDap }} />;
  // Bộ lọc trong nhóm (23/11, src/lib/boLocSanPham.ts): loại con, hãng, thuộc tính thông số của chính sản phẩm nhóm này.
  const duLieuLoc = await docDuLieuLoc(cay, n.id);
  const bl0 = tinhBoLoc(duLieuLoc.ds, docThamSo(loc ?? {}), duLieuLoc.nc);
  // 25/11 (bố cục kiểu Nam Long AV): trang nhóm sản phẩm có cột phải — cây "Danh mục sản phẩm" (6 nhóm lớn, nhánh đang xem mở
  // ra nhóm con, kèm số sản phẩm) + ô hãng trong nhóm + ô báo giá. Trang giải pháp giữ một cột.
  const goc = cay.chuoiCha(n.id)[0] ?? cay.theoId.get(n.id);
  const coCot = !laGiaiPhapSom(cay, n.id) && goc?.loaiNhom === "loai-thiet-bi";
  // 12/12 (áp GUDRIX 2): trang danh mục sản phẩm theo mẫu g2-nhom-san-pham; switcher, giải pháp, hãng giữ bố cục riêng.
  const moi = coCot && !mauSwitcher;
  // Trang nhóm sản phẩm gọn (03/12, người dùng duyệt bố cục): hàng liên kết "Tất cả · nhóm con" thay ô "Loại" — chọn loại là
  // sang trang của nhóm con. Đường dẫn cũ ?nhom=<nhóm con> chuyển sang trang nhóm con, giữ các điều kiện khác, về trang 1.
  if (coCot && bl0.t.nhom) {
    const den = [...cay.theoId.values()].find((x) => x.slug === bl0.t.nhom);
    if (den) redirect(duongDanChuan(den.slug) + chuoiLoc({ ...bl0.t, nhom: null, trang: 1 }));
  }
  // Ô thông số (trong nhà/ngoài trời, bước điểm ảnh) là của màn LED, module: chỉ hiện khi ít nhất một nửa sản phẩm trong nhóm
  // có dữ liệu đã đối chiếu — nhóm bộ xử lý, card nhận không có ô LED (vẫn hiện nếu khách đang lọc theo nó từ đường dẫn cũ).
  const spPhamVi = trongPhamVi(duLieuLoc.ds, duLieuLoc.nc);
  const duDuLieu = (co: (x: SpLoc) => boolean) => spPhamVi.length > 0 && spPhamVi.filter(co).length * 2 >= spPhamVi.length;
  const hopBuoc = !coCot || duDuLieu((x) => Boolean(x.buoc?.length));
  const hopMoiTruong = !coCot || duDuLieu((x) => Boolean(x.moiTruong));
  const dsSapXep = SAP_XEP_LOC.filter((x) => x.giaTri !== "buoc" || hopBuoc);
  const sx = coCot && dsSapXep.some((x) => x.giaTri === bl0.t.sx) ? bl0.t.sx : undefined;
  const bl = { ...bl0, t: { ...bl0.t, sx } };
  const dangLoc = coLoc(bl.t);
  const trang = bl.boDi.length ? 1 : trang0;
  // Cả khi không lọc cũng xếp bằng sapXep (rà 28/11): thứ tự tên kiểu số (P2 → P2.5 → P10), không theo chuỗi của CSDL.
  const idsLoc = sapXepTheo(bl.kq, duLieuLoc.nc, sx).slice((trang - 1) * MOI_TRANG, trang * MOI_TRANG).map((x) => x.id);
  const dongPhu = moi ? await layDongPhu(idsLoc) : new Map<string, string | null>();
  const [conDem, spR] = await Promise.all([
    Promise.all(cay.con(n.id).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: await demSanPham(payload, cay, c.id) }))),
    // Fable F-07: xếp theo thứ tự nhóm con trong sườn rồi theo tên — ở "Đèn sân khấu", đèn đứng trước bàn điều khiển, phụ kiện.
    // Sếp 21/11: sản phẩm hãng chính (NovaStar, PixelHue, BOE, rồi LedMan, DJPower, Muxwave) lên đầu — theo thứ tự hãng.
    (idsLoc.length ? laySanPhamCongKhai({ id: { in: idsLoc } }, MOI_TRANG, 1) : Promise.resolve({ docs: [], tong: 0 })).then((r) => ({
      docs: idsLoc.map((i) => r.docs.find((x) => Number(x.id) === i)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
      tong: bl.kq.length,
    })),
  ]);
  const viTri = viTriNhom(cay, n.id);
  // Luxwave "Nhóm khác": các nhóm cùng cấp (cùng nhóm cha) có sản phẩm — nhóm lá không có nhóm con thì vẫn chuyển nhanh được.
  const cha = cay.theoId.get(n.id)?.cha ?? null;
  const cungCap = cha === null ? [] : await Promise.all(cay.con(cha).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: c.id === n.id ? 1 : await demSanPham(payload, cay, c.id) })));
  // Trang hãng (nhóm loại "hãng", sườn: "Thương hiệu"): hồ sơ phân phối của thương hiệu cùng slug — chỉ hiện khi có giấy đã
  // xác minh và còn hiệu lực (T112). Đọc nội bộ (khách không đọc được hồ sơ qua API), hiện đúng phần được phép.
  const laHang = cay.theoId.get(n.id)?.loaiNhom === "hang";
  // Trang giải pháp (nhóm loại "ứng dụng", sườn: Giải pháp): thêm "Quy trình 5 bước", tên khối theo bản trình sếp 21/11.
  const laGiaiPhap = cay.theoId.get(n.id)?.loaiNhom === "ung-dung" || cay.chuoiCha(n.id)[0]?.loaiNhom === "ung-dung";
  const th = laHang
    ? ((await payload.find({ collection: "thuong-hieu", where: { or: [{ slug: { equals: n.slug } }, { slug: { equals: n.slug.replace(/-mled$/, "") } }] }, limit: 1, depth: 1, overrideAccess: true }))
        .docs[0] as unknown as (Parameters<typeof phanPhoiHien>[0] & { id: number; ten: string; slug: string; gioiThieu?: string | null; logoNenToi?: unknown; hoiDap?: CauHoi[] | null; hoSoPhanPhoi?: { donViCap?: string | null; phamVi?: string | null; hieuLucDen?: string | null; anhGiay?: { url?: string | null; alt?: string | null }[] | null } | null }) | undefined)
    : undefined;
  const coGiay = th ? phanPhoiHien(th) : false;
  // Người dùng 26/11: hãng có vai trò "nhà phân phối chính thức" thì hiện mục phân phối, không cần giấy đã xác minh;
  // chi tiết giấy (đơn vị cấp, hiệu lực, ảnh) vẫn chỉ hiện khi có giấy đã xác minh.
  const thX = th as { vaiTro?: string | null; huyHieu?: string | null } | undefined;
  const coPhanPhoiHang = coGiay || thX?.vaiTro === "nha-phan-phoi-chinh-thuc";
  const con = conDem.filter((c) => c.so > 0);
  // Khối liên kết theo sườn (21/11): mọi sản phẩm công khai của nhóm (id + hãng) để tìm hãng, bài, dự án liên quan.
  const spGon = await sanPhamGon(payload, dieuKienSanPham(cay, n.id));
  const spIds = spGon.map((x) => x.id);
  // Trang giải pháp theo không gian (09/12, src/lib/heThongKhongGian.ts): thiết bị đi kèm, dự án cùng không gian, bài viết.
  const kgCfg = laGiaiPhap ? khongGianGiaiPhap(n.slug) : undefined;
  const coDsSp = !(laGiaiPhap && bl.tong === 0);
  const dKg = kgCfg ? await docKhongGian(kgCfg, cay, spIds, coDsSp) : null;
  // Trang hãng, khối "Dòng sản phẩm": mỗi nhóm con kèm 3 model đầu (ảnh model đầu làm ảnh thẻ).
  // Trang hãng ("Dòng sản phẩm") và trang nhóm có nhóm con ("Các loại …", bản trình sếp): mỗi nhóm con kèm 3 model đầu.
  const dong = await Promise.all((coCot ? [] : con).map(async (c) => ({ ...c, mau: (await laySanPhamCongKhai(dieuKienSanPham(cay, c.id), 3, 1, ["ten", "id"])).docs })));
  // Trang hãng (27/11): logo bản nền sáng (CMS logoNenSang, không có thì public/images/brands/logos/<hãng>-light.png) —
  // giữ đúng màu hãng, không đặt trong ô nền đen. Ảnh thiết bị cho thẻ: chọn ảnh nền sáng, phóng đều (chonAnhThietBi).
  const slugLogo = (th?.slug ?? n.slug).replace(/-mled$/, "");
  const logoSang = laHang
    ? (anhDau([(th as { logoNenSang?: unknown } | undefined)?.logoNenSang])?.url ??
      (slugLogo === "skv" ? "/images/brand/skv-logo-chinh-thuc.svg" : null) ??
      (/^[a-z0-9-]+$/.test(slugLogo) && existsSync(path.join(process.cwd(), "public", "images", "brands", "logos", `${slugLogo}-light.png`)) ? `/images/brands/logos/${slugLogo}-light.png` : null))
    : null;
  const urlsAnh = (anh: unknown) => (Array.isArray(anh) ? anh : []).map((a) => (a && typeof a === "object" ? (a as { url?: string | null }).url : null)).filter((u): u is string => Boolean(u));
  const anhSp = laHang ? await Promise.all(spR.docs.map((x) => chonAnhThietBi(urlsAnh(x.anh)))) : [];
  const anhDong = laHang ? await Promise.all(dong.map((d) => chonAnhThietBi(d.mau.flatMap((x) => urlsAnh(x.anh))))) : [];
  // Fable C1: ThuongHieu.gioiThieu là văn WordPress chưa duyệt (có câu "độc quyền", "hàng đầu thế giới") — không hiện. Trang
  // hãng dùng mô tả nhóm đã duyệt; chưa có thì một dòng dựng từ các dòng sản phẩm thật, không cam kết.
  const dongTen = con.map((c) => c.ten.replace(new RegExp(`\\s*${n.ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "").trim());
  // Người dùng 21/11: hiện lại giới thiệu hãng (giấy chứng nhận bổ sung sau) — ưu tiên ThuongHieu.gioiThieu.
  // Nội dung viết sẵn (src/lib/noi-dung-trang.json): câu mở đầu nhóm, cách chọn; trang giải pháp: bài toán, cấu hình điển hình.
  const nd = noiDungNhom(n.slug);
  const ndGp = laGiaiPhap ? noiDungGiaiPhap(n.slug) : undefined;
  let gioiThieu = (laHang ? th?.gioiThieu : null) || n.moTa || ndGp?.baiToan || nd?.moDau || (laHang && dongTen.length ? `${n.ten} tại SKV Lighting: ${dongTen.slice(0, 3).join(" · ")}.` : null);
  // Trang giải pháp chưa có văn đã duyệt (3 trang mới 09/12): câu mở đầu dựng từ số và tên công trình thật.
  if (dKg && !gioiThieu) gioiThieu = moDauKhongGian(dKg, kgCfg!.khongGian[0]);
  // Trang nhóm: có sản phẩm của ít nhất một hãng thật → ô "Hãng SKV cung cấp" bên phải đầu trang (cân màn đầu).
  // Trang giải pháp: "Thương hiệu phù hợp" đứng sau "Dự án SKV đã làm" (bản trình sếp, Codex 21/11) — không đặt ở đầu trang.
  const coHangPhai = !laHang && !laGiaiPhap && spGon.some((x) => x.thuongHieu !== null);
  const url = absolute(duongDanChuan(n.slug));
  // Phân trang ?trang=N bằng liên kết thường (chạy khi tắt JavaScript — Codex P3-13). Mã 404 cho trang vượt phạm vi do
  // proxy quyết (P3-14); đây chỉ là lớp phòng thủ khi gọi thẳng không qua proxy.
  const soTrang = tongSoTrang(spR.tong);
  // Trang hãng (rà 28/11): ô "Loại" là các dòng của hãng → gọi "Dòng sản phẩm"; bỏ tên hãng lặp ở cuối lựa chọn
  // ("Bộ xử lý hình ảnh Novastar" → "Bộ xử lý hình ảnh") để đọc hết trong ô chọn.
  const boHang = (s: string) => (s.length > n.ten.length + 1 && s.toLowerCase().endsWith(` ${n.ten.toLowerCase()}`) ? s.slice(0, -(n.ten.length + 1)) : s);
  // Trang hãng (Mạnh chốt 29/11): series (H-Series, VC-Series…) là cấp dưới của một dòng lớn (thường "Bộ xử lý hình ảnh") —
  // xếp ngay sau dòng đó và thụt lề. Nhận theo sản phẩm, không theo loại nhóm (trên CSDL cả dòng lớn lẫn series đều loại "dòng"):
  // dòng A là con của dòng B khi B nhiều sản phẩm hơn và chứa ≥ 80 % sản phẩm của A; nhiều B thỏa thì lấy B nhỏ nhất.
  const xepSeries = (ds: (typeof bl.truong)[number]["ds"]) => {
    const nut = (g: string) => [...cay.theoId.values()].find((x) => x.slug === g);
    const sp = new Map(
      ds.map((x) => {
        const g = nut(x.giaTri);
        return [x.giaTri, new Set(g ? duLieuLoc.ds.filter((s) => thuocNhom(s, cay, g.id)).map((s) => s.id) : [])];
      }),
    );
    const cha = new Map<string, string>();
    for (const a of ds) {
      const tapA = sp.get(a.giaTri)!;
      if (!tapA.size) continue;
      let tot: string | null = null;
      for (const b of ds) {
        const tapB = sp.get(b.giaTri)!;
        if (b.giaTri === a.giaTri || tapB.size <= tapA.size) continue;
        const chung = [...tapA].filter((i) => tapB.has(i)).length;
        if (chung / tapA.size >= 0.8 && (!tot || tapB.size < sp.get(tot)!.size)) tot = b.giaTri;
      }
      if (tot) cha.set(a.giaTri, tot);
    }
    // Một cấp thụt lề: cha của cha → gắn thẳng vào dòng gốc (không lựa chọn nào bị rơi).
    for (const [a, b] of cha) {
      let r = b;
      while (cha.has(r) && cha.get(r) !== a) r = cha.get(r)!;
      cha.set(a, r);
    }
    const goc = ds.filter((x) => !cha.has(x.giaTri));
    const con = (g: string) => ds.filter((x) => cha.get(x.giaTri) === g).map((x) => ({ ...x, nhan: String.fromCharCode(160).repeat(4) + x.nhan }));
    return goc.flatMap((x) => [x, ...con(x.giaTri)]);
  };
  // Hàng nhóm (03/12): "Tất cả (N) · nhóm con (n) …" — nhóm có nhóm con: Tất cả là chính nó; nhóm lá: Tất cả là nhóm cha,
  // cùng các nhóm anh em. Số đếm và liên kết tính bằng đúng quy tắc của danh sách đích (thuocNhom + lamSach): giữ hãng, thông
  // số, cách xếp còn hợp lệ ở nhóm đích, bỏ điều kiện không còn sản phẩm, về trang 1 — số hiện luôn bằng số kết quả khi bấm.
  const nutCha = coCot ? (con.length ? cay.theoId.get(n.id) : cha !== null ? cay.theoId.get(cha) : undefined) : undefined;
  const tGiu = { ...bl.t, nhom: null, trang: 1 };
  const hangNhom = nutCha
    ? (
        await Promise.all(
          [nutCha, ...cay.con(nutCha.id).filter((c) => c.loaiNhom !== "khac")].map(async (x, i) => {
            const d = await docDuLieuLoc(cay, x.id);
            const ds = trongPhamVi(d.ds, d.nc);
            const t0 = lamSach(ds, tGiu, d.nc).t;
            // Hãng không lọc bớt gì ở nhóm đích (nhóm chỉ có một hãng) → bỏ, để nhóm đích không hiện "13 / 13" và ô một lựa chọn.
            const t = t0.hang && apLoc(ds, t0, d.nc).length === apLoc(ds, { ...t0, hang: null }, d.nc).length ? { ...t0, hang: null } : t0;
            return { id: x.id, ten: i === 0 ? "Tất cả" : x.ten, href: duongDanChuan(x.slug) + chuoiLoc(t), so: apLoc(ds, t, d.nc).length, dang: x.id === n.id, tatCa: i === 0 };
          }),
        )
      ).filter((x) => x.tatCa || x.dang || x.so > 0)
    : [];
  // Thông số theo loại (05/12, src/lib/hoSoLoc.ts): trang nhóm loại thiết bị thêm 1–3 ô (tải điểm ảnh, cổng Ethernet ra, công
  // suất…) vào thanh ngang, trước Hãng — cùng hồ sơ, phép lọc và URL với /san-pham/.
  const thongSoNhom = coCot ? tinhOThongSo(spPhamVi, bl.t.tt ?? {}, cay, (url) => apLoc(spPhamVi, bl.t, duLieuLoc.nc, url as `f.${string}`)) : [];
  const truongHien = coCot
    ? bl.truong.filter((f) =>
        f.khoa === "loai" ? false : f.khoa === "hang" ? f.ds.length >= 2 || f.giaTri : f.khoa === "moiTruong" ? hopMoiTruong || f.giaTri : f.khoa === "buoc" ? hopBuoc || f.giaTri : true,
      )
    : laHang
    ? bl.truong.map((f) => (f.khoa === "loai" ? { ...f, nhan: "Dòng sản phẩm", ds: xepSeries(f.ds.map((x) => ({ ...x, nhan: boHang(x.nhan) }))) } : f))
    : bl.truong;
  if (!dangLoc && (trang < 1 || trang > soTrang)) notFound();
  const lienKet = (k: number) => duongDanChuan(n.slug) + chuoiLoc({ ...bl.t, trang: k });
  // Khối nội dung dùng chung (dự án, bài viết, hỏi đáp…) đặt trong khối sáng bo góc khi áp bố cục mới.
  const bao = (x: ReactNode) => (moi ? <div className={`khoi sang ${g.bao}`}>{x}</div> : x);
  const boLocProps = {
    goc: duongDanChuan(n.slug),
    t: bl.t,
    truong: truongHien,
    boDi: bl.boDi,
    loai: hangNhom.length > 2 ? hangNhom : [],
    thongSo: thongSoNhom,
    sapXep: dsSapXep,
    dem: { kq: bl.kq.length, tong: bl.tong, trang, soTrang },
  };
  const luoiSp = (
    <>
      {moi ? (
        <div className="luoi-the bon" id="ds">
          {spR.docs.map((x, i) => (
            <TheSpG2 key={x.id} sp={x} som={i < 4} chiSo={i} phu={dongPhu.get(String(x.id)) ?? undefined} />
          ))}
        </div>
      ) : (
        <div className={`${s.luoi} ${m.luoiSp} ${mauSwitcher ? v.luoi : ""}`}>
          {spR.docs.map((x, i) => (
            <TheSanPham key={x.id} sp={x} anhChon={laHang ? anhSp[i] : undefined} som={i < 4} />
          ))}
        </div>
      )}
      {dangLoc && bl.kq.length > 0 && !spR.docs.length ? (
        <p>
          Trang này không có sản phẩm. <a href={lienKet(1)}>Về trang đầu của kết quả</a>.
        </p>
      ) : null}
    </>
  );

  // 12/12: trang giải pháp theo không gian (hub con của Giải pháp) dùng khung hub + nền geo2 như /giai-phap/; danh mục
  // sản phẩm, trang hãng và mẫu switcher giữ nguyên bố cục cũ (laKg = false → KhoiBoc trả nguyên phần bên trong).
  const laKg = Boolean(dKg) && !mauSwitcher;
  // Trang không gian: giao diện theo mẫu g2-giai-phap-hoi-truong do agent hub dựng (khung-hub/KhongGianG2.tsx); các khối cũ bên dưới không còn dùng cho nhánh này.
  if (laKg) return <TrangKhongGianG2 n={n} gioiThieu={gioiThieu} viTri={viTri} d={dKg!} loai={kgCfg!.khongGian[0]} hoiDap={n0.hoiDap} url={url} />;
  const than = (
    <>
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#nhom`,
            name: n.ten,
            url,
            ...(n.moTa ? { description: n.moTa } : {}),
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: spR.tong,
              itemListElement: spR.docs.map((x, i) => ({ "@type": "ListItem", position: (trang - 1) * MOI_TRANG + i + 1, url: absolute(duongDanChuan(x.slug)), name: x.ten })),
            },
          },
        ]}
      />
      <KhoiBoc bat={laKg}>
      {moi ? (
        /* Mẫu g2-nhom-san-pham.html: khối đầu trang sáng — đường dẫn + H1 bên trái, câu giới thiệu bên phải. */
        <section className="khoi trang dau-sang" data-khoi-dau="" aria-labelledby="t">
          <div className="day">
            <div>
              <nav className="duong" aria-label="Đường dẫn">
                <Link href="/" prefetch={false}>
                  Trang chủ
                </Link>
                {viTri.map((v) => (
                  <Fragment key={v.href}>
                    <span aria-hidden="true">/</span>
                    <a href={v.href}>{v.ten}</a>
                  </Fragment>
                ))}
                <span aria-hidden="true">/</span>
                <span aria-current="page">{n.ten}</span>
              </nav>
              <h1 id="t">{n.ten}</h1>
            </div>
            {gioiThieu ? <p className="dan">{gioiThieu}</p> : null}
          </div>
        </section>
      ) : laKg ? (
        /* ĐIỂM CẮM KHÔNG GIAN (hub): khối đầu trang giải pháp theo không gian; xem .scratch/ap-gudrix-2/v2/GIAO-DIEM-KHONG-GIAN.md. */
        <section className={`${g.khoi} ${g.trang}`} data-khoi-dau="" aria-labelledby="tieu-de-nhom">
          <nav aria-label="Vị trí trang">
            <ol className={g.duong}>
              <li>
                <Link href="/" prefetch={false}>
                  Trang chủ
                </Link>
              </li>
              {viTri.map((v) => (
                <li key={v.href}>
                  <a href={v.href}>{v.ten}</a>
                </li>
              ))}
              <li aria-current="page">{n.ten}</li>
            </ol>
          </nav>
          <div className={g.dau}>
            <h1 id="tieu-de-nhom" className={g.h1}>
              {n.ten}
            </h1>
            {laKg ? (
              <div className={g.dan}>
                {gioiThieu ? <p style={{ margin: "0 0 20px" }}>{gioiThieu}</p> : null}
                {/* Trang không gian (mẫu g2-giai-phap-hoi-truong): nút cam mở hộp liên hệ Zalo của nút nổi. */}
                <button type="button" className={g.nutZalo} popoverTarget="hop-zalo">
                  Gửi mặt bằng {thuongDau(n.ten).replace(/^màn hình led\s+/i, "")} qua Zalo
                </button>
              </div>
            ) : gioiThieu ? (
              <p className={g.dan}>{gioiThieu}</p>
            ) : null}
          </div>
        </section>
      ) : (
      <div className={`${s.dau} ${m.dau} ${laHang ? h.vo : ""} ${coCot ? m.dauGon : ""} ${mauSwitcher ? v.gioiThieu : ""}`}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>Trang chủ</Link>
            </li>
            {viTri.map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.ten}</a>
              </li>
            ))}
            <li aria-current="page">{n.ten}</li>
          </ol>
        </nav>
        {/* 25/11: đầu trang gọn, căn trái (bỏ khối căn giữa cao). Trang hãng: ô logo + số liệu bên phải; trang nhóm sản phẩm:
            ô hãng chuyển sang cột phải. */}
        {mauSwitcher ? (
          <div className={v.banTrungBay}>
            <div className={v.loiDan}>
              <h1>{n.ten}</h1>
              {gioiThieu ? <p>{gioiThieu}</p> : null}
              {/* Mẫu này bỏ cột phải nên nút báo giá duy nhất của trang nhóm (quyết định A 27/11) chuyển lên đầu trang. */}
              <a className={`${m.nutBaoGia} ${v.baoGia}`} href={`/bao-gia/?nguon=${encodeURIComponent(n.slug)}`}>
                Yêu cầu báo giá <span aria-hidden="true">→</span>
              </a>
            </div>
            <figure className={v.thietBi}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh thiết bị tĩnh, tách nền, giữ trọn hình */}
              <img src="/images/categories/switcher-p20.png" alt="Switcher PixelHue P20" width="554" height="220" />
              <figcaption>PixelHue P20</figcaption>
            </figure>
          </div>
        ) : laHang ? (
          <div className={h.dau}>
            {logoSang ? (
              <span className={h.logo}>
                {/* eslint-disable-next-line @next/next/no-img-element -- logo tĩnh nền sáng */}
                <img src={logoSang} alt={`Logo ${n.ten}`} decoding="async" />
              </span>
            ) : null}
            <div className={logoSang ? h.chu : undefined}>
              <h1 className={h.ten}>{n.ten}</h1>
              {gioiThieu ? <p className={h.moTa}>{gioiThieu}</p> : null}
              <p className={h.soLieu}>
                <span>
                  <b>{dinhDangSo(bl.tong)}</b> sản phẩm{con.length ? <> · <b>{dinhDangSo(con.length)}</b> dòng</> : null}
                </span>
                {coPhanPhoiHang ? (
                  <span className={h.phanPhoi}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12.5 10 17 19 7" />
                    </svg>
                    {thX?.huyHieu?.trim() || "Phân phối chính hãng"} {th!.ten}
                  </span>
                ) : null}
              </p>
            </div>
          </div>
        ) : (
        <div className={coHangPhai && !coCot ? s.hangDau : m.dauMot}>
          <div className={m.dauChu}>
            <h1 className={`${s.tenSp} ${m.ten}`}>{n.ten}</h1>
            {gioiThieu ? <p className={`${laHang ? s.dongDanLon : s.moTaNhom} ${m.moTa}`}>{gioiThieu}</p> : null}
          </div>
          {coHangPhai && !coCot ? <KhoiHangTrongNhom sp={spGon} tenNhom={n.ten} gon /> : null}
        </div>
        )}
      </div>
      )}

      {dKg ? <MucLucKhongGian d={dKg} soSp={coDsSp ? bl.tong : 0} /> : null}
      </KhoiBoc>

      <KhoiBoc bat={laKg}>
      <Vo cls={mauSwitcher ? v.noiDung : moi ? undefined : coCot ? m.boCuc : undefined}>
        <Vo cls={moi ? undefined : m.chinh}>
          {/* Nhóm có nhóm con: hàng ô "Các loại …" (ảnh, tên, số sản phẩm) như trang danh mục Nam Long. */}
          {dong.length && laHang ? (
            <section className={h.dong} aria-labelledby="dong-san-pham">
              <h2 id="dong-san-pham" className={h.dongTieu}>
                Dòng sản phẩm {n.ten}
              </h2>
              <ul className={h.luoiDong}>
                {dong.map((d, i) => {
                  const a = anhDong[i];
                  return (
                    <li key={d.id}>
                      <a className={h.oDong} href={duongDanChuan(d.slug)}>
                        <span className={h.khungAnh} aria-hidden="true">
                          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh WordPress tĩnh */}
                          {a?.url ? <img src={a.url} alt="" loading="lazy" decoding="async" style={a.bienDoi ? { transform: a.bienDoi } : a.phu ? { objectFit: "cover" } : undefined} /> : null}
                        </span>
                        <span className={h.oDongTen}>{d.ten}</span>
                        <span className={h.oDongSo}>{dinhDangSo(d.so)} sản phẩm</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : dong.length ? (
            <section className={m.khoiLoai} aria-labelledby="dong-san-pham">
              <h2 id="dong-san-pham" className={m.tieuDeNho}>
                {laHang ? `Dòng sản phẩm ${n.ten}` : `Các loại ${thuongDau(n.ten)}`}
              </h2>
              <ul className={m.luoiLoai}>
                {dong.map((d) => {
                  const anh = anhDau(d.mau[0]?.anh);
                  return (
                    <li key={d.id}>
                      <a className={m.oLoai} href={duongDanChuan(d.slug)}>
                        <span className={m.oLoaiAnh} aria-hidden="true">
                          {anh?.url ? <img src={anh.url} alt="" loading="lazy" decoding="async" /> : null}
                        </span>
                        <span className={m.oLoaiTen}>{d.ten}</span>
                        <span className={m.oLoaiSo}>{dinhDangSo(d.so)} sản phẩm</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {hangNhom.length > 2 && !moi ? (
            <nav className={`${m.hangNhom} ${mauSwitcher ? v.loai : ""}`} aria-label="Loại thiết bị">
              <ul>
                {hangNhom.map((x) => (
                  <li key={x.id}>
                    {x.dang ? (
                      <span aria-current="page">
                        {x.ten} <span className={m.hangNhomSo}>({dinhDangSo(x.so)})</span>
                      </span>
                    ) : (
                      <a href={x.href}>
                        {x.ten} <span className={m.hangNhomSo}>({dinhDangSo(x.so)})</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          {/* Nhóm cùng cấp: hàng chip gọn ngay trên danh sách (thay dải nền xám riêng). */}
          {!coCot && !dong.length && cungCap.filter((c) => c.so > 0).length > 1 ? (
            <nav className={m.chipNhom} aria-label="Nhóm khác">
              <ul>
                {cungCap
                  .filter((c) => c.so > 0)
                  .map((c) => (
                    <li key={c.id}>
                      {c.id === n.id ? <span aria-current="page">{c.ten}</span> : <a href={duongDanChuan(c.slug)}>{c.ten}</a>}
                    </li>
                  ))}
              </ul>
            </nav>
          ) : null}

      {coDsSp && moi ? (
        <section id="san-pham" className="khoi sang" aria-labelledby="ds-nsp">
          <h2 id="ds-nsp" className="an-chu">
            Danh sách sản phẩm
          </h2>
          <BoLocSanPham {...boLocProps}>
            {bl.kq.length ? (
              luoiSp
            ) : (
              <div className="trong-sp">
                <p className="t">Chưa có sản phẩm khớp bộ lọc này</p>
                <p>SKV có nhiều mã hơn danh sách đang hiện. Nhắn để kỹ thuật SKV kiểm tra hàng theo hãng và nhóm bạn cần.</p>
              </div>
            )}
            <PhanTrangG2 trang={trang} soTrang={soTrang} lienKet={lienKet} />
          </BoLocSanPham>
        </section>
      ) : coDsSp ? (
      <section id="san-pham" className={`${s.khoi} ${m.khoiSp} ${laHang ? h.khoiSp : ""} ${coCot ? m.khoiSpGon : ""}`} aria-label={`Sản phẩm thuộc ${n.ten}`}>
        {coCot ? (
          <>
            <h2 className="sr-only">Sản phẩm</h2>
            <BoLocSanPham {...boLocProps}>
              {luoiSp}
            </BoLocSanPham>
          </>
        ) : (
        <>
        <div className={s.dauKhoi}>
          <h2 className={s.tieuDeKhoi}>Sản phẩm {laHang ? n.ten : thuongDau(n.ten)}</h2>
          <span className={s.demKhoi}>
            {/* Rà 28/11: đầu trang hãng luôn là tổng của hãng; tiêu đề khối khi lọc ghi "kết quả / tổng" — một con số cho một nghĩa. */}
            {bl.tong ? (dangLoc ? `${dinhDangSo(bl.kq.length)} / ${dinhDangSo(bl.tong)} sản phẩm` : `${dinhDangSo(bl.tong)} sản phẩm`) : "Chưa có sản phẩm đang bán"}
            {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
          </span>
        </div>
        {bl.truong.length || dangLoc ? (
          <BoLocSanPham {...boLocProps} sapXep={[]}>
            {luoiSp}
          </BoLocSanPham>
        ) : (
          luoiSp
        )}
        </>
        )}
        <ThanhPhanTrang trang={trang} soTrang={soTrang} lienKet={lienKet} />
      </section>
      ) : null}
        </Vo>
      </Vo>
      </KhoiBoc>
      {dKg ? (
        <>
          <KhoiBoc bat={laKg}>
            <KhoiHeThong d={dKg} tenKhongGian={thuongDau(n.ten)} />
          </KhoiBoc>
          {/* Dự án, bài viết: phần nằm trên nền be, mỗi mục một thẻ trắng (tự mang data-hub). */}
          <KhoiDuAnKhongGian d={dKg} loai={kgCfg!.khongGian[0]} />
          <KhoiBaiKhongGian d={dKg} tenKhongGian={thuongDau(n.ten)} />
        </>
      ) : null}
      {/* Thiết kế lại 23/11: danh sách sản phẩm lên trước; hướng dẫn chọn, cấu hình, sai lầm thường gặp gom sau danh sách,
          dài thì thu gọn ("Xem thêm"). */}
      {ndGp?.cauHinh?.length || (!laHang && nd?.cachChon?.length) || ndGp?.luuY?.length ? (
        <KhoiBoc bat={laKg}>
        <div className={moi ? `${g.khoi} ${g.sang} ${g.bao}` : s.vungHuongDan}>
          <MoRong cao={720} nhan="hướng dẫn">
      {ndGp?.cauHinh?.length ? (
        <section className={s.khoiLon} aria-labelledby="cau-hinh">
          <h2 id="cau-hinh" className={s.tieuDeKhoi}>
            Cấu hình điển hình
          </h2>
          <ul className={s.luoiCauHinh}>
            {ndGp.cauHinh.map((c) => (
              <li key={c.ten}>
                <h3>{c.ten}</h3>
                {c.moTa ? <p>{c.moTa}</p> : null}
                {c.thietBi?.length ? (
                  <ul className={s.dsThietBi}>
                    {c.thietBi.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!laHang && nd?.cachChon?.length ? (
        <section className={s.khoiLon} aria-labelledby="cach-chon">
          <h2 id="cach-chon" className={s.tieuDeKhoi}>
            Cách chọn {thuongDau(n.ten)}
          </h2>
          <ul className={s.luoiChon}>
            {nd.cachChon.map((m) => (
              <li key={m.tieuDe}>
                <h3>{m.tieuDe}</h3>
                <p>{m.noiDung}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {ndGp?.luuY?.length ? (
        <section className={s.khoiLon} aria-labelledby="luu-y">
          <h2 id="luu-y" className={s.tieuDeKhoi}>
            Sai lầm thường gặp
          </h2>
          <ul className={s.luoiLuuY}>
            {ndGp.luuY.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ) : null}
          </MoRong>
        </div>
        </KhoiBoc>
      ) : null}
      {/* Trang hãng 27/11: dòng "Phân phối chính hãng" đã ở đầu trang — khối cuối chỉ hiện khi có chi tiết giấy đã xác minh. */}
      {coPhanPhoiHang && (coGiay || !laHang) ? (
        <section className={s.phanPhoi} aria-labelledby="phan-phoi">
          <div>
            <h2 id="phan-phoi" style={{ margin: 0, fontSize: "var(--step-lead)" }}>
              {thX?.huyHieu?.trim() || "Phân phối chính hãng"} {th!.ten}
            </h2>
            {coGiay ? (
            <p style={{ margin: "8px 0 0" }}>
              {[th!.hoSoPhanPhoi?.donViCap && `Cấp bởi ${th!.hoSoPhanPhoi.donViCap}`, th!.hoSoPhanPhoi?.phamVi, th!.hoSoPhanPhoi?.hieuLucDen && `hiệu lực đến ${ngayVN(th!.hoSoPhanPhoi.hieuLucDen)}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
            ) : null}
            {coGiay && th!.hoSoPhanPhoi?.anhGiay?.length ? (
              <div className={s.giayHang}>
                {th!.hoSoPhanPhoi.anhGiay
                  .filter((a) => a?.url)
                  .map((a) => (
                    <img key={a.url!} src={a.url!.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "")} alt={a.alt || `Giấy chứng nhận phân phối ${th!.ten}`} loading="lazy" />
                  ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      {dKg ? null : bao(<KhoiDuAnDung spIds={spIds} tieuDe={laHang ? `Dự án dùng ${n.ten}` : laGiaiPhap ? "Dự án SKV đã làm" : "Dự án tiêu biểu"} />)}
      {laGiaiPhap ? (
        <KhoiBoc bat={laKg}>
          <KhoiHangTrongNhom sp={spGon} tenNhom={n.ten} tieuDe="Thương hiệu phù hợp" />
        </KhoiBoc>
      ) : null}
      {laGiaiPhap ? (
        <KhoiBoc bat={laKg}>
          <KhoiQuyTrinh />
        </KhoiBoc>
      ) : null}
      {dKg ? null : bao(<KhoiBaiLienQuan spIds={spIds} id="bai-lien-quan-nhom" tieuDe={laHang ? `Tin và bài viết về ${n.ten}` : `Bài viết về ${thuongDau(n.ten)}`} />)}
      {laHang && th ? <KhoiTaiLieuHang hangId={Number(th.id)} tenHang={n.ten} /> : null}
      <KhoiBoc bat={laKg}>
        {bao(<KhoiHoiDap ds={[...(n0.hoiDap ?? []), ...(th?.hoiDap ?? [])]} />)}
      </KhoiBoc>
      {/* Khối cuối của mẫu g2-nhom-san-pham (lh-gon): đặt sau cùng ở trang danh mục sản phẩm. */}
      {moi ? <CotDanhMuc ten={n.ten} slug={n.slug} baoGia={`/bao-gia/?nguon=${encodeURIComponent(n.slug)}`} /> : null}
    </>
  );
  return laKg ? <KhungHub>{than}</KhungHub> : <main data-g2="nhom-sp" className={moi ? undefined : `container ${mauSwitcher ? v.trang : ""}`}>
      <HienDanG2 />
      {than}
    </main>;
}
