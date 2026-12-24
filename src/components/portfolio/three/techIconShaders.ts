import { PORTRAIT_MELT_GLSL } from "./portraitShaders";
import { FADE_FROM_Y, SHOULDER_Y } from "./portraitGrid";
import { CROP } from "./portraitMap";
import { EMERGE_DURATION, RAIN_DURATION } from "./techIconData";

/**
 * Logos are computed in canvas CSS px and written straight to clip space: they live in the resting
 * camera, so every value is a screen value and a pure function of (emerge, melt, rain).
 */
export const ICON_VERTEX_SHADER = /* glsl */ `
  ${PORTRAIT_MELT_GLSL}

  uniform float uEmerge;
  uniform float uMelt;
  uniform float uRain;
  uniform float uAdvance;      // view depth the portrait has travelled
  uniform float uPlane;        // view depth of the portrait at rest
  uniform float uPresence;     // 0 until the portrait is in place
  uniform float uPixelRatio;
  uniform vec2 uViewport;      // canvas css px
  uniform vec2 uEye;           // (50% width, eye line)
  uniform float uHead;
  uniform vec3 uPhoto;         // photo origin x, y and scale on screen
  uniform sampler2D uMask;     // portrait map: blue is coverage
  uniform float uPitch;
  uniform float uDotCap;

  // position.xy: offset of the dot inside its logo
  attribute vec4 aPlace;       // rest x, y, start x, y
  attribute vec4 aFall;        // exit x, y, depth, logo size
  attribute vec2 aStart;       // emerge start, rain start
  attribute vec3 aShape;       // trail, top, column drip
  attribute vec2 aScatter;     // two more randoms
  attribute vec4 aInk;         // rgb, tone

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDiscPx;

  void cull() {
    vColor = vec3(0.0);
    vAlpha = 0.0;
    vDiscPx = 0.0;
    gl_PointSize = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }

  // How much of the portrait covers a screen point, silhouette grown with him
  float occlusion(vec2 at) {
    float grown = uPlane / max(0.6, uPlane - uAdvance);
    vec2 screen = uEye + (at - uEye) / grown;
    vec2 photo = (screen - uPhoto.xy) / uPhoto.z;
    vec2 uv = (photo - vec2(${CROP.x}.0, ${CROP.y}.0)) / vec2(${CROP.width}.0, ${CROP.height}.0);
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
    if (texture2D(uMask, uv).b < 0.5) return 0.0;
    float body = 1.0 - smoothstep(${FADE_FROM_Y}.0, ${SHOULDER_Y}.0, photo.y);
    // He releases region by region: a logo comes back only where he has already run off
    float gone = meltProgress(uMelt, releaseByDistance((screen - uEye) / uHead));
    return smoothstep(0.0, 0.35, body) * (1.0 - smoothstep(0.15, 0.75, gone));
  }

  void main() {
    float te = clamp((uEmerge - aStart.x) / ${EMERGE_DURATION}, 0.0, 1.0);
    float tr = clamp((uRain - aStart.y) / ${RAIN_DURATION}, 0.0, 1.0);
    // The leading edge of a logo runs ahead: it stretches out from behind him and closes up.
    // The lag is shared by whole columns, so the grid ripples in flight and never turns to sand
    float t = clamp(te * 1.14 - (0.10 * aShape.x + 0.04 * aShape.z), 0.0, 1.0);
    if (te <= 0.0 || tr >= 1.0 || t <= 0.0) {
      cull();
      return;
    }

    float e = 1.0 - pow(1.0 - t, 2.4);
    vec2 at = mix(aPlace.zw, aPlace.xy, e);
    at.y -= 0.10 * length(aPlace.xy - aPlace.zw) * sin(3.14159265 * e);
    float depth = aFall.z;
    float z = depth / mix(0.55, 1.0, e);
    // The viewer leans in while he melts, so near logos drift outwards more than far ones
    float zl = z - 1.2 * smoothstep(0.0, 1.0, uMelt);
    at = uEye + (at - uEye) * z / zl;

    // The foot leads: lower rows fall first, so the logo hangs towards the viewer
    float qd = clamp(tr * 1.14 - 0.14 * (0.88 * aShape.y + 0.12 * aShape.z), 0.0, 1.0);
    float zq = zl - (zl - 0.8) * pow(qd, 1.3);
    at.x = mix(at.x, aFall.x, pow(qd, 1.4));
    at.y = mix(at.y, aFall.y, pow(qd, 1.9));
    float scale = depth / zq;

    // At the lens the columns stretch upwards and the mark comes apart into drops
    float breakUp = smoothstep(0.58, 1.0, qd);
    float reach = aFall.w * scale;
    vec2 px = at + position.xy * scale;
    px.x += position.x * scale * 0.18 * breakUp + (aScatter.y - 0.5) * 0.10 * breakUp * reach;
    px.y -= breakUp * (0.75 * aShape.z * aShape.z + 0.12 * aScatter.x) *
      (0.35 + 0.65 * aShape.y) * reach;

    float tone = aInk.a;
    float wanted = min(uDotCap, uPitch * mix(0.62, 0.94, tone) * pow(scale, 0.9)) * uPixelRatio;
    float devicePx = max(wanted, 1.25);
    float rest = 0.95 - 0.22 * smoothstep(15.0, 22.0, zq) * (1.0 - smoothstep(0.0, 0.4, qd));
    float cover = uMelt < 1.0 ? occlusion(px) : 0.0;
    vColor = aInk.rgb;
    vAlpha = rest * (1.0 - cover) * smoothstep(1.4, 3.4, zq) * uPresence *
      (wanted * wanted) / (devicePx * devicePx);
    vDiscPx = devicePx;

    gl_PointSize = vAlpha > 0.0 ? devicePx + 1.0 : 0.0;
    gl_Position = vec4(px.x / uViewport.x * 2.0 - 1.0, 1.0 - px.y / uViewport.y * 2.0, 0.0, 1.0);
  }
`;

export { TEXT_FRAGMENT_SHADER as ICON_FRAGMENT_SHADER } from "./textShaders";
