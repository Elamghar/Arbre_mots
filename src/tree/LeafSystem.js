import * as THREE from "three";

const LEAF_PALETTES = [
  { base: "#ff8fb8", tip: "#ffd7e8", vein: "#fff3c4", emissive: "#d94b86" },
  { base: "#f5b0cb", tip: "#fff0d6", vein: "#ffe9a8", emissive: "#c85a90" },
  { base: "#e888c4", tip: "#ffd8f0", vein: "#fff2cc", emissive: "#a6459a" },
  { base: "#f7a299", tip: "#ffe5cf", vein: "#fff5d6", emissive: "#d45d6a" },
  { base: "#f2c29b", tip: "#fff4d9", vein: "#ffffff", emissive: "#c9854c" }
];

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Crée une géométrie 3D sculptée de feuille romantique (forme organique bombée).
 */
function createSculptedLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.52);
  shape.bezierCurveTo(0.42, -0.34, 0.46, 0.18, 0, 0.58);
  shape.bezierCurveTo(-0.46, 0.18, -0.42, -0.34, 0, -0.52);

  const geo = new THREE.ShapeGeometry(shape, 20);
  const pos = geo.attributes.position;

  // Normalise les UVs sur [0..1] et ajoute une courbure 3D naturelle
  const uvs = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    const u = (x + 0.46) / 0.92;
    const v = (y + 0.52) / 1.1;
    uvs.push(u, v);

    // Courbure gracieuse en coupe et légère cambrure longitudinale
    const archX = -Math.abs(x) * 0.18;
    const archY = Math.sin(((y + 0.52) / 1.1) * Math.PI) * 0.09;
    pos.setZ(i, archX + archY);
  }

  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Génère une texture haute définition pour chaque feuille avec nervures dorées et le mot calligraphié.
 */
function createLeafTexture(word, palette) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  // Fond dégradé lumineux de la feuille
  const grad = ctx.createLinearGradient(0, 512, 0, 0);
  grad.addColorStop(0, palette.base);
  grad.addColorStop(0.65, palette.tip);
  grad.addColorStop(1, "#ffffff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Halo central doux
  const radial = ctx.createRadialGradient(256, 260, 20, 256, 260, 220);
  radial.addColorStop(0, "rgba(255, 255, 255, 0.42)");
  radial.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 512, 512);

  // Nervure centrale et nervures secondaires délicates
  ctx.strokeStyle = palette.vein;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 495);
  ctx.lineTo(256, 40);
  ctx.stroke();

  ctx.lineWidth = 2.2;
  for (let i = 1; i <= 5; i++) {
    const y = 440 - i * 68;
    const spread = 120 - i * 10;
    ctx.beginPath();
    ctx.moveTo(256, y);
    ctx.quadraticCurveTo(256 + spread * 0.5, y - 16, 256 + spread, y - 55);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(256, y);
    ctx.quadraticCurveTo(256 - spread * 0.5, y - 16, 256 - spread, y - 55);
    ctx.stroke();
  }

  // Calligraphie du mot au centre de la feuille
  ctx.globalAlpha = 0.96;
  const fontSize = word.length > 11 ? 42 : word.length > 8 ? 50 : 58;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Ombre douce pour la lisibilité
  ctx.shadowColor = "rgba(40, 8, 32, 0.55)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#2b0d24";
  ctx.fillText(word, 256, 272);

  // Reflet clair subtil
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 250, 252, 0.35)";
  ctx.fillText(word, 255, 270);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Crée un système de particules d'étincelles déclenché lors de la sélection d'une feuille.
 */
function createSelectionBurst(scene) {
  const count = 42;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i++) {
    velocities.push(new THREE.Vector3());
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: "#ffe4b5",
    size: 0.14,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const points = new THREE.Points(geo, mat);
  points.visible = false;
  scene.add(points);

  let life = 0;
  const duration = 1.25;

  return {
    trigger(origin) {
      life = duration;
      points.visible = true;
      mat.opacity = 1;
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        arr[i * 3] = origin.x;
        arr[i * 3 + 1] = origin.y;
        arr[i * 3 + 2] = origin.z;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 0.8 + Math.random() * 1.9;
        velocities[i].set(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 0.4,
          Math.sin(phi) * Math.sin(theta) * speed
        );
      }
      geo.attributes.position.needsUpdate = true;
    },
    update(delta) {
      if (life <= 0) return;
      life -= delta;
      if (life <= 0) {
        points.visible = false;
        return;
      }
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        arr[i * 3] += velocities[i].x * delta;
        arr[i * 3 + 1] += velocities[i].y * delta;
        arr[i * 3 + 2] += velocities[i].z * delta;
        velocities[i].multiplyScalar(0.96);
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = Math.max(0, life / duration);
    }
  };
}

/**
 * Gère l'ensemble des feuilles-mots 3D, leur envol initial en arbre, le vent,
 * le survol, la sélection et les étiquettes flottantes.
 */
export function createLeafSystem(scene, words, anchors, labelsContainer) {
  const leafGroup = new THREE.Group();
  const sharedGeo = createSculptedLeafGeometry();
  const leaves = [];
  const meshes = [];
  const burst = createSelectionBurst(scene);

  let hoveredIndex = -1;
  let selectedIndex = -1;
  let showLabels = false;

  // Variables temporaires réutilisées chaque frame
  const tmpVec = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const dummyObj = new THREE.Object3D();

  // État de l'animation d'envol / assemblage initial
  let introClock = 0;
  let introActive = true;

  words.forEach((wordObj, index) => {
    const anchor = anchors[index];
    const palette = LEAF_PALETTES[index % LEAF_PALETTES.length];
    const texture = createLeafTexture(wordObj.mot, palette);

    const material = new THREE.MeshStandardMaterial({
      map: texture,
      emissive: new THREE.Color(palette.emissive),
      emissiveIntensity: 0.14,
      roughness: 0.42,
      metalness: 0.06,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.97
    });

    const mesh = new THREE.Mesh(sharedGeo, material);
    const baseScale = 0.72 + (index % 4) * 0.065;

    // Position de départ dispersée dans l'espace 3D (spirale stellaire autour de l'arbre)
    const spiralAngle = (index / words.length) * Math.PI * 6 + Math.random() * 0.8;
    const spiralDist = 11 + Math.random() * 9;
    const startPos = new THREE.Vector3(
      Math.cos(spiralAngle) * spiralDist,
      1.2 + Math.random() * 11,
      Math.sin(spiralAngle) * spiralDist
    );

    // Orientation naturelle au repos sur l'arbre (tournée vers l'extérieur)
    const restObj = new THREE.Object3D();
    restObj.position.copy(anchor.position);
    restObj.lookAt(anchor.position.clone().add(anchor.outward));
    restObj.rotateX(anchor.tilt * 0.65);
    restObj.rotateZ((Math.random() - 0.5) * 0.45);
    const restQuat = restObj.quaternion.clone();

    mesh.position.copy(startPos);
    mesh.scale.setScalar(0.01);
    mesh.userData.leafIndex = index;

    leafGroup.add(mesh);
    meshes.push(mesh);

    // Étiquette 2D optionnelle
    const labelEl = document.createElement("div");
    labelEl.className = "leaf-label";
    labelEl.textContent = wordObj.mot;
    labelsContainer.appendChild(labelEl);

    leaves.push({
      index,
      word: wordObj,
      mesh,
      material,
      anchor,
      baseScale,
      startPos,
      restQuat,
      phase: Math.random() * Math.PI * 2,
      swaySpeed: 0.9 + Math.random() * 0.7,
      introDelay: (index / words.length) * 1.15,
      introDuration: 2.1 + Math.random() * 0.75,
      currentScale: 0.01,
      labelEl
    });
  });

  scene.add(leafGroup);

  function replayFormation() {
    introClock = 0;
    introActive = true;
    selectedIndex = -1;
    hoveredIndex = -1;

    leaves.forEach((leaf, idx) => {
      const a = (idx / leaves.length) * Math.PI * 6 + Math.random() * 0.9;
      const d = 11 + Math.random() * 9;
      leaf.startPos.set(Math.cos(a) * d, 1.0 + Math.random() * 11, Math.sin(a) * d);
      leaf.mesh.position.copy(leaf.startPos);
      leaf.currentScale = 0.05;
      leaf.mesh.scale.setScalar(0.05);
    });
  }

  function setHovered(index) {
    hoveredIndex = index;
  }

  function setSelected(index) {
    selectedIndex = index;
    if (index >= 0 && leaves[index]) {
      burst.trigger(leaves[index].mesh.position);
    }
  }

  function setLabelsVisible(visible) {
    showLabels = visible;
    labelsContainer.classList.toggle("visible", visible);
  }

  function getLeaf(index) {
    return leaves[index] || null;
  }

  function update(elapsed, delta, camera) {
    burst.update(delta);

    if (introActive) {
      introClock += delta;
      let allDone = true;

      for (const leaf of leaves) {
        const localT = (introClock - leaf.introDelay) / leaf.introDuration;
        if (localT < 1) allDone = false;

        const clamped = THREE.MathUtils.clamp(localT, 0, 1);
        const eased = easeInOutCubic(clamped);

        // Trajectoire en arc spiralé gracieux vers la branche
        const swirl = (1 - eased) * 2.2;
        const angle = leaf.phase + swirl;
        tmpVec.lerpVectors(leaf.startPos, leaf.anchor.position, eased);
        tmpVec.x += Math.cos(angle) * (1 - eased) * 1.6;
        tmpVec.z += Math.sin(angle) * (1 - eased) * 1.6;
        tmpVec.y += Math.sin(clamped * Math.PI) * 1.15;

        leaf.mesh.position.copy(tmpVec);

        // Déploiement de la taille et rotation douce
        const scaleVal = THREE.MathUtils.lerp(0.08, leaf.baseScale, easeOutCubic(clamped));
        leaf.currentScale = scaleVal;
        leaf.mesh.scale.setScalar(scaleVal);

        leaf.mesh.quaternion.slerp(leaf.restQuat, Math.min(1, delta * 3.5 + eased * 0.15));
        leaf.mesh.rotateY((1 - eased) * delta * 3.2);
      }

      if (allDone) {
        introActive = false;
      }
    } else {
      // État vivant sur l'arbre : brise douce, survol, et focus sur la feuille cliquée
      for (const leaf of leaves) {
        const isSelected = leaf.index === selectedIndex;
        const isHovered = leaf.index === hoveredIndex;
        const anySelected = selectedIndex !== -1;

        // Légère flottaison dans la brise
        const breezeStrength = isSelected ? 0.025 : 0.06;
        const bx = Math.sin(elapsed * leaf.swaySpeed + leaf.phase) * breezeStrength;
        const by = Math.cos(elapsed * leaf.swaySpeed * 0.8 + leaf.phase) * breezeStrength;
        const bz = Math.sin(elapsed * leaf.swaySpeed * 0.6 + leaf.phase * 1.3) * breezeStrength;

        leaf.mesh.position.set(
          leaf.anchor.position.x + bx,
          leaf.anchor.position.y + by,
          leaf.anchor.position.z + bz
        );

        // Orientation : si sélectionnée, la feuille se tourne doucement face à la caméra
        if (isSelected) {
          dummyObj.position.copy(leaf.mesh.position);
          dummyObj.lookAt(camera.position);
          tmpQuat.copy(dummyObj.quaternion);
          leaf.mesh.quaternion.slerp(tmpQuat, Math.min(1, delta * 5.2));
        } else {
          leaf.mesh.quaternion.slerp(leaf.restQuat, Math.min(1, delta * 3.5));
          // Frémissement subtil dans le vent
          leaf.mesh.rotation.z += Math.sin(elapsed * leaf.swaySpeed + leaf.phase) * 0.0025;
        }

        // Échelle cible
        const targetScale = isSelected
          ? leaf.baseScale * 1.48
          : isHovered
            ? leaf.baseScale * 1.28
            : leaf.baseScale;

        leaf.currentScale = THREE.MathUtils.lerp(leaf.currentScale, targetScale, Math.min(1, delta * 7));
        leaf.mesh.scale.setScalar(leaf.currentScale);

        // Intensité lumineuse et opacité adaptées au plein jour ensoleillé
        const pulse = 0.04 * Math.sin(elapsed * 2.1 + leaf.phase);
        const targetEmissive = isSelected
          ? 0.52 + pulse
          : isHovered
            ? 0.42
            : anySelected
              ? 0.06
              : 0.14 + pulse;

        leaf.material.emissiveIntensity = THREE.MathUtils.lerp(
          leaf.material.emissiveIntensity,
          targetEmissive,
          Math.min(1, delta * 6)
        );

        const targetOpacity = anySelected && !isSelected ? 0.58 : 0.97;
        leaf.material.opacity = THREE.MathUtils.lerp(
          leaf.material.opacity,
          targetOpacity,
          Math.min(1, delta * 5)
        );
      }
    }

    // Projection 2D des étiquettes si activées
    if (showLabels) {
      const width = window.innerWidth;
      const height = window.innerHeight;

      for (const leaf of leaves) {
        tmpVec.copy(leaf.mesh.position);
        tmpVec.y += 0.36;
        tmpVec.project(camera);

        const inFront = tmpVec.z < 1 && tmpVec.z > -1;
        if (!inFront) {
          leaf.labelEl.style.opacity = "0";
          continue;
        }

        const x = (tmpVec.x * 0.5 + 0.5) * width;
        const y = (-tmpVec.y * 0.5 + 0.5) * height;
        const dist = camera.position.distanceTo(leaf.mesh.position);
        const alpha = THREE.MathUtils.clamp(1.35 - dist / 19, 0.22, 0.95);

        leaf.labelEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -120%)`;
        leaf.labelEl.style.opacity = leaf.index === selectedIndex ? "0" : alpha.toFixed(2);
        leaf.labelEl.classList.toggle("active", leaf.index === hoveredIndex);
      }
    }
  }

  return {
    leaves,
    meshes,
    update,
    replayFormation,
    setHovered,
    setSelected,
    setLabelsVisible,
    getLeaf,
    isIntroActive: () => introActive
  };
}
