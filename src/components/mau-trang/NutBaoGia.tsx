import s from "./mau-trang.module.css";

/**
 * Khối "Nhận báo giá" cuối trang theo ngữ cảnh (sườn phương án A, Fable S-11): mở /bao-gia/?nguon=<trang này> để sales biết
 * khách đến từ giải pháp, nhóm sản phẩm hay dịch vụ nào. /bao-gia/ chỉ nhận đường dẫn trong web đang sống.
 * Trang sản phẩm truyền `sanPham` (23/11): mở /bao-gia/?sp=<slug> để form điền sẵn model, nút ghi "Gửi yêu cầu báo giá"
 * cho khác nút chính ở đầu trang.
 */
export function NutBaoGia({ nguon, loiMoi, sanPham }: { nguon: string; loiMoi: string; sanPham?: boolean }) {
  const ma = encodeURIComponent(nguon.replace(/^\/+|\/+$/g, ""));
  return (
    <section className={s.baoGia} aria-label="Nhận báo giá">
      <p>{loiMoi}</p>
      <a className="btn btn-primary" href={sanPham ? `/bao-gia/?sp=${ma}` : `/bao-gia/?nguon=${ma}`}>
        {sanPham ? "Gửi yêu cầu báo giá" : "Nhận báo giá"}
      </a>
    </section>
  );
}
