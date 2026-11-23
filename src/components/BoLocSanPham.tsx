import { chuoiLoc, type LuaChon, type ThamSoLoc } from "@/lib/boLocSanPham";
import { dinhDangSo } from "@/lib/dinhDangSo";

import k from "./BoLocSanPham.module.css";

/**
 * Form lọc sản phẩm (T079): form GET thường — chạy khi tắt JavaScript, URL kết quả chia sẻ được. Mỗi lựa chọn kèm số sản
 * phẩm (tính theo các bộ lọc khác đang bật). Bộ lọc chưa có dữ liệu đã đối chiếu thì ghi rõ thay vì để trống.
 */
type Props = {
  t: ThamSoLoc;
  luaChon: { nhom: LuaChon[]; hang: LuaChon[]; moiTruong: LuaChon[]; buoc: LuaChon[] };
};

function O({ ten, nhan, giaTri, ds, tatCa, chuaCo }: { ten: string; nhan: string; giaTri: string | null; ds: LuaChon[]; tatCa: string; chuaCo?: string }) {
  const coDuLieu = ds.some((x) => x.so > 0);
  const hien = ds.filter((x) => x.so > 0 || x.giaTri === giaTri);
  const idO = `loc-${ten}`;
  return (
    <div className={k.o}>
      <label htmlFor={idO}>{nhan}</label>
      <select id={idO} name={ten} defaultValue={giaTri ?? ""} disabled={!coDuLieu && !giaTri} aria-describedby={!coDuLieu && chuaCo ? `${idO}-ghi` : undefined}>
        {/* Thu gọn 23/11: ô chưa có dữ liệu ghi ngắn ngay trong ô; câu giải thích đầy đủ cho trình đọc màn hình. */}
        <option value="">{!coDuLieu && chuaCo && !giaTri ? "Chưa có dữ liệu" : tatCa}</option>
        {hien.map((x) => (
          <option key={x.giaTri} value={x.giaTri}>
            {x.nhan} ({dinhDangSo(x.so)})
          </option>
        ))}
      </select>
      {!coDuLieu && chuaCo ? (
        <p id={`${idO}-ghi`} className="sr-only">
          {chuaCo}
        </p>
      ) : null}
    </div>
  );
}

export function BoLocSanPham({ t, luaChon }: Props) {
  const chuaCo = "Chưa có sản phẩm nào có thông số này đã đối chiếu tài liệu hãng.";
  const dangLoc: { khoa: string; nhan: string; bo: Partial<ThamSoLoc> }[] = [];
  const tim = (ds: LuaChon[], v: string | null) => ds.find((x) => x.giaTri === v)?.nhan ?? v ?? "";
  if (t.nhom) dangLoc.push({ khoa: "nhom", nhan: tim(luaChon.nhom, t.nhom), bo: { ...t, nhom: null, trang: 1 } });
  if (t.hang) dangLoc.push({ khoa: "hang", nhan: tim(luaChon.hang, t.hang), bo: { ...t, hang: null, trang: 1 } });
  if (t.moiTruong) dangLoc.push({ khoa: "moiTruong", nhan: tim(luaChon.moiTruong, t.moiTruong), bo: { ...t, moiTruong: null, trang: 1 } });
  if (t.buoc) dangLoc.push({ khoa: "buoc", nhan: tim(luaChon.buoc, t.buoc), bo: { ...t, buoc: null, trang: 1 } });
  return (
    <form className={k.form} action="/san-pham/" method="get" aria-labelledby="loc-tieu-de">
      <h2 id="loc-tieu-de" className={k.tieuDe}>
        Lọc sản phẩm
      </h2>
      <div className={k.hang}>
        <O ten="nhom" nhan="Nhóm thiết bị" giaTri={t.nhom} ds={luaChon.nhom} tatCa="Tất cả nhóm" />
        <O ten="hang" nhan="Hãng" giaTri={t.hang} ds={luaChon.hang} tatCa="Tất cả hãng" />
        <O ten="moiTruong" nhan="Trong nhà / ngoài trời" giaTri={t.moiTruong} ds={luaChon.moiTruong} tatCa="Tất cả" chuaCo={chuaCo} />
        <O ten="buoc" nhan="Bước điểm ảnh" giaTri={t.buoc} ds={luaChon.buoc} tatCa="Mọi bước điểm ảnh" chuaCo={chuaCo} />
        <button type="submit" className="btn btn-primary">
          Lọc
        </button>
      </div>
      {dangLoc.length ? (
        <ul className={k.dangLoc} aria-label="Bộ lọc đang bật">
          {dangLoc.map((d) => (
            <li key={d.khoa}>
              <a href={`/san-pham/${chuoiLoc(d.bo)}`} aria-label={`Bỏ lọc ${d.nhan}`}>
                {d.nhan} <span aria-hidden="true">×</span>
              </a>
            </li>
          ))}
          <li>
            <a href="/san-pham/">Bỏ tất cả</a>
          </li>
        </ul>
      ) : null}
    </form>
  );
}
