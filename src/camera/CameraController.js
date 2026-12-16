import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Contrôleur de caméra cinématographique :
 * - Orbite libre douce autour de l'arbre
 * - Zoom-in et rotation fluide vers la feuille cliquée (en contournant le tronc)
 * - Retour fluide vers la vue panoramique de l'arbre
 */
export function createCameraController(camera, domElement) {
  const defaultPos = new THREE.Vector3(0, 6.4, 15.2);
  const defaultTarget = new THREE.Vector3(0, 5.1, 0);

  camera.position.copy(defaultPos);

  const controls = new OrbitControls(camera, domElement);
  controls.target.copy(defaultTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 2.0;
  controls.maxDistance = 26;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;
  controls.update();

  let userAutoRotatePref = true;

  // État de transition animée
  let transition = null;
  let isFocusedOnLeaf = false;

  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  /**
   * Vole vers une feuille spécifique avec un mouvement de rotation + zoom-in élégant.
   */
  function focusOnLeaf(leaf, onComplete) {
    isFocusedOnLeaf = true;
    controls.autoRotate = false;

    const leafPos = leaf.anchor.position.clone();
    const outward = leaf.anchor.outward.clone();

    // Direction horizontale vers l'extérieur de la couronne
    const horizOut = new THREE.Vector3(outward.x, 0.14, outward.z);
    if (horizOut.lengthSq() < 0.001) horizOut.set(0, 0.14, 1);
    horizOut.normalize();

    // Distance de gros plan confortable
    const zoomDistance = window.innerWidth < 720 ? 3.2 : 2.55;
    const endPos = leafPos.clone().addScaledVector(horizOut, zoomDistance);
    endPos.y += 0.18;

    // Sur grand écran, décale légèrement la cible vers la droite pour laisser la feuille à gauche de la carte
    const rightVec = new THREE.Vector3().crossVectors(upVec, horizOut).normalize();
    const desktopOffset = window.innerWidth >= 720 ? 0.55 : 0;
    const endTarget = leafPos.clone().addScaledVector(rightVec, -desktopOffset);

    startTransition(endPos, endTarget, 1.35, true, onComplete);
  }

  /**
   * Vole vers la Rose Secrète au cœur de l'arbre avec un angle de gros plan majestueux.
   */
  function focusOnRose(roseWorldPos, onComplete) {
    isFocusedOnLeaf = true;
    controls.autoRotate = false;

    // Approche depuis l'angle horizontal actuel de la caméra pour un mouvement fluide
    const dir = new THREE.Vector3(
      camera.position.x - roseWorldPos.x,
      0,
      camera.position.z - roseWorldPos.z
    );
    if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
    dir.normalize();

    const zoomDistance = window.innerWidth < 720 ? 3.0 : 2.35;
    const endPos = roseWorldPos.clone().addScaledVector(dir, zoomDistance);
    endPos.y = roseWorldPos.y + 0.65;

    const rightVec = new THREE.Vector3().crossVectors(upVec, dir).normalize();
    const desktopOffset = window.innerWidth >= 720 ? 0.52 : 0;
    const endTarget = roseWorldPos.clone().addScaledVector(rightVec, -desktopOffset);
    endTarget.y += 0.16;

    startTransition(endPos, endTarget, 1.4, false, onComplete);
  }

  /**
   * Revient doucement à la vue globale de l'arbre.
   */
  function resetView(onComplete) {
    isFocusedOnLeaf = false;

    // Calcule une position de retour qui préserve l'angle actuel autour de l'arbre
    const currentAngle = Math.atan2(camera.position.x, camera.position.z);
    const radius = 15.2;
    const endPos = new THREE.Vector3(
      Math.sin(currentAngle) * radius,
      6.4,
      Math.cos(currentAngle) * radius
    );

    startTransition(endPos, defaultTarget.clone(), 1.25, false, () => {
      controls.autoRotate = userAutoRotatePref;
      if (onComplete) onComplete();
    });
  }

  function startTransition(endPos, endTarget, duration, arcAroundTree, onComplete) {
    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();

    // Point de contrôle intermédiaire pour contourner l'arbre en douceur lors d'une rotation
    const midPos = startPos.clone().lerp(endPos, 0.5);
    if (arcAroundTree) {
      const horizMid = new THREE.Vector3(midPos.x, 0, midPos.z);
      const minArcRadius = Math.max(6.8, endPos.length() * 0.85);
      if (horizMid.length() < minArcRadius) {
        if (horizMid.lengthSq() < 0.001) horizMid.set(0, 0, 1);
        horizMid.normalize().multiplyScalar(minArcRadius);
        midPos.x = horizMid.x;
        midPos.z = horizMid.z;
      }
      midPos.y = Math.max(midPos.y, 5.8);
    }

    transition = {
      startPos,
      midPos,
      endPos,
      startTarget,
      endTarget,
      elapsed: 0,
      duration,
      onComplete
    };
  }

  function setAutoRotate(enabled) {
    userAutoRotatePref = enabled;
    if (!isFocusedOnLeaf && !transition) {
      controls.autoRotate = enabled;
    }
  }

  function update(delta) {
    if (transition) {
      transition.elapsed += delta;
      const t = Math.min(1, transition.elapsed / transition.duration);
      const e = easeInOutCubic(t);

      // Courbe de Bézier quadratique pour une trajectoire orbitale fluide
      const oneMinusE = 1 - e;
      tmpPos
        .copy(transition.startPos)
        .multiplyScalar(oneMinusE * oneMinusE)
        .addScaledVector(transition.midPos, 2 * oneMinusE * e)
        .addScaledVector(transition.endPos, e * e);

      tmpTarget.lerpVectors(transition.startTarget, transition.endTarget, e);

      camera.position.copy(tmpPos);
      controls.target.copy(tmpTarget);

      if (t >= 1) {
        const doneCb = transition.onComplete;
        transition = null;
        if (doneCb) doneCb();
      }
    }

    controls.update();
  }

  // Si l'utilisateur interagit manuellement pendant une transition, on lui redonne la main
  controls.addEventListener("start", () => {
    if (transition) {
      transition = null;
    }
  });

  return {
    controls,
    focusOnLeaf,
    focusOnRose,
    resetView,
    setAutoRotate,
    update,
    isFocused: () => isFocusedOnLeaf
  };
}
