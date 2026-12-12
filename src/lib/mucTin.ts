/**
 * Mục tin hiển thị trên /tin-tuc/ (Mạnh 12/12): Giải pháp · Hoạt động công ty · Triển lãm · Kiến thức sản phẩm · Khác.
 * 773/861 bài chưa gắn chuyên mục trong CSDL nên mục được suy ra LÚC HIỂN THỊ từ tiêu đề + chuyên mục sẵn có; không ghi vào
 * CSDL (không cập nhật CSDL bằng suy đoán). Khi biên tập gắn chuyên mục chuẩn thì thay hàm này bằng đọc trường trong CMS.
 * Thứ tự xét: Triển lãm → Hoạt động công ty → Giải pháp → Kiến thức sản phẩm → Khác (bài thi công gian hàng triển lãm vào Triển lãm).
 */
export type KhoaMucTin = "giai-phap" | "hoat-dong" | "trien-lam" | "kien-thuc" | "khac";

export const MUC_TIN: readonly { khoa: KhoaMucTin; ten: string; dan: string }[] = [
  { khoa: "giai-phap", ten: "Giải pháp", dan: "Tư vấn giải pháp theo không gian và công trình SKV đã thi công." },
  { khoa: "hoat-dong", ten: "Hoạt động công ty", dan: "Tin từ SKV: hợp tác, phân phối chính hãng, thông báo, đời sống công ty." },
  { khoa: "trien-lam", ten: "Triển lãm", dan: "Gian hàng SKV và các hãng tại triển lãm thiết bị sân khấu, màn hình LED." },
  { khoa: "kien-thuc", ten: "Kiến thức sản phẩm", dan: "Hướng dẫn chọn, so sánh, đánh giá và vận hành thiết bị." },
  { khoa: "khac", ten: "Khác", dan: "Tin thị trường, xu hướng công nghệ và các tin còn lại." },
];

const bo = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

// Mẫu viết không dấu, so trên tiêu đề đã bỏ dấu.
const TRIEN_LAM = /trien lam|plase|infocomm|prolight|\bisle\b|npse|\bexpo\b|gian hang|wedding fair|\bshow \d{4}|hoi cho/;
// Hoạt động của chính công ty: từ dễ trùng (khai trương, du lịch, chứng nhận…) phải đi kèm SKV.
const HOAT_DONG =
  /thong bao|lich nghi|nghi tet|nghi le|sinh nhat|phu nu|\b20\/10\b|\b8\/3\b|tap the|dai gia dinh|team ?building|tuong nho|tat nien|year end|tuyen dung|talkshow|tiep doi tac|tham quan va lam viec|nha phan phoi|phan phoi chinh hang|ky ket|skv .*(khai truong|du lich|chung nhan|tong ket|chuc mung|han hoan|tri an|mung|dai ly|hop tac)/;
// Giải pháp chắc chắn: công trình thật, tư vấn giải pháp theo không gian.
const GIAI_PHAP_MANH =
  /thi cong .* tai |lap dat .* tai |lap rap .* cho |ban giao|du an|cong trinh|cung cap .* (cho|tai) |^\W*giai phap|\[tu van\] giai phap|giai phap man hinh led (cho|quan|san|trung tam|chuyen dung)/;
const KIEN_THUC_MANH = /\?\s*$|goc nhin|la gi|review|so sanh|danh gia|huong dan|\bcach\b|bao gia|bang gia|the nao|yeu to|soi can canh|hieu het|giai dap|khi (mua|chon|su dung|lap)/;
const GIAI_PHAP_YEU = /giai phap|\[tu van\]|thi cong/;
const KIEN_THUC =
  /tim hieu|luu y|kinh nghiem|tong hop|\btop \d|nen (dung|chon|mua|su dung)|tai sao|vi sao|su khac biet|khac nhau|thong so|quy trinh|\bbuoc\b|uu (diem|va nhuoc)|nhuoc diem|goc hoi|hoi dap|cam nang|phan loai|ung dung|nguyen ly|cau tao|chuc nang|cong nang|phan mem|ket noi|bao tri|bao duong|meo|chon |lua chon|gioi thieu|kham pha|dac tinh|dac diem|tinh nang|thong tin|gia bao nhieu|mua o dau|chinh hang|man hinh led|den san khau|may (phun|tao) |bo xu ly|novastar|pixelhue|cabin|module|hieu ung/;

export function phanMucTin(tieuDe: string, cmSlugs: readonly string[] = []): KhoaMucTin {
  const t = bo(tieuDe);
  if (TRIEN_LAM.test(t)) return "trien-lam";
  if (cmSlugs.includes("hoat-dong-doanh-nghiep") && !KIEN_THUC_MANH.test(t)) return "hoat-dong";
  if (HOAT_DONG.test(t)) return "hoat-dong";
  if (cmSlugs.includes("du-an-thi-cong") || GIAI_PHAP_MANH.test(t)) return "giai-phap";
  if (KIEN_THUC_MANH.test(t)) return "kien-thuc";
  if (cmSlugs.includes("giai-phap") || GIAI_PHAP_YEU.test(t)) return "giai-phap";
  if (KIEN_THUC.test(t)) return "kien-thuc";
  return "khac";
}

export const laKhoaMucTin = (s: unknown): s is KhoaMucTin => typeof s === "string" && MUC_TIN.some((m) => m.khoa === s);
