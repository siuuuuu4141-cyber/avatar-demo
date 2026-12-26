// Núcleo: renderer, escena, luces, texturas y utilidades deterministas.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.184.0/+esm";
export { THREE };

export const W = 1080, H = 1920, DUR = 90; // escena a marco completo (1080x1920)
export const T_FREEZE = 14, T_ORB = 50, T_UNFREEZE = 72;

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
export const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
export const easeOut = (u) => 1 - Math.pow(1 - u, 3);
export const easeOutBack = (u) => {
  const c = 1.9, d = u - 1;
  return 1 + (c + 1) * d * d * d + c * d * d;
};
export const rng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

export function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.22, "rgba(255,255,255,0.62)");
  gr.addColorStop(0.55, "rgba(255,255,255,0.16)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function clockTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#fff2d4";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#3a2f52";
  g.lineWidth = 16;
  g.beginPath();
  g.arc(128, 128, 116, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const major = i % 3 === 0;
    const r0 = major ? 78 : 88, r1 = 102;
    g.lineWidth = major ? 14 : 7;
    g.beginPath();
    g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0);
    g.lineTo(128 + Math.sin(a) * r1, 128 - Math.cos(a) * r1);
    g.stroke();
  }
  g.fillStyle = "#3a2f52";
  g.beginPath();
  g.arc(128, 128, 10, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createCore(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1b2654, 0.0072);

  const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 220);

  const hemi = new THREE.HemisphereLight(0xa8c0ff, 0x4a3b33, 1.0);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0x5566aa, 0.35);
  scene.add(ambient);
  const sunLight = new THREE.DirectionalLight(0xffd9a0, 2.4);
  scene.add(sunLight);
  const moonLight = new THREE.DirectionalLight(0x8fb2ff, 0);
  scene.add(moonLight);

  // Materiales que se tiñen de azul hielo durante la congelación.
  const tintList = [];
  const L = (color, opts = {}) => {
    const m = new THREE.MeshLambertMaterial({ color, ...opts });
    tintList.push({ m, base: new THREE.Color(color) });
    return m;
  };

  return {
    THREE,
    renderer,
    scene,
    camera,
    hemi,
    ambient,
    sunLight,
    moonLight,
    tintList,
    L,
    skyEl: document.getElementById("sky"),
  };
}
