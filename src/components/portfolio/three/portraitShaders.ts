import { DOLLY, DOLLY_GLSL } from "./pose";
import { EYE_DISTANCE, PORTRAIT_MELT } from "./portraitMelt";

/** Shared with the logos, which reappear where he has already run off. */
export const PORTRAIT_MELT_GLSL = /* glsl */ `
  float meltProgress(float melt, float release) {
    float start = ${PORTRAIT_MELT.delay} + ${PORTRAIT_MELT.spread} * release;
    return clamp((melt - start) / ${PORTRAIT_MELT.duration}, 0.0, 1.0);
  }

  // Release order of a place, x and y in head heights from the eyes. No tone: a mask would sparkle
  float releaseByDistance(vec2 at) {
    float far = clamp(
      length(at * vec2(${EYE_DISTANCE.x}, ${EYE_DISTANCE.y})) / ${EYE_DISTANCE.reach}, 0.0, 1.0);
    return clamp(0.9 - ${EYE_DISTANCE.weight} * far, 0.0, 1.0);
  }
`;

export const PORTRAIT_VERTEX_SHADER = /* glsl */ `
  ${DOLLY_GLSL}
  ${PORTRAIT_MELT_GLSL}

  uniform float uPixelRatio;
  uniform float uMelt;
  uniform float uAdvance;       // view depth travelled past the resting plane
  uniform float uHead;          // css px
  uniform vec2 uViewport;       // canvas css px
  uniform float uMaxDiameter;
  uniform float uDotCap;

  attribute vec2 aLook;     // tone, fade
  attribute vec2 aMelt;     // release order, fall in head heights

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDiscPx;

  const float PIVOT_DEPTH = 11.8;

  void main() {
    vec3 rest = dollyYaw(position, PIVOT_DEPTH);
    float restDepth = dot(rest - cameraPosition, uForward);
    float behind = ${DOLLY.distance.toFixed(1)} - uDolly;
    float depth = restDepth + behind - uAdvance;
    // Still out of sight, or past the lens
    if (uDolly <= 0.0 || depth < 0.5) {
      vColor = vec3(0.0);
      vAlpha = 0.0;
      vDiscPx = 0.0;
      gl_PointSize = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    rest += uAxis * (behind - uAdvance);
    float scale = restDepth / depth;
    float q = meltProgress(uMelt, aMelt.x);

    float tone = aLook.x;
    // Past rest the dots grow slower than the grid, so coverage falls and nothing flashes white.
    // Never below the floor: a smaller disc fades instead, so the far image does not sparkle
    float grown = scale < 1.0 ? scale : pow(scale, 0.62);
    float wanted =
      min(uDotCap, mix(1.1, uMaxDiameter, tone) * grown) * (1.0 - 0.35 * q) * uPixelRatio;
    float devicePx = max(wanted, 1.25);
    float thinned = (wanted * wanted) / (devicePx * devicePx);
    vec3 slate = vec3(0.451, 0.549, 0.702); // #738CB3
    vec3 white = vec3(0.957, 0.961, 0.973); // #F4F5F8
    vColor = mix(slate, white, tone);
    // Out of the dark by tone: forehead and glasses first, hair and shirt last
    float clearing = smoothstep(3.0, 14.0, uDolly);
    float threshold = 0.55 * (1.0 - tone);
    float presence = smoothstep(threshold, threshold + 0.45, clearing) * thinned;

    float leaving = (1.0 - smoothstep(0.35, 1.0, q)) *
      (1.0 - 0.25 * smoothstep(1.4, 2.6, scale)) * smoothstep(1.2, 4.5, depth);
    vAlpha = (0.34 + 0.66 * tone) * aLook.y * presence * leaving;
    vDiscPx = devicePx;

    gl_PointSize = devicePx + 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(rest, 1.0);
    // Vertical runs only: he drips down, never sideways
    float fall = q * q * aMelt.y * uHead * scale;
    gl_Position.y -= fall * 2.0 / uViewport.y * gl_Position.w;
  }
`;

/** Premultiplied output (src ONE, dst ONE_MINUS_SRC_ALPHA): normal blending. */
export const PORTRAIT_FRAGMENT_SHADER = /* glsl */ `
  uniform float uSkip;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDiscPx;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;

    float disc = clamp(vDiscPx * 0.5 - d * (vDiscPx + 1.0) + 0.5, 0.0, 1.0);
    float alpha = disc * vAlpha * (1.0 - uSkip);
    gl_FragColor = vec4(vColor * alpha, alpha);
  }
`;
