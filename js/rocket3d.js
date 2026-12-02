/* The small rocket, as a thing and not a drawing. The courier, the rocket on the first screen and the handle on the rail
   were one flat drawing (courier.js, rocketArt: still what is shown where there is no WebGL). Here the same vehicle, at
   the same stations, is built as a model (a core and two boosters turned on a lathe, ogive noses, pink bands, carbon
   interstage and skirts, heat-tinted bells, grid fins, folded legs, booster fins) and drawn live into one small canvas of
   its own: painted under a clear coat, lit by a key from the upper left of the SCREEN and a pink kicker from behind on
   the right, reflecting a studio's two strips. It rolls into its turns, pitches toward the viewer as it comes nearer and
   away as it goes, and its light stays where it is on the screen while it turns under it.
   The canvas is laid in the rocket's own frame (nose up), exactly where the flat drawing was, so whoever places it goes
   on writing the one transform it always wrote; this is told which way the nose points on the screen only so that the
   light can be held still. The flames are three sheets that turn about the engines' axis to face the viewer: white-hot
   down the middle, through the pink to a deep magenta at the edge, with shock diamonds and a flicker. */
import * as THREE from 'three';

/* the drawing's stations (courier.js): the nose at 0, 48 to the bells' lips; the core's and a booster's half-widths, where
   the boosters stand, where the noses end and their pink, where the flames start */
const CR = 2.3, BC = 3.74, BR = 1.3, CN = 11.4, PN = 6.3, BT = 21.4, BN = 25.4, NOZ = 47.3;
/* the canvas: from X0 to X1 across and from station S0 to S1 down (room for the longest flame), PX device pixels to a unit */
const X0 = -15, X1 = 15, S0 = -8, S1 = 100, PX = 4;
export const BOX3 = { x0: X0, x1: X1, s0: S0, s1: S1 };
const Y = s => 24 - s;                                            // a station as a height: the model stands about its middle
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const PLUME_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
/* a flame, on a sheet: x across it (-1 to 1), v down it (0 at the nozzle, 1 at its tip). It swells a little out of the
   nozzle and draws to a point. Written premultiplied: where it is hot it adds to what is behind it, and its magenta skirt
   covers, so it reads on a white sheet as well as on the night */
const PLUME_FS = `precision highp float; varying vec2 vUv; uniform float t, k, seed;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  float x = vUv.x * 2.0 - 1.0, v = 1.0 - vUv.y;
  float n = n2(vec2(x * 2.2 + seed, v * 7.0 - t * 5.0)), n1 = n2(vec2(seed * 3.1, v * 3.0 - t * 2.3));
  float taper = pow(max(0.0, 1.0 - v), 0.82);
  float w = (0.2 + 0.36 * smoothstep(0.0, 0.16, v)) * taper * (0.9 + 0.2 * n1) + 0.012;
  float q = (x + (n - 0.5) * 0.16 * v) / w, q2 = q * q;
  float fall = pow(max(0.0, 1.0 - v), 1.25), open = smoothstep(0.0, 0.035, v);
  float core = exp(-q2 * 6.5) * pow(max(0.0, 1.0 - v * 1.35), 1.4);
  float mid = exp(-q2 * 2.6) * fall;
  float skirt = exp(-q2 * 0.95) * fall * (0.55 + 0.6 * n);
  float shock = pow(0.5 + 0.5 * cos(v * 27.0 - 0.9), 8.0) * exp(-q2 * 12.0) * (1.0 - v) * smoothstep(0.03, 0.14, v) * (1.0 - smoothstep(0.5, 0.8, v));
  vec3 col = vec3(1.0, 0.93, 0.97) * (core * 1.4 + shock * 0.6) + vec3(1.0, 0.2, 0.58) * mid * 1.05 + vec3(0.62, 0.03, 0.3) * skirt * 0.5;
  float a = clamp(core * 0.9 + mid * 0.72 + skirt * 0.42, 0.0, 1.0);
  gl_FragColor = vec4(col, a) * open * k;
}`;
/* the light the engines throw round themselves */
const GLOW_FS = `precision highp float; varying vec2 vUv; uniform float k;
void main(){ float r = length(vUv - 0.5) * 2.0; float g = exp(-r * r * 3.2) * (1.0 - smoothstep(0.7, 1.0, r)); gl_FragColor = vec4(vec3(1.0, 0.22, 0.6) * g * 0.5, g * 0.16) * k; }`;

/* several geometries of one material as one mesh's: positions, normals and (if the first has them) colours */
function join(list) {
  const flat = list.map(g => g.index ? g.toNonIndexed() : g), names = ['position', 'normal'].concat(flat[0].attributes.color ? ['color'] : []), out = new THREE.BufferGeometry();
  for (const nm of names) { const n = flat.reduce((s, g) => s + g.attributes[nm].array.length, 0), arr = new Float32Array(n); let o = 0; for (const g of flat) { arr.set(g.attributes[nm].array, o); o += g.attributes[nm].array.length; } out.setAttribute(nm, new THREE.BufferAttribute(arr, 3)); }
  list.forEach(g => g.dispose()); return out;
}

export function createRocket3D() {
  const canvas = document.createElement('canvas'); canvas.className = 'rk3'; canvas.width = (X1 - X0) * PX; canvas.height = (S1 - S0) * PX; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setPixelRatio(1); renderer.setSize(canvas.width, canvas.height, false); renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(X0, X1, Y(S0), Y(S1), 1, 500); camera.position.set(0, 0, 220);
  const root = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(tilt); tilt.add(body);

  /* ───────── what it reflects, and its lights: fixed to the screen ───────── */
  const env = (() => { const e = new THREE.Scene();
    e.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = mix(vec3(0.05, 0.04, 0.06), vec3(0.2, 0.2, 0.25), smoothstep(-0.3, 0.9, d.y)); c += vec3(0.16, 0.03, 0.09) * smoothstep(0.2, 1.0, d.x - d.z * 0.4); gl_FragColor = vec4(c, 1.0); }' })));
    /* a long cool strip at the upper left in front (one clean highlight down every body), a broad soft one overhead, and a pink strip behind on the right */
    [[-0.72, 0.42, 0.62, 5, 46, [7.5, 7.5, 8]], [0.05, 1, 0.35, 30, 18, [1.5, 1.5, 1.7]], [0.86, -0.1, -0.5, 6, 40, [5.2, 0.9, 2.6]]].forEach(([x, y, z, w, h, c]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide })); m.position.set(x, y, z).normalize().multiplyScalar(40); m.lookAt(0, 0, 0); e.add(m); });
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(e, 0.035).texture; pm.dispose(); e.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); return t; })();
  const key = new THREE.DirectionalLight(0xfff6ee, 2.5); key.position.set(-0.62, 0.7, 0.66); scene.add(key);
  const kick = new THREE.DirectionalLight(0xff4f9e, 1.7); kick.position.set(0.8, -0.3, -0.55); scene.add(kick);
  scene.add(new THREE.HemisphereLight(0xc9d2ee, 0x2a1f2a, 0.62));

  /* ───────── the vehicle ───────── */
  const PH = o => new THREE.MeshPhysicalMaterial(Object.assign({ envMap: env, envMapIntensity: 0.85, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.14 }, o));
  const paint = PH({ color: 0xf1eee7, roughness: 0.42 }), pink = PH({ color: 0xff2d8d, roughness: 0.38, emissive: 0xff2d8d, emissiveIntensity: 0.1 });
  const carbon = PH({ color: 0x17181c, roughness: 0.5, metalness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 1.1 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x565a63, roughness: 0.42, metalness: 0.85, envMap: env, envMapIntensity: 1.1 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0.9, envMap: env, envMapIntensity: 1.3, side: THREE.DoubleSide });
  const hot = new THREE.MeshBasicMaterial({ color: 0xffd9ea, toneMapped: false });
  const by = new Map(), put = (m, g) => { if (!by.has(m)) by.set(m, []); by.get(m).push(g); return g; };
  const turn = (pts, seg) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg); g.deleteAttribute('uv'); return g; };
  /* a tangent ogive: its tip at station s0, full radius r at s1; its edge from station a up to station b, closer toward the tip */
  const ogive = (r, s0, s1) => { const L = s1 - s0, rho = (r * r + L * L) / (2 * r); return s => Math.sqrt(Math.max(0, rho * rho - (s1 - s) * (s1 - s))) + r - rho; };
  const run = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const s = a + (b - a) * (1 - Math.pow(1 - i / n, 1.6)); return [f(s), Y(s)]; });
  const band = (r, a, b, d) => [[r - 0.01, Y(a)], [r + d, Y(a - 0.12)], [r + d, Y(b + 0.12)], [r - 0.01, Y(b)]];   // a ring a little proud of the body, from station a up to b
  const TINT = [[0, [0.6, 0.4, 0.27]], [0.45, [0.33, 0.27, 0.46]], [1, [0.78, 0.75, 0.7]]];
  const bell = (x, z, rt, rl) => { const pts = []; for (let i = 14; i >= 0; i--) { const u = i / 14; pts.push([rt + (rl - rt) * Math.pow(u, 0.62), Y(46.3 + u * 1.7)]); }
    const g = turn(pts, 20), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const u = clamp((Y(46.3) - p.getY(i)) / 1.7), j = u < TINT[1][0] ? 0 : 1, a = TINT[j], b = TINT[j + 1], f = clamp((u - a[0]) / (b[0] - a[0])); for (let c = 0; c < 3; c++) col[i * 3 + c] = a[1][c] + (b[1][c] - a[1][c]) * f; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); put(bellMat, g.translate(x, 0, z));
    put(hot, new THREE.CircleGeometry(rt * 1.5, 12).rotateX(Math.PI / 2).translate(x, Y(46.5), z).deleteAttribute('uv')); };
  const S = 44, BS = 30, cn = ogive(CR, 0, CN), bn = ogive(BR, BT, BN);
  /* the core: skirt, first stage, band, interstage, second stage and fairing, the pink of its nose */
  put(carbon, turn([[CR + 0.2, Y(46.5)], [CR + 0.2, Y(46.3)], [CR + 0.03, Y(43.5)], [CR, Y(43.4)]], S));
  put(paint, turn([[CR, Y(43.4)], [CR, Y(14.6)]], S));
  put(pink, turn(band(CR, 23.7, 21.5, 0.035), S));
  put(carbon, turn(band(CR, 14.6, 13.4, 0.05), S));
  put(paint, turn([[CR, Y(13.4)], [CR, Y(CN)], ...run(cn, CN, PN, 8).slice(1)], S));
  put(pink, turn(run(cn, PN, 0, 12), S));
  put(steel, new THREE.CircleGeometry(CR + 0.16, 28).rotateX(Math.PI / 2).translate(0, Y(46.45), 0).deleteAttribute('uv'));
  [[0, 1.12], [-0.97, -0.56], [0.97, -0.56]].forEach(([x, z]) => bell(x, z, 0.3, 0.86));
  /* a cable raceway up the first stage; four grid fins stowed on the interstage; four legs folded up from the skirt */
  put(paint, new THREE.BoxGeometry(0.34, 28, 0.14).translate(0, Y(29.4), CR + 0.04).rotateY(-0.78).deleteAttribute('uv'));
  for (let i = 0; i < 4; i++) { const phi = i * Math.PI / 2;
    put(steel, new THREE.BoxGeometry(1.36, 1.3, 0.2).translate(0, Y(14), CR + 0.2).rotateY(phi).deleteAttribute('uv'));
    put(steel, new THREE.BoxGeometry(0.5, 0.3, 0.32).translate(0, Y(13.2), CR + 0.1).rotateY(phi).deleteAttribute('uv'));
    const leg = new THREE.BoxGeometry(0.86, 9.6, 0.2), lp = leg.attributes.position; for (let j = 0; j < lp.count; j++) if (lp.getY(j) > 0) lp.setX(j, lp.getX(j) * 0.55);   // a leg narrows toward its top
    put(carbon, leg.translate(0, Y(41.3), CR + 0.1).rotateY(phi + Math.PI / 4).deleteAttribute('uv')); }
  /* the boosters: skirt, body, band, nose, engine; the fairing that holds each on; two pink fins at each foot */
  { const FIN = new THREE.Shape(); FIN.moveTo(0, Y(46.3)); FIN.lineTo(0, Y(40.4)); FIN.lineTo(1.55, Y(43.5)); FIN.lineTo(1.55, Y(46.0)); FIN.closePath();
    for (const sx of [-1, 1]) { const at = g => g.translate(sx * BC, 0, 0);
      put(carbon, at(turn([[BR + 0.14, Y(46.5)], [BR + 0.14, Y(46.3)], [BR + 0.02, Y(44.3)], [BR, Y(44.2)]], BS)));
      put(paint, at(turn([[BR, Y(44.2)], [BR, Y(BN)]], BS)));
      put(pink, at(turn(band(BR, 31.1, 29.6, 0.03), BS)));
      put(pink, at(turn(run(bn, BN, BT, 10), BS)));
      put(steel, at(new THREE.CircleGeometry(BR + 0.1, 20).rotateX(Math.PI / 2).translate(0, Y(46.45), 0).deleteAttribute('uv')));
      bell(sx * BC, 0, 0.26, 0.74);
      put(carbon, new THREE.CapsuleGeometry(0.22, 0.8, 3, 8).rotateZ(Math.PI / 2).scale(1, 1.6, 1.5).translate(sx * (CR + 0.1), Y(27.9), 0).deleteAttribute('uv'));
      put(steel, new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6).rotateZ(Math.PI / 2).translate(sx * (CR + 0.2), Y(42.2), 0).deleteAttribute('uv'));
      for (const a of [-0.85, 0.85]) put(pink, new THREE.ExtrudeGeometry(FIN, { depth: 0.14, bevelEnabled: false }).deleteAttribute('uv').translate(BR - 0.04, 0, -0.07).rotateY(sx > 0 ? a : Math.PI + a).translate(sx * BC, 0, 0)); } }
  for (const [m, list] of by) body.add(new THREE.Mesh(join(list), m));

  /* ───────── the flames, and the light under the engines ───────── */
  const sheet = new THREE.PlaneGeometry(2, 1).translate(0, -0.5, 0), blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, toneMapped: false, side: THREE.DoubleSide };
  const plumes = [[0, 5.6, 22.5, 1.1], [-BC, 2.6, 13.8, 2.7], [BC, 2.6, 13.8, 4.3]].map(([x, hw, len, seed]) => {
    const u = { t: { value: 0 }, k: { value: 1 }, seed: { value: seed } }, m = new THREE.Mesh(sheet, new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: PLUME_VS, fragmentShader: PLUME_FS }, blend)));
    m.position.set(x, Y(NOZ), 0); m.userData = { hw, len, u }; m.renderOrder = 3; body.add(m); return m; });
  const glowU = { k: { value: 1 } }, glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial(Object.assign({ uniforms: glowU, vertexShader: PLUME_VS, fragmentShader: GLOW_FS }, blend)));
  glow.renderOrder = 2; glow.scale.setScalar(24); scene.add(glow);

  /* ───────── a frame ─────────
     head: which way the nose points on the screen (radians, y down); roll: about its own axis; pitch: nose toward the
     viewer; flame: how long it burns (0 none, 1 cruising); t: the flicker's clock. Drawn only if something has changed. */
  const cam = new THREE.Vector3(), q = new THREE.Quaternion(), gp = new THREE.Vector3(); let last = '', dead = false;
  function draw({ head = -Math.PI / 2, roll = 0, pitch = 0, flame = 0.7, t = 0 }, force) {
    if (dead) return false;
    const key = Math.round(head * 90) + '|' + Math.round(roll * 90) + '|' + Math.round(pitch * 90) + '|' + Math.round(flame * 40) + '|' + Math.round(t * 24);
    if (key === last && !force) return false; last = key;
    const cx = Math.cos(head), sy = -Math.sin(head);
    root.rotation.z = Math.atan2(-cx, sy); camera.up.set(cx, sy, 0); camera.lookAt(0, 0, 0);
    tilt.rotation.x = pitch; body.rotation.y = roll; body.updateWorldMatrix(true, false);
    cam.set(0, 0, 1).applyQuaternion(body.getWorldQuaternion(q).invert()); const phi = Math.atan2(cam.x, cam.z);
    const on = flame > 0.02;
    for (const p of plumes) { p.visible = on; if (!on) continue; p.rotation.y = phi; p.scale.set(p.userData.hw, p.userData.len * flame, 1); p.userData.u.t.value = t; p.userData.u.k.value = clamp(0.55 + flame * 0.5); }
    glow.visible = on; if (on) { body.localToWorld(gp.set(0, Y(NOZ + 3 + 3 * flame), 0)); glow.position.copy(gp); glow.position.z += 6; glow.quaternion.copy(camera.quaternion); glow.scale.setScalar(16 + 9 * flame); glowU.k.value = clamp(0.4 + flame * 0.6); }
    hot.color.setRGB(on ? 1 : 0.06, on ? 0.85 : 0.05, on ? 0.92 : 0.06);
    renderer.render(scene, camera); return true;
  }
  /* a still of it, standing nose up, on a canvas of its own (the rail's handle): from station s0 to s1, hw units either side, at px pixels to a unit */
  function still({ s0 = -1, s1 = 70, hw = 7.4, px = 2, flame = 0.6, roll = 0.55 } = {}) {
    const c = document.createElement('canvas'); c.width = Math.round(hw * 2 * px); c.height = Math.round((s1 - s0) * px);
    draw({ head: -Math.PI / 2, roll, pitch: 0.06, flame, t: 0.3 }, true);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, (-hw - X0) * PX, (s0 - S0) * PX, hw * 2 * PX, (s1 - s0) * PX, 0, 0, c.width, c.height); last = ''; return c;
  }
  /* where the canvas is shown: whoever draws it takes it */
  function mount(parent) { if (canvas.parentNode !== parent) { parent.append(canvas); last = ''; } }
  const api = { canvas, draw, still, mount, hero: false, get dead() { return dead; }, onLost: null,
    /* settles once its shaders are built (off the frame, where the browser can), so its first sight costs nothing */
    ready: (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve()).then(() => { draw({ flame: 1 }, true); renderer.clear(); last = ''; }) };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; canvas.remove(); if (api.onLost) api.onLost(); });
  return api;
}
