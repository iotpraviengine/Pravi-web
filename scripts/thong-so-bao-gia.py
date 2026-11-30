"""
Thông số cho báo giá + "Dùng kèm" của sản phẩm web, lấy từ gói báo giá FDE (bao-gia-skv/vendor/goi-FDE) — kế hoạch tuần
30/11–04/12, quyết định 28/11: thông số và dùng kèm theo thuật toán phần mềm báo giá, không nhập tay.

Chạy: python -I scripts/thong-so-bao-gia.py "<đường dẫn goi-FDE>" src/migrations/du-lieu/bao-gia/thong-so.json

Mỗi sản phẩm:
- `dayDu`: các dòng "Nhãn: giá trị" của khối thông số tiếng Việt (du-lieu/hang/<hãng>/thong-so/<MÃ>.json). Phần phụ thuộc
  kích thước màn của từng báo giá ({rong}, {so_module}, {kw_tb}…) bị bỏ theo từng đoạn "; " — trang sản phẩm không có kích
  thước màn. Dòng `can_soat` (cấu hình riêng của báo giá gốc, ví dụ số cổng card H2) bị bỏ.
- `ngan`: 6–8 dòng như ô "Tính màn LED" của phần mềm báo giá (app/led.py chon_y_thong_so): màn theo thứ tự ưu tiên, thiết bị
  khác lấy 6 dòng đầu. Khác duy nhất: đầu bản ngắn luôn là dòng Hãng/Model, và màn thêm "Khoảng cách điểm ảnh" thay cho
  "Độ phân giải" (độ phân giải cần kích thước màn).
- `dungKem`: chạy tinh_cau_hinh.tinh ở các cỡ màn hội trường hay gặp (16:9, ~3–25 m²) và gom card thu, nguồn, bộ xử lý mà
  thuật toán chọn; card thu module lấy đủ bảng tải card của hãng (bang_tai_card_crm).
"""
import json
import os
import re
import sys

FDE = os.path.abspath(sys.argv[1])
RA = os.path.abspath(sys.argv[2])  # trước os.chdir(FDE) bên dưới
sys.path.insert(0, os.path.join(FDE, "cong-cu"))
os.chdir(FDE)
from tinh_cau_hinh import tinh, SAN_PHAM, CARD  # noqa: E402

# slug web → (hãng, tệp khối thông số, mã trong dữ liệu tính | None, loại)
SAN_PHAM_WEB = {
    "novastar-h2": ("novastar", "H2", None, "thiet-bi"),
    "cabin-led-boe-byh012v1-p1-25": ("boe", "BYH012V1", "COB1.2", "man"),
    "module-led-boe-btq025": ("boe", "BTQ025", "BTQ025", "man"),
}
# Cỡ màn thử (mm): bội số module 320×160 và cabinet 600×337,5, gần 16:9.
CO_MODULE = [(2560, 1440), (3840, 2240), (4800, 2720), (5760, 3200), (8000, 4480)]
CO_CABINET = [(3000, 1687.5), (3600, 2025), (4800, 2700), (6000, 3375), (9600, 5400)]
# Thiết bị dùng kèm không do bộ tính chọn: H2 nhận dải trên VC24 Pro (bộ tính báo "H series"), card thu theo bảng card
# của bộ tính; báo giá gốc của khối H2 là "2 màn BYH012V1 3000×1687,5 + H2".
DUNG_KEM_THEM = {"novastar-h2": ["NV7516", "NV7512", "NV7508", "@cabin-led-boe-byh012v1-p1-25"]}


def slug_model(m):
    m = m.strip()
    if m.startswith("@"):
        return m[1:]
    if m.startswith("J") or m.startswith("N2"):
        return "g-energy-" + re.sub(r"[^a-z0-9]+", "-", m.lower()).strip("-")
    if m == "H series":
        return "novastar-h2"
    return "novastar-" + re.sub(r"[^a-z0-9]+", "-", m.lower()).strip("-")


UU_TIEN_MAN = [("Hãng sản xuất",), ("Khoảng cách điểm ảnh",), ("Loại LED", "Công nghệ"), ("Kích thước cabinet", "Kích thước module"),
               ("Driver IC", "Tần số quét"), ("Thang xám",), ("Độ sáng",), ("Cấp bảo vệ",)]


def bo_bien(dong):
    """'Nhãn: a; b {x}; c' → 'Nhãn: a; c'. Cả dòng phụ thuộc biến → None."""
    if ":" not in dong:
        return None if "{" in dong else dong
    nhan, gt = dong.split(":", 1)
    if "{" in nhan:
        return None
    con = [p.strip() for p in gt.split(";") if p.strip() and "{" not in p]
    return f"{nhan}: {'; '.join(con)}" if con else None


def dong_khoi(hang, ma):
    k = json.load(open(os.path.join("du-lieu", "hang", hang, "thong-so", f"{ma}.json"), encoding="utf-8"))
    # can_soat: "Ngõ vào: 04 cổng HDMI 2.0 … và Ngõ ra màn LED: 20 cổng RJ45 … là cấu hình…" → mỗi đoạn trước "…" là đầu
    # một dòng cấu hình riêng của báo giá gốc.
    bo = [m.strip() for c in k.get("can_soat", []) for m in re.findall(r"(?:^|và\s+)([^…]+?)\s*…", c)]
    ra = []
    for d in k["dong"]:
        if any(d.startswith(b) for b in bo if b):
            continue
        x = bo_bien(d)
        if x:
            ra.append(x)
    return k, ra


def ban_ngan(dong, loai):
    if loai != "man":
        return dong[:6]
    ra = []
    for nhom in UU_TIEN_MAN:
        for d in dong:
            if d.startswith(nhom) and d not in ra:
                ra.append(d)
                break
    return ra[:8]


def dung_kem(slug, ma_tinh):
    """Thứ tự xen kẽ card → nguồn → bộ xử lý (máy tính chỉ hiện 4 thẻ đầu của mục Dùng kèm — mẫu đã duyệt): card hay được chọn
    nhất trước, bộ xử lý theo cỡ màn từ nhỏ tới lớn."""
    card, nguon, bxl = [], [], []
    if ma_tinh:
        sp = SAN_PHAM[ma_tinh]
        dem = {}
        for r, c in CO_CABINET if sp["loai"] == "cabinet" else CO_MODULE:
            kq = tinh(ma_tinh, r, c)
            if kq["card"]:
                dem[kq["card"]["model"]] = dem.get(kq["card"]["model"], 0) + 1
            if kq["ma_nguon"] and kq["ma_nguon"] not in nguon:
                nguon.append(kq["ma_nguon"])
            if kq["bo_xu_ly"]["model"] not in bxl:
                bxl.append(kq["bo_xu_ly"]["model"])
        card = sorted(dem, key=lambda m: -dem[m]) + [m for m in (sp.get("bang_tai_card_crm") or {}) if m not in dem]
    ds = []
    for i in range(max(len(card), len(nguon), len(bxl))):
        for nhom in (card, nguon, bxl):
            if i < len(nhom):
                ds.append(nhom[i])
    ds += DUNG_KEM_THEM.get(slug, [])
    ra = []
    for m in ds:
        s = slug_model(m)
        if s != slug and s not in ra:
            ra.append(s)
    return ra


out = []
for slug, (hang, ma, ma_tinh, loai) in SAN_PHAM_WEB.items():
    k, day_du = dong_khoi(hang, ma)
    out.append({
        "slug": slug,
        "ma": ma,
        "nguon": f"Khối thông số tiếng Việt {k['hang']} {ma} của phần mềm báo giá SKV (gói FDE, báo giá gốc ngày {k['nguon']['ngay_file']})",
        "ngan": ban_ngan(day_du, loai),
        "dayDu": day_du,
        "dungKem": dung_kem(slug, ma_tinh),
    })
os.makedirs(os.path.dirname(RA), exist_ok=True)
print(json.dumps([{**x, "ngan": len(x["ngan"]), "dayDu": len(x["dayDu"])} for x in out], ensure_ascii=False, indent=1))
json.dump(out, open(RA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
