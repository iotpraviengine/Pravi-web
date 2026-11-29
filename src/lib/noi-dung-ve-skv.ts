/**
 * Nội dung các trang mục "Về SKV" và "Tài nguyên" (thiết kế lại 23/11).
 *
 * CÁC TRANG NÀY DỰNG TỪ FILE NÀY, KHÔNG DỰNG TỪ `noiDung` TRONG CMS: /ve-skv-lighting/, /ve-skv-lighting/loi-gioi-thieu/,
 * /doi-ngu-nhan-su/, /ve-skv-lighting/tuyen-dung/, /ve-skv-lighting/tuyen-dung/thiet-ke-do-hoa/, /download-3/, /video/,
 * /faq/. Sửa chữ trong CMS sẽ không hiện ra — sửa ở đây. (Ba trang tải dữ liệu /tai-du-lieu-phu-kien-man-led/, /tai-du-lieu-den-san-khau/, /tai-thiet-bi-hieu-ung/
 * vẫn đọc danh sách sản phẩm và liên kết từ `noiDung` của CMS; chỉ khung trang là mẫu mới.)
 *
 * Chữ lấy nguyên từ trang WordPress cũ (bản trích ở Dựng mô phỏng/ve-skv-tai-nguyen/noi-dung-N.txt), chỉ sửa lỗi gõ
 * ("Ligting", "sấu khấu", "hành chính hãng" → "hàng chính hãng", "thì công", "tổ chúc", "nghĩ dưỡng"…), không đổi nghĩa.
 * Không đưa số liệu chưa có căn cứ (bỏ "+3245 dự án / +10 năm / +11400 khách / +65 đối tác" của trang cũ).
 * Liên hệ công ty (hotline, địa chỉ, email) đọc từ global `lien-he`, không viết ở đây. Riêng email và số phòng nhân sự
 * lấy từ trang tuyển dụng cũ.
 */

/* ---------- mô tả một dòng cho bảng menu "Tài nguyên" và "Về SKV" (cũng dùng ở trang tổng mục) ---------- */
export const MO_TA_MUC: Record<string, string> = {
  "/tin-tuc/": "Tin sản phẩm, dự án và kiến thức kỹ thuật",
  "/hoat-dong-doanh-nghiep/": "Tin nội bộ, sự kiện và hoạt động của SKV", // cùng câu với thẻ trên trang Về SKV
  "/download-3/": "Catalogue, thông số, hướng dẫn theo từng sản phẩm",
  "/video/": "Kênh YouTube của SKV: sản phẩm, công trình, hướng dẫn",
  "/faq/": "Báo giá, hàng chính hãng, tài liệu, địa chỉ văn phòng",
  "/ve-skv-lighting/loi-gioi-thieu/": "Thư ngỏ của CEO, sứ mệnh và văn hóa công ty",
  "/doi-ngu-nhan-su/": "Những người tư vấn, kinh doanh và thi công tại SKV",
  "/ve-skv-lighting/tuyen-dung/": "Vị trí đang tuyển, chế độ và cách ứng tuyển",
};

/** Ảnh có thật của SKV (gian hàng triển lãm) — bảng menu Về SKV, trang tổng mục, trang đội ngũ. */
// Ảnh tập thể SKV (người dùng 23/11: ảnh đại diện cho tập thể công ty, chụp tại văn phòng ngày Quốc tế Đàn ông).
export const ANH_DOI_NGU = { src: "/images/ve-skv/tap-the-skv.webp", w: 1600, h: 900, alt: "Tập thể nhân viên SKV Lighting chụp ảnh chung tại công ty" };
export const ANH_GIAN_HANG = { src: "/images/home/booth.webp", w: 800, h: 513, alt: "Gian hàng SKV Lighting tại triển lãm, màn LED và thiết bị PixelHue, NovaStar" };
export const ANH_SAN_KHAU = { src: "/images/home/stage.webp", w: 800, h: 534, alt: "Sân khấu triển lãm NPSE Show 2026 với màn LED và đèn moving head" };
export const ANH_CONG_TRINH = {
  src: "/images/projects/skv-thi-cong-he-thong-2-man-hinh-led-tai-hoc-vien-quoc-phong-ha-noi/0.webp",
  w: 1400,
  h: 790,
  alt: "Màn hình LED SKV thi công tại Học viện Quốc phòng, Hà Nội",
};

/* ---------- công ty ---------- */
export const CONG_TY = {
  tenDayDu: "Công ty Cổ phần Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia",
  namThanhLap: "2018",
  ngayCapMst: "13/04/2018",
  noiCapMst: "Sở Kế hoạch và Đầu tư Hà Nội",
};

/* ---------- /ve-skv-lighting/ ---------- */
export const TONG_MUC = {
  tieuDe: "Về SKV Lighting",
  dan: "SKV Lighting cung cấp màn hình LED, đèn sân khấu, thiết bị hiệu ứng và phụ kiện sân khấu chính hãng, đồng thời tư vấn, thi công lắp đặt, cho thuê và sửa chữa màn hình LED.",
  doan: [
    "SKV Lighting là đơn vị cung cấp các sản phẩm về màn hình LED, đèn sân khấu, thiết bị hiệu ứng và các dòng phụ kiện sân khấu khác. Các sản phẩm của chúng tôi mang đến thị trường đều là hàng chính hãng, chất lượng cao, có nguồn gốc rõ ràng, chứng nhận hải quan chính ngạch. Đảm bảo về chất lượng và chế độ bảo hành lâu dài cho bạn yên tâm sử dụng.",
    "Ngoài ra SKV còn cung cấp các giải pháp tư vấn, thi công lắp đặt màn hình LED, thi công sân khấu, đèn sân khấu, hiệu ứng sân khấu… cho sân khấu sự kiện, quảng cáo, tiệc cưới, đêm hội ca nhạc, quán bar, karaoke… Bên cạnh đó chúng tôi còn cho thuê màn hình LED và sửa chữa màn hình LED.",
  ],
};

/* ---------- /ve-skv-lighting/loi-gioi-thieu/ ---------- */
export const THU_NGO = {
  chao: "Kính chào quý khách!",
  doan: [
    "Bén duyên với lĩnh vực cung cấp thiết bị sân khấu sau thời gian đi sâu vào tìm hiểu và cảm nhận thị trường. Đến năm 2018, chúng tôi đã chính thức thành lập công ty với tên thương mại là Công ty Cổ phần Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia (SKV Lighting).",
    "Bắt đầu hình thành và phát triển với tầm nhìn sứ mệnh trở thành đơn vị uy tín trong lĩnh vực cung ứng màn hình LED, đèn sân khấu và các thiết bị hiệu ứng chính hãng, chất lượng cao với chi phí hợp lý. Đồng thời, cũng là nhà thi công và tư vấn chuyên nghiệp, cung cấp giải pháp kỹ thuật xuất sắc, đáp ứng nhu cầu đa dạng, linh hoạt của khách hàng.",
    "Từ những khởi đầu khiêm tốn, SKV Lighting may mắn quy tụ được đội ngũ nhân sự tài năng, luôn tận tâm làm việc và cống hiến hết mình để từng bước biến tầm nhìn doanh nghiệp trở thành hiện thực. Cùng với những định hướng đúng đắn từ ban lãnh đạo, sự ủng hộ kiên định từ phía khách hàng và đối tác. Đến nay, SKV Lighting đã dần xây dựng được tên tuổi và phát triển năng động hơn trên thị trường.",
    "Nhìn về tương lai, thị trường có thể mang đến những thách thức mới, nhưng chúng tôi tin rằng với sự đoàn kết và nỗ lực, sẵn sàng thích nghi, đổi mới và phát triển. Xác định “văn hóa doanh nghiệp là nền tảng, giá trị nhân sự là nòng cốt”, SKV Lighting sẽ không ngừng vươn lên để đưa tập thể nhân sự và doanh nghiệp đạt được nhiều bước tiến vững chắc, phát triển hơn nữa.",
    "Để thực hiện điều đó, SKV Lighting luôn cố gắng được hợp tác với các tổ chức, cá nhân trong và ngoài nước, cùng nhau xây dựng mối quan hệ tốt đẹp, lâu dài và bền vững!",
    "Cuối cùng, cho phép tôi đại diện Công ty Cổ phần Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia - SKV Lighting xin được gửi tới Quý đối tác, khách hàng đã, đang và sẽ trở thành những cộng sự tin cậy lời chào trân trọng, lời chúc sức khỏe, thành công và thịnh vượng!",
    "Xin chân thành cảm ơn./.",
  ],
  ketThu: "Trân trọng!",
  // Giữ nguyên chữ ký như trang cũ.
  chuKy: "CEO. Founder: Hồ Xuân Hương",
  anh: { src: "/wp-content/uploads/2023/10/anh-avatar-mr.-hung.jpg", w: 1200, h: 1200, alt: "Mr. Hưng, CEO, Founder SKV Lighting" },
};

/** Sứ mệnh và Giá trị cốt lõi giữ nguyên văn. Tầm nhìn còn mốc 2022 — đã báo cần cập nhật (chưa có bản mới). */
export const DINH_HUONG: { ten: string; van: string }[] = [
  { ten: "Sứ mệnh", van: "Phục vụ khách hàng bằng những sản phẩm chất lượng, có tính thẩm mỹ cao, đồng thời gắn kết khách hàng và doanh nghiệp bằng dịch vụ tận tâm, chu đáo và thân thiện." },
  { ten: "Tầm nhìn", van: "Trở thành doanh nghiệp có chỉ số bán lẻ tốt nhất vào năm 2022 trong ngành, tiên phong định hướng thị trường tiêu dùng với các sản phẩm mới." },
  {
    ten: "Giá trị cốt lõi",
    van: "Với sự nỗ lực, tinh thần đoàn kết của tập thể nhân sự SKV cùng sự ủng hộ đồng hành của các đối tác, doanh nghiệp; chắc chắn SKV chúng tôi sẽ tiếp tục phát triển và đạt được nhiều thành tựu ấn tượng trong tương lai.",
  },
];

/** Văn hóa công ty: sáu giá trị quanh "Nhân" (sơ đồ /wp-content/uploads/2021/05/sodotuchuc-min.jpg). */
export const VAN_HOA = {
  tam: "Nhân",
  giaTri: ["Tâm", "Tốc", "Tín", "Trí", "Tài", "Tầm"],
  anh: { src: "/wp-content/uploads/2021/05/sodotuchuc-min.jpg", w: 1852, h: 1583, alt: "Sơ đồ văn hóa SKV: Tâm, Tốc, Tín, Trí, Tài, Tầm quanh chữ Nhân" },
};

/* ---------- đội ngũ ---------- */
export const DOI_NGU_DAN =
  "Con người luôn là trung tâm trong việc tạo ra sự khác biệt của tổ chức. SKV tự hào với đội ngũ nhân sự năng động, sáng tạo, luôn dốc hết đam mê vào mọi công việc mình làm nhằm mang lại những giá trị tốt nhất cho khách hàng.";

/** Thẻ tên năm 2021 (2000×2000, phần dưới có chữ công ty — hiển thị cắt lấy phần chân dung). Tên, chức danh đọc từ thẻ. */
export const NHAN_SU: { ten: string; vaiTro: string; anh: string }[] = [
  { ten: "Mr. Hưng", vaiTro: "Giám đốc điều hành", anh: "/wp-content/uploads/2021/05/hung-min.jpg" },
  { ten: "Mr. Hải", vaiTro: "Giám đốc chiến lược", anh: "/wp-content/uploads/2021/05/hai-min.jpg" },
  { ten: "Mrs. Dung", vaiTro: "Giám đốc tài chính", anh: "/wp-content/uploads/2021/05/dung-min.jpg" },
  { ten: "Mrs. Phượng", vaiTro: "Thiết kế", anh: "/wp-content/uploads/2021/05/phuong-min.jpg" },
  { ten: "Mrs. Quyên", vaiTro: "Chuyên viên kinh doanh", anh: "/wp-content/uploads/2021/05/quyen-min.jpg" },
  { ten: "Mrs. Hiền", vaiTro: "Chuyên viên kinh doanh", anh: "/wp-content/uploads/2021/05/hien-min.jpg" },
  { ten: "Mr. Giang", vaiTro: "Chuyên viên kỹ thuật", anh: "/wp-content/uploads/2021/05/giang1-min.jpg" },
  { ten: "Mr. Hải", vaiTro: "Chuyên viên kỹ thuật", anh: "/wp-content/uploads/2021/05/hai-1-min.jpg" },
  { ten: "Mr. Quỳnh", vaiTro: "Chuyên viên kỹ thuật", anh: "/wp-content/uploads/2021/05/quynh-min.jpg" },
  { ten: "Mr. Thuận", vaiTro: "Chuyên viên kỹ thuật", anh: "/wp-content/uploads/2021/05/thuan-min.jpg" },
  { ten: "Mr. Quyền", vaiTro: "Chuyên viên kỹ thuật", anh: "/wp-content/uploads/2021/05/quyenn-min.jpg" },
];
export const GHI_CHU_NHAN_SU = "Ảnh và chức danh theo thẻ nhân sự năm 2021.";

/* ---------- tuyển dụng ---------- */
export const TUYEN_DUNG = {
  tieuDe: "Tuyển dụng SKV Lighting",
  dan: "SKV tìm người cùng làm màn hình LED, thiết bị ánh sáng và hiệu ứng sân khấu: kinh doanh, thiết kế đồ họa, marketing.",
  banner: { src: "/wp-content/uploads/2023/12/banner-tuyen-dung.jpg", w: 1902, h: 590, alt: "Tuyển dụng — trang tuyển dụng chính thức của SKV Lighting" },
  gioiThieuTieuDe: "Giới thiệu về Công ty CP Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia (SKV)",
  gioiThieu: [
    "Công ty CP Phát triển Đầu tư Thương mại và Dịch vụ Hồ Gia (SKV) là một trong những đơn vị hàng đầu tại Việt Nam hoạt động trong lĩnh vực màn hình LED, thiết bị ánh sáng và hiệu ứng sân khấu cùng các thiết bị phụ trợ. Chúng tôi tự hào là đối tác tin cậy của nhiều dự án sự kiện lớn và các công trình kiến trúc quan trọng, mang đến không gian ánh sáng và hiệu ứng độc đáo, ấn tượng.",
    "Với đội ngũ chuyên nghiệp và tận tâm, SKV cam kết cung cấp các sản phẩm và dịch vụ chất lượng hàng đầu, đồng thời định hướng phát triển bền vững và sáng tạo trong lĩnh vực thiết bị ánh sáng và hiệu ứng sân khấu.",
  ],
  taiSao: [
    {
      ten: "Môi trường làm việc đa dạng và sáng tạo",
      van: "Tại SKV, chúng tôi đề cao tính đa dạng và khuyến khích sự sáng tạo. Bạn sẽ được tham gia vào những dự án đa dạng, tạo ra những giải pháp ánh sáng và hiệu ứng sân khấu độc đáo, và khám phá những cơ hội sáng tạo mới.",
    },
    { ten: "Đội ngũ đồng nghiệp tận tâm", van: "SKV là nơi quy tụ những nhân tài tận tâm và đam mê. Bạn sẽ làm việc trong môi trường chuyên nghiệp và thân thiện, hỗ trợ và hợp tác với đồng nghiệp giàu kinh nghiệm." },
    {
      ten: "Cơ hội phát triển nghề nghiệp",
      van: "Chúng tôi tin rằng phát triển cá nhân là chìa khóa cho thành công của công ty. SKV cam kết đào tạo và phát triển năng lực cho các thành viên trong đội ngũ, giúp họ nâng cao kỹ năng và khả năng lãnh đạo.",
    },
  ],
  loiIch: [
    { ten: "Chế độ đãi ngộ", van: "SKV luôn đảm bảo đầy đủ các chế độ đãi ngộ theo đúng quy định của Bộ luật Lao động và pháp luật hiện hành." },
    { ten: "Phép năm", van: "Nhân sự sau khi hết thử việc và ký hợp đồng chính thức được nghỉ phép năm 12 ngày/năm theo quy định của pháp luật." },
    { ten: "Đào tạo", van: "SKV có các buổi đào tạo định kỳ về sản phẩm, các khóa học nâng cao để định hướng và nâng cấp đội ngũ." },
    { ten: "Du lịch", van: "Hằng năm công ty tổ chức du lịch nghỉ dưỡng, teambuilding nhằm gắn kết các thành viên trong công ty." },
    { ten: "Bảo hiểm", van: "Nhân viên chính thức được đóng đầy đủ bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp." },
    { ten: "Ăn trưa tại công ty", van: "Công ty nấu cơm trưa cho nhân viên tại công ty, bữa cơm ngon và đầy đủ dưỡng chất như một bữa cơm gia đình." },
  ],
  viTri: [
    {
      ten: "Nhân viên kinh doanh",
      van: "Có kinh nghiệm trong lĩnh vực bán hàng, có khả năng giao tiếp, thuyết phục và chăm sóc khách hàng tốt. Có trách nhiệm trong công việc, có tinh thần hợp tác và làm việc nhóm. Có khả năng làm việc dưới áp lực cao và đạt được chỉ tiêu doanh số.",
      moTa: null as string | null,
    },
    {
      ten: "Thiết kế đồ họa",
      van: "Có bằng cấp liên quan đến thiết kế đồ họa, đa phương tiện hoặc công nghệ thông tin. Có kinh nghiệm trong việc thiết kế. Sử dụng thành thạo các phần mềm thiết kế như Photoshop, After Effects, Premiere Pro… Có óc sáng tạo, khả năng giải quyết vấn đề và làm việc độc lập.",
      moTa: "/ve-skv-lighting/tuyen-dung/thiet-ke-do-hoa/",
    },
    {
      ten: "Nhân viên marketing",
      van: "Nhân viên chạy quảng cáo Google Ads: SKV đang tìm một ứng viên chạy quảng cáo Google Ads có kinh nghiệm và hiểu về digital để quảng bá thương hiệu và sản phẩm của công ty.",
      moTa: null as string | null,
    },
  ],
  lienHe: {
    van: "Nếu bạn đam mê lĩnh vực màn hình LED, thiết bị ánh sáng và hiệu ứng sân khấu, và muốn trở thành một phần của đội ngũ SKV, vui lòng gửi CV và thư xin việc qua email hoặc liên hệ phòng nhân sự.",
    email: "nhansu.hogiahn@gmail.com",
    dienThoai: "0862 711 919",
    tel: "tel:0862711919",
    ket: "Hãy gia nhập SKV - Tinh hoa sân khấu Việt. Nơi hội tụ niềm đam mê sáng tạo và ánh sáng!",
  },
};

/** Hai video công ty trên kênh YouTube SKV (tiêu đề lấy từ YouTube). */
export const VIDEO_CONG_TY = [
  { id: "u8p9nEyi4AM", ten: "SKV Tổng kết 2022" },
  { id: "RB4zDuvECNw", ten: "SKV Tất niên 2023" },
];

/** /ve-skv-lighting/tuyen-dung/thiet-ke-do-hoa/ */
export const VIEC_THIET_KE = {
  tieuDe: "Nhân viên thiết kế đồ họa",
  dan: "SKV đang tìm một ứng viên thiết kế đồ họa có kinh nghiệm, lương hấp dẫn.",
  moTa: [
    "Thiết kế các ấn phẩm trên các kênh marketing (website, Facebook, YouTube) như banner, poster, popup, landing page…",
    "Thiết kế các ấn phẩm in (tờ rơi, brochure, standee, bảng biển, catalogue, saleskit…).",
    "Theo dõi, chịu trách nhiệm về tiến độ và khối lượng công việc.",
    "Hỗ trợ, phối hợp cùng phòng lên ý tưởng thông điệp cho các hoạt động marketing truyền thông.",
    "Thiết kế ảnh bài viết PR, booking báo chí.",
    "Có khả năng edit video cơ bản.",
  ],
  yeuCau: [
    "Tốt nghiệp Cao đẳng trở lên hoặc các trường chuyên ngành thiết kế đồ họa.",
    "Có ít nhất 1 năm kinh nghiệm trong lĩnh vực thiết kế đồ họa.",
    "Sử dụng được các phần mềm Illustrator, Photoshop, Corel (cơ bản).",
    "Có tư duy thẩm mỹ và sáng tạo, nhạy bén với xu hướng thiết kế và ý tưởng độc đáo cho các sản phẩm của công ty trong các chiến dịch marketing.",
    "Tinh thần trách nhiệm cao, có khả năng làm việc nhóm và làm việc độc lập.",
  ],
  cheDo: [
    "Lương thỏa thuận khi phỏng vấn theo năng lực.",
    "Lương tháng 13, thưởng lễ Tết.",
    "Nghỉ các ngày chủ nhật và lễ Tết.",
    "Đảm bảo đầy đủ các chế độ BHXH, BHYT và các quyền lợi khác theo quy định của công ty và pháp luật.",
    "Có cơ hội học tập, phát triển và thăng tiến.",
    "Được làm việc trong một môi trường hiện đại, năng động, bình đẳng và chuyên nghiệp.",
    "Hưởng các ngày phép trong năm.",
  ],
  ungTuyen:
    "Nếu bạn thấy phù hợp với những yêu cầu và đãi ngộ SKV đưa ra, hãy gửi CV ứng tuyển cho công ty. Bạn có thể gửi CV qua email, gọi số phòng nhân sự hoặc nhắn Zalo để được giải đáp mọi thắc mắc.",
  diaChi: "Phố Biển 16-08 và Phố Biển 16-10, dự án Vinhomes Ocean Park 3, Nghĩa Trụ, Hưng Yên",
};

/* ---------- tài nguyên ---------- */
export const TAI_NGUYEN = {
  tieuDe: "Tài nguyên",
  dan: "Catalogue, thông số kỹ thuật và hướng dẫn sử dụng PDF của các thiết bị SKV cung cấp, cùng dữ liệu tải về, video và hỏi đáp.",
};

/** Ảnh cho các mục con của Tài nguyên (trang /tai-nguyen/). */
export const ANH_MUC_TAI_NGUYEN: Record<string, { src: string; w: number; h: number }> = {
  "/download-3/": { src: "/wp-content/uploads/2024/04/Man-hinh-led-chinh-hang.jpg", w: 800, h: 800 },
  "/video/": { src: "/images/home/stage.webp", w: 800, h: 534 },
  "/faq/": { src: "/images/home/booth.webp", w: 800, h: 513 },
  // Rà 28/11 (phiếu 07): ô Tin tức trước không có ảnh, hiện khung xám — ảnh đội ngũ SKV có sẵn.
  "/tin-tuc/": { src: "/images/home/team.webp", w: 800, h: 533 },
};

export const TAI_VE = {
  tieuDe: "Phần mềm, dữ liệu tải về",
  dan: "Trang tổng hợp link tải dữ liệu của các sản phẩm: catalogue, thông số kỹ thuật, phần mềm, hình ảnh, video. Bạn có thể tải về để tham khảo tính năng của từng sản phẩm.",
  muc: [
    {
      ten: "Màn hình LED và phụ kiện",
      van: "Bộ xử lý hình ảnh, card LED, cabin, module và nguồn LED, chia theo hãng.",
      href: "/tai-du-lieu-phu-kien-man-led/",
      anh: "/wp-content/uploads/2024/04/Man-hinh-led-chinh-hang.jpg",
    },
    { ten: "Đèn sân khấu", van: "Moving head, đèn par LED, đèn karaoke, thiết bị điều khiển và phụ kiện.", href: "/tai-du-lieu-den-san-khau/", anh: "/wp-content/uploads/2024/04/Den-san-khau-chuyen-nghiep.jpg" },
    { ten: "Thiết bị hiệu ứng", van: "Máy khói, máy phun tuyết, bong bóng, kim tuyến, lửa, pháo điện, CO2 và dung dịch.", href: "/tai-thiet-bi-hieu-ung/", anh: "/wp-content/uploads/2024/04/Thiet-bi-hieu-ung-san-khau.jpg" },
  ],
};

export const KENH_VIDEO = {
  tieuDe: "Kênh video SKV Lighting",
  dan: "Video về các sản phẩm màn hình LED, đèn sân khấu, thiết bị hiệu ứng, các công trình SKV thực hiện và hướng dẫn sử dụng sản phẩm.",
  danhSach: "UUgCUPJsVVeKOQbrdVF4naBg",
  kenh: "https://www.youtube.com/channel/UCgCUPJsVVeKOQbrdVF4naBg",
};

/* ---------- hỏi đáp ---------- */
export type CauHoiTinh = { hoi: string; dap: string; lienKet?: { nhan: string; href: string }[] };
/**
 * Hỏi đáp dựng từ thông tin đã có căn cứ: chữ trang Về SKV, menu Dịch vụ, danh sách 11 hãng, global Liên hệ (câu có số điện
 * thoại, địa chỉ được ghép lúc dựng trang từ global lien-he — xem TrangHoiDap). Không có số liệu, cam kết hay giá.
 */
export const HOI_DAP_TINH: { nhom: string; id: string; cau: CauHoiTinh[] }[] = [
  {
    nhom: "Sản phẩm và dịch vụ",
    id: "san-pham",
    cau: [
      {
        hoi: "SKV Lighting cung cấp những gì?",
        dap: "Màn hình LED, bộ xử lý hình ảnh, đèn sân khấu, thiết bị hiệu ứng (máy khói, máy tạo tuyết, máy phun lửa…) và phụ kiện sân khấu.",
        lienKet: [{ nhan: "Xem danh mục sản phẩm", href: "/san-pham/" }],
      },
      {
        hoi: "SKV có thi công lắp đặt không?",
        dap: "Có. SKV tư vấn và thi công lắp đặt màn hình LED, đèn sân khấu, hiệu ứng sân khấu cho hội trường, sân khấu sự kiện, quảng cáo, tiệc cưới, quán bar, karaoke. SKV cũng cho thuê và sửa chữa màn hình LED.",
        lienKet: [
          { nhan: "Lắp đặt màn hình LED", href: "/lap-dat-man-hinh-led/" },
          { nhan: "Lắp đặt đèn sân khấu", href: "/lap-dat-den-san-khau/" },
          { nhan: "Sửa chữa màn hình LED", href: "/sua-chua-man-hinh-led/" },
          { nhan: "Cho thuê màn hình LED", href: "/cho-thue-man-hinh-led/" },
        ],
      },
      {
        hoi: "Sản phẩm SKV bán có phải hàng chính hãng không?",
        dap: "Các sản phẩm SKV đưa ra thị trường là hàng chính hãng, có nguồn gốc rõ ràng, nhập khẩu chính ngạch và có chế độ bảo hành.",
      },
      {
        hoi: "SKV cung cấp thiết bị của những hãng nào?",
        dap: "", // ghép danh sách hãng lúc dựng trang
        lienKet: [{ nhan: "Xem các thương hiệu", href: "/thuong-hieu/" }],
      },
      {
        hoi: "Tôi có thể xem công trình SKV đã làm ở đâu?",
        dap: "Trang Dự án tổng hợp các công trình màn hình LED, đèn và sân khấu SKV đã thi công, mỗi công trình có ảnh và mô tả.",
        lienKet: [{ nhan: "Xem dự án", href: "/cong-trinh/" }],
      },
    ],
  },
  {
    nhom: "Báo giá và liên hệ",
    id: "bao-gia",
    cau: [
      {
        hoi: "Làm sao để nhận báo giá?",
        dap: "", // ghép hotline, Zalo lúc dựng trang
        lienKet: [{ nhan: "Trang liên hệ", href: "/lien-he/" }],
      },
      { hoi: "Văn phòng SKV ở đâu?", dap: "" /* ghép địa chỉ từ global lien-he */, lienKet: [{ nhan: "Trang liên hệ", href: "/lien-he/" }] },
    ],
  },
  {
    nhom: "Tài liệu",
    id: "tai-lieu",
    cau: [
      {
        hoi: "Tải catalogue, thông số kỹ thuật ở đâu?",
        dap: "Thư viện tài liệu ở trang Tài nguyên có catalogue, datasheet và hướng dẫn sử dụng PDF, tìm được theo tên, loại tài liệu và hãng. Trang Phần mềm, dữ liệu tải về có link tải theo từng sản phẩm màn hình LED, đèn sân khấu, thiết bị hiệu ứng.",
        lienKet: [
          { nhan: "Thư viện tài liệu", href: "/tai-nguyen/" },
          { nhan: "Phần mềm, dữ liệu tải về", href: "/download-3/" },
        ],
      },
      {
        hoi: "Không thấy tài liệu của thiết bị tôi cần?",
        dap: "Gọi hotline hoặc nhắn Zalo cho SKV, ghi tên và mã thiết bị; kỹ thuật SKV sẽ gửi tài liệu nếu có.",
      },
    ],
  },
  {
    nhom: "Về công ty",
    id: "cong-ty",
    cau: [
      { hoi: "Tên pháp lý của SKV Lighting là gì?", dap: "" /* ghép tên công ty, MST từ global lien-he */ },
      {
        hoi: "SKV có tuyển dụng không?",
        dap: "Trang Tuyển dụng liệt kê các vị trí đang tuyển, chế độ và cách gửi CV.",
        lienKet: [{ nhan: "Xem vị trí đang tuyển", href: "/ve-skv-lighting/tuyen-dung/" }],
      },
    ],
  },
];
