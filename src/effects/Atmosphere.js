import * as THREE from "three";

/**
 * Crée l'atmosphère féerique : ciel crépusculaire dégradé, étoiles scintillantes,
 * halo lunaire, lucioles dorées et pétales tombant doucement.
 */
export function createAtmosphere(scene) {
  const group = new THREE.Group();

  // 1. Dôme céleste dégradé (shader GLSL)
  const skyGeo = new THREE.SphereGeometry(72, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color("#070514") },
      uMidColor: { value: new THREE.Color("#190d2e") },
      uHorizonColor: { value: new THREE.Color("#3a1936") },
      uTime: { value: 0 }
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
      uniform float uTime;
      varying vec3 vWorldPosition;

      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.32, 0.62, h));
        col = mix(col, uTopColor, smoothstep(0.58, 0.95, h));

        // Voile d'aurore subtil dans le ciel nocturne
        float wave = sin(dir.x * 4.0 + uTime * 0.18) * cos(dir.z * 3.5 - uTime * 0.14);
        float aurora = smoothstep(0.45, 0.85, h) * smoothstep(0.98, 0.65, h) * (wave * 0.5 + 0.5);
        col += vec3(0.18, 0.06, 0.16) * aurora * 0.45;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Lune douce et halo
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 32, 32),
    new THREE.MeshBasicMaterial({ color: "#fff2dc" })
  );
  moonGroup.add(moonMesh);

  const haloGeo = new THREE.PlaneGeometry(16, 16);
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
        float glow = exp(-d * 3.2) * 0.55;
        gl_FragColor = vec4(1.0, 0.86, 0.78, glow);
      }
    `
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  moonGroup.add(halo);
  moonGroup.position.set(-18, 22, -36);
  group.add(moonGroup);

  // 3. Champ d'étoiles scintillantes
  const starCount = 900;
  const starPositions = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);

  for (let i = 0; i < starCount; i++) {
    const r = 34 + Math.random() * 26;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.85 + 0.12); // plutôt dans la moitié supérieure
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starSizes[i] = 1.4 + Math.random() * 2.8;
    starPhases[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));

  const starMat = new THREE.ShaderMaterial({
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
      varying float vAlpha;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float twinkle = 0.55 + 0.45 * sin(uTime * 1.8 + aPhase);
        vAlpha = twinkle;
        gl_PointSize = clamp(aSize * uPixelRatio * (180.0 / max(1.0, -mvPosition.z)), 1.0, 48.0);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float strength = pow(max(0.0, 1.0 - d * 2.0), 2.2);
        gl_FragColor = vec4(1.0, 0.94, 0.98, strength * vAlpha * 0.85);
      }
    `
  });
  group.add(new THREE.Points(starGeo, starMat));

  // 4. Lucioles dorées flottantes autour de l'arbre
  const fireflyCount = 130;
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffSeeds = new Float32Array(fireflyCount * 3);
  const ffSizes = new Float32Array(fireflyCount);

  for (let i = 0; i < fireflyCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.6 + Math.random() * 8.5;
    const y = 0.5 + Math.random() * 9.5;
    ffPositions[i * 3] = Math.cos(angle) * radius;
    ffPositions[i * 3 + 1] = y;
    ffPositions[i * 3 + 2] = Math.sin(angle) * radius;

    ffSeeds[i * 3] = angle;
    ffSeeds[i * 3 + 1] = radius;
    ffSeeds[i * 3 + 2] = Math.random() * Math.PI * 2;
    ffSizes[i] = 2.6 + Math.random() * 4.2;
  }

  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPositions, 3));
  ffGeo.setAttribute("aSize", new THREE.BufferAttribute(ffSizes, 1));
  ffGeo.setAttribute("aPhase", new THREE.BufferAttribute(ffSeeds.filter((_, idx) => idx % 3 === 2), 1));

  const ffMat = new THREE.ShaderMaterial({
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
        vGlow = 0.45 + 0.55 * sin(uTime * 2.2 + aPhase);
        gl_PointSize = clamp(aSize * uPixelRatio * (90.0 / max(1.0, -mvPosition.z)), 1.0, 42.0);
      }
    `,
    fragmentShader: `
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float core = exp(-d * 7.5);
        vec3 col = mix(vec3(1.0, 0.58, 0.78), vec3(1.0, 0.9, 0.65), core);
        gl_FragColor = vec4(col, core * vGlow * 0.95);
      }
    `
  });

  const fireflies = new THREE.Points(ffGeo, ffMat);
  group.add(fireflies);

  // 5. Pétales tombant lentement en spirale
  const petalCount = 48;
  const petalGeo = new THREE.PlaneGeometry(0.14, 0.2, 2, 2);
  // Courbure délicate du pétale
  const posAttr = petalGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    posAttr.setZ(i, -0.03 * (x * x * 18 + y * y * 8));
  }
  petalGeo.computeVertexNormals();

  const petalMat = new THREE.MeshBasicMaterial({
    color: "#ffb4d2",
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72
  });

  const petals = [];
  for (let i = 0; i < petalCount; i++) {
    const mesh = new THREE.Mesh(petalGeo, petalMat);
    const data = {
      angle: Math.random() * Math.PI * 2,
      radius: 1.2 + Math.random() * 4.8,
      y: Math.random() * 9.5 + 0.5,
      speedY: 0.22 + Math.random() * 0.26,
      speedAngle: (Math.random() > 0.5 ? 1 : -1) * (0.2 + Math.random() * 0.35),
      rotSpeed: new THREE.Vector3(Math.random() * 1.4, Math.random() * 1.4, Math.random() * 1.4)
    };
    mesh.position.set(Math.cos(data.angle) * data.radius, data.y, Math.sin(data.angle) * data.radius);
    mesh.userData = data;
    group.add(mesh);
    petals.push(mesh);
  }

  scene.add(group);

  return {
    update(elapsed, delta, camera) {
      skyMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uTime.value = elapsed;
      ffMat.uniforms.uTime.value = elapsed;

      // Orienter le halo lunaire vers la caméra
      halo.lookAt(camera.position);

      // Mouvement fluide des lucioles
      const arr = ffGeo.attributes.position.array;
      for (let i = 0; i < fireflyCount; i++) {
        const baseAngle = ffSeeds[i * 3];
        const radius = ffSeeds[i * 3 + 1];
        const phase = ffSeeds[i * 3 + 2];
        const a = baseAngle + elapsed * (0.06 + (i % 5) * 0.012);
        arr[i * 3] = Math.cos(a) * (radius + Math.sin(elapsed * 0.6 + phase) * 0.35);
        arr[i * 3 + 1] += Math.sin(elapsed * 0.9 + phase) * delta * 0.16;
        arr[i * 3 + 2] = Math.sin(a) * (radius + Math.cos(elapsed * 0.5 + phase) * 0.35);

        if (arr[i * 3 + 1] > 10.5) arr[i * 3 + 1] = 0.8;
        if (arr[i * 3 + 1] < 0.4) arr[i * 3 + 1] = 9.8;
      }
      ffGeo.attributes.position.needsUpdate = true;

      // Chute poétique des pétales
      for (const p of petals) {
        const d = p.userData;
        d.y -= d.speedY * delta;
        d.angle += d.speedAngle * delta;
        if (d.y < 0.05) {
          d.y = 7.2 + Math.random() * 2.5;
          d.radius = 1.2 + Math.random() * 4.4;
        }
        p.position.set(
          Math.cos(d.angle) * (d.radius + Math.sin(elapsed + d.angle) * 0.25),
          d.y,
          Math.sin(d.angle) * (d.radius + Math.cos(elapsed + d.angle) * 0.25)
        );
        p.rotation.x += d.rotSpeed.x * delta;
        p.rotation.y += d.rotSpeed.y * delta;
        p.rotation.z += d.rotSpeed.z * delta;
      }
    }
  };
}
