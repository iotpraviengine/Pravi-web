import { parse, type HTMLElement as NutHtml } from "node-html-parser";

import { lamSachHtml } from "@/lib/lamSachHtml";
import { docLienHe } from "@/lib/lienHe";
import { TAI_VE } from "@/lib/noi-dung-ve-skv";

import { BoLoc } from "./BoLoc";
import { KetThuc, MoDau } from "./chung";
import { OKetQuaRong } from "./OKetQuaRong";
import v from "./ve-skv.module.css";

/**
 * Ba trang tải dữ liệu (/tai-du-lieu-phu-kien-man-led/, /tai-du-lieu-den-san-khau/, /tai-thiet-bi-hieu-ung/, 23/11).
 * Danh sách vẫn đọc từ `noiDung` WordPress trong CMS (đã làm sạch): mỗi h3 + danh sách liên kết là một sản phẩm, tiêu đề
 * không có danh sách theo sau là nhóm. Dựng lại thành các hàng có nút tải rõ ràng; mọi liên kết giữ nguyên href.
 */
type Lk = {
  href: string;
  nhan: string;
  loai: "tep" | "trang" | "ngoai";
  duoi: string | null;
};
type Sp = { ten: string; lk: Lk[] };
type Nhom = { ten: string | null; sp: Sp[] };

const chu = (n: NutHtml) =>
  n.textContent.replace(/ /g, " ").replace(/\s+/g, " ").trim();
const SUA_NHAN: [RegExp, string][] = [
  [/^thống số/i, "Thông số"],
  [/hình ảnh\s*\/\s*video/i, "Hình ảnh, video"],
];

function lkCua(a: NutHtml): Lk | null {
  const href = a.getAttribute("href")?.trim();
  if (!href) return null;
  let nhan = chu(a) || "Tải về";
  for (const [re, thay] of SUA_NHAN) nhan = nhan.replace(re, thay);
  const loai: Lk["loai"] =
    /^\/wp-content\/uploads\//.test(href) || /\.pdf($|\?)/i.test(href)
      ? "tep"
      : href.startsWith("/")
        ? "trang"
        : "ngoai";
  const duoi =
    loai === "tep"
      ? (href
          .split(/[?#]/)[0]
          .match(/\.([a-z0-9]{2,4})$/i)?.[1]
          .toUpperCase() ?? null)
      : null;
  return { href, nhan, loai, duoi };
}

export function phanTich(html: string): {
  tieuDe: string | null;
  dan: string | null;
  nhom: Nhom[];
} {
  const goc = parse(html);
  let tieuDe: string | null = null;
  let dan: string | null = null;
  const nhom: Nhom[] = [{ ten: null, sp: [] }];
  const nuts = goc.childNodes.filter((n): n is NutHtml => n.nodeType === 1);
  for (let i = 0; i < nuts.length; i++) {
    const n = nuts[i];
    const the = n.tagName?.toLowerCase();
    if (the === "h1") {
      tieuDe ??= chu(n);
      continue;
    }
    if (the === "p" && !nhom.some((g) => g.sp.length) && !dan) {
      dan = chu(n) || null;
      continue;
    }
    if (the === "h2" || the === "h3" || the === "h4") {
      const ke = nuts[i + 1];
      const coDs = ke && ["ul", "ol"].includes(ke.tagName?.toLowerCase());
      const ten = chu(n);
      if (!ten) continue;
      if (coDs) {
        const lk = ke
          .querySelectorAll("a")
          .map(lkCua)
          .filter((x): x is Lk => Boolean(x));
        nhom[nhom.length - 1].sp.push({ ten, lk });
        i++;
      } else nhom.push({ ten, sp: [] });
      continue;
    }
    if (the === "ul" || the === "ol") {
      // Danh sách không có tiêu đề ngay trước: gắn vào sản phẩm cuối cùng của nhóm.
      const lk = n
        .querySelectorAll("a")
        .map(lkCua)
        .filter((x): x is Lk => Boolean(x));
      const g = nhom[nhom.length - 1];
      if (g.sp.length) g.sp[g.sp.length - 1].lk.push(...lk);
      else if (lk.length) g.sp.push({ ten: g.ten ?? "Tài liệu", lk });
    }
  }
  return { tieuDe, dan, nhom: nhom.filter((g) => g.sp.length) };
}

const TEN_NGAN: Record<string, string> = {
  "tai-du-lieu-phu-kien-man-led": "Màn hình LED và phụ kiện",
  "tai-du-lieu-den-san-khau": "Đèn sân khấu",
  "tai-thiet-bi-hieu-ung": "Thiết bị hiệu ứng",
};

export async function TrangDuLieuTai({
  doc,
}: {
  doc: Record<string, unknown>;
}) {
  const t = doc as unknown as {
    tieuDe: string;
    slug: string;
    noiDung?: string | null;
  };
  const lh = await docLienHe();
  const { tieuDe, dan, nhom } = phanTich(
    t.noiDung ? lamSachHtml(t.noiDung).html : "",
  );
  const soSp = nhom.reduce((s, g) => s + g.sp.length, 0);
  const ten = tieuDe || t.tieuDe;
  const nhomTai = TAI_VE.muc.find((m) => m.href === `/${t.slug}/`);
  return (
    <main className={`container ${v.trang}`}>
      <article>
        <MoDau
          viTri={[
            { nhan: "Tài nguyên", href: "/tai-nguyen/" },
            { nhan: "Tải dữ liệu", href: "/download-3/" },
            { nhan: TEN_NGAN[t.slug] ?? t.tieuDe },
          ]}
          tieuDe={ten}
          dan={
            dan ??
            `Thông số kỹ thuật, bài viết sản phẩm, hình ảnh và video của ${soSp} sản phẩm SKV cung cấp.`
          }
          anh={
            nhomTai ? { src: nhomTai.anh, w: 800, h: 800, alt: "" } : undefined
          }
          vuong
        />
        <div className={v.thanhLoc}>
          <BoLoc
            dich="ds-tai"
            nhan="Tìm sản phẩm"
            goiY="Tìm theo tên hoặc mã (ví dụ: 450, 1500W)"
            donVi="sản phẩm"
          />
        </div>
        <div id="ds-tai" className={v.dsTai}>
          {nhom.map((g, gi) => (
            <section
              key={`${g.ten}-${gi}`}
              className={v.nhomDs}
              data-nhom
              aria-labelledby={`nhom-${gi}`}
            >
              <h2 id={`nhom-${gi}`} className={v.h2Nho}>
                {g.ten ?? "Sản phẩm"}
              </h2>
              <ul className={v.hangTai}>
                {g.sp.map((sp, si) => (
                  <li
                    key={`${sp.ten}-${si}`}
                    data-muc
                    data-tu={`${sp.ten} ${g.ten ?? ""}`}
                  >
                    <h3 className={v.hangTaiTen}>{sp.ten}</h3>
                    <ul className={v.nutTai}>
                      {sp.lk.map((l) => (
                        <li key={l.href + l.nhan}>
                          <a
                            href={l.href}
                            className={l.loai === "tep" ? v.nutTep : v.nutLk}
                            {...(l.loai === "ngoai"
                              ? { target: "_blank", rel: "noopener" }
                              : {})}
                          >
                            {l.loai === "tep" ? (
                              <svg viewBox="0 0 16 16" aria-hidden="true">
                                <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
                              </svg>
                            ) : null}
                            {l.nhan}
                            {l.duoi ? (
                              <span className={v.dinhDang}>{l.duoi}</span>
                            ) : null}
                            {l.loai === "ngoai" ? (
                              <span className="sr-only"> (mở trang ngoài)</span>
                            ) : null}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <OKetQuaRong tel={lh.tel} hotline={lh.hotline} loai="sản phẩm" />
        </div>
      </article>
      <KetThuc
        tieuDe="Cần tư vấn chọn thiết bị?"
        van="Gửi nhu cầu cho SKV: kỹ thuật tư vấn cấu hình, gửi tài liệu và báo giá."
        chinh={{ nhan: "Nhận báo giá", href: `/bao-gia/?nguon=${t.slug}` }}
        phu={{ nhan: "Thư viện tài liệu PDF", href: "/tai-nguyen/#thu-vien" }}
      />
    </main>
  );
}
