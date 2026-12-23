// Flat colour with one crisp edge of shade, like a cut-paper illustration. Nothing is lit, so
// colours come out exactly as they're written and match the rest of the page.

import * as THREE from 'three'

export const STRIPES = 1, SPOTS = 2, BLOCK = 3

export type Paint = THREE.MeshBasicMaterialParameters & {
  shade?: boolean // off for things that should be a single shape
  pattern?: number
  second?: string
}

export function flat(color: THREE.ColorRepresentation, { shade = true, pattern = 0, second = '#ffffff', ...o }: Paint = {}) {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o })
  if (!shade && !pattern) return m
  m.defines = { ...m.defines, PATTERN: pattern, SHADE: shade ? 1 : 0 }
  m.onBeforeCompile = (s) => {
    s.uniforms.uSecond = { value: new THREE.Color(second) }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vFacing;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vFacing = normalMatrix * normal;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAt; varying vec3 vFacing; uniform vec3 uSecond;
        float inside(float d) { float w = fwidth(d); return 1. - smoothstep(-w, w, d); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        #if PATTERN > 0
          float d = 9.;
          #if PATTERN == ${STRIPES}
            d = abs(fract(vAt.y / .22 + .3) - .5) * .22 - .052;
          #elif PATTERN == ${SPOTS}
            // Every other row is moved along by half
            float row = floor(vAt.y / .19);
            float along = fract(vAt.x / .26 + mod(row, 2.) * .5) - .5;
            d = length(vec2(along * .26, (fract(vAt.y / .19) - .5) * .19)) - .05;
          #elif PATTERN == ${BLOCK}
            d = vAt.y - .28;
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, uSecond, inside(d));
        #endif
        #if SHADE == 1
          vec3 facing = normalize(vFacing) * (gl_FrontFacing ? 1. : -1.);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.8, .78, .86), inside(dot(facing, normalize(vec3(-.62, .42, .66))) - .16));
        #endif`)
  }
  m.customProgramCacheKey = () => `flat${pattern}${shade}`
  return m
}
