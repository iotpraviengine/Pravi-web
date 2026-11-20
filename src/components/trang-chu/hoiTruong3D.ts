/* eslint-disable */
// @ts-nocheck — mã vanilla của bản duyệt (hoi-truong-3d.js v17), chép nguyên.
/* Hội trường 3D cho phần "Soi từng điểm ảnh".
   Phòng 14 × 24 × 6 m, sân khấu sâu 4 m, màn LED 4 × 2,25 m treo trên sân khấu, các hàng ghế, trần có đèn âm trần.
   Màn dùng shader: mỗi điểm ảnh LED là một hạt vuông bo góc theo đúng bước P; khi hạt nhỏ hơn ~2 px trên màn hình
   thì nhòa dần thành hình mịn (đúng như mắt thấy khi lùi xa). Núm khoảng cách = đi lùi trong phòng; kéo để nhìn quanh.
   Không có WebGL hoặc người xem bật giảm chuyển động: giữ bản 2D (canh.js) như cũ. */

let THREE: any;
let S: any;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SMALL = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const sec = document.querySelector('.sc--pitch'), cvs = document.querySelector('.m--3d');

function webglOk() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }   // three r170 cần WebGL2 (Codex P4-11)
}
/** T055: tải lười three (r170, từ npm) chỉ khi có WebGL và không bật giảm chuyển động; không thì giữ bản 2D (canh.ts). */
let daChay3D = false;
export async function khoiDongHoiTruong3D() {
  if (daChay3D) return;
  daChay3D = true;
  S = (window as any).skvSoi;
  if (!(S && cvs && sec && !RM && webglOk())) return;
  try {
    THREE = await import("three");
    start();
  } catch (e) {
    quayVe2D(e);
  }
}

/** Lỗi khởi tạo hoặc vẽ 3D → giữ/trả lại bản 2D của canh.ts (không để mất cả hai). */
function quayVe2D(e) {
  console.warn('[hoi-truong-3d] dùng bản 2D:', e && e.message);
  document.documentElement.classList.remove('co-3d');
  window.skv3d = false;
  dispatchEvent(new Event('resize'));
}

function start() {
  // Chỉ chuyển 2D → 3D sau khung hình 3D đầu tiên vẽ thành công (xem frame()).
  let daHien3D = false;

  const renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: !SMALL, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06080b);
  scene.fog = new THREE.Fog(0x0b0d11, 26, 52);
  const cam = new THREE.PerspectiveCamera(20, 1, 0.05, 80);

  /* ---------- vật liệu tạo bằng canvas (không cần tải ảnh) ---------- */
  function canvasTex(w, h, paint, rx, ry) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }
  const carpet = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#3a2328'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = Math.random(); x.fillStyle = v < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,200,190,.06)'; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  }, 10, 16);
  const wood = canvasTex(512, 64, (x, w, h) => {   // lam gỗ dọc trên tường hai bên
    for (let i = 0; i < w; i += 16) {
      const l = 30 + Math.random() * 8; x.fillStyle = `hsl(28,42%,${l}%)`; x.fillRect(i, 0, 13, h);
      x.fillStyle = '#120c08'; x.fillRect(i + 13, 0, 3, h);
      for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(i + Math.random() * 12, 0, 1, h); }
    }
  }, 8, 1);
  const panel = canvasTex(256, 256, (x, w, h) => {   // tấm tiêu âm tường trước
    x.fillStyle = '#171a21'; x.fillRect(0, 0, w, h); x.strokeStyle = '#0c0e12'; x.lineWidth = 4;
    for (let i = 0; i <= w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
  }, 7, 3);
  const stageWood = canvasTex(512, 256, (x, w, h) => {
    for (let j = 0; j < h; j += 32) { x.fillStyle = `hsl(25,28%,${14 + Math.random() * 5}%)`; x.fillRect(0, j, w, 31); x.fillStyle = '#0a0705'; x.fillRect(0, j + 31, w, 1); }
  }, 3, 2);

  const M = (o) => new THREE.MeshStandardMaterial(o);
  const room = new THREE.Group(); scene.add(room);
  const HW = 14, HD = 24, HH = 6, SD = 4, SH = 0.6;
  function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); room.add(m); return m; }
  function plane(w, h, mat, x, y, z, rx, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); room.add(m); return m; }

  plane(HW, HD, M({ map: carpet, roughness: .95 }), 0, 0, HD / 2, -Math.PI / 2);                       // sàn thảm
  plane(HW, HH, M({ map: panel, roughness: .9 }), 0, HH / 2, 0);                                        // tường trước
  plane(HD, HH, M({ map: wood, roughness: .62 }), -HW / 2, HH / 2, HD / 2, 0, Math.PI / 2);             // tường trái
  plane(HD, HH, M({ map: wood, roughness: .62 }), HW / 2, HH / 2, HD / 2, 0, -Math.PI / 2);             // tường phải
  plane(HW, HH, M({ color: 0x14161b, roughness: .9 }), 0, HH / 2, HD, 0, Math.PI);                      // tường sau
  plane(HW, HD, M({ color: 0x24272d, roughness: .95 }), 0, HH, HD / 2, Math.PI / 2);                    // trần
  box(HW, SH, SD, M({ map: stageWood, roughness: .42, metalness: .05 }), 0, SH / 2, SD / 2);            // sân khấu
  box(HW, SH, 0.02, M({ color: 0x08090b, roughness: .8 }), 0, SH / 2, SD + 0.01);                       // mặt trước sân khấu
  box(0.55, 1.15, 0.45, M({ color: 0x1b1d22, roughness: .5 }), -4.6, SH + 0.575, 2.6);                  // bục phát biểu
  box(0.6, 0.05, 0.5, M({ color: 0x2b2e35, roughness: .4 }), -4.6, SH + 1.17, 2.55);
  // dải đèn hắt hai bên tường, viền trần
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd7a8 });
  [-1, 1].forEach(sd => { for (let z = 6; z < HD; z += 4) box(0.04, 1.4, 0.12, glowMat, sd * (HW / 2 - 0.03), 2.3, z); });
  box(HW, 0.06, 0.06, new THREE.MeshBasicMaterial({ color: 0xffe2bd }), 0, HH - 0.25, 0.4);

  // đèn âm trần (đĩa sáng) + vài đèn chiếu thật xuống sàn
  const disc = new THREE.CircleGeometry(0.11, 20), discMat = new THREE.MeshBasicMaterial({ color: 0xfff1dc });
  for (let z = 5; z < HD; z += 3.2) for (let x = -5; x <= 5; x += 2.5) { const m = new THREE.Mesh(disc, discMat); m.position.set(x, HH - 0.01, z); m.rotation.x = Math.PI / 2; room.add(m); }
  scene.add(new THREE.HemisphereLight(0xc9d6ee, 0x3a2620, SMALL ? 1.6 : 1.25));
  scene.add(new THREE.AmbientLight(0xfff4e8, 0.35));
  const spots = SMALL ? [[0, 9], [0, 17]] : [[-3.75, 8.2], [3.75, 8.2], [-3.75, 14.6], [3.75, 14.6], [0, 20], [0, 11.4]];
  spots.forEach(([x, z]) => {
    const l = new THREE.SpotLight(0xffd6a8, SMALL ? 420 : 340, 0, 0.62, 0.75, 2); l.position.set(x, HH - 0.05, z);
    l.target.position.set(x, 0, z); scene.add(l); scene.add(l.target);
  });
  const stageWash = new THREE.SpotLight(0xffe7c8, 520, 0, 0.55, 0.8, 2); stageWash.position.set(0, HH - 0.2, 6); stageWash.target.position.set(0, SH, 2); scene.add(stageWash, stageWash.target);

  // ghế: hai khối (đệm + lưng), dùng instanced mesh cho nhẹ
  const seatGeo = new THREE.BoxGeometry(0.5, 0.1, 0.48), backGeo = new THREE.BoxGeometry(0.5, 0.62, 0.08);
  const seatMat = M({ color: 0x5b1e27, roughness: .85 }), backMat = M({ color: 0x4d1920, roughness: .85 });
  const pos = [];
  for (let z = 6.2; z < HD - 1.5; z += 1.05) for (let x = -6.1; x <= 6.11; x += 0.58) if (Math.abs(x) > 0.75 && Math.abs(Math.abs(x) - 4.1) > 0.35) pos.push([x, z]);
  const seats = new THREE.InstancedMesh(seatGeo, seatMat, pos.length), backs = new THREE.InstancedMesh(backGeo, backMat, pos.length);
  const mtx = new THREE.Matrix4();
  pos.forEach(([x, z], i) => { mtx.makeTranslation(x, 0.45, z); seats.setMatrixAt(i, mtx); mtx.makeTranslation(x, 0.78, z + 0.22); backs.setMatrixAt(i, mtx); });
  room.add(seats, backs);

  /* ---------- màn LED ---------- */
  const SCR_W = S.SCR_W / 1000, SCR_H = S.SCR_H / 1000, SCR_Y = SH + 0.75 + SCR_H / 2;
  const TW = SMALL ? 2048 : 3840, TH = Math.round(TW * S.SCR_H / S.SCR_W);
  const content = document.createElement('canvas'); content.width = TW; content.height = TH;
  const texPx = new THREE.CanvasTexture(content); texPx.colorSpace = THREE.SRGBColorSpace;
  texPx.minFilter = THREE.NearestFilter; texPx.magFilter = THREE.NearestFilter; texPx.generateMipmaps = false;
  const texAvg = new THREE.CanvasTexture(content); texAvg.colorSpace = THREE.SRGBColorSpace;
  texAvg.minFilter = THREE.LinearMipmapLinearFilter; texAvg.anisotropy = renderer.capabilities.getMaxAnisotropy();
  function paintContent() {
    const c = content.getContext('2d'); c.setTransform(TW / S.SCR_W, 0, 0, TH / S.SCR_H, 0, 0); S.drawScreen(c); c.setTransform(1, 0, 0, 1, 0, 0);
    texPx.needsUpdate = true; texAvg.needsUpdate = true; dirty = true;
  }
  const scrMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: texPx }, mapAvg: { value: texAvg }, uN: { value: new THREE.Vector2(1600, 900) }, uBoost: { value: 1.45 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D map; uniform sampler2D mapAvg; uniform vec2 uN; uniform float uBoost; varying vec2 vUv;
      void main(){
        vec2 g = vUv * uN, cell = floor(g), f = fract(g) - 0.5, fw = fwidth(g);
        float aa = max(fw.x, fw.y);                        // số điểm ảnh LED trên 1 px màn hình
        vec3 px = texture2D(map, (cell + 0.5) / uN).rgb;   // màu của điểm ảnh LED này
        vec2 q = abs(f) - vec2(0.26); float d = length(max(q, 0.0)) - 0.12;   // hạt vuông bo góc, rộng ~76% bước
        float m = 1.0 - smoothstep(-aa * 0.8, aa * 0.8, d);
        vec3 dots = px * m + px * 0.05;
        vec3 avg = texture2D(mapAvg, vUv).rgb * 0.6;      // lùi xa: các hạt hòa thành màu trung bình
        float far = smoothstep(0.32, 0.8, aa);
        gl_FragColor = vec4(mix(dots, avg, far) * uBoost, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false
  });
  scrMat.extensions = { derivatives: true };
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCR_W, SCR_H), scrMat); screen.position.set(0, SCR_Y, 0.08); room.add(screen);
  box(SCR_W + 0.1, SCR_H + 0.1, 0.12, M({ color: 0x050506, roughness: .6 }), 0, SCR_Y, 0.01);   // khung màn
  const glow = new THREE.PointLight(0x6f9be0, SMALL ? 40 : 55, 0, 2); glow.position.set(0, SCR_Y, 1.6); scene.add(glow);   // ánh màn hắt ra phòng

  /* ---------- camera: khoảng cách = đi lùi; kéo để nhìn quanh ---------- */
  let W = 0, H = 0, curD = S.dist, yaw = 0, pitchA = 0, dirty = true, visible = false, raf = 0;
  function eyeY(D) { const t = Math.min(1, Math.max(0, (D - 3.6) / 1)); return 2.2 + (1.25 - 2.2) * (t * t * (3 - 2 * t)); }   // trên sân khấu đứng, dưới khán phòng ngồi
  function layout() {
    // Đo VÙNG CHỨA (luôn hiện), không đo canvas: canvas còn display:none tới khi có lớp co-3d (Codex P4-20).
    const r = (cvs.parentElement || cvs).getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; renderer.setSize(W, H, false);
    cam.aspect = W / H; updView();
    dirty = true; kick();
  }
  function updView() {   // đặt tâm nhìn vào vùng trống cạnh khối chữ (tính lại mỗi lần vẽ vì khối chữ có thể đổi cao)
    if (!W) return;
    const V = S.viewBox(), dpr = S.dpr(), vx = (V.x + V.w / 2) / dpr, vy = (V.y + V.h / 2) / dpr;
    cam.setViewOffset(W, H, W / 2 - vx, H / 2 - vy, W, H); cam.updateProjectionMatrix();
  }
  function frame() {
    raf = 0; if (!visible) return;
    const target = S.dist; curD += (target - curD) * 0.14; if (Math.abs(target - curD) < 0.002) curD = target;
    if (!dragging) { yaw *= 0.94; pitchA *= 0.94; if (Math.abs(yaw) < 1e-4) yaw = 0; if (Math.abs(pitchA) < 1e-4) pitchA = 0; }
    const moving = curD !== target || yaw !== 0 || pitchA !== 0 || dragging;
    if (dirty || moving) {
      const ft = Math.min(1, Math.max(0, (curD - 4) / 12)); const fov = 20 + 22 * ft * ft * (3 - 2 * ft);
      cam.fov = fov; updView();
      const y = eyeY(curD); cam.position.set(0, y, curD + 0.08);
      const look = new THREE.Vector3(0, SCR_Y, 0.08); cam.lookAt(look);
      cam.rotateY(yaw); cam.rotateX(pitchA);
      scrMat.uniforms.uN.value.set(S.SCR_W / S.pitch, S.SCR_H / S.pitch);
      try { renderer.render(scene, cam); } catch (e) { quayVe2D(e); return; }
      dirty = false; label();
      if (!daHien3D) { daHien3D = true; document.documentElement.classList.add('co-3d'); window.skv3d = true; layout(); }
    }
    if (moving) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  function label() {
    const lbl = document.querySelector('.pitch__lbl'); if (!lbl) return;
    const m = String(Math.round(S.dist * 10) / 10).replace('.', ',');
    lbl.textContent = SMALL ? 'Hội trường 3D · cách ' + m + ' m · vuốt ngang để nhìn quanh' : 'Hội trường 3D · màn 4 × 2,25 m · đứng cách ' + m + ' m · kéo để nhìn quanh';
    const V = S.viewBox(), dpr = S.dpr();
    lbl.style.left = Math.round(SMALL || innerWidth < 761 ? 16 : V.x / dpr + 16) + 'px'; lbl.style.top = Math.round(V.y / dpr - 36) + 'px';
  }

  // kéo chuột / vuốt ngang để nhìn quanh (dọc vẫn cuộn trang trên điện thoại)
  let dragging = false, lx = 0, ly = 0;
  cvs.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; cvs.setPointerCapture(e.pointerId); cvs.classList.add('dang-keo'); kick(); });
  cvs.addEventListener('pointermove', e => {
    if (!dragging) return;
    yaw = Math.max(-0.6, Math.min(0.6, yaw + (e.clientX - lx) * 0.0035)); if (e.pointerType === 'mouse') pitchA = Math.max(-0.25, Math.min(0.25, pitchA + (e.clientY - ly) * 0.0025));
    lx = e.clientX; ly = e.clientY; kick();
  });
  const end = () => { dragging = false; cvs.classList.remove('dang-keo'); kick(); };
  cvs.addEventListener('pointerup', end); cvs.addEventListener('pointercancel', end); cvs.addEventListener('lostpointercapture', end);

  // Mất context WebGL (driver reset, máy yếu) → về bản 2D, không để khung trống.
  cvs.addEventListener('webglcontextlost', e => { e.preventDefault(); visible = false; quayVe2D(new Error('mất WebGL context')); });
  window.__h3 = { cam, screen, THREE, renderer };   // để kiểm tra bằng script
  document.addEventListener('soi-doi', () => { dirty = true; kick(); });
  document.addEventListener('soi-anh', paintContent);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { dirty = true; kick(); } }, { threshold: 0 }).observe(sec);
  addEventListener('resize', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { paintContent(); layout(); });
  paintContent(); layout();
}
