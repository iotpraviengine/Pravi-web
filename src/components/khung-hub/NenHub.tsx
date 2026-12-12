"use client";

import { useEffect, useRef, useState } from "react";

import k from "./khung-hub.module.css";

/**
 * Lớp nền xuyên suốt — hướng "A · Mạch kẻ" sau tinh chỉnh (Mạnh duyệt 12/12; mẫu Thiết kế web SKV/mau-3-phong-cach/.scratch/
 * mau-bkg-tham-khao/mau.html, ?nen=mach): nền be liền một mặt chạy suốt sau menu, banner, thẻ; thẻ là viên gạch, khe đều là
 * mạch. Chỉ thêm mạch ngang rất nhạt ở các chỗ chuyển giữa hai phần (`[data-hub]`), trừ chỗ ngay sau phần đầu (banner),
 * dài đúng bằng lưới thẻ (mép trái → mép phải khung nội dung). Không nét đứt, không dấu +, không đường cong, không chuyển động.
 * Điện thoại nhạt hơn một nấc. Tính lại khi khung đổi cỡ hoặc nội dung đổi (lọc, đổi trang, ảnh tải xong).
 */
export function NenHub() {
  const ref = useRef<SVGSVGElement>(null);
  const [ve, datVe] = useState<{ w: number; h: number; mau: string; ds: { x1: number; x2: number; y: number }[] }>({ w: 0, h: 0, mau: "", ds: [] });

  useEffect(() => {
    const svg = ref.current;
    const vung = svg?.parentElement;
    const trong = vung?.querySelector<HTMLElement>("[data-khung-hub]");
    if (!svg || !vung || !trong) return;
    let hen = 0;

    const tinh = () => {
      const W = vung.clientWidth;
      const H = vung.offsetHeight;
      const goc = vung.getBoundingClientRect();
      const g = trong.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(trong).paddingLeft) || 0;
      const x1 = g.left - goc.left + pad;
      const x2 = g.right - goc.left - pad;
      const hang = Array.from(trong.querySelectorAll<HTMLElement>(":scope > [data-hub]"))
        .filter((e) => e.offsetHeight > 0)
        .map((e) => {
          const r = e.getBoundingClientRect();
          return { t: r.top - goc.top, b: r.bottom - goc.top };
        });
      const khe = hang.slice(0, -1).map((r, i) => (r.b + hang[i + 1].t) / 2);
      datVe({
        w: W,
        h: H,
        mau: W <= 640 ? "rgba(110,90,60,.12)" : "rgba(110,90,60,.16)",
        ds: khe.slice(1).map((y) => ({ x1, x2, y: Math.round(y) + 0.5 })),
      });
    };
    const henTinh = () => {
      cancelAnimationFrame(hen);
      hen = requestAnimationFrame(tinh);
    };
    const ro = new ResizeObserver(henTinh);
    ro.observe(vung);
    ro.observe(trong);
    const mo = new MutationObserver(henTinh);
    mo.observe(trong, { childList: true, subtree: true });
    tinh();
    return () => {
      cancelAnimationFrame(hen);
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  return (
    <svg
      ref={ref}
      className={k.nen}
      aria-hidden="true"
      focusable="false"
      width={ve.w || undefined}
      height={ve.h || undefined}
      viewBox={ve.w ? `0 0 ${ve.w} ${ve.h}` : undefined}
      style={ve.h ? { height: ve.h } : undefined}
    >
      {ve.ds.map((d, i) => (
        <line key={i} x1={d.x1} y1={d.y} x2={d.x2} y2={d.y} stroke={ve.mau} strokeWidth={1} />
      ))}
    </svg>
  );
}
