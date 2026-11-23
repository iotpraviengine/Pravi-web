import v from "./ve-skv.module.css";

/** Ô "không có kết quả" của BoLoc: ẩn sẵn trong HTML, BoLoc bật khi bộ lọc không khớp mục nào. */
export function OKetQuaRong({
  tel,
  hotline,
  loai = "tài liệu",
}: {
  tel: string;
  hotline: string;
  loai?: string;
}) {
  return (
    <div className={v.rong} data-rong hidden>
      <p className={v.rongTieuDe}>
        Không có {loai} khớp <span data-tu-tim />
      </p>
      <p>
        Thử tên ngắn hơn hoặc mã thiết bị (ví dụ: H2, YR-450B). Không thấy tài
        liệu cần tìm? Gọi <a href={tel}>{hotline}</a>, kỹ thuật SKV gửi giúp nếu
        có.
      </p>
      <button type="button" className="btn btn-secondary" data-xoa-loc>
        Xóa bộ lọc
      </button>
    </div>
  );
}
