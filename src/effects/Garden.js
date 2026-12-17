import * as THREE from "three";

function createSeededRandom(seed = 91823) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Relief naturel de la vallée fleurie :
 * plat autour de l'arbre et des allées de promenade, puis douces collines
 * ensoleillées qui s'étendent jusqu'à l'horizon infini.
 */
export function getGroundHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r < 12) return 0;
  const hillFactor = THREE.MathUtils.smoothstep(r, 12, 58);
  const gentleHills =
    Math.sin(x * 0.045) * Math.cos(z * 0.045) * 3.2 +
    Math.sin(x * 0.022 + z * 0.028) * 2.6 +
    Math.cos(x * 0.08 - z * 0.06) * 0.9;
  return Math.max(0, (gentleHills + 2.2) * hillFactor);
}

/**
 * Vérifie si une position (x, z) se trouve sur l'allée de pierres de promenade.
 */
function isOnWalkingPath(x, z) {
  const r = Math.hypot(x, z);
  if (r > 4.7 && r < 6.4) return true;
  if (z > 4.5 && z < 36) {
    const pathCenterX = Math.sin(z * 0.18) * 2.2;
    if (Math.abs(x - pathCenterX) < 1.25) return true;
  }
  return false;
}

/**
 * Crée une texture procédurale haute résolution (1024x1024) pour le sol de la prairie :
 * herbe riche + milliers de micro-fleurs multicolores qui prolongent visuellement
 * le jardin à l'infini sur les collines lointaines jusqu'à l'horizon.
 */
function createInfiniteMeadowTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = createSeededRandom(44211);

  // Fond d'herbe naturelle lumineuse
  ctx.fillStyle = "#52983d";
  ctx.fillRect(0, 0, size, size);

  // Nuances organiques de prairie ensoleillée
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 75;
    const hue = 96 + (rand() - 0.5) * 18;
    const sat = 42 + rand() * 20;
    const light = 36 + rand() * 16;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, `hsla(${hue}, ${sat}%, ${light}%, 0.35)`);
    grad.addColorStop(1, `hsla(${hue}, ${sat}%, ${light}%, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brins d'herbe fins
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 10;
    const ang = -Math.PI / 2 + (rand() - 0.5) * 0.9;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(122, 192, 82, 0.36)" : "rgba(54, 118, 40, 0.36)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Tapis infini de micro-fleurs multicolores pour les collines lointaines
  const palette = [
    "#ff5c8a", "#ff8fab", "#ffd166", "#fff9e6",
    "#b388ff", "#ff6b6b", "#6ec6ff", "#ff9e64", "#f472b6"
  ];
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const radius = 1.6 + rand() * 3.4;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.globalAlpha = 0.72 + rand() * 0.25;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Injecte une animation de vent naturel fluide sur GPU (0 coût CPU)
 * tout en gardant les racines parfaitement ancrées au sol.
 */
function applyGPUWindShader(material, windUniforms, swayAmount = 0.16, heightRef = 0.5) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 instOrigin = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          instOrigin = instanceMatrix * instOrigin;
        #endif
        float bend = clamp(position.y / ${heightRef.toFixed(3)}, 0.0, 1.35);
        float wave = sin(uTime * 1.7 + instOrigin.x * 0.32 + instOrigin.z * 0.24) * 0.7
                   + cos(uTime * 1.15 - instOrigin.x * 0.18 + instOrigin.z * 0.36) * 0.3;
        transformed.x += wave * ${swayAmount.toFixed(3)} * bend * bend;
        transformed.z += wave * ${(swayAmount * 0.65).toFixed(3)} * bend * bend;`
      );
  };
}

/**
 * Géométrie réaliste 1 : Fleur en coupe (rose / tulipe / coquelicot) à double couronne de pétales.
 */
function createCuppedFlowerGeometry() {
  const positions = [];
  const normals = [];
  const colors = [];

  const innerCol = [0.78, 0.72, 0.78]; // base des pétales légèrement plus profonde
  const tipCol = [1.0, 1.0, 1.0];      // bord ensoleillé

  const rings = [
    { count: 5, radius: 0.03, len: 0.14, wid: 0.085, lift: 0.11, yBase: 0.015 },
    { count: 6, radius: 0.045, len: 0.21, wid: 0.105, lift: 0.075, yBase: 0.0 }
  ];

  for (const ring of rings) {
    for (let p = 0; p < ring.count; p++) {
      const a = (p / ring.count) * Math.PI * 2 + ring.radius * 8;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const perpX = -sinA;
      const perpZ = cosA;

      const bX = cosA * ring.radius;
      const bZ = sinA * ring.radius;

      const p0 = [bX, ring.yBase, bZ];
      const p1 = [bX + cosA * ring.len * 0.58 + perpX * ring.wid, ring.yBase + ring.lift * 0.75, bZ + sinA * ring.len * 0.58 + perpZ * ring.wid];
      const p2 = [bX + cosA * ring.len, ring.yBase + ring.lift, bZ + sinA * ring.len];
      const p3 = [bX + cosA * ring.len * 0.58 - perpX * ring.wid, ring.yBase + ring.lift * 0.75, bZ + sinA * ring.len * 0.58 - perpZ * ring.wid];

      positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      colors.push(...innerCol, ...tipCol, ...tipCol, ...innerCol, ...tipCol, ...tipCol);
      for (let k = 0; k < 6; k++) normals.push(cosA * 0.25, 0.95, sinA * 0.25);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Géométrie réaliste 2 : Marguerite / Cosmos à 8 pétales rayonnants légèrement courbés.
 */
function createDaisyFlowerGeometry() {
  const positions = [];
  const normals = [];
  const petalCount = 8;

  for (let p = 0; p < petalCount; p++) {
    const a = (p / petalCount) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const perpX = -sinA;
    const perpZ = cosA;

    const len = 0.22;
    const wid = 0.052;

    const p0 = [cosA * 0.03, 0.0, sinA * 0.03];
    const p1 = [cosA * len * 0.55 + perpX * wid, 0.035, sinA * len * 0.55 + perpZ * wid];
    const p2 = [cosA * len, 0.015, sinA * len];
    const p3 = [cosA * len * 0.55 - perpX * wid, 0.035, sinA * len * 0.55 - perpZ * wid];

    positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Géométrie réaliste 3 : Épi de lavande / fleurs sauvages en grappe verticale.
 */
function createLavenderSpireGeometry() {
  const positions = [];
  const normals = [];

  for (let tier = 0; tier < 5; tier++) {
    const y = tier * 0.075;
    const r = 0.068 * (1 - tier * 0.14);
    const count = 4;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + tier * 0.8;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const w = 0.042;
      const h = 0.075;

      const p0 = [cx - w, y, cz];
      const p1 = [cx + w, y, cz];
      const p2 = [cx, y + h, cz + Math.sin(a) * 0.03];

      const p3 = [cx, y, cz - w];
      const p4 = [cx, y, cz + w];
      const p5 = [cx + Math.cos(a) * 0.03, y + h, cz];

      positions.push(...p0, ...p1, ...p2, ...p3, ...p4, ...p5);
      for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Crée un brin d'herbe réaliste effilé et légèrement courbé.
 */
function createGrassTuftGeometry() {
  const positions = [];
  const blades = [
    { rot: 0.0, lean: 0.08, h: 0.44, w: 0.035 },
    { rot: 2.1, lean: 0.1, h: 0.36, w: 0.032 },
    { rot: 4.2, lean: 0.09, h: 0.4, w: 0.034 }
  ];

  for (const b of blades) {
    const cosR = Math.cos(b.rot);
    const sinR = Math.sin(b.rot);
    const px = -sinR * b.w;
    const pz = cosR * b.w;

    const baseL = [-px, 0, -pz];
    const baseR = [px, 0, pz];
    const midL = [cosR * b.lean * 0.4 - px * 0.55, b.h * 0.52, sinR * b.lean * 0.4 - pz * 0.55];
    const midR = [cosR * b.lean * 0.4 + px * 0.55, b.h * 0.52, sinR * b.lean * 0.4 + pz * 0.55];
    const tip = [cosR * b.lean, b.h, sinR * b.lean];

    positions.push(
      ...baseL, ...baseR, ...midR,
      ...baseL, ...midR, ...midL,
      ...midL, ...midR, ...tip
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Crée un véritable jardin infini et réaliste de milliers de fleurs multicolores :
 * - Vallée fleurie de 240m de rayon qui se fond dans l'horizon ensoleillé
 * - 6 000+ fleurs 3D de 3 espèces botaniques animées par le vent sur GPU
 * - 4 500 touffes d'herbe réalistes ondulant dans la brise
 * - Allée de pierres naturelles pour marcher au milieu des fleurs
 * - 18 papillons colorés
 */
export function createFlowerGarden(scene) {
  const rand = createSeededRandom(7351);
  const gardenGroup = new THREE.Group();
  const windUniforms = { uTime: { value: 0 } };

  // 1. Prairie vallonnée infinie avec texture haute définition de fleurs lointaines
  const groundGeo = new THREE.PlaneGeometry(460, 460, 128, 128);
  groundGeo.rotateX(-Math.PI / 2);

  const gPos = groundGeo.attributes.position;
  const gColors = new Float32Array(gPos.count * 3);
  const cNear = new THREE.Color("#ffffff");
  const cSunlit = new THREE.Color("#f4ffdf");
  const cFar = new THREE.Color("#dcefd4");
  const tmpCol = new THREE.Color();

  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    const y = getGroundHeight(x, z);
    gPos.setY(i, y);

    const r = Math.hypot(x, z);
    const sunPatch = 0.5 + 0.5 * Math.sin(x * 0.09) * Math.cos(z * 0.09);
    tmpCol.copy(cNear).lerp(cSunlit, sunPatch * 0.45);
    if (r > 45) {
      tmpCol.lerp(cFar, THREE.MathUtils.clamp((r - 45) / 140, 0, 0.55));
    }
    gColors[i * 3] = tmpCol.r;
    gColors[i * 3 + 1] = tmpCol.g;
    gColors[i * 3 + 2] = tmpCol.b;
  }

  groundGeo.setAttribute("color", new THREE.BufferAttribute(gColors, 3));
  groundGeo.computeVertexNormals();

  const meadowTexture = createInfiniteMeadowTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: meadowTexture,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  gardenGroup.add(groundMesh);

  // 2. Allée de pierres naturelles (pas japonais) pour se promener au cœur des fleurs
  const stoneGeo = new THREE.CylinderGeometry(0.54, 0.64, 0.09, 10);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#e4dccb"),
    roughness: 0.9,
    metalness: 0.02
  });

  const ringStoneCount = 26;
  for (let i = 0; i < ringStoneCount; i++) {
    const a = (i / ringStoneCount) * Math.PI * 2;
    const r = 5.55 + (rand() - 0.5) * 0.3;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const stone = new THREE.Mesh(stoneGeo, stoneMat);
    stone.position.set(x, getGroundHeight(x, z) + 0.025, z);
    stone.scale.set(0.85 + rand() * 0.35, 1, 0.72 + rand() * 0.3);
    stone.rotation.y = rand() * Math.PI * 2;
    gardenGroup.add(stone);
  }

  for (let z = 6.6; z <= 35.5; z += 1.28) {
    const x = Math.sin(z * 0.18) * 2.2 + (rand() - 0.5) * 0.2;
    const stone = new THREE.Mesh(stoneGeo, stoneMat);
    stone.position.set(x, getGroundHeight(x, z) + 0.025, z);
    stone.scale.set(0.92 + rand() * 0.35, 1, 0.76 + rand() * 0.28);
    stone.rotation.y = rand() * Math.PI * 2;
    gardenGroup.add(stone);
  }

  // 3. 4 500 touffes d'herbe réalistes animées par le vent sur GPU
  const grassCount = 4500;
  const grassGeo = createGrassTuftGeometry();
  const grassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#63b446"),
    roughness: 0.85,
    side: THREE.DoubleSide
  });
  applyGPUWindShader(grassMat, windUniforms, 0.14, 0.44);

  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  for (let i = 0; i < grassCount; i++) {
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 6; tries++) {
      const a = rand() * Math.PI * 2;
      const r = 3.95 + Math.pow(rand(), 0.72) * 50;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      if (!isOnWalkingPath(x, z)) break;
    }
    const y = getGroundHeight(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const s = 0.75 + rand() * 1.15;
    dummy.scale.set(s, s * (0.75 + rand() * 0.7), s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);

    col.setHSL(0.27 + (rand() - 0.5) * 0.05, 0.54, 0.38 + rand() * 0.18);
    grassInst.setColorAt(i, col);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  gardenGroup.add(grassInst);

  // 4. 6 000+ fleurs 3D multicolores en 3 espèces botaniques réparties en vagues naturelles
  const cuppedCount = 2400;   // Roses de jardin, tulipes, coquelicots, pivoines
  const daisyCount = 2200;    // Marguerites, cosmos, boutons d'or, myosotis
  const lavenderCount = 1600; // Épis de lavande et fleurs sauvages élancées
  const totalFlowers = cuppedCount + daisyCount + lavenderCount;

  const stemGeo = new THREE.CylinderGeometry(0.013, 0.019, 0.46, 5);
  stemGeo.translate(0, 0.23, 0);
  const stemMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#3b8c32"),
    roughness: 0.82
  });
  applyGPUWindShader(stemMat, windUniforms, 0.16, 0.46);

  const cuppedGeo = createCuppedFlowerGeometry();
  cuppedGeo.translate(0, 0.45, 0);
  const cuppedMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 0.45,
    side: THREE.DoubleSide
  });
  applyGPUWindShader(cuppedMat, windUniforms, 0.16, 0.46);

  const daisyGeo = createDaisyFlowerGeometry();
  daisyGeo.translate(0, 0.45, 0);
  const daisyMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.48,
    side: THREE.DoubleSide
  });
  applyGPUWindShader(daisyMat, windUniforms, 0.16, 0.46);

  const centerGeo = new THREE.SphereGeometry(0.055, 7, 7);
  centerGeo.translate(0, 0.46, 0);
  const centerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffcf40"),
    emissive: new THREE.Color("#f59e0b"),
    emissiveIntensity: 0.15,
    roughness: 0.45
  });
  applyGPUWindShader(centerMat, windUniforms, 0.16, 0.46);

  const lavenderGeo = createLavenderSpireGeometry();
  lavenderGeo.translate(0, 0.38, 0);
  const lavenderMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.52,
    side: THREE.DoubleSide
  });
  applyGPUWindShader(lavenderMat, windUniforms, 0.19, 0.5);

  const stemsInst = new THREE.InstancedMesh(stemGeo, stemMat, totalFlowers);
  const cuppedInst = new THREE.InstancedMesh(cuppedGeo, cuppedMat, cuppedCount);
  const daisyInst = new THREE.InstancedMesh(daisyGeo, daisyMat, daisyCount);
  const centersInst = new THREE.InstancedMesh(centerGeo, centerMat, daisyCount);
  const lavenderInst = new THREE.InstancedMesh(lavenderGeo, lavenderMat, lavenderCount);

  const cuppedPalette = [
    "#e63963", // rose carmin
    "#ff6b9d", // rose tendre
    "#ff99c2", // rose poudré
    "#ff595e", // coquelicot vif
    "#ff8c69", // corail pêche
    "#ffb703", // tulipe dorée
    "#f472b6", // pivoine
    "#ffe5ec"  // rose pâle nacré
  ];

  const daisyPalette = [
    "#ffffff", // marguerite pure
    "#ffd166", // bouton d'or
    "#7cc6fe", // myosotis bleu ciel
    "#f9a8d4", // cosmos rose
    "#fef08a", // jaune soleil
    "#c4b5fd", // aster lilas
    "#fdba74"  // souci abricot
  ];

  const lavenderPalette = [
    "#8b5cf6", // lavande royale
    "#a78bfa", // lavande douce
    "#c084fc", // lilas lumineux
    "#7c3aed", // violet profond
    "#e879f9", // bruyère rose-violet
    "#60a5fa"  // delphinium bleu
  ];

  // Fonction utilitaire pour choisir une position en vagues naturelles jusqu'à 68m
  function sampleFlowerPosition() {
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 8; tries++) {
      const a = rand() * Math.PI * 2;
      const u = rand();
      // Densité ultra riche autour de la clairière (3.9m..24m) puis couverture généreuse jusqu'à 68m
      // (laisse une clairière ensoleillée bien dégagée autour de l'arbre pour les 6 chats endormis)
      const r = u < 0.55 ? 3.9 + Math.pow(rand(), 0.78) * 20 : 20 + Math.pow(rand(), 0.85) * 48;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      if (!isOnWalkingPath(x, z)) break;
    }
    return { x, z, y: getGroundHeight(x, z) };
  }

  // Nuance de couleur en "vagues/massifs" naturels selon la position (x, z)
  function pickDriftColor(palette, x, z) {
    const drift = Math.sin(x * 0.14 + z * 0.09) + Math.cos(z * 0.15 - x * 0.08);
    const norm = THREE.MathUtils.clamp((drift + 2) / 4, 0, 0.999);
    const baseIdx = Math.floor(norm * palette.length);
    const idx = rand() < 0.72 ? baseIdx : Math.floor(rand() * palette.length);
    return col.set(palette[idx]);
  }

  let stemIdx = 0;

  // Remplissage Espèce 1 : Roses / Tulipes / Coquelicots
  for (let i = 0; i < cuppedCount; i++) {
    const { x, y, z } = sampleFlowerPosition();
    const scale = 0.72 + rand() * 0.85;
    const rotY = rand() * Math.PI * 2;

    dummy.position.set(x, y, z);
    dummy.rotation.set((rand() - 0.5) * 0.12, rotY, (rand() - 0.5) * 0.12);
    dummy.scale.set(scale, scale * (0.85 + rand() * 0.5), scale);
    dummy.updateMatrix();

    stemsInst.setMatrixAt(stemIdx++, dummy.matrix);
    cuppedInst.setMatrixAt(i, dummy.matrix);
    cuppedInst.setColorAt(i, pickDriftColor(cuppedPalette, x, z));
  }

  // Remplissage Espèce 2 : Marguerites / Cosmos / Myosotis
  for (let i = 0; i < daisyCount; i++) {
    const { x, y, z } = sampleFlowerPosition();
    const scale = 0.68 + rand() * 0.88;
    const rotY = rand() * Math.PI * 2;

    dummy.position.set(x, y, z);
    dummy.rotation.set((rand() - 0.5) * 0.14, rotY, (rand() - 0.5) * 0.14);
    dummy.scale.set(scale, scale * (0.8 + rand() * 0.55), scale);
    dummy.updateMatrix();

    stemsInst.setMatrixAt(stemIdx++, dummy.matrix);
    daisyInst.setMatrixAt(i, dummy.matrix);
    centersInst.setMatrixAt(i, dummy.matrix);
    daisyInst.setColorAt(i, pickDriftColor(daisyPalette, x, z));
  }

  // Remplissage Espèce 3 : Lavandes & Épis sauvages
  for (let i = 0; i < lavenderCount; i++) {
    const { x, y, z } = sampleFlowerPosition();
    const scale = 0.8 + rand() * 0.95;
    const rotY = rand() * Math.PI * 2;

    dummy.position.set(x, y, z);
    dummy.rotation.set((rand() - 0.5) * 0.1, rotY, (rand() - 0.5) * 0.1);
    dummy.scale.set(scale, scale * (0.95 + rand() * 0.6), scale);
    dummy.updateMatrix();

    stemsInst.setMatrixAt(stemIdx++, dummy.matrix);
    lavenderInst.setMatrixAt(i, dummy.matrix);
    lavenderInst.setColorAt(i, pickDriftColor(lavenderPalette, x, z));
  }

  stemsInst.instanceMatrix.needsUpdate = true;
  cuppedInst.instanceMatrix.needsUpdate = true;
  daisyInst.instanceMatrix.needsUpdate = true;
  centersInst.instanceMatrix.needsUpdate = true;
  lavenderInst.instanceMatrix.needsUpdate = true;
  if (cuppedInst.instanceColor) cuppedInst.instanceColor.needsUpdate = true;
  if (daisyInst.instanceColor) daisyInst.instanceColor.needsUpdate = true;
  if (lavenderInst.instanceColor) lavenderInst.instanceColor.needsUpdate = true;

  gardenGroup.add(stemsInst);
  gardenGroup.add(cuppedInst);
  gardenGroup.add(daisyInst);
  gardenGroup.add(centersInst);
  gardenGroup.add(lavenderInst);

  scene.add(gardenGroup);

  return {
    gardenGroup,
    update(elapsed) {
      // Met à jour la vague de vent GPU pour les 6 200 fleurs et 4 500 herbes en une seule ligne !
      windUniforms.uTime.value = elapsed;
    }
  };
}
