import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { getGroundHeight } from "../effects/Garden.js";

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Contrôleur de caméra double mode :
 * 1. Mode Orbite : vue panoramique fluide autour de l'arbre et du jardin
 * 2. Mode Promenade : caméra à hauteur d'yeux dans le jardin fleuri
 *    (déplacement ZQSD / WASD / Flèches avec balancement de pas naturel + regard à la souris)
 * + Zoom-in & rotation cinématographique vers la feuille ou la Rose Secrète cliquée.
 */
export function createCameraController(camera, domElement, onWalkModeChange) {
  const defaultPos = new THREE.Vector3(0, 5.8, 15.8);
  const defaultTarget = new THREE.Vector3(0, 4.6, 0);

  camera.position.copy(defaultPos);

  const controls = new OrbitControls(camera, domElement);
  controls.target.copy(defaultTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 2.0;
  controls.maxDistance = 28;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.45;
  controls.update();

  let userAutoRotatePref = true;
  let walkMode = false;
  let isFocusedOnTarget = false;
  let transition = null;

  // État du mode Promenade (hauteur d'yeux + regard libre + balancement de pas)
  const EYE_HEIGHT = 1.72;
  const WALK_SPEED = 4.6;
  const walkPos = new THREE.Vector3(0.4, EYE_HEIGHT, 12.2);
  let walkYaw = 0; // 0 = regarde vers -Z (l'arbre)
  let walkPitch = 0.16; // légèrement vers le haut pour admirer l'arbre et les fleurs
  let walkBobPhase = 0;
  let isDraggingLook = false;
  let lastPointer = { x: 0, y: 0 };

  const keys = { forward: false, backward: false, left: false, right: false };

  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const moveVec = new THREE.Vector3();

  function getWalkLookTarget(pos, yaw, pitch, out = new THREE.Vector3()) {
    const cosPitch = Math.cos(pitch);
    out.set(
      pos.x - Math.sin(yaw) * cosPitch * 4,
      pos.y + Math.sin(pitch) * 4,
      pos.z - Math.cos(yaw) * cosPitch * 4
    );
    return out;
  }

  /**
   * Active ou désactive le mode Promenade dans le jardin fleuri.
   */
  function setWalkMode(enabled) {
    if (walkMode === enabled) return;
    walkMode = enabled;
    isFocusedOnTarget = false;

    if (walkMode) {
      controls.enabled = false;
      controls.autoRotate = false;

      // Place le promeneur sur l'allée face à l'arbre (ou à sa position horizontale actuelle si proche)
      const angle = Math.atan2(camera.position.x, camera.position.z);
      const dist = THREE.MathUtils.clamp(Math.hypot(camera.position.x, camera.position.z), 6.2, 13.5);
      const startX = Math.sin(angle) * dist;
      const startZ = Math.cos(angle) * dist;
      const startY = getGroundHeight(startX, startZ) + EYE_HEIGHT;

      walkPos.set(startX, startY, startZ);
      walkYaw = angle;
      walkPitch = 0.16;

      const lookAt = getWalkLookTarget(walkPos, walkYaw, walkPitch, new THREE.Vector3());
      startTransition(walkPos.clone(), lookAt, 1.15, false);
    } else {
      controls.enabled = true;
      resetView();
    }

    if (onWalkModeChange) onWalkModeChange(walkMode);
  }

  // Regard libre par glisser-déposer en mode Promenade
  domElement.addEventListener("pointerdown", (e) => {
    if (!walkMode || isFocusedOnTarget) return;
    isDraggingLook = true;
    lastPointer = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDraggingLook || !walkMode || isFocusedOnTarget || transition) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };

    walkYaw -= dx * 0.0042;
    walkPitch = THREE.MathUtils.clamp(walkPitch - dy * 0.0035, -0.45, 0.82);
  });

  window.addEventListener("pointerup", () => {
    isDraggingLook = false;
  });

  // Clavier ZQSD (AZERTY) + WASD (QWERTY) + Flèches pour marcher dans le jardin
  function handleKey(e, isDown) {
    const active = document.activeElement;
    if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;

    const code = e.code;
    let matched = false;

    if (code === "KeyW" || code === "ArrowUp") {
      keys.forward = isDown;
      matched = true;
    } else if (code === "KeyS" || code === "ArrowDown") {
      keys.backward = isDown;
      matched = true;
    } else if (code === "KeyA" || (code === "ArrowLeft" && !isFocusedOnTarget)) {
      keys.left = isDown;
      matched = true;
    } else if (code === "KeyD" || (code === "ArrowRight" && !isFocusedOnTarget)) {
      keys.right = isDown;
      matched = true;
    }

    // Active automatiquement le mode Promenade si l'utilisateur appuie sur une touche de marche
    if (isDown && matched && !walkMode && !isFocusedOnTarget) {
      setWalkMode(true);
    }
  }

  window.addEventListener("keydown", (e) => handleKey(e, true));
  window.addEventListener("keyup", (e) => handleKey(e, false));
  window.addEventListener("blur", () => {
    keys.forward = keys.backward = keys.left = keys.right = false;
    isDraggingLook = false;
  });

  /**
   * Vole vers une feuille spécifique avec un mouvement de rotation + zoom-in élégant.
   */
  function focusOnLeaf(leaf, onComplete) {
    isFocusedOnTarget = true;
    controls.autoRotate = false;
    controls.enabled = true;

    const leafPos = leaf.anchor.position.clone();
    const outward = leaf.anchor.outward.clone();

    const horizOut = new THREE.Vector3(outward.x, 0.14, outward.z);
    if (horizOut.lengthSq() < 0.001) horizOut.set(0, 0.14, 1);
    horizOut.normalize();

    const zoomDistance = window.innerWidth < 720 ? 3.2 : 2.55;
    const endPos = leafPos.clone().addScaledVector(horizOut, zoomDistance);
    endPos.y += 0.18;

    const rVec = new THREE.Vector3().crossVectors(upVec, horizOut).normalize();
    const desktopOffset = window.innerWidth >= 720 ? 0.55 : 0;
    const endTarget = leafPos.clone().addScaledVector(rVec, -desktopOffset);

    startTransition(endPos, endTarget, 1.35, true, onComplete);
  }

  /**
   * Vole vers la Rose Secrète au cœur de l'arbre.
   */
  function focusOnRose(roseWorldPos, onComplete) {
    isFocusedOnTarget = true;
    controls.autoRotate = false;
    controls.enabled = true;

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

    const rVec = new THREE.Vector3().crossVectors(upVec, dir).normalize();
    const desktopOffset = window.innerWidth >= 720 ? 0.52 : 0;
    const endTarget = roseWorldPos.clone().addScaledVector(rVec, -desktopOffset);
    endTarget.y += 0.16;

    startTransition(endPos, endTarget, 1.4, false, onComplete);
  }

  /**
   * Revient doucement à la vue globale de l'arbre ou à la position de promenade.
   */
  function resetView(onComplete) {
    isFocusedOnTarget = false;

    if (walkMode) {
      controls.enabled = false;
      const lookAt = getWalkLookTarget(walkPos, walkYaw, walkPitch, new THREE.Vector3());
      startTransition(walkPos.clone(), lookAt, 1.1, false, onComplete);
      return;
    }

    controls.enabled = true;
    const currentAngle = Math.atan2(camera.position.x, camera.position.z);
    const radius = 15.8;
    const endPos = new THREE.Vector3(
      Math.sin(currentAngle) * radius,
      5.8,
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
      midPos.y = Math.max(midPos.y, 5.2);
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
    if (!isFocusedOnTarget && !transition && !walkMode) {
      controls.autoRotate = enabled;
    }
  }

  function update(delta) {
    if (transition) {
      transition.elapsed += delta;
      const t = Math.min(1, transition.elapsed / transition.duration);
      const e = easeInOutCubic(t);

      const oneMinusE = 1 - e;
      tmpPos
        .copy(transition.startPos)
        .multiplyScalar(oneMinusE * oneMinusE)
        .addScaledVector(transition.midPos, 2 * oneMinusE * e)
        .addScaledVector(transition.endPos, e * e);

      tmpTarget.lerpVectors(transition.startTarget, transition.endTarget, e);

      camera.position.copy(tmpPos);
      controls.target.copy(tmpTarget);
      camera.lookAt(tmpTarget);

      if (t >= 1) {
        const doneCb = transition.onComplete;
        transition = null;
        if (doneCb) doneCb();
      }
      return;
    }

    if (walkMode && !isFocusedOnTarget) {
      // Calcul du déplacement au sol dans le jardin
      forwardVec.set(-Math.sin(walkYaw), 0, -Math.cos(walkYaw));
      rightVec.set(Math.cos(walkYaw), 0, -Math.sin(walkYaw));

      moveVec.set(0, 0, 0);
      if (keys.forward) moveVec.add(forwardVec);
      if (keys.backward) moveVec.sub(forwardVec);
      if (keys.right) moveVec.add(rightVec);
      if (keys.left) moveVec.sub(rightVec);

      const isMoving = moveVec.lengthSq() > 0.001;
      if (isMoving) {
        moveVec.normalize().multiplyScalar(WALK_SPEED * delta);
        walkPos.x += moveVec.x;
        walkPos.z += moveVec.z;

        // Évite le tronc de l'arbre au centre et permet de marcher loin dans l'océan de fleurs
        const r = Math.hypot(walkPos.x, walkPos.z);
        if (r < 2.8) {
          const push = 2.8 / Math.max(0.001, r);
          walkPos.x *= push;
          walkPos.z *= push;
        } else if (r > 52) {
          const clampR = 52 / r;
          walkPos.x *= clampR;
          walkPos.z *= clampR;
        }

        walkBobPhase += delta * 8.5;
      } else {
        walkBobPhase += delta * 1.4;
      }

      const groundY = getGroundHeight(walkPos.x, walkPos.z);
      const bobY = isMoving ? Math.sin(walkBobPhase) * 0.055 : Math.sin(walkBobPhase) * 0.01;
      const targetY = groundY + EYE_HEIGHT + bobY;
      walkPos.y = THREE.MathUtils.lerp(walkPos.y, targetY, Math.min(1, delta * 10));

      camera.position.copy(walkPos);
      getWalkLookTarget(walkPos, walkYaw, walkPitch, tmpTarget);
      controls.target.copy(tmpTarget);
      camera.lookAt(tmpTarget);
      return;
    }

    controls.update();
  }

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
    setWalkMode,
    isWalkMode: () => walkMode,
    update,
    isFocused: () => isFocusedOnTarget
  };
}
