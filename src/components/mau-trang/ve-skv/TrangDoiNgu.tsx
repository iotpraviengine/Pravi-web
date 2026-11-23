import { ANH_DOI_NGU, DOI_NGU_DAN } from "@/lib/noi-dung-ve-skv";

import { KetThuc, Khoi, LuoiNhanSu, MoDau, VanHoa } from "./chung";
import v from "./ve-skv.module.css";

/** /doi-ngu-nhan-su/ (23/11): mở đầu với ảnh đội ngũ ở triển lãm, lưới nhân sự có tên và chức danh, văn hóa, mời ứng tuyển. */
export async function TrangDoiNgu() {
  return (
    <main className={`container ${v.trang}`}>
      <article>
        <MoDau
          viTri={[
            { nhan: "Về SKV Lighting", href: "/ve-skv-lighting/" },
            { nhan: "Đội ngũ" },
          ]}
          tieuDe="Đội ngũ nhân sự"
          dan={DOI_NGU_DAN}
          anh={ANH_DOI_NGU}
          chuThich="Đội ngũ SKV tại gian hàng triển lãm"
        />
        <Khoi id="thanh-vien" tieuDe="Các thành viên của SKV">
          <LuoiNhanSu lon />
        </Khoi>
        <VanHoa coAnh={false} />
      </article>
      <KetThuc
        tieuDe="Muốn làm việc cùng SKV?"
        van="SKV đang tuyển nhân viên kinh doanh, thiết kế đồ họa và marketing. Xem vị trí, chế độ và cách gửi CV."
        chinh={{
          nhan: "Xem vị trí đang tuyển",
          href: "/ve-skv-lighting/tuyen-dung/",
        }}
        phu={{ nhan: "Nhận báo giá", href: "/bao-gia/?nguon=doi-ngu-nhan-su" }}
      />
    </main>
  );
}
