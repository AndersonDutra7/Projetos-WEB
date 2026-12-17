/* =========================================================
   CENA 3D DE FUNDO — Three.js
   Cristal de vidro, torus knot caramelo, "banco de dados",
   símbolo </> em 3D, anel neon e campo de partículas com bloom.
   Reage ao mouse, ao scroll e ao tema claro/escuro.
   ========================================================= */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";

const canvas = document.getElementById("cena3d");
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(max-width: 768px)").matches;

const TEMAS = {
  dark: { fundo: 0x070b1a, bloom: 0.75, particulaOpac: 0.85, emissivo: 1.0, aditivo: true },
  light: { fundo: 0xeef3ff, bloom: 0.12, particulaOpac: 0.55, emissivo: 0.35, aditivo: false },
};
const COR = { azul: 0x2f7bff, ciano: 0x4fd8ff, caramelo: 0xe0a96d, roxo: 0xa98bff };
const tema = () => (document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: "high-performance" });
} catch (e) {
  canvas.remove(); // sem WebGL: fica o fundo em CSS
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const cena = new THREE.Scene();
cena.background = new THREE.Color(TEMAS[tema()].fundo);
cena.fog = new THREE.Fog(TEMAS[tema()].fundo, 14, 34);

const pmrem = new THREE.PMREMGenerator(renderer);
cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 14);

/* ---------- LUZES ---------- */
cena.add(new THREE.AmbientLight(0xffffff, 0.35));
const luzCiano = new THREE.PointLight(COR.ciano, 60, 30);
const luzCaramelo = new THREE.PointLight(COR.caramelo, 50, 30);
cena.add(luzCiano, luzCaramelo);

/* ---------- MATERIAIS ---------- */
const vidro = new THREE.MeshPhysicalMaterial({
  color: 0xcfe6ff,
  metalness: 0,
  roughness: 0.04,
  transmission: 1,
  thickness: 1.6,
  ior: 1.5,
  iridescence: 1,
  iridescenceIOR: 1.3,
  clearcoat: 1,
  envMapIntensity: 1.4,
});
const metalCaramelo = new THREE.MeshStandardMaterial({ color: COR.caramelo, metalness: 1, roughness: 0.22 });
const metalAzul = new THREE.MeshStandardMaterial({ color: COR.azul, metalness: 0.9, roughness: 0.25 });
const neon = (cor) => new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 1.6, toneMapped: false });
const neonCiano = neon(COR.ciano);
const neonCaramelo = neon(COR.caramelo);
const linhaCiano = new THREE.LineBasicMaterial({ color: COR.ciano, transparent: true, opacity: 0.55 });

/* ---------- OBJETOS ---------- */
// cada objeto guarda a posição base para responsividade/flutuação
const objetos = [];
function adicionar(obj, x, y, z, { gira = [0.002, 0.003, 0], flutua = 0.25 } = {}) {
  obj.position.set(x, y, z);
  obj.userData = { base: new THREE.Vector3(x, y, z), gira, flutua, fase: Math.random() * Math.PI * 2 };
  cena.add(obj);
  objetos.push(obj);
  return obj;
}

// 1. Cristal principal (vidro iridescente) + casca wireframe
const cristal = new THREE.Group();
const icoGeo = new THREE.IcosahedronGeometry(1.7, 0);
cristal.add(new THREE.Mesh(icoGeo, vidro));
const casca = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.25, 1)), linhaCiano);
cristal.add(casca);
adicionar(cristal, 8.2, 3.6, -3, { gira: [0.003, 0.005, 0], flutua: 0.35 });

// 2. Torus knot metálico caramelo
adicionar(new THREE.Mesh(new THREE.TorusKnotGeometry(1.1, 0.34, 220, 32), metalCaramelo), -12, -8.8, -7, {
  gira: [0.004, 0.002, 0.001],
});

// 3. "Banco de dados": três discos empilhados com anéis neon
const banco = new THREE.Group();
for (let i = 0; i < 3; i++) {
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.55, 48), metalAzul);
  disco.position.y = i * 0.72;
  const anel = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.035, 8, 64), neonCiano);
  anel.rotation.x = Math.PI / 2;
  anel.position.y = i * 0.72 + 0.28;
  banco.add(disco, anel);
}
banco.rotation.set(0.35, 0, -0.2);
adicionar(banco, -15, 7.6, -12, { gira: [0, 0.006, 0], flutua: 0.3 });

// 4. Anel neon gigante atrás do card do hero
const anelHero = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.03, 16, 200), neonCiano);
anelHero.rotation.set(1.2, 0.3, 0);
adicionar(anelHero, 4.6, 0.2, -9, { gira: [0.0008, 0.0015, 0.0005], flutua: 0.1 });
const anelHero2 = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.02, 16, 200), neonCaramelo);
anelHero2.rotation.set(1.4, -0.4, 0.2);
adicionar(anelHero2, 4.6, 0.2, -10, { gira: [-0.001, 0.001, 0.0008], flutua: 0.1 });

// 5. Objetos-satélite ao longo da página (aparecem conforme rola)
const formas = [
  () => new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), vidro),
  () => new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.32, 24, 64), metalCaramelo),
  () => new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), metalAzul),
  () => new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), vidro),
  () => new THREE.Mesh(new THREE.TorusKnotGeometry(0.7, 0.22, 160, 24, 3, 4), metalCaramelo),
  () => new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 48), vidro),
];
for (let i = 0; i < 12; i++) {
  const lado = i % 2 ? 1 : -1;
  const y = -9 - i * 5.2;
  adicionar(formas[i % formas.length](), lado * (8.5 + Math.random() * 1.5), y, -3 - Math.random() * 4, {
    gira: [0.003 + Math.random() * 0.004, 0.003 + Math.random() * 0.004, 0],
    flutua: 0.4,
  });
}

// 6. Símbolo </> em 3D (fonte carregada sob demanda)
new FontLoader().load(
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json",
  (fonte) => {
    const geo = new TextGeometry("</>", {
      font: fonte,
      size: 1.4,
      depth: 0.45,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    geo.center();
    const texto = new THREE.Group();
    texto.add(new THREE.Mesh(geo, vidro));
    texto.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), linhaCiano));
    adicionar(texto, 1.4, -5.6, -3, { gira: [0, 0.004, 0], flutua: 0.3 });
    texto.rotation.set(-0.2, -0.4, 0.1);
    texto.userData.gira = [0, 0, 0];
    texto.userData.balanca = true;
    reposicionar();
  }
);

/* ---------- PARTÍCULAS ---------- */
const QTD = mobile ? 900 : 2600;
const posicoes = new Float32Array(QTD * 3);
const cores = new Float32Array(QTD * 3);
const paleta = [new THREE.Color(COR.ciano), new THREE.Color(COR.azul), new THREE.Color(COR.caramelo), new THREE.Color(COR.roxo)];
for (let i = 0; i < QTD; i++) {
  posicoes[i * 3] = (Math.random() - 0.5) * 50;
  posicoes[i * 3 + 1] = 12 - Math.random() * 90;
  posicoes[i * 3 + 2] = -22 + Math.random() * 24;
  const c = paleta[Math.random() < 0.6 ? (Math.random() < 0.5 ? 0 : 1) : Math.random() < 0.7 ? 2 : 3];
  cores.set([c.r, c.g, c.b], i * 3);
}
const geoParticulas = new THREE.BufferGeometry();
geoParticulas.setAttribute("position", new THREE.BufferAttribute(posicoes, 3));
geoParticulas.setAttribute("color", new THREE.BufferAttribute(cores, 3));

// textura circular suave gerada em canvas
const tex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const matParticulas = new THREE.PointsMaterial({
  size: 0.12,
  map: tex,
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  sizeAttenuation: true,
});
const particulas = new THREE.Points(geoParticulas, matParticulas);
cena.add(particulas);

/* ---------- PÓS-PROCESSAMENTO (BLOOM) ---------- */
let composer = null,
  bloom = null;
if (!mobile) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(cena, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.55, 0.55);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}

/* ---------- TEMA ---------- */
function aplicarTema() {
  const t = TEMAS[tema()];
  cena.background.set(t.fundo);
  cena.fog.color.set(t.fundo);
  matParticulas.opacity = t.particulaOpac;
  matParticulas.blending = t.aditivo ? THREE.AdditiveBlending : THREE.NormalBlending;
  matParticulas.size = t.aditivo ? 0.12 : 0.09;
  matParticulas.needsUpdate = true;
  [neonCiano, neonCaramelo].forEach((m) => (m.emissiveIntensity = 1.6 * t.emissivo));
  linhaCiano.opacity = t.aditivo ? 0.55 : 0.4;
  vidro.color.set(t.aditivo ? 0xcfe6ff : 0x9fc3ff);
  if (bloom) bloom.strength = t.bloom;
}
aplicarTema();
document.addEventListener("tema:mudou", aplicarTema);

/* ---------- RESPONSIVO ---------- */
let fatorX = 1;
function reposicionar() {
  const aspecto = innerWidth / innerHeight;
  fatorX = THREE.MathUtils.clamp(aspecto / 1.78, 0.42, 1.1);
  objetos.forEach((o) => {
    o.position.x = o.userData.base.x * fatorX;
    o.scale.setScalar(aspecto < 1 ? 0.7 : 1);
  });
}
function redimensionar() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer?.setSize(innerWidth, innerHeight);
  reposicionar();
  if (reduzido) render();
}
addEventListener("resize", redimensionar);
reposicionar();

/* ---------- INTERAÇÃO ---------- */
const mouse = { x: 0, y: 0, alvoX: 0, alvoY: 0 };
addEventListener(
  "pointermove",
  (e) => {
    mouse.alvoX = e.clientX / innerWidth - 0.5;
    mouse.alvoY = e.clientY / innerHeight - 0.5;
  },
  { passive: true }
);

// 1 tela de scroll ≈ 6 unidades na cena
const UNIDADES_POR_TELA = 6;
let rolagemAlvo = 0,
  rolagem = 0;
addEventListener(
  "scroll",
  () => {
    rolagemAlvo = (scrollY / innerHeight) * UNIDADES_POR_TELA;
    if (reduzido) {
      rolagem = rolagemAlvo;
      render();
    }
  },
  { passive: true }
);

/* ---------- LOOP ---------- */
const relogio = new THREE.Clock();
let ativo = true;
document.addEventListener("visibilitychange", () => (ativo = !document.hidden));

function render() {
  camera.position.y = -rolagem;
  camera.lookAt(camera.position.x * 0.3, -rolagem, 0);
  composer ? composer.render() : renderer.render(cena, camera);
}

function animar() {
  requestAnimationFrame(animar);
  if (!ativo) return;
  const dt = Math.min(relogio.getDelta(), 0.1);
  const t = relogio.elapsedTime;
  // suavização independente do FPS
  const kMouse = 1 - Math.pow(0.04, dt);
  const kRolagem = 1 - Math.pow(0.0005, dt);
  mouse.x += (mouse.alvoX - mouse.x) * kMouse;
  mouse.y += (mouse.alvoY - mouse.y) * kMouse;
  rolagem += (rolagemAlvo - rolagem) * kRolagem;
  const passo = dt * 60;

  camera.position.x = mouse.x * 1.6;
  camera.position.z = 14 - Math.min(rolagem, 6) * 0.15;

  objetos.forEach((o) => {
    const { base, gira, flutua, fase, balanca } = o.userData;
    o.rotation.x += gira[0] * passo;
    o.rotation.y += gira[1] * passo;
    o.rotation.z += gira[2] * passo;
    if (balanca) o.rotation.y = -0.4 + Math.sin(t * 0.6) * 0.5;
    o.position.y = base.y + Math.sin(t * 0.8 + fase) * flutua - mouse.y * 0.6;
  });

  casca.rotation.y -= 0.006 * passo;
  particulas.rotation.y = t * 0.012 + mouse.x * 0.08;

  luzCiano.position.set(Math.sin(t * 0.5) * 9, -rolagem + 4, 4);
  luzCaramelo.position.set(Math.cos(t * 0.4) * -9, -rolagem - 3, 3);

  render();
}

// começa quando o loader sai (evita travar a animação do loader)
const iniciar = () => {
  canvas.classList.add("pronto");
  if (reduzido) render();
  else animar();
};
if (document.getElementById("loader")?.classList.contains("saiu")) iniciar();
else {
  let iniciou = false;
  const umaVez = () => !iniciou && ((iniciou = true), iniciar());
  document.addEventListener("loader:saiu", umaVez, { once: true });
  setTimeout(umaVez, 4500);
}
