import Link from "next/link";
import { TAI_VE } from "@/lib/noi-dung-ve-skv";

import { AnhThat, KetThuc, Khoi, MoDau, MuiTen } from "./chung";
import v from "./ve-skv.module.css";

/** /download-3/ (23/11): ba nhóm dữ liệu tải về lớn có ảnh, chỉ sang thư viện tài liệu tìm được ở /tai-nguyen/. */
export async function TrangTaiVe() {
  return (
    <main className={`container ${v.trang}`}>
      <MoDau
        viTri={[
          { nhan: "Tài nguyên", href: "/tai-nguyen/" },
          { nhan: TAI_VE.tieuDe },
        ]}
        tieuDe={TAI_VE.tieuDe}
        dan={TAI_VE.dan}
      />

      <section className={v.khoi} aria-labelledby="nhom-tai-ve">
        <h2 id="nhom-tai-ve" className="sr-only">
          Chọn nhóm thiết bị
        </h2>
        <ul className={v.nhomTai}>
          {TAI_VE.muc.map((m) => (
            <li key={m.href}>
              <a href={m.href} className={v.nhomTaiLk}>
                <span className={v.nhomTaiAnh}>
                  <AnhThat
                    a={{ src: m.anh, w: 800, h: 800, alt: "" }}
                    sizes="(min-width: 1000px) 440px, 100vw"
                  />
                </span>
                <span className={v.nhomTaiTen}>
                  {m.ten} <MuiTen />
                </span>
                <span className={v.nhomTaiVan}>{m.van}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <Khoi id="thu-vien" tieuDe="Tìm theo tên tài liệu" bo="hai" nen="nhat">
        <div className={v.chu}>
          <p>
            Thư viện ở trang Tài nguyên gom catalogue, datasheet và hướng dẫn sử
            dụng PDF của các hãng vào một danh sách, lọc được theo loại tài liệu
            và hãng.
          </p>
          <p>
            <Link prefetch={false} className="btn btn-primary" href="/tai-nguyen/#thu-vien">
              Mở thư viện tài liệu
            </Link>
          </p>
        </div>
      </Khoi>

      <KetThuc
        tieuDe="Không thấy dữ liệu bạn cần?"
        van="Gọi hoặc nhắn Zalo cho SKV, ghi tên và mã thiết bị; kỹ thuật SKV gửi tài liệu nếu có."
        chinh={{ nhan: "Nhận báo giá", href: "/bao-gia/?nguon=download-3" }}
        phu={{ nhan: "Hỏi đáp", href: "/faq/" }}
      />
    </main>
  );
}
