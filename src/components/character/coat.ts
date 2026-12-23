// What a creature is covered in. Fur is the same shape drawn many times, each layer a little
// further out with less of it filled in, so it reads as strands. The wool is bumps in the shape
// itself. Patterns are worked out in the shader from where on the body a point is, so they run
// through the fur.

import * as THREE from 'three'

export type CoatKind = 'smooth' | 'velvet' | 'fluffy' | 'wool'
// Shared by everything on one creature, and changed as it moves
export type Moving = { sway: { value: THREE.Vector3 }; face: { value: THREE.Vector3 } }

const FUR = { fluffy: { long: 0.19, layers: 24, fine: 21 }, velvet: { long: 0.065, layers: 12, fine: 30 } }

export const thickness = (kind: CoatKind) => (kind === 'fluffy' || kind === 'velvet' ? FUR[kind].long : kind === 'wool' ? 0.12 : 0)

const NOISE = /* glsl */ `
float tlHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float tlNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(tlHash(i), tlHash(i + vec3(1,0,0)), f.x), mix(tlHash(i + vec3(0,1,0)), tlHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(tlHash(i + vec3(0,0,1)), tlHash(i + vec3(1,0,1)), f.x), mix(tlHash(i + vec3(0,1,1)), tlHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`

export function coat(
  geometry: THREE.BufferGeometry,
  o: { kind: CoatKind; colour: string; second?: string; pattern?: number; shorter?: number; moving: Moving },
): THREE.InstancedMesh {
  const fur = o.kind === 'fluffy' || o.kind === 'velvet' ? FUR[o.kind] : null
  const layers = fur?.layers ?? 1
  const m = new THREE.MeshPhysicalMaterial({
    color: o.colour,
    roughness: fur ? 0.95 : o.kind === 'wool' ? 0.9 : 0.34,
    clearcoat: o.kind === 'smooth' ? 0.5 : 0,
    clearcoatRoughness: 0.25,
  })
  if (fur || o.kind === 'wool') m.envMapIntensity = 0.75
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uLong: { value: (fur?.long ?? 0) * (o.shorter ?? 1) },
      uLayers: { value: Math.max(1, layers - 1) },
      uBody: { value: o.shorter ? 0 : 1 },
      uFine: { value: fur?.fine ?? 1 },
      uKind: { value: fur ? 1 : o.kind === 'wool' ? 2 : 0 },
      uPattern: { value: o.pattern ?? 0 },
      uSecond: { value: new THREE.Color(o.second ?? '#ffffff') },
      uSway: o.moving.sway,
      uFace: o.moving.face,
    })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float bump;
        uniform float uLong, uLayers, uKind, uBody; uniform vec3 uSway, uFace;
        varying vec3 vAt; varying float vUp;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vAt = position;
        vUp = uKind == 1. ? 1. - float(gl_InstanceID) / uLayers : bump; // outermost first, so what's hidden is skipped
        if (uKind == 1.) {
          // Trimmed short around the face, and hanging down a little everywhere else
          float strand = uLong * mix(.22, 1., smoothstep(.26, .7, distance(position, uFace)));
          // Shorter at the hem, so the feet show
          if (uBody == 1.) strand *= mix(.3, 1., smoothstep(-.1, .42, position.y));
          transformed += normal * strand * vUp + (vec3(0., -.55, 0.) + uSway) * strand * vUp * vUp;
        }`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uKind, uFine, uPattern; uniform vec3 uSecond;
        varying vec3 vAt; varying float vUp;
        ${NOISE}
        float tlPattern(vec3 p) {
          float wob = tlNoise(p * 3.1) - .5;
          if (uPattern == 1.) {
            vec3 q = p * 2.5 + 7., c = floor(q - .5); float near = 9.;
            for (int x = 0; x <= 1; x++) for (int y = 0; y <= 1; y++) for (int z = 0; z <= 1; z++) {
              vec3 k = c + vec3(x, y, z);
              vec3 at = k + .5 + (vec3(tlHash(k), tlHash(k + 19.), tlHash(k + 47.)) - .5) * .55;
              near = min(near, distance(q, at));
            }
            return 1. - smoothstep(.34, .37, near);
          }
          if (uPattern == 2.) return smoothstep(.1, .22, sin(p.y * 13. + wob * 2.6));
          if (uPattern == 3.) return p.z < 0. ? 0. : 1. - smoothstep(.96, 1.02, length(vec2(p.x / .43, (p.y - .34) / .42)));
          if (uPattern == 4.) return 1. - smoothstep(0., .03, p.y - .42 - wob * .34);
          if (uPattern == 5.) return smoothstep(.54, .57, tlNoise(p * 2.3 + 4.));
          return 0.;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uKind == 1. && vUp > 0.) {
          float strand = tlNoise(vAt * uFine) * .72 + tlNoise(vAt * uFine * 2.3) * .28;
          if (strand < mix(.26, .74, vUp)) discard;
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, uSecond, tlPattern(vAt));
        if (uKind == 1.) diffuseColor.rgb *= mix(.66, 1.12, vUp);
        if (uKind == 2.) diffuseColor.rgb *= mix(.55, 1.06, vUp);`)
  }
  m.customProgramCacheKey = () => 'coat'
  const mesh = new THREE.InstancedMesh(geometry, m, layers)
  const same = new THREE.Matrix4()
  for (let i = 0; i < layers; i++) mesh.setMatrixAt(i, same)
  mesh.frustumCulled = false
  return mesh
}
