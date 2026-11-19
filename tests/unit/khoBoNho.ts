import type { BanGhiChuyenHuong, BanGhiDuongDan, KhoUrl } from "@/lib/vongDoiUrl";

/** Kho URL trong bộ nhớ để kiểm thử phần lõi vòng đời URL. */
export class KhoBoNho implements KhoUrl {
  duongDan: BanGhiDuongDan[] = [];
  chuyenHuong: BanGhiChuyenHuong[] = [];
  phienBan = 0;
  private id = 1;

  async timDuongDanTheoSlug(slug: string) { return this.duongDan.find((d) => d.slug === slug) ?? null; }
  async timDuongDanTheoTro(loai: BanGhiDuongDan["loai"], tro: string | number) {
    return this.duongDan.find((d) => d.loai === loai && String(d.tro) === String(tro)) ?? null;
  }
  async themDuongDan(b: Omit<BanGhiDuongDan, "id">) {
    if (this.duongDan.some((d) => d.slug === b.slug)) throw new Error(`trùng slug ${b.slug}`);
    this.duongDan.push({ ...b, id: this.id++ });
  }
  async suaSlugDuongDan(id: string | number, slug: string) { this.duongDan.find((d) => d.id === id)!.slug = slug; }
  async xoaDuongDan(id: string | number) { this.duongDan = this.duongDan.filter((d) => d.id !== id); }
  async timChuyenHuongTheoTu(tu: string) { return this.chuyenHuong.find((c) => c.tu === tu) ?? null; }
  async timChuyenHuongTheoDen(den: string) { return this.chuyenHuong.filter((c) => c.den === den); }
  async themChuyenHuong(b: Omit<BanGhiChuyenHuong, "id">) {
    if (this.chuyenHuong.some((c) => c.tu === b.tu)) throw new Error(`trùng nguồn ${b.tu}`);
    this.chuyenHuong.push({ ...b, id: this.id++ });
  }
  async suaDenChuyenHuong(id: string | number, den: string) { this.chuyenHuong.find((c) => c.id === id)!.den = den; }
  async xoaChuyenHuong(id: string | number) { this.chuyenHuong = this.chuyenHuong.filter((c) => c.id !== id); }
  async tangPhienBan() { this.phienBan++; }

  /** Bất biến của contracts/duong-dan.md: không chuỗi, không vòng, không nguồn trùng trang sống. */
  kiemBatBien() {
    const nguon = new Set(this.chuyenHuong.map((c) => c.tu));
    const song = new Set(this.duongDan.map((d) => d.slug));
    for (const c of this.chuyenHuong) {
      if (song.has(c.tu)) throw new Error(`nguồn ${c.tu} trùng trang sống`);
      if (!c.den) continue;
      const k = c.den.replace(/^\/+|\/+$/g, "").split("?")[0];
      if (nguon.has(k)) throw new Error(`chuỗi: ${c.tu} → ${c.den} → …`);
      if (k === c.tu) throw new Error(`vòng: ${c.tu}`);
    }
  }

  /** Mô phỏng proxy: phân giải một khóa → mã. */
  phanGiai(khoa: string): { ma: number; den?: string } {
    const c = this.chuyenHuong.find((x) => x.tu === khoa);
    if (c) return c.lyDo === "xoa-han" ? { ma: 410 } : { ma: 301, den: c.den! };
    return this.duongDan.some((d) => d.slug === khoa) ? { ma: 200 } : { ma: 404 };
  }
}
