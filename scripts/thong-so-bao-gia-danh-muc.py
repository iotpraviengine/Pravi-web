"""
Thông số cho báo giá của THIẾT BỊ (bộ xử lý, card, bộ chuyển quang, nguồn…) theo đúng cách đội kinh doanh ghi trong báo giá
thật (Mạnh 01/12: "thông số làm cho báo giá chưa đúng", gửi bản xuất Getfly "danh sách báo giá có sản phẩm").

Chạy: python -I scripts/thong-so-bao-gia-danh-muc.py <bao-gia.db của phần mềm báo giá> <bản xuất Getfly .xlsx> <ra.json> <mã>...

- Bản đầy đủ = mô tả của sản phẩm trong danh mục phần mềm báo giá SKV (bảng san_pham, nhập từ Getfly 25–26/11): các dòng
  "- …" tiếng Việt, đúng như ô Thông số của dòng hàng khi chọn sản phẩm từ danh mục.
- Bản ngắn = mô tả 3 dòng mà kinh doanh đã dùng trong báo giá Getfly gần nhất có mã đó (nếu có); không có thì lấy dòng đầu
  (thiết bị là gì) + các dòng về cổng, khả năng tải, khoảng cách truyền, đầu vào (đúng thứ tự trong danh mục), tối đa 3 dòng.
- Chỉ đọc cột mã / tên / mô tả sản phẩm của bản xuất Getfly; không đọc, không ghi thông tin khách hàng.
Màn hình LED (tính theo m²) không có trong danh mục — giữ khối thông số của bộ "Tính màn LED" (scripts/thong-so-bao-gia.py).
"""
import json
import re
import sqlite3
import sys

import openpyxl

DB, XLSX, RA, *MA = sys.argv[1:]
chuan = lambda s: re.sub(r"[^a-z0-9]", "", (s or "").lower())
# Đối số: các mã danh mục, hoặc một tệp .json [{"slug": "...", "ma": "<mã đúng như danh mục>"}] (ghép sẵn, đã kiểm hãng).
CAP = json.load(open(MA[0], encoding="utf-8")) if len(MA) == 1 and MA[0].endswith(".json") else [{"slug": None, "ma": m} for m in MA]
HANG = ["novastar", "pixelhue", "djpower", "genergy", "muxwave", "boe", "ledman", "yellowriver", "pravi", "skv"]
hang_cua = lambda ten: next((h for h in HANG if h in chuan(ten)), "")

c = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
# Tra theo mã ĐÚNG như danh mục (chuẩn hoá có thể trùng: NovaStar "H9" và DJPower "H-9"); dự phòng: chuẩn hoá, chỉ khi duy nhất.
danh_muc = {ma: (ma, ten, mt) for ma, ten, mt in c.execute("select ma, ten, mo_ta from san_pham") if mt and mt.strip()}
theo_chuan = {}
for ma in danh_muc:
    theo_chuan.setdefault(chuan(ma), []).append(ma)

# Báo giá Getfly: cột 11 = Mã SP, 12 = Tên, 13 = Mô tả (dòng đầu là tiêu đề). Báo giá mới nhất đứng trước → lấy mô tả đầu tiên
# gặp cho mỗi (mã chuẩn hoá, hãng). Chỉ đọc 3 cột sản phẩm.
getfly = {}
ws = openpyxl.load_workbook(XLSX, read_only=True, data_only=True).worksheets[0]
for i, r in enumerate(ws.iter_rows(values_only=True)):
    if i == 0 or not r[11] or not r[13]:
        continue
    k = (chuan(str(r[11])), hang_cua(str(r[12] or "")))
    mt = str(r[13]).strip()
    # chỉ lấy mô tả dạng gạch đầu dòng (bỏ đoạn văn giới thiệu dài)
    if k not in getfly and mt.startswith("-"):
        getfly[k] = mt


def dong(mt):
    """Tách mô tả thành các dòng "- …" (mô tả Getfly đôi khi viết liền trên một dòng: "- a - b - c")."""
    mt = mt.replace("\r", "")
    ds = [d.strip() for d in mt.split("\n") if d.strip()]
    if len(ds) == 1 and ds[0].count(" - ") >= 1:
        ds = ["- " + x.strip() for x in re.split(r"(?:^|\s)-\s", ds[0]) if x.strip()]
    return [d if d.startswith("- ") else "- " + d.lstrip("-• ").strip() for d in ds]


# Dòng khóa hạng 1 (điều quyết định chọn thiết bị: cổng ra, khả năng tải, khoảng cách truyền), hạng 2 (đầu vào, card).
KHOA_1 = re.compile(r"(tải tối đa|triệu điểm ảnh|khoảng cách truyền|HUB75|nhóm dữ liệu|^- (tối đa )?\d+ (đầu vào|kênh))", re.I)
KHOA_2 = re.compile(r"(^- đầu vào|card đầu (vào|ra)|^- \d+ cổng (mạng|quang))", re.I)


def ngan_tu_danh_muc(ds):
    """Dòng đầu (thiết bị là gì) + 2 dòng khóa (hạng 1 trước hạng 2, cùng hạng theo thứ tự danh mục); thiếu thì lấy dòng kế
    tiếp. Giữ nguyên câu chữ của danh mục (không cắt đơn vị, điều kiện), in theo thứ tự danh mục."""
    h1 = [i for i in range(1, len(ds)) if KHOA_1.search(ds[i])]
    h2 = [i for i in range(1, len(ds)) if KHOA_2.search(ds[i]) and i not in h1]
    chon = [0] + (h1 + h2)[:2]
    for i in range(1, len(ds)):
        if len(chon) >= 3:
            break
        if i not in chon:
            chon.append(i)
    return [ds[i] for i in sorted(chon)]


out = []
for cap in CAP:
    m = cap["ma"]
    if m not in danh_muc:
        ds_ma = theo_chuan.get(chuan(m), [])
        if len(ds_ma) != 1:
            print("KHÔNG CÓ TRONG DANH MỤC (hoặc trùng mã):", m, ds_ma)
            continue
        m = ds_ma[0]
    ma, ten, mt = danh_muc[m]
    day = dong(mt)
    kg = (chuan(ma), hang_cua(ten))
    ngan = dong(getfly[kg]) if kg in getfly else ngan_tu_danh_muc(day)
    out.append({
        "slug": cap["slug"],
        "ma": ma,
        "ten": ten,
        "ngan": ngan,
        "dayDu": day,
        "nguon": "Danh mục sản phẩm phần mềm báo giá SKV (mô tả nhập từ Getfly); bản ngắn "
        + ("theo báo giá Getfly đã gửi khách" if kg in getfly else "rút từ danh mục: dòng loại thiết bị, cổng, khả năng tải"),
    })
json.dump(out, open(RA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "sản phẩm;", sum(1 for x in out if "Getfly đã gửi" in x["nguon"]), "bản ngắn theo báo giá Getfly")
for x in out[:int(__import__("os").environ.get("IN", "0"))]:
    print(f"## {x['ma']}  ngắn {len(x['ngan'])} / đầy đủ {len(x['dayDu'])}")
    print("\n".join(x["ngan"]))
