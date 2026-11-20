# Contract: API gửi yêu cầu báo giá

`POST /api/bao-gia` — `Content-Type: application/json` (form không JS gửi `application/x-www-form-urlencoded`,
máy chủ trả trang cảm ơn thay vì JSON).

## Yêu cầu

```json
{
  "soDienThoai": "0912 345 678",
  "loaiCongTrinh": "Hội trường",
  "dienTich": "7,5",
  "khiNaoCan": "1–3 tháng tới",
  "trangGui": "/novastar-h5/",
  "website": ""
}
```

- `soDienThoai`: bắt buộc; bỏ khoảng trắng, dấu chấm, gạch, ngoặc, dấu `+` rồi phải khớp `^(0\d{9,10}|84\d{9,10})$`.
  Không phân biệt di động/máy bàn (kỹ thuật chỉ cần gọi lại được).

  | Nhập | Kết quả |
  |---|---|
  | `0912 345 678`, `0912.345.678`, `(024) 3856 1234`, `+84 912 345 678`, `84912345678` | hợp lệ |
  | `912345678` (thiếu 0), `09123`, `0912 345 678 999`, `abc`, để trống | 422 |
- `dienTich`: tùy chọn; số ≥ 0 và ≤ 10.000 (m²); chấp nhận một dấu thập phân `,` hoặc `.`; lưu dạng số. `-5`, `1,2,3`,
  `abc` → 422 với lỗi "Diện tích chỉ nhập số, ví dụ 7,5".
- `loaiCongTrinh` ∈ {`Hội trường`, `Phòng họp`, `Sân khấu, sự kiện`, `Bar, karaoke`, `Tiệc cưới, nhà hàng`,
  `Trường học, cơ quan`, `Ngoài trời, mặt tiền`, `Khác`};
  `khiNaoCan` ∈ {`Càng sớm càng tốt`, `Trong tháng này`, `1–3 tháng tới`, `Đang tham khảo`}; tùy chọn; giá trị khác → 422.
  (Đúng danh sách trong form bản duyệt `scrollcraft/builds/skv-trang-chu/canh-rieng.html` dòng 253, 257; đổi danh sách
  thì sửa form, file này và `data-model.md` cùng lúc.)
- `website`: trường bẫy ẩn — có giá trị thì trả 200 giả nhưng không lưu.

## Form không JavaScript

Gửi `application/x-www-form-urlencoded`: hợp lệ → 303 tới `/lien-he/da-nhan/`; sai → trả lại chính trang form (mã 422)
với giá trị đã nhập, lỗi cạnh từng ô và tóm tắt lỗi ở đầu form.

## Giới hạn tần suất

5 lần/10 phút theo IP lấy từ `CF-Connecting-IP`, **chỉ tin** header này khi yêu cầu đến từ Caddy và Caddy chỉ nhận kết
nối từ dải IP Cloudflare; ngoài ra dùng IP kết nối. Kiểm qua đúng đường Cloudflare → Caddy → Next.

## Phản hồi

| Mã | Khi nào | Thân |
|---|---|---|
| 200 | Đã lưu (email có thể gửi sau) | `{ "ok": true, "thongBao": "Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn." }` |
| 422 | Sai dữ liệu | `{ "ok": false, "loi": { "soDienThoai": "Số chưa đúng. Nhập số di động 10 số (ví dụ 0912 345 678) hoặc số bàn có mã vùng." } }` |
| 429 | Quá 5 lần/10 phút từ một IP | `{ "ok": false, "loi": "Bạn gửi hơi nhanh, thử lại sau ít phút hoặc gọi 0968 240 789." }` |
| 500 | Không lưu được | `{ "ok": false, "loi": "Chưa gửi được. Vui lòng gọi 0968 240 789." }` |

## Bảo đảm

- Lưu vào `yeu-cau-bao-gia` **trước** khi gửi email; email lỗi không làm hỏng phản hồi 200 và được gửi lại.
- Không lưu IP thô; không trả dữ liệu khách trong phản hồi.


## Bổ sung 20/11 — T113 (sườn web SKV mới, "một form, hai ngữ cảnh"; chờ sếp chốt)

Thêm 6 trường **tùy chọn** (máy chủ vẫn chỉ bắt buộc `soDienThoai`, để form trang chủ đã duyệt và trang Liên hệ không đổi):

| Trường | Kiểu | Kiểm |
|---|---|---|
| `hoTen` | chuỗi | ≤ 100 ký tự sau khi bỏ ký tự điều khiển |
| `moTa` | chuỗi | ≤ 2.000 ký tự (giữ xuống dòng) |
| `sanPham` | chuỗi | ≤ 200 ký tự (model quan tâm; trang `/bao-gia/?sp=` điền sẵn) |
| `soLuong` | số nguyên hoặc chuỗi số | 1–999.999 |
| `moiTruong` | một trong: Trong nhà, Ngoài trời, Bán ngoài trời | lưu dạng không dấu |
| `khuVuc` | chuỗi | ≤ 100 ký tự |

Trang `/bao-gia/` (form React và form không JS) yêu cầu thêm `hoTen` và `moTa` ở phía trình duyệt theo đề xuất của sườn.
Sai → 422 với lỗi cạnh ô như các trường cũ. Email gửi sales và tệp CSV có thêm các trường này.
