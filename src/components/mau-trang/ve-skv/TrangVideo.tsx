import Link from "next/link";
import { KENH_VIDEO, VIDEO_CONG_TY } from "@/lib/noi-dung-ve-skv";

import { KetThuc, Khoi, MoDau, MuiTen } from "./chung";
import { VideoNhung } from "./VideoNhung";
import v from "./ve-skv.module.css";

/** /video/ (23/11): danh sách phát của kênh YouTube SKV (bấm mới tải, ảnh xem trước là ảnh sự kiện của SKV), hai video công ty. */
export async function TrangVideo() {
  return (
    <main className={`container ${v.trang}`}>
      <MoDau
        viTri={[
          { nhan: "Tài nguyên", href: "/tai-nguyen/" },
          { nhan: "Video" },
        ]}
        tieuDe={KENH_VIDEO.tieuDe}
        dan={KENH_VIDEO.dan}
      >
        <a
          className="btn btn-secondary"
          href={KENH_VIDEO.kenh}
          target="_blank"
          rel="noopener"
        >
          Mở kênh trên YouTube
        </a>
      </MoDau>

      <section className={v.khoi} aria-labelledby="danh-sach-phat">
        <h2 id="danh-sach-phat" className="sr-only">
          Danh sách phát của kênh
        </h2>
        <VideoNhung
          danhSach={KENH_VIDEO.danhSach}
          ten="Video mới của kênh SKV Lighting"
          anh="/images/home/hero.webp"
          lon
        />
        <p className={v.videoGhi}>
          Phát danh sách video mới nhất của kênh. Bấm vào biểu tượng danh sách ở
          góc trình phát để chọn video khác, hoặc{" "}
          <a href={KENH_VIDEO.kenh} target="_blank" rel="noopener">
            xem toàn bộ trên YouTube
          </a>
          .
        </p>
      </section>

      <Khoi
        id="video-cong-ty"
        tieuDe="Video về SKV"
        dan={
          <Link prefetch={false} href="/ve-skv-lighting/" className={v.lienKetMui}>
            Về SKV Lighting <MuiTen />
          </Link>
        }
      >
        <ul className={v.luoiVideo}>
          {VIDEO_CONG_TY.map((x) => (
            <li key={x.id}>
              <VideoNhung id={x.id} ten={x.ten} />
              <p className={v.videoTen}>{x.ten}</p>
            </li>
          ))}
        </ul>
      </Khoi>

      <KetThuc
        tieuDe="Muốn xem thiết bị tận nơi?"
        van="Gửi nhu cầu, SKV tư vấn thiết bị và báo giá. Hoặc xem ảnh các công trình SKV đã thi công."
        chinh={{ nhan: "Nhận báo giá", href: "/bao-gia/?nguon=video" }}
        phu={{ nhan: "Xem dự án", href: "/cong-trinh/" }}
      />
    </main>
  );
}
