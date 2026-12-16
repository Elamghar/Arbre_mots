import * as THREE from "three";

/**
 * Générateur pseudo-aléatoire déterministe pour une silhouette d'arbre toujours harmonieuse.
 */
function createSeededRandom(seed = 4217) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Crée une géométrie tubulaire effilée le long d'une courbe 3D.
 */
function createTaperedTubeGeometry(curve, tubularSegments, radiusStart, radiusEnd, radialSegments = 10) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);

    // Effilement organique doux
    const radius = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.85));
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      // Légère ondulation d'écorce sur les gros troncs
      const barkRipple = radius > 0.14 ? 1 + 0.045 * Math.sin(v * 5 + t * 14) : 1;

      N.x = cos * normal.x + sin * binormal.x;
      N.y = cos * normal.y + sin * binormal.y;
      N.z = cos * normal.z + sin * binormal.z;
      N.normalize();

      vertex.x = P.x + radius * barkRipple * N.x;
      vertex.y = P.y + radius * barkRipple * N.y;
      vertex.z = P.z + radius * barkRipple * N.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * Construit l'arbre féerique 3D, son socle lunaire et calcule les points d'ancrage des feuilles-mots.
 */
export function buildEnchantedTree(wordCount) {
  const rand = createSeededRandom(202607);
  const treeGroup = new THREE.Group();

  // Matériau d'écorce sombre veloutée avec reflets chauds rose-or
  const barkMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#26192b"),
    roughness: 0.78,
    metalness: 0.14,
    emissive: new THREE.Color("#240d22"),
    emissiveIntensity: 0.25
  });

  // Matériau des racines lumineuses / cœur de l'arbre
  const veinMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#5a324d"),
    roughness: 0.5,
    metalness: 0.25,
    emissive: new THREE.Color("#c86b98"),
    emissiveIntensity: 0.45
  });

  // 1. Tronc principal sculptural légèrement torsadé
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, 0),
    new THREE.Vector3(0.12, 1.1, 0.08),
    new THREE.Vector3(-0.14, 2.35, -0.06),
    new THREE.Vector3(0.08, 3.5, 0.05),
    new THREE.Vector3(0, 4.35, 0)
  ]);

  const trunkGeo = createTaperedTubeGeometry(trunkCurve, 28, 0.52, 0.22, 14);
  const trunkMesh = new THREE.Mesh(trunkGeo, barkMaterial);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  treeGroup.add(trunkMesh);

  // 2. Racines organiques qui s'ancrent sur le socle
  const rootCount = 6;
  for (let i = 0; i < rootCount; i++) {
    const angle = (i / rootCount) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const len = 1.6 + rand() * 0.9;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 0.28, 0.55, Math.sin(angle) * 0.28),
      new THREE.Vector3(Math.cos(angle) * (len * 0.48), 0.18, Math.sin(angle) * (len * 0.48)),
      new THREE.Vector3(Math.cos(angle + 0.15) * len, -0.05, Math.sin(angle + 0.15) * len)
    ]);
    const rootGeo = createTaperedTubeGeometry(rootCurve, 12, 0.22, 0.04, 8);
    const rootMesh = new THREE.Mesh(rootGeo, barkMaterial);
    treeGroup.add(rootMesh);
  }

  // Filaments bioluminescents enroulés autour du tronc
  for (let i = 0; i < 2; i++) {
    const spiralPts = [];
    const offset = i * Math.PI;
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const base = trunkCurve.getPointAt(t);
      const r = THREE.MathUtils.lerp(0.52, 0.23, t) + 0.025;
      const a = t * Math.PI * 2.6 + offset;
      spiralPts.push(new THREE.Vector3(base.x + Math.cos(a) * r, base.y, base.z + Math.sin(a) * r));
    }
    const veinCurve = new THREE.CatmullRomCurve3(spiralPts);
    const veinGeo = createTaperedTubeGeometry(veinCurve, 26, 0.028, 0.01, 6);
    treeGroup.add(new THREE.Mesh(veinGeo, veinMaterial));
  }

  // 3. Branches principales, secondaires et rameaux de la couronne
  const candidateAnchors = [];
  const mainBranchCount = 7;

  for (let i = 0; i < mainBranchCount; i++) {
    const azimuth = (i / mainBranchCount) * Math.PI * 2 + (rand() - 0.5) * 0.28;
    const startT = 0.66 + (i % 3) * 0.11;
    const startPos = trunkCurve.getPointAt(Math.min(0.98, startT));

    const spread = 2.6 + rand() * 1.15;
    const heightGain = 1.9 + rand() * 1.35;

    const midPos = new THREE.Vector3(
      startPos.x + Math.cos(azimuth) * spread * 0.52,
      startPos.y + heightGain * 0.64,
      startPos.z + Math.sin(azimuth) * spread * 0.52
    );
    const endPos = new THREE.Vector3(
      startPos.x + Math.cos(azimuth + (rand() - 0.5) * 0.25) * spread,
      startPos.y + heightGain,
      startPos.z + Math.sin(azimuth + (rand() - 0.5) * 0.25) * spread
    );

    const branchCurve = new THREE.CatmullRomCurve3([startPos, midPos, endPos]);
    const branchGeo = createTaperedTubeGeometry(branchCurve, 16, 0.17, 0.065, 8);
    treeGroup.add(new THREE.Mesh(branchGeo, barkMaterial));

    // Sous-branches rayonnantes
    const subCount = 3;
    for (let j = 0; j < subCount; j++) {
      const subT = 0.45 + (j / (subCount - 1)) * 0.52;
      const subStart = branchCurve.getPointAt(subT);
      const subAngle = azimuth + (j - 1) * 0.68 + (rand() - 0.5) * 0.25;
      const subSpread = 1.35 + rand() * 0.85;
      const subHeight = 0.85 + rand() * 1.15;

      const subMid = new THREE.Vector3(
        subStart.x + Math.cos(subAngle) * subSpread * 0.55,
        subStart.y + subHeight * 0.68,
        subStart.z + Math.sin(subAngle) * subSpread * 0.55
      );
      const subEnd = new THREE.Vector3(
        subStart.x + Math.cos(subAngle) * subSpread,
        subStart.y + subHeight - 0.15 * rand(),
        subStart.z + Math.sin(subAngle) * subSpread
      );

      const subCurve = new THREE.CatmullRomCurve3([subStart, subMid, subEnd]);
      const subGeo = createTaperedTubeGeometry(subCurve, 12, 0.075, 0.022, 6);
      treeGroup.add(new THREE.Mesh(subGeo, barkMaterial));

      // Points d'ancrage le long des extrémités des sous-branches
      for (const tipT of [0.65, 0.88, 1.0]) {
        const pt = subCurve.getPointAt(tipT);
        const tangent = subCurve.getTangentAt(tipT).normalize();
        candidateAnchors.push({
          position: pt.clone(),
          direction: tangent.clone()
        });
      }

      // Petits rameaux délicats
      for (let k = 0; k < 2; k++) {
        const twigStart = subCurve.getPointAt(0.55 + k * 0.35);
        const twigAngle = subAngle + (k === 0 ? -0.55 : 0.55) + (rand() - 0.5) * 0.25;
        const twigLen = 0.72 + rand() * 0.45;
        const twigEnd = new THREE.Vector3(
          twigStart.x + Math.cos(twigAngle) * twigLen,
          twigStart.y + 0.32 + rand() * 0.55,
          twigStart.z + Math.sin(twigAngle) * twigLen
        );
        const twigCurve = new THREE.CatmullRomCurve3([
          twigStart,
          twigStart.clone().lerp(twigEnd, 0.5).add(new THREE.Vector3(0, 0.16, 0)),
          twigEnd
        ]);
        const twigGeo = createTaperedTubeGeometry(twigCurve, 8, 0.028, 0.01, 5);
        treeGroup.add(new THREE.Mesh(twigGeo, barkMaterial));

        candidateAnchors.push({
          position: twigEnd.clone(),
          direction: twigEnd.clone().sub(twigStart).normalize()
        });
      }
    }
  }

  // Branche sommitale centrale pour arrondir la couronne
  const crownTopStart = trunkCurve.getPointAt(0.98);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const end = new THREE.Vector3(
      Math.cos(a) * (1.2 + rand() * 0.6),
      crownTopStart.y + 2.1 + rand() * 0.85,
      Math.sin(a) * (1.2 + rand() * 0.6)
    );
    const mid = crownTopStart.clone().lerp(end, 0.55).add(new THREE.Vector3(Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3));
    const curve = new THREE.CatmullRomCurve3([crownTopStart, mid, end]);
    treeGroup.add(new THREE.Mesh(createTaperedTubeGeometry(curve, 12, 0.095, 0.02, 6), barkMaterial));

    candidateAnchors.push({ position: end.clone(), direction: end.clone().sub(crownTopStart).normalize() });
    candidateAnchors.push({ position: curve.getPointAt(0.72), direction: curve.getTangentAt(0.72).normalize() });
  }

  // 4. Sélection et espacement harmonieux des points d'ancrage pour les N mots romantiques
  const leafAnchors = generateWellSpacedAnchors(wordCount, candidateAnchors, rand);

  // 5. Socle / miroir d'eau lunaire au pied de l'arbre
  const sanctuary = createSanctuaryBase();
  treeGroup.add(sanctuary);

  return { treeGroup, leafAnchors, sanctuary };
}

/**
 * Sélectionne N positions de feuilles bien espacées autour de la couronne
 * (mélange des extrémités de branches et d'une distribution Fibonacci douce).
 */
function generateWellSpacedAnchors(count, branchPoints, rand) {
  const anchors = [];
  const center = new THREE.Vector3(0, 6.2, 0);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    // Distribution sphéroïdale dorée autour de la canopée pour garantir une lisibilité parfaite
    const t = (i + 0.5) / count;
    const yNorm = 1 - 1.72 * t; // privilégie le haut et les flancs de la couronne
    const radiusAtY = Math.sqrt(Math.max(0.08, 1 - yNorm * yNorm * 0.72));
    const theta = i * goldenAngle + (rand() - 0.5) * 0.16;

    const canopyRadiusX = 3.85 + (rand() - 0.5) * 0.65;
    const canopyRadiusY = 2.45 + (rand() - 0.5) * 0.35;

    const idealPos = new THREE.Vector3(
      Math.cos(theta) * radiusAtY * canopyRadiusX,
      center.y + yNorm * canopyRadiusY,
      Math.sin(theta) * radiusAtY * canopyRadiusX
    );

    // Attire légèrement la position vers le bout de branche le plus proche pour un ancrage naturel
    let nearest = branchPoints[0];
    let minDist = Infinity;
    for (const bp of branchPoints) {
      const d = bp.position.distanceToSquared(idealPos);
      if (d < minDist) {
        minDist = d;
        nearest = bp;
      }
    }

    const finalPos = idealPos.clone().lerp(nearest.position, 0.34);
    const outward = finalPos.clone().sub(new THREE.Vector3(0, 5.4, 0)).normalize();

    anchors.push({
      position: finalPos,
      outward,
      rotationY: Math.atan2(outward.x, outward.z),
      tilt: (rand() - 0.5) * 0.45
    });
  }

  return anchors;
}

/**
 * Crée le bassin lunaire / socle mystique au pied de l'arbre.
 */
function createSanctuaryBase() {
  const group = new THREE.Group();

  // Disque d'eau sombre réfléchissant
  const pondGeo = new THREE.CircleGeometry(6.2, 64);
  const pondMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#100a1d"),
    roughness: 0.18,
    metalness: 0.78,
    emissive: new THREE.Color("#1f0e2c"),
    emissiveIntensity: 0.3
  });
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.y = -0.04;
  pond.receiveShadow = true;
  group.add(pond);

  // Anneaux lumineux concentriques délicats
  const ringRadii = [2.2, 4.1, 6.15];
  const rings = [];
  ringRadii.forEach((r, idx) => {
    const ringGeo = new THREE.RingGeometry(r - 0.025, r + 0.025, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: idx === 0 ? "#f5d79b" : "#f2a6c7",
      transparent: true,
      opacity: idx === 0 ? 0.45 : 0.22,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.02 + idx * 0.002;
    group.add(ring);
    rings.push(ring);
  });

  // Tertre de mousse sombre au pied des racines
  const moundGeo = new THREE.CylinderGeometry(1.45, 2.35, 0.28, 32);
  const moundMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#181022"),
    roughness: 0.9,
    metalness: 0.05
  });
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.position.y = -0.06;
  group.add(mound);

  group.userData.rings = rings;
  return group;
}
