import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 23/11 (thiết kế lại /san-pham/): 30 sản phẩm Vật tư tiêu hao có nhóm chính là chính nhóm lớn "Vật tư tiêu hao" dù thuộc
 * đúng một nhóm con (Dung dịch tạo khói, Dung dịch tạo tuyết…), nên các nhóm con đếm ra 0 và không hiện trên trang danh
 * mục, menu. Sườn: nhóm chính là hub cụ thể nhất. Quy tắc chung: sản phẩm có nhóm chính là nhóm lớn (cấp 1, loại thiết bị,
 * có nhóm con) và thuộc ĐÚNG MỘT nhóm con loại thiết bị của nhóm đó → nhóm chính chuyển xuống nhóm con ấy. Chạy lại an toàn.
 */
type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : x == null ? null : Number(x));

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const nhomR = await payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, req, select: { cha: true, loaiNhom: true } });
  const nhom = (nhomR.docs as unknown as { id: number; cha?: Ref; loaiNhom?: string }[]).map((n) => ({ id: Number(n.id), cha: idCua(n.cha), loai: n.loaiNhom ?? "loai-thiet-bi" }));
  const lonCoCon = new Set(nhom.filter((n) => n.cha === null && n.loai === "loai-thiet-bi" && nhom.some((c) => c.cha === n.id)).map((n) => n.id));
  const chaCua = new Map(nhom.map((n) => [n.id, n]));
  const spR = await payload.find({
    collection: "san-pham",
    where: { and: [{ _status: { equals: "published" } }, { nhomChinh: { in: [...lonCoCon] } }] },
    limit: 0,
    pagination: false,
    depth: 0,
    req,
    overrideAccess: true,
    select: { nhomChinh: true, nhom: true },
  });
  let n = 0;
  for (const sp of spR.docs as unknown as { id: number; nhomChinh?: Ref; nhom?: Ref[] }[]) {
    const lon = idCua(sp.nhomChinh);
    const con = (sp.nhom ?? []).map(idCua).filter((x): x is number => x !== null && chaCua.get(x)?.cha === lon && chaCua.get(x)?.loai === "loai-thiet-bi");
    if (con.length !== 1) continue;
    await payload.update({ collection: "san-pham", id: sp.id, data: { nhomChinh: con[0], _status: "published" } as never, depth: 0, req, context: { nhapWordPress: true } });
    n++;
  }
  payload.logger.info(`nhom_chinh_vat_tu: ${n} sản phẩm chuyển nhóm chính xuống nhóm con`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: quay lui bằng bản sao lưu CSDL.
}
