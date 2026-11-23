import { JsonLd } from "@/components/JsonLd";
import { cauHoiCongKhai, type CauHoi } from "@/fields/xacMinh";
import { HANG_MUC_THUONG_HIEU, thuTuHang } from "@/lib/hangChinhThuc";
import { docLienHe } from "@/lib/lienHe";
import {
  ANH_GIAN_HANG,
  CONG_TY,
  HOI_DAP_TINH,
  type CauHoiTinh,
} from "@/lib/noi-dung-ve-skv";

import { layPayload } from "../chung";
import { KetThuc, MoDau } from "./chung";
import v from "./ve-skv.module.css";

/**
 * /faq/ (23/11). Trang WordPress cũ chỉ chép lại trang giới thiệu, `hoiDap` trong CMS còn trống → câu hỏi dựng từ thông
 * tin đã có căn cứ (src/lib/noi-dung-ve-skv.ts + global lien-he + danh sách hãng). Câu hỏi đã xác minh trong CMS (nếu có)
 * hiện thêm ở nhóm "Câu hỏi khác". Accordion bằng <details> (đọc được khi tắt JavaScript).
 */
export async function TrangHoiDap({ doc }: { doc: Record<string, unknown> }) {
  const payload = await layPayload();
  const [lh, hR] = await Promise.all([
    docLienHe(),
    payload.find({
      collection: "thuong-hieu",
      where: { slug: { in: [...HANG_MUC_THUONG_HIEU, "boe"] } },
      limit: 0,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      select: { ten: true, slug: true },
    }),
  ]);
  const hang = (hR.docs as unknown as { ten: string; slug: string }[])
    .filter((h) => thuTuHang(h.slug) >= 0)
    .sort((a, b) => thuTuHang(a.slug) - thuTuHang(b.slug))
    .map((h) => h.ten);

  // Ghép các câu cần dữ liệu sống (hãng, liên hệ).
  const dien = (c: CauHoiTinh): CauHoiTinh => {
    if (c.dap) return c;
    if (c.hoi.includes("hãng nào"))
      return {
        ...c,
        dap: `SKV cung cấp thiết bị của ${hang.length} thương hiệu: ${hang.join(", ")}.`,
      };
    if (c.hoi.includes("báo giá"))
      return {
        ...c,
        dap: `Gửi yêu cầu ở trang Nhận báo giá, gọi hotline ${lh.hotline}${lh.dienThoai ? ` hoặc ${lh.dienThoai}` : ""}, hoặc nhắn Zalo. Kỹ thuật SKV khảo sát nhu cầu rồi báo giá.`,
      };
    if (c.hoi.includes("Văn phòng"))
      return {
        ...c,
        dap:
          [
            lh.truSo ? `Trụ sở: ${lh.truSo}.` : "",
            lh.vanPhong ? `Văn phòng: ${lh.vanPhong}.` : "",
          ]
            .filter(Boolean)
            .join(" ") || `Liên hệ hotline ${lh.hotline}.`,
      };
    if (c.hoi.includes("pháp lý"))
      return {
        ...c,
        dap: `${lh.congTy || CONG_TY.tenDayDu}, thành lập năm ${CONG_TY.namThanhLap}. Mã số thuế ${lh.mst || "0108234451"}, cấp ngày ${CONG_TY.ngayCapMst} tại ${CONG_TY.noiCapMst}.`,
      };
    return c;
  };
  const nhom = HOI_DAP_TINH.map((g) => ({
    ...g,
    cau: g.cau.map(dien).filter((c) => c.dap),
  }));
  const them = cauHoiCongKhai((doc as { hoiDap?: CauHoi[] | null }).hoiDap);
  if (them.length)
    nhom.push({
      nhom: "Câu hỏi khác",
      id: "khac",
      cau: them.map((c) => ({ hoi: c.hoi, dap: c.dap })),
    });
  const tatCa = nhom.flatMap((g) => g.cau);

  return (
    <main className={`container ${v.trang}`}>
      <JsonLd
        nodes={[
          {
            "@type": "FAQPage",
            mainEntity: tatCa.map((c) => ({
              "@type": "Question",
              name: c.hoi,
              acceptedAnswer: { "@type": "Answer", text: c.dap },
            })),
          },
        ]}
      />
      <MoDau
        viTri={[
          { nhan: "Tài nguyên", href: "/tai-nguyen/" },
          { nhan: "Hỏi đáp" },
        ]}
        tieuDe="Hỏi đáp"
        dan="Câu trả lời ngắn về sản phẩm, báo giá, tài liệu và công ty. Chưa thấy câu bạn cần? Gọi hoặc nhắn Zalo cho SKV."
        anh={ANH_GIAN_HANG}
        chuThich="Gian hàng SKV Lighting tại triển lãm"
      />
      <div className={v.hoiDap}>
        <nav className={v.hoiDapMuc} aria-label="Nhóm câu hỏi">
          <ul>
            {nhom.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`}>{g.nhom}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className={v.hoiDapDs}>
          {nhom.map((g) => (
            <section
              key={g.id}
              id={g.id}
              aria-labelledby={`${g.id}-td`}
              className={v.hoiDapNhom}
            >
              <h2 id={`${g.id}-td`} className={v.h2Nho}>
                {g.nhom}
              </h2>
              {g.cau.map((c, i) => (
                <details
                  key={c.hoi}
                  className={v.cau}
                  open={g === nhom[0] && i === 0}
                >
                  <summary>
                    <span>{c.hoi}</span>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                  </summary>
                  <div className={v.dap}>
                    <p>{c.dap}</p>
                    {c.lienKet?.length ? (
                      <ul className={v.dapLk}>
                        {c.lienKet.map((l) => (
                          <li key={l.href}>
                            <a href={l.href}>{l.nhan}</a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </details>
              ))}
            </section>
          ))}
        </div>
      </div>
      <KetThuc
        tieuDe="Còn câu hỏi khác?"
        van="Gọi hotline hoặc nhắn Zalo cho SKV. Cần báo giá thì gửi yêu cầu kèm nhu cầu của bạn."
        chinh={{ nhan: "Nhận báo giá", href: "/bao-gia/?nguon=faq" }}
        phu={{ nhan: "Trang liên hệ", href: "/lien-he/" }}
      />
    </main>
  );
}
