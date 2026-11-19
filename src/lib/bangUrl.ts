/**
 * Bản chụp bảng URL phía proxy (T020) — research 4, docs/cong-ky-thuat.md (phương án A).
 * Sửa sau rà soát Codex 19/11:
 * - SKV-15: hỏi số phiên bản ở MỖI yêu cầu (rẻ: một truy vấn một hàng qua loopback) nên không còn cửa sổ lệch 30 giây
 *   gây soft 404; chỉ tải cả bảng khi số đổi. Không hỏi được: dùng bản cũ tối đa `dungCuToiDaMs`, quá thì ném lỗi (503).
 * - SKV-14: dùng Map (không tra trên object thường — `constructor`, `__proto__`).
 * - Nhiều yêu cầu đồng thời dùng chung một lần hỏi/tải.
 */
import { khoaTra } from "./chuanHoaUrl";

/** Dạng truyền qua JSON: danh sách cặp (Map không tuần tự hóa được). */
export type BangUrl = { so: number; duongDan: string[]; chuyenHuong: [string, string][]; xoaHan: string[] };
export type KetQuaPhanGiai = { loai: "song" } | { loai: "chuyen"; den: string } | { loai: "xoa-han" } | { loai: "khong-co" };

export type NguonBang = {
  laySo(): Promise<number>;
  layBang(): Promise<BangUrl>;
};

export class BanChupUrl {
  private so = -1;
  private song = new Set<string>();
  private xoa = new Set<string>();
  private chuyen = new Map<string, string>();
  private coBan = false;
  private kiemThanhCongLuc = 0;
  private dangKiem: Promise<void> | null = null;
  soLanTai = 0;

  constructor(
    private nguon: NguonBang,
    private dungCuToiDaMs = 30_000,
    private bayGio: () => number = Date.now,
  ) {}

  private apDung(b: BangUrl) {
    this.so = b.so;
    this.song = new Set(b.duongDan);
    this.xoa = new Set(b.xoaHan);
    this.chuyen = new Map(b.chuyenHuong);
    this.coBan = true;
    this.soLanTai++;
  }

  private async kiem() {
    if (!this.coBan) {
      this.apDung(await this.nguon.layBang());
    } else {
      const so = await this.nguon.laySo();
      if (so !== this.so) this.apDung(await this.nguon.layBang());
    }
    this.kiemThanhCongLuc = this.bayGio();
  }

  /** Bảo đảm bản chụp khớp số phiên bản hiện tại; trả số đang dùng. */
  async damBao(): Promise<number> {
    this.dangKiem ??= this.kiem().finally(() => {
      this.dangKiem = null;
    });
    try {
      await this.dangKiem;
    } catch (e) {
      // Không hỏi được nguồn: chỉ dùng bản cũ nếu lần kiểm thành công gần đây; còn lại báo lỗi để proxy trả 503.
      if (!this.coBan || this.bayGio() - this.kiemThanhCongLuc > this.dungCuToiDaMs) throw e;
    }
    return this.so;
  }

  /** Phân giải một khóa đã chuẩn hóa (không / đầu cuối). Gọi damBao() trước. */
  phanGiai(khoa: string): KetQuaPhanGiai {
    if (this.xoa.has(khoa)) return { loai: "xoa-han" };
    const den = this.chuyen.get(khoa);
    if (den !== undefined) return { loai: "chuyen", den };
    if (this.song.has(khoa)) return { loai: "song" };
    return { loai: "khong-co" };
  }

  phanGiaiDuongDan(pathname: string): KetQuaPhanGiai {
    const k = khoaTra(pathname);
    return k === null ? { loai: "khong-co" } : this.phanGiai(k);
  }
}
