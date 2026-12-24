import type * as ThreeModule from "three";
import { createSeededRandom, sampleGuideFloorElevation } from "./terrainMath";
import {
  EMITTER_FRAGMENT_SHADER,
  EMITTER_VERTEX_SHADER,
  GUIDE_FRAGMENT_SHADER,
  GUIDE_VERTEX_SHADER,
  LIDAR_FRAGMENT_SHADER,
  LIDAR_VERTEX_SHADER,
} from "./terrainShaders";

export type Three = typeof ThreeModule;

export interface TerrainOptions {
  isHero: boolean;
  isMobile: boolean;
  pixelRatio: number;
  zoom: number;
}

function createParticles(THREE: Three, { isHero, isMobile, pixelRatio, zoom }: TerrainOptions) {
  // ~15,800 desktop / ~7,200 mobile points for Hero, dense across and open in depth so they read
  // as scan rows; leaner calm density for Ambient
  const gridCols = isHero ? (isMobile ? 120 : 220) : isMobile ? 62 : 88;
  const gridRows = isHero ? (isMobile ? 60 : 72) : isMobile ? 42 : 56;
  const particleCount = gridCols * gridRows;

  const rand = createSeededRandom(isHero ? 202604 : 202612);

  const positions = new Float32Array(particleCount * 3);
  const aSize = new Float32Array(particleCount);
  const aPhase = new Float32Array(particleCount);
  const aJitter = new Float32Array(particleCount);

  const xMin = -26;
  const xMax = 26;
  const zMin = -28;
  const zMax = 22;
  const stepX = (xMax - xMin) / Math.max(1, gridCols - 1);
  const stepZ = (zMax - zMin) / Math.max(1, gridRows - 1);

  let idx = 0;
  for (let r = 0; r < gridRows; r++) {
    const baseZ = zMin + r * stepZ;
    for (let c = 0; c < gridCols; c++) {
      const baseX = xMin + c * stepX;
      // Subtle organic jitter preserves structured LiDAR scanline aesthetic without moire aliasing
      const jx = (rand() - 0.5) * stepX * (isHero ? 0.3 : 0.58);
      const jz = (rand() - 0.5) * stepZ * (isHero ? 0.05 : 0.44);

      positions[idx * 3] = baseX + jx;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = baseZ + jz;

      const spread = Math.pow(rand(), 2.4);
      aSize[idx] = isHero ? 0.95 + spread * 0.4 : 0.72 + spread * 1.45;
      aPhase[idx] = rand() * Math.PI * 2;
      aJitter[idx] = rand();
      idx++;
    }
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  particleGeometry.setAttribute("aPhase", new THREE.BufferAttribute(aPhase, 1));
  particleGeometry.setAttribute("aJitter", new THREE.BufferAttribute(aJitter, 1));
  // Expansive bounding sphere prevents false frustum culling during shader Z streaming
  particleGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -3), 42);

  const terrainAmp = isHero ? 1.08 : 0.92;
  const scanOriginZ = isHero ? -3.5 : -2.0;

  const particleMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uZoom: { value: zoom },
      uTravelZ: { value: 0 },
      uScanRadius: { value: 0 },
      uScanRadiusAlt: { value: 13.0 },
      uPixelRatio: { value: pixelRatio },
      uIsHero: { value: isHero ? 1.0 : 0.0 },
      uTerrainAmp: { value: terrainAmp },
      uReveal: { value: 1 },
      uRevealOrigin: { value: new THREE.Vector2(0, scanOriginZ) },
      uSkip: { value: 0 },
    },
    vertexShader: LIDAR_VERTEX_SHADER,
    fragmentShader: LIDAR_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(particleGeometry, particleMaterial);

  return { particleGeometry, particleMaterial, points, terrainAmp, scanOriginZ };
}

function createGuides(
  THREE: Three,
  isHero: boolean,
  lidarGroup: ThreeModule.Group,
  terrain: ReturnType<typeof createParticles>,
) {
  const { particleMaterial, terrainAmp, scanOriginZ } = terrain;
  // Precision Spatial Floor Guides: Concentric LiDAR range rings [4.5, 9.5, 15.5, 22.0]
  const guideGeometries: InstanceType<typeof THREE.BufferGeometry>[] = [];
  const guideMaterials: InstanceType<typeof THREE.ShaderMaterial>[] = [];

  const ringRadii = [4.5, 9.5, 15.5, 22.0];
  const sharedRingUniforms = {
    uScanRadius: { value: 0 },
    uScanRadiusAlt: { value: 13.0 },
    uOriginZ: { value: scanOriginZ },
    uAltWeight: { value: isHero ? 0 : 1 },
    uReveal: particleMaterial.uniforms.uReveal,
    uRevealOrigin: particleMaterial.uniforms.uRevealOrigin,
  };

  ringRadii.forEach((radius, rIdx) => {
    const segs = 128;
    const ringPts = new Float32Array(segs * 3);
    for (let s = 0; s < segs; s++) {
      const theta = (s / segs) * Math.PI * 2;
      const px = Math.cos(theta) * radius;
      const pz = scanOriginZ + Math.sin(theta) * radius;
      const py = sampleGuideFloorElevation(px, pz, terrainAmp * 0.42) + 0.06;
      ringPts[s * 3] = px;
      ringPts[s * 3 + 1] = py;
      ringPts[s * 3 + 2] = pz;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(ringPts, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...sharedRingUniforms,
        uBaseOpacity: { value: isHero ? (rIdx === 1 ? 0.15 : 0.09) : 0.08 },
        uBoostOpacity: { value: isHero ? 0.46 : 0.3 },
        uBaseColor: { value: new THREE.Color(rIdx === 2 ? 0x94a3b8 : 0xcbd5e1) },
        uScanColor: { value: new THREE.Color(0x38bdf8) },
      },
      vertexShader: GUIDE_VERTEX_SHADER,
      fragmentShader: GUIDE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const loop = new THREE.LineLoop(geo, mat);
    lidarGroup.add(loop);
    guideGeometries.push(geo);
    guideMaterials.push(mat);
  });

  // Faint azimuth crosshair axes + graduated range ticks conforming to terrain ground level
  const azimuthCoords: number[] = [];
  const cardinalAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  const diagonalAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  // Segmented cardinal radials so they conform smoothly over terrain undulation
  cardinalAngles.forEach((angle) => {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const radialSteps = 18;
    const rStart = 2.6;
    const rEnd = 22.4;
    for (let s = 0; s < radialSteps; s++) {
      const r0 = rStart + (s / radialSteps) * (rEnd - rStart);
      const r1 = rStart + ((s + 0.65) / radialSteps) * (rEnd - rStart);
      const x0 = cosA * r0;
      const z0 = scanOriginZ + sinA * r0;
      const y0 = sampleGuideFloorElevation(x0, z0, terrainAmp * 0.42) + 0.05;
      const x1 = cosA * r1;
      const z1 = scanOriginZ + sinA * r1;
      const y1 = sampleGuideFloorElevation(x1, z1, terrainAmp * 0.42) + 0.05;
      azimuthCoords.push(x0, y0, z0, x1, y1, z1);
    }
  });

  // Precision short tick marks on diagonals at each range ring radius
  diagonalAngles.forEach((angle) => {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    ringRadii.forEach((r) => {
      const r0 = r - 0.55;
      const r1 = r + 0.55;
      const x0 = cosA * r0;
      const z0 = scanOriginZ + sinA * r0;
      const y0 = sampleGuideFloorElevation(x0, z0, terrainAmp * 0.42) + 0.07;
      const x1 = cosA * r1;
      const z1 = scanOriginZ + sinA * r1;
      const y1 = sampleGuideFloorElevation(x1, z1, terrainAmp * 0.42) + 0.07;
      azimuthCoords.push(x0, y0, z0, x1, y1, z1);
    });
  });

  const azimuthGeometry = new THREE.BufferGeometry();
  azimuthGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(azimuthCoords), 3),
  );
  const azimuthMaterial = new THREE.ShaderMaterial({
    uniforms: {
      ...sharedRingUniforms,
      uBaseOpacity: { value: isHero ? 0.12 : 0.08 },
      uBoostOpacity: { value: isHero ? 0.38 : 0.24 },
      uBaseColor: { value: new THREE.Color(0x94a3b8) },
      uScanColor: { value: new THREE.Color(0x38bdf8) },
    },
    vertexShader: GUIDE_VERTEX_SHADER,
    fragmentShader: GUIDE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const azimuthLines = new THREE.LineSegments(azimuthGeometry, azimuthMaterial);
  lidarGroup.add(azimuthLines);
  guideGeometries.push(azimuthGeometry);
  guideMaterials.push(azimuthMaterial);

  return { guideGeometries, guideMaterials, sharedRingUniforms };
}

function createEmitter(
  THREE: Three,
  isHero: boolean,
  zoom: number,
  terrain: ReturnType<typeof createParticles>,
) {
  const { particleMaterial, terrainAmp, scanOriginZ } = terrain;
  // Optical LiDAR Scanner Emitter Focal Lens Pulse (Hero only)
  let emitterGeometry: InstanceType<typeof THREE.PlaneGeometry> | null = null;
  let emitterMaterial: InstanceType<typeof THREE.ShaderMaterial> | null = null;
  let emitterMesh: InstanceType<typeof THREE.Mesh> | null = null;

  if (isHero) {
    emitterGeometry = new THREE.PlaneGeometry(7.2, 7.2);
    emitterMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uZoom: { value: zoom },
        uReveal: particleMaterial.uniforms.uReveal,
      },
      vertexShader: EMITTER_VERTEX_SHADER,
      fragmentShader: EMITTER_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    emitterMesh = new THREE.Mesh(emitterGeometry, emitterMaterial);
    const originFloorY = sampleGuideFloorElevation(0, scanOriginZ, terrainAmp * 0.42) + 0.18;
    emitterMesh.position.set(0, originFloorY, scanOriginZ);
    emitterMesh.rotation.x = -Math.PI * 0.5;
  }

  return { emitterGeometry, emitterMaterial, emitterMesh };
}

export function createTerrainScene(THREE: Three, options: TerrainOptions) {
  const { isHero, zoom } = options;
  const scene = new THREE.Scene();
  const terrain = createParticles(THREE, options);
  const lidarGroup = new THREE.Group();
  lidarGroup.add(terrain.points);
  const guides = createGuides(THREE, isHero, lidarGroup, terrain);
  scene.add(lidarGroup);
  const emitter = createEmitter(THREE, isHero, zoom, terrain);
  if (emitter.emitterMesh) scene.add(emitter.emitterMesh);

  const dispose = () => {
    terrain.particleGeometry.dispose();
    terrain.particleMaterial.dispose();
    guides.guideGeometries.forEach((g) => g.dispose());
    guides.guideMaterials.forEach((m) => m.dispose());
    emitter.emitterGeometry?.dispose();
    emitter.emitterMaterial?.dispose();
  };

  return { scene, lidarGroup, ...terrain, ...guides, ...emitter, dispose };
}
