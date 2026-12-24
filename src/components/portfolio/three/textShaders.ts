import { DOLLY_GLSL } from "./pose";

/**
 * Both ends are stored as (slope x, slope y, view depth) in the resting camera, so screen x, screen
 * y and depth can each ease on their own and still be pixel exact at the ends.
 */
export const TEXT_VERTEX_SHADER = /* glsl */ `
  ${DOLLY_GLSL}

  uniform float uGreet;
  uniform float uForm;
  uniform float uPixelRatio;
  uniform vec4 uWrite;   // x: release span, y: flight, z: extra flight per line, w: lift
  uniform vec3 uLens;    // x: depth where gone, y: where fading starts, z: max diameter (css px)
  uniform float uDip;
  uniform float uDiameter;

  attribute vec3 aSentence;
  attribute vec4 aFromInk;  // rgb, opacity
  attribute vec4 aToInk;
  attribute vec3 aWrite;    // along the line, line index, sentence line depth

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDiscPx;

  void main() {
    float e = clamp((uForm - uWrite.x * aWrite.x) / (uWrite.y + uWrite.z * aWrite.y), 0.0, 1.0);
    float across = 1.0 - pow(1.0 - e, 3.0);
    float down = e < 0.5 ? 4.0 * e * e * e : 1.0 - pow(2.0 - 2.0 * e, 3.0) * 0.5;
    float arc = sin(3.14159265 * e);

    vec3 at = vec3(
      mix(position.x, aSentence.x, across),
      mix(position.y, aSentence.y, down),
      mix(position.z, aSentence.z, e)
    );
    // A small lift towards the lens, away from the eye line's vanishing point
    vec2 vanish = vec2(dot(uAxis, uRight), dot(uAxis, uUp));
    at.xy = vanish + (at.xy - vanish) * (1.0 + uWrite.w * arc);
    vec3 pos = cameraPosition + (uForward + uRight * at.x + uUp * at.y) * at.z;

    pos = dollyYaw(pos, mix(position.z, aWrite.z, e));
    float restDepth = dot(pos - cameraPosition, uForward);
    pos -= uAxis * uDolly;
    float depth = restDepth - uDolly;
    float scale = restDepth / max(depth, 0.1);

    float dip = 1.0 - uDip * arc;
    vec4 ink = mix(aFromInk, aToInk, e);
    vColor = ink.rgb;
    vAlpha = ink.a * dip * smoothstep(uLens.x, uLens.y, depth) * uGreet;
    vDiscPx = min(uLens.z, uDiameter * dip * pow(scale, 0.8)) * uPixelRatio;

    gl_PointSize = vAlpha > 0.0 ? vDiscPx + 1.0 : 0.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const TEXT_FRAGMENT_SHADER = /* glsl */ `
  uniform float uSkip;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDiscPx;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float disc = clamp(vDiscPx * 0.5 - d * (vDiscPx + 1.0) + 0.5, 0.0, 1.0);
    float alpha = disc * vAlpha * (1.0 - uSkip);
    if (alpha <= 0.0) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;
