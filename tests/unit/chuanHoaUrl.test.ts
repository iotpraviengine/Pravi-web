import { describe, expect, it } from "vitest";

import { chuanHoaDich, duongDanChuan, khoaTra, laDangChuan, laTep, querySach } from "@/lib/chuanHoaUrl";

describe("khoaTra", () => {
  it("chữ thường, bỏ / đầu cuối, gộp //", () => {
    expect(khoaTra("/Den-San-Khau/")).toBe("den-san-khau");
    expect(khoaTra("/den-san-khau")).toBe("den-san-khau");
    expect(khoaTra("//ve-skv//tuyen-dung/")).toBe("ve-skv/tuyen-dung");
    expect(khoaTra("/")).toBe("");
  });
  it("giải mã %xx tiếng Việt", () => {
    expect(khoaTra("/m%C3%A0n-h%C3%ACnh/")).toBe("màn-hình");
  });
  it("%xx hỏng → null", () => {
    expect(khoaTra("/%E0%A4%A")).toBeNull();
  });
});

describe("duongDanChuan / laTep", () => {
  it("thêm / cuối, trừ tệp", () => {
    expect(duongDanChuan("")).toBe("/");
    expect(duongDanChuan("trang-thu")).toBe("/trang-thu/");
    expect(duongDanChuan("wp-content/uploads/a.pdf")).toBe("/wp-content/uploads/a.pdf");
    expect(laTep("x/catalog.PDF")).toBe(true);
    expect(laTep("p2.5-trong-nha")).toBe(false); // chấm giữa slug nhưng không phải đuôi tệp hợp lệ
  });
});

describe("laDangChuan", () => {
  it("đúng dạng", () => {
    expect(laDangChuan("/")).toBe(true);
    expect(laDangChuan("/trang-thu/")).toBe(true);
    expect(laDangChuan("/m%C3%A0n/")).toBe(true);
  });
  it("sai dạng: chữ hoa, thiếu /", () => {
    expect(laDangChuan("/Trang-Thu/")).toBe(false);
    expect(laDangChuan("/trang-thu")).toBe(false);
    expect(laDangChuan("//trang-thu/")).toBe(false);
  });
});

describe("querySach / chuanHoaDich", () => {
  it("bỏ tham số theo dõi, giữ tham số khác", () => {
    expect(querySach("?utm_source=fb&utm_medium=x&fbclid=1")).toBe("");
    expect(querySach("?trang=2&gclid=abc")).toBe("?trang=2");
  });
  it("chuẩn hóa đích", () => {
    expect(chuanHoaDich("https://skv.lighting/Den-San-Khau")).toBe("/den-san-khau/");
    expect(chuanHoaDich("/san-pham?nhom=led")).toBe("/san-pham/?nhom=led");
  });
});
