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

c = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
danh_muc = {chuan(ma): (ma, ten, mt) for ma, ten, mt in c.execute("select ma, ten, mo_ta from san_pham") if mt and mt.strip()}

# Báo giá Getfly: cột 11 = Mã SP, 13 = Mô tả (dòng đầu là tiêu đề). Báo giá mới nhất đứng trước → lấy mô tả đầu tiên gặp.
getfly = {}
ws = openpyxl.load_workbook(XLSX, read_only=True, data_only=True).worksheets[0]
for i, r in enumerate(ws.iter_rows(values_only=True)):
    if i == 0 or not r[11] or not r[13]:
        continue
    k = chuan(str(r[11]))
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


KHOA = re.compile(r"(HUB75|cổng mạng|cổng quang|tải tối đa|triệu điểm ảnh|khoảng cách truyền|kênh vào|đầu vào|card đầu)", re.I)


def ngan_tu_danh_muc(ds):
    ra = [0] + [i for i in range(1, len(ds)) if KHOA.search(ds[i])]
    return [ds[i] for i in sorted(ra[:3])]


out = []
for m in MA:
    k = chuan(m)
    if k not in danh_muc:
        print("KHÔNG CÓ TRONG DANH MỤC:", m)
        continue
    ma, ten, mt = danh_muc[k]
    day = dong(mt)
    ngan = dong(getfly[k]) if k in getfly else ngan_tu_danh_muc(day)
    out.append({
        "ma": ma,
        "ten": ten,
        "ngan": ngan,
        "dayDu": day,
        "nguon": "Danh mục sản phẩm phần mềm báo giá SKV (mô tả nhập từ Getfly); bản ngắn "
        + ("theo báo giá Getfly đã gửi khách" if k in getfly else "rút từ danh mục: dòng loại thiết bị, cổng, khả năng tải"),
    })
json.dump(out, open(RA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for x in out:
    print(f"## {x['ma']}  ngắn {len(x['ngan'])} / đầy đủ {len(x['dayDu'])}")
    print("\n".join(x["ngan"]))
