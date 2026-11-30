"""
Tìm "ảnh cam SKV" (ảnh tổng hợp: tên model cam ở đầu, ảnh thiết bị, nhãn model, thông số, logo hãng) cho sản phẩm của một hãng
và đối chiếu tên model in trên ảnh với tên sản phẩm (Mạnh 30/11: "ảnh sản phẩm phải theo 1 form").

Chạy: python -I scripts/anh-cam-skv.py <slug-hãng> <thư-mục-ra>
- Danh sách sản phẩm + ảnh (id media, url) từ API công khai của moi; tệp ảnh từ du-lieu/uploads (bản sao wp-content/uploads).
- Ảnh cam: tỷ lệ điểm cam bão hòa ≥ 6 % (cùng ý với laBannerCam ở src/lib/anhWp.ts). Lấy ảnh cam đầu tiên theo thứ tự thư viện.
- Đối chiếu tên model trên ảnh: xem bằng mắt trên tờ xem (ô đánh số), ghi sai lệch vào doi-chieu.json.
Ra: ket-qua-cam.json + to-xem-cam.jpg (tờ xem nhanh).
"""
import json
import os
import re
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HANG = sys.argv[1] if len(sys.argv) > 1 else "novastar"
RA = sys.argv[2] if len(sys.argv) > 2 else "anh-cam"
GOC = os.path.abspath(os.environ.get("UPLOADS_DIR", "du-lieu/uploads"))
API = "https://moi.skv.lighting/api"
os.makedirs(RA, exist_ok=True)


def lay(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "skv-noi-bo"}), timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


th = lay(f"{API}/thuong-hieu?where[slug][equals]={HANG}&limit=1&depth=0")["docs"][0]
sp = lay(f"{API}/san-pham?where[thuongHieu][equals]={th['id']}&limit=300&depth=1&select[slug]=true&select[ten]=true&select[anh]=true&sort=ten")["docs"]


def tep(url):
    m = re.match(r"^/wp-content/uploads/(.+\.(?:jpe?g|png|webp))$", (url or "").split("?")[0], re.I)
    if not m:
        return None
    f = os.path.join(GOC, urllib.request.url2pathname(m.group(1)))
    return f if os.path.exists(f) else None


def ti_le_cam(f):
    im = Image.open(f).convert("RGB").resize((64, 64))
    a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return float(((r > 200) & (g > 60) & (g < 170) & (b < 90)).mean())


chuan = lambda s: re.sub(r"[^a-z0-9]", "", s.lower().replace("novastar", "").replace("novarstar", ""))

kq = []
for s in sp:
    ma = chuan(s["ten"])
    cam = None
    for a in (s.get("anh") or [])[:8]:
        if not isinstance(a, dict):
            continue
        f = tep(a.get("url"))
        if not f:
            continue
        try:
            tl = ti_le_cam(f)
        except Exception:
            continue
        if tl >= 0.06:
            cam = {"id": a["id"], "url": a["url"], "tep": f, "w": a.get("width"), "h": a.get("height"), "cam": round(tl, 3)}
            break
    if not cam:
        kq.append({"slug": s["slug"], "ten": s["ten"], "trangThai": "khong-co-anh-cam"})
        continue
    # Đối chiếu tên model in trên ảnh: xem bằng mắt trên tờ xem (máy không có OCR) — ghi kết quả vào doi-chieu.json.
    kq.append({"slug": s["slug"], "ten": s["ten"], "trangThai": "can-xem", **{k: cam[k] for k in ("id", "url", "w", "h", "cam")}})

json.dump(kq, open(os.path.join(RA, "ket-qua-cam.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# Tờ xem nhanh: ảnh cam đã tìm, đánh số, tên sản phẩm dưới ảnh.
FONT = ImageFont.truetype("arial.ttf", 18)
co = [k for k in kq if "url" in k]
COT, O = 6, 330
to = Image.new("RGB", (COT * O, ((len(co) + COT - 1) // COT) * (O + 34)), "#dddddd")
ve = ImageDraw.Draw(to)
for i, k in enumerate(co):
    f = tep(k["url"])
    t = Image.open(f).convert("RGB")
    t.thumbnail((O - 10, O - 10))
    x, y = (i % COT) * O, (i // COT) * (O + 34)
    to.paste(t, (x + 5, y + 5))
    ve.text((x + 6, y + O + 4), f"{i + 1}. {k['ten'][:34]}", fill="black", font=FONT)
to.save(os.path.join(RA, "to-xem-cam.jpg"), quality=80)
dem = {t: sum(1 for k in kq if k["trangThai"] == t) for t in ("can-xem", "khong-co-anh-cam")}
print(HANG, len(kq), dem)
