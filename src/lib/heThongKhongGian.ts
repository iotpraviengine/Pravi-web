/**
 * Trang giải pháp theo không gian (09/12, Mạnh chọn: mở rộng trang giải pháp cũ, chuỗi thiết bị theo bước, thẻ dự án 16:9
 * không cắt ảnh, thêm trang Trường học / Thể thao / Nhà hàng–tiệc cưới). Mỗi trang giải pháp (nhóm "ứng dụng", theo slug):
 * - `khongGian`: giá trị CongTrinh.loaiKhongGian — dự án SKV đã làm ở không gian đó (cùng nguồn với số trên ô trang chủ);
 * - `tuKhoa`: cụm từ trong tên bài — bài giải pháp, tin, hướng dẫn về không gian đó (khớp nguyên cụm, không phân biệt hoa thường);
 * - `heThong`: các thiết bị để một màn LED ở không gian đó chạy được, theo thứ tự màn → card nhận → bộ xử lý → switcher → đèn.
 *   `sp` là slug sản phẩm thật, lấy từ hai nguồn (Mạnh 09/12: "dựa vào dữ liệu để đưa ra"):
 *   (1) model nêu trong "Cấu hình điển hình" của chính trang (src/lib/noi-dung-trang.json, viết 21/11 từ tài liệu đào tạo SKV);
 *   (2) model ghi trong bài dự án SKV đã làm ở không gian đó (rà nội dung bài 09/12): hội trường Bắc Ninh, KCN Quang Minh —
 *   card DH7512-S + VC4; Trường Trung cấp CSND 6 — DH7516-S + VC2; Taki Academy — DH7516-S + TU15 Pro; THCS Phượng Cách —
 *   DH7512-S; nhà hàng Mỹ Hạnh Garden — DH7516-S; bài đèn đám cưới — ARC LED Moving Beam YR-B1005QA. Card nhận DH7512-S /
 *   DH7516-S là model card nhắc nhiều nhất trong bài SKV, dùng cho các bước chỉ ghi "Card nhận NovaStar".
 *   Bước không có model ở cả hai nguồn thì để trống `sp`: khối chỉ dẫn tới nhóm, không tự chọn mẫu.
 *   `neo: true`: bước màn LED khi trang đã có danh sách sản phẩm ngay phía trên — dẫn xuống danh sách thay vì lặp thẻ.
 */
export type BuocHeThong = {
  ten: string;
  vaiTro: string;
  /** Khi nào cần (bước tùy chọn), vd "Khi có nhiều nguồn hình". */
  khi?: string;
  /** Slug nhóm sản phẩm loại thiết bị — liên kết "Xem tất cả". */
  nhom: string;
  sp?: string[];
  neo?: boolean;
};
export type KhongGianGiaiPhap = { khongGian: string[]; tuKhoa: string[]; heThong: BuocHeThong[] };

const MAN_TRONG_NHA: BuocHeThong = { ten: "Màn hình LED", vaiTro: "Hiển thị slide, video, hình camera", nhom: "man-hinh-led-trong-nha", neo: true };
const CARD = (sp?: string[]): BuocHeThong => ({ ten: "Card nhận", vaiTro: "Lắp sau màn, nhận tín hiệu từ bộ xử lý, điều khiển từng vùng module", nhom: "card-led", sp });
const XU_LY = (sp?: string[]): BuocHeThong => ({ ten: "Bộ xử lý hình ảnh", vaiTro: "Nhận nguồn hình, chia ra các cổng mạng xuống card nhận", nhom: "bo-xu-ly-hinh-anh", sp });
const SWITCHER = (sp?: string[]): BuocHeThong => ({ ten: "Switcher", vaiTro: "Chọn và chuyển cảnh giữa laptop, camera, video", khi: "Khi có nhiều nguồn hình", nhom: "switcher", sp });

/** Hội trường: cấu hình ghi dòng NV; công trình hội trường SKV đã lắp dùng DH7512-S. Trang khác: DH đã lắp ở công trình. */
const CARD_NV = ["novastar-dh7512-s", "novastar-nv7508", "novastar-nv7512", "novastar-nv7516"];
const CARD_DH = ["novastar-dh7512-s", "novastar-dh7516-s"];
const VC_PRO = ["novastar-vc6-pro", "novastar-vc10-pro", "novastar-vc16-pro"];
const VX_PRO = ["novastar-vx400-pro", "novastar-vx600-pro", "novastar-vx1000-pro", "novastar-vx2000-pro"];
const H = ["novastar-h2", "novastar-h5", "novastar-h9"];

export const KHONG_GIAN_GIAI_PHAP: Record<string, KhongGianGiaiPhap> = {
  "man-hinh-led-hoi-truong": {
    khongGian: ["hoi-truong"],
    tuKhoa: ["hội trường"],
    // Cấu hình: bộ xử lý dòng VC; VX có cổng quang; dòng H khi vượt sức tải VX; card nhận NovaStar dòng NV; switcher P10, P20.
    heThong: [MAN_TRONG_NHA, CARD(CARD_NV), XU_LY(["novastar-vc4", "novastar-vc10-pro", "novastar-vx600-pro", "novastar-vx1000-pro"]), SWITCHER(["pixelhue-p10", "pixelhue-p20"])],
  },
  "man-hinh-led-phong-hop": {
    khongGian: ["phong-hop"],
    tuKhoa: ["phòng họp", "hội nghị"],
    // Cấu hình: bộ điều khiển NovaStar dòng TU; bộ xử lý VX; switcher P10. Cabinet có sẵn card nhận (không nêu model card).
    heThong: [
      { ...MAN_TRONG_NHA, vaiTro: "Màn COB hoặc SMD trong nhà, mặt phẳng, lau được" },
      CARD(CARD_DH),
      { ...XU_LY(["novastar-tu15-pro", "novastar-tu20-pro", "novastar-tu4k-pro", "novastar-vx600-pro"]), vaiTro: "Bộ điều khiển dòng TU (nhận HDMI, chạy phần mềm họp) hoặc bộ xử lý VX" },
      SWITCHER(["pixelhue-p10"]),
    ],
  },
  "man-hinh-led-san-khau": {
    khongGian: ["san-khau-su-kien"],
    tuKhoa: ["sân khấu"],
    // Cấu hình: switcher P10, P20, P80; bộ xử lý VX có cổng quang, dòng H (H2, H5, H9); card nhận NovaStar; máy haze, đèn beam.
    heThong: [
      { ...MAN_TRONG_NHA, vaiTro: "Cabinet LED trong nhà hoặc ngoài trời theo địa điểm" },
      CARD(CARD_DH),
      XU_LY([...VX_PRO.slice(1), ...H.slice(0, 1)]),
      { ...SWITCHER(["pixelhue-p10", "pixelhue-p20", "pixelhue-p80"]), khi: undefined },
      { ten: "Đèn sân khấu", vaiTro: "Đèn moving head beam để tia sáng hiện rõ trên sân khấu", nhom: "den-moving-head" },
      { ten: "Máy tạo khói, haze", vaiTro: "Tạo lớp khói mỏng để thấy tia đèn", nhom: "may-tao-khoi" },
    ],
  },
  "man-hinh-led-su-kien": {
    khongGian: ["san-khau-su-kien"],
    tuKhoa: ["sự kiện"],
    // Cấu hình: bộ xử lý VC hoặc VX, VX có cổng quang, dòng H; cặp chuyển quang TX/RX; switcher P20 (12G-SDI); haze, đèn beam.
    heThong: [
      { ...MAN_TRONG_NHA, vaiTro: "Cabinet LED trong nhà, hoặc màn ngoài trời độ sáng cao, chống nước" },
      CARD(CARD_DH),
      XU_LY(["novastar-vc10-pro", "novastar-vx600-pro", "novastar-vx1000-pro", "novastar-h2"]),
      { ...SWITCHER(["pixelhue-p20", "pixelhue-ep4t-r"]), vaiTro: "Switcher nhận camera qua 12G-SDI; bộ chuyển quang khi khu điều khiển xa" },
      { ten: "Đèn sân khấu", vaiTro: "Đèn moving head beam khi có phần biểu diễn", khi: "Khi có biểu diễn", nhom: "den-moving-head" },
      { ten: "Máy tạo khói, haze", vaiTro: "Tạo lớp khói mỏng để thấy tia đèn", khi: "Khi có biểu diễn", nhom: "may-tao-khoi" },
    ],
  },
  "man-hinh-led-quang-cao": {
    khongGian: ["quang-cao-ngoai-troi"],
    tuKhoa: ["quảng cáo"],
    // Cấu hình: bộ điều khiển dòng TB (phát theo lịch qua cloud) hoặc TU; card nhận và nguồn 5 V trong tủ (không nêu model).
    heThong: [
      { ...MAN_TRONG_NHA, vaiTro: "Module ngoài trời độ sáng cao, chống nước; hoặc tủ LED nhỏ trong cửa hàng" },
      CARD(CARD_DH),
      { ...XU_LY(["novastar-taurus-tb30", "novastar-taurus-tb40", "novastar-taurus-tb50", "novastar-taurus-tb60"]), ten: "Bộ điều khiển phát nội dung", vaiTro: "Dòng TB phát nội dung theo lịch, không cần máy tính trực" },
      { ten: "Nguồn LED", vaiTro: "Nguồn 5 V cấp cho module, lắp trong tủ có che chắn", nhom: "nguon-led" },
    ],
  },
  "man-hinh-led-karaoke-bar": {
    khongGian: ["bar-karaoke"],
    tuKhoa: ["karaoke", "quán bar"],
    // Cấu hình: bộ xử lý VC (máy tính phát nhạc), VX; switcher P10; máy haze DJ-200, DFZ-800, DFZ-2100; đèn beam, laser, bàn DMX.
    heThong: [
      { ...MAN_TRONG_NHA, vaiTro: "Màn COB hoặc SMD trong nhà, mặt phẳng, lau được" },
      CARD(CARD_DH),
      XU_LY(["novastar-vc6-pro", "novastar-vc10-pro", "novastar-vx600-pro"]),
      SWITCHER(["pixelhue-p10"]),
      { ten: "Máy tạo khói, haze", vaiTro: "Máy haze nhỏ treo tường cho phòng hát, cỡ vừa cho bar", nhom: "may-tao-khoi", sp: ["djpower-dj-200", "djpower-dfz-800", "djpower-dfz-2100"] },
      { ten: "Đèn sân khấu", vaiTro: "Đèn moving head beam, laser, bàn điều khiển DMX", nhom: "den-san-khau" },
    ],
  },
  "den-karaoke-ktv": {
    khongGian: ["bar-karaoke"],
    tuKhoa: ["karaoke", "ktv"],
    // Trang đèn (không có màn LED): đèn, máy haze DJ-200, DJ-700, DFZ-800, bàn DMX.
    heThong: [
      { ten: "Đèn hiệu ứng", vaiTro: "Đèn moving head beam, par LED, laser cho phòng hát", nhom: "den-san-khau" },
      { ten: "Máy tạo khói, haze", vaiTro: "Máy haze nhỏ treo tường, bản có DMX cho phòng VIP", nhom: "may-tao-khoi", sp: ["djpower-dj-200", "djpower-dj-700", "djpower-dfz-800"] },
      { ten: "Bàn điều khiển DMX", vaiTro: "Đặt địa chỉ riêng cho từng đèn và máy, chạy theo cảnh", nhom: "thiet-bi-dieu-khien" },
    ],
  },
  // 3 trang mới 09/12 — chưa có cấu hình điển hình được duyệt: chỉ dẫn tới nhóm thiết bị.
  "man-hinh-led-truong-hoc": {
    khongGian: ["truong-hoc-co-quan"],
    tuKhoa: ["trường học", "giảng đường", "học viện"],
    // Công trình: CSND 6 (DH7516-S, VC2), Taki Academy (DH7516-S, TU15 Pro), THCS Phượng Cách (DH7512-S); hội trường trường học
    // chạy như hội trường nên switcher theo cấu hình hội trường (P10, P20).
    heThong: [
      { ...MAN_TRONG_NHA, neo: false, vaiTro: "Màn LED trong nhà cho hội trường, giảng đường" },
      CARD(["novastar-dh7516-s", "novastar-dh7512-s"]),
      XU_LY(["novastar-vc2", "novastar-vc4", "novastar-tu15-pro"]),
      SWITCHER(["pixelhue-p10", "pixelhue-p20"]),
    ],
  },
  "man-hinh-led-the-thao-cong-cong": {
    khongGian: ["the-thao-cong-cong"],
    tuKhoa: ["sân vận động", "nhà thi đấu", "thể thao", "bến xe"],
    heThong: [
      { ten: "Màn hình LED", vaiTro: "Màn ngoài trời độ sáng cao, hoặc màn trong nhà thi đấu", nhom: "man-hinh-led-ngoai-troi" },
      CARD(CARD_DH),
      // Chưa có bài dự án thể thao ghi model bộ xử lý: theo cấu hình "Sự kiện ngoài trời, khu điều khiển xa" (VX có cổng quang,
      // cặp chuyển quang khi xa) và "Màn rất lớn" (dòng H) của trang sân khấu, sự kiện.
      { ...XU_LY(["novastar-vx600-pro", "novastar-vx1000-pro", "novastar-h2", "pixelhue-ep4t-r"]), vaiTro: "Bộ xử lý VX có cổng quang, dòng H cho màn rất lớn; bộ chuyển quang khi phòng điều khiển xa" },
      { ten: "Nguồn LED", vaiTro: "Nguồn cấp cho module, lắp trong tủ có che chắn", nhom: "nguon-led" },
    ],
  },
  "man-hinh-led-nha-hang-tiec-cuoi": {
    khongGian: ["tiec-cuoi-nha-hang"],
    tuKhoa: ["tiệc cưới", "nhà hàng", "đám cưới"],
    heThong: [
      { ...MAN_TRONG_NHA, neo: false, vaiTro: "Màn LED trong nhà làm phông sân khấu tiệc" },
      CARD(CARD_DH),
      // Mỹ Hạnh Garden ghi card DH7516-S; bộ xử lý, switcher theo cấu hình "Sân khấu vừa, một màn chính" (P10, VX) và dòng VC
      // các công trình trong nhà SKV đã lắp (VC4). Đèn: ARC LED Moving Beam YR-B1005QA — bài tư vấn đèn đám cưới của SKV.
      XU_LY(["novastar-vc4", "novastar-vx600-pro"]),
      SWITCHER(["pixelhue-p10"]),
      { ten: "Đèn sân khấu", vaiTro: "Đèn chiếu sáng sân khấu tiệc", nhom: "den-san-khau", sp: ["den-arc-led-moving-beam-10wx5pcs-rgbw-4in1-i-yr-b1005qa"] },
      { ten: "Thiết bị hiệu ứng", vaiTro: "Máy khói, bong bóng, kim tuyến cho sân khấu tiệc", nhom: "thiet-bi-hieu-ung-san-khau" },
    ],
  },
};

export const khongGianGiaiPhap = (slug: string): KhongGianGiaiPhap | undefined => KHONG_GIAN_GIAI_PHAP[slug];
