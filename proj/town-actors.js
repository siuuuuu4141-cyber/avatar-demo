// Personajes voxel detallados (caras, pelo, ropa, manos, zapatos), nino y balon, hojas, polvo, orbe y ondas.
import { THREE, T_FREEZE, T_UNFREEZE, clamp, lerp, smooth, easeOutBack, rng, glowTexture } from "./town-core.js";

const PEOPLE = [
  { x: -2.3, z: 2.9, rot: 0.35, s: 1.0, skin: "#f0c39a", shirt: "#e2574c", pants: "#2f3556", hair: "#3a2a1e", shoes: "#3a2a20" },
  { x: 2.3, z: 3.9, rot: -0.4, s: 1.05, skin: "#c98e64", shirt: "#3f8f7a", pants: "#3a3244", hair: "#231a16", shoes: "#2a221c" },
  { x: -2.1, z: 5.6, rot: 0.2, s: 0.95, skin: "#f2cda6", shirt: "#f2b134", pants: "#34405e", hair: "#5a3a24", shoes: "#4a3020" },
  { x: 2.2, z: 5.2, rot: -0.3, s: 1.08, skin: "#8d5a3c", shirt: "#7a5fc0", pants: "#2b2f47", hair: "#1a1414", shoes: "#211a16" },
  { x: -2.2, z: 7.4, rot: 0.1, s: 1.0, skin: "#e8b58c", shirt: "#4c8fd6", pants: "#3b2f3f", hair: "#6b4a2a", shoes: "#3a2a20" },
  { x: 2.0, z: 7.6, rot: 0.0, s: 0.92, skin: "#f0c39a", shirt: "#e86a92", pants: "#2f3556", hair: "#3a2a1e", shoes: "#2b2320" },
  { x: 3.0, z: 2.9, rot: -0.6, s: 1.04, skin: "#c98e64", shirt: "#5aa85a", pants: "#33304a", hair: "#241a12", shoes: "#2a221c" },
  { x: -0.5, z: 6.9, rot: 3.1, s: 1.0, skin: "#f2cda6", shirt: "#ee7c3c", pants: "#2e3a5c", hair: "#402c1c", shoes: "#3a2a20" },
  { x: 2.6, z: 5.6, rot: -0.4, s: 0.97, skin: "#8d5a3c", shirt: "#f2d16b", pants: "#3a3248", hair: "#151010", shoes: "#211a16" },
  { x: 3.3, z: 1.6, rot: -0.5, s: 1.02, skin: "#e8b58c", shirt: "#d6455d", pants: "#2f3556", hair: "#4a3220", shoes: "#2b2320" },
  { x: -2.2, z: 0.2, rot: 0.8, s: 0.98, skin: "#f0c39a", shirt: "#4fb0c9", pants: "#38304a", hair: "#2c1e16", shoes: "#3a2a20" },
  { x: 0.9, z: 0.5, rot: 2.9, s: 1.06, skin: "#c98e64", shirt: "#f29a4a", pants: "#2c3350", hair: "#1c1512", shoes: "#211a16" },
  { x: -2.5, z: 6.2, rot: 0.5, s: 0.93, skin: "#f2cda6", shirt: "#b46ad6", pants: "#2d3147", hair: "#33231a", shoes: "#2b2320" },
];
const KID = { x: -1.1, z: 2.4, rot: 0.9, s: 0.82, kid: true, skin: "#f2c49b", shirt: "#ffd166", pants: "#3a4a6b", hair: "#3a2a1e", shoes: "#c0483c" };

// Destino de cada uno cuando se descongela: se acercan a la camara en grupo (idx 0 = nino)
const TARGETS = [
  [-0.5, 3.35], [0.95, 2.7], [-1.05, 2.2], [0.15, 1.7], [1.1, 1.25], [-0.65, 1.15], [0.45, 0.95],
  [-1.1, 3.6], [1.05, 3.75], [-0.3, 4.25], [1.15, 4.25], [-0.85, 4.75], [0.55, 5.0], [-0.15, 5.55],
];

const FACE_X = 0.45, FACE_Z = 8.6; // camara final: todos giran hacia aqui

const E0 = new THREE.Color("#2a2233");
const E1 = new THREE.Color("#ffc24a");

function makePerson(core, cfg, idx) {
  const { L } = core;
  const g = new THREE.Group();
  g.position.set(cfg.x, 0, cfg.z);
  g.scale.setScalar(cfg.s);
  const dark = (c, k) => new THREE.Color(c).multiplyScalar(k);
  const mix = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);

  const skinM = L(cfg.skin), skinD = L(dark(cfg.skin, 0.87)), skinDD = L(dark(cfg.skin, 0.78));
  const shirtM = L(cfg.shirt), shirtD = L(dark(cfg.shirt, 0.8)), shirtDD = L(dark(cfg.shirt, 0.68));
  const pantsM = L(cfg.pants), pantsD = L(dark(cfg.pants, 0.8));
  const hairM = L(cfg.hair), hairD = L(dark(cfg.hair, 0.72));
  const beltM = L("#3a2b24"), goldM = L("#d9a24a"), buttonM = L("#f2e6c8");
  const shoeM = L(cfg.shoes || "#2b2320"), soleM = L("#17120f"), sockM = L("#d8d2c6");
  const lipM = L(cfg.kid ? "#7f3532" : "#8a3b37"), whiteM = L("#f6f1e8"), blushM = L(mix(cfg.skin, "#e27a6a", 0.34));
  const frameM = L("#241d24");

  // ---- Piernas con zapato, suela y calcetin ----
  const legGeo = new THREE.BoxGeometry(0.17, 0.42, 0.17);
  const mkLeg = (sx) => {
    const pv = new THREE.Group();
    pv.position.set(sx * 0.11, 0.42, 0);
    const m = new THREE.Mesh(legGeo, pantsM);
    m.position.y = -0.21;
    pv.add(m);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.035, 0.178), pantsD);
    cuff.position.y = -0.4;
    pv.add(cuff);
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.035, 0.172), sockM);
    sock.position.y = -0.335;
    pv.add(sock);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.188, 0.072, 0.285), shoeM);
    shoe.position.set(0, -0.377, 0.05);
    pv.add(shoe);
    const toe = new THREE.Mesh(new THREE.BoxGeometry(0.192, 0.045, 0.07), L(dark(cfg.shoes || "#2b2320", 0.78)));
    toe.position.set(0, -0.39, 0.185);
    pv.add(toe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.196, 0.022, 0.295), soleM);
    sole.position.set(0, -0.411, 0.05);
    pv.add(sole);
    g.add(pv);
    return pv;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);

  // ---- Torso con cuello, botones, bolsillo, cinturon y cremallera ----
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.26), shirtM);
  torso.position.y = 0.65;
  g.add(torso);
  for (const sx of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.03), shirtD);
    col.position.set(sx * 0.088, 0.836, 0.128);
    col.rotation.z = sx * 0.55;
    g.add(col);
  }
  const backCol = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.065, 0.035), shirtD);
  backCol.position.set(0, 0.848, -0.128);
  g.add(backCol);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.4, 0.014), shirtD);
  placket.position.set(0, 0.645, 0.133);
  g.add(placket);
  for (const by of [0.78, 0.65, 0.52]) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), buttonM);
    btn.position.set(0, by, 0.139);
    g.add(btn);
  }
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.095, 0.016), shirtD);
  pocket.position.set(-0.125, 0.71, 0.134);
  g.add(pocket);
  const pocketLine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.016, 0.02), shirtDD);
  pocketLine.position.set(-0.125, 0.752, 0.136);
  g.add(pocketLine);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.455, 0.062, 0.273), beltM);
  belt.position.y = 0.452;
  g.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.024), goldM);
  buckle.position.set(0, 0.452, 0.14);
  g.add(buckle);
  // Mochila para dos personas
  if (idx === 6 || idx === 13) {
    const bagM = L("#7a5a3a"), bagD = L("#5e4229");
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.15), bagM);
    bag.position.set(0, 0.66, -0.205);
    g.add(bag);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.11, 0.16), bagD);
    flap.position.set(0, 0.79, -0.207);
    g.add(flap);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.02), goldM);
    clasp.position.set(0, 0.755, -0.285);
    g.add(clasp);
    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.022), bagD);
      strap.position.set(sx * 0.115, 0.73, 0.134);
      g.add(strap);
    }
  }

  // ---- Brazos con manga, puno, mano y pulgar ----
  const armGeo = new THREE.BoxGeometry(0.13, 0.4, 0.13);
  const mkArm = (sx) => {
    const pv = new THREE.Group();
    pv.position.set(sx * 0.29, 0.84, 0);
    const m = new THREE.Mesh(armGeo, shirtM);
    m.position.y = -0.19;
    pv.add(m);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.045, 0.148), shirtD);
    cuff.position.y = -0.36;
    pv.add(cuff);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.115), skinM);
    hand.position.y = -0.43;
    pv.add(hand);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.06, 0.052), skinD);
    thumb.position.set(-sx * 0.062, -0.418, 0.03);
    pv.add(thumb);
    g.add(pv);
    return pv;
  };
  const armL = mkArm(-1), armR = mkArm(1);

  // ---- Cabeza ----
  const headRef = new THREE.Group();
  headRef.position.y = 1.07;
  g.add(headRef);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), skinD);
  neck.position.y = -0.185;
  headRef.add(neck);
  headRef.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.33, 0.33), skinM));
  // orejas
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.078), skinD);
    ear.position.set(sx * 0.182, -0.005, -0.005);
    headRef.add(ear);
  }
  // mejillas, nariz y boca
  for (const sx of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.034, 0.018), blushM);
    ch.position.set(sx * 0.117, -0.05, 0.168);
    headRef.add(ch);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.078, 0.062), skinD);
  nose.position.set(0, -0.012, 0.185);
  headRef.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(cfg.kid ? 0.08 : 0.115, cfg.kid ? 0.04 : 0.026, 0.022), lipM);
  mouth.position.set(0, -0.104, 0.168);
  headRef.add(mouth);
  if (idx % 6 === 3) {
    // barba y bigote
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.03), hairD);
    beard.position.set(0, -0.135, 0.164);
    headRef.add(beard);
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.03, 0.024), hairD);
    stache.position.set(0, -0.076, 0.172);
    headRef.add(stache);
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.026), hairD);
    chin.position.set(0, -0.155, 0.16);
    headRef.add(chin);
  }
  // cejas
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.026, 0.024), hairD);
    brow.position.set(sx * 0.078, 0.097, 0.17);
    brow.rotation.z = sx * (cfg.kid ? 0.16 : 0.1);
    headRef.add(brow);
  }
  // ojos: blanco + iris (el iris usa eyesMat: oscuro -> dorado brillante al final)
  const eyes = [];
  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.078, 0.022), whiteM);
    sclera.position.set(sx * 0.078, 0.027, 0.168);
    headRef.add(sclera);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.064, 0.03), core.eyesMat);
    eye.position.set(sx * 0.078, 0.025, 0.172);
    headRef.add(eye);
    eyes.push(eye);
  }

  // ---- Peinados / gorras segun idx ----
  const p = idx % 6;
  const cap = () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.105, 0.355), hairM);
    m.position.y = 0.19;
    headRef.add(m);
  };
  const fringe = () => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.04), hairM);
    f.position.set(0, 0.14, 0.166);
    headRef.add(f);
    for (const sx of [-1, 1]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.135, 0.1), hairM);
      s.position.set(sx * 0.163, 0.1, 0.09);
      headRef.add(s);
    }
  };
  const backHair = (h, y) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, 0.04), hairM);
    b.position.set(0, y, -0.166);
    headRef.add(b);
  };
  if (p === 0) {
    cap(); fringe(); backHair(0.17, 0.09);
    const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.07), hairM);
    tuft.position.set(0.06, 0.265, 0.03);
    tuft.rotation.z = 0.5;
    headRef.add(tuft);
    if (cfg.kid) {
      const t2 = tuft.clone(); t2.position.set(-0.05, 0.26, -0.02); t2.rotation.z = -0.6; headRef.add(t2);
    }
  } else if (p === 1) {
    cap(); backHair(0.13, 0.1);
    for (const sx of [-1, 1]) {
      const sb = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.1, 0.06), hairM);
      sb.position.set(sx * 0.17, 0.09, 0.05);
      headRef.add(sb);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.21), hairM);
    top.position.set(0.02, 0.25, 0.02);
    headRef.add(top);
  } else if (p === 2) {
    cap();
    const part = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.345), hairM);
    part.position.set(-0.085, 0.24, 0);
    headRef.add(part);
    const swept = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.075, 0.048), hairM);
    swept.position.set(0.045, 0.155, 0.164);
    swept.rotation.z = -0.12;
    headRef.add(swept);
    backHair(0.15, 0.09);
  } else if (p === 3) {
    cap(); fringe(); backHair(0.14, 0.1);
  } else if (p === 4) {
    cap(); backHair(0.2, 0.07);
    const bun = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.155, 0.15), hairM);
    bun.position.set(0, 0.25, -0.09);
    headRef.add(bun);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.16), L("#c9a25a"));
    band.position.set(0, 0.195, -0.09);
    headRef.add(band);
    // gafas
    for (const sx of [-1, 1]) {
      for (const [w, h, ox, oy] of [[0.105, 0.014, 0, 0.078], [0.105, 0.014, 0, -0.03], [0.014, 0.108, sx * 0.052, 0.024], [0.014, 0.108, -sx * 0.052, 0.024]]) {
        const fr = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), frameM);
        fr.position.set(sx * 0.078 + ox, 0.026 + oy, 0.178);
        headRef.add(fr);
      }
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.02), frameM);
    bridge.position.set(0, 0.05, 0.178);
    headRef.add(bridge);
  } else {
    // gorra
    const hatCols = ["#c0483c", "#3f6f8f", "#4f7f5a", "#b46ad6"];
    const hatM = L(hatCols[idx % 4]);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.378, 0.09, 0.372), hatM);
    crown.position.y = 0.2;
    headRef.add(crown);
    const button = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.05), L(dark(hatCols[idx % 4], 0.75)));
    button.position.y = 0.262;
    headRef.add(button);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.17), L(dark(hatCols[idx % 4], 0.85)));
    visor.position.set(0, 0.163, 0.25);
    headRef.add(visor);
    backHair(0.12, 0.09);
    for (const sx of [-1, 1]) {
      const sb = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.095, 0.06), hairM);
      sb.position.set(sx * 0.17, 0.08, 0.05);
      headRef.add(sb);
    }
  }

  // Panuelo para una persona
  if (idx === 8) {
    const scM = L("#d6455d");
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.095, 0.3), scM);
    wrap.position.y = -0.13;
    headRef.add(wrap);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.27, 0.05), scM);
    tail.position.set(0.09, -0.26, 0.15);
    tail.rotation.z = -0.08;
    headRef.add(tail);
    const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.05), L(dark("#d6455d", 0.85)));
    tail2.position.set(0.02, -0.24, 0.16);
    tail2.rotation.z = 0.06;
    headRef.add(tail2);
  }

  core.scene.add(g);
  const lockedYaw = cfg.rot + 0.18 * Math.sin(T_FREEZE * 0.45 + idx * 1.37);
  const targetYaw = Math.atan2(FACE_X - cfg.x, FACE_Z - cfg.z);
  let delta = targetYaw - lockedYaw;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  return {
    g, legL, legR, armL, armR, headRef, eyes, cfg, idx, kid: !!cfg.kid, lockedYaw, delta,
    phase: idx * 1.37, tx: TARGETS[idx][0], tz: TARGETS[idx][1],
  };
}

export function orbPos(t, out) {
  if (t < 50) { out.set(0.5, 0.85, 3.0); return out; }
  if (t < 54) { out.set(0.5, 0.85 + 0.07 * Math.sin((t - 50) * 3.0), 3.0); return out; }
  if (t < 57) { const u = smooth(0, 1, (t - 54) / 3); out.set(lerp(0.5, 1.1, u), 0.85, lerp(3.0, 5.0, u)); return out; }
  if (t < 60) { const u = smooth(0, 1, (t - 57) / 3); out.set(lerp(1.1, -0.3, u), 0.88, lerp(5.0, 7.9, u)); return out; }
  if (t < 66) {
    const pts = [[-0.3, 0.9, 7.9], [-0.6, 0.92, 6.6], [-0.3, 0.94, 5.2], [0.2, 0.95, 3.6], [0, 1.0, 1.45]];
    const u = clamp((t - 60) / 6, 0, 0.9999) * 4;
    const i = Math.floor(u), f = u - i;
    const a = pts[i], b = pts[i + 1];
    out.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f));
    return out;
  }
  // Sube en espiral por fuera de la torre y entra a la campana al final
  const u = clamp((t - 66) / 6, 0, 1);
  let r, y;
  if (u < 0.82) {
    const uu = u / 0.82;
    r = 2.25 - 0.35 * uu;
    y = lerp(0.95, 7.5, smooth(0, 1, uu));
  } else {
    const v = (u - 0.82) / 0.18;
    r = 1.9 * (1 - v);
    y = lerp(7.5, 8.55, smooth(0, 1, v));
  }
  const ang = u * Math.PI * 2;
  out.set(Math.sin(ang) * r, y, -0.8 + Math.cos(ang) * r);
  return out;
}

function buildRing(core, color) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.94, 1.0, 72),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.1, -0.8);
  m.visible = false;
  core.scene.add(m);
  return m;
}

function ballTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 32;
  const g = c.getContext("2d");
  g.fillStyle = "#f2e8d2"; g.fillRect(0, 0, 64, 32);
  g.fillStyle = "#e2574c";
  for (const [x, y] of [[10, 10], [32, 6], [54, 12], [20, 24], [44, 25], [4, 26]]) {
    g.beginPath(); g.arc(x, y, 6.2, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "rgba(40,30,30,0.45)"; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(0, 16); g.lineTo(64, 16); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildActors(core) {
  const { scene, L } = core;
  core.eyesMat = new THREE.MeshBasicMaterial({ color: E0.clone() });

  const list = [];
  list.push(makePerson(core, KID, 0));
  PEOPLE.forEach((p, i) => list.push(makePerson(core, p, i + 1)));

  // Balon con textura de paneles
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), L("#ffffff", { map: ballTexture() }));
  ball.position.set(-0.65, 0.16, 2.5);
  scene.add(ball);

  // Hojas de otoño
  const r = rng(4242);
  const leafMats = ["#d9772e", "#c9502c", "#e0a33a", "#a8522a"].map((c) => L(c));
  const leafGeo = new THREE.PlaneGeometry(0.15, 0.09);
  const leaves = [];
  for (let i = 0; i < 46; i++) {
    const m = new THREE.Mesh(leafGeo, leafMats[i % 4]);
    m.material.side = THREE.DoubleSide;
    scene.add(m);
    leaves.push({
      m,
      a: r() * 6.283,
      rad: 0.5 + r() * 1.9,
      y: 0.25 + r() * 2.3,
      sp: (0.5 + r() * 0.8) * (r() < 0.5 ? -1 : 1),
      ph: r() * 6.283,
    });
  }

  // Polvo dorado flotante
  const r2 = rng(777);
  const ND = 140;
  const base = new Float32Array(ND * 3);
  const phase = new Float32Array(ND);
  for (let i = 0; i < ND; i++) {
    base[i * 3] = (r2() - 0.5) * 12;
    base[i * 3 + 1] = 0.5 + r2() * 3.7;
    base[i * 3 + 2] = -2 + r2() * 10.5;
    phase[i] = r2() * 6.283;
  }
  const dgeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(base);
  dgeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
  const dmat = new THREE.PointsMaterial({
    color: 0xfff0c4, size: 0.075, sizeAttenuation: true, transparent: true, opacity: 0.55,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dgeo, dmat);
  scene.add(dust);

  // Orbe ("tu")
  const og = new THREE.Group();
  const orbTex = glowTexture();
  og.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3cf })));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: orbTex, color: 0xffcf6b, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  halo.scale.set(1.35, 1.35, 1);
  og.add(halo);
  const light = new THREE.PointLight(0xffb066, 0, 9, 1.6);
  og.add(light);
  scene.add(og);
  const trail = [];
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: orbTex, color: 0xffc46a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    s.visible = false;
    scene.add(s);
    trail.push(s);
  }

  const rings = {
    f1: buildRing(core, 0x9fe0ff),
    f2: buildRing(core, 0x9fe0ff),
    g1: buildRing(core, 0xffcf6b),
    g2: buildRing(core, 0xffcf6b),
  };

  return { list, ball, eyesMat: core.eyesMat, leaves, dust, dustBase: base, dustPhase: phase, dpos, orb: { g: og, halo, light }, trail, rings };
}

export function poseActors(act, t, wt) {
  const eyeOn = clamp(smooth(72.2, 73.7, t) * (t > 74 ? 1 + 0.2 * Math.sin((t - 74) * 5.0) : 1), 0, 1);
  act.eyesMat.color.copy(E0).lerp(E1, eyeOn);
  const eyeScale = 1 + 0.35 * eyeOn;

  for (const p of act.list) {
    const c = p.cfg;
    const turn = t > 72.06 ? clamp((t - 72.06 - p.idx * 0.025) / 1.5, 0, 1) : 0;
    const te = easeOutBack(turn);
    const s1 = 1 - clamp(turn * 1.15, 0, 1);
    const wander = 0.18 * Math.sin(wt * 0.45 + p.phase);
    p.g.rotation.y = t < T_UNFREEZE ? c.rot + wander : p.lockedYaw + p.delta * te;
    p.headRef.rotation.x = -0.12 * turn;
    for (const e of p.eyes) e.scale.setScalar(eyeScale);

    // Al descongelarse caminan hacia la camara y se paran mirandote
    const mv0 = 72.12 + p.idx * 0.03, mv1 = 74.5 + p.idx * 0.03;
    const u = t <= 72 ? 0 : clamp((t - mv0) / (mv1 - mv0), 0, 1);
    const ue = smooth(0, 1, u);
    p.g.position.x = lerp(c.x, p.tx, ue);
    p.g.position.z = lerp(c.z, p.tz, ue);
    const walk = Math.sin(Math.PI * u);
    const ws = Math.sin(wt * 8.5 + p.phase) * 0.5 * walk;
    const bobW = 0.05 * walk * Math.abs(Math.sin(wt * 8.5 + p.phase));

    if (p.kid) {
      const kick = Math.sin(wt * 3.2);
      p.legR.rotation.x = (-0.15 - 0.62 * Math.max(0, kick)) * s1 + ws;
      p.legL.rotation.x = 0.1 * s1 - ws;
      p.armL.rotation.x = -ws * 0.8;
      p.armR.rotation.x = ws * 0.8;
      p.armL.rotation.z = 0.45 * s1;
      p.armR.rotation.z = -0.45 * s1;
      p.g.position.y = 0.03 * Math.abs(Math.sin(wt * 3.2)) * s1 + bobW;
    } else {
      const swing = Math.sin(wt * 4.2 + p.phase);
      p.legL.rotation.x = swing * 0.55 * s1 + ws;
      p.legR.rotation.x = -swing * 0.55 * s1 - ws;
      p.armL.rotation.x = -swing * 0.5 * s1 - ws * 0.8;
      p.armR.rotation.x = swing * 0.5 * s1 + ws * 0.8;
      p.armL.rotation.z = 0;
      p.armR.rotation.z = 0;
      p.g.position.y = Math.abs(Math.sin(wt * 4.2 + p.phase)) * 0.05 * s1 + bobW;
    }
  }

  // Balon
  const xw = t < T_UNFREEZE ? wt : T_FREEZE;
  const yFrozen = 0.16 + Math.abs(Math.sin(T_FREEZE * 3.2)) * 1.08;
  let by;
  if (t < T_UNFREEZE) by = 0.16 + Math.abs(Math.sin(wt * 3.2)) * 1.08;
  else {
    const dt = t - T_UNFREEZE;
    by = Math.max(0.16, yFrozen - 4.9 * dt * dt);
  }
  act.ball.position.set(-0.65 + 0.1 * Math.sin(xw * 1.6), by, 2.5);
  act.ball.rotation.z = -xw * 1.8;

  // Hojas
  const yFrozenLeaf = (l) => l.y + 0.22 * Math.sin(T_FREEZE * 1.7 + l.ph);
  for (const l of act.leaves) {
    const useT = t < T_UNFREEZE ? wt : T_FREEZE;
    const sw = l.a + useT * l.sp * 0.9;
    let y = l.y + 0.22 * Math.sin(useT * 1.7 + l.ph);
    if (t > T_UNFREEZE) {
      const dt = t - T_UNFREEZE;
      y = Math.max(0.07, yFrozenLeaf(l) - 0.5 * 5.4 * dt * dt);
    }
    l.m.position.set(-1.1 + Math.cos(sw) * l.rad, y, 2.4 + Math.sin(sw) * l.rad * 0.85);
    l.m.rotation.set(l.ph + useT * l.sp, sw * 1.3, l.ph * 0.5 + useT * l.sp * 0.6);
  }

  // Polvo
  for (let i = 0; i < act.dustPhase.length; i++) {
    const ph = act.dustPhase[i];
    act.dpos[i * 3] = act.dustBase[i * 3] + Math.sin(wt * 0.55 + ph) * 0.5;
    act.dpos[i * 3 + 1] = act.dustBase[i * 3 + 1] + Math.sin(wt * 0.7 + ph * 1.3) * 0.35;
    act.dpos[i * 3 + 2] = act.dustBase[i * 3 + 2] + Math.cos(wt * 0.45 + ph) * 0.5;
  }
  act.dust.geometry.attributes.position.needsUpdate = true;

  // Orbe y estela
  const vis = smooth(50, 50.4, t) * (1 - smooth(72, 72.3, t));
  const o = _v1;
  orbPos(t, o);
  act.orb.g.position.copy(o);
  const sc = Math.max(0.0001, vis * (1 + 0.08 * Math.sin(t * 7)));
  act.orb.g.scale.setScalar(sc);
  act.orb.g.visible = vis > 0.01;
  act.orb.halo.material.opacity = 0.95 * vis;
  act.orb.light.intensity = 1.7 * vis;
  for (let i = 0; i < act.trail.length; i++) {
    const s = act.trail[i];
    const tau = t - i * 0.085 - 0.04;
    if (tau > 50 && tau <= 72 && vis > 0.05) {
      orbPos(tau, _v2);
      s.position.copy(_v2);
      s.visible = true;
      s.material.opacity = vis * (1 - i / 12) * 0.55;
      const k = 0.95 - i * 0.06;
      s.scale.set(k, k, 1);
    } else s.visible = false;
  }

  // Ondas
  const rw = (m, t0, len, s0, s1, op) => {
    if (t >= t0 && t < t0 + len) {
      const u = (t - t0) / len;
      m.visible = true;
      m.scale.setScalar(s0 + (s1 - s0) * u);
      m.material.opacity = (1 - u) * op;
    } else m.visible = false;
  };
  rw(act.rings.f1, 14.0, 1.6, 0.6, 13.4, 0.85);
  rw(act.rings.f2, 14.22, 1.73, 0.6, 13.8, 0.5);
  rw(act.rings.g1, 72.0, 1.7, 0.5, 13.9, 0.9);
  rw(act.rings.g2, 72.18, 1.82, 0.5, 13.9, 0.5);
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
