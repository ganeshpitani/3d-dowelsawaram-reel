// Character inspection studio: verifies C++ multi-layer human faces, collars, garments, hands, and motion.
import React from 'react';
import { Env, Sun, Cam, ActorNode, useActor } from '../props.jsx';
import { Room } from '../sets.jsx';
import { plaster, tiles } from '../textures.js';

export function Viewer() {
  const cotton = useActor('cotton', 'cotton', a => a.play('idle', 0).play('present', 2.0));
  const woman  = useActor('woman',  'woman',  a => a.play('namaste', 0.4));
  const farmer = useActor('farmer', 'farmer', a => a.play('idle2', 0));
  const officer= useActor('officer','officer',a => a.play('crossShake', 0));

  return (<>
    <Env intensity={0.45} bg={0x221b15} />
    <hemisphereLight args={[0xfff2e0, 0x4a3525, 0.55]} />
    <Sun pos={[3.5, 4.5, 4.5]} target={[0, 1.3, 0]} intensity={2.6} color={0xfff0dc} size={5} />
    <directionalLight position={[-3.5, 3.0, -2.5]} intensity={1.1} color={0xdbe8ff} />
    <Room w={5.2} d={4.0} h={3.2} wall={plaster(0xdfd3be, 0xb8a689, 4)} floor={tiles(0x7c3828, 0x542318, 19, 5)} beams={false} />
    <ActorNode actor={cotton}  pos={[-0.55, 0, 0]} rotY={0.18} />
    <ActorNode actor={woman}   pos={[ 0.55, 0, 0]} rotY={-0.18} />
    <ActorNode actor={farmer}  pos={[-1.25, 0, -0.55]} rotY={0.32} />
    <ActorNode actor={officer} pos={[ 1.25, 0, -0.55]} rotY={-0.32} />
    <Cam fn={(t) => {
      // Frame 0: close-up portrait of Cotton; Frame 2: close-up portrait of Woman; Frame 30: full cast 4-shot; Frame 75: Cotton presenting gesture
      if (t < 0.05) return { pos: [-0.40, 1.63, 0.72], look: [-0.55, 1.60, 0], fov: 28 };
      if (t < 0.12) return { pos: [ 0.40, 1.45, 0.75], look: [ 0.55, 1.42, 0], fov: 28 };
      if (t < 1.50) return { pos: [ 0.0,  1.15, 4.30], look: [ 0.0,  0.98, -0.2], fov: 44 };
      return { pos: [-0.20, 1.35, 2.05], look: [-0.52, 1.24, 0.05], fov: 36 };
    }} />
  </>);
}
