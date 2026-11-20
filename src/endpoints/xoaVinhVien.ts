import type { Endpoint } from "payload";

import { LoiXoa, xoaVinhVien } from "../lib/xoaVinhVien";

/** POST /api/xoa-vinh-vien { bo, id, xacNhan } — T073 (quy tắc ở src/lib/xoaVinhVien.ts). */
export const diemXoaVinhVien: Endpoint = {
  path: "/xoa-vinh-vien",
  method: "post",
  handler: async (req) => {
    let body: { bo?: unknown; id?: unknown; xacNhan?: unknown } = {};
    try {
      body = (await req.json?.()) ?? {};
    } catch {
      return Response.json({ ok: false, loi: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
    }
    const id = typeof body.id === "number" || (typeof body.id === "string" && /^\d+$/.test(body.id)) ? Number(body.id) : null;
    if (typeof body.bo !== "string" || id === null || typeof body.xacNhan !== "string")
      return Response.json({ ok: false, loi: "Thiếu loại nội dung, mã hoặc chữ xác nhận." }, { status: 400 });
    try {
      await xoaVinhVien(req, body.bo, id, body.xacNhan);
      return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      if (e instanceof LoiXoa) return Response.json({ ok: false, loi: e.message }, { status: e.ma });
      throw e;
    }
  },
};
