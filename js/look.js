// Shared look: cel shading and ink outlines for everything in the game.
import * as THREE from 'three';

// The cat's coat ('lila', 'negro' or 'naranja'); set before building a Cat.
export const look = { fur: 'lila' };

/* Cel shading:
   two tones with a clean cut, shadows in a cool colour (the ambient light), a brush-stroke edge
   between light and shadow, cast shadows cut the same way, a hard highlight on glossy bits,
   and a light band on the silhouette. Shared numbers live in CEL so the lab can tune them live. */
// Close-up viewers (the album and its thumbnails) turn pieces all the way round, so faces sit right on the light's
// edge, where the brush strokes flip every patch between light and shadow and look like dirt (Mau, 16 dic 2026).
// They draw with a calm brush; the game keeps its own.
export function calmBrush(draw, k = .12) { const b = CEL.uBrush.value; CEL.uBrush.value = k; try { draw(); } finally { CEL.uBrush.value = b; } }
export const CEL = {
  uThr: { value: .02 }, uSoft: { value: .018 }, uBrush: { value: .55 }, uSunMax: { value: 2 },
  uRimT: { value: .7 }, uRim: { value: .45 }, uRimColor: { value: new THREE.Color(0xa9b8ff) },
};
const CEL_HEAD = `
varying vec3 vCelPos;
uniform float uThr, uSoft, uBrush, uSunMax, uRimT, uRim, uSpec;
uniform vec3 uRimColor;
float celSpec = 0.0;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
// Brush strokes: long in one direction, short in the other, fixed to the object in the world.
float celNoise(vec3 p) { vec2 q = vec2(p.x * .7 + p.z * .7 + p.y * .25, p.y); return vn(q * vec2(7., 26.)) * .5 + vn(q * vec2(19., 64.)) * .3 + vn(q * vec2(45., 150.)) * .2; }
`;
const CEL_LIGHT = `
vec3 celIrradiance(vec3 n, IncidentLight L, vec3 v) {
  vec3 c = L.color; float lum = max(c.r, max(c.g, c.b));
  float sh = clamp(lum / max(uSunMax, 1e-4), 0., 1.);
  float br = (celNoise(vCelPos) - .5) * uBrush;
  float lit = smoothstep(uThr - uSoft, uThr + uSoft, dot(n, L.direction) + br)
            * smoothstep(.5 - uSoft * 4., .5 + uSoft * 4., sh + br * .6);
  vec3 h = normalize(L.direction + v);
  celSpec += step(.962 - br * .04, dot(n, h)) * uSpec * lit;
  return (lum > 1e-4 ? c / lum : vec3(0.)) * uSunMax * lit;
}
` + THREE.ShaderChunk.lights_toon_pars_fragment.replace(
  'vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;',
  'vec3 irradiance = celIrradiance( geometryNormal, directLight, geometryViewDir );');
const CEL_RIM = `
{ vec3 vd = isOrthographic ? vec3(0., 0., 1.) : normalize(-vViewPosition);
  float band = smoothstep(uRimT - .025, uRimT + .025, 1. - max(dot(normal, vd), 0.));
  outgoingLight += mix(diffuseColor.rgb, uRimColor, .55) * uRim * band;
  outgoingLight += vec3(celSpec) * .85;
  outgoingLight *= 1. + (celNoise(vCelPos * 1.6 + 3.1) - .5) * .12; } // paint grain
`;
function celMat(color, o, spec) {
  const m = new THREE.MeshToonMaterial({ color, ...o });
  m.userData.spec = spec; // kept so pieces can merge parts that share a material
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, CEL, { uSpec: { value: spec } });
    sh.vertexShader = 'varying vec3 vCelPos;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vCelPos = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = CEL_HEAD + sh.fragmentShader
      .replace('#include <lights_toon_pars_fragment>', CEL_LIGHT)
      .replace('#include <opaque_fragment>', CEL_RIM + '#include <opaque_fragment>');
  };
  return m;
}

// Surface names are kept from the models: shiny ones (glossy, enamel, leather) get the hard highlight.
// Only map, transparency and side pass through; everything else is cel.
export function M(color, o = {}) {
  const { surface = 'soft', ...rest } = o, keep = {};
  for (const k of ['map', 'transparent', 'opacity', 'side', 'alphaTest']) if (k in rest) keep[k] = rest[k];
  return celMat(color, keep, surface === 'glossy' || surface === 'enamel' || surface === 'leather' ? 1 : 0);
}
// Flat, unlit (drawn marks: mouth, happy eyes, decals).
export const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });

const OUT = new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color(0x3b2416) }, w: { value: .016 } },
  vertexShader: 'uniform float w; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * w; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n }',
  side: THREE.BackSide,
});

// A mesh that casts shadow and carries its ink line: an inverted hull in a dark tone of its own colour.
export function part(geo, mat, { line = true, cast = true, w } = {}) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true;
  if (line) {
    const o = new THREE.Mesh(geo, OUT.clone());
    o.material.uniforms.w.value = w || .011;
    if (mat.color) o.material.uniforms.c.value = mat.color.clone().multiplyScalar(.3).lerp(new THREE.Color(0x1d1238), .4);
    m.add(o); m.userData.ink = o;
  }
  return m;
}
// Let a tree go from the GPU: its meshes, its materials and their pictures. What many trees use says so with
// userData.shared (the contact shadow, the textures cached once, the silhouette materials) and stays.
export function free(g) {
  g.traverse(o => {
    o.geometry?.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) { if (m.userData.shared) continue; if (m.map && !m.map.userData.shared) m.map.dispose(); m.dispose(); }
  });
}
export function setGeo(m, geo) { m.geometry.dispose(); m.geometry = geo; if (m.userData.ink) m.userData.ink.geometry = geo; }

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
