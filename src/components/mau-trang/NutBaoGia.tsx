import s from "./mau-trang.module.css";

/**
 * Khối "Nhận báo giá" cuối trang theo ngữ cảnh (sườn phương án A, Fable S-11): mở /bao-gia/?nguon=<trang này> để sales biết
 * khách đến từ giải pháp, nhóm sản phẩm hay dịch vụ nào. /bao-gia/ chỉ nhận đường dẫn trong web đang sống.
 */
export function NutBaoGia({ nguon, loiMoi }: { nguon: string; loiMoi: string }) {
  return (
    <section className={s.baoGia} aria-label="Nhận báo giá">
      <p>{loiMoi}</p>
      <a className="btn btn-primary" href={`/bao-gia/?nguon=${encodeURIComponent(nguon.replace(/^\/+|\/+$/g, ""))}`}>
        Nhận báo giá
      </a>
    </section>
  );
}
