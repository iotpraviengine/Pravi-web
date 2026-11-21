# Nguồn nội dung trang nhóm và trang giải pháp

Viết 21/11/2026 cho `src/lib/noi-dung-trang.json`. Mỗi ý có số hoặc quy tắc kỹ thuật ghi tệp nguồn và đoạn. Ý định tính chung chung (dùng ở đâu, loại gì) lấy từ mô tả nhóm cũ WordPress, đã viết lại, bỏ câu quảng cáo.

## Ký hiệu nguồn

| Mã | Tệp |
|---|---|
| BOE | `Dựng mô phỏng\Kien thuc san pham uu tien\1 - Man hinh LED BOE.md` (số mục) |
| H | `Dựng mô phỏng\Kien thuc san pham uu tien\2 - Bo xu ly H2 H5 H9.md` |
| P | `Dựng mô phỏng\Kien thuc san pham uu tien\3 - Switcher P10 P20.md` |
| FX | `Dựng mô phỏng\Kien thuc san pham uu tien\4 - May khoi, tuyet, den logo.md` |
| R4, R5 | `Dựng mô phỏng\Dao tao LED\ban-ghi\Recording-4.txt`, `Recording-5.txt` (mốc phút:giây; bản máy chép, sai chính tả nhiều) |
| DT | Tóm tắt đào tạo 04/11: `memory\dao-tao-he-thong-led.md` |
| CAT2 | `Dựng mô phỏng\Tai lieu nguoi moi\ghi-chu-doc\ns-catalog-2026-phan2.md` (NovaStar Catalog 2026, trang) |
| ISE | `Dựng mô phỏng\Tai lieu nguoi moi\ghi-chu-doc\ns-ise2024.md` |
| P80DS | `Dựng mô phỏng\Tai lieu nguoi moi\ghi-chu-doc\ph-datasheet.md`, mục P80 |
| WP | Cột `mo_ta` bảng `nhom_san_pham` (mô tả WordPress cũ), chỉ lấy ý "là gì, dùng ở đâu" |

## Quy tắc dùng chung (nhiều trang lặp lại)

| Ý | Nguồn |
|---|---|
| Chuỗi tín hiệu: nguồn (HDMI, SDI, DVI) → switcher → bộ xử lý → cáp mạng → card nhận → module | R4 01:15–04:37; DT "Chain" |
| P = khoảng cách giữa tâm hai bóng LED liền kề | R4 07:57–08:40 |
| Module phổ biến 320×160 mm; có khổ 250×250, 192×192 | R4 06:05–06:40; BOE 2.3, 2.4 (BTQ030S, BTS060 192×192) |
| Kích thước màn là bội số module; tính qua module, không chia cả màn cho P | DT "Calculation"; H 3.4 dòng cuối |
| Điểm ảnh module = cạnh ÷ P làm tròn xuống; P2.5 → 128×64, P1.538 → 208×104 | DT bước 2; R4 07:11–09:16; BOE 2.3 bảng BTQ (P1.538: 208×104) |
| Cự ly xem tối thiểu (m) = P (mm) | BOE 3.7: spec BTQ012S tr.3 "=PITCH*1", BRY018E, BTX-FL012A, BTS025. Không có trong spec BYH (COB) và BSL; BKY A1 ghi ≥5 m (ngoại lệ, BOE mục 4.10) |
| Một cổng mạng 1G khoảng 650.000 điểm ảnh (8-bit) | R4 01:46, 26:32; DT; H mục 2 bảng thẻ ra (650.000/cổng 8-bit) |
| 10-bit: 325.000 điểm/cổng, giảm một nửa | H 3.4 |
| Số cáp = tổng điểm ÷ 650.000 làm tròn lên, kiểm lại theo số card mỗi cáp; cột lệch phát sinh cáp | DT bước 7–8; R4 26:32 |
| Cáp mạng tối đa 100 m, thực tế ~80 m; HDMI thường 10–20 m | R5 21:49 |
| Cat5e tối thiểu | DT "Site rules"; BOE 3.4 (sổ tay BYH: Cat5e có vỏ chống nhiễu) |
| Xa 100–200 m dùng cặp chuyển quang TX/RX | R5 22:21–23:36 |
| PC → bộ xử lý → màn, khoảng 90% hệ thống ở Việt Nam | R5 21:11 |
| Switcher nối quang thẳng bộ xử lý cùng hệ, bớt thiết bị bớt lỗi | R5 31:48–33:01; DT "Five signal solutions" (5) |
| Màn trong nhà IP30; sáng 450 nit (SMD), 600 nit (COB V1) | BOE 3.1 (dòng Chống nước, Độ sáng) |
| Ngoài trời ≥4.200–5.000 nit, IP65 ở mặt đèn, P2.5–P10 | BOE 1 đoạn 2; BOE 2.4 (BTS080 ≥4200, BTS060 ≥4500, còn lại ≥5000) |
| COB: phủ keo đen, mặt phẳng, lau được; hợp phòng họp, phòng điều hành, showroom, sảnh; P0.9375–1.5625. SMD: bóng hàn lên bo, P1.2–3.9 trong nhà | BOE 1 đoạn 1, 3; BOE 3.1 |
| COB chỉ lau khăn mịn với nước sạch hoặc cồn | BOE 3.1 dòng "Độ cứng, lau"; BOE 3.6 dòng cuối |
| COB bảo trì mặt trước: hút module bằng đầu hút chân không | BOE 3.1 dòng "Bảo trì"; BOE 3.6 |
| Khung chịu 5 lần trọng lượng; chừa ≥0,1 m thông gió; nối đất, điện trở ≤1 Ω | BOE 3.5 gạch 1 |
| Lắp theo sơ đồ lô hàng, lệch thì dữ liệu hiệu chỉnh lệch | BOE 3.5 gạch 2 |
| Cabinet BYH để kho >1 tháng (hoặc mở thùng mà ngắt điện >48 giờ) chạy già hóa 6 giờ | BOE 3.5 gạch cuối |
| Giữ module dự phòng cho sự kiện lớn | BOE 3.6 gạch 1 |
| Tủ điện = số cabinet × công suất tối đa + ≥10%; aptomat loại D | BOE 3.4 gạch 5 |
| Tính công suất theo spec đúng mã | BOE mục 4.6 |
| Haze làm lộ tia đèn và laser | FX 1 "Cách chọn nhanh" (TS H-4S) |
| Dung dịch sai loại → phun nước, tắc | FX 1; FX 3.4 gạch 2 |

## Nhóm (nhom)

- **man-hinh-led**: các ý ở bảng chung (P và cự ly, bội số module, trong nhà/ngoài trời, COB/SMD, 650.000 điểm). Loại trong suốt, dẻo: WP `man-hinh-led-trong-suot`, BOE 1 (BTX-FL).
- **man-hinh-led-trong-nha**: IP30, SMD P1.2–3.9, COB P0.9375–1.5625 (BOE 1, 3.1); ví dụ "ngồi 1,5 m chọn P1.5 trở xuống" là áp quy tắc pitch × 1 (BOE 3.7); lau, bảo trì trước, khung, thông gió, nối đất (bảng chung).
- **man-hinh-led-ngoai-troi**: độ sáng, IP65, P2.5–P10 (BOE 1, 2.4); IP65 chỉ ở mặt đèn (BOE 4.1, áp sang BTS theo BOE 2.4 "IP65 ở mặt đèn"); BTS không kèm nguồn tổng, card nhận (BOE 3.3 gạch 4); MBOX600 Pro "industrial PC + sending card", "unattended scenarios like outdoor fixed screens" (CAT2 trang 65); TB phát theo lịch qua cloud cho quảng cáo (R5 08:55).
- **man-hinh-led-trong-suot**: chỉ câu mở đầu, theo WP. Không có tài liệu kỹ thuật.
- **bo-xu-ly-hinh-anh-va-dieu-khien**: 90% (R5 21:11); 650.000 (R4 01:46); 100/80 m, HDMI 10–20 m (R5 21:49); TX/RX (R5 22:21); nối quang thẳng (R5 31:48–33:01). "Switcher chỉ cần khi nhiều nguồn" là suy luận ghi trong P 1 (dòng "Khi nào chọn").
- **bo-xu-ly-hinh-anh**: VC, VX, H là ba dòng phổ biến cho sự kiện (R5 01:25–02:02; DT "Processors"); VC tối đa 24 cổng, VX 20 (R5 04:47); H2 40, H5 60, H9 100 (R5 05:17; H 1); VC chỉ HDMI vào, VX thêm SDI, monitor, RS-232, quang, dự phòng (R5 03:42–04:15; DT); dòng H khung rút thẻ, thẻ vào HDMI/DP/SDI/quang/IP (H 1, H 2 bảng thẻ vào); nguồn dự phòng H5, H9 (H 2, H 3.6); chỉ đặt ngang, rack (H 3.8); 10-bit 325.000/cổng (H 3.4); "card nhận phải chạy được 10-bit" dựa trên H 3.4 (480.000 với card nhận chỉ định) và câu hỏi mở H 5.10; TU Android, phòng họp, đơn 4K trở xuống (R5 10:01; CAT2 trang 58, 63); TB (R5 08:55).
- **switcher**: P10 6 nguồn, P20 12 nguồn, DP/HDMI dùng một trong hai (P 2 bảng); P10 1 đầu ra 4K, P20 2 ở chế độ Switcher; 8 cổng HDMI không phải 8 màn (P 2, P 3.1, P 4.1); 6 DL = 3 lớp 4K, 12 DL = 6 lớp 4K, 4K chiếm 2 DL, lớp bật viền/bóng/DSK tính MAIN (P 3.2, P 4.7); OPT chỉ ra, 10 km đơn mode, danh sách VX1000, VX600, VX400, H, chỉ NovaStar (P 3.3, P 1, P 4.9); âm thanh P10/P20/P20-DS (P 3.8); "sự kiện nhỏ và vừa" (P 1, Datasheet V2.0.0 tr.1); P80 "sự kiện cỡ vừa đến lớn" (P80DS trang 1).
- **card-led**: NV phổ thông thay DH, MRV, A (R4 35:44–38:20; DT "Receiving cards"); sức tải rộng × cao, module mỗi card (R4 15:54; DT bước 4–6); tải dọc, chuẩn SKV (R4 22:40–23:14); điểm ảnh ảo vùng bậc thang/L (R4 22:40; DT "Site rules"); số card mỗi cáp (DT bước 8); cabinet có card sẵn, tự chọn mã (R4 03:25; BOE 3.3 gạch 1).
- **phu-kien-man-led**: dữ liệu hiệu chỉnh ở flash bo đèn, đọc lại bằng NovaLCT (BOE 3.6 gạch 3); "nên cùng mã" là suy luận; Cat5e, 100/80 m (bảng chung); module dự phòng (BOE 3.6).
- **module-led**: khổ module, điểm ảnh module (bảng chung); module 5 V, HUB75, chưa có nguồn hay card (BOE 3.2 gạch 3, 3.3 gạch 4); sáng ngoài trời/trong nhà (BOE 2.3, 2.4: BTQ ≥450 nit); BTX-FL 6 module một vòng, φ611 mm (BOE 3.7 gạch cuối).
- **cabin-led**: cabinet = khung nhôm đúc chứa module, HUB, nguồn, card nhận (BOE 3.2 gạch 1); tên web lẫn module/cabinet (BOE 3.2 gạch 4); P1.25 480×270, 5 cabinet/cáp (BOE 3.4 gạch 2, phép làm tròn là suy luận ghi trong nguồn); bảo trì trước/sau (BOE 3.1 dòng "Bảo trì"); bản hai card nhận, Ultra dự phòng nguồn và card (BOE 3.3 gạch 2); sơ đồ lô hàng (BOE 3.5); cabinet sân khấu cho thuê BTY (BOE 2.5).
- **nguon-led**: module 5 V, cabinet AC 100–240 V có nguồn trong (BOE 3.3 gạch 1, 5); tủ điện +10%, aptomat D (BOE 3.4 gạch 5); dây 3×2,5 mm², 20 cabinet/dây ở 220 V (BOE 3.4 gạch 4, sổ tay BYH); nối đất ≤1 Ω (BOE 3.5 gạch 1).
- **den-san-khau**: danh sách loại đèn (WP `den-san-khau`); haze cho tia (FX 1); chế độ tự động, cảm ứng nhạc, thủ công, bàn DMX (WP `den-karaoke-ktv`); vai trò follow, par, beam, laser (WP các nhóm con).
- **den-par-led, den-moving-head, den-follow, den-laser**: chỉ câu mở đầu, theo WP từng nhóm; câu "đi cùng haze thì tia hiện rõ" theo FX 1 (TS H-4S) và WP `den-moving-head` ("kết hợp với máy khói").
- **den-chieu-logo**: định nghĩa (FX 1 đoạn 2, FX 2.12 đoạn cuối); trong nhà/ngoài trời, tầm chiếu thường/tối, đứng yên/xoay, G4-TM100 chiếu luân phiên 4 hình, thay phim (FX 2.12). Toàn bộ là mô tả web SKV, chưa có tài liệu hãng; trang chỉ dùng ý định tính, không đưa số W, IP, mét.
- **thiet-bi-dieu-khien**: 1 kênh (DF-1500S) đến 8–16 kênh (DSK-1500V 8, DSK-1600VM 16) (FX 2.2, 2.6, 3.2); nối DMX thì điều khiển tại máy mất tác dụng, DMX ưu tiên hơn remote (FX 3.2, HDSD H-7D, DJ-700); U5, U5 Pro, U5 MINI, PixelFlow, Stream Deck (P 2 "Giống nhau cả ba máy", P 3.5).
- **thiet-bi-hieu-ung-san-khau**: chọn khói (FX 1); dung dịch đúng loại (FX 3.4); 1.500 W (DF-1500S), 3.500 W (H-22V), 9.000 W (H-X4 DMX), không nối dimmer, ổ nối đất (FX 2.2, 2.6, 3.1, 3.5 "Điện"); sàn trơn, lót bông thấm, 50 cm, không dùng phòng kín (FX 3.5); DMX, PT-1500 và A-1/A-1S không có DMX (FX 3.2).
- **may-tao-khoi**: các loại khói, khói đứng thay CO2 trong một số trường hợp (FX 2.1, TS H-7D); fog 15–50 giây, khói đứng 7–10 giây mỗi đợt (FX 2.1, 3.1); nóng 4–9,5 phút, haze 50 giây–3,5 phút (FX 2.1, 3.1); khói thấp siêu âm, đá khô thông gió, găng (FX 2.1, 3.5 "Thông gió"); trong nhà/ngoài trời, không nhúng nước (FX 3.5 "Chống mưa").
- **may-phun-tuyet**: H-SIP7 IP55 vỏ inox, SNOW-1500 không chống nước (FX 2.11); tầm 6 m (SNOW-1500, cao), 20 m khi không gió (H-SIP7); khung chịu ≥1,5 lần, dây an toàn (FX 3.5 "Điện và lắp đặt"); PRO-X/X.3 dễ tan, X.2 nằm lâu, X.4 chống đông -10°C (FX 2.8); sàn trơn, không ăn được (FX 3.5); vệ sinh nước sạch, tránh bơm khô (FX 3.3).
- **may-phun-bong-bong**: hai bình riêng, không trộn (FX 2.7 D-WP2/WP-4, FX 3.4 gạch cuối); rửa miệng phun (FX 3.3, HDSD D-WP2 tr.11); sàn trơn (FX 3.5); quạt DMX DFA-1 (FX 2.7).
- **may-phun-kim-tuyen, may-phun-lua, may-phun-phao-dien**: chỉ câu mở đầu, theo WP.
- **may-phun-co2**: mở đầu theo WP; câu khói đứng thay CO2 theo FX 2.1 (TS H-7D "ideal replacement of stationary CO2 jet in some cases").
- **thiet-bi-phu-tro**: danh sách vật tư (WP); sai loại gây tắc, phun nước (FX 3.4); bảo quản khô mát, xa trẻ em, không uống, rửa mắt (FX 3.5 "Dung dịch", SDS Antari).
- **dung-dich-tao-khoi**: D-01, D-03, PRO-V, PRO-C, PRO-J, PRO-H1L theo loại máy (FX 2.8, 3.4); không lẫn nền nước/dầu (FX 4.3); không cho chất dễ cháy (FX 3.4 gạch cuối); tan nhanh (PRO-V) và lưu lâu (D-03, PRO-C) (FX 2.8).
- **dung-dich-tao-tuyet**: PRO-X, X.2, X.3, X.4 (FX 2.8); an toàn (FX 3.5 "Dung dịch").
- **dung-dich-tao-bong-bong**: PRO-PW, hai bình riêng (FX 2.7, 3.4); rửa miệng phun (FX 3.3).
- **gas-phun-lua, giay-ban-kim-tuyen, thuoc-phao-dien**: chỉ câu mở đầu, theo WP.

## Giải pháp (giaiPhap)

- **man-hinh-led-hoi-truong**: P theo hàng ghế đầu (BOE 3.7); VC, 650.000/cổng (bảng chung, R5 04:47); card NV, tải dọc (R4 22:40–23:14, 35:44); 80 m (R5 21:49); P10 6 nguồn, P20 12 nguồn, 2 đầu ra 4K (P 2); VX có cổng quang (R5 04:15; P 3.3); dự phòng nguồn vào (P 3.6); dòng H khi vượt VX (H 1). Lưu ý: tính qua module (DT), 80–100 m và HDMI 10–20 m (R5 21:49), sơ đồ lô hàng và già hóa 6 giờ (BOE 3.5).
- **man-hinh-led-phong-hop**: COB P0.9375–P1.5625, hợp phòng họp (BOE 1, 3.7); TU Android, HDMI, phần mềm họp (Zoom, Teams), đơn 4K trở xuống (CAT2 trang 58, 63; ISE dòng 239; R5 10:01); bảo trì mặt trước (BOE 3.1); VX với RS-232, "bấm một nút bật cả phòng" (R5 03:42–04:15); bản hai card nhận (BOE 3.3). Lưu ý: pitch × 1 (BOE 3.7), lau COB (BOE 3.1), bảo trì trước (BOE 3.1).
- **man-hinh-led-san-khau**: P10 6 nguồn 1 đầu ra 4K, P20 12 nguồn 2 đầu ra 4K (P 2); P80 (P80DS); OPT 10 km đơn mode, nối VX/H (P 3.3); dự phòng nguồn vào, dự phòng thiết bị (P 3.6); VC/VX 20–24 cổng, H2 40, H5 60, H9 100, nguồn dự phòng H5/H9 (R5 04:47–05:17; H 1, 2); haze cho tia (FX 1). Lưu ý: P 4.1, P 4.9, P 3.6.
- **man-hinh-led-su-kien**: VC/VX (R5 03:42); Cat5e, 80 m (bảng chung); module và card dự phòng (BOE 3.6); 100–200 m, TX/RX (R5 22:21–23:36); ngoài trời 4.200–5.000 nit, IP65 (BOE 2.4); P20 nhận 12G-SDI (P 2). Lưu ý: HDMI 10–20 m (R5 21:49), dự phòng (BOE 3.6), tủ điện +10%, aptomat D (BOE 3.4).
- **man-hinh-led-quang-cao**: BTS P2.5–P10, ≥4.200 nit, IP65 mặt đèn (BOE 2.4); MBOX600 Pro (CAT2 trang 65); TB phát theo lịch qua cloud (R5 08:55); nguồn 5 V, card nhận mua riêng (BOE 3.3); BSL cho cửa hàng, bản ≥3.500 nit (BOE 1 đoạn 2, 2.3, 3.7); TU cho trưng bày, quảng cáo (CAT2 trang 58). Lưu ý: 450–600 nit trong nhà (BOE 3.1), IP65 mặt đèn (BOE 4.1), nối đất, aptomat D (BOE 3.4, 3.5).
- **man-hinh-led-karaoke-bar**: COB mặt phẳng, lau được (BOE 1, 3.1); PC → VC (R5 21:11); DJ-200, DFZ-800, DFZ-2100 cho quán bar, KTV (FX 2.1 hàng "Haze nền nước", 2.3); moving head, laser (WP). Lưu ý: dung dịch (FX 3.4); 40 giờ, 35% giấm + 65% nước cất (FX 3.3 gạch 1); 50 cm, không che miệng phun, khe gió (FX 3.5).
- **den-karaoke-ktv**: chế độ tự động, cảm ứng nhạc, DMX (WP `den-karaoke-ktv`); DJ-200 treo tường, điều khiển hồng ngoại (FX 2.3); DJ-700, DFZ-800 có DMX 2 kênh (FX 2.3); kênh DMX khác nhau (FX 3.2). Lưu ý: haze cho tia (FX 1); chạy thử mỗi tháng, vệ sinh 40 giờ (FX 3.3).

## Chỗ cần kỹ thuật xem lại

1. Quy tắc "cự ly xem tối thiểu (m) = P (mm)" chỉ có trong spec BOE dòng SMD và ngoài trời; trang viết như quy tắc chung cho mọi màn. BKY A1 ghi ≥5 m cho P1.25 (BOE 4.10), BYH không ghi (BOE 5.10).
2. "Màn trong nhà 450–600 nit", "ngoài trời 4.200–5.000 nit", "IP30/IP65" lấy từ spec BOE, viết thành mức chung cho nhóm.
3. Tủ điện +10%, aptomat loại D, nối đất ≤1 Ω, dây 3×2,5 mm² lấy từ sổ tay BYH (màn COB), áp cho trang nguồn LED, sự kiện, quảng cáo.
4. "Card nhận phải chạy được 10-bit": chưa biết mã card nhận nào của SKV chạy 10-bit (H 5.10).
5. Đèn chiếu logo chỉ có mô tả web SKV; các ý định tính (chế độ xoay, thay phim, chống nước) cần kỹ thuật xác nhận.
6. "Mỗi cáp gánh 5 cabinet P1.25" là phép chia làm tròn xuống, sổ tay hãng không nói làm tròn thế nào (BOE 3.4).
7. Trường `luuY` của trang giải pháp hiện chưa thấy chỗ hiển thị trong `TrangNhomSanPham.tsx` (chỉ có `cauHinh` và `cachChon`).

## Sửa 21/11 (rà soát)

Các con số chỉ có trong tài liệu của một dòng BOE (độ sáng 450–600 / 4.200–5.000 nit, IP30/IP65, aptomat loại D, dự phòng 10%, dây 3×2,5 mm², 20 cabinet một dây, nối đất ≤1 Ω, khung chịu 5 lần trọng lượng, thông gió 0,1 m, 10-bit tải một nửa) không còn viết thành luật chung: chỗ cần con số ghi rõ "ví dụ các dòng BOE", còn lại viết theo nguyên tắc và dẫn về tài liệu lắp đặt của đúng dòng.

