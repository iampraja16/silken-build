/** Radial opening of the terrain, centred on the scan origin. */
export const REVEAL_GLSL = /* glsl */ `
  uniform float uReveal;
  uniform vec2 uRevealOrigin;

  float revealMask(vec2 xz) {
    float radius = uReveal * 76.0;
    return 1.0 - smoothstep(radius - 6.0, radius, distance(xz, uRevealOrigin));
  }
`;

/** The complete terrain surface and point look. */
const TERRAIN_SURFACE_GLSL = /* glsl */ `
  uniform float uTime;
  uniform float uZoom;
  uniform float uTravelZ;
  uniform float uScanRadius;
  uniform float uScanRadiusAlt;
  uniform float uPixelRatio;
  uniform float uIsHero;
  uniform float uTerrainAmp;

  struct TerrainPoint {
    vec3 pos;
    float elevation;
    float scanGlow;
    float anomaly;
    float contour;
    float alpha;
    float size;
  };

  // Smooth multi-octave procedural topography:
  // sweeping haul-road corridor + volumetric material mounds + micro roughness anomalies
  vec2 computeTopography(vec2 p) {
    float roadCenter = sin(p.y * 0.085) * 3.4 + cos(p.y * 0.042) * 1.4;
    float roadDist = (p.x - roadCenter) / 4.4;
    float corridor = 1.0 - 0.58 * exp(-roadDist * roadDist);

    // Macro terrain ridges
    float macroA = sin(p.x * 0.13 + 0.4) * cos(p.y * 0.11 - 0.35) * 1.55;
    float macroB = sin(p.x * 0.19 - p.y * 0.17 + 1.05) * 0.92;

    // Volumetric stockpile mounds (METRICS-style elevation domes)
    float moundSignal = sin(p.x * 0.165 + 1.65) * cos(p.y * 0.155 + 0.55);
    float mounds = pow(max(0.0, moundSignal), 2.0) * 2.15;

    // Secondary flank terracing
    float flankLift = smoothstep(5.5, 22.0, abs(p.x)) * 1.15;

    // Fine surface roughness / road-profile anomalies (R-SENSE / ZED X stereo depth)
    float micro =
      sin(p.x * 0.56 + p.y * 0.44 + 0.7) *
      cos(p.x * 0.37 - p.y * 0.51) *
      0.38;

    float rawH = (macroA + macroB + mounds) * corridor + flankLift * 0.45 + micro;
    return vec2(rawH * uTerrainAmp, micro);
  }

  float calmZone(vec2 ndc, vec2 centre, vec2 radius) {
    vec2 q = (ndc - centre) / radius;
    float d = dot(q, q);
    return exp(-d * d);
  }

  // 1 while the hero rests, 0 once the scroll dive owns the look (and always 0 for ambient)
  float heroIdleWeight() {
    return uIsHero > 0.5 ? 1.0 - smoothstep(0.10, 0.48, uZoom) : 0.0;
  }

  TerrainPoint terrainPoint(vec3 base, float aSize, float aPhase, float aJitter) {
    float idle = heroIdleWeight();

    // Seamless infinite streaming along +Z toward camera over [-28 .. +22] (span = 50.0)
    float zSpan = 50.0;
    float zMin = -28.0;
    float shiftedZ = mod(base.z + uTravelZ - zMin, zSpan) + zMin;
    float x = base.x;

    // World-space sample coordinates keep mounds scrolling smoothly toward the camera
    vec2 worldXZ = vec2(x, shiftedZ - uTravelZ);
    vec2 topo = computeTopography(worldXZ);
    float baseH = topo.x;
    float microRough = topo.y;

    // Subtle organic breathing on ambient terrain
    float microBreath = sin(uTime * 0.65 + aPhase) * 0.045;

    // Continuous radial LiDAR laser sweep centered at scanner origin (0, -3.5)
    float scanOriginZ = uIsHero > 0.5 ? -3.5 : -2.0;
    float radialDist = length(vec2(x, shiftedZ - scanOriginZ));

    // Primary razor-sharp laser ring + phosphor persistence trail behind wavefront
    float edgeDistA = radialDist - uScanRadius;
    float waveEdgeA = exp(-(edgeDistA * edgeDistA) / 0.34);
    float trailA = step(0.0, -edgeDistA) * exp(edgeDistA * 0.28) * 0.56;

    // Secondary harmonic pulse: the resting hero shows one ring only
    float altWeight = uIsHero > 0.5 ? smoothstep(0.10, 0.30, uZoom) : 1.0;
    float edgeDistB = radialDist - uScanRadiusAlt;
    float waveEdgeB = exp(-(edgeDistB * edgeDistB) / 0.52) * 0.54 * altWeight;
    float trailB = step(0.0, -edgeDistB) * exp(edgeDistB * 0.36) * 0.22 * altWeight;

    float wavePeak = clamp(waveEdgeA + waveEdgeB, 0.0, 1.35);
    float scanGlow = clamp(waveEdgeA * 1.15 + trailA + waveEdgeB + trailB, 0.0, 1.45);

    // Expressive vertical scan-lift when laser beam intersects the point + kinetic dive surge
    float diveBellV = sin(clamp((uZoom - 0.14) / 0.48, 0.0, 1.0) * 3.14159);
    float scanLift = wavePeak * (uIsHero > 0.5 ? (0.52 + diveBellV * 0.32) : 0.26);
    float y = baseH + microBreath + scanLift - 1.15;

    // Subtle kinetic radial flare during peak dive rush (optical warp feel)
    float warpFlare = uIsHero > 0.5 ? (1.0 + diveBellV * 0.085 * smoothstep(4.0, 22.0, abs(x))) : 1.0;
    vec3 pos = vec3(x * warpFlare, y, shiftedZ);
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vec4 clip = projectionMatrix * mvPosition;

    float dist = max(1.05, -mvPosition.z);

    // Smooth boundary fades so streaming terrain never pops at horizon or edges
    float zFarFade = smoothstep(-27.8, -19.0, shiftedZ);
    float zNearWrapFade = 1.0 - smoothstep(14.5, 21.8, shiftedZ);
    float xEdgeFade = 1.0 - smoothstep(18.5, 25.8, abs(x));
    float camNearFade = smoothstep(1.2, 4.0, dist);
    // The resting hero keeps its far ridges: they are what makes it read as a landscape
    float camFarFade = mix(smoothstep(54.0, 11.0, dist), smoothstep(66.0, 22.0, dist), idle);

    // Subtle topographic contour line emphasis every ~0.72m elevation step
    float contourWave = abs(fract(baseH * 1.35 + 0.5) - 0.5) * 2.0;
    float contourBoost = smoothstep(0.74, 1.0, contourWave);

    // High-elevation peaks & roughness anomalies gleam selectively in Industrial Amber
    float peakMask = smoothstep(mix(1.05, 1.65, idle), mix(2.25, 2.7, idle), baseH);
    float roughMask = smoothstep(0.22, 0.35, abs(microRough)) * smoothstep(0.22, 1.05, baseH);
    float anomaly = clamp(max(peakMask, roughMask * mix(0.9, 0.3, idle)), 0.0, 1.0);
    anomaly *= 1.0 - 0.4 * idle;

    // The resting hero reads as a sculpted landscape: brighter field, stronger contour steps
    float baseAlpha = uIsHero > 0.5 ? 0.36 : 0.34;
    float restAlpha = mix(baseAlpha + contourBoost * 0.18, 0.66 + contourBoost * 0.4, idle);
    float alpha =
      zFarFade *
      zNearWrapFade *
      xEdgeFade *
      camNearFade *
      camFarFade *
      (restAlpha + scanGlow * (uIsHero > 0.5 ? 0.78 : 0.58) + anomaly * 0.34);

    // Keep the headline band and the caption band calm so text stays readable
    vec2 ndc = clip.xy / max(clip.w, 0.001);
    float calm = max(
      calmZone(ndc, vec2(0.0, 0.04), vec2(0.7, 0.48)),
      calmZone(ndc, vec2(0.0, -0.72), vec2(0.52, 0.3))
    );
    alpha *= 1.0 - 0.55 * calm * idle;
    // Quiet foreground at rest: up close the rows would dissolve into loose dots
    alpha *= mix(1.0, mix(0.2, 1.0, smoothstep(9.5, 15.0, dist)), idle);

    // High-contrast dynamic point sizing: crisp micro-dots on base cloud, bold luminous pop on wavefront & dive
    float flyBoost = uIsHero > 0.5 ? (1.0 + diveBellV * 0.55) : 0.98;
    float waveSizeBoost = 1.0 + wavePeak * 0.95 + anomaly * 0.32;
    float restSize = mix(1.0, (2.3 + contourBoost * 0.9) * (1.0 - 0.3 * calm), idle);
    float rawPointSize = (aSize * 27.5 * restSize * flyBoost * waveSizeBoost * uPixelRatio) / dist;
    float size = clamp(rawPointSize + aJitter * 0.3, 1.25, mix(16.0, 4.5 * uPixelRatio, idle));

    return TerrainPoint(pos, baseH, scanGlow, anomaly, contourBoost, clamp(alpha, 0.0, 1.0), size);
  }
`;

const TERRAIN_SHADE_GLSL = /* glsl */ `
  uniform float uIsHero;
  uniform float uZoom;

  // d = distance from the point sprite centre, 0 .. 0.5
  vec4 shadeTerrain(float d, float elevation, float scanGlow, float anomaly, float contour, float alpha) {
    float idle = uIsHero > 0.5 ? 1.0 - smoothstep(0.10, 0.48, uZoom) : 0.0;

    // Crisp pinpoint optical dot with refined halo on laser-illuminated points
    float core = mix(exp(-d * d * 28.0), 1.0 - smoothstep(0.24, 0.42, d), idle);
    float haloStrength = 0.28 + clamp(scanGlow, 0.0, 1.0) * 0.52 + anomaly * 0.18;
    haloStrength *= 1.0 - 0.8 * idle * (1.0 - clamp(scanGlow, 0.0, 1.0));
    float halo = exp(-d * d * 8.2) * haloStrength;
    float shape = core + halo;

    // Elevation-coded Industrial AIoT Palette
    vec3 deepSlate = vec3(0.45, 0.55, 0.70);
    vec3 coolPlatinum = vec3(0.76, 0.84, 0.94);
    vec3 signalCyan = vec3(0.22, 0.74, 0.97);      // #38bdf8
    vec3 iceCyan = vec3(0.76, 0.94, 1.0);          // optical scan highlight
    vec3 industrialAmber = vec3(0.96, 0.62, 0.04); // #f59e0b
    vec3 warmAmber = vec3(1.0, 0.82, 0.42);

    // Base unscanned point cloud: refined cool slate-platinum modulated by elevation & contours
    float elevNorm = clamp((elevation + 1.4) / 3.4, 0.0, 1.0);
    vec3 baseCol = mix(deepSlate, coolPlatinum, elevNorm * 0.72 + contour * 0.28);

    // High-elevation peaks & surface anomalies gleam selectively in Industrial Amber
    vec3 amberCol = mix(industrialAmber, warmAmber, core * 0.4);
    vec3 terrainCol = mix(baseCol, amberCol, anomaly * 0.85);

    // Active radial LiDAR scan wavefront overrides smoothly into luminous Signal Cyan
    float cyanMix = clamp(scanGlow * 0.95, 0.0, 1.0);
    vec3 scanCol = mix(signalCyan, iceCyan, clamp(scanGlow - 0.55, 0.0, 1.0) * 0.75 + core * 0.35);
    vec3 col = mix(terrainCol, scanCol, cyanMix);

    // Crisp optical center glint on scanned & anomaly points
    float glint = core * (mix(0.22, 0.06, idle) + cyanMix * 0.42 + anomaly * 0.16);
    col = mix(col, vec3(1.0), glint);

    return vec4(col, clamp(shape * alpha, 0.0, 1.0));
  }
`;

export const LIDAR_VERTEX_SHADER = /* glsl */ `
  ${TERRAIN_SURFACE_GLSL}
  ${REVEAL_GLSL}

  attribute float aSize;
  attribute float aPhase;
  attribute float aJitter;

  varying float vElevation;
  varying float vScanGlow;
  varying float vAnomaly;
  varying float vAlpha;
  varying float vContour;

  void main() {
    TerrainPoint p = terrainPoint(position, aSize, aPhase, aJitter);

    vElevation = p.elevation;
    vScanGlow = p.scanGlow;
    vAnomaly = p.anomaly;
    vContour = p.contour;
    vAlpha = p.alpha * revealMask(p.pos.xz);
    gl_PointSize = p.size;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.pos, 1.0);
  }
`;

export const LIDAR_FRAGMENT_SHADER = /* glsl */ `
  ${TERRAIN_SHADE_GLSL}

  varying float vElevation;
  varying float vScanGlow;
  varying float vAnomaly;
  varying float vAlpha;
  varying float vContour;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha <= 0.0) discard;
    gl_FragColor = shadeTerrain(d, vElevation, vScanGlow, vAnomaly, vContour, vAlpha);
  }
`;

export const GUIDE_VERTEX_SHADER = /* glsl */ `
  uniform float uScanRadius;
  uniform float uScanRadiusAlt;
  uniform float uOriginZ;
  uniform float uAltWeight;
  ${REVEAL_GLSL}

  varying float vRadialDist;
  varying float vWaveHit;
  varying float vReveal;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float r = length(vec2(position.x, position.z - uOriginZ));
    vRadialDist = r;

    float dA = r - uScanRadius;
    float dB = r - uScanRadiusAlt;
    float hitA = exp(-(dA * dA) / 0.85);
    float hitB = exp(-(dB * dB) / 1.05) * 0.45 * uAltWeight;
    // Range rings only belong to the scroll dive (their weight is always 1 for ambient)
    vReveal = revealMask(position.xz) * uAltWeight;
    vWaveHit = clamp(hitA + hitB, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const GUIDE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uBaseOpacity;
  uniform float uBoostOpacity;
  uniform vec3 uBaseColor;
  uniform vec3 uScanColor;

  varying float vRadialDist;
  varying float vWaveHit;
  varying float vReveal;

  void main() {
    float edgeFade = 1.0 - smoothstep(20.5, 25.0, vRadialDist);
    vec3 col = mix(uBaseColor, uScanColor, vWaveHit);
    float alpha = (uBaseOpacity + vWaveHit * uBoostOpacity) * edgeFade;
    gl_FragColor = vec4(col, alpha * vReveal);
  }
`;

export const EMITTER_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const EMITTER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uZoom;
  uniform float uReveal;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    // Dramatic collimated LiDAR optical aperture convergence peaking sharply at 0.44..0.56, extinguishing by 0.72
    float divePeak = exp(-pow((uZoom - 0.49) / 0.135, 2.0));
    float extinguish = 1.0 - smoothstep(0.58, 0.72, uZoom);
    // The reticle only belongs to the dive: at idle the scan ring is the single accent
    float intensity = 0.42 * extinguish * smoothstep(0.06, 0.2, uZoom) + divePeak * 1.85;

    // Precision concentric focal aperture rings (not a cosmic star burst)
    float innerRing = exp(-pow((r - 0.16 - divePeak * 0.05) / 0.018, 2.0)) * (0.95 + divePeak * 0.45);
    float outerRing = exp(-pow((r - 0.42 - divePeak * 0.14) / 0.015, 2.0)) * (0.65 + divePeak * 0.4);
    float sweepRingRadius = fract(uTime * (0.28 + divePeak * 0.42)) * 0.94;
    float pulseRing = exp(-pow((r - sweepRingRadius) / 0.022, 2.0)) * (1.0 - sweepRingRadius) * 0.82;

    // Hairline optical reticle crosshair inside lens aperture
    float axisX = exp(-abs(p.y) * 95.0) * smoothstep(0.76, 0.12, r) * smoothstep(0.05, 0.12, r);
    float axisY = exp(-abs(p.x) * 95.0) * smoothstep(0.76, 0.12, r) * smoothstep(0.05, 0.12, r);
    float crosshair = (axisX + axisY) * (0.48 + divePeak * 0.4);

    // Crisp collimated cyan-white focal center + bright optical bloom at dive peak
    float focalDot = exp(-r * r * (36.0 - divePeak * 22.0));
    float apertureGlow = exp(-r * r * (5.2 - divePeak * 2.6)) * (0.55 + divePeak * 0.65);

    vec3 signalCyan = vec3(0.22, 0.74, 0.97);
    vec3 iceCyan = vec3(0.84, 0.97, 1.0);

    float ringEnergy = innerRing + outerRing + pulseRing + crosshair;
    vec3 col =
      apertureGlow * mix(signalCyan, iceCyan, divePeak * 0.55) +
      ringEnergy * mix(signalCyan, iceCyan, 0.65) +
      focalDot * mix(iceCyan, vec3(1.0), 0.85);

    float alpha = clamp((focalDot * 1.1 + apertureGlow + ringEnergy * 0.95) * intensity, 0.0, 1.0) * uReveal;
    gl_FragColor = vec4(col * (0.95 + divePeak * 0.85), alpha);
  }
`;
