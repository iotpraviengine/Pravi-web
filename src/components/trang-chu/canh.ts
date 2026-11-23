/* eslint-disable */
/* Trang chủ bản "từng cảnh": video đầu trang chạy liên tục, soi điểm ảnh, đèn sân khấu bật dần theo cuộn.
   Sắp lại 23/11: bỏ khung sản phẩm động (gộp vào lưới nhóm sản phẩm), dải ảnh công trình chạy ngang, màn LED hotline
   và form cuối trang (form đầy đủ ở /bao-gia/). */
// @ts-nocheck — mã vanilla của bản duyệt, chép nguyên để giữ đúng hành vi đã duyệt.
/**
 * Hiệu ứng trang chủ "từng cảnh" (T054) — chép từ Thiết kế web SKV/scrollcraft/builds/skv-trang-chu/canh.js (v17).
 * Thay đổi so với bản duyệt: đường dẫn ảnh /trang-chu/; chạy khi client component gắn (không đợi sự kiện load nếu đã qua);
 * form gửi thật tới /api/bao-gia (contracts/bao-gia-api.md), tên ô theo hợp đồng.
 */
let daChay = false;
export function khoiDongCanh() {
  if (daChay) return;
  daChay = true;
  var d = document, root = d.documentElement;
  if (window.__skvTinh) return;   // đã về bản tĩnh (giám sát ở layout) — không bật lại
  root.classList.add('js');
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SMALL = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ramp(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  var vw = 0, vh = 0, dpr = 1, raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function srcOf(v) { return (SMALL && v.getAttribute('data-src-m')) || v.getAttribute('data-src'); }
  function loadVid(v, cb) {
    if (RM) return; if (v._loaded) { if (cb && v._ready) cb(); return; } v._loaded = true;
    var go = function (u) { v.src = u; v.load(); v.addEventListener('loadeddata', function () { v._ready = true; if (cb) cb(); }, { once: true }); };
    var s = srcOf(v);
    if (s.indexOf('data:') === 0 && window.fetch) fetch(s).then(function (r) { return r.blob(); }).then(function (b) { go(URL.createObjectURL(b)); }, function () { go(s); });
    else go(s);
  }
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function cover(a, w, h) { var W = w, H = w / a; if (H < h) { H = h; W = h * a; } return { x: (w - W) / 2, y: (h - H) / 2, w: W, h: H }; }
  function place(el, r, nw, nh) {
    el.style.width = nw + 'px'; el.style.height = nh + 'px';
    el.style.transform = 'translate3d(' + r.x.toFixed(1) + 'px,' + r.y.toFixed(1) + 'px,0) scale(' + (r.w / nw).toFixed(5) + ',' + (r.h / nh).toFixed(5) + ')';
  }

  /* ---------- 1. video đầu trang: chạy ngay, lặp liên tục ---------- */
  var heroStage = $('.sc--hero .sc__stage'), heroImg = $('.hero__poster'), heroVid = $('.hero__video');
  var Q = [[0.1689, 0.2856], [0.7793, 0.31], [0.7782, 0.8972], [0.1663, 0.914]];
  var SCX = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, SCY = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4;
  function layoutHero() {
    var r = heroStage.getBoundingClientRect(), w = r.width, h = r.height, R;
    if (w / h >= 1.05) R = cover(16 / 9, w, h);
    else { var hh = h * 0.56, ww = hh * 16 / 9; R = { x: w / 2 - SCX * ww, y: h * 0.38 - SCY * hh, w: ww, h: hh }; }
    place(heroImg, R, 1920, 1080); place(heroVid, R, 1920, 1080);
    [heroImg, heroVid].forEach(function (el) { el.classList.toggle('masked', w / h < 1.05); });
  }
  if (!RM) {
    var hs = srcOf(heroVid);
    if (hs.indexOf('data:') === 0 && window.fetch) fetch(hs).then(function (r) { return r.blob(); }).then(function (b) { heroVid.src = URL.createObjectURL(b); play(heroVid); }, function () { heroVid.src = hs; play(heroVid); });
    else { heroVid.src = hs; play(heroVid); }
  } else heroVid.removeAttribute('autoplay');
  /* Dừng hiệu ứng (WCAG 2.2.2 — Codex P4-12): mọi nút dừng (đầu trang, sân khấu, khối sản phẩm) điều khiển CHUNG một
     trạng thái: video đầu trang, tia đèn quét, video hiệu ứng, tuyết, bong bóng, dải ảnh công trình, xung sơ đồ (CSS).
     Khi dừng, NỘI DUNG vẫn hiện (cảnh sân khấu vẽ khung tĩnh đã bật đèn, chữ + CTA hiện) — P4-21. Nhãn nút (cả chữ nhìn
     thấy) luôn nói hành động kế tiếp, nên không dùng thêm aria-pressed. */
  var DUNG = false, nutDung = $$('.hero__pause, .nut-dung');
  function datDung(v) {
    DUNG = v; root.classList.toggle('dung-hieu-ung', v);
    nutDung.forEach(function (b) {
      b.setAttribute('aria-label', v ? 'Chạy lại hiệu ứng chuyển động' : 'Dừng hiệu ứng chuyển động');
      var chu = b.querySelector('span'); if (chu) chu.textContent = v ? 'Chạy lại hiệu ứng' : 'Dừng hiệu ứng';
    });
    if (v) heroVid.pause();
    else if (!RM) play(heroVid);
    denDung(v);
    kick();   // vẽ lại ngay: khung tĩnh khi dừng, chạy tiếp khi bỏ dừng
  }
  nutDung.forEach(function (b) { b.addEventListener('click', function () { datDung(!DUNG); }); });

  /* ---------- 2. soi điểm ảnh ---------- */
  var pitchSc = $('.sc--pitch'), dotsC = $('.m--dots'), dctx = dotsC.getContext('2d'), cpPitch = $('.cp--pitch');
  var lake = new Image(); lake.src = '/trang-chu/ho-mua-thu.webp';
  var small = d.createElement('canvas'), sctx = small.getContext('2d'), pat = {}, pitch = 2.5, dotsKey = '';
  var pix = { t0: 0, run: false, done: false, t: 0 };
  function pattern(ctx, cell) {
    var k = cell + '|' + (ctx === dctx ? 'a' : 'b'); if (pat[k]) return pat[k];
    var c = d.createElement('canvas'); c.width = c.height = cell; var x = c.getContext('2d'), s = cell * 0.76, o = (cell - s) / 2;
    x.fillStyle = '#fff'; x.beginPath(); if (x.roundRect) x.roundRect(o, o, s, s, Math.min(s * 0.32, s / 2)); else x.rect(o, o, s, s); x.fill();
    return (pat[k] = ctx.createPattern(c, 'repeat'));
  }
  function dotsTo(ctx, W, H, X, Y, Wd, Hd, cell, amt) {
    var cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
    if (small.width !== cols || small.height !== rows) { small.width = cols; small.height = rows; }
    sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
    sctx.fillStyle = '#000'; sctx.fillRect(0, 0, cols, rows); sctx.drawImage(lake, X / cell, Y / cell, Wd / cell, Hd / cell);
    var c = ctx; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    if (amt > 0.01) {
      c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, cols, rows, 0, 0, cols * cell, rows * cell);
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = pattern(c, cell); c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#050608'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.13; c.imageSmoothingEnabled = true;
      c.drawImage(small, 0, 0, cols, rows, -cell / 2, -cell / 2, cols * cell, rows * cell); c.globalCompositeOperation = 'source-over';
    }
    if (amt < 0.99) { c.globalAlpha = 1 - amt; c.imageSmoothingEnabled = true; if (amt <= 0.01) { c.fillStyle = '#050608'; c.fillRect(0, 0, W, H); } c.drawImage(lake, X, Y, Wd, Hd); }
    c.globalAlpha = 1;
  }
  /* Cả màn LED 4 × 2,25 m đang chiếu slide hội nghị, với hai núm: bước điểm ảnh P và khoảng cách đứng xem.
     Đứng gần: chỉ thấy một góc màn, phóng to, thấy rõ từng hạt. Lùi xa: màn nhỏ lại trong tầm mắt, các hạt nhòa vào nhau, hình mịn.
     Tỉ lệ chọn để hạt rõ khi đứng cách P mét và nhòa hẳn từ khoảng 2P–3P mét, khớp quy tắc khoảng cách xem
     trong tài liệu khảo sát (gần nhất ≈ 1 m mỗi mm, xem đẹp ≈ 2–3 m mỗi mm). */
  var SCR_W = 4000, SCR_H = 2250;   // mm
  var dist = 3;                      // mét
  var CLOSE = [760, 1700];          // chỗ mắt nhìn khi đứng sát: dòng chữ nhỏ
  var logoImg = new Image(); logoImg.src = '/trang-chu/skv-logo.png'; logoImg.onload = function () { dotsKey = ''; drawPix(); d.dispatchEvent(new Event('soi-anh')); };
  var cont = d.createElement('canvas'), cctx = cont.getContext('2d'), lay = d.createElement('canvas'), lctx = lay.getContext('2d');
  // Không gian quanh màn: ảnh hội trường thật SKV đã lắp (ảnh đầu trang). Khung màn trong ảnh (tỉ lệ, từ nguon/man-hinh.json)
  // được khớp đúng vào màn mô phỏng, nên lùi ra xa là thấy màn đang treo trong hội trường.
  var hall = new Image(); hall.src = '/trang-chu/hoi-truong-poster.webp'; hall.onload = function () { hallBlur = null; dotsKey = ''; drawPix(); };
  var HQ = [[0.1689, 0.2856], [0.7793, 0.31], [0.7782, 0.8972], [0.1663, 0.914]];
  var HQX = (HQ[0][0] + HQ[3][0]) / 2, HQY = (HQ[0][1] + HQ[1][1]) / 2, HQW = (HQ[1][0] + HQ[2][0]) / 2 - HQX, hallBlur = null;
  function drawHall(c, sx, sy, sw, sh, W, H) {
    if (!hall.naturalWidth) { c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H); return; }
    var hw = hall.naturalWidth, hh = hall.naturalHeight, k = sw / (HQW * hw), px = sx - HQX * hw * k, py = sy - HQY * hh * k, pw = hw * k, ph = hh * k;
    // nền mờ cùng ảnh, phủ kín khung khi ảnh nhỏ hơn khung (lùi rất xa)
    if (!hallBlur) { hallBlur = d.createElement('canvas'); hallBlur.width = 48; hallBlur.height = 27; var b = hallBlur.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(hall, 0, 0, 48, 27);
      b.beginPath(); HQ.forEach(function (q, i) { if (i) b.lineTo(q[0] * 48, q[1] * 27); else b.moveTo(q[0] * 48, q[1] * 27); }); b.closePath(); b.fillStyle = '#121418'; b.fill(); }   // bỏ màu màn cũ (cảnh dưới nước) khỏi nền mờ
    var cw = Math.max(W, pw * 1.6), chh = cw * hh / hw; if (chh < H) { chh = H * 1.2; cw = chh * hw / hh; }
    c.imageSmoothingEnabled = true; c.drawImage(hallBlur, sx + sw / 2 - cw / 2, sy + sh * 0.6 - chh * 0.6, cw, chh);
    c.fillStyle = 'rgba(5,7,10,.45)'; c.fillRect(0, 0, W, H);
    // ảnh nét, viền ảnh mờ dần vào nền
    c.save(); c.drawImage(hall, px, py, pw, ph);
    var fx = Math.max(24, pw * 0.06), fy = Math.max(24, ph * 0.08);
    var gl = c.createLinearGradient(px, 0, px + fx, 0); gl.addColorStop(0, 'rgba(5,7,10,.75)'); gl.addColorStop(1, 'rgba(5,7,10,0)'); c.fillStyle = gl; c.fillRect(px, py, fx, ph);
    var gr = c.createLinearGradient(px + pw, 0, px + pw - fx, 0); gr.addColorStop(0, 'rgba(5,7,10,.75)'); gr.addColorStop(1, 'rgba(5,7,10,0)'); c.fillStyle = gr; c.fillRect(px + pw - fx, py, fx, ph);
    var gt = c.createLinearGradient(0, py, 0, py + fy); gt.addColorStop(0, 'rgba(5,7,10,.75)'); gt.addColorStop(1, 'rgba(5,7,10,0)'); c.fillStyle = gt; c.fillRect(px, py, pw, fy);
    var gb = c.createLinearGradient(0, py + ph, 0, py + ph - fy); gb.addColorStop(0, 'rgba(5,7,10,.75)'); gb.addColorStop(1, 'rgba(5,7,10,0)'); c.fillStyle = gb; c.fillRect(px, py + ph - fy, pw, fy);
    // che màn cũ trong ảnh (khung hơi nghiêng): tô tối rộng hơn 1 chút thành viền màn
    c.beginPath(); HQ.forEach(function (q, i) { var x = px + (q[0] + (q[0] < 0.5 ? -0.004 : 0.004)) * pw, y = py + (q[1] + (q[1] < 0.6 ? -0.006 : 0.006)) * ph; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath();
    c.fillStyle = '#0a0c10'; c.fill();
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, W, H);   // hội trường tối hơn màn một chút cho màn nổi
    c.restore();
  }
  function viewBox(W, H) {   // vùng nhìn (px thiết bị), không nằm dưới khối chữ
    var cvs = $('.sc--pitch .sc__stage').getBoundingClientRect(), cp = $('.cp--pitch .copy').getBoundingClientRect();   // khung cảnh (canvas 2D có thể đang ẩn khi chạy 3D)
    var nav = (parseFloat(getComputedStyle(pitchSc).getPropertyValue('--nav-h')) || 64) * dpr;
    if (vw < 761) { var top = nav + 44 * dpr, bot = (cp.top - cvs.top - 10) * dpr; return { x: 0, y: top, w: W, h: Math.max(150 * dpr, bot - top) }; }
    var x0 = Math.max(W * 0.3, (cp.right - cvs.left + 36) * dpr);
    return { x: x0, y: nav, w: W - x0, h: H - nav };
  }
  function drawScreen(c) {   // nội dung màn, đơn vị mm
    var fam = '"Familjen Grotesk", Arial, sans-serif';
    var g = c.createLinearGradient(0, 0, SCR_W, SCR_H); g.addColorStop(0, '#11294a'); g.addColorStop(0.6, '#0b1a33'); g.addColorStop(1, '#060b16');
    c.fillStyle = g; c.fillRect(0, 0, SCR_W, SCR_H);
    if (logoImg.naturalWidth) c.drawImage(logoImg, 220, 200, 420, 420 * logoImg.naturalHeight / logoImg.naturalWidth);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#ffffff'; c.font = '700 300px ' + fam; c.fillText('Hội nghị', 220, 1000); c.fillText('khách hàng 2026', 220, 1330);
    c.fillStyle = '#ff7a52'; c.font = '600 140px ' + fam; c.fillText('SKV Lighting · Hà Nội', 220, 1560);
    c.fillStyle = '#e1e7ef'; c.font = '600 75px ' + fam; c.fillText('Khai mạc 08:30 · Hội trường A, tầng 3', 220, 1745);
    c.fillStyle = '#c9d2df'; c.font = '500 13px ' + fam;
    c.fillText('Đón khách từ 07:45 · Quét mã QR ở quầy lễ tân để nhận tài liệu hội nghị', 222, 1800);
    c.fillText('Xin vui lòng tắt chuông điện thoại trong thời gian diễn ra chương trình', 222, 1820);
    if (lake.naturalWidth) {
      var px = 2600, py = 220, pw = 1220, ph = 1810, sw = lake.naturalHeight * pw / ph;
      c.drawImage(lake, Math.max(0, (lake.naturalWidth - sw) / 2), 0, Math.min(sw, lake.naturalWidth), lake.naturalHeight, px, py, pw, ph);
    }
  }
  function drawPix() {
    if (!dotsC.width || window.skv3d) return;   // đang chạy hội trường 3D thì bỏ bản 2D
    var W = dotsC.width, H = dotsC.height, t = pix.t, amt = RM ? 1 : ease(ramp(t, 0.3, 1.5));
    var V = viewBox(W, H), s = Math.min(3, 17 * V.w / dpr / 4000) * dpr / dist;   // px thiết bị trên 1 mm: hạt rộng 3 px khi đứng cách P mét
    var vwm = V.w / s, vhm = V.h / s, tt = clamp(Math.log(dist / 3) / Math.log(13 / 3), 0, 1);
    var cx = lerp(CLOSE[0], SCR_W / 2, tt), cy = lerp(CLOSE[1], SCR_H / 2, tt);
    cx = vwm < SCR_W ? clamp(cx, vwm / 2, SCR_W - vwm / 2) : SCR_W / 2;
    cy = vhm < SCR_H ? clamp(cy, vhm / 2, SCR_H - vhm / 2) : SCR_H / 2;
    var ox = V.x + V.w / 2 - cx * s, oy = V.y + V.h / 2 - cy * s;
    var key = [W, H, pitch, dist, (amt * 100) | 0, lake.naturalWidth, logoImg.naturalWidth, hall.naturalWidth, d.fonts && d.fonts.status, V.x | 0, V.y | 0].join('|'); if (key === dotsKey) return; dotsKey = key;
    // 1. vẽ tường + màn ở độ phân giải gốc
    if (cont.width !== W || cont.height !== H) { cont.width = W; cont.height = H; }
    var c = cctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H);
    c.setTransform(s, 0, 0, s, ox, oy); drawScreen(c); c.setTransform(1, 0, 0, 1, 0, 0);
    // 2. dựng lại theo lưới điểm ảnh P: hạt to khi đứng gần, nhòa khi đứng xa
    var cellF = pitch * s, out = dctx;
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = 'source-over';
    if (cellF < 1) { out.clearRect(0, 0, W, H); out.drawImage(cont, 0, 0); }
    else {
      var cell = cellF >= 2.2 ? Math.round(cellF) : cellF, cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
      if (small.width !== cols || small.height !== rows) { small.width = cols; small.height = rows; }
      sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high'; sctx.clearRect(0, 0, cols, rows);
      sctx.drawImage(cont, 0, 0, W, H, 0, 0, W / cell, H / cell);
      out.clearRect(0, 0, W, H); out.imageSmoothingEnabled = true; out.drawImage(small, 0, 0, cols, rows, 0, 0, cols * cell, rows * cell);
      var a = cellF >= 2.2 ? clamp((cellF / dpr - 1.6) / 1.6, 0, 1) * amt : 0;   // độ rõ của khe giữa các hạt, tính theo px hiển thị
      if (a > 0.01) {   // lớp hạt LED có khe đen, chồng lên với độ đậm a
        if (lay.width !== W || lay.height !== H) { lay.width = W; lay.height = H; }
        var lc = lctx; lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, W, H);
        lc.imageSmoothingEnabled = false; lc.drawImage(small, 0, 0, cols, rows, 0, 0, cols * cell, rows * cell);
        lc.globalCompositeOperation = 'destination-in'; lc.fillStyle = pattern(lc, cell); lc.fillRect(0, 0, W, H);
        lc.globalCompositeOperation = 'destination-over'; lc.fillStyle = '#030406'; lc.fillRect(0, 0, W, H);
        lc.globalCompositeOperation = 'source-over';
        out.globalAlpha = a; out.drawImage(lay, 0, 0); out.globalAlpha = 1;
        out.globalCompositeOperation = 'lighter'; out.globalAlpha = 0.1 * a; out.drawImage(small, 0, 0, cols, rows, -cell / 2, -cell / 2, cols * cell, rows * cell);
        out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1;
      }
      if (amt < 0.99) { out.globalAlpha = 1 - amt; out.drawImage(cont, 0, 0); out.globalAlpha = 1; }
    }
    // 3. quanh màn là hội trường thật (không có hạt LED); viền màn mảnh
    var sx = ox, sy = oy, sw2 = SCR_W * s, sh2 = SCR_H * s;
    out.save(); out.beginPath(); out.rect(0, 0, W, H); out.rect(sx, sy, sw2, sh2); out.clip('evenodd');
    drawHall(out, sx, sy, sw2, sh2, W, H); out.restore();
    out.strokeStyle = 'rgba(255,255,255,.14)'; out.lineWidth = Math.max(1, 2 * dpr); out.strokeRect(sx - dpr, sy - dpr, sw2 + 2 * dpr, sh2 + 2 * dpr);
    var lbl = splitEl && splitEl.firstElementChild;
    if (lbl) { lbl.textContent = 'Màn LED 4 × 2,25 m · đứng cách ' + soM(dist) + ' m'; lbl.style.left = Math.round((vw < 761 ? 16 * dpr : V.x + 16 * dpr) / dpr) + 'px'; lbl.style.top = Math.round(V.y / dpr - 36) + 'px'; }
  }
  lake.onload = function () { dotsKey = ''; drawPix(); d.dispatchEvent(new Event('soi-anh')); };
  // cho module hội trường 3D (hoi-truong-3d.js) dùng chung nội dung màn và trạng thái hai núm
  window.skvSoi = { SCR_W: SCR_W, SCR_H: SCR_H, drawScreen: drawScreen,
    viewBox: function () { var r = $('.sc--pitch .sc__stage').getBoundingClientRect(); return viewBox(Math.round(r.width * dpr), Math.round(r.height * dpr)); }, dpr: function () { return dpr; },
    get pitch() { return pitch; }, get dist() { return dist; } };
  var range = $('.pitch__range'), readP = $('.pitch__p'), readN = $('.pitch__note'), chips = $$('.pitch__chips button[data-p]');
  var splitEl = $('.pitch__split');
  function soM(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }   // số kiểu Việt: 2,5
  function nghin(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }   // 3.333
  function setPitch(p, fromChip) {
    pitch = clamp(+p, 1.2, 5); var label = 'P' + (Math.round(pitch * 10) / 10);
    readP.textContent = label;
    // màn 4 × 2,25 m; dòng chữ nhỏ trên slide cao 13 mm → còn bao nhiêu điểm ảnh
    var cot = 4000 / pitch, hang = 2250 / pitch, chu = 13 / pitch;
    var doc = chu >= 9 ? 'đọc rõ' : chu >= 5 ? 'khó đọc' : 'không đọc được';
    readN.textContent = 'Màn 4 m có ' + nghin(cot) + ' × ' + nghin(hang) + ' điểm ảnh. Chữ nhỏ cao 1,3 cm còn ' + soM(chu) + ' điểm ảnh: ' + doc + '.';
    distNote();
    range.setAttribute('aria-valuetext', label); if (fromChip) range.value = pitch;
    chips.forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.getAttribute('data-p') - pitch) < 0.05)); });
    dotsKey = ''; drawPix(); d.dispatchEvent(new Event('soi-doi'));
  }
  /* khoảng cách xem: 1–20 m, thang log cho dễ kéo ở đoạn gần */
  var dRange = $('.dist__range'), dRead = $('.dist__m'), dNote = $('.dist__note'), dChips = $$('.dist__chips button');
  function distNote() {
    if (!dNote) return;
    var P = Math.round(pitch * 10) / 10, v;
    if (dist < pitch) v = 'Quá gần: thấy rõ từng hạt LED.';
    else if (dist < pitch * 2) v = 'Vẫn thấy hạt. Lùi tới ' + soM(pitch * 2) + ' m là mịn.';
    else v = 'Mịn, không còn thấy hạt.';
    dNote.textContent = 'P' + P + ' ở ' + soM(dist) + ' m: ' + v + ' Xem đẹp từ ' + soM(pitch * 2) + '–' + soM(pitch * 3) + ' m.';
  }
  function setDist(m, fromChip) {
    dist = clamp(+m, 1, 20); var label = soM(dist) + ' m';
    dRead.textContent = label; dRange.setAttribute('aria-valuetext', label);
    if (fromChip) dRange.value = Math.round(100 * Math.log(dist) / Math.log(20));
    dChips.forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.getAttribute('data-d') - dist) < 0.05)); });
    distNote(); dotsKey = ''; drawPix(); d.dispatchEvent(new Event('soi-doi'));
  }
  dRange.addEventListener('input', function () { setDist(Math.round(Math.pow(20, dRange.value / 100) * 10) / 10); });
  dChips.forEach(function (b) { b.addEventListener('click', function () { setDist(b.getAttribute('data-d'), true); }); });
  range.addEventListener('input', function () { setPitch(range.value); });
  chips.forEach(function (b) { b.addEventListener('click', function () { setPitch(b.getAttribute('data-p'), true); }); });

  /* ---------- 3. đèn sân khấu bật dần theo cuộn ---------- */
  // Ảnh chụp thật (Pexels 2177814, đã cắt chữ thương hiệu bên trái), chụp lúc đèn đang bật.
  // Cuộn tới chỉ để BẮT ĐẦU: cảnh tự chạy theo thời gian (~5,2 s), một lần mỗi lần tải trang, xong giữ cảnh sáng.
  // Nền tối nhẹ (vẫn thấy giàn), rồi từng cụm đèn "mở" lại tia thật của ảnh bằng mặt nạ mềm + vệt sáng trên sàn;
  // vùng quanh cụm sáng lên, cuối cùng cả ảnh về độ sáng gốc. Ra khỏi màn hình thì dừng đếm thời gian, không vẽ.
  var stSc = $('.sc--stage'), stStage = $('.sc--stage .sc__stage'), stImg = $('.stage__img'), stC = $('.stage__fx'), sctx2 = stC.getContext('2d');
  var cpStage = $('.cp--stage');
  var SW = 2120, SH = 1578, SX0 = 140;   // khung ảnh sau khi cắt, đơn vị px ảnh gốc 2400x1578
  function sx(x) { return (x - SX0) / SW; } function sy(y) { return y / SH; }
  // 17 đèn beam trên giàn: [x tại đèn (y 1018), x chân tia trên sàn (y 1468)]
  var BEAM = [[709, 607], [761, 685], [812, 753], [875, 814], [923, 888], [979, 954], [1101, 1033], [1149, 1120], [1197, 1168], [1252, 1252],
    [1351, 1392], [1465, 1467], [1524, 1524], [1567, 1625], [1636, 1687], [1683, 1744], [1739, 1833]];
  // cụm: [chỉ số đèn, thời điểm bật (tỉ lệ thời lượng), vùng nền quanh cụm]
  var CUM = [
    { d: [8, 7, 9, 6, 10], t: 0.06, nen: [[1060, 960], [1420, 960], [1440, 1500], [1000, 1500]] },
    { d: [3, 2, 4, 1, 5, 0], t: 0.24, nen: [[660, 960], [1010, 960], [990, 1500], [560, 1500]] },
    { d: [13, 12, 14, 11, 15, 16], t: 0.38, nen: [[1430, 960], [1790, 960], [1880, 1500], [1440, 1500]] }
  ];
  var WEDGE = [[[0, 870], [210, 860], [960, 1480], [720, 1578], [0, 1578]], [[2400, 850], [2190, 860], [1440, 1480], [1690, 1578], [2400, 1578]]];   // hai chùm tia xiên hai bên
  var DUR = 5.2, st = { t: 0, run: false, done: false, last: 0 };
  var stR = null, stP = 0, stTop = 0, stVisible = false, stMask = d.createElement('canvas'), mctx = stMask.getContext('2d');
  function layoutStage() {
    var r = stStage.getBoundingClientRect(), w = r.width, h = r.height, A = SW / SH;
    // chỉ lấy phần dưới ảnh (giàn truss, tia, sàn diễn: y 38%–100%), bỏ bớt trần
    if (w / h >= 1.05) { var hh = Math.max(h / 0.62, w / A), ww = hh * A; stR = { x: (w - ww) / 2, y: h - hh, w: ww, h: hh }; }
    else { var hh2 = h, ww2 = hh2 * A; stR = { x: (w - ww2) / 2, y: h * 0.68 - hh2, w: ww2, h: hh2 }; }   // điện thoại: cảnh ở 68% trên, chữ nằm dưới
    place(stImg, stR, 1600, Math.round(1600 / A));
    stC.width = Math.round(w * dpr); stC.height = Math.round(h * dpr);
    stMask.width = stC.width; stMask.height = stC.height;
    stTop = stSc.getBoundingClientRect().top + scrollY;
  }
  // thời gian chỉ chạy khi khối đang trong màn hình và không bấm dừng
  function stageP(now) {
    if (RM || st.done) return 1;
    if (st.run && stVisible && !DUNG) { if (st.last) st.t += Math.min(0.1, (now - st.last) / 1000); st.last = now; } else st.last = 0;
    var p = clamp(st.t / DUR, 0, 1); if (p >= 1) st.done = true; return p;
  }
  function denVao() { if (!st.run) { st.run = true; st.last = 0; } }   // chỉ kích hoạt, phần còn lại tự chạy theo thời gian
  function denRa() { st.last = 0; if (st.run && !st.done) { st.done = true; stP = 1; drawStage(); } }   // lướt qua giữa chừng: quay lại sẽ thấy cảnh đã sáng đủ, không vẽ khi khuất
  function denDung(v) { if (v && st.run) st.done = true; }   // bấm dừng giữa chừng: hiện ngay cảnh đã sáng đủ
  function drawStage() {
    if (!stR) return;
    var p = stP, c = sctx2, m = mctx;
    cpStage.classList.toggle('on', st.run || RM);   // chữ hiện ngay khi cảnh bắt đầu
    // nền: tối nhẹ (vẫn thấy giàn) rồi về đúng ảnh chụp khi đủ đèn
    var base = 0.27 + 0.73 * ease(ramp(p, 0.42, 0.96));
    stImg.style.filter = p >= 1 ? 'none' : 'brightness(' + base.toFixed(3) + ') saturate(' + (0.5 + 0.5 * ramp(p, 0.3, 0.96)).toFixed(3) + ')';
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, stC.width, stC.height);
    if (p >= 1 || !stImg.complete || !stImg.naturalWidth) return;   // xong: ảnh gốc hiện đủ, canvas trống
    function X(x) { return (stR.x + sx(x) * stR.w) * dpr; } function Y(y) { return (stR.y + sy(y) * stR.h) * dpr; }
    function poly(pts) { m.beginPath(); pts.forEach(function (q, i) { if (i) m.lineTo(X(q[0]), Y(q[1])); else m.moveTo(X(q[0]), Y(q[1])); }); m.closePath(); m.fill(); }
    var sc = stR.w / SW * dpr;
    m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, stMask.width, stMask.height);
    var flash = [];
    // vùng nền quanh cụm sáng lên trước (mờ, rộng) — ánh sáng dội ra phông và giàn
    m.filter = 'blur(' + Math.max(6, 40 * sc).toFixed(1) + 'px)';
    CUM.forEach(function (g) { var k = ramp(p, g.t + 0.02, g.t + 0.2); if (k > 0) { m.fillStyle = 'rgba(255,255,255,' + (0.4 * k) + ')'; poly(g.nen); } });
    // từng tia: rìa mềm, đi từ đúng thấu kính xuống vệt sáng trên sàn
    m.filter = 'blur(' + Math.max(2, 7 * sc).toFixed(1) + 'px)';
    CUM.forEach(function (g) {
      g.d.forEach(function (idx, n) {
        var t0 = g.t + n * 0.022, k = ramp(p, t0, t0 + 0.06); if (k <= 0) return;
        var b = BEAM[idx];
        m.fillStyle = 'rgba(255,255,255,' + k + ')';
        poly([[b[0] - 12, 1004], [b[0] + 12, 1004], [b[1] + 30, 1480], [b[1] - 30, 1480]]);
        var kf = ramp(p, t0 + 0.03, t0 + 0.1);   // vệt sáng trên sàn đến ngay sau tia
        if (kf > 0) { m.fillStyle = 'rgba(255,255,255,' + kf + ')'; m.beginPath(); m.ellipse(X(b[1]), Y(1476), 58 * sc, 20 * sc, 0, 0, 6.283); m.fill(); }
        flash.push([b[0], ramp(p, t0, t0 + 0.015) * (1 - ramp(p, t0 + 0.04, t0 + 0.12))]);
      });
    });
    WEDGE.forEach(function (wg, i) { var k = ramp(p, 0.56 + i * 0.06, 0.7 + i * 0.06); if (k > 0) { m.fillStyle = 'rgba(255,255,255,' + k + ')'; poly(wg); } });
    m.filter = 'none'; m.globalCompositeOperation = 'source-in';
    m.drawImage(stImg, stR.x * dpr, stR.y * dpr, stR.w * dpr, stR.h * dpr);   // canvas lấy điểm ảnh gốc, không theo filter CSS
    c.drawImage(stMask, 0, 0);
    // chớp nhẹ ở thấu kính đúng lúc mỗi đèn bật (nhỏ, ngắn)
    c.globalCompositeOperation = 'lighter';
    flash.forEach(function (f) {
      if (f[1] <= 0.01) return;
      var x = X(f[0]), y = Y(1012), r = 34 * sc;
      var gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(235,248,255,' + (0.55 * f[1]) + ')'); gr.addColorStop(1, 'rgba(200,230,255,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    });
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------- vòng lặp ---------- */
  function frame(now) {
    raf = 0; var more = false;
    if (pix.run) { pix.t = (now - pix.t0) / 1000; if (pix.t > 1.7) { pix.run = false; pix.done = true; } drawPix(); cpPitch.classList.toggle('on', pix.t > 0.9 || pix.done); if (splitEl) splitEl.classList.toggle('on', pix.t > 1.2 || pix.done); more = more || pix.run; }
    if (stVisible) {
      stP = stageP(now); drawStage(); more = more || (st.run && !st.done);   // chỉ xin khung hình khi cảnh đang chạy
    }
    if (more) kick();
  }
  var baoGia = $('#bao-gia');
  function floatNow() {   // nút Zalo/gọi: ẩn ở đầu trang (đã có nút liên hệ) và khi khung báo giá hiện; điện thoại chỉ hiện từ phần sản phẩm
    var past = SMALL ? scrollY > stTop + stSc.offsetHeight - vh * 0.9 : scrollY > vh * 0.75;
    var atForm = baoGia && scrollY + vh > baoGia.offsetTop + 120;
    var show = past && !atForm;
    root.classList.toggle('float-on', show);
  }
  var lastY = 0;
  function navBg() {
    root.classList.toggle('nav-cuon', scrollY > vh * 0.6);
    var dy = scrollY - lastY;   // hàng menu dưới (≤1180px): cuộn xuống thu lại, cuộn lên hiện
    if (Math.abs(dy) > 6) { root.classList.toggle('nav-an', dy > 0 && scrollY > vh * 0.5); lastY = scrollY; }
    if (scrollY < vh * 0.5) root.classList.remove('nav-an');
  }
  addEventListener('scroll', function () { navNow(); floatNow(); navBg(); }, { passive: true });

  /* cảm biến: cảnh nào lọt màn hình thì chạy */
  function watch(el, onIn, onOut, th) {
    if (!('IntersectionObserver' in window)) { onIn(); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.intersectionRatio >= th) onIn(); else if (e.intersectionRatio === 0 && onOut) onOut(); }); }, { threshold: [0, th] }).observe(el);
  }
  watch(pitchSc, function () { if (pix.run || pix.done) return; pix.run = true; pix.t0 = performance.now(); kick(); },
    function () { pix.run = false; pix.done = false; pix.t = 0; dotsKey = ''; drawPix(); cpPitch.classList.remove('on'); if (splitEl) splitEl.classList.remove('on'); }, 0.5);
  // thấy là vẽ (đèn tắt); lọt quá nửa thì bắt đầu bật; ra khỏi màn hình thì tắt hết để lần sau chạy lại
  // lọt màn hình thì tải sẵn; lọt quá nửa thì bật đèn (intro) rồi lặp; ra hẳn khỏi màn hình thì dừng video
  // lọt màn hình thì vẽ (tối nhẹ); lọt 40% thì bắt đầu bật đèn; ra hẳn thì ngừng đếm (chạy tiếp khi quay lại)
  watch(stSc, function () { stVisible = true; kick(); }, function () { stVisible = false; denRa(); }, 0.01);
  watch(stSc, function () { stVisible = true; denVao(); kick(); }, null, 0.4);
  /* hiện dần phần cuộn thường */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(function (el) { io2.observe(el); });
  } else rvs.forEach(function (el) { el.classList.add('in'); });

  // Mục thanh trên cùng trỏ tới trang thật (FR-017); phần tương ứng trong trang lấy từ data-phan. Tô sáng bằng data-dang-xem
  // (không dùng aria-current: liên kết dẫn sang trang khác, không phải "trang hiện tại").
  var navLinks = $$('.nav__links a'), secs = navLinks.map(function (a) { return d.getElementById(a.getAttribute('data-phan') || ''); });
  function navNow() {
    var y = scrollY + vh * 0.4, cur = -1;
    secs.forEach(function (el, i) { if (el && el.getBoundingClientRect().top + scrollY <= y) cur = i; });
    navLinks.forEach(function (a, i) { a.setAttribute('data-dang-xem', String(i === cur)); });
  }

  function layout() {
    if (!innerWidth || !innerHeight) return;
    vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    layoutHero();
    var pr = dotsC.getBoundingClientRect(); dotsC.width = Math.round(pr.width * dpr); dotsC.height = Math.round(pr.height * dpr); dotsKey = ''; drawPix();
    layoutStage(); stP = stageP(performance.now()); drawStage();
    navNow(); floatNow(); navBg();
  }
  var lastW = 0;
  addEventListener('resize', function () { if (innerWidth === lastW && SMALL) return; lastW = innerWidth; layout(); });
  if (d.readyState === 'complete') setTimeout(layout, 0); else addEventListener('load', layout);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
  layout(); lastW = innerWidth;
  setPitch(2.5); setDist(3, true);
}
