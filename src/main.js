import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { ROMANTIC_WORDS } from "./data/romanticWords.js";
import { MOT_SPECIAL } from "./data/motSpecial.js";
import { buildEnchantedTree } from "./tree/TreeBuilder.js";
import { createLeafSystem } from "./tree/LeafSystem.js";
import { createSpecialRose } from "./tree/SpecialRose.js";
import { createAtmosphere } from "./effects/Atmosphere.js";
import { createCameraController } from "./camera/CameraController.js";
import { createUIManager } from "./ui/UIManager.js";

// 1. Initialisation de la scène et du moteur de rendu
const container = document.getElementById("canvas-container");
const labelsLayer = document.getElementById("labels-layer");

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2("#120921", 0.018);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  160
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

// 2. Post-traitement lumineux (Bloom féerique)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.52, // intensité du halo lumineux
  0.65, // rayon doux
  0.38  // seuil de luminance
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// 3. Éclairage cinématographique nocturne et romantique
const hemiLight = new THREE.HemisphereLight("#ffd8ee", "#1a0d2e", 0.9);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight("#ffe9d6", 1.35);
moonLight.position.set(-12, 18, -16);
scene.add(moonLight);

const roseRimLight = new THREE.DirectionalLight("#ff8ab8", 1.05);
roseRimLight.position.set(14, 10, 12);
scene.add(roseRimLight);

// Cœur lumineux au centre de la canopée
const heartLight = new THREE.PointLight("#ff9bc4", 5.5, 16, 1.5);
heartLight.position.set(0, 5.6, 0);
scene.add(heartLight);

// Lueur chaude douce au pied de l'arbre
const baseLight = new THREE.PointLight("#f5d79b", 2.4, 12, 1.6);
baseLight.position.set(0, 0.8, 0);
scene.add(baseLight);

// 4. Construction de l'atmosphère, de l'arbre 3D et des feuilles-mots
const atmosphere = createAtmosphere(scene);
const { treeGroup, leafAnchors, sanctuary } = buildEnchantedTree(ROMANTIC_WORDS.length);
scene.add(treeGroup);

const leafSystem = createLeafSystem(scene, ROMANTIC_WORDS, leafAnchors, labelsLayer);
const specialRose = createSpecialRose(scene);
const cameraController = createCameraController(camera, renderer.domElement);

// 5. Interface utilisateur, suivi des feuilles lues et Rose Secrète
const requiredLeaves = Math.max(1, Number(MOT_SPECIAL.feuillesRequises) || 4);
const readLeaves = new Set();
let selectedIndex = -1;
let specialSelected = false;

function selectLeaf(index) {
  const leaf = leafSystem.getLeaf(index);
  if (!leaf) return;

  selectedIndex = index;
  specialSelected = false;
  specialRose.setSelected(false);
  leafSystem.setSelected(index);
  ui.showWordCard(index);
  cameraController.focusOnLeaf(leaf);

  // Enregistre la feuille comme lue et vérifie si la Rose Secrète doit s'ouvrir
  if (!readLeaves.has(index)) {
    readLeaves.add(index);
    const unlockedNow = readLeaves.size >= requiredLeaves;
    ui.updateRoseProgress(readLeaves.size, unlockedNow);

    if (unlockedNow && !specialRose.isUnlocked()) {
      specialRose.unlock();
      ui.showRoseUnlockedToast();
    }
  }
}

function selectSpecialRose() {
  if (!specialRose.isUnlocked()) {
    specialRose.pulseLocked();
    ui.pulseRosePill();
    return;
  }

  selectedIndex = -1;
  specialSelected = true;
  leafSystem.setSelected(-1);
  specialRose.setSelected(true);
  ui.showSpecialCard();
  cameraController.focusOnRose(specialRose.getWorldPosition());
}

function closeSelection() {
  selectedIndex = -1;
  specialSelected = false;
  leafSystem.setSelected(-1);
  specialRose.setSelected(false);
  ui.hideWordCard();
  cameraController.resetView();
}

const ui = createUIManager(ROMANTIC_WORDS, MOT_SPECIAL, {
  onSelectWord: (idx) => selectLeaf(idx),
  onSelectSpecial: () => selectSpecialRose(),
  onCloseWord: () => closeSelection(),
  onReplay: () => {
    selectedIndex = -1;
    specialSelected = false;
    specialRose.setSelected(false);
    leafSystem.replayFormation();
    cameraController.resetView();
  },
  onToggleLabels: (visible) => leafSystem.setLabelsVisible(visible),
  onToggleOrbit: (enabled) => cameraController.setAutoRotate(enabled)
});

// 6. Raycasting précis pour le survol et le clic sur les feuilles et la Rose Secrète
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const interactiveObjects = [specialRose.hitMesh, ...leafSystem.meshes];
let pointerDownPos = { x: 0, y: 0 };
let hoveredLeafIdx = -1;
let hoveredRose = false;

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener("pointermove", (event) => {
  if (leafSystem.isIntroActive()) return;

  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactiveObjects, false);

  if (hits.length > 0) {
    const hitObj = hits[0].object;

    if (hitObj.userData.isSpecialRose) {
      if (hoveredLeafIdx !== -1) {
        hoveredLeafIdx = -1;
        leafSystem.setHovered(-1);
      }
      hoveredRose = true;
      specialRose.setHovered(true);

      if (specialRose.isUnlocked()) {
        renderer.domElement.style.cursor = "pointer";
        if (!specialSelected) {
          ui.showHoverTooltip("🌹 Rose Ouverte", event.clientX, event.clientY, "Cliquer pour révéler le mot spécial");
        } else {
          ui.showHoverTooltip(null);
        }
      } else {
        renderer.domElement.style.cursor = "not-allowed";
        const remaining = Math.max(0, requiredLeaves - readLeaves.size);
        ui.showHoverTooltip(
          "🌹 Rose Secrète",
          event.clientX,
          event.clientY,
          `Lisez encore ${remaining} feuille${remaining > 1 ? "s" : ""} (${readLeaves.size}/${requiredLeaves})`
        );
      }
      return;
    }

    // Survol d'une feuille normale
    if (hoveredRose) {
      hoveredRose = false;
      specialRose.setHovered(false);
    }

    const idx = hitObj.userData.leafIndex;
    hoveredLeafIdx = idx;
    leafSystem.setHovered(idx);
    renderer.domElement.style.cursor = "pointer";

    if (idx !== selectedIndex) {
      ui.showHoverTooltip(ROMANTIC_WORDS[idx], event.clientX, event.clientY);
    } else {
      ui.showHoverTooltip(null);
    }
  } else {
    if (hoveredLeafIdx !== -1 || hoveredRose) {
      hoveredLeafIdx = -1;
      hoveredRose = false;
      leafSystem.setHovered(-1);
      specialRose.setHovered(false);
      renderer.domElement.style.cursor = "grab";
      ui.showHoverTooltip(null);
    }
  }
});

renderer.domElement.addEventListener("pointerdown", (event) => {
  pointerDownPos = { x: event.clientX, y: event.clientY };
});

renderer.domElement.addEventListener("pointerup", (event) => {
  if (leafSystem.isIntroActive()) return;

  // Ignorer si l'utilisateur faisait un glisser-déposer pour tourner la caméra
  const dx = event.clientX - pointerDownPos.x;
  const dy = event.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 6) return;

  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactiveObjects, false);

  if (hits.length > 0) {
    const hitObj = hits[0].object;
    if (hitObj.userData.isSpecialRose) {
      selectSpecialRose();
    } else {
      selectLeaf(hitObj.userData.leafIndex);
    }
  } else if (selectedIndex !== -1 || specialSelected) {
    // Cliquer dans le vide revient doucement à l'arbre
    closeSelection();
  }
});

// 7. Redimensionnement fluide
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
});

// 8. Boucle d'animation principale
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Respiration subtile de la lumière du cœur de l'arbre et des anneaux lunaires
  heartLight.intensity = 5.2 + Math.sin(elapsed * 1.4) * 0.7;
  if (sanctuary.userData.rings) {
    sanctuary.userData.rings.forEach((ring, idx) => {
      const s = 1 + Math.sin(elapsed * 1.1 - idx * 0.9) * 0.015;
      ring.scale.setScalar(s);
    });
  }

  atmosphere.update(elapsed, delta, camera);
  leafSystem.update(elapsed, delta, camera);
  specialRose.update(elapsed, delta);
  cameraController.update(delta);

  composer.render();
}

animate();
