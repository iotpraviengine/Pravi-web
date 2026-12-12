import { docLienHe } from "@/lib/lienHe";

/**
 * Khối cuối trang nhóm / trang hãng theo mẫu g2-nhom-san-pham.html (`section.khoi.trang.lh-gon`): nhãn "Nhắn Zalo cho SKV", tiêu đề,
 * mô tả, ba ý khách nên gửi, nút Zalo cam. Nhóm bộ xử lý dùng đúng chữ mẫu; nhóm khác dùng cùng khung với chữ chung. Giữ thêm
 * nút "Yêu cầu báo giá" (chức năng báo giá cũ, quyết định A 27/11) khi có đường dẫn `baoGia`.
 */
const MAU_XU_LY = {
  tieuDe: "Chưa chắc chọn bộ xử lý nào?",
  dan: "Gửi kích thước màn và số nguồn tín hiệu, kỹ thuật SKV chọn bộ xử lý vừa đủ.",
  y: ["Kích thước và độ phân giải màn", "Số nguồn vào: máy tính, camera, đầu phát", "Cần chia cửa sổ, chuyển cảnh hay không"],
  nut: "Hỏi SKV chọn bộ xử lý",
};

export async function CotDanhMuc({ ten, slug, baoGia, giuHoa }: { ten: string; slug: string; baoGia?: string; giuHoa?: boolean }) {
  const lh = await docLienHe();
  const thuong = giuHoa ? ten : ten.charAt(0).toLocaleLowerCase("vi") + ten.slice(1);
  const c =
    slug === "bo-xu-ly-hinh-anh-va-dieu-khien"
      ? MAU_XU_LY
      : {
          tieuDe: "Cần tư vấn cấu hình?",
          dan: `Gửi kích thước, nơi lắp đặt và số lượng cần dùng, kỹ thuật SKV tư vấn ${thuong} phù hợp.`,
          y: ["Kích thước và nơi lắp đặt", "Số lượng và loại thiết bị đang dùng", "Thời gian cần hàng"],
          nut: `Hỏi SKV về ${thuong}`,
        };
  return (
    <section className="khoi trang lh-gon" aria-labelledby="lh">
      <div data-hien="">
        <p className="nhan">Nhắn Zalo cho SKV</p>
        <h2 id="lh">{c.tieuDe}</h2>
        <p className="dan">{c.dan}</p>
      </div>
      <div data-hien="" style={{ "--i": 1 } as React.CSSProperties}>
        <ol className="gui-gon">
          {c.y.map((y) => (
            <li key={y}>{y}</li>
          ))}
        </ol>
        <a className="nut-zalo" href={lh.zaloUrl}>
          <span className="cham-zalo" aria-hidden="true">
            Zalo
          </span>
          {c.nut}
        </a>
        {baoGia ? (
          <a className="nut-vien nut-bao-gia" href={baoGia}>
            Yêu cầu báo giá <span aria-hidden="true">→</span>
          </a>
        ) : null}
      </div>
    </section>
  );
}
