/**
 * Tác vụ nền trong tiến trình máy chủ Next (T053): quét gửi lại email báo giá mỗi phút.
 * Chọn chạy ở đây thay vì Payload jobs autoRun: không cần thêm bảng hàng đợi; việc nhận gửi là nguyên tử ở DB nên chạy
 * nhiều tiến trình vẫn an toàn (docs/van-hanh-vps.md). Tắt bằng `TAT_QUET_EMAIL=1`; đổi nhịp bằng `NHIP_QUET_EMAIL_MS`.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.TAT_QUET_EMAIL === "1") return;
  const dat = Number(process.env.NHIP_QUET_EMAIL_MS ?? 60_000);
  const nhip = Number.isFinite(dat) && dat >= 5_000 && dat <= 3_600_000 ? dat : 60_000; // giá trị sai → 1 phút (Codex P4-07)
  let dangChay = false;
  const chay = async () => {
    if (dangChay) return;
    dangChay = true;
    try {
      const [{ default: config }, { getPayload }, { quetGuiLai }] = await Promise.all([import("@payload-config"), import("payload"), import("./jobs/guiLaiEmail")]);
      const kq = await quetGuiLai(await getPayload({ config }));
      if (kq.daGui || kq.loi) console.log(`[quet-email] đã gửi ${kq.daGui}, lỗi ${kq.loi}`);
    } catch (e) {
      console.error("[quet-email]", (e as Error).message);
    } finally {
      dangChay = false;
    }
  };
  setInterval(chay, nhip).unref?.();
}
