/** Route THỬ cho cổng kỹ thuật T009 — T052 thay bằng bản đầy đủ theo contracts/bao-gia-api.md. */
export async function POST(request: Request) {
  const loai = request.headers.get("content-type") ?? "";
  const nhan = loai.includes("application/json") ? await request.json().catch(() => null) : null;
  return Response.json({ ok: true, thu: true, nhanDuoc: nhan !== null });
}
