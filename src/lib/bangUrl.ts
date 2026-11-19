/**
 * Bản chụp bảng URL phía proxy (T020) — research 4, docs/cong-ky-thuat.md (phương án A).
 * - Mỗi tiến trình tự giữ bản chụp; cứ `chuKyMs` lại hỏi số phiên bản (rẻ), chỉ tải cả bảng khi số đổi.
 * - Nhiều yêu cầu đồng thời dùng chung một lần tải.
 * - Lỗi khi tải: dùng bản cuối còn tốt; chưa có bản nào thì ném lỗi (proxy trả 503, không trả 404 nhầm).
 */
import { khoaTra } from "./chuanHoaUrl";

export type BangUrl = { so: number; duongDan: string[]; chuyenHuong: Record<string, string>; xoaHan: string[] };
export type KetQuaPhanGiai = { loai: "song" } | { loai: "chuyen"; den: string } | { loai: "xoa-han" } | { loai: "khong-co" };

export type NguonBang = {
  laySo(): Promise<number>;
  layBang(): Promise<BangUrl>;
};

export class BanChupUrl {
  private bang: BangUrl | null = null;
  private song = new Set<string>();
  private xoa = new Set<string>();
  private kiemLuc = 0;
  private dangTai: Promise<void> | null = null;
  soLanTai = 0;

  constructor(private nguon: NguonBang, private chuKyMs = 30_000, private bayGio: () => number = Date.now) {}

  private apDung(b: BangUrl) {
    this.bang = b;
    this.song = new Set(b.duongDan);
    this.xoa = new Set(b.xoaHan);
    this.soLanTai++;
  }

  /** Bảo đảm bản chụp còn mới (theo chu kỳ); trả số phiên bản đang dùng. */
  async damBao(): Promise<number> {
    const t = this.bayGio();
    if (this.bang && t - this.kiemLuc < this.chuKyMs) return this.bang.so;
    this.dangTai ??= (async () => {
      try {
        if (!this.bang) {
          this.apDung(await this.nguon.layBang());
        } else {
          const so = await this.nguon.laySo();
          if (so !== this.bang.so) this.apDung(await this.nguon.layBang());
        }
        this.kiemLuc = this.bayGio();
      } catch (e) {
        if (!this.bang) throw e;
        this.kiemLuc = this.bayGio(); // giữ bản cũ, thử lại ở chu kỳ sau
      }
    })().finally(() => {
      this.dangTai = null;
    });
    await this.dangTai;
    return this.bang!.so;
  }

  /** Buộc lần damBao() kế tiếp hỏi lại số phiên bản (dùng cho yêu cầu nội bộ có mã, ví dụ bài kiểm). */
  lamMoiNgay() {
    this.kiemLuc = 0;
  }

  /** Phân giải một khóa đã chuẩn hóa (không / đầu cuối). Gọi damBao() trước. */
  phanGiai(khoa: string): KetQuaPhanGiai {
    if (this.xoa.has(khoa)) return { loai: "xoa-han" };
    const den = this.bang?.chuyenHuong[khoa];
    if (den) return { loai: "chuyen", den };
    if (this.song.has(khoa)) return { loai: "song" };
    return { loai: "khong-co" };
  }

  /** Tiện cho kiểm thử: phân giải từ pathname. */
  phanGiaiDuongDan(pathname: string): KetQuaPhanGiai {
    const k = khoaTra(pathname);
    return k === null ? { loai: "khong-co" } : this.phanGiai(k);
  }
}
