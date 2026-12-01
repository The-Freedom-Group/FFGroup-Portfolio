/* Freedom Fire's headquarters, small, standing back from the launch pad: Unit 19 as it is at night (the photographs of
   chapter 10 and of the yard are what it is drawn from). A long low industrial unit: ribbed steel cladding over painted
   blockwork, the roller shutter with 19 above it, the door, the two lit office windows, and the black sign with the
   company's own mark (assets/brand/ff-logo.webp, the real artwork) lit over them; lamps under the eave pooling light down
   the wall and on the damp ground in front.
   It is painted, not lit: one picture for the front, drawn once, so it costs the scene a handful of triangles and no
   lights. Local axes: x along the front, y up, z out of the front toward the viewer; in metres, like the pad. */
import * as THREE from 'three';
import { softDisc } from './planets.js';

const W = 26, H = 8.6, D = 15, RISE = 1.5;                         // the front's length, the eave's height, how deep it is, the roof's rise to its ridge
const SIGN = { x: 5.6, y: H - 2.45, w: 9.6, h: 3.1 };              // the sign: its middle along the front and up the wall, and its size
const SHUTTER = [-5.6, 5.2, 4.7], DOOR = [1.35, 1.1, 2.15];        // the shutter (its middle, width, height) and the door (its left edge, width, height)
const WINDOWS = [[4.0, 2.3], [7.4, 3.0]], WIN_Y = [1.15, 2.95];    // the two office windows (left edge, width), and their sill and head
const LAMPS = [-10.4, -1.2, 11.6];                                 // lamps under the eave, along the front

export function createHQ({ small = false } = {}) {
  const group = new THREE.Group(), PX = small ? 26 : 40;           // the front's picture, in pixels to a metre
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  /* ribbed cladding, as a night photograph shows it: near black, a faint line of light down each rib */
  const cladding = (x, w, h, y0 = 0) => { x.fillStyle = '#10131a'; x.fillRect(0, y0, w, h); const step = 0.3 * PX;
    for (let i = 0; i * step < w; i++) { x.fillStyle = 'rgba(160,176,205,.085)'; x.fillRect(Math.round(i * step), y0, Math.max(1, PX * 0.045), h); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(Math.round(i * step + step * 0.55), y0, Math.max(1, PX * 0.07), h); } };
  /* the front: cladding above, painted blockwork below, the shutter, 19, the door, the window frames, and the light on it */
  const front = canvas(Math.round(W * PX), Math.round(H * PX), (x, w, h) => {
    const X = m => (m + W / 2) * PX, Y = m => h - m * PX, base = 3.25;                       // metres along the front (0 its middle) and up the wall, to pixels
    cladding(x, w, h);
    x.fillStyle = '#0c0d11'; x.fillRect(0, Y(base), w, base * PX);                            // the blockwork, painted
    x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = 1; for (let r = 0; r * 0.225 < base; r++) { const y = Math.round(Y(r * 0.225)) + 0.5; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let c = (r % 2) * 0.22; c < W; c += 0.44) { x.beginPath(); x.moveTo(c * PX, y); x.lineTo(c * PX, y - 0.225 * PX); x.stroke(); } }
    x.fillStyle = '#08090c'; x.fillRect(0, Y(base) - 2, w, 3);                                 // the flashing between the two
    /* the light on the wall: the sign's own spill, and the pool under each lamp */
    const pool = (mx, my, r, c, a) => { const g = x.createRadialGradient(X(mx), Y(my), 0, X(mx), Y(my), r * PX); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.5, `rgba(${c},${a * 0.36})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(X(mx - r), Y(my + r), 2 * r * PX, 2 * r * PX); };
    x.globalCompositeOperation = 'lighter';
    pool(SIGN.x, SIGN.y - 1.2, 7.5, '150,170,215', 0.34);
    LAMPS.forEach(l => { pool(l, H - 1.9, 3.6, '255,214,160', 0.5); pool(l, 1.4, 4.4, '255,205,150', 0.2); });
    WINDOWS.forEach(([l, ww]) => pool(l + ww / 2, 0.7, 2.6, '255,190,120', 0.22));
    x.globalCompositeOperation = 'source-over';
    /* the shutter: slats, a guide each side, the box over it */
    { const [mx, sw, sh] = SHUTTER, l = X(mx - sw / 2), t = Y(sh); x.fillStyle = '#0a0b0e'; x.fillRect(l - 0.14 * PX, t - 0.4 * PX, (sw + 0.28) * PX, sh * PX + 0.4 * PX); x.fillStyle = '#14161b'; x.fillRect(l, t, sw * PX, sh * PX);
      for (let y = t; y < h; y += Math.max(2, 0.105 * PX)) { x.fillStyle = 'rgba(255,255,255,.055)'; x.fillRect(l, Math.round(y), sw * PX, 1); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(l, Math.round(y) + 1, sw * PX, 1); }
      const g = x.createLinearGradient(0, t, 0, h); g.addColorStop(0, 'rgba(255,214,160,.16)'); g.addColorStop(0.6, 'rgba(255,214,160,.03)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = g; x.fillRect(l, t, sw * PX, sh * PX);
      /* the unit's number, on the cladding over the shutter */
      x.fillStyle = '#040506'; x.font = `700 ${Math.round(1.25 * PX)}px "Anton", Impact, "Arial Narrow Bold", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('19', X(mx + sw / 2 + 0.2), Y(sh + 0.95)); }
    /* the door, with its lit glazed panel and the entry pad beside it */
    { const [l, dw, dh] = DOOR; x.fillStyle = '#06070a'; x.fillRect(X(l) - 3, Y(dh) - 3, dw * PX + 6, dh * PX + 3); x.fillStyle = '#15171d'; x.fillRect(X(l), Y(dh), dw * PX, dh * PX);
      x.fillStyle = '#ffcf8f'; x.fillRect(X(l + 0.28), Y(dh - 0.3), (dw - 0.56) * PX, 0.62 * PX); x.fillStyle = '#9fd0ff'; x.fillRect(X(l + dw + 0.22), Y(1.45), 0.12 * PX, 0.2 * PX); }
    /* the windows' frames and sills (their light is its own bright plane, in front) */
    WINDOWS.forEach(([l, ww]) => { x.fillStyle = '#050608'; x.fillRect(X(l) - 0.13 * PX, Y(WIN_Y[1]) - 0.13 * PX, (ww + 0.26) * PX, (WIN_Y[1] - WIN_Y[0] + 0.3) * PX); });
    /* and the wall darkening away from the lights, toward its ends and its foot */
    const v = x.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(0.2, 'rgba(0,0,0,0)'); v.addColorStop(0.86, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  });
  const side = canvas(Math.round(D * PX * 0.5), Math.round(H * PX * 0.5), (x, w, h) => { x.scale(0.5, 0.5); cladding(x, w * 2, h * 2); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, w * 2, h * 2); });
  const dark = new THREE.MeshBasicMaterial({ color: 0x06070a }), sideM = new THREE.MeshBasicMaterial({ map: side }), frontM = new THREE.MeshBasicMaterial({ map: front });
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [sideM, sideM, dark, dark, frontM, sideM]); body.position.y = H / 2; group.add(body);
  /* the roof: a shallow pitch, its ridge along the front; the two gable ends closed */
  { const g = new THREE.BufferGeometry(), x = W / 2 + 0.3, z = D / 2 + 0.3, v = [-x, H, z, x, H, z, x, H + RISE, 0, -x, H + RISE, 0, -x, H, -z, x, H, -z];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2]); group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x090a0e, side: THREE.DoubleSide })));
    const eave = new THREE.Mesh(new THREE.BoxGeometry(W + 0.7, 0.22, 0.5), new THREE.MeshBasicMaterial({ color: 0x1b1e25 })); eave.position.set(0, H + 0.02, z - 0.1); group.add(eave); }
  /* the sign: black, with the company's own mark and its line of contact details, lit */
  const SW = 768, SH = Math.round(768 * SIGN.h / SIGN.w);
  const signTex = canvas(SW, SH, () => {}), sx = signTex.image.getContext('2d');
  const paintSign = logo => { sx.fillStyle = '#050506'; sx.fillRect(0, 0, SW, SH); sx.strokeStyle = 'rgba(255,255,255,.16)'; sx.lineWidth = 3; sx.strokeRect(4.5, 4.5, SW - 9, SH - 9);
    if (logo) { const lw = SW * 0.66, lh = lw * logo.height / logo.width; sx.drawImage(logo, (SW - lw) / 2, SH * 0.1, lw, lh); }
    sx.fillStyle = '#f2f2f2'; sx.font = `600 ${Math.round(SH * 0.092)}px "Inter", "Segoe UI", Arial, sans-serif`; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.fillText('0333 772 2723   |   www.freedom-fire.co.uk', SW / 2, SH * 0.865); signTex.needsUpdate = true; };
  paintSign(null);
  { const im = new Image(); im.decoding = 'async'; im.onload = () => paintSign(im); im.src = 'assets/brand/ff-logo.webp'; }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), new THREE.MeshBasicMaterial({ map: signTex, color: new THREE.Color(1.5, 1.5, 1.5) })); sign.position.set(SIGN.x, SIGN.y, D / 2 + 0.14); group.add(sign);
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(SIGN.w + 0.16, SIGN.h + 0.16, 0.12), dark); signBox.position.set(SIGN.x, SIGN.y, D / 2 + 0.06); group.add(signBox);
  /* the office windows: warm light behind blinds, brighter than anything painted can be */
  const winTex = canvas(128, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe2b0'); g.addColorStop(1, '#ffb866'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(120,60,10,.16)'; for (let y = 0; y < h; y += 6) x.fillRect(0, y, w, 2); x.fillStyle = '#0a0a0c'; x.fillRect(w / 2 - 2, 0, 4, h); });
  const winM = new THREE.MeshBasicMaterial({ map: winTex, color: new THREE.Color(2.1, 1.9, 1.7) });
  WINDOWS.forEach(([l, ww]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, WIN_Y[1] - WIN_Y[0]), winM); m.position.set(l + ww / 2, (WIN_Y[0] + WIN_Y[1]) / 2, D / 2 + 0.05); group.add(m); });
  /* the lamps under the eave, and their light on the ground in front (and the windows', and the sign's) */
  const glowTex = softDisc(64, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.3)'], [0.6, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,0)']]);
  LAMPS.forEach(l => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 2) })); b.position.set(l, H - 1.05, D / 2 + 0.22); group.add(b);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1.5, 1.2, 0.85), depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(l, H - 1.15, D / 2 + 0.5); s.scale.setScalar(2.6); group.add(s); });
  const spill = canvas(256, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
    const pool = (px, r, c, a) => { const g = x.createRadialGradient(px * w, 0, 0, px * w, 0, r * h); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.45, `rgba(${c},${a * 0.3})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, w, h); };
    LAMPS.forEach(l => pool((l + W / 2 + 3) / (W + 6), 0.95, '255,205,150', 0.55)); WINDOWS.forEach(([l, ww]) => pool((l + ww / 2 + W / 2 + 3) / (W + 6), 0.7, '255,180,110', 0.4)); pool((SIGN.x + W / 2 + 3) / (W + 6), 1.3, '150,170,215', 0.16); });
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(W + 6, 11), new THREE.MeshBasicMaterial({ map: spill, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.06, D / 2 + 5.5); yard.renderOrder = 1; group.add(yard);
  return { group, size: { W, H: H + RISE, D } };
}
