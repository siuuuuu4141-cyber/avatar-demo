// Construye el pueblo voxel: isla, torre del reloj, casas, puestos, arboles, farolas, cielo.
// Version detallada: texturas procedurales, marcos de ventana, puertas, aleros, chimeneas,
// guirnaldas, props de calle, arboles frondosos, rocas y flores.
import { THREE, glowTexture, clockTexture, rng } from "./town-core.js";

export function buildTown(core) {
  const { scene, L } = core;
  const out = {
    clouds: [], swayTrees: [], lamps: [], windows: null,
    hourHands: [], minHands: [], secHands: [],
    bellPivot: null, flag: null, sun: null, sunHalo: null,
    moon: null, moonHalo: null, stars: null,
  };
  const glowTex = glowTexture();

  // ---------- Texturas procedurales (gris claro; el color lo pone el material) ----------
  const rT = rng(20261);
  const mkTex = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const roofTexBase = mkTex(64, 64, (g) => {
    g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const x = c * 16 + ((r % 2) ? 8 : 0);
        const v = 205 + Math.floor(rT() * 45);
        g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        g.fillRect(x, r * 16, 15, 15);
        if (x + 15 > 64) g.fillRect(x - 64, r * 16, 15, 15);
      }
    }
    g.fillStyle = "rgba(40,40,40,0.32)";
    for (let r = 0; r < 4; r++) g.fillRect(0, r * 16, 64, 2);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = c * 16 + ((r % 2) ? 8 : 0);
      g.fillRect(x, r * 16, 1.5, 16);
      if (x + 1.5 > 64) g.fillRect(x - 64, r * 16, 1.5, 16);
    }
  });
  const cobbleTexBase = mkTex(64, 64, (g) => {
    g.fillStyle = "#9c9c9c"; g.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const x = c * 16 + ((r % 2) ? 8 : 0) + (rT() - 0.5) * 2;
        const y = r * 16 + (rT() - 0.5) * 2;
        const v = 215 + Math.floor(rT() * 40);
        g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        g.beginPath();
        if (g.roundRect) g.roundRect(x + 1, y + 1, 13.5, 13.5, 4);
        else g.rect(x + 1, y + 1, 13.5, 13.5);
        g.fill();
        if (x + 14.5 > 64) {
          g.beginPath();
          if (g.roundRect) g.roundRect(x - 63, y + 1, 13.5, 13.5, 4);
          else g.rect(x - 63, y + 1, 13.5, 13.5);
          g.fill();
        }
      }
    }
  });
  const grassTexBase = mkTex(64, 64, (g) => {
    g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 150; i++) {
      const x = rT() * 64, y = rT() * 64, h = 3 + rT() * 5;
      const v = 200 + Math.floor(rT() * 55);
      g.strokeStyle = "rgba(" + v + "," + v + "," + v + ",0.9)";
      g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rT() - 0.5) * 3, y - h); g.stroke();
    }
  });
  const woodTexBase = mkTex(64, 64, (g) => {
    g.fillStyle = "#ececec"; g.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 4; r++) {
      const v = 205 + Math.floor(rT() * 40);
      g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      g.fillRect(0, r * 16 + 1, 64, 14.5);
      g.fillStyle = "rgba(50,50,50,0.35)";
      g.fillRect(0, r * 16, 64, 1.5);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = "rgba(90,90,90,0.22)";
        g.fillRect(rT() * 48, r * 16 + 4 + rT() * 8, 10 + rT() * 14, 1.2);
      }
    }
  });
  const brickTexBase = mkTex(64, 64, (g) => {
    g.fillStyle = "#a8a8a8"; g.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        const x = c * 32 + ((r % 2) ? 16 : 0);
        const v = 222 + Math.floor(rT() * 30);
        g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        g.fillRect(x + 1.5, r * 16 + 1.5, 29, 13);
        if (x + 30.5 > 64) g.fillRect(x - 62.5, r * 16 + 1.5, 29, 13);
        g.fillStyle = "rgba(255,255,255,0.25)";
        g.fillRect(x + 1.5, r * 16 + 1.5, 29, 1.5);
      }
    }
  });
  const plasterTexBase = mkTex(64, 64, (g) => {
    g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 120; i++) {
      const v = 205 + Math.floor(rT() * 50);
      g.fillStyle = "rgba(" + v + "," + v + "," + v + ",0.5)";
      g.fillRect(Math.floor(rT() * 16) * 4, Math.floor(rT() * 16) * 4, 4, 4);
    }
    g.fillStyle = "rgba(80,80,80,0.10)";
    for (let i = 0; i < 10; i++) g.fillRect(rT() * 56, rT() * 56, 6 + rT() * 12, 3 + rT() * 8);
  });
  const rockTexBase = mkTex(64, 64, (g) => {
    g.fillStyle = "#eeeeee"; g.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 8; r++) {
      const v = 195 + Math.floor(rT() * 55);
      g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      g.fillRect(0, r * 8, 64, 8);
      g.fillStyle = "rgba(40,40,40,0.18)";
      g.fillRect(0, r * 8, 64, 1.5);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = "rgba(70,70,70,0.16)";
        g.fillRect(rT() * 58, r * 8 + 2 + rT() * 5, 5 + rT() * 9, 1.2);
      }
    }
  });
  const TEX = { roof: roofTexBase, cobble: cobbleTexBase, grass: grassTexBase, wood: woodTexBase, brick: brickTexBase, plaster: plasterTexBase, rock: rockTexBase };
  const matCache = new Map();
  const tx = (color, key, rx, ry) => {
    const ck = color + "|" + key + "|" + rx + "|" + ry;
    if (matCache.has(ck)) return matCache.get(ck);
    const t = TEX[key].clone();
    t.needsUpdate = true;
    t.repeat.set(rx, ry);
    const m = L(color, { map: t });
    matCache.set(ck, m);
    return m;
  };
  const dark = (c, k) => new THREE.Color(c).multiplyScalar(k);

  // Sombra de contacto (mancha oscura plana en el suelo)
  const blobMat = new THREE.MeshBasicMaterial({ color: 0x120d22, transparent: true, opacity: 0.24, depthWrite: false });
  const blobGeo = new THREE.CircleGeometry(1, 18);
  const groundY = (x, z) => {
    const dp = Math.hypot(x, z - 0.5);
    if (dp <= 4.25) return 0.128;
    if (Math.abs(x) <= 2.66 && z > 1.25 && z < 9.95) return 0.098;
    return 0.018;
  };
  const blob = (x, z, r, op) => {
    const m = new THREE.Mesh(blobGeo, op ? blobMat.clone() : blobMat);
    if (op) m.material.opacity = op;
    m.rotation.x = -Math.PI / 2;
    m.scale.set(r, r * 0.9, 1);
    m.position.set(x, groundY(x, z), z);
    scene.add(m);
  };

  // ---------- Isla flotante ----------
  const grassMat = tx("#8fbd68", "grass", 7, 7);
  const dirtMat = tx("#9a6b4e", "rock", 5, 2);
  const botMat = tx("#7a5540", "rock", 5, 2);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 10.2, 1.6, 48), [dirtMat, grassMat, botMat]);
  island.position.y = -0.8;
  scene.add(island);
  // Estratos de roca bajo la isla
  const rockA = tx("#7d5944", "rock", 4, 2), rockB = tx("#6b4b3a", "rock", 4, 2);
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 3.0, 6.0, 32), rockA);
  rock.position.y = -4.6;
  scene.add(rock);
  for (const s of [[8.6, 10.32, -2.05, rockB], [6.6, 9.0, -3.1, rockB], [4.4, 7.3, -4.3, rockA]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(s[1], s[1] * 0.985, 0.9, 32), s[3]);
    r.position.y = s[2];
    scene.add(r);
  }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(3.0, 3.5, 24), tx("#5a3f31", "rock", 3, 2));
  tip.rotation.z = Math.PI;
  tip.position.y = -9.35;
  scene.add(tip);

  // Plaza y calle (adoquin) + bordillos
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.14, 48), tx("#ecd2a8", "cobble", 6, 6));
  plaza.position.set(0, 0.05, 0.5);
  scene.add(plaza);
  const rim = new THREE.Mesh(new THREE.RingGeometry(4.28, 4.56, 48), tx("#b99c78", "plaster", 2, 2));
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(0, 0.123, 0.5);
  scene.add(rim);
  const street = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.1, 8.6), tx("#dfb684", "cobble", 3, 5));
  street.position.set(0, 0.04, 5.6);
  scene.add(street);
  const curbM = tx("#c7ab84", "plaster", 1, 1);
  for (const sx of [-1, 1]) {
    const cur = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 8.6), curbM);
    cur.position.set(sx * 2.72, 0.055, 5.6);
    scene.add(cur);
  }
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 3.2), tx("#d2c0a2", "brick", 3, 1));
  plinth.position.set(0, 0.15, -0.8);
  scene.add(plinth);

  // ---------- Torre del reloj ----------
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.2, 2.4), tx("#e6d8bf", "brick", 2, 5));
  shaft.position.set(0, 3.9, -0.8);
  scene.add(shaft);
  // Esquinas de piedra (sillares alternos)
  const quoinA = tx("#cdbb9c", "brick", 1, 1), quoinB = tx("#dccdaf", "plaster", 1, 1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let k = 0; k < 13; k++) {
      const long = k % 2 === 0;
      const q = new THREE.Mesh(new THREE.BoxGeometry(long ? 0.4 : 0.28, 0.46, long ? 0.28 : 0.4), k % 2 ? quoinA : quoinB);
      q.position.set(sx * (1.2 - (long ? 0.2 : 0.14)) + 0, 0.55 + k * 0.51, -0.8 + sz * (1.2 - (long ? 0.14 : 0.2)));
      scene.add(q);
    }
  }
  // Molduras y cornisa
  const stoneM = tx("#c4b294", "plaster", 1, 1);
  for (const [w, y] of [[2.58, 2.75], [2.5, 6.98]]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, w), stoneM);
    c.position.set(0, y, -0.8);
    scene.add(c);
  }
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 2.7), tx("#b9977a", "plaster", 1, 1));
  trim.position.set(0, 7.55, -0.8);
  scene.add(trim);
  // Escalinata y puerta en la base
  const stepA = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.32), stoneM);
  stepA.position.set(0, 0.16, 0.98);
  scene.add(stepA);
  const stepB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.24), stoneM);
  stepB.position.set(0, 0.25, 0.86);
  scene.add(stepB);
  const doorWoodM = tx("#6a4733", "wood", 1, 1);
  const towerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.07), doorWoodM);
  towerDoor.position.set(0, 0.85, 0.415);
  scene.add(towerDoor);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(0.31, 20, 0, Math.PI), doorWoodM);
  arch.position.set(0, 1.37, 0.452);
  scene.add(arch);
  const doorFrameM = tx("#cdbb9c", "plaster", 1, 1);
  for (const [dx, dy, w, h] of [[-0.36, 0.95, 0.1, 1.25], [0.36, 0.95, 0.1, 1.25], [0, 1.62, 0.92, 0.12]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), doorFrameM);
    f.position.set(dx, dy, 0.44);
    scene.add(f);
  }
  // Aldaba
  const knock = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 14), L("#c9a25a"));
  knock.position.set(0.17, 1.0, 0.46);
  scene.add(knock);

  // Cuerpo de campanas
  const postMat = tx("#d9c8ac", "plaster", 1, 1);
  for (const dx of [-0.82, 0.82]) for (const dz of [-0.82, 0.82]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.4, 0.24), postMat);
    p.position.set(dx, 8.4, -0.8 + dz);
    scene.add(p);
  }
  // Barandilla entre postes
  const railM = L("#b9977a");
  for (const zz of [-1.62, 0.02]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.07), railM);
    r.position.set(0, 8.02, zz);
    scene.add(r);
    const r2 = r.clone(); r2.position.y = 7.78; scene.add(r2);
  }
  for (const xx of [-0.82, 0.82]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 1.9), railM);
    r.position.set(xx, 8.02, -0.8);
    scene.add(r);
    const r2 = r.clone(); r2.position.y = 7.78; scene.add(r2);
  }
  const roofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, tx("#47779b", "roof", 3, 2));
  roof.scale.set(3.2, 1.5, 3.2);
  roof.position.set(0, 9.85, -0.8);
  scene.add(roof);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), L("#d9a24a"));
  finial.position.set(0, 10.63, -0.8);
  scene.add(finial);

  // Campana colgante
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 9.05, -0.8);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 0.54, 14, 1, true), L("#d9a24a", { side: THREE.DoubleSide }));
  bell.position.y = -0.34;
  bellPivot.add(bell);
  const bellBand = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.435, 0.06, 14, 1, true), L("#b9852f", { side: THREE.DoubleSide }));
  bellBand.position.y = -0.575;
  bellPivot.add(bellBand);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), L("#6b4a2a"));
  clapper.position.y = -0.6;
  bellPivot.add(clapper);
  scene.add(bellPivot);
  out.bellPivot = bellPivot;

  // Cuerda de la campana por la fachada
  const ropeM = L("#c9a86a");
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 7.4, 6), ropeM);
  rope.position.set(0.88, 5.3, 0.48);
  scene.add(rope);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), ropeM);
  knot.position.set(0.88, 1.72, 0.48);
  scene.add(knot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 6, 14), ropeM);
  ring.position.set(0.88, 1.5, 0.48);
  scene.add(ring);
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), L("#6b4a2a"));
  pulley.rotation.z = Math.PI / 2;
  pulley.position.set(0.88, 9.02, 0.48);
  scene.add(pulley);

  // Mastil y bandera
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), postMat);
  pole.position.set(0, 11.0, -0.8);
  scene.add(pole);
  const flagGeo = new THREE.BoxGeometry(0.55, 0.32, 0.04);
  flagGeo.translate(0.275, 0, 0);
  const flag = new THREE.Mesh(flagGeo, L("#e2574c"));
  flag.position.set(0, 11.22, -0.8);
  scene.add(flag);
  out.flag = flag;

  // Esferas del reloj (4 caras) con bisel dorado
  const faceMat = new THREE.MeshBasicMaterial({ map: clockTexture() });
  const hourMat = new THREE.MeshBasicMaterial({ color: 0x2c2440 });
  const minMat = new THREE.MeshBasicMaterial({ color: 0x2c2440 });
  const secMat = new THREE.MeshBasicMaterial({ color: 0xd6432f });
  const bezelMat = L("#c9a25a");
  const bezelGeo = new THREE.TorusGeometry(0.86, 0.055, 8, 44);
  const hourGeo = new THREE.BoxGeometry(0.075, 0.42, 0.03); hourGeo.translate(0, 0.21, 0);
  const minGeo = new THREE.BoxGeometry(0.05, 0.62, 0.03); minGeo.translate(0, 0.31, 0);
  const secGeo = new THREE.BoxGeometry(0.025, 0.72, 0.03); secGeo.translate(0, 0.36, 0);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const fg = new THREE.Group();
    fg.position.set(Math.sin(a) * 1.215, 5.7, -0.8 + Math.cos(a) * 1.215);
    fg.rotation.y = a;
    fg.add(new THREE.Mesh(new THREE.CircleGeometry(0.82, 40), faceMat));
    const bz = new THREE.Mesh(bezelGeo, bezelMat);
    bz.position.z = 0.012;
    fg.add(bz);
    const hh = new THREE.Mesh(hourGeo, hourMat); hh.position.z = 0.02; fg.add(hh);
    const mm = new THREE.Mesh(minGeo, minMat); mm.position.z = 0.025; fg.add(mm);
    const ss = new THREE.Mesh(secGeo, secMat); ss.position.z = 0.03; fg.add(ss);
    scene.add(fg);
    out.hourHands.push(hh);
    out.minHands.push(mm);
    out.secHands.push(ss);
  }

  // ---------- Casas ----------
  const winMat = new THREE.MeshLambertMaterial({ color: "#a9cbdc", emissive: "#ffb347", emissiveIntensity: 0 });
  out.windows = winMat;
  const doorMat = tx("#5a3b2c", "wood", 1, 1);
  const brickMat = tx("#b06a4a", "brick", 1, 1.5);
  const roofUnit = roofGeo;
  const HOUSES = [
    [-4.5, 2.6, 1.5708, 2.3, 2.3, 2.0, "#f2e2c4", "#c0483c", 1.5, 0],
    [-4.6, 5.3, 1.5708, 2.1, 2.4, 2.4, "#a8d5c2", "#7a4a3a", 1.6, 1],
    [-4.4, 7.7, 1.5708, 2.0, 2.0, 1.8, "#f4c95d", "#3f6f8f", 1.4, 0],
    [4.5, 2.8, -1.5708, 2.2, 2.2, 2.2, "#e8a07a", "#7a4a3a", 1.5, 0],
    [4.6, 5.4, -1.5708, 2.2, 2.2, 1.9, "#c9b6e4", "#c0483c", 1.4, 1],
    [4.5, 7.8, -1.5708, 2.0, 2.1, 2.3, "#9ec5e8", "#6a4c93", 1.5, 0],
    [-3.6, -4.6, 0, 2.4, 2.2, 2.2, "#f2e2c4", "#3f6f8f", 1.5, 1],
    [0.6, -5.4, 0, 2.2, 2.0, 2.5, "#e8a07a", "#7a4a3a", 1.6, 0],
    [3.9, -4.4, -0.2, 2.2, 2.2, 2.0, "#a8d5c2", "#c0483c", 1.5, 0],
    [-6.4, -1.4, 1.5708, 2.0, 2.0, 1.9, "#f4c95d", "#6a4c93", 1.4, 0],
    [6.6, -1.0, -1.5708, 2.1, 2.1, 2.1, "#9ec5e8", "#7a4a3a", 1.5, 0],
  ];
  const frameM = tx("#f3ead8", "plaster", 1, 1);
  const frameDarkM = L("#8a6a4e");
  const shutterCols = ["#3f6f8f", "#4f7f5a", "#c0483c", "#6a4c93"];
  const knobM = L("#d9a24a");
  const stepStoneM = tx("#c4b294", "plaster", 1, 1);
  const flowerCols = ["#e86a92", "#f2b134", "#e2574c", "#fff2d4", "#b46ad6"];
  const leafFlowerM = L("#5a9a52");
  const winGeo = new THREE.BoxGeometry(0.42, 0.52, 0.05);
  const doorGeo = new THREE.BoxGeometry(0.5, 0.95, 0.07);
  const rf = rng(555);

  // Ventana con marco, cruceta, alfeizar, contraventanas y jardinera
  function addWindow(g, px, py, pz, ry, w, h, shutterM, flower) {
    const wg = new THREE.Group();
    wg.position.set(px, py, pz);
    wg.rotation.y = ry;
    const glass = new THREE.Mesh(winGeo, winMat);
    glass.scale.set(w / 0.42, h / 0.52, 1);
    wg.add(glass);
    const t = 0.055;
    const bars = [
      [w + t * 2, t, 0.07, 0, h / 2 + t / 2, 0.02],
      [w + t * 2 + 0.06, t, 0.12, 0, -h / 2 - t / 2, 0.05],
      [t, h, 0.07, -w / 2 - t / 2, 0, 0.02],
      [t, h, 0.07, w / 2 + t / 2, 0, 0.02],
      [0.035, h, 0.06, 0, 0, 0.025],
      [w, 0.035, 0.06, 0, 0.04, 0.025],
    ];
    for (const b of bars) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b[0], b[1], b[2]), frameM);
      m.position.set(b[3], b[4], b[5]);
      wg.add(m);
    }
    if (shutterM) {
      for (const sx of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, h + 0.04, 0.035), shutterM);
        sh.position.set(sx * (w / 2 + t + w * 0.22 + 0.02), 0, 0.02);
        wg.add(sh);
        for (let i = 0; i < 3; i++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.03, 0.045), frameDarkM);
          slat.position.set(sx * (w / 2 + t + w * 0.22 + 0.02), -h * 0.28 + i * h * 0.28, 0.03);
          wg.add(slat);
        }
      }
    }
    if (flower) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.11, 0.15), tx("#8a5a3a", "wood", 1, 1));
      box.position.set(0, -h / 2 - 0.14, 0.13);
      wg.add(box);
      const leafy = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.07, 0.12), leafFlowerM);
      leafy.position.set(0, -h / 2 - 0.07, 0.13);
      wg.add(leafy);
      const nb = 4;
      for (let i = 0; i < nb; i++) {
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.075), L(flowerCols[Math.floor(rf() * flowerCols.length)]));
        fl.position.set(-w / 2 + 0.05 + (i * (w - 0.1)) / (nb - 1), -h / 2 - 0.015, 0.13 + (rf() - 0.5) * 0.04);
        wg.add(fl);
      }
    }
    g.add(wg);
  }

  let hi = 0;
  for (const h of HOUSES) {
    const [x, z, rot, w, d, hh, wall, roofC, roofH, chimney] = h;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), tx(wall, "plaster", 1.3, 1.3));
    body.position.y = hh / 2;
    g.add(body);
    // Zocalo de piedra
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), tx("#b3a289", "plaster", 1, 1));
    base.position.y = 0.08;
    g.add(base);
    // Alero y tejado
    const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 0.66, 0.08, d + 0.66), frameDarkM);
    eaves.position.y = hh + 0.02;
    g.add(eaves);
    const rfM = new THREE.Mesh(roofUnit, tx(roofC, "roof", 2.2, 1.6));
    rfM.scale.set(w + 0.62, roofH, d + 0.62);
    rfM.position.y = hh + 0.06 + roofH / 2;
    g.add(rfM);
    // Ventanas delanteras + lado + jardinera
    const shM = tx(shutterCols[hi % shutterCols.length], "wood", 1, 1);
    addWindow(g, -w * 0.25, hh * 0.6, d / 2 + 0.012, 0, 0.42, 0.52, hi % 2 === 0 ? shM : tx(shutterCols[(hi + 1) % 4], "wood", 1, 1), hi % 3 !== 1);
    addWindow(g, w * 0.25, hh * 0.6, d / 2 + 0.012, 0, 0.42, 0.52, shM, hi % 2 === 1);
    addWindow(g, w / 2 + 0.012, hh * 0.6, 0.02, Math.PI / 2, 0.4, 0.5, null, false);
    addWindow(g, -w / 2 - 0.012, hh * 0.6, 0.02, -Math.PI / 2, 0.4, 0.5, null, false);
    // Puerta con marco, pomo y escalon
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 0.5, d / 2 + 0.015);
    g.add(door);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.02), tx("#4a3024", "wood", 1, 1));
    inset.position.set(0, 0.68, d / 2 + 0.055);
    g.add(inset);
    for (const f of [[-0.31, 0.56, 0.07, 1.06], [0.31, 0.56, 0.07, 1.06], [0, 1.09, 0.76, 0.09]]) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(f[2], f[3], 0.09), frameM);
      fr.position.set(f[0], f[1], d / 2 + 0.02);
      g.add(fr);
    }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), knobM);
    kn.position.set(0.17, 0.52, d / 2 + 0.07);
    g.add(kn);
    const stp = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.32), stepStoneM);
    stp.position.set(0, 0.04, d / 2 + 0.2);
    g.add(stp);
    if (chimney) {
      // Toldo pequeno sobre la puerta
      const aw = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 0.34), tx(roofC, "roof", 1, 1));
      aw.position.set(0, 1.22, d / 2 + 0.16);
      aw.rotation.x = -0.26;
      g.add(aw);
      for (const sx of [-0.34, 0.34]) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), frameDarkM);
        br.position.set(sx, 1.13, d / 2 + 0.15);
        br.rotation.x = 0.45;
        g.add(br);
      }
    }
    if (chimney) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.32), brickMat);
      ch.position.set(w * 0.24, hh + roofH * 0.62 + 0.05, d * 0.12);
      g.add(ch);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.42), stepStoneM);
      cap.position.set(w * 0.24, hh + roofH * 0.62 + 0.51, d * 0.12);
      g.add(cap);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.2, 8), L("#a8604a"));
      pot.position.set(w * 0.24, hh + roofH * 0.62 + 0.63, d * 0.12);
      g.add(pot);
    }
    scene.add(g);
    // Sombra de contacto aproximada en el suelo (solo casas que pisan el cesped)
    if (Math.abs(x) > 3.4 && Math.abs(z) > 2.9) blob(x, z, 1.25, 0.2);
    hi++;
  }

  // ---------- Puestos de mercado ----------
  const woodM = tx("#9a6b45", "wood", 1.2, 1), woodTopM = tx("#c48a5a", "wood", 1.4, 0.8), postM = tx("#6b4a34", "wood", 0.5, 1);
  const awnA = L("#e2574c"), awnB = L("#fff2d4");
  const produce = [
    [L("#e23b2e"), L("#f2b134"), L("#7cc15a")],
    [L("#9a5fc0"), L("#e86a92"), L("#f2d16b")],
  ];
  function stall(x, z, rot, pi) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.8), woodM);
    counter.position.y = 0.38;
    g.add(counter);
    // tablillas frontales
    for (let i = 0; i < 4; i++) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.83), tx("#7d5437", "wood", 0.4, 0.8));
      sl.position.set(-0.54 + i * 0.36, 0.36, 0.005);
      g.add(sl);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.92), woodTopM);
    top.position.y = 0.79;
    g.add(top);
    // patas
    for (const dx of [-0.62, 0.62]) for (const dz of [-0.32, 0.32]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), postM);
      p.position.set(dx, 1.36, dz);
      g.add(p);
    }
    // toldo a rayas con faldon ondulado
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 1.08), i % 2 ? awnB : awnA);
      s.position.set(-0.6 + i * 0.4, 1.96, 0);
      g.add(s);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.03), i % 2 ? awnB : awnA);
      flap.position.set(-0.6 + i * 0.4, 1.9, 0.55);
      g.add(flap);
      const flap2 = flap.clone(); flap2.position.z = -0.55; g.add(flap2);
    }
    // barra superior
    const barF = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.07, 0.07), postM);
    barF.position.set(0, 2.02, 0.52);
    g.add(barF);
    const barB = barF.clone(); barB.position.z = -0.52; g.add(barB);
    // cajas de madera con fruta
    for (let i = 0; i < 3; i++) {
      const cxp = -0.46 + i * 0.46;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.3), tx("#b98a5c", "wood", 0.5, 0.5));
      crate.position.set(cxp, 0.88, 0.06);
      g.add(crate);
      const cols = produce[pi];
      for (let f = 0; f < 4; f++) {
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), cols[(i + f) % 3]);
        fr.position.set(cxp - 0.11 + (f % 2) * 0.22, 0.99 + (f > 1 ? 0.065 : 0), 0.02 + (Math.floor(f / 2) ? -0.09 : 0.09));
        g.add(fr);
      }
    }
    scene.add(g);
    blob(x, z, 0.95, 0.22);
  }
  stall(-2.9, 1.3, 0.35, 0);
  stall(2.95, 0.1, -0.4, 1);

  // ---------- Props de calle ----------
  // Barriles
  function barrel(x, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.42, 12), tx("#8a5a3a", "wood", 1.2, 1));
    m.position.set(x, 0.27, z);
    scene.add(m);
    for (const y of [0.13, 0.34]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.045, 12), L("#4a4038"));
      h.position.set(x, y + 0.045, z);
      scene.add(h);
    }
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.03, 12), tx("#a6704a", "wood", 1, 1));
    lid.position.set(x, 0.49, z);
    scene.add(lid);
    blob(x, z, 0.24, 0.22);
  }
  barrel(-3.55, 2.05);
  barrel(3.72, 0.82);
  // Cajas apiladas
  function crate(x, z, s, rot, y) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.34 * s, 0.34 * s), tx("#b98a5c", "wood", 0.7, 0.7));
    m.position.set(x, (y || 0) + 0.16 * s + 0.09, z);
    m.rotation.y = rot;
    scene.add(m);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.36 * s, 0.05 * s, 0.36 * s), tx("#8a5a3a", "wood", 0.5, 0.5));
    edge.position.set(x, (y || 0) + 0.32 * s + 0.09, z);
    edge.rotation.y = rot;
    scene.add(edge);
  }
  crate(-3.5, 0.65, 1.0, 0.2, 0);
  crate(-3.45, 0.3, 0.9, -0.25, 0);
  crate(3.6, 0.32, 1.0, 0.35, 0);
  // Sacos
  for (const s of [[2.45, 1.12, 0.95], [2.66, 1.2, 0.8]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), L("#cfb58a"));
    m.scale.set(1.05, 0.78 * s[2], 0.9);
    m.position.set(s[0], 0.2, s[1]);
    scene.add(m);
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.06, 8), L("#b89a6c"));
    tie.position.set(s[0], 0.34 * s[2] + 0.02, s[1]);
    scene.add(tie);
  }
  // Calabazas
  const pumpkinM = L("#e07a2a"), stemM = L("#4f7f3a");
  for (const p of [[-2.32, 1.85, 0.16], [3.42, 1.08, 0.14], [-3.42, 1.62, 0.12], [2.32, 0.78, 0.13]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(p[2], 12, 8), pumpkinM);
    m.scale.set(1.15, 0.78, 1.1);
    m.position.set(p[0], p[2] * 0.78 + 0.07, p[1]);
    m.rotation.y = p[2] * 20;
    scene.add(m);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.07, 6), stemM);
    st.position.set(p[0], p[2] * 1.52 + 0.07, p[1]);
    scene.add(st);
  }
  // Bancos de la plaza
  function bench(x, z, rot) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.34), tx("#a6704a", "wood", 1.2, 0.6));
    seat.position.y = 0.44;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.065), tx("#a6704a", "wood", 1.2, 0.6));
    back.position.set(0, 0.72, -0.16);
    g.add(back);
    for (const sx of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.34), L("#3a2f2a"));
      leg.position.set(sx, 0.21, 0);
      g.add(leg);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.36), L("#3a2f2a"));
      arm.position.set(sx, 0.58, 0);
      g.add(arm);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), L("#3a2f2a"));
      post.position.set(sx, 0.62, -0.16);
      g.add(post);
    }
    scene.add(g);
    blob(x, z, 0.55, 0.2);
  }
  bench(-3.5, -1.0, 1.15);
  bench(3.55, -0.7, -1.05);
  // Cartel de la calle
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.7, 0.09), tx("#6b4a34", "wood", 0.4, 1.4));
  signPost.position.set(-3.28, 0.9, 8.9);
  scene.add(signPost);
  for (const [y, w, rot, col] of [[1.55, 0.66, 0.12, "#f3ead8"], [1.34, 0.56, -0.1, "#f2d16b"]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, 0.05), tx(col, "wood", 0.8, 0.5));
    b.position.set(-3.28 + (rot > 0 ? 0.22 : -0.18), y, 8.9);
    b.rotation.y = rot;
    scene.add(b);
    const tipB = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.16, 3), tx(col, "wood", 0.5, 0.5));
    tipB.rotation.z = rot > 0 ? -Math.PI / 2 : Math.PI / 2;
    tipB.rotation.x = rot;
    tipB.scale.z = 0.35;
    tipB.position.set(-3.28 + (rot > 0 ? 0.66 : -0.6), y, 8.9);
    scene.add(tipB);
  }
  blob(-3.28, 8.9, 0.25, 0.2);
  // Hojarasca caida alrededor del niño
  const fl = rng(31415);
  const fallCols = [L("#d9772e"), L("#c9502c"), L("#e0a33a"), L("#a8522a")];
  for (let i = 0; i < 26; i++) {
    const a = fl() * 6.283, rr = 0.55 + fl() * 1.9;
    const lx = -1.1 + Math.cos(a) * rr, lz = 2.4 + Math.sin(a) * rr * 0.8;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.014, 0.085), fallCols[i % 4]);
    m.position.set(lx, groundY(lx, lz) - 0.002, lz);
    m.rotation.y = fl() * 3.14;
    scene.add(m);
  }

  // ---------- Arboles ----------
  const trunkM = tx("#7d5336", "wood", 0.7, 1.2);
  const leafA = tx("#5a9a52", "grass", 1.5, 1.5), leafB = tx("#6fb35e", "grass", 1.5, 1.5), leafC = tx("#7fc26a", "grass", 1.5, 1.5);
  const autA = tx("#c9742e", "grass", 1.5, 1.5), autB = tx("#e0a33a", "grass", 1.5, 1.5), autC = tx("#b3542a", "grass", 1.5, 1.5);
  const fruitM = L("#d6432f");
  const TREES = [
    [-7.6, 3.2, 1.15], [-7.0, 6.6, 0.95], [7.4, 3.4, 1.1], [7.2, 6.2, 0.9],
    [-8.0, 0.6, 1.0], [8.0, 0.8, 1.05], [-8.0, -4.6, 0.95], [8.2, -4.2, 1.0],
    [-3.2, -7.4, 1.1], [3.6, -7.2, 1.0], [0.2, -8.6, 0.95],
  ];
  const CANOPY = [
    [1.0, 0.72, 1.0, 0, 0.25, 0, 0],
    [0.72, 0.56, 0.72, 0.02, 0.78, 0.02, 1],
    [0.46, 0.4, 0.46, 0.04, 1.1, 0.03, 2],
    [0.5, 0.46, 0.5, 0.42, 0.42, 0.12, 1],
    [0.46, 0.42, 0.46, -0.44, 0.36, -0.1, 0],
    [0.42, 0.4, 0.42, 0.1, 0.5, 0.42, 2],
    [0.4, 0.38, 0.4, -0.12, 0.55, -0.4, 1],
    [0.34, 0.3, 0.34, 0.3, 0.86, -0.26, 2],
  ];
  for (let i = 0; i < TREES.length; i++) {
    const [x, z, s] = TREES[i];
    const autumn = i === 0 || i === 2 || i === 9;
    const pal = autumn ? [autA, autB, autC] : [leafA, leafB, leafC];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.05, 0.26), trunkM);
    trunk.position.y = 0.53;
    g.add(trunk);
    // raices y ramas
    for (const [rx, rz, ry] of [[0.16, 0, 0.5], [-0.16, 0, -0.5], [0, 0.16, 0.5], [0, -0.16, -0.5]]) {
      const rt = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.26, 0.13), trunkM);
      rt.position.set(rx, 0.13, rz);
      rt.rotation.z = rz === 0 ? ry : 0;
      rt.rotation.x = rz !== 0 ? ry : 0;
      g.add(rt);
    }
    for (const sx of [-1, 1]) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), trunkM);
      br.position.set(sx * 0.22, 1.02, 0.02 * sx);
      br.rotation.z = sx * 0.65;
      g.add(br);
    }
    const can = new THREE.Group();
    can.position.y = 1.32;
    for (const p of CANOPY) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(p[0], p[1], p[2]), pal[p[6]]);
      m.position.set(p[3], p[4], p[5]);
      can.add(m);
    }
    if (autumn) {
      for (const f of [[0.52, 0.22, 0.36], [-0.5, 0.5, 0.2], [0.26, 0.96, 0.2], [-0.2, 0.24, 0.5]]) {
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), fruitM);
        fr.position.set(f[0], f[1], f[2]);
        can.add(fr);
      }
    }
    g.add(can);
    scene.add(g);
    out.swayTrees.push({ g: can, ph: i * 1.7 });
    blob(x, z, 1.05, 0.22);
  }

  // ---------- Farolas ----------
  const lampPost = tx("#3a3344", "plaster", 0.5, 1);
  const lampBaseM = L("#2a2533"), lampCapM = L("#2a2533");
  const bannerCols = [L("#c0483c"), L("#f2b134"), L("#3f6f8f"), L("#fff2d4")];
  const LAMPS = [[-3.0, 2.6], [3.0, 2.6], [-3.0, 5.2], [3.0, 5.2], [-3.0, 7.6], [3.0, 7.6], [-2.9, -0.6], [2.9, -0.6]];
  for (let i = 0; i < LAMPS.length; i++) {
    const [x, z] = LAMPS[i];
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.34, 10), lampBaseM);
    base.position.set(x, 0.26, z);
    scene.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.075, 2.05, 10), lampPost);
    post.position.set(x, 1.25, z);
    scene.add(post);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.09, 10), lampBaseM);
    collar.position.set(x, 2.3, z);
    scene.add(collar);
    const mat = new THREE.MeshBasicMaterial({ color: 0x9a8468 });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), mat);
    globe.position.set(x, 2.52, z);
    scene.add(globe);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.15, 10), lampCapM);
    cap.position.set(x, 2.75, z);
    scene.add(cap);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), L("#c9a25a"));
    fin.position.set(x, 2.85, z);
    scene.add(fin);
    for (let b = 0; b < 4; b++) {
      const a = b * Math.PI / 2 + Math.PI / 4;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.38, 0.022), lampCapM);
      bar.position.set(x + Math.cos(a) * 0.19, 2.52, z + Math.sin(a) * 0.19);
      scene.add(bar);
    }
    const smat = new THREE.SpriteMaterial({
      map: glowTex, color: 0xffd27a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const sp = new THREE.Sprite(smat);
    sp.scale.set(1.7, 1.7, 1);
    sp.position.set(x, 2.52, z);
    scene.add(sp);
    out.lamps.push({ mat, smat, i });
    // Banderin en farolas de la calle
    if (Math.abs(z - 5.6) < 2.6) {
      const inward = x > 0 ? -1 : 1;
      const bg = new THREE.Group();
      bg.position.set(x + inward * 0.14, 1.72, z);
      const bm = bannerCols[(i + 1) % bannerCols.length];
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.03), bm);
      cloth.position.x = inward * 0.13;
      bg.add(cloth);
      const trimB = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.035), L("#fff2d4"));
      trimB.position.set(inward * 0.13, 0.25, 0);
      bg.add(trimB);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.03), lampBaseM);
      rod.position.x = inward * 0.17;
      bg.add(rod);
      scene.add(bg);
    }
    blob(x, z, 0.22, 0.22);
  }

  // ---------- Guirnaldas de banderines sobre la calle ----------
  const ropeM2 = L("#3a2f2a");
  const buntCols = [L("#e2574c"), L("#f2b134"), L("#4c8fd6"), L("#fff2d4"), L("#5aa85a")];
  function bunting(z, y0, sag, n) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      pts.push(new THREE.Vector3(-2.95 + 5.9 * u, y0 - sag * 4 * u * (1 - u), z));
    }
    for (let i = 0; i < 10; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = a.distanceTo(b);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 0.022, 0.022), ropeM2);
      seg.position.copy(a).add(b).multiplyScalar(0.5);
      seg.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      scene.add(seg);
    }
    for (let i = 1; i < n; i++) {
      const u = i / n;
      const fx = -2.95 + 5.9 * u;
      const fy = y0 - sag * 4 * u * (1 - u);
      const fg = new THREE.Group();
      fg.position.set(fx, fy - 0.095, z);
      fg.rotation.z = 0.05 * Math.sin(i * 2.1);
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.17, 0.014), buntCols[i % buntCols.length]);
      fg.add(f);
      const fold = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.018), buntCols[(i + 2) % buntCols.length]);
      fold.position.x = 0.04;
      fg.add(fold);
      scene.add(fg);
    }
  }
  bunting(2.6, 2.34, 0.34, 11);
  bunting(5.2, 2.34, 0.36, 11);

  // ---------- Arbustos y flores ----------
  const bushM = tx("#5c9a55", "grass", 1, 1), bushM2 = tx("#6fb35e", "grass", 1, 1);
  const BUSH = [[-5.6, 0.2], [5.4, 0.4], [-2.7, -3.3], [2.7, -3.4], [-5.2, -2.2], [5.5, -2.1], [-6.4, 4.6], [6.6, 4.4], [-5.7, 6.9], [5.9, 6.8], [-2.6, 8.9], [2.6, 9.0]];
  for (let i = 0; i < BUSH.length; i++) {
    const [bx, bz] = BUSH[i];
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 9), bushM);
    m1.position.y = 0.3; m1.scale.y = 0.78;
    g.add(m1);
    const m2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bushM2);
    m2.position.set(0.32, 0.24, 0.12); m2.scale.y = 0.8;
    g.add(m2);
    const m3 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), bushM);
    m3.position.set(-0.3, 0.22, -0.1); m3.scale.y = 0.8;
    g.add(m3);
    for (let f = 0; f < 5; f++) {
      const fa = i * 1.3 + f * 1.9;
      const flr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), L(flowerCols[(i + f) % flowerCols.length]));
      flr.position.set(Math.cos(fa) * 0.34, 0.42 + (f % 3) * 0.09, Math.sin(fa) * 0.28);
      g.add(flr);
    }
    scene.add(g);
    blob(bx, bz, 0.55, 0.2);
  }

  // ---------- Rocas y hierba en el borde de la isla ----------
  const rr = rng(2718);
  const rockCols = [tx("#8a7a6a", "rock", 1, 1), tx("#7a6a5c", "rock", 1, 1), tx("#95846f", "rock", 1, 1)];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + 0.2;
    const rad = 10.5 + rr() * 0.55;
    const s = 0.28 + rr() * 0.5;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), rockCols[i % 3]);
    m.position.set(Math.cos(a) * rad, -0.1 + rr() * 0.12, Math.sin(a) * rad);
    m.rotation.set(rr() * 3, rr() * 3, rr() * 3);
    m.scale.y = 0.75 + rr() * 0.3;
    scene.add(m);
  }
  const tuftM = [L("#86b85f"), L("#6fa24f"), L("#9cc96f")];
  for (let i = 0; i < 46; i++) {
    const a = rr() * 6.283, rad = 8.4 + rr() * 2.6;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    if (z > 1.2 && z < 10 && Math.abs(x) < 3.6) continue;
    const h = 0.16 + rr() * 0.16;
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.07, h, 5), tuftM[i % 3]);
    t.position.set(x, 0.01 + h / 2, z);
    t.rotation.z = (rr() - 0.5) * 0.35;
    scene.add(t);
  }

  // ---------- Cielo: sol, luna con crateres, estrellas, nubes ----------
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.0, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe6b0, fog: false }));
  scene.add(sun);
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffc27a, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  sunHalo.scale.set(18, 18, 1);
  scene.add(sunHalo);
  out.sun = sun;
  out.sunHalo = sunHalo;

  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, fog: false }));
  const craterM = new THREE.MeshBasicMaterial({ color: 0xb9c6e4, fog: false });
  for (const c of [[-0.38, 0.34, 0.2], [0.42, 0.08, 0.3], [-0.1, -0.42, 0.16], [0.2, 0.52, 0.11], [-0.55, -0.15, 0.1]]) {
    const cr = new THREE.Mesh(new THREE.CircleGeometry(c[2], 14), craterM);
    const dz = Math.sqrt(Math.max(0.01, 1.3 * 1.3 - c[0] * c[0] - c[1] * c[1]));
    cr.position.set(c[0], c[1], dz + 0.012);
    moon.add(cr);
  }
  moon.lookAt(0, 0, 0);
  scene.add(moon);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x9fc0ff, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  moonHalo.scale.set(7, 7, 1);
  scene.add(moonHalo);
  out.moon = moon;
  out.moonHalo = moonHalo;

  const r = (() => { let s = 987654321 >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const N = 520;
  const sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const az = r() * Math.PI * 2;
    const el = 0.06 + r() * 1.35;
    const R = 70;
    sp[i * 3] = Math.cos(el) * Math.cos(az) * R;
    sp[i * 3 + 1] = Math.sin(el) * R;
    sp[i * 3 + 2] = Math.cos(el) * Math.sin(az) * R;
  }
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const smat = new THREE.PointsMaterial({
    color: 0xffffff, size: 0.075, sizeAttenuation: true, transparent: true, opacity: 0,
    depthWrite: false, fog: false,
  });
  const stars = new THREE.Points(sgeo, smat);
  scene.add(stars);
  out.stars = stars;

  const cloudM = L("#f6e8dc");
  const cloudGeo = [
    new THREE.BoxGeometry(4.2, 0.9, 1.7),
    new THREE.BoxGeometry(2.4, 0.7, 1.3),
    new THREE.BoxGeometry(2.0, 0.6, 1.2),
    new THREE.BoxGeometry(1.5, 0.5, 1.0),
  ];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const offs = [[0, 0, 0, 0], [-2.2, -0.35, 0.2, 1], [2.1, -0.3, -0.1, 2], [0.6, 0.42, 0.1, 3]];
    for (const o of offs) {
      const m = new THREE.Mesh(cloudGeo[o[3]], cloudM);
      m.position.set(o[0], o[1], o[2]);
      g.add(m);
    }
    const s = 2.2 + (i % 3) * 0.9;
    g.scale.setScalar(s);
    scene.add(g);
    out.clouds.push({ g, a0: i * 0.7 + 0.3, R: 15 + i * 1.1, y: 12.2 + (i % 4) * 1.7, ph: i * 1.3 });
  }

  out.glowTex = glowTex;
  return out;
}
