// Shared look: cel shading and ink outlines for everything in the game.
import * as THREE from 'three';

// The cat's coat ('lila', 'negro' or 'naranja'); set before building a Cat.
// style: 'cel' (the game) or 'toy' (experiment in dev/juguete.html); read when materials are built.
// round: in 'toy', how much rounder roundBox makes its edges (props.js).
export const look = { fur: 'lila', style: 'cel', round: 0 };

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
  for (const k of ['map', 'transparent', 'opacity', 'side']) if (k in rest) keep[k] = rest[k];
  if (look.style === 'toy') return toyMat(color, keep, surface, rest);
  return celMat(color, keep, surface === 'glossy' || surface === 'enamel' || surface === 'leather' ? 1 : 0);
}

/* Toy look (experiment, dev/juguete.html; the game stays cel): soft physical shading, no ink line.
   Shadows keep the object's own hue instead of going brown/grey, a soft light rim on the silhouette,
   and a little darkening near the floor so pieces sit down. Needs scene.environment to shine. */
const TOY_ROUGH = { glossy: .22, enamel: .3, leather: .42, soft: .55, paper: .7, cardboard: .62, fabric: .85, fur: .7 };
let toyGrain;
function grainTex() { // fine speckle used as a bump on matte surfaces, so they read as a material, not plastic
  if (toyGrain) return toyGrain;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 20 + (Math.random() < .02 ? 40 : 0); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); toyGrain = new THREE.CanvasTexture(c); toyGrain.wrapS = toyGrain.wrapT = THREE.RepeatWrapping; toyGrain.repeat.set(3, 3);
  return toyGrain;
}
export const TOY = { uShade: { value: .6 }, uRim: { value: .22 }, uAO: { value: .3 } };
function toyMat(color, keep, surface, rest) {
  const shiny = surface === 'glossy' || surface === 'enamel' || surface === 'leather';
  const soft = surface === 'fur' || surface === 'fabric';
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: TOY_ROUGH[surface] ?? .55, metalness: Math.min(rest.metalness ?? 0, .5),
    clearcoat: shiny ? 1 : .25, clearcoatRoughness: shiny ? .12 : .4,
    sheen: soft ? .35 : 0, sheenRoughness: .5, sheenColor: rest.sheenColor ?? 0xffffff,
    ...keep,
  });
  if (surface === 'cardboard' || surface === 'paper' || surface === 'fabric') { m.bumpMap = grainTex(); m.bumpScale = .6; }
  m.userData.spec = shiny ? 1 : 0;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, TOY);
    sh.vertexShader = 'varying vec3 vToyPos;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vToyPos = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vToyPos;\nuniform float uShade, uRim, uAO;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
{ vec3 base = diffuseColor.rgb;
  float l = dot(outgoingLight, vec3(.299, .587, .114)), bl = max(dot(base, vec3(.299, .587, .114)), 1e-3);
  // Shade in the object's own hue: same brightness, base colour pushed a bit more saturated.
  vec3 hue = base / bl; hue = mix(vec3(1.), hue, 1.25);
  outgoingLight = mix(outgoingLight, max(hue * l, 0.), uShade * (1. - smoothstep(.05, .7, l / bl)));
  vec3 vd = isOrthographic ? vec3(0., 0., 1.) : normalize(-vViewPosition);
  float fr = pow(1. - clamp(dot(normal, vd), 0., 1.), 3.);
  outgoingLight += mix(base, vec3(1.), .55) * uRim * fr;
  // Near the floor a soft occlusion, tinted with the base colour.
  float ao = 1. - uAO * (1. - smoothstep(0., .28, vToyPos.y));
  outgoingLight *= mix(base * .8 + .2, vec3(1.), ao);
}
#include <opaque_fragment>`);
  };
  return m;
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
  if (line && look.style !== 'toy') {
    const o = new THREE.Mesh(geo, OUT.clone());
    o.material.uniforms.w.value = w || .011;
    if (mat.color) o.material.uniforms.c.value = mat.color.clone().multiplyScalar(.3).lerp(new THREE.Color(0x1d1238), .4);
    m.add(o); m.userData.ink = o;
  }
  return m;
}
export function setGeo(m, geo) { m.geometry.dispose(); m.geometry = geo; if (m.userData.ink) m.userData.ink.geometry = geo; }

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
