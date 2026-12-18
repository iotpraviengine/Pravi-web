import type { Metadata } from "next";
import Link from "next/link";

import { chuCau } from "@/lib/chuCau";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docDieuHuong } from "@/lib/dieuHuong";
import { docSoDoCache, DUONG_CHINH_SACH, type Lk } from "@/lib/soDo";
import { siteUrl } from "@/lib/site";

import s from "./so-do-trang.module.css";

export const metadata: Metadata = {
  title: "Sơ đồ trang",
  description: "Sơ đồ trang SKV Lighting: toàn bộ sản phẩm theo nhóm, thương hiệu, giải pháp, dự án, tin tức, tài nguyên và chính sách.",
  alternates: { canonical: `${siteUrl}/so-do-trang/` },
  other: { "skv:id": "tuyen-co-dinh:so-do-trang" },
};

/**
 * Sơ đồ trang cho người đọc — nâng cấp 23/11: tra cứu được MỌI nội dung công khai (cách tổ chức có chiều sâu như sơ đồ
 * mi.com, giao diện SKV). Dữ liệu: src/lib/soDo.ts (cùng nguồn /sitemap.xml), sản phẩm theo nhóm → danh mục → sản phẩm,
 * mỗi sản phẩm một lần theo nhóm chính. Đọc mỗi lần gọi nên xuất bản/gỡ nội dung là sơ đồ đổi theo.
 */
const laDichVu = (h: string) => /^\/(dich-vu|lap-dat-|sua-chua-|cho-thue-)/.test(h);
const laGioiThieu = (h: string) => /^\/(ve-skv-lighting|doi-ngu)/.test(h);
const laTaiNguyen = (h: string) => /^\/(download|video|faq|tai-)/.test(h);

function DsLk({ ds, nho = false }: { ds: Lk[]; nho?: boolean }) {
  return (
    <ul className={nho ? s.dsNho : s.ds}>
      {ds.map((x) => (
        <li key={x.href}>
          <a href={x.href}>{x.ten}</a>
        </li>
      ))}
    </ul>
  );
}

export default async function SoDoTrang() {
  const [sd, dh] = await Promise.all([docSoDoCache(), docDieuHuong()]);
  const chinhSach = sd.trang.filter((t) => DUONG_CHINH_SACH.has(t.href) || dh.chanTrang.some((c) => c.href === t.href));
  const gioiThieu = sd.trang.filter((t) => laGioiThieu(t.href));
  const dichVu = sd.trang.filter((t) => laDichVu(t.href));
  const taiNguyen = sd.trang.filter((t) => laTaiNguyen(t.href));
  const daXep = new Set([...chinhSach, ...gioiThieu, ...dichVu, ...taiNguyen].map((t) => t.href));
  const trangKhac = sd.trang.filter((t) => !daXep.has(t.href));
  const cmGp = sd.chuyenMuc.filter((c) => c.slug === "giai-phap");
  const cmDa = sd.chuyenMuc.filter((c) => c.slug === "du-an-thi-cong");
  const cmTin = sd.chuyenMuc.filter((c) => !cmGp.includes(c) && !cmDa.includes(c));
  const soBai = (ds: { bai: Lk[] }[]) => ds.reduce((t, c) => t + c.bai.length, 0);

  const chinh: Lk[] = [
    { ten: "Trang chủ", href: "/" },
    { ten: "Sản phẩm", href: "/san-pham/" },
    ...trangKhac.filter((t) => t.href === "/thuong-hieu/"),
    { ten: "Dự án", href: "/cong-trinh/" },
    { ten: "Tin tức", href: "/tin-tuc/" },
    { ten: "Tài nguyên", href: "/tai-nguyen/" },
    { ten: "Liên hệ", href: "/lien-he/" },
  ];
  const khac = trangKhac.filter((t) => t.href !== "/thuong-hieu/");
  const phan = [
    { id: "trang-chinh", ten: "Trang chính", so: chinh.length + gioiThieu.length + dichVu.length + khac.length },
    { id: "san-pham", ten: "Sản phẩm", so: sd.dem.sanPham },
    { id: "thuong-hieu", ten: "Thương hiệu", so: sd.hang.length },
    { id: "giai-phap", ten: "Giải pháp", so: sd.ungDung.length + soBai(cmGp) },
    { id: "du-an", ten: "Dự án", so: soBai(cmDa) },
    { id: "tin-tuc", ten: "Tin tức", so: soBai(cmTin) + sd.baiKhac.length },
    { id: "tai-nguyen", ten: "Tài nguyên, hỗ trợ", so: taiNguyen.length + 1 },
    { id: "chinh-sach", ten: "Chính sách", so: chinhSach.length },
  ];

  return (
    <main className={`container ${s.trang}`}>
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>
                Trang chủ
              </Link>
            </li>
            <li aria-current="page">Sơ đồ trang</li>
          </ol>
        </nav>
        <h1 className={s.tieuDe}>Sơ đồ trang</h1>
        <p className={s.dan}>
          Toàn bộ nội dung trên web SKV Lighting: {dinhDangSo(sd.dem.sanPham)} sản phẩm trong {dinhDangSo(sd.nhomSp.length)} nhóm thiết bị,{" "}
          {dinhDangSo(sd.hang.length)} thương hiệu, {dinhDangSo(sd.dem.baiViet)} bài viết và {dinhDangSo(sd.trang.length)} trang thông tin.
        </p>
      </div>

      <nav className={s.mucLuc} aria-label="Các phần của sơ đồ">
        <ul>
          {phan.map((p) => (
            <li key={p.id}>
              <a href={`#${p.id}`}>
                {p.ten} {p.so > 0 ? <span>{dinhDangSo(p.so)}</span> : null}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section id="trang-chinh" className={s.phan} aria-labelledby="h-trang-chinh">
        <h2 id="h-trang-chinh" className={s.tenPhan}>
          Trang chính
        </h2>
        <div className={s.luoiCot}>
          <div className={s.khoi}>
            <h3 className={s.tenKhoi}>Mục chính</h3>
            <DsLk ds={chinh} />
          </div>
          {gioiThieu.length ? (
            <div className={s.khoi}>
              <h3 className={s.tenKhoi}>Giới thiệu</h3>
              <DsLk ds={gioiThieu} />
            </div>
          ) : null}
          {dichVu.length ? (
            <div className={s.khoi}>
              <h3 className={s.tenKhoi}>Dịch vụ</h3>
              <DsLk ds={dichVu} />
            </div>
          ) : null}
          {khac.length ? (
            <div className={s.khoi}>
              <h3 className={s.tenKhoi}>Trang khác</h3>
              <DsLk ds={khac} />
            </div>
          ) : null}
        </div>
      </section>

      <section id="san-pham" className={s.phan} aria-labelledby="h-san-pham">
        <h2 id="h-san-pham" className={s.tenPhan}>
          Sản phẩm <span className={s.dem}>{dinhDangSo(sd.dem.sanPham)}</span>
        </h2>
        {sd.nhomSp.map((g) => {
          const so = g.spRieng.length + g.con.reduce((t, c) => t + c.sp.length, 0);
          if (!so) return null;
          return (
            <div key={g.href} className={s.nhomSp}>
              <h3 className={s.tenNhom}>
                <a href={g.href}>{g.ten}</a> <span className={s.dem}>{dinhDangSo(so)}</span>
              </h3>
              <div className={s.cotBao}>
                {g.con.map((c) => (
                  <div key={c.href} className={s.khoiCon}>
                    <h4 className={s.tenCon}>
                      <a href={c.href}>{chuCau(c.ten)}</a> <span className={s.dem}>{dinhDangSo(c.sp.length)}</span>
                    </h4>
                    <DsLk ds={c.sp} nho />
                  </div>
                ))}
                {g.spRieng.length ? (
                  <div className={s.khoiCon}>
                    <h4 className={s.tenCon}>
                      Khác trong nhóm <span className={s.dem}>{dinhDangSo(g.spRieng.length)}</span>
                    </h4>
                    <DsLk ds={g.spRieng} nho />
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
        {sd.spKhac.length ? (
          <div className={s.nhomSp}>
            <h3 className={s.tenNhom}>
              Sản phẩm khác <span className={s.dem}>{dinhDangSo(sd.spKhac.length)}</span>
            </h3>
            <div className={s.cotBao}>
              <DsLk ds={sd.spKhac} nho />
            </div>
          </div>
        ) : null}
      </section>

      <section id="thuong-hieu" className={s.phan} aria-labelledby="h-thuong-hieu">
        <h2 id="h-thuong-hieu" className={s.tenPhan}>
          Thương hiệu <span className={s.dem}>{dinhDangSo(sd.hang.length)}</span>
        </h2>
        <div className={s.luoiCot}>
          {sd.hang.map((h) => (
            <div key={h.href} className={s.khoi}>
              <h3 className={s.tenKhoi}>
                <a href={h.href}>{h.ten}</a>
              </h3>
              {h.dong.length ? <DsLk ds={h.dong} nho /> : null}
            </div>
          ))}
        </div>
      </section>

      <section id="giai-phap" className={s.phan} aria-labelledby="h-giai-phap">
        <h2 id="h-giai-phap" className={s.tenPhan}>
          Giải pháp
        </h2>
        <div className={s.khoiBai}>
          <h3 className={s.tenKhoi}>
            Theo không gian sử dụng <span className={s.dem}>{dinhDangSo(sd.ungDung.length)}</span>
          </h3>
          <div className={s.cotBao}>
            <DsLk ds={sd.ungDung} />
          </div>
        </div>
        {cmGp.map((c) => (
          <div key={c.href} className={s.khoiBai}>
            <h3 className={s.tenKhoi}>
              {c.href ? <a href={c.href}>Bài giải pháp</a> : "Bài giải pháp"} <span className={s.dem}>{dinhDangSo(c.bai.length)}</span>
            </h3>
            <div className={s.cotBao}>
              <DsLk ds={c.bai} nho />
            </div>
          </div>
        ))}
      </section>

      <section id="du-an" className={s.phan} aria-labelledby="h-du-an">
        <h2 id="h-du-an" className={s.tenPhan}>
          Dự án
        </h2>
        <p className={s.ghi}>
          <Link href="/cong-trinh/" prefetch={false}>
            Trang tổng hợp dự án, công trình
          </Link>
        </p>
        {cmDa.map((c) => (
          <div key={c.href} className={s.khoiBai}>
            <h3 className={s.tenKhoi}>
              {c.href ? <a href={c.href}>{c.ten}</a> : c.ten} <span className={s.dem}>{dinhDangSo(c.bai.length)}</span>
            </h3>
            <div className={s.cotBao}>
              <DsLk ds={c.bai} nho />
            </div>
          </div>
        ))}
      </section>

      <section id="tin-tuc" className={s.phan} aria-labelledby="h-tin-tuc">
        <h2 id="h-tin-tuc" className={s.tenPhan}>
          Tin tức
        </h2>
        <p className={s.ghi}>
          <Link href="/tin-tuc/" prefetch={false}>
            Trang tin tức
          </Link>{" "}
          · bài mới đăng trước
        </p>
        {cmTin.map((c) => (
          <div key={c.href} className={s.khoiBai}>
            <h3 className={s.tenKhoi}>
              {c.href ? <a href={c.href}>{c.ten}</a> : c.ten} <span className={s.dem}>{dinhDangSo(c.bai.length)}</span>
            </h3>
            <div className={s.cotBao}>
              <DsLk ds={c.bai} nho />
            </div>
          </div>
        ))}
        {sd.baiKhac.length ? (
          <div className={s.khoiBai}>
            <h3 className={s.tenKhoi}>
              Bài viết khác <span className={s.dem}>{dinhDangSo(sd.baiKhac.length)}</span>
            </h3>
            <div className={s.cotBao}>
              <DsLk ds={sd.baiKhac} nho />
            </div>
          </div>
        ) : null}
      </section>

      <section id="tai-nguyen" className={s.phan} aria-labelledby="h-tai-nguyen">
        <h2 id="h-tai-nguyen" className={s.tenPhan}>
          Tài nguyên, hỗ trợ
        </h2>
        <div className={s.cotBao}>
          <DsLk ds={[{ ten: "Tài nguyên", href: "/tai-nguyen/" }, ...taiNguyen]} />
        </div>
      </section>

      <section id="chinh-sach" className={s.phan} aria-labelledby="h-chinh-sach">
        <h2 id="h-chinh-sach" className={s.tenPhan}>
          Chính sách
        </h2>
        <div className={s.cotBao}>
          <DsLk ds={chinhSach} />
        </div>
      </section>
    </main>
  );
}
