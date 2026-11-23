/** Tên nhóm viết hoa mọi chữ ("Dung Dịch Tạo Khói", dữ liệu web cũ) → viết hoa chữ đầu như các nhóm khác; giữ từ viết tắt (LED, CO2). */
export const chuCau = (t: string) => {
  const tu = t.split(" ");
  const hoaDau = (w: string) => /^\p{Lu}\p{Ll}+$/u.test(w);
  const moiChuHoa = tu.filter((w) => /\p{L}/u.test(w)).every((w) => hoaDau(w) || /^[\p{Lu}\d]+$/u.test(w));
  return tu.length > 1 && moiChuHoa && tu.filter(hoaDau).length > 1 ? tu.map((w, i) => (i > 0 && hoaDau(w) ? w.toLocaleLowerCase("vi") : w)).join(" ") : t;
};

