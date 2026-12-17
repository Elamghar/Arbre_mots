import * as THREE from "three";
import { getGroundHeight } from "./Garden.js";

function createSeededRandom(seed = 55129) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ============================================================================
 * 1. PAPILLONS RÉALISTES (Ailes sculptées + textures détaillées + vol naturel)
 * ============================================================================ */

const BUTTERFLY_SPECIES = [
  {
    name: "Monarch",
    primary: "#ff7b1c",
    secondary: "#ffb03a",
    border: "#161214",
    vein: "#1b1414",
    spots: "#fff8f0",
    eyespot: null
  },
  {
    name: "BlueMorpho",
    primary: "#1e90ff",
    secondary: "#6ee2ff",
    border: "#111622",
    vein: "#173c7a",
    spots: "#e8f8ff",
    eyespot: null
  },
  {
    name: "Swallowtail",
    primary: "#ffe26a",
    secondary: "#fff5b8",
    border: "#1d1a16",
    vein: "#2b251c",
    spots: "#fff6cc",
    eyespot: "#3b82f6"
  },
  {
    name: "RoseBlossom",
    primary: "#ffd4e5",
    secondary: "#ff85b3",
    border: "#36202b",
    vein: "#6e3852",
    spots: "#ffffff",
    eyespot: null
  },
  {
    name: "PaintedLady",
    primary: "#f97352",
    secondary: "#ffd0a1",
    border: "#221614",
    vein: "#331d19",
    spots: "#fff7ed",
    eyespot: "#f59e0b"
  }
];

/**
 * Crée une géométrie anatomique d'aile droite de papillon (aile antérieure + postérieure)
 * avec des UVs propres sur [0..1] pour appliquer la texture détaillée.
 */
function createButterflyWingGeometry() {
  const shape = new THREE.Shape();
  // Attache au corps (x = 0)
  shape.moveTo(0, 0.04);
  // Aile antérieure (grande, élancée vers le haut et l'extérieur)
  shape.bezierCurveTo(0.08, 0.22, 0.26, 0.26, 0.32, 0.16);
  shape.bezierCurveTo(0.35, 0.09, 0.30, 0.01, 0.21, -0.02);
  // Encoche naturelle entre aile antérieure et postérieure
  shape.bezierCurveTo(0.27, -0.05, 0.26, -0.17, 0.17, -0.22);
  // Aile postérieure (arrondie vers le bas)
  shape.bezierCurveTo(0.10, -0.25, 0.03, -0.18, 0, -0.07);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 18);
  const pos = geo.attributes.position;
  const uvs = [];

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = THREE.MathUtils.clamp(x / 0.35, 0, 1);
    const v = THREE.MathUtils.clamp((y + 0.25) / 0.52, 0, 1);
    uvs.push(u, v);

    // Légère courbure aérodynamique de l'aile
    pos.setZ(i, -Math.sin(u * Math.PI) * 0.015);
  }

  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Peint une texture réaliste d'aile de papillon (dégradé, nervures, bordure sombre et points blancs).
 */
function createButterflyWingTexture(species) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  // Fond dégradé de la base vers le bout de l'aile
  const grad = ctx.createRadialGradient(25, 130, 10, 110, 125, 220);
  grad.addColorStop(0, species.secondary);
  grad.addColorStop(0.55, species.primary);
  grad.addColorStop(0.84, species.border);
  grad.addColorStop(1, species.border);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Nervures anatomiques rayonnant depuis la base (x = 0, y = 128)
  ctx.strokeStyle = species.vein;
  ctx.lineWidth = 4.2;
  ctx.globalAlpha = 0.85;
  const veinTargets = [
    [220, 26], [245, 62], [250, 102], [235, 136],
    [218, 174], [190, 212], [142, 236], [90, 244]
  ];
  for (const [tx, ty] of veinTargets) {
    ctx.beginPath();
    ctx.moveTo(4, 128);
    ctx.quadraticCurveTo(tx * 0.45, 128 + (ty - 128) * 0.35, tx, ty);
    ctx.stroke();
  }

  // Cellule discale centrale
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(10, 122);
  ctx.quadraticCurveTo(95, 78, 138, 102);
  ctx.quadraticCurveTo(105, 132, 10, 132);
  ctx.stroke();

  // Ocelle (eyespot) optionnel pour certaines espèces
  if (species.eyespot) {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = species.border;
    ctx.beginPath();
    ctx.arc(158, 185, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = species.eyespot;
    ctx.beginPath();
    ctx.arc(158, 185, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(154, 181, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Points blancs délicats le long de la bordure externe
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = species.spots;
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const x = 195 + Math.sin(t * Math.PI) * 34 - (t > 0.6 ? (t - 0.6) * 90 : 0);
    const y = 24 + t * 208;
    ctx.beginPath();
    ctx.arc(x, y, 4.2 + (i % 2) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Construit un papillon 3D réaliste (corps, tête, antennes courbées, 2 ailes sculptées).
 */
function createRealisticButterfly(wingGeo, wingMat, bodyMat, scale) {
  const group = new THREE.Group();

  // Corps effilé (thorax + abdomen)
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), bodyMat);
  thorax.scale.set(0.9, 1.0, 1.5);
  group.add(thorax);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.008, 0.14, 7), bodyMat);
  abdomen.rotation.x = Math.PI / 2;
  abdomen.position.z = -0.085;
  group.add(abdomen);

  // Tête
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), bodyMat);
  head.position.set(0, 0.004, 0.045);
  group.add(head);

  // Deux antennes courbées
  for (const side of [-1, 1]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.006, 0.012, 0.055),
      new THREE.Vector3(side * 0.024, 0.042, 0.095),
      new THREE.Vector3(side * 0.04, 0.052, 0.125)
    ]);
    const antGeo = new THREE.TubeGeometry(antCurve, 6, 0.0025, 4, false);
    group.add(new THREE.Mesh(antGeo, bodyMat));
  }

  // Pivots d'ailes gauche et droite (ailes antérieures dirigées vers +Z, côté tête)
  const rightWingPivot = new THREE.Group();
  const rightWingMesh = new THREE.Mesh(wingGeo, wingMat);
  rightWingMesh.rotation.x = Math.PI / 2;
  rightWingPivot.position.set(0.012, 0.008, 0);
  rightWingPivot.add(rightWingMesh);
  group.add(rightWingPivot);

  const leftWingPivot = new THREE.Group();
  const leftWingMesh = new THREE.Mesh(wingGeo, wingMat);
  leftWingMesh.rotation.x = Math.PI / 2;
  leftWingMesh.scale.x = -1;
  leftWingPivot.position.set(-0.012, 0.008, 0);
  leftWingPivot.add(leftWingMesh);
  group.add(leftWingPivot);

  group.scale.setScalar(scale);
  return { group, leftWingPivot, rightWingPivot };
}

/* ============================================================================
 * 2. TROIS CHATS ENDORMIS RÉALISTES AU PIED DE L'ARBRE
 * ============================================================================ */

/**
 * Génère une texture de pelage réaliste (tigré roux, tuxedo noir & blanc, ou calico crème).
 */
function createCatFurTexture(variant) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (variant === "ginger") {
    ctx.fillStyle = "#d9823b";
    ctx.fillRect(0, 0, size, size);
    // Rayures tigrées douces
    ctx.fillStyle = "#b55d20";
    for (let y = 0; y < size; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(128, y + 10, 256, y);
      ctx.lineTo(256, y + 9);
      ctx.quadraticCurveTo(128, y + 19, 0, y + 9);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === "tuxedo") {
    ctx.fillStyle = "#232329";
    ctx.fillRect(0, 0, size, size);
    // Reflets soyeux gris anthracite
    const grad = ctx.createRadialGradient(128, 100, 15, 128, 128, 140);
    grad.addColorStop(0, "#383844");
    grad.addColorStop(1, "#1a1a20");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (variant === "silver") {
    ctx.fillStyle = "#cfd6df";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#8a95a5";
    for (let y = 0; y < size; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(128, y + 9, 256, y);
      ctx.lineTo(256, y + 8);
      ctx.quadraticCurveTo(128, y + 17, 0, y + 8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === "siamese") {
    const grad = ctx.createRadialGradient(128, 110, 20, 128, 128, 165);
    grad.addColorStop(0, "#f5e8d3");
    grad.addColorStop(0.72, "#e5d0b4");
    grad.addColorStop(1, "#6b4c3b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (variant === "white") {
    const grad = ctx.createRadialGradient(128, 100, 15, 128, 128, 160);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, "#f2ece4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Calico crème avec taches caramel et chocolat
    ctx.fillStyle = "#f5ead6";
    ctx.fillRect(0, 0, size, size);
    const patches = [
      { x: 65, y: 75, r: 52, c: "#d88a48" },
      { x: 185, y: 155, r: 58, c: "#43342c" },
      { x: 195, y: 60, r: 38, c: "#e09a58" },
      { x: 75, y: 190, r: 44, c: "#544137" }
    ];
    for (const p of patches) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Grain fin de fourrure douce
  ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
  for (let i = 0; i < 1600; i++) {
    ctx.fillRect((i * 73) % size, (i * 137) % size, 2, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Construit un chat 3D roulé en boule, paisiblement endormi au soleil.
 */
function createSleepingCat(config) {
  const catRoot = new THREE.Group();
  const furTex = createCatFurTexture(config.variant);

  const furMat = new THREE.MeshStandardMaterial({
    map: furTex,
    roughness: 0.88,
    metalness: 0.02
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.accentColor),
    roughness: 0.86
  });

  const noseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#f09aa8"),
    roughness: 0.55
  });

  const innerEarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#e8a5b2"),
    roughness: 0.78
  });

  const eyeLineMat = new THREE.MeshBasicMaterial({ color: "#1c1518" });
  const whiskerMat = new THREE.MeshBasicMaterial({ color: "#f6efe8" });

  // Corps roulé en boule (respire doucement)
  const bodyGroup = new THREE.Group();

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), furMat);
  torso.scale.set(1.22, 0.68, 0.96);
  torso.position.set(0, 0.21, 0);
  bodyGroup.add(torso);

  // Arrière-train / cuisse repliée
  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), furMat);
  haunch.scale.set(1.05, 0.74, 0.95);
  haunch.position.set(-0.18, 0.18, -0.06);
  bodyGroup.add(haunch);

  // Poitrail doux (blanc sur le tuxedo, crème sur le roux)
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), accentMat);
  chest.scale.set(0.95, 0.75, 0.9);
  chest.position.set(0.22, 0.15, 0.08);
  bodyGroup.add(chest);

  catRoot.add(bodyGroup);

  // Pattes avant repliées sous le menton
  for (const offset of [
    { x: 0.34, z: 0.14 },
    { x: 0.25, z: 0.22 }
  ]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), accentMat);
    paw.scale.set(1.35, 0.58, 0.92);
    paw.position.set(offset.x, 0.045, offset.z);
    catRoot.add(paw);
  }

  // Tête posée paisiblement sur les pattes
  const headGroup = new THREE.Group();
  headGroup.position.set(0.26, 0.17, 0.17);
  headGroup.rotation.set(0.18, -0.45, -0.14);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 16), furMat);
  cranium.scale.set(1.06, 0.92, 1.0);
  headGroup.add(cranium);

  // Museau doux
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), accentMat);
  muzzle.scale.set(1.15, 0.78, 0.95);
  muzzle.position.set(0, -0.035, 0.13);
  headGroup.add(muzzle);

  // Petit nez rose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), noseMat);
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, -0.015, 0.185);
  headGroup.add(nose);

  // Yeux fermés heureux (petits arcs courbés)
  for (const side of [-1, 1]) {
    const eyeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.035, 0.012, 0.15),
      new THREE.Vector3(side * 0.068, 0.002, 0.148),
      new THREE.Vector3(side * 0.098, 0.015, 0.132)
    ]);
    const eyeArc = new THREE.Mesh(new THREE.TubeGeometry(eyeCurve, 8, 0.006, 5, false), eyeLineMat);
    headGroup.add(eyeArc);
  }

  // Moustaches fines
  for (const side of [-1, 1]) {
    for (let w = -1; w <= 1; w++) {
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.055, -0.03 + w * 0.012, 0.15),
        new THREE.Vector3(side * 0.16, -0.035 + w * 0.022, 0.155)
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 4, 0.0022, 4, false), whiskerMat));
    }
  }

  // Oreilles pointues (avec animation subtile de frémissement)
  const ears = [];
  const earGeo = new THREE.ConeGeometry(0.062, 0.13, 4);
  const innerEarGeo = new THREE.ConeGeometry(0.036, 0.085, 4);

  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.098, 0.115, 0.01);
    earPivot.rotation.set(0.15, side * 0.25, -side * 0.32);

    const outerEar = new THREE.Mesh(earGeo, furMat);
    outerEar.position.y = 0.055;
    earPivot.add(outerEar);

    const innerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
    innerEar.position.set(0, 0.048, 0.022);
    earPivot.add(innerEar);

    headGroup.add(earPivot);
    ears.push(earPivot);
  }

  catRoot.add(headGroup);

  // Queue touffue enroulée autour du corps
  const tailPivot = new THREE.Group();
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.1, -0.05),
    new THREE.Vector3(-0.32, 0.07, 0.22),
    new THREE.Vector3(-0.08, 0.065, 0.34),
    new THREE.Vector3(0.16, 0.07, 0.34)
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 18, 0.052, 8, false);
  const tailMesh = new THREE.Mesh(tailGeo, furMat);
  tailPivot.add(tailMesh);

  // Bout de la queue arrondi
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 10), accentMat);
  tailTip.position.set(0.16, 0.07, 0.34);
  tailPivot.add(tailTip);

  catRoot.add(tailPivot);

  // Placement au sol à côté de l'arbre
  const y = getGroundHeight(config.x, config.z);
  catRoot.position.set(config.x, y, config.z);
  catRoot.rotation.y = config.rotY;
  catRoot.scale.setScalar(config.scale);

  return {
    root: catRoot,
    bodyGroup,
    headGroup,
    ears,
    tailPivot,
    phase: config.phase
  };
}

/* ============================================================================
 * 3. SYSTÈME GLOBAL DE LA FAUNE DU JARDIN (Papillons réalistes + 6 Chats endormis)
 * ============================================================================ */

export function createWildlife(scene) {
  const rand = createSeededRandom(314159);
  const wildlifeGroup = new THREE.Group();

  // --- A. 24 Papillons réalistes de 5 espèces ---
  const wingGeo = createButterflyWingGeometry();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#1e191c",
    roughness: 0.75
  });

  const speciesMaterials = BUTTERFLY_SPECIES.map((sp) => {
    const tex = createButterflyWingTexture(sp);
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.45,
      metalness: 0.08,
      side: THREE.DoubleSide
    });
  });

  const butterflies = [];
  const butterflyCount = 24;

  for (let i = 0; i < butterflyCount; i++) {
    const mat = speciesMaterials[i % speciesMaterials.length];
    const scale = 0.75 + rand() * 0.55;
    const bf = createRealisticButterfly(wingGeo, mat, bodyMat, scale);

    const startAngle = rand() * Math.PI * 2;
    const baseRadius = 2.6 + rand() * 19.0;

    bf.state = {
      angle: startAngle,
      baseRadius,
      angularSpeed: (rand() > 0.5 ? 1 : -1) * (0.14 + rand() * 0.16),
      radialFreq: 0.45 + rand() * 0.45,
      radialAmp: 1.2 + rand() * 2.2,
      baseY: 0.75 + rand() * 2.6,
      flapFreq: 7.5 + rand() * 3.8,
      glideCycle: 0.35 + rand() * 0.25,
      phase: rand() * Math.PI * 2
    };

    wildlifeGroup.add(bf.group);
    butterflies.push(bf);
  }

  // --- B. 6 Chats endormis bien visibles dans la clairière ensoleillée autour du tronc ---
  const catConfigs = [
    {
      // 1. Chat roux tigré devant à droite
      variant: "ginger",
      accentColor: "#f7e5cf",
      x: 2.55,
      z: 1.95,
      rotY: -0.55,
      scale: 1.42,
      phase: 0.0
    },
    {
      // 2. Chat tuxedo noir et blanc blotti près du chat roux
      variant: "tuxedo",
      accentColor: "#f7f7fa",
      x: 1.35,
      z: 2.85,
      rotY: 0.35,
      scale: 1.32,
      phase: 1.4
    },
    {
      // 3. Chat calico crème & caramel devant à gauche
      variant: "calico",
      accentColor: "#fbf3e6",
      x: -2.45,
      z: 2.1,
      rotY: 0.85,
      scale: 1.38,
      phase: 2.8
    },
    {
      // 4. Chat gris argenté tigré derrière à droite
      variant: "silver",
      accentColor: "#f5f7fa",
      x: 2.65,
      z: -1.75,
      rotY: -2.2,
      scale: 1.36,
      phase: 3.9
    },
    {
      // 5. Chat siamois crème & chocolat derrière à gauche
      variant: "siamese",
      accentColor: "#6b4c3b",
      x: -2.5,
      z: -1.8,
      rotY: 2.35,
      scale: 1.34,
      phase: 5.1
    },
    {
      // 6. Chat blanc neige blotti à l'arrière de l'arbre
      variant: "white",
      accentColor: "#fff8f2",
      x: -0.25,
      z: -3.05,
      rotY: 3.05,
      scale: 1.4,
      phase: 6.2
    }
  ];

  const sleepingCats = catConfigs.map((cfg) => {
    const cat = createSleepingCat(cfg);
    wildlifeGroup.add(cat.root);
    return cat;
  });

  scene.add(wildlifeGroup);

  const curPos = new THREE.Vector3();
  const nextPos = new THREE.Vector3();

  function sampleButterflyPos(st, t, out) {
    const a = st.angle + t * st.angularSpeed;
    const r = Math.max(2.2, st.baseRadius + Math.sin(t * st.radialFreq + st.phase) * st.radialAmp);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const dip = Math.sin(t * 0.9 + st.phase * 1.7) * 0.45 + Math.cos(t * 2.1 + st.phase) * 0.14;
    const y = getGroundHeight(x, z) + Math.max(0.55, st.baseY + dip);
    out.set(x, y, z);
    return out;
  }

  return {
    wildlifeGroup,
    update(elapsed, delta) {
      // 1. Vol réaliste des papillons (alternance battements vifs + courts vols planés)
      for (const bf of butterflies) {
        const st = bf.state;
        sampleButterflyPos(st, elapsed, curPos);
        sampleButterflyPos(st, elapsed + 0.06, nextPos);

        // Rythme naturel : 70% battement, 30% court vol plané en V
        const cycle = Math.sin(elapsed * st.glideCycle * Math.PI * 2 + st.phase);
        const isGliding = cycle > 0.65;

        let wingAngle;
        if (isGliding) {
          wingAngle = 0.28 + Math.sin(elapsed * 3 + st.phase) * 0.05;
        } else {
          // Battement ample réaliste (-0.55 rad vers le bas à +1.15 rad vers le haut)
          wingAngle = 0.3 + Math.sin(elapsed * st.flapFreq + st.phase) * 0.85;
          // Légère poussée verticale à chaque coup d'aile
          curPos.y += Math.max(0, -Math.sin(elapsed * st.flapFreq + st.phase)) * 0.045;
        }

        bf.group.position.copy(curPos);
        bf.group.lookAt(nextPos);
        bf.rightWingPivot.rotation.z = wingAngle;
        bf.leftWingPivot.rotation.z = -wingAngle;
      }

      // 2. Respiration paisible, frémissement d'oreille et mouvement de queue des 3 chats
      for (const cat of sleepingCats) {
        const breath = Math.sin(elapsed * 1.45 + cat.phase);
        cat.bodyGroup.scale.set(
          1 + breath * 0.022,
          1 + breath * 0.042,
          1 + breath * 0.022
        );

        // Léger mouvement de la tête au rythme de la respiration
        cat.headGroup.position.y = 0.17 + breath * 0.007;

        // Petit frémissement d'oreille occasionnel en rêvant
        const earWave = Math.sin(elapsed * 0.55 + cat.phase * 1.9);
        const twitch = earWave > 0.94 ? Math.sin(elapsed * 32) * 0.18 : 0;
        cat.ears[0].rotation.z = 0.32 + twitch;
        cat.ears[1].rotation.z = -0.32 - twitch * 0.5;

        // Léger balancement paresseux de la queue
        cat.tailPivot.rotation.y = Math.sin(elapsed * 0.7 + cat.phase) * 0.045;
      }
    }
  };
}
