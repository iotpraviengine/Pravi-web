"""
"Dùng kèm" cho màn hình LED (module, cabinet BOE / LEDMAN) theo thuật toán phần mềm báo giá — quyết định 28/11, kế hoạch tuần
30/11–04/12. Cách tính như scripts/thong-so-bao-gia.py (mẫu 3 sản phẩm): chạy tinh_cau_hinh.tinh ở các cỡ màn hội trường hay gặp,
gom card thu, nguồn, bộ xử lý mà bộ tính chọn; thứ tự xen kẽ card → nguồn → bộ xử lý (máy tính chỉ hiện 4 thẻ đầu).

Chạy: python -I scripts/dung-kem-man.py "<goi-FDE>" <danh-sach-slug.txt> <ra.json>
- danh-sach-slug.txt: mỗi dòng một slug sản phẩm màn hình trên web.
- Mã trong dữ liệu tính tìm theo slug (mã chuẩn hoá nằm trong slug); BYH012V1 trong dữ liệu tính tên là "COB1.2". Không tìm thấy
  mã thì bỏ qua (in ra).
"""
import json
import os
import re
import sys

FDE = os.path.abspath(sys.argv[1])
DS = [l.strip() for l in open(os.path.abspath(sys.argv[2]), encoding="utf-8") if l.strip()]
RA = os.path.abspath(sys.argv[3])
sys.path.insert(0, os.path.join(FDE, "cong-cu"))
os.chdir(FDE)
from tinh_cau_hinh import tinh, SAN_PHAM  # noqa: E402

chuan = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
TEN_KHAC = {"byh012v1": "COB1.2"}
# mã dài trước để "BTQ012S" không bị "BTQ012" nuốt; bỏ mã chung chung kiểu "COB LED Module P1.25"
MA_TINH = sorted((m for m in SAN_PHAM if not m.startswith("COB")), key=lambda m: -len(chuan(m)))
CO = {"module": [(2560, 1440), (3840, 2240), (4800, 2720), (5760, 3200), (8000, 4480)]}


def co_man(sp):
    """5 cỡ 16:9 khoảng 3–25 m², bám bội số đơn vị (module hoặc cabinet)."""
    w, h = sp["cabinet_mm"] if sp["loai"] == "cabinet" else sp["module_mm"]
    ra = []
    for rong in (2600, 3800, 4800, 5800, 8000):
        cot = max(1, round(rong / w))
        hang = max(1, round(rong * 9 / 16 / h))
        ra.append((cot * w, hang * h))
    return ra


def slug_model(m):
    if m.startswith("J") or m.startswith("N2"):
        return "g-energy-" + re.sub(r"[^a-z0-9]+", "-", m.lower()).strip("-")
    if m == "H series":
        return "novastar-h2"
    return "novastar-" + re.sub(r"[^a-z0-9]+", "-", m.lower()).strip("-")


def ma_cua(slug):
    s = chuan(slug)
    for k, v in TEN_KHAC.items():
        if k in s:
            return v
    return next((m for m in MA_TINH if chuan(m) in s), None)


out, bo = [], []
for slug in DS:
    ma = ma_cua(slug)
    if not ma:
        bo.append(slug)
        continue
    sp = SAN_PHAM[ma]
    card, nguon, bxl, dem = [], [], [], {}
    for r, c in co_man(sp):
        kq = tinh(ma, r, c)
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
            if i < len(nhom) and slug_model(nhom[i]) not in ds:
                ds.append(slug_model(nhom[i]))
    out.append({"slug": slug, "ma": ma, "dungKem": ds})
json.dump(out, open(RA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "màn có Dùng kèm theo thuật toán; không có mã tính:", len(bo))
for x in bo:
    print("  bỏ:", x)
