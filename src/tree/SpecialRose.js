import * as THREE from "three";

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Crée une géométrie 3D courbée pour un pétale de rose (en forme de coupe).
 */
function createRosePetalGeometry(width = 0.34, height = 0.48, cupDepth = 0.14) {
  const geo = new THREE.PlaneGeometry(width, height, 10, 12);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    // Normalisation sécurisée : v = 0 à la base du pétale, v = 1 au sommet
    const v = THREE.MathUtils.clamp((y + height / 2) / height, 0, 1);
    const u = THREE.MathUtils.clamp(x / (width / 2), -1, 1);

    // Forme arrondie en cœur/pétale (étroit à la base, large et arrondi en haut)
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.92);
    const shapedX = x * (0.28 + 0.85 * widthProfile);

    // Courbure en coupe vers l'intérieur + légère retombée délicate au bord supérieur
    const cup = (1 - u * u) * cupDepth * Math.sin(v * Math.PI);
    const tipT = Math.max(0, v - 0.65) / 0.35;
    const curlTip = tipT * tipT * -0.09;

    // Origine du pétale placée à sa base (y = 0) pour pivoter naturellement lors de l'éclosion
    pos.setXYZ(i, shapedX, y + height / 2, cup + curlTip);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Crée la Rose 3D enchantée au cœur de l'arbre.
 * - Fermée tant que moins de N feuilles ont été lues (non cliquable pour ouvrir le mot)
 * - S'ouvre majestueusement pétale par pétale dès que le seuil est atteint
 * - Devient interactive et lumineuse une fois ouverte
 */
export function createSpecialRose(scene) {
  const rosePosition = new THREE.Vector3(0, 5.25, 0.18);
  const rootGroup = new THREE.Group();
  rootGroup.position.copy(rosePosition);

  // Hitbox invisible généreuse pour faciliter le survol et le clic au centre de l'arbre
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 16, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.userData.isSpecialRose = true;
  rootGroup.add(hitMesh);

  // Cœur doré caché à l'intérieur de la rose (se révèle à l'ouverture)
  const coreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#fff1c1"),
    emissive: new THREE.Color("#ffd17a"),
    emissiveIntensity: 0.6,
    roughness: 0.2,
    metalness: 0.3
  });
  const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), coreMat);
  coreOrb.position.y = 0.18;
  rootGroup.add(coreOrb);

  // Lumière dédiée à la rose
  const roseLight = new THREE.PointLight("#ff4d7d", 1.8, 6.5, 1.8);
  roseLight.position.set(0, 0.25, 0);
  rootGroup.add(roseLight);

  // Calice (sépales dorés-émeraude sous la rose)
  const sepalGeo = createRosePetalGeometry(0.14, 0.34, 0.04);
  const sepalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#1f4037"),
    emissive: new THREE.Color("#1a382c"),
    emissiveIntensity: 0.35,
    roughness: 0.55,
    side: THREE.DoubleSide
  });

  const sepals = [];
  for (let i = 0; i < 5; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 5) * Math.PI * 2;
    const mesh = new THREE.Mesh(sepalGeo, sepalMat);
    mesh.rotation.x = 0.48;
    pivot.add(mesh);
    rootGroup.add(pivot);
    sepals.push(mesh);
  }

  // 3 couronnes concentriques de pétales de rose (21 pétales au total)
  const petalLayers = [
    { count: 5, radius: 0.055, width: 0.26, height: 0.38, closedTilt: 0.16, openTilt: 0.62, delay: 0.24, color: "#c9184a", emissive: "#8a0e32" },
    { count: 7, radius: 0.085, width: 0.34, height: 0.46, closedTilt: 0.22, openTilt: 1.02, delay: 0.12, color: "#e0245e", emissive: "#a81442" },
    { count: 9, radius: 0.115, width: 0.41, height: 0.52, closedTilt: 0.28, openTilt: 1.38, delay: 0.0,  color: "#ff4d7d", emissive: "#b81d4e" }
  ];

  const petals = [];
  const petalMaterials = [];

  petalLayers.forEach((layer, layerIdx) => {
    const geo = createRosePetalGeometry(layer.width, layer.height, 0.14 - layerIdx * 0.02);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(layer.color),
      emissive: new THREE.Color(layer.emissive),
      emissiveIntensity: 0.38,
      roughness: 0.32,
      metalness: 0.14,
      side: THREE.DoubleSide
    });
    petalMaterials.push(mat);

    for (let i = 0; i < layer.count; i++) {
      const angle = (i / layer.count) * Math.PI * 2 + layerIdx * 0.45;

      const holder = new THREE.Group();
      holder.rotation.y = angle;

      const pivot = new THREE.Group();
      pivot.position.set(0, 0.04, layer.radius);
      pivot.rotation.x = layer.closedTilt;

      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.isSpecialRose = true;
      pivot.add(mesh);
      holder.add(pivot);
      rootGroup.add(holder);

      petals.push({
        pivot,
        closedTilt: layer.closedTilt,
        openTilt: layer.openTilt,
        delay: layer.delay,
        phase: angle
      });
    }
  });

  // Anneau d'aura magique subtil autour de la rose (s'illumine quand la rose s'ouvre)
  const auraRingGeo = new THREE.TorusGeometry(0.62, 0.012, 12, 64);
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: "#ffd98e",
    transparent: true,
    opacity: 0.12
  });
  const auraRing = new THREE.Mesh(auraRingGeo, auraRingMat);
  auraRing.position.y = 0.22;
  rootGroup.add(auraRing);

  // Particules d'éclosion (déclenchées à l'ouverture de la rose)
  const burstCount = 64;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = [];
  for (let i = 0; i < burstCount; i++) burstVel.push(new THREE.Vector3());
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    color: "#ffd98e",
    size: 0.16,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.visible = false;
  rootGroup.add(burstPoints);

  scene.add(rootGroup);

  // États internes
  let unlocked = false;
  let bloomClock = 0;
  const bloomDuration = 2.5;
  let bloomProgress = 0;
  let hovered = false;
  let selected = false;
  let lockedShake = 0;
  let burstLife = 0;

  function triggerBurst() {
    burstLife = 1.8;
    burstPoints.visible = true;
    burstMat.opacity = 1;
    const arr = burstGeo.attributes.position.array;
    for (let i = 0; i < burstCount; i++) {
      arr[i * 3] = 0;
      arr[i * 3 + 1] = 0.22;
      arr[i * 3 + 2] = 0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.9 + Math.random() * 2.1;
      burstVel[i].set(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 0.5,
        Math.sin(phi) * Math.sin(theta) * speed
      );
    }
    burstGeo.attributes.position.needsUpdate = true;
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    bloomClock = 0;
    triggerBurst();
  }

  function pulseLocked() {
    lockedShake = 0.55;
  }

  function setHovered(isHovered) {
    hovered = isHovered;
  }

  function setSelected(isSelected) {
    selected = isSelected;
    if (isSelected) triggerBurst();
  }

  function getWorldPosition(target = new THREE.Vector3()) {
    return rootGroup.getWorldPosition(target);
  }

  function update(elapsed, delta) {
    // Progression de l'ouverture de la rose
    if (unlocked && bloomProgress < 1) {
      bloomClock += delta;
      bloomProgress = Math.min(1, bloomClock / bloomDuration);
    }

    // Animation de chaque pétale (éclosion étagée + respiration douce)
    for (const p of petals) {
      const localT = THREE.MathUtils.clamp((bloomProgress - p.delay) / (1 - p.delay), 0, 1);
      const eased = easeInOutCubic(localT);
      const breath = Math.sin(elapsed * 1.8 + p.phase) * (unlocked ? 0.035 : 0.012);
      p.pivot.rotation.x = THREE.MathUtils.lerp(p.closedTilt, p.openTilt, eased) + breath;
    }

    // Sépales qui s'écartent légèrement à l'ouverture
    const sepalTilt = THREE.MathUtils.lerp(0.48, 1.55, easeInOutCubic(bloomProgress));
    for (const s of sepals) {
      s.rotation.x = sepalTilt;
    }

    // Flottaison et rotation lente de la rose au cœur de l'arbre
    rootGroup.position.y = rosePosition.y + Math.sin(elapsed * 1.35) * 0.08;
    rootGroup.rotation.y = elapsed * (unlocked ? 0.32 : 0.14);

    // Léger frémissement si l'utilisateur clique avant déverrouillage
    if (lockedShake > 0) {
      lockedShake = Math.max(0, lockedShake - delta * 2.2);
      rootGroup.rotation.z = Math.sin(lockedShake * 28) * 0.14 * lockedShake;
    } else {
      rootGroup.rotation.z = THREE.MathUtils.lerp(rootGroup.rotation.z, 0, Math.min(1, delta * 8));
    }

    // Échelle selon survol / sélection / ouverture
    const baseScale = unlocked ? 1.15 : 0.92;
    const targetScale = selected
      ? 1.32
      : hovered && unlocked
        ? 1.28
        : baseScale;
    const nextScale = THREE.MathUtils.lerp(rootGroup.scale.x, targetScale, Math.min(1, delta * 6));
    rootGroup.scale.setScalar(nextScale);

    // Intensité lumineuse des pétales et du cœur doré
    const targetEmissive = selected
      ? 0.95
      : unlocked
        ? (hovered ? 0.85 : 0.62 + Math.sin(elapsed * 2.2) * 0.08)
        : 0.28 + Math.sin(elapsed * 1.5) * 0.05;

    for (const mat of petalMaterials) {
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, Math.min(1, delta * 5));
    }

    coreMat.emissiveIntensity = THREE.MathUtils.lerp(
      coreMat.emissiveIntensity,
      unlocked ? 2.2 + Math.sin(elapsed * 3) * 0.35 : 0.2,
      Math.min(1, delta * 4)
    );

    roseLight.intensity = THREE.MathUtils.lerp(
      roseLight.intensity,
      unlocked ? 5.2 + Math.sin(elapsed * 2.4) * 0.6 : 1.4,
      Math.min(1, delta * 4)
    );
    roseLight.color.set(unlocked ? "#ff6b98" : "#a8244b");

    // Anneau d'aura
    auraRing.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 0.9) * 0.25;
    auraRing.rotation.y = elapsed * 0.7;
    auraRingMat.opacity = THREE.MathUtils.lerp(
      auraRingMat.opacity,
      unlocked ? (hovered ? 0.68 : 0.42) : 0.08,
      Math.min(1, delta * 4)
    );

    // Particules d'éclosion
    if (burstLife > 0) {
      burstLife -= delta;
      if (burstLife <= 0) {
        burstPoints.visible = false;
      } else {
        const arr = burstGeo.attributes.position.array;
        for (let i = 0; i < burstCount; i++) {
          arr[i * 3] += burstVel[i].x * delta;
          arr[i * 3 + 1] += burstVel[i].y * delta;
          arr[i * 3 + 2] += burstVel[i].z * delta;
          burstVel[i].multiplyScalar(0.96);
        }
        burstGeo.attributes.position.needsUpdate = true;
        burstMat.opacity = Math.max(0, burstLife / 1.8);
      }
    }
  }

  return {
    rootGroup,
    hitMesh,
    unlock,
    pulseLocked,
    setHovered,
    setSelected,
    getWorldPosition,
    isUnlocked: () => unlocked,
    update
  };
}
