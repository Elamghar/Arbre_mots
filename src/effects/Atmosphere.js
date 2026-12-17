import * as THREE from "three";

/**
 * Crée une atmosphère ensoleillée naturelle :
 * - Ciel bleu lumineux dégradé avec halo solaire réaliste
 * - Soleil radieux dans le ciel
 * - Nuages blancs doux qui dérivent lentement
 * - Pétales et poussières dorées portés par la brise d'été
 */
export function createAtmosphere(scene) {
  const group = new THREE.Group();
  const sunDirection = new THREE.Vector3(24, 28, -32).normalize();

  // 1. Dôme céleste de journée ensoleillée (shader GLSL)
  const skyGeo = new THREE.SphereGeometry(220, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color("#2f7fd4") },
      uMidColor: { value: new THREE.Color("#7ec3f7") },
      uHorizonColor: { value: new THREE.Color("#e8f4fc") },
      uSunDir: { value: sunDirection.clone() }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldPosition;

      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = clamp(dir.y, 0.0, 1.0);

        // Dégradé naturel du ciel d'horizon au zénith
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.88, h));

        // Halo atmosphérique chaud autour du soleil
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.93, 0.78) * pow(sunAmt, 10.0) * 0.35;
        col += vec3(1.0, 0.98, 0.90) * pow(sunAmt, 160.0) * 0.95;

        // Légère brume dorée à l'horizon côté soleil
        float horizonGlow = pow(1.0 - h, 5.0) * (0.25 + 0.35 * sunAmt);
        col = mix(col, vec3(1.0, 0.96, 0.88), clamp(horizonGlow, 0.0, 0.55));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Disque solaire doux et halo
  const sunGroup = new THREE.Group();
  const sunPos = sunDirection.clone().multiplyScalar(68);
  sunGroup.position.copy(sunPos);

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 24),
    new THREE.MeshBasicMaterial({ color: "#fffbe6" })
  );
  sunGroup.add(sunDisc);

  const haloGeo = new THREE.PlaneGeometry(18, 18);
  const haloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float glow = exp(-d * 3.0) * 0.65;
        gl_FragColor = vec4(1.0, 0.95, 0.8, glow);
      }
    `
  });
  const sunHalo = new THREE.Mesh(haloGeo, haloMat);
  sunGroup.add(sunHalo);
  group.add(sunGroup);

  // 3. Nuages blancs moelleux dérivant dans le ciel
  const cloudMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffffff"),
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.9
  });

  const clouds = [];
  const cloudConfigs = [
    { angle: 0.3, radius: 42, y: 20, scale: 1.35, speed: 0.008 },
    { angle: 1.25, radius: 48, y: 24, scale: 1.65, speed: 0.006 },
    { angle: 2.2, radius: 38, y: 18, scale: 1.15, speed: 0.01 },
    { angle: 3.15, radius: 52, y: 26, scale: 1.8, speed: 0.005 },
    { angle: 4.1, radius: 44, y: 21, scale: 1.4, speed: 0.0075 },
    { angle: 5.05, radius: 46, y: 23, scale: 1.5, speed: 0.0065 },
    { angle: 5.8, radius: 39, y: 19, scale: 1.2, speed: 0.009 }
  ];

  const puffGeo = new THREE.SphereGeometry(1.8, 12, 10);
  cloudConfigs.forEach((cfg) => {
    const cloud = new THREE.Group();
    const puffs = [
      { x: 0, y: 0.25, z: 0, sx: 1.5, sy: 0.85, sz: 1.0 },
      { x: -1.7, y: -0.1, z: 0.2, sx: 1.1, sy: 0.72, sz: 0.9 },
      { x: 1.8, y: -0.15, z: -0.15, sx: 1.2, sy: 0.7, sz: 0.95 },
      { x: 0.5, y: 0.65, z: -0.2, sx: 1.05, sy: 0.78, sz: 0.85 },
      { x: -0.7, y: 0.5, z: 0.3, sx: 0.95, sy: 0.68, sz: 0.85 }
    ];
    puffs.forEach((p) => {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set(p.x, p.y, p.z);
      m.scale.set(p.sx, p.sy, p.sz);
      cloud.add(m);
    });
    cloud.scale.setScalar(cfg.scale);
    cloud.position.set(Math.cos(cfg.angle) * cfg.radius, cfg.y, Math.sin(cfg.angle) * cfg.radius);
    cloud.userData = { ...cfg };
    group.add(cloud);
    clouds.push(cloud);
  });

  // 4. Poussières dorées / pollen lumineux dans les rayons du soleil
  const moteCount = 95;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 3);
  const moteSizes = new Float32Array(moteCount);

  for (let i = 0; i < moteCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.5 + Math.random() * 14;
    const y = 0.6 + Math.random() * 9.0;
    motePositions[i * 3] = Math.cos(angle) * radius;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = Math.sin(angle) * radius;

    moteSeeds[i * 3] = angle;
    moteSeeds[i * 3 + 1] = radius;
    moteSeeds[i * 3 + 2] = Math.random() * Math.PI * 2;
    moteSizes[i] = 2.0 + Math.random() * 3.0;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute("aSize", new THREE.BufferAttribute(moteSizes, 1));
  moteGeo.setAttribute("aPhase", new THREE.BufferAttribute(moteSeeds.filter((_, idx) => idx % 3 === 2), 1));

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vGlow;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        vGlow = 0.35 + 0.65 * sin(uTime * 1.6 + aPhase);
        gl_PointSize = clamp(aSize * uPixelRatio * (70.0 / max(1.0, -mvPosition.z)), 1.0, 24.0);
      }
    `,
    fragmentShader: `
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float core = exp(-d * 6.5);
        vec3 col = vec3(1.0, 0.96, 0.78);
        gl_FragColor = vec4(col, core * vGlow * 0.65);
      }
    `
  });

  group.add(new THREE.Points(moteGeo, moteMat));

  // 5. Pétales de fleurs flottant doucement dans la brise d'été
  const petalCount = 44;
  const petalGeo = new THREE.PlaneGeometry(0.14, 0.2, 2, 2);
  const posAttr = petalGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    posAttr.setZ(i, -0.03 * (x * x * 18 + y * y * 8));
  }
  petalGeo.computeVertexNormals();

  const petalMat = new THREE.MeshStandardMaterial({
    color: "#ffb7d5",
    roughness: 0.5,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });

  const petals = [];
  for (let i = 0; i < petalCount; i++) {
    const mesh = new THREE.Mesh(petalGeo, petalMat);
    const data = {
      angle: Math.random() * Math.PI * 2,
      radius: 1.5 + Math.random() * 8.5,
      y: Math.random() * 9.5 + 0.5,
      speedY: 0.22 + Math.random() * 0.24,
      speedAngle: (Math.random() > 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.28),
      rotSpeed: new THREE.Vector3(Math.random() * 1.4, Math.random() * 1.4, Math.random() * 1.4)
    };
    mesh.position.set(Math.cos(data.angle) * data.radius, data.y, Math.sin(data.angle) * data.radius);
    mesh.userData = data;
    group.add(mesh);
    petals.push(mesh);
  }

  scene.add(group);

  return {
    sunDirection,
    update(elapsed, delta, camera) {
      moteMat.uniforms.uTime.value = elapsed;
      sunHalo.lookAt(camera.position);

      // Dérive paisible des nuages
      for (const cloud of clouds) {
        const d = cloud.userData;
        d.angle += d.speed * delta;
        cloud.position.x = Math.cos(d.angle) * d.radius;
        cloud.position.z = Math.sin(d.angle) * d.radius;
        cloud.lookAt(0, d.y, 0);
      }

      // Mouvement doux du pollen ensoleillé
      const arr = moteGeo.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        const baseAngle = moteSeeds[i * 3];
        const radius = moteSeeds[i * 3 + 1];
        const phase = moteSeeds[i * 3 + 2];
        const a = baseAngle + elapsed * (0.04 + (i % 5) * 0.008);
        arr[i * 3] = Math.cos(a) * (radius + Math.sin(elapsed * 0.5 + phase) * 0.4);
        arr[i * 3 + 1] += Math.sin(elapsed * 0.8 + phase) * delta * 0.12;
        arr[i * 3 + 2] = Math.sin(a) * (radius + Math.cos(elapsed * 0.4 + phase) * 0.4);

        if (arr[i * 3 + 1] > 10.0) arr[i * 3 + 1] = 0.7;
        if (arr[i * 3 + 1] < 0.4) arr[i * 3 + 1] = 9.2;
      }
      moteGeo.attributes.position.needsUpdate = true;

      // Chute douce des pétales
      for (const p of petals) {
        const d = p.userData;
        d.y -= d.speedY * delta;
        d.angle += d.speedAngle * delta;
        if (d.y < 0.08) {
          d.y = 7.4 + Math.random() * 2.4;
          d.radius = 1.4 + Math.random() * 7.2;
        }
        p.position.set(
          Math.cos(d.angle) * (d.radius + Math.sin(elapsed + d.angle) * 0.28),
          d.y,
          Math.sin(d.angle) * (d.radius + Math.cos(elapsed + d.angle) * 0.28)
        );
        p.rotation.x += d.rotSpeed.x * delta;
        p.rotation.y += d.rotSpeed.y * delta;
        p.rotation.z += d.rotSpeed.z * delta;
      }
    }
  };
}
