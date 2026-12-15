// Post-processing pipeline: ACES Filmic tone mapping, controlled soft bloom,
// warm cinema color grading, vignette, subtle film grain, and seamless cross-shot transitions.
import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import { Effect, EffectAttribute, ToneMappingMode, BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { clock } from './clock.js';

const frag = /* glsl */`
uniform float whip; uniform vec2 whipDir; uniform float flash; uniform float vig; uniform float grain;
uniform float seed; uniform vec3 tint; uniform float fade; uniform float contrast; uniform float sat;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  vec3 c = inputColor.rgb;
  if (whip > 0.001) {
    vec3 acc = vec3(0.0); float wsum = 0.0;
    for (int i = -10; i <= 10; i++) {
      float f = float(i) / 10.0;
      float w = 1.0 - abs(f) * 0.55;
      vec2 suv = clamp(uv + whipDir * f * whip * 0.16, vec2(0.001), vec2(0.999));
      acc += texture2D(inputBuffer, suv).rgb * w;
      wsum += w;
    }
    c = mix(c, acc / wsum, clamp(whip * 2.5, 0.0, 1.0));
  }
  c *= tint;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, sat);
  c = (c - 0.5) * contrast + 0.5;
  vec2 d = uv - 0.5; d.x *= 0.5625;
  c *= 1.0 - vig * smoothstep(0.22, 0.78, length(d) * 1.28);
  c += (h(uv * 1000.0) - 0.5) * grain;
  c = mix(c, vec3(0.98, 0.94, 0.86), flash);
  outputColor = vec4(clamp(c, 0.0, 1.0) * fade, inputColor.a);
}`;

class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', frag, {
      attributes: EffectAttribute.CONVOLUTION,
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([
        ['whip', new THREE.Uniform(0)], ['whipDir', new THREE.Uniform(new THREE.Vector2(1, 0))], ['flash', new THREE.Uniform(0)],
        ['vig', new THREE.Uniform(0.28)], ['grain', new THREE.Uniform(0.022)], ['seed', new THREE.Uniform(0)],
        ['tint', new THREE.Uniform(new THREE.Vector3(1, 1, 1))], ['fade', new THREE.Uniform(1)],
        ['contrast', new THREE.Uniform(1.04)], ['sat', new THREE.Uniform(1.05)],
      ]),
    });
  }
}

export function Post() {
  const grade = useMemo(() => new GradeEffect(), []);
  useFrame(() => {
    const S = clock.shot;
    if (!S) return;
    const t = clock.t, U = grade.uniforms;
    let whip = 0, flash = 0, dir = [1, 0];
    const dIn = t - S.start, dOut = S.end - t;
    const tin = S.tin || 'whip', tout = S.tout || 'whip';
    if (dIn < 0.20 && S.start > 0) {
      const k = Math.pow(1 - dIn / 0.20, 2);
      if (tin === 'flash') flash = k * 0.65;
      else if (tin === 'fade') flash = 0;
      else { whip = k; dir = S.whipIn || [1, 0]; }
    }
    if (dOut < 0.20 && S.end < 87.9) {
      const k = Math.pow(1 - dOut / 0.20, 2);
      if (tout === 'flash') flash = Math.max(flash, k * 0.65);
      else if (tout === 'fade') flash = 0;
      else { whip = Math.max(whip, k); dir = S.whipOut || S.whipIn || [1, 0]; }
    }
    U.get('whip').value = whip;
    U.get('whipDir').value.set(dir[0], dir[1]);
    U.get('flash').value = flash;
    const g = S.grade || {};
    U.get('tint').value.fromArray(g.tint || [1.0, 0.99, 0.96]);
    U.get('vig').value = g.vig ?? 0.28;
    U.get('contrast').value = g.contrast ?? 1.04;
    U.get('sat').value = g.sat ?? 1.05;
    U.get('grain').value = 0.020;
    U.get('seed').value = (clock.frame * 7.13) % 100;
    U.get('fade').value = S.name === 'viewer' ? 1 : Math.min(1, (t + 0.08) / 0.35, Math.max(0, (87.95 - t) / 0.85));
    if (g.fn) g.fn(clock.local, U);
  });
  return (
    <EffectComposer multisampling={4} disableNormalPass>
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Bloom intensity={0.14} luminanceThreshold={0.94} luminanceSmoothing={0.22} mipmapBlur />
      <primitive object={grade} dispose={null} />
    </EffectComposer>
  );
}
