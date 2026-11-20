import { JsonLd } from "@/components/JsonLd";
import { cauHoiCongKhai, type CauHoi } from "@/fields/xacMinh";

import s from "./mau-trang.module.css";

/**
 * Khối Hỏi đáp (T111, sườn: "Trang nội dung có phần Hỏi đáp"): chỉ câu đã xác minh; không có câu nào thì ẩn cả khối.
 * FAQPage chỉ xuất cho đúng các câu đang hiện (Google đã bỏ kết quả nổi bật cho FAQ — giá trị chính là câu trả lời trên
 * trang). Dùng <details> để đọc được khi tắt JavaScript; nội dung có sẵn trong HTML.
 */
export function KhoiHoiDap({ ds, tieuDe = "Hỏi đáp" }: { ds: CauHoi[] | null | undefined; tieuDe?: string }) {
  const cau = cauHoiCongKhai(ds);
  if (!cau.length) return null;
  return (
    <section className={s.khoi} aria-labelledby="hoi-dap">
      <JsonLd
        nodes={[
          {
            "@type": "FAQPage",
            mainEntity: cau.map((c) => ({ "@type": "Question", name: c.hoi, acceptedAnswer: { "@type": "Answer", text: c.dap } })),
          },
        ]}
      />
      <h2 id="hoi-dap">{tieuDe}</h2>
      <div className={s.hoiDap}>
        {cau.map((c, i) => (
          <details key={c.id ?? i} open={i === 0}>
            <summary>{c.hoi}</summary>
            <p>{c.dap}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
