"use client";

import { useEffect, useState } from "react";

/**
 * Hiện khi cuộn cho trang mẫu (họp 03/12): IntersectionObserver gắn `data-da-hien` cho từng phần tử con của
 * `[data-hien-khi-cuon]` khi nó vào màn hình — mỗi phần tử chạy một lần, CSS lo chuyển động (opacity + dịch lên).
 * Trạng thái ẩn chỉ áp khi <html> có lớp `co-hieu-ung` (script đã chạy, máy không bật giảm chuyển động), nên không JS thì
 * nội dung luôn hiện đủ. Không dùng animation-timeline: view() vì hiệu ứng gắn với vị trí cuộn để phần tử ở mép dưới màn
 * hình đứng mờ dở khi khách dừng cuộn (đúng lỗi "chữ mờ" đang thấy) và chạy ngược khi cuộn lên.
 */
export function HieuUngMau() {
  const [lan, setLan] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const goc = document.documentElement;
    goc.classList.add("co-hieu-ung");
    const ds = [...document.querySelectorAll<HTMLElement>("[data-hien-khi-cuon] > *")];
    ds.forEach((el) => el.removeAttribute("data-da-hien"));
    const io = new IntersectionObserver(
      (muc) => {
        // Phần tử cùng vào màn hình trong một lượt: trễ lần lượt 60 ms.
        muc.filter((e) => e.isIntersecting).forEach((e, i) => {
          const el = e.target as HTMLElement;
          el.style.transitionDelay = `${i * 60}ms`;
          el.setAttribute("data-da-hien", "");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    // Khung hình sau: để trình duyệt vẽ trạng thái ẩn trước, chuyển động mới chạy khi "Chạy lại".
    const id = requestAnimationFrame(() => ds.forEach((el) => io.observe(el)));
    return () => {
      cancelAnimationFrame(id);
      io.disconnect();
    };
  }, [lan]);
  return (
    <p>
      <button type="button" className="nut-chay-lai" onClick={() => setLan((x) => x + 1)}>
        Chạy lại hiệu ứng
      </button>
    </p>
  );
}
