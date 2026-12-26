// Bucle principal: luz, cielo, congelación, cámara y HUD. Todo es función de t.
import { THREE, DUR, T_FREEZE, T_UNFREEZE, clamp, lerp, smooth, easeInOut, createCore } from "./town-core.js";
import { buildTown } from "./town-build.js";
import { buildActors, poseActors, orbPos } from "./town-actors.js";

const canvas = document.getElementById("town-canvas");
const core = createCore(canvas);
const { renderer, scene, camera } = core;
const town = buildTown(core);
const act = buildActors(core);

const skyEl = core.skyEl;
const hudBox = document.getElementById("hud");
const hudTime = document.getElementById("hud-time");
const cdNum = document.getElementById("cd-num");
const cdFill = document.getElementById("cd-fill");

// Colores de cielo y luz
const cGoldTop = new THREE.Color("#3d66b8"), cDuskTop = new THREE.Color("#46358e"), cNightTop = new THREE.Color("#060a1e");
const cGoldHor = new THREE.Color("#ffcf8e"), cDuskHor = new THREE.Color("#ff6a52"), cNightHor = new THREE.Color("#1b2654");
const cNightBot = new THREE.Color("#070b1c");
const cTmpTop = new THREE.Color(), cTmpHor = new THREE.Color(), cTmpMid = new THREE.Color(), cTmpBot = new THREE.Color();
const cFog = new THREE.Color(), cFogNight = new THREE.Color("#0a1028");
const cTint = new THREE.Color(), cWhite = new THREE.Color(0xffffff), cIce = new THREE.Color(0.56, 0.76, 1.0);
const cSunA = new THREE.Color("#ffd9a0"), cSunB = new THREE.Color("#ff7a4a");
const cWinDay = new THREE.Color("#a9cbdc"), cWinNight = new THREE.Color("#6b4a22");
const cLampDim = new THREE.Color("#9a8468"), cLampLit = new THREE.Color("#ffe0a0");

const o1 = new THREE.Vector3(), o2 = new THREE.Vector3(), fwd = new THREE.Vector3();
const pA = new THREE.Vector3(), pB = new THREE.Vector3(), lA = new THREE.Vector3(), lB = new THREE.Vector3();

function pad(n) { return n < 10 ? "0" + n : "" + n; }
function fmtClock(sec) {
  sec = Math.floor(sec);
  sec = ((sec % 86400) + 86400) % 86400;
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return pad(h) + ":" + pad(m) + ":" + pad(s);
}

function cameraAt(t) {
  let fov = 44;
  if (t < 5.5) {
    const u = easeInOut(t / 5.5);
    pA.set(3.4, 2.5, 17.6).lerp(pB.set(2.7, 2.8, 15.8), u);
    lA.set(0, 3.6, -0.8).lerp(lB.set(0, 3.4, -0.8), u);
    fov = 46;
  } else if (t < 14) {
    const u = easeInOut((t - 5.5) / 8.5);
    const a = lerp(0.48, -0.45, u), R = lerp(19.5, 18.6, u), h = lerp(10.2, 9.2, u);
    pA.set(Math.sin(a) * R, h, Math.cos(a) * R + 0.3);
    lA.set(0, 3.0, 0.2);
    fov = 46;
  } else if (t < 20) {
    const u = easeInOut((t - 14) / 6);
    pA.set(4.2, 3.1, 11.8).lerp(pB.set(3.2, 3.4, 10.6), u);
    lA.set(0, 3.3, -0.6);
    fov = 46;
  } else if (t < 30) {
    const u = easeInOut((t - 20) / 10);
    pA.set(1.25, 2.0, 9.0).lerp(pB.set(0.45, 1.75, 6.3), u);
    lA.set(-0.5, 1.35, 5.2).lerp(lB.set(-0.3, 1.25, 2.5), u);
    fov = 50;
  } else if (t < 40) {
    const u = easeInOut((t - 30) / 10);
    const a = lerp(0.5, -0.5, u);
    pA.set(-1.1 + Math.sin(a) * 2.9, 1.25 + 0.15 * Math.sin(u * Math.PI), 2.4 + Math.cos(a) * 2.9);
    lA.set(-1.1, 0.95, 2.4);
    fov = 46;
  } else if (t < 50) {
    const u = easeInOut((t - 40) / 10);
    pA.set(2.0, 4.6, 6.6).lerp(pB.set(1.1, 6.0, 5.6), u);
    lA.set(0, 5.6, 0.3).lerp(lB.set(0, 6.3, 0.3), u);
    fov = 42;
  } else if (t < 60) {
    const u = easeInOut((t - 50) / 10);
    pA.set(7.2, 15.0, 14.2).lerp(pB.set(2.2, 9.4, 13.6), u);
    lA.set(0, 2.8, 1.0).lerp(lB.set(0, 3.6, 0.8), u);
    fov = 46;
  } else if (t < 66) {
    orbPos(t, o1);
    orbPos(t - 0.35, o2);
    fwd.copy(o1).sub(o2);
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
    fwd.normalize();
    pA.copy(o1).addScaledVector(fwd, -4.2);
    pA.y += 1.9;
    lA.copy(o1);
    lA.y += 0.12;
    fov = 50;
  } else if (t < 72) {
    const u = easeInOut((t - 66) / 6);
    const a = lerp(0.4, -0.5, u);
    pA.set(Math.sin(a) * 8.0, 2.4 + 4.4 * u, -0.8 + Math.cos(a) * 8.0);
    orbPos(t, o1);
    lA.copy(o1);
    fov = 46;
  } else if (t < 78) {
    if (t < 73) {
      const u = easeInOut((t - 72) / 1);
      pA.set(-2.6, 6.6, 4.6).lerp(pB.set(0.7, 3.9, 10.4), u);
      lA.set(0, 7.3, -0.8).lerp(lB.set(0, 1.4, 2.2), u);
      fov = lerp(46, 44, u);
    } else {
      const u = easeInOut((t - 73) / 5);
      pA.set(0.7, 3.9, 10.4).lerp(pB.set(0.55, 1.9, 9.4), u);
      lA.set(0, 1.4, 2.2).lerp(lB.set(0, 1.25, 2.4), u);
      fov = 44;
    }
  } else {
    const u = easeInOut(clamp((t - 78) / 12, 0, 1));
    pA.set(0.55, 1.9, 9.4).lerp(pB.set(0.42, 1.5, 8.6), u);
    lA.set(0, 1.25, 2.5);
    fov = lerp(44, 38, u);
  }
  camera.position.copy(pA);
  camera.lookAt(lA);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

function render(t) {
  if (t > DUR) t = DUR;
  if (t < 0) t = 0;
  const wt = t < T_FREEZE ? t : t < T_UNFREEZE ? T_FREEZE : T_FREEZE + (t - T_UNFREEZE);

  // ---- Cielo CSS + niebla ----
  const dusk = smooth(0.5, 7.0, wt);
  const night = smooth(6.5, 12.0, wt);
  cTmpTop.copy(cGoldTop).lerp(cDuskTop, dusk).lerp(cNightTop, night);
  cTmpHor.copy(cGoldHor).lerp(cDuskHor, dusk).lerp(cNightHor, night);
  cTmpMid.copy(cTmpTop).lerp(cTmpHor, 0.55);
  cTmpBot.copy(cNightBot);
  if (skyEl) {
    skyEl.style.background =
      "linear-gradient(180deg, #" + cTmpTop.getHexString() + " 0%, #" + cTmpMid.getHexString() +
      " 46%, #" + cTmpHor.getHexString() + " 72%, #" + cTmpBot.getHexString() + " 100%)";
  }
  cFog.copy(cTmpHor).lerp(cFogNight, night * 0.85);
  scene.fog.color.copy(cFog);

  // ---- Sol ----
  const el = lerp(0.22, -0.14, smooth(2.0, 12.5, wt));
  const ce = Math.cos(el);
  const sx = ce * -0.16, sy = Math.sin(el), sz = ce * -0.987;
  town.sun.position.set(sx * 62, sy * 62, sz * 62);
  town.sunHalo.position.copy(town.sun.position);
  const sunFade = smooth(-0.10, 0.0, el);
  town.sun.visible = sunFade > 0.01;
  town.sunHalo.material.opacity = 0.95 * sunFade;
  core.sunLight.position.set(sx * 30, Math.max(2, sy * 30), sz * 30);
  core.sunLight.color.copy(cSunA).lerp(cSunB, dusk);
  core.sunLight.intensity = 2.5 * (1 - smooth(8.0, 12.3, wt));

  // ---- Luna ----
  const my = lerp(-0.16, 0.46, smooth(4.0, 12.5, wt));
  const ml = Math.sqrt(0.0196 + my * my + 0.9025);
  const mx = 0.14 / ml, myn = my / ml, mz = -0.95 / ml;
  town.moon.position.set(mx * 56, myn * 56, mz * 56);
  town.moonHalo.position.copy(town.moon.position);
  town.moon.visible = my > -0.10;
  town.moonHalo.visible = my > -0.10;
  core.moonLight.position.set(mx * 30, myn * 30, mz * 30);
  core.moonLight.intensity = 0.9 * night;

  // ---- Luces generales ----
  core.hemi.color.copy(cTmpTop).lerp(cWhite, 0.35);
  core.hemi.intensity = lerp(1.15, 0.5, night);
  core.ambient.intensity = 0.3 + 0.12 * night;
  town.stars.material.opacity = 0.9 * smooth(8.5, 12.0, wt);

  // ---- Viento / nubes / bandera ----
  for (const c of town.clouds) {
    const a = c.a0 + wt * 0.012;
    c.g.position.set(Math.cos(a) * c.R, c.y + 0.35 * Math.sin(wt * 0.25 + c.ph), Math.sin(a) * c.R);
  }
  for (const tr of town.swayTrees) {
    tr.g.rotation.z = 0.045 * Math.sin(wt * 1.3 + tr.ph);
    tr.g.rotation.x = 0.03 * Math.sin(wt * 0.9 + tr.ph * 1.4);
  }
  town.flag.rotation.y = 0.3 * Math.sin(wt * 3.1);

  // ---- Farolas y ventanas ----
  for (const lp of town.lamps) {
    const on = smooth(8.0 + lp.i * 0.18, 8.55 + lp.i * 0.18, wt);
    lp.mat.color.copy(cLampDim).lerp(cLampLit, on);
    lp.smat.opacity = 0.85 * on;
  }
  const wn = smooth(7.4, 11.0, wt);
  town.windows.emissiveIntensity = 1.9 * wn;
  town.windows.color.copy(cWinDay).lerp(cWinNight, wn);

  // ---- Reloj y campana ----
  const story = t < T_FREEZE ? t - T_FREEZE : t < T_UNFREEZE ? 0 : (t - T_UNFREEZE) * (10 / 18);
  const secDay = 72000 + story;
  const hA = ((Math.floor(secDay / 3600) % 12) + (secDay % 3600) / 3600) / 12 * Math.PI * 2;
  const mA = ((secDay % 3600) / 60) / 60 * Math.PI * 2;
  const sA = (secDay % 60) / 60 * Math.PI * 2;
  for (const h of town.hourHands) h.rotation.z = -hA;
  for (const m of town.minHands) m.rotation.z = -mA;
  for (const s of town.secHands) s.rotation.z = -sA;
  const bellAmp = smooth(12.5, 13.3, wt);
  town.bellPivot.rotation.z = bellAmp * 0.5 * Math.sin(wt * 6.0);

  // ---- Tinte de congelación ----
  const fz = smooth(14.0, 14.35, t) * (1 - smooth(72.0, 72.45, t));
  cTint.copy(cWhite).lerp(cIce, fz);
  for (const e of core.tintList) e.m.color.copy(e.base).multiply(cTint);
  // Luz extra fría mientras el pueblo está congelado
  core.ambient.intensity = 0.3 + 0.12 * night + 0.3 * fz;
  core.moonLight.intensity = 0.9 * night + 0.3 * fz;

  // ---- Actores ----
  poseActors(act, t, wt);

  // ---- HUD ----
  if (hudTime) hudTime.textContent = fmtClock(secDay);
  if (hudBox) hudBox.className = "hud" + (t < T_FREEZE ? "" : t < T_UNFREEZE ? " icy" : " gold");
  if (cdNum && t >= 66 && t < 72) {
    const rem = Math.max(1, Math.min(10, Math.ceil(((72 - t) * 10) / 6)));
    cdNum.textContent = String(rem);
    const frac = (((72 - t) * 10) / 6) % 1;
    cdNum.style.transform = "scale(" + (0.95 + 0.32 * frac).toFixed(3) + ")";
    if (cdFill) cdFill.style.transform = "scaleX(" + clamp((72 - t) / 6, 0, 1).toFixed(3) + ")";
  }

  // ---- Cámara ----
  cameraAt(t);
  renderer.render(scene, camera);
}

window.__town = { render };
try {
  render(0);
} catch (e) {
  console.error("town init error", e);
}
if (window.__townReady) window.__townReady();
