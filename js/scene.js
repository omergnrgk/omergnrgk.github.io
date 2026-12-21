// Günergök Studio — 3D sahneler (Three.js r160)
// Tek bir tuval sayfanın üstünde sabit durur; her sahne kendi .view kutusunun
// konumuna "makas" (scissor) ile çizilir. Böylece tek WebGL bağlamı yeter.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ACILIM } from './acilim.js';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { kraft: 0x9e6943, clay: 0xa6654e, sand: 0xe2c0ae, ink: 0x413b36, sage: 0x9faa9c, cap: 0xb47a4e, side: 0x6e4a33, inside: 0xb8956a };
const G_PATH = 'M829.91,313.24v-147.9H194.09v693.32h635.82v-447.98h-390.49v202.62h145.14v-54.71s97.46,0,97.46,0v152.17h-340.07v-397.52H829.91ZM547.69,202.43h73.73v73.72h-73.73V202.43ZM402.55,202.43h73.73v73.72h-73.73V202.43Z';
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bounceOut = (x) => {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};

// Kutu ölçüleri dieline'lardan (150 dpi piksel). work = galeri/fotoğraf sırası.
// Hologram etiket yerleri: kullanıcının işaretlediği noktalar.
const S = 1 / 300;
const BOX = {
  termos:   { W: 446, D: 234, H: 708, work: 2, sticker: { edge: 'on-ust', x: 0, size: 0.27 } },            // ön yüz ↔ kapak, ortada
  termos2:  { W: 443, D: 236, H: 710, work: 3, sticker: { edge: 'on-ust', x: 0, size: 0.27 } },            // siyah bloklu ikinci tasarım; ölçüler kendi PDF'inden
  hoparlor: { W: 518, D: 530, H: 190, work: 1, sticker: { edge: 'on-alt', x: -0.45, size: 0.27 } },        // siyah ön kanat ↔ alt yüz; logoyu kapatmasın diye solda
  cikolata: { W: 386, D: 54, H: 799, work: 0, sticker: { edge: 'arka-duz', x: 0.225, y: -0.02, size: 0.24, turn: true, flip: true, seam: true } } // arka yüz, kanatların birleşim çizgisindeki boş alan; 90° + 180° döndürülmüş (yazı doğru yönde)
};
const INSPECT_ORDER = ['cikolata', 'hoparlor', 'termos', 'termos2']; // sayfadaki sırayla aynı

function init() {
  const canvas = document.querySelector('canvas.gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  // Tuval sayfaya bağlıdır (fixed değil) ve her karede kaydırma konumuna taşınır: tarayıcı sayfayı kaydırırken
  // modeller sayfayla birlikte hareket eder, ayrı bir katman gibi geride kalmaz. Üst/alt pay (PADY) hızlı
  // kaydırmada kenarda boşluk görünmesin diye.
  const PADY = 160;
  // taşan tuval sayfayı uzatmasın: sayfa boyunca kırpan bir kabın içine alınır
  const wrap = document.createElement('div'); wrap.className = 'gl-wrap';
  canvas.parentNode.insertBefore(wrap, canvas); wrap.appendChild(canvas);
  const fit = () => {
    renderer.setSize(innerWidth, innerHeight + PADY * 2, false);
    canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + PADY * 2 + 'px';
  };
  fit();
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const tl = new THREE.TextureLoader();

  // ---------- yardımcılar ----------
  const keyLight = (scene, x, y, z, intensity, shadow = false, size = 4) => {
    const l = new THREE.DirectionalLight(0xffe4cc, intensity);
    l.position.set(x, y, z);
    if (shadow) {
      // gölge kamerası sahnenin boyutuna göre sıkı tutulur: çözünürlük yüksek, gölge nesneye yapışık
      l.castShadow = true;
      l.shadow.mapSize.set(2048, 2048);
      l.shadow.camera.left = -size; l.shadow.camera.right = size; l.shadow.camera.top = size; l.shadow.camera.bottom = -size;
      l.shadow.camera.near = 0.5; l.shadow.camera.far = 40;
      l.shadow.radius = 4; l.shadow.bias = -0.0002; l.shadow.normalBias = 0.02;
    }
    scene.add(l);
    return l;
  };
  const studioLights = (scene, shadow, size) => {
    keyLight(scene, 3, 6, 5, 1.35, shadow, size);
    const fill = new THREE.DirectionalLight(0xfff1e6, 0.4); fill.position.set(-4, 2, 4); scene.add(fill);
    const rim = new THREE.DirectionalLight(C.clay, 0.8); rim.position.set(-5, 2, -4); scene.add(rim);
  };
  const shadowFloor = (y, opacity = 0.38) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity }));
    f.rotation.x = -Math.PI / 2; f.position.y = y; f.receiveShadow = true;
    return f;
  };
  // Temas gölgesi: kutunun yere değdiği yerde yumuşak koyuluk (boşluk görünmesin)
  const blobTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d'); const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.55, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  })();
  const contactShadow = (w, d, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, d * 1.35 + 0.15), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = y + 0.002; m.renderOrder = -1;
    return m;
  };
  const BUILD = (document.querySelector('meta[name=gs-build]') || {}).content || '1';
  const texCache = {};
  const tex = (name, rot180 = false) => {
    const k = name + (rot180 ? ':r' : '');
    if (texCache[k]) return texCache[k];
    const t = tl.load(`img/kutu/${name}.webp?v=${BUILD}`); // sürüm: değişen doku önbellekten eski gelmesin
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    if (rot180) { t.center.set(0.5, 0.5); t.rotation = Math.PI; }
    return (texCache[k] = t);
  };
  // Kutu malzemesi: renk tonu düzeltmesi dışında, ölçülü ışıkla → fotoğraflardaki gibi canlı kraft
  const printMat = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0, envMapIntensity: 0.28, toneMapped: false });
  const insideMat = new THREE.MeshStandardMaterial({ color: C.inside, roughness: 0.9, envMapIntensity: 0.25, toneMapped: false });

  // ---------- hologram etiket ----------
  const holoMat = (part) => {
    const t = tl.load('img/kutu/hologram.png');
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    if (part === 'alt') { t.repeat.set(1, 0.5); t.offset.set(0, 0); }
    if (part === 'ust') { t.repeat.set(1, 0.5); t.offset.set(0, 0.5); }
    return new THREE.MeshPhysicalMaterial({
      map: t, transparent: true, alphaTest: 0.4,
      metalness: 0.85, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08,
      iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 900],
      envMapIntensity: 1.8, side: THREE.DoubleSide
    });
  };
  // aurora: ışık yüzeye çarptığında (yansıma ışığa yöneldikçe) yeşil-turkuaz-mor perdeler hafifçe yükselir
  const auroraU = { uTime: { value: 0 } };
  const addAurora = (m) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = auroraU.uTime;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform float uTime;
vec3 aGlow = vec3(0.0), aTint = vec3(1.0); float aK = 0.0;
float aHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float aNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(aHash(i), aHash(i + vec2(1, 0)), f.x), mix(aHash(i + vec2(0, 1)), aHash(i + vec2(1, 1)), f.x), f.y); }
vec3 aurora(vec2 uv, vec3 r, float t){
  vec2 q = uv * vec2(2.2, 3.0) + r.xy * 1.6;
  float w = aNoise(q * 1.7 + vec2(t * 0.05, -t * 0.03)) * 1.6;
  float c1 = pow(0.5 + 0.5 * sin(q.x * 3.1 + w * 2.4 + t * 0.35), 3.0);
  float c2 = pow(0.5 + 0.5 * sin(q.x * 2.3 - q.y * 1.4 + w * 3.0 - t * 0.27 + 1.7), 3.0);
  float c3 = pow(0.5 + 0.5 * sin(q.y * 2.6 + w * 2.0 + t * 0.21 + 3.1), 4.0);
  return vec3(0.18, 1.0, 0.62) * c1 + vec3(0.25, 0.78, 1.0) * c2 * 0.8 + vec3(0.72, 0.36, 1.0) * c3 * 0.9;
}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec3 vd = normalize(vViewPosition);
  vec3 nn = normalize(vNormal);
  vec3 rf = reflect(vd, nn);
  vec3 L = normalize(vec3(-0.45, 0.6, 0.66));
  float hit = 0.25 + 0.75 * pow(max(dot(rf, L), 0.0), 1.5) + 0.35 * pow(1.0 - abs(dot(nn, -vd)), 2.0);
  #ifdef USE_MAP
    float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    vec2 auv = vMapUv;
  #else
    float lum = 1.0; vec2 auv = vec2(0.5);
  #endif
  vec3 au = aurora(auv, rf, uTime);
  float k = clamp(hit, 0.0, 1.0) * smoothstep(0.2, 0.6, lum);
  // yansıma rengi aurora tonlarına döner (metal yüzeyde ışığın rengi değişir), parlak noktada hafif ışıma
  aTint = au; aK = k; aGlow = au * pow(max(dot(rf, L), 0.0), 3.0) * 0.25 * k;
}`)
        .replace('#include <opaque_fragment>', `{
  // parlak metal yüzey beyaza doyduğu için çarpmak yetmez: aurora tonuna (parlaklığı koruyarak) karıştır
  float aM = max(aTint.r, max(aTint.g, aTint.b));
  vec3 aHue = aTint / max(aM, 1e-3);
  float aL = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
  vec3 aC = aHue * clamp(aL, 0.0, 1.0);
  outgoingLight = mix(min(outgoingLight, vec3(1.0)), aC, 0.9 * aK * smoothstep(0.05, 0.5, aM)) + aGlow;
}
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'aurora7';
    return m;
  };
  const HOLO = { alt: addAurora(holoMat('alt')), ust: addAurora(holoMat('ust')), tam: addAurora(holoMat('tam')) };
  // birleşim gölgesi dokusu: u=0 gölgenin uzak ucu (saydam) → birleşime doğru koyulaşır → en uçta ince açık kenar
  let seamTex = null;
  const seamMat = () => {
    if (!seamTex) {
      // gölge: birleşimde koyu, uzağa doğru kaybolur; kraft lifleri gibi düzensiz (hafif kabartma hissi)
      const Wc = 128, Hc = 512, c = document.createElement('canvas'); c.width = Wc; c.height = Hc;
      const g = c.getContext('2d'), im = g.createImageData(Wc, Hc);
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const fib = new Float32Array(Wc * Hc);
      for (let i = 0; i < fib.length; i++) fib[i] = rnd();
      for (let y = 0; y < Hc; y++) for (let x = 0; x < Wc; x++) {
        // dikey uzun lifler: aynı sütunda komşu satırların ortalaması
        let f = 0; for (let k = -3; k <= 3; k++) f += fib[((y + k + Hc) % Hc) * Wc + x]; f /= 7;
        const u = x / (Wc - 1), base = 0.30 * Math.pow(u, 2.2);   // u=1 birleşim
        const a = Math.max(0, base * (0.72 + 0.56 * f));
        const i = (y * Wc + x) * 4; im.data[i] = 30; im.data[i + 1] = 22; im.data[i + 2] = 16; im.data[i + 3] = Math.round(a * 255);
      }
      g.putImageData(im, 0, 0);
      seamTex = new THREE.CanvasTexture(c); seamTex.colorSpace = THREE.SRGBColorSpace;
      seamTex.wrapT = THREE.RepeatWrapping; seamTex.repeat.set(1, 4);
    }
    return new THREE.MeshBasicMaterial({ map: seamTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  };
  // kağıt kalınlığı: üstteki kanadın kesik kenarı (açık kraft) ve hologram etiketinin kenarı
  const paperEdgeMat = new THREE.MeshStandardMaterial({ color: 0xc49c72, roughness: 0.95, metalness: 0, toneMapped: false, side: THREE.DoubleSide });
  const holoEdgeMat = new THREE.MeshPhysicalMaterial({ color: 0xdedfe4, metalness: 0.9, roughness: 0.28, clearcoat: 1, envMapIntensity: 1.4 });
  // yuvarlak köşeli ince hologram etiketi (ön yüzü hologram dokusu, kenarı metalik)
  const holoSlab = (s, th, mat) => {
    const r = s * 0.11, h = s / 2, sh = new THREE.Shape();
    sh.moveTo(-h + r, -h); sh.lineTo(h - r, -h); sh.quadraticCurveTo(h, -h, h, -h + r); sh.lineTo(h, h - r); sh.quadraticCurveTo(h, h, h - r, h);
    sh.lineTo(-h + r, h); sh.quadraticCurveTo(-h, h, -h, h - r); sh.lineTo(-h, -h + r); sh.quadraticCurveTo(-h, -h, -h + r, -h);
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 6 });
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / s + 0.5, pos.getY(i) / s + 0.5); // kapak yüzleri 0..1
    g.translate(0, 0, -th);                                 // ön yüz z=0'da, kalınlık geriye (kutuya doğru)
    const front = addAurora(mat.clone()); front.side = THREE.FrontSide; front.transparent = false; front.alphaTest = 0.4;
    return new THREE.Mesh(g, [front, holoEdgeMat]);
  };
  const addSticker = (box, st) => {
    const { width: W, height: H, depth: D } = box.geometry.parameters;
    const s = st.size, e = 0.003;
    const half = () => new THREE.PlaneGeometry(s, s / 2);
    if (st.edge === 'on-ust') {          // ön yüzde alt yarı, kapakta üst yarı
      const a = new THREE.Mesh(half(), HOLO.alt); a.position.set(st.x, H / 2 - s / 4, D / 2 + e);
      const b = new THREE.Mesh(half(), HOLO.ust); b.rotation.x = -Math.PI / 2; b.position.set(st.x, H / 2 + e, D / 2 - s / 4);
      box.add(a, b);
    } else if (st.edge === 'on-alt') {   // ön yüzde üst yarı, alt yüzde alt yarı
      const a = new THREE.Mesh(half(), HOLO.ust); a.position.set(st.x, -H / 2 + s / 4, D / 2 + e);
      const b = new THREE.Mesh(half(), HOLO.alt); b.rotation.x = Math.PI / 2; b.position.set(st.x, -H / 2 - e, D / 2 - s / 4);
      box.add(a, b);
    } else if (st.edge === 'arka-duz') { // arka yüzde düz
      const T = st.seam ? W * 0.0078 : 0;                   // kağıt kalınlığı (~0,3 mm)
      const HT = W * 0.0035;                                // hologram etiketinin kalınlığı (~0,13 mm)
      const a = holoSlab(s, HT, HOLO.tam);
      // arkadan bakana göre döndürülmüş; üstteki kanadın üstüne yapışık
      a.rotation.set(0, Math.PI, (st.turn ? Math.PI / 2 : 0) + (st.flip ? Math.PI : 0)); a.position.set(st.x, st.y, -D / 2 - 0.0003 - 2 * T - HT - 0.0004);
      if (!st.seam) box.add(a);
      // kanatların birleşimi (fotoğraftaki gibi). Kanatlar iç içe geçer: orta bölümde (dokudaki iki kertik arası)
      // üstte kalan kanat değişir. Üstteki kanat gerçekten kağıt kalınlığı kadar yüksekte, kesik kenarı görünür;
      // alttaki kanada kraft lifli hafif bir gölge düşer.
      if (st.seam) {
        // Arka yüz iki kağıt parçasıdır: B (barkod/yazı tarafı, kapak açma) ve A (el yazısı tarafı, kilit kanadı).
        // Her biri tek parça kabarık bir kağıt. Aradaki birleşim çizgisi dokudaki kesimi izler: uçlarda x = 242,
        // ortada x = 211 (kertikler ikisini birleştirir). B düz, kağıt kalınlığı kadar yüksekte. A esnek: uçlarda
        // B'nin altında, ortada (kilit) B'nin üstünde; geçişte kağıt gibi yumuşakça bükülür.
        const backMat = box.material[5].clone(); backMat.side = THREE.DoubleSide;
        backMat.polygonOffset = true; backMat.polygonOffsetFactor = -1; backMat.polygonOffsetUnits = -4;
        const xU = (u) => W * (0.5 - u / 663);
        const cuts = [0, 0.2527, 0.7422, 1];
        const yC1 = H / 2 - cuts[1] * H, yC2 = H / 2 - cuts[2] * H;   // kertiklerin y'si (yC1 > yC2)
        const inMid = (y) => y < yC1 && y > yC2;
        const x242 = xU(242), x211 = xU(211);
        const seamX = (y) => (inMid(y) ? x211 : x242);
        const ramp = H * 0.035;                                       // bükülme boyu (~3 mm)
        const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
        const midK = (y) => (inMid(y) ? sm(Math.min(yC1 - y, y - yC2) / ramp) : 0);   // kertiklerden içeri yumuşak geçiş
        const hB = T;                                                 // B: düz
        // B'nin kilit dili (A'nın altına giren kısım): birleşime doğru içe çöker
        const hTongue = (x, y) => T * (1 - 0.7 * midK(y) * sm((x - x242) / (x211 - x242)));
        // A: uçlarda yüzeyde düz. Ortadaki kilit alanında birleşime yakın yarısı kabarık kalır, dış yarısı yüzeye iner
        const wA = W / 2 - x211;
        // birleşimde tam yükseklik, içe doğru kama gibi incelerek yüzeye iner
        const hA = (x, y) => 2 * T * midK(y) * (1 - sm((x - x211 - 0.06 * wA) / (0.36 * wA)));
        const z = (h) => -D / 2 - 0.0003 - h;
        const LO = -0.0003;                                           // kutu yüzeyine kadar in (boşluk kalmasın)
        const ROWS = 400;
        const rowY = (j) => H / 2 - (j / ROWS) * H;
        const uvOf = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, Math.min(1, Math.max(0, 0.5 - p.getX(i) / W)), Math.min(1, Math.max(0, 0.5 + p.getY(i) / H))); };
        // ızgara kağıt: col 0 → x0(y), col son → x1(y); yükseklik h(x, y)
        const sheet = (x0, x1, h, cols = 4) => {
          const g = new THREE.PlaneGeometry(1, 1, cols, ROWS); const p = g.attributes.position;
          for (let i = 0; i <= cols; i++) for (let j = 0; j <= ROWS; j++) {
            const k = j * (cols + 1) + i, y = rowY(j), x = x0(y) + (x1(y) - x0(y)) * (i / cols);
            p.setXYZ(k, x, y, z(h(x, y)));
          }
          uvOf(g); g.computeVertexNormals(); return new THREE.Mesh(g, backMat);
        };
        // kalınlık şeritleri ambalajın kendi baskısını taşır (renk geçişi kesintisiz)
        const edgeStrip = (x, hLo, hHi) => {
          const g = new THREE.PlaneGeometry(1, 1, 1, ROWS); const p = g.attributes.position;
          for (let j = 0; j <= ROWS; j++) { const y = rowY(j); p.setXYZ(j * 2, x(y), y, z(hLo(y))); p.setXYZ(j * 2 + 1, x(y), y, z(hHi(y))); }
          uvOf(g); g.computeVertexNormals(); return new THREE.Mesh(g, backMat);
        };
        const edgeY = (xa, xb, y, h0, h1) => {
          const g = new THREE.PlaneGeometry(1, 1); const p = g.attributes.position;
          p.setXYZ(0, xa, y, z(h1)); p.setXYZ(1, xb, y, z(h1)); p.setXYZ(2, xa, y, z(h0)); p.setXYZ(3, xb, y, z(h0));
          uvOf(g); g.computeVertexNormals(); return new THREE.Mesh(g, backMat);
        };
        // B'nin dış kenarı katlama çizgisidir: kalınlık orada yok, kağıt yüzeye yumuşakça iner
        const fw = W * 0.03, xF = -W / 2 + fw;
        const hFold = (x) => LO + (hB - LO) * sm((x + W / 2) / fw);
        box.add(sheet(() => -W / 2, () => xF, (x) => hFold(x), 8));    // B katlama kenarı
        box.add(sheet(() => xF, () => x242, () => hB));               // B ana gövde
        box.add(sheet(() => x242, seamX, hTongue, 8));                // B kilit dili (yalnız ortada genişliği var)
        box.add(sheet(seamX, () => W / 2, hA, 32));       // A
        box.add(edgeStrip(seamX, (y) => Math.min(hA(seamX(y), y), hTongue(seamX(y), y)), (y) => Math.max(hA(seamX(y), y), hTongue(seamX(y), y))));
        // uç kenarlar: üst çizgi katlamadaki inişi izler
        const endEdge = (y) => {
          const n = 10, g = new THREE.PlaneGeometry(1, 1, n + 1, 1); const p = g.attributes.position;
          const xs = [...Array(n + 1)].map((_, i) => -W / 2 + fw * i / n).concat([x242]);
          xs.forEach((x, i) => { const h = x < xF ? hFold(x) : hB; p.setXYZ(i, x, y, z(h)); p.setXYZ(i + n + 2, x, y, z(LO)); });
          uvOf(g); g.computeVertexNormals(); return new THREE.Mesh(g, backMat);
        };
        box.add(endEdge(H / 2)); box.add(endEdge(-H / 2));
        box.add(edgeY(x242, x211, yC1, LO, hB)); box.add(edgeY(x242, x211, yC2, LO, hB));
        // gölge: üstteki kağıdın kenarından alttakinin üstüne, kraft lifli; uçlarda A'ya, ortada B'ye düşer
        const sw = W * 0.05;
        for (let i = 0; i < 3; i++) {
          const y0 = H / 2 - cuts[i] * H, y1 = H / 2 - cuts[i + 1] * H, h = y0 - y1, mid = i === 1;
          const sx = mid ? xU(211) : xU(242);
          const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, h), seamMat());
          m.rotation.y = Math.PI; if (mid) m.scale.x = -1;
          m.position.set(sx + (mid ? -1 : 1) * sw / 2, (y0 + y1) / 2, z(mid ? hB : 0) - 0.0004);
          m.renderOrder = 1; box.add(m);
        }
        // hologram: A ve B yüzeylerine yapışık ince etiket; yükseklik farkı olan birleşimde ortadan esneyip bükülür
        {
          const bw = W * 0.014;                                       // basamağın üstünde etiketin eğildiği genişlik
          const hBs = (x, y) => (x < xF ? hFold(x) : x < x242 ? hB : hTongue(x, y));
          // alçak taraftan basamağın üst kenarına doğru eğimle çıkar, basamağın içine girmez
          const surfH = (x, y) => {
            const sx = seamX(y), hi = Math.max(hA(sx, y), hBs(sx, y));
            if (x >= sx) return Math.max(hA(x, y), hBs(x, y) * (hBs(sx, y) >= hA(sx, y) ? 1 : 0), hi * (1 - sm((x - sx) / (2 * bw))));
            return Math.max(hBs(x, y), hi * sm((x - sx + 2 * bw) / (2 * bw)));
          };
          const M = new THREE.Matrix4().makeRotationFromEuler(a.rotation).setPosition(st.x, st.y, 0);
          const v = new THREE.Vector3(), off = 0.0004;
          const place = (lx, ly, top) => { v.set(lx, ly, 0).applyMatrix4(M); return [v.x, v.y, z(surfH(v.x, v.y)) - off - (top ? HT : 0)]; };
          // ön yüz: sık bölünmüş düzlem (yuvarlak köşeler dokunun saydamlığından)
          const N = 48, fg = new THREE.PlaneGeometry(s, s, N, N), fp = fg.attributes.position;
          for (let i = 0; i < fp.count; i++) fp.setXYZ(i, ...place(fp.getX(i), fp.getY(i), true));
          fg.computeVertexNormals();
          const fm = addAurora(HOLO.tam.clone()); fm.side = THREE.FrontSide; fm.transparent = false; fm.alphaTest = 0.4;
          box.add(new THREE.Mesh(fg, fm));
          // kenar: yuvarlak köşeli dış hat boyunca etiket kalınlığı
          const r = s * 0.11, hh = s / 2 * 0.985, sh = new THREE.Shape();
          sh.moveTo(-hh + r, -hh); sh.lineTo(hh - r, -hh); sh.quadraticCurveTo(hh, -hh, hh, -hh + r); sh.lineTo(hh, hh - r); sh.quadraticCurveTo(hh, hh, hh - r, hh);
          sh.lineTo(-hh + r, hh); sh.quadraticCurveTo(-hh, hh, -hh, hh - r); sh.lineTo(-hh, -hh + r); sh.quadraticCurveTo(-hh, -hh, -hh + r, -hh);
          const pts = [];
          sh.getPoints(8).forEach((p, k, arr) => { if (k) { const q = arr[k - 1]; for (let t = 1; t <= 6; t++) pts.push(new THREE.Vector2(q.x + (p.x - q.x) * t / 6, q.y + (p.y - q.y) * t / 6)); } else pts.push(p); });
          const ev = [], idx = [];
          pts.forEach((p) => { ev.push(...place(p.x, p.y, true), ...place(p.x, p.y, false)); });
          for (let k = 0; k < pts.length; k++) { const a0 = k * 2, b0 = ((k + 1) % pts.length) * 2; idx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); }
          const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ev, 3)); eg.setIndex(idx); eg.computeVertexNormals();
          const em = holoEdgeMat.clone(); em.side = THREE.DoubleSide;
          box.add(new THREE.Mesh(eg, em));
        }
      }
    }
  };

  // ---------- kutu fabrikası (malzemeler paylaşılır) ----------
  const matCache = {};
  const makeBox = (key) => {
    const b = BOX[key];
    if (!matCache[key]) matCache[key] = ['sag', 'sol', 'ust', 'alt', 'on', 'arka'].map((f) => printMat(tex(`${key}-${f}`)));
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.W * S, b.H * S, b.D * S), matCache[key]);
    m.castShadow = true; m.receiveShadow = true;
    addSticker(m, b.sticker);
    return m;
  };
  const dims = (key) => ({ W: BOX[key].W * S, H: BOX[key].H * S, D: BOX[key].D * S });

  // ---------- G işareti (hizmetler bölümünde) ----------
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path d="${G_PATH}"/></svg>`;
  const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p));
  const gGeo = new THREE.ExtrudeGeometry(shapes, { depth: 150, bevelEnabled: true, bevelThickness: 16, bevelSize: 10, bevelSegments: 5, curveSegments: 6 });
  gGeo.center();
  const gMats = [
    new THREE.MeshPhysicalMaterial({ color: C.cap, roughness: 0.38, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    new THREE.MeshPhysicalMaterial({ color: C.side, roughness: 0.55, metalness: 0.05 })
  ];
  const makeG = (size) => { const m = new THREE.Mesh(gGeo, gMats); const s = size / 700; m.scale.set(s, -s, s); return m; };

  const views = [];
  const pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  let openInspect = () => {};

  // Sürükleme + tıklama ayrımı (6 px'den az hareket = tıklama)
  const dragArea = (el, { onDrag, onClick, onHover }) => {
    let d = null;
    el.addEventListener('pointerdown', (e) => { d = { x: e.clientX, y: e.clientY, m: 0 }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (d) { const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.m += Math.abs(dx) + Math.abs(dy); onDrag && onDrag(dx, dy); }
      else if (onHover) onHover(e);
    });
    el.addEventListener('pointerup', (e) => { const click = d && d.m < 6; d = null; if (click && onClick) onClick(e); });
    el.addEventListener('pointercancel', () => { d = null; });
    return () => !!d;
  };
  const ndcOf = (e, el, out) => { const r = el.getBoundingClientRect(); return out.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };

  // =====================================================================
  // 3) İŞLER: her ürün kendi sahnesinde döner; sürükle, tıkla → 3D inceleme
  // =====================================================================
  ['cikolata', 'hoparlor', 'termos', 'termos2'].forEach((key, i) => {
    const el = document.querySelector(`[data-view="product-${i}"]`);
    if (!el) return;
    const scene = new THREE.Scene(); scene.environment = env;
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    const { W, H, D } = dims(key);
    const r = 0.5 * Math.sqrt(W * W + H * H + D * D);
    studioLights(scene, true, r * 1.8);
    const box = makeBox(key);
    const holder = new THREE.Group(); holder.add(box, contactShadow(W, D, -H / 2)); scene.add(holder);
    scene.add(shadowFloor(-H / 2, 0.3));
    let spin = i * 0.9, vel = 0, tilt = 0, hov = 0, hovT = 0;
    const dragging = dragArea(el, {
      onDrag: (dx, dy) => { vel = dx * 0.008; spin += vel; tilt = THREE.MathUtils.clamp(tilt + dy * 0.004, -0.35, 0.5); },
      onClick: () => openInspect(INSPECT_ORDER.indexOf(key))
    });
    el.addEventListener('pointerenter', () => { hovT = 1; });
    el.addEventListener('pointerleave', () => { hovT = 0; });
    views.push({
      el, scene, camera,
      update(dt, t, rect) {
        hov = lerp(hov, hovT, 0.08);
        if (!dragging()) { spin += vel + (reduce ? 0 : dt * (0.25 - hov * 0.2)); vel *= 0.93; }
        holder.rotation.y = spin;
        const aspect = rect.width / rect.height;
        const vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * aspect);
        const dist = Math.max(r / Math.sin(vf), r / Math.sin(hf)) * (1.12 - hov * 0.08);
        camera.position.set(0, Math.sin(0.28 + tilt) * dist, Math.cos(0.28 + tilt) * dist);
        camera.lookAt(0, 0, 0);
      }
    });
  });

  // =====================================================================
  // 4) İNCELEME: tek kutuyu tam ekranda her yönden çevirme ve yakınlaşma
  // =====================================================================
  if (document.querySelector('.inspect')) {
    const overlay = document.querySelector('.inspect');
    const el = overlay.querySelector('[data-view="inspect"]');
    const scene = new THREE.Scene(); scene.environment = env;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
    keyLight(scene, 3, 5, 6, 1.35);
    const fill = new THREE.DirectionalLight(0xfff1e6, 0.45); fill.position.set(-4, -1, 4); scene.add(fill);
    const back = new THREE.DirectionalLight(0xffffff, 0.5); back.position.set(0, 3, -6); scene.add(back);
    const head = new THREE.DirectionalLight(0xffffff, 0.35); camera.add(head); head.position.set(0, 0, 1); scene.add(camera);
    const pivot = new THREE.Group(); scene.add(pivot);
    const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);

    // ---- Açılım modeli: PDF'teki parçalar (kanatlar, dil kapaklar, tutkal payı) menteşelerle bağlı ----
    const SIGN = { L: 1, R: -1, T: 1, B: -1 }; // baskılı yüz dışarıda kalacak yöne katla
    const insideColor = new THREE.Color(C.inside);
    const pieceMats = {};
    const pieceMat = (key, n) => {
      const id = key + '-' + n;
      if (pieceMats[id]) return pieceMats[id];
      const t = tl.load(`img/acilim/${id}.webp`);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      const front = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.82, envMapIntensity: 0.28, toneMapped: false, side: THREE.FrontSide });
      // iç yüz: aynı kesim şekli, düz kraft rengi (baskı içten görünmez)
      const back = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.9, envMapIntensity: 0.25, toneMapped: false, side: THREE.BackSide });
      back.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>',
          `#include <map_fragment>\n diffuseColor.rgb = vec3(${insideColor.r.toFixed(4)}, ${insideColor.g.toFixed(4)}, ${insideColor.b.toFixed(4)});`);
      };
      return (pieceMats[id] = [front, back]);
    };
    const buildFold = (key) => {
      const list = ACILIM[key], nodes = {}, model = new THREE.Group();
      let left = list.slice();
      while (left.length) {                      // ebeveyn önce kurulsun
        const next = [];
        left.forEach((d) => {
          if (d.p && !nodes[d.p]) { next.push(d); return; }
          const [x0, y0, x1, y1] = d.r, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
          let px = cx, py = cy;
          if (d.h === 'L') px = x0; else if (d.h === 'R') px = x1; else if (d.h === 'T') py = y0; else if (d.h === 'B') py = y1;
          const piv = new THREE.Group();
          const geo = new THREE.PlaneGeometry((x1 - x0) * S, (y1 - y0) * S);
          const [mf, mb] = pieceMat(key, d.n);
          const f = new THREE.Mesh(geo, mf), b = new THREE.Mesh(geo, mb);
          f.position.set((cx - px) * S, -(cy - py) * S, d.z); b.position.copy(f.position);
          piv.add(f, b);
          if (!d.p) model.add(piv);
          else { const par = nodes[d.p]; piv.position.set((px - par.px) * S, -(py - par.py) * S, 0); par.piv.add(piv); }
          nodes[d.n] = { piv, d, px, py };
        });
        if (next.length === left.length) break;  // güvenlik
        left = next;
      }
      const xs = list.flatMap((d) => [d.r[0], d.r[2]]), ys = list.flatMap((d) => [d.r[1], d.r[3]]);
      const flatR = 0.5 * Math.hypot((Math.max(...xs) - Math.min(...xs)) * S, (Math.max(...ys) - Math.min(...ys)) * S);
      // p: 1 = kapalı kutu, 0 = düz açılım
      const fold = (p) => {
        Object.values(nodes).forEach(({ piv, d }) => {
          if (!d.p) return;
          const ang = smooth(d.t[0], d.t[1], p) * d.a * Math.PI / 180 * SIGN[d.h];
          if (d.h === 'L' || d.h === 'R') piv.rotation.y = ang; else piv.rotation.x = ang;
        });
      };
      return { model, fold, flatR };
    };
    const folds = {};
    const box3 = new THREE.Box3(), ctr = new THREE.Vector3();
    const E = (x, y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0, 'YXZ'));
    const FACES = { on: E(0, 0), arka: E(0, Math.PI), sol: E(0, Math.PI / 2), sag: E(0, -Math.PI / 2), ust: E(Math.PI / 2, 0), alt: E(-Math.PI / 2, 0) };
    const HOME = E(0.32, -0.55);
    let cur = 0, obj = null, fm = null, curKey = 'termos', dist = 6, homeD = 6, zoom = 1, rClosed = 1, target = null, vx = 0, vy = 0;
    let unfold = 0, unfoldT = 0, lastWheel = 0;
    const slider = overlay.querySelector('#unfold'), pct = overlay.querySelector('.insp-pct');

    // ---- kraft kâğıdı sesi: açılım değiştikçe hıza bağlı hışırtı + kat yerlerinde çıtırtı (dosya yok, Web Audio)
    const paper = (() => {
      let ac = null, out = null, gain = null, bp = null, src = null, idle = 0;
      const muted = () => { try { return localStorage.getItem('gs-snake-sound') === '0'; } catch (er) { return false; } };
      const init = () => {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!ac) {
          try { ac = new AC(); } catch (er) { return null; }
          const sr = ac.sampleRate, n = Math.floor(sr * 2.6), buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0);
          // hafif sürtünme + seyrek, sert çıtırtılar (kraft kâğıdı kalın ve lifli)
          for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.05;
          for (let t = 0; t < n;) {
            t += Math.floor(sr * (0.008 + Math.random() * 0.05));
            const len = Math.floor(sr * (0.002 + Math.random() * 0.014)), amp = Math.pow(Math.random(), 2.4) * 0.45;
            for (let k = 0; k < len && t + k < n; k++) d[t + k] += (Math.random() * 2 - 1) * amp * Math.exp(-k / (len * 0.4));
          }
          const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260;
          bp = ac.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 1200; bp.gain.value = 1.5; bp.Q.value = 0.7;
          const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600;
          gain = ac.createGain(); gain.gain.value = 0;
          out = ac.createGain(); out.gain.value = 0.22;
          hp.connect(bp); bp.connect(lp); lp.connect(gain); gain.connect(out); out.connect(ac.destination);
          src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(hp); src.start();
          paper.buf = buf; paper.hp = hp;
        }
        if (ac.state !== 'running') ac.resume().catch(() => {});
        return ac;
      };
      return {
        // her karede: v = açılımın bu karedeki değişimi
        step(v) {
          const lvl = Math.min(1, Math.abs(v) * 30);
          if (lvl < 0.01) {
            if (ac && gain) { gain.gain.setTargetAtTime(0, ac.currentTime, 0.05); if (++idle > 90 && ac.state === 'running') ac.suspend().catch(() => {}); }
            return;
          }
          if (muted() || !init()) return;
          idle = 0;
          const t = ac.currentTime;
          gain.gain.setTargetAtTime(lvl * (0.85 + Math.random() * 0.15), t, 0.08);
          src.playbackRate.setTargetAtTime(0.75 + lvl * 0.2, t, 0.08);
          bp.frequency.setTargetAtTime(1000 + lvl * 500, t, 0.08);
        },
        // kat yerinde tek bir kuru çıtırtı
        crease(vol = 1) {
          if (muted() || !init() || !paper.buf) return;
          const t = ac.currentTime + 0.005, s = ac.createBufferSource(), g = ac.createGain();
          s.buffer = paper.buf; s.playbackRate.value = 0.6 + Math.random() * 0.3;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35 * vol, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          s.connect(g); g.connect(paper.hp); s.start(t, Math.random() * 2, 0.16);
        },
        stop() { if (ac && gain) gain.gain.setTargetAtTime(0, ac.currentTime, 0.02); }
      };
    })();
    let prevUnfold = 0;
    const fitDist = (r) => {
      const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
      const rr = el.getBoundingClientRect();
      const hf = Math.atan(Math.tan(vf) * (rr.width / Math.max(1, rr.height)));
      return Math.max(r / Math.sin(vf), r / Math.sin(hf)) * 1.25;
    };
    const setUnfold = (v) => { unfoldT = THREE.MathUtils.clamp(v, 0, 1); slider.value = Math.round(unfoldT * 100); pct.textContent = Math.round(unfoldT * 100) + '%'; };
    slider.addEventListener('input', () => { setUnfold(slider.value / 100); lastWheel = performance.now(); });
    overlay.querySelector('.zoom-in').addEventListener('click', () => { zoom = THREE.MathUtils.clamp(zoom * 0.8, 0.35, 2.2); });
    overlay.querySelector('.zoom-out').addEventListener('click', () => { zoom = THREE.MathUtils.clamp(zoom * 1.25, 0.35, 2.2); });
    const ptrs = new Map(); let pinch = 0, last = null;
    const names = [...overlay.querySelectorAll('.insp-name')];
    const count = overlay.querySelector('.insp-count');
    const faceBtns = [...overlay.querySelectorAll('[data-face]')];
    const load = (i) => {
      cur = (i + INSPECT_ORDER.length) % INSPECT_ORDER.length;
      const key = INSPECT_ORDER[cur];
      pivot.clear();
      obj = makeBox(key); pivot.add(obj);                       // kapalı kutu (etiketli)
      fm = folds[key] || (folds[key] = buildFold(key));         // açılım modeli
      pivot.add(fm.model);
      curKey = key; unfold = unfoldT = prevUnfold = 0; paper.stop(); slider.value = 0; pct.textContent = '0%';
      const { W, H, D } = dims(key);
      rClosed = 0.5 * Math.sqrt(W * W + H * H + D * D);
      zoom = 1; homeD = fitDist(rClosed); dist = homeD;
      pivot.quaternion.copy(HOME); target = null; vx = vy = 0;
      names.forEach((n) => n.classList.toggle('on', +n.dataset.n === BOX[key].work));
      count.textContent = `${cur + 1} / ${INSPECT_ORDER.length}`;
      faceBtns.forEach((b) => b.classList.remove('on'));
    };
    let lastFocus = null;
    openInspect = (i) => {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      document.documentElement.classList.add('inspecting');
      requestAnimationFrame(() => {
        try { load(i); } catch (err) { console.error('İnceleme açılamadı:', err); }
        overlay.querySelector('.insp-close').focus();
      });
    };
    const close = () => {
      overlay.hidden = true;
      paper.stop();
      document.documentElement.classList.remove('inspecting');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    overlay.querySelector('.insp-close').addEventListener('click', close);
    overlay.querySelector('.insp-prev').addEventListener('click', () => load(cur - 1));
    overlay.querySelector('.insp-next').addEventListener('click', () => load(cur + 1));
    overlay.querySelector('.insp-photo').addEventListener('click', () => { if (window.openWork) window.openWork(BOX[INSPECT_ORDER[cur]].work); });
    faceBtns.forEach((b) => b.addEventListener('click', () => {
      target = FACES[b.dataset.face]; vx = vy = 0;
      faceBtns.forEach((x) => x.classList.toggle('on', x === b));
    }));
    document.addEventListener('keydown', (e) => {
      if (overlay.hidden) return;
      if (e.key === 'Escape' && !document.querySelector('.lightbox[open]')) close();
      if (e.key === 'ArrowLeft') load(cur - 1);
      if (e.key === 'ArrowRight') load(cur + 1);
    });
    document.querySelectorAll('.insp-open').forEach((b) => b.addEventListener('click', () => openInspect(+b.dataset.i || 0)));
    const turn = (dx, dy) => {
      pivot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, dx * 0.008));
      pivot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(X, dy * 0.008));
    };
    el.addEventListener('pointerdown', (e) => {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      target = null; faceBtns.forEach((b) => b.classList.remove('on'));
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
      last = { x: e.clientX, y: e.clientY };
    });
    el.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) zoom = THREE.MathUtils.clamp(zoom * (pinch / d), 0.35, 2.2);
        pinch = d; return;
      }
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      vx = dx; vy = dy; turn(dx, dy);
    });
    const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; if (ptrs.size === 1) last = { ...[...ptrs.values()][0] }; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    // tekerlek: yakınlaş / uzaklaş. Açılım: Shift + tekerlek ya da imleç açılım çubuğunun üstündeyken tekerlek
    overlay.addEventListener('wheel', (e) => {
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      if (e.shiftKey || e.target.closest('.insp-unfold')) { setUnfold(unfoldT + (d || e.deltaX) * 0.0011); lastWheel = performance.now(); return; }
      zoom = THREE.MathUtils.clamp(zoom * Math.exp(d * 0.0016), 0.35, 2.2);
    }, { passive: false });
    el.addEventListener('dblclick', () => { target = HOME; zoom = 1; setUnfold(0); });
    views.push({
      el, scene, camera, modal: true,
      update() {
        if (target) {
          pivot.quaternion.slerp(target, 0.14);
          if (pivot.quaternion.angleTo(target) < 0.002) { pivot.quaternion.copy(target); target = null; }
        } else if (!ptrs.size && (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05)) {
          turn(vx, vy); vx *= 0.92; vy *= 0.92;
        }
        // açılım: 0 = kapalı (etiketli kutu), 1 = düz dieline
        unfold = lerp(unfold, unfoldT, 0.12);
        {
          const dv = unfold - prevUnfold;
          paper.step(dv);
          // her 1/6 aralıkta bir kat sesi; tam kapanışta / tam açılışta biraz daha belirgin
          const a = Math.floor(prevUnfold * 6 + 1e-4), b = Math.floor(unfold * 6 + 1e-4);
          if (a !== b && Math.abs(dv) > 0.0015) paper.crease(b === 0 || b === 6 ? 0.8 : 0.5);
          prevUnfold = unfold;
        }
        if (fm) {
          const open = unfold > 0.003;
          obj.visible = !open; fm.model.visible = open;
          if (open) {
            fm.fold(1 - unfold);
            // hoparlör kutusu tabanı yere bakar; açıldıkça dieline düz ve önden görünür
            fm.model.rotation.x = curKey === 'hoparlor' ? (Math.PI / 2) * (1 - smooth(0.05, 0.6, unfold)) : 0;
            fm.model.position.set(0, 0, 0);
            fm.model.updateMatrixWorld(true);
            pivot.updateMatrixWorld(true);
            box3.setFromObject(fm.model).getCenter(ctr);
            pivot.worldToLocal(ctr);
            fm.model.position.copy(ctr).negate();
            // tekerlekle açarken kutu yavaşça önden görünüme döner (sürüklerken değil)
            if (!ptrs.size && !target && performance.now() - lastWheel < 900) pivot.quaternion.slerp(FACES.on, 0.06);
          }
        }
        const r = fm ? lerp(rClosed, fm.flatR, smooth(0, 1, unfold)) : rClosed;
        dist = lerp(dist, fitDist(r) * zoom, 0.15);
        camera.position.set(0, 0, dist);
        camera.lookAt(0, 0, 0);
      }
    });
  }

  // =====================================================================
  // 5) HİZMETLER: her kartta bir 3D nesne
  // =====================================================================
  const svcBuilders = [
    (g) => {
      g.add(makeG(1.5));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.025, 12, 96), new THREE.MeshPhysicalMaterial({ color: C.sand, roughness: 0.3, metalness: 0.4 }));
      g.add(ring);
      return (t) => { ring.rotation.x = Math.PI / 2 + Math.sin(t) * 0.3; ring.rotation.y = t * 0.6; };
    },
    (g) => {
      const b = makeBox('hoparlor'); b.scale.setScalar(0.95); b.rotation.x = 0.3; g.add(b);
      return () => {};
    },
    (g) => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320;
      const c = cv.getContext('2d');
      c.fillStyle = '#F3EDE6'; c.fillRect(0, 0, 512, 320);
      c.fillStyle = '#413B36'; c.fillRect(0, 0, 512, 34);
      c.fillStyle = '#A6654E'; [18, 36, 54].forEach((x) => { c.beginPath(); c.arc(x, 17, 6, 0, Math.PI * 2); c.fill(); });
      c.fillStyle = '#413B36'; c.fillRect(32, 66, 230, 30); c.fillRect(32, 106, 170, 30);
      c.fillStyle = '#9E6943'; c.fillRect(300, 60, 180, 140);
      c.fillStyle = '#A6654E'; c.fillRect(32, 160, 110, 36);
      c.fillStyle = '#9FAA9C'; c.fillRect(32, 230, 448, 60);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const frame = new THREE.Mesh(new RoundedBoxGeometry(2.25, 1.45, 0.09, 4, 0.04), new THREE.MeshPhysicalMaterial({ color: C.ink, roughness: 0.4 }));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.31), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
      scr.position.z = 0.047;
      g.add(frame, scr);
      return () => {};
    },
    (g) => {
      const cards = [C.clay, C.sand, C.kraft].map((col) => {
        const m = new THREE.Mesh(new RoundedBoxGeometry(1.25, 1.25, 0.07, 4, 0.08), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.45, clearcoat: 0.3 }));
        g.add(m); return m;
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshPhysicalMaterial({ color: C.ink, roughness: 0.4 }));
      g.add(dot);
      return (t, hov) => {
        const open = 0.35 + hov * 0.45 + (reduce ? 0 : Math.sin(t) * 0.05);
        cards.forEach((m, i) => { const k = i - 1; m.position.set(k * 0.32 * open * 2, k * -0.08, -i * 0.12); m.rotation.z = -k * open * 0.5; });
        dot.position.set(cards[2].position.x + 0.32, cards[2].position.y + 0.32, cards[2].position.z + 0.12);
      };
    }
  ];
  document.querySelectorAll('[data-view^="svc-"]').forEach((el, i) => {
    const scene = new THREE.Scene(); scene.environment = env;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0.3, 6.2); camera.lookAt(0, 0, 0);
    keyLight(scene, 3, 4, 5, 1.8);
    const rim = new THREE.DirectionalLight(C.clay, 2.0); rim.position.set(-4, 1, -3); scene.add(rim);
    const g = new THREE.Group(); scene.add(g);
    const anim = svcBuilders[i](g);
    const card = el.closest('.svc');
    let hov = 0, hovT = 0, spin = 0;
    card.addEventListener('pointerenter', () => { hovT = 1; });
    card.addEventListener('pointerleave', () => { hovT = 0; });
    views.push({
      el, scene, camera,
      update(dt, t) {
        hov = lerp(hov, hovT, 0.08);
        spin += dt * (reduce ? 0 : 0.35 + hov * 1.6);
        g.rotation.y = spin + (i === 1 ? 0.6 : 0);
        g.position.y = hov * 0.15 + (reduce ? 0 : Math.sin(t * 1.1 + i) * 0.05);
        anim(t, hov);
      }
    });
  });

  // =====================================================================
  // ÇİZİM DÖNGÜSÜ
  // =====================================================================
  window.addEventListener('resize', fit);
  const clock = new THREE.Clock();
  let ready = false;
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    auroraU.uTime.value = t;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    const inspecting = document.documentElement.classList.contains('inspecting');
    const H = innerHeight + PADY * 2;
    canvas.style.transform = `translate3d(${scrollX}px, ${scrollY - PADY}px, 0)`;
    for (const v of views) {
      if (inspecting !== !!v.modal) continue; // inceleme açıkken yalnızca o sahne çizilir
      const r = v.el.getBoundingClientRect();
      if (r.bottom < -PADY || r.top > innerHeight + PADY || r.width < 2 || r.height < 2) continue;
      try { v.update(dt, t, r); } catch (err) { console.error(err); continue; }
      const y = H - (r.bottom + PADY);
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, y, r.width, r.height);
      v.camera.aspect = r.width / r.height;
      v.camera.updateProjectionMatrix();
      renderer.render(v.scene, v.camera);
    }
    if (!ready) {
      ready = true;
      document.documentElement.classList.add('gl-on');
      window.dispatchEvent(new Event('gl-ready'));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

try { init(); } catch (err) {
  console.warn('3D başlatılamadı:', err);
}
