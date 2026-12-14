"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type KhongGianMuc = { loai: string; ten: string; anh: string; href: string; so: number; w: number; h: number };

/** Video của ô Phòng họp (mẫu: ảnh đứng + video chạy khi đang chọn và nằm trong màn). Ảnh đứng là ảnh của chính ô. */
const VIDEO: Record<string, string> = { "phong-hop": "/trang-chu/g2/hero/phong-hop-lap.mp4" };

const Mui = () => (
  <svg className="mui" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

/**
 * Khối "Bạn cần màn LED cho không gian nào?" — markup, class và hành vi đúng mẫu GUDRIX 2 (gudrix-2.html .khong-gian: .than > .ds-kg + .anh-kg
 * > .kg-khung + .duoi-anh). Rê chuột / Tab tới dòng nào thì ảnh, tên và nút bên phải đổi theo; tên và nút nằm ngay dưới ảnh đang hiện
 * (--cao đo từ ảnh đó). Màn cảm ứng: chạm lần đầu để xem ảnh, chạm lại dòng đang chọn thì mở trang. Không JS: mọi dòng vẫn là liên kết.
 */
export function KhongGianChon({ ds }: { ds: KhongGianMuc[] }) {
  const [i, setI] = useState(0);
  const hop = useRef<HTMLElement>(null);
  const khung = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const trongMan = useRef(false);
  // Ghi lúc chạm xuống (trước khi focus đổi dòng): dòng này đã đang chọn chưa. null = chuột.
  const daChon = useRef<boolean | null>(null);
  const dang = ds[i];

  // Video phòng họp: chỉ tải và chạy khi đang chọn và nằm trong màn; tắt chuyển động thì giữ ảnh đứng.
  const choi = () => {
    const v = vid.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (v.classList.contains("dang") && trongMan.current) {
      if (!v.src) v.src = v.dataset.src ?? "";
      v.play().catch(() => {});
    } else v.pause();
  };

  // Tên và nút theo ngay dưới ảnh đang hiện: đo chiều cao ảnh đó (ảnh có sẵn width/height nên đo được cả khi chưa tải).
  const datCao = () => {
    const d = khung.current?.querySelector<HTMLElement>(":scope > .dang");
    if (d && hop.current) hop.current.style.setProperty("--cao", d.offsetHeight + "px");
  };
  useLayoutEffect(() => {
    hop.current?.classList.add("theo-anh");
  }, []);
  useLayoutEffect(datCao);
  useEffect(() => {
    const k = khung.current;
    if (!k) return;
    addEventListener("resize", datCao);
    const anh = [...k.querySelectorAll("img")];
    anh.forEach((a) => a.addEventListener("load", datCao));
    const io = new IntersectionObserver(
      ([e]) => {
        trongMan.current = e.isIntersecting;
        choi();
      },
      { threshold: 0.25 },
    );
    if (vid.current) io.observe(k);
    return () => {
      removeEventListener("resize", datCao);
      anh.forEach((a) => a.removeEventListener("load", datCao));
      io.disconnect();
    };
  }, []);

  useEffect(choi, [i]);
  // Astra M02 (14/12): vạch cam trượt tới mục đang chọn (máy tính); điện thoại dùng viền ô (CSS).
  const dsRef = useRef<HTMLElement>(null);
  const vach = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const ve = () => {
      const a = dsRef.current?.querySelectorAll("a")[i];
      const v = vach.current;
      if (!a || !v) return;
      v.style.height = a.offsetHeight + "px";
      v.style.transform = `translateY(${a.offsetTop}px)`;
    };
    ve();
    addEventListener("resize", ve);
    return () => removeEventListener("resize", ve);
  }, [i]);
  const nut = dang.href.startsWith("/cong-trinh") ? "Xem dự án" : "Xem giải pháp";
  return (
    <div className="than">
      <nav ref={dsRef} className="ds-kg" aria-label="Không gian" data-hien="">
        <span ref={vach} className="vach-kg" aria-hidden="true" />
        {ds.map((k, idx) => (
          <a
            key={k.loai}
            className={idx === i ? "dang" : undefined}
            data-k={idx}
            href={k.href}
            onMouseEnter={() => setI(idx)}
            onFocus={() => setI(idx)}
            onPointerDown={(e) => {
              daChon.current = e.pointerType === "mouse" ? null : idx === i;
            }}
            onClick={(e) => {
              if (daChon.current === false) {
                e.preventDefault();
                setI(idx);
                const el = hop.current;
                if (el) {
                  const r = el.getBoundingClientRect();
                  if (r.top < 70 || r.bottom > innerHeight) el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                }
              }
              daChon.current = null;
            }}
          >
            {k.ten}
            <Mui />
          </a>
        ))}
      </nav>
      <figure ref={hop} className="anh-kg" data-hien="" style={{ "--i": 1 } as React.CSSProperties}>
        <div ref={khung} className="kg-khung">
          {ds.map((k, idx) =>
            VIDEO[k.loai] ? (
              <video key={k.loai} ref={vid} className={idx === i ? "dang" : undefined} data-k={idx} muted loop playsInline preload="none" poster={k.anh} data-src={VIDEO[k.loai]} aria-hidden="true" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/
              <img key={k.loai} className={idx === i ? "dang" : undefined} data-k={idx} src={k.anh} width={k.w} height={k.h} alt="" loading="lazy" decoding="async" />
            ),
          )}
        </div>
        <figcaption className="duoi-anh">
          <div>
            <h3 id="kg-ten">{dang.ten}</h3>
          </div>
          <a className="nut-vien" id="kg-lien" href={dang.href}>
            <span id="kg-nut">{nut}</span> <Mui />
          </a>
        </figcaption>
      </figure>
    </div>
  );
}
