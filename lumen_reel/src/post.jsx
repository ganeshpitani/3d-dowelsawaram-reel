// HDR bloom on lumen emissives -> ACES -> cool technical grade, vignette, grain, whip/flash transitions.
// The hard cut itself always lands on the shot's first frame; whip blur only dresses the 4 frames around it.
import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import { Effect, EffectAttribute, ToneMappingMode, BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { clock } from './clock.js';
import { FILM_END } from './timeline.js';

const frag = /* glsl */`
uniform float whip; uniform vec2 whipDir; uniform float flash; uniform float vig; uniform float grain; uniform float seed;
uniform vec3 tint; uniform float fade; uniform float scan;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  vec3 c = inputColor.rgb;
  if (whip > 0.001) {
    vec3 acc = vec3(0.); float ws = 0.;
    for (int i = -10; i <= 10; i++) { float f = float(i) / 10.; float w = 1. - abs(f) * .55;
      acc += texture2D(inputBuffer, clamp(uv + whipDir * f * whip * .16, vec2(.001), vec2(.999))).rgb * w; ws += w; }
    c = mix(c, acc / ws, clamp(whip * 2.5, 0., 1.));
  }
  c *= tint;
  c = (c - .5) * 1.06 + .5;
  vec2 d = uv - .5; d.x *= .5625;
  c *= 1. - vig * smoothstep(.2, .8, length(d) * 1.3);
  c += (h(uv * 1000.) - .5) * grain;
  c += vec3(.02, .06, .09) * scan * (.5 + .5 * sin(uv.y * 1400.));
  c = mix(c, vec3(.78, .95, 1.), flash);
  outputColor = vec4(clamp(c, 0., 1.) * fade, inputColor.a);
}`;
class Grade extends Effect {
  constructor() {
    super('Grade', frag, {
      attributes: EffectAttribute.CONVOLUTION, blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([['whip', new THREE.Uniform(0)], ['whipDir', new THREE.Uniform(new THREE.Vector2(1, 0))], ['flash', new THREE.Uniform(0)],
        ['vig', new THREE.Uniform(0.34)], ['grain', new THREE.Uniform(0.02)], ['seed', new THREE.Uniform(0)], ['tint', new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ['fade', new THREE.Uniform(1)], ['scan', new THREE.Uniform(0.08)]]),
    });
  }
}
export function Post() {
  const g = useMemo(() => new Grade(), []);
  useFrame(() => {
    const S = clock.shot; if (!S) return;
    const t = clock.t, U = g.uniforms, F = clock.frame;
    let whip = 0, flash = 0, dir = S.whip || [1, 0];
    const dIn = F - S.f0, dOut = S.f1 - 1 - F;          // frames since cut / until next cut
    if (S.f0 > 0 && dIn < 4) { const k = Math.pow(1 - dIn / 4, 2); if (S.tin === 'flash') flash = k * 0.7; else whip = k; }
    if (S.f1 < S.filmFrames && dOut < 3) { const k = Math.pow(1 - dOut / 3, 2) * 0.8; if (S.toutFlash) flash = Math.max(flash, k * 0.5); else whip = Math.max(whip, k); }
    U.get('whip').value = whip; U.get('whipDir').value.set(dir[0], dir[1]); U.get('flash').value = flash;
    U.get('tint').value.fromArray(S.tint || [0.98, 1.0, 1.04]);
    U.get('seed').value = (F * 7.13) % 100;
    U.get('fade').value = 1 - 0.35 * Math.max(0, Math.min(1, (t - (FILM_END - 0.6)) / 0.6));
  });
  return (
    <EffectComposer multisampling={4} disableNormalPass frameBufferType={THREE.HalfFloatType}>
      <Bloom intensity={1.1} luminanceThreshold={0.85} luminanceSmoothing={0.25} mipmapBlur radius={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <primitive object={g} dispose={null} />
    </EffectComposer>
  );
}
