import React from 'react';
import { Env, Sun, Cam, ActorNode, useActor } from '../props.jsx';
import { plaster, wood, repeat } from '../textures.js';
import { track } from '../lib.js';

const P = new URLSearchParams(location.search);
export function Viewer() {
  const names = (P.get('cast') || 'cotton,woman,farmer,officer').split(',');
  const clip = P.get('clip') || 'idle';
  const cam = (P.get('cam') || 'full');
  const actors = names.map((n, i) => {
    const [mesh, pal] = n.split(':');
    return useActor(mesh, pal || mesh, a => a.play(clip, 0.0, { fade: 0.01 }), { seed: i * 2.3 });
  });
  const w = plaster(0xe9dcc3, 0xbfa883, 2), f = wood(0x7a5030, 0x40261a, 4, 6);
  const wr = repeat(w, 3, 2), fr = repeat(f, 4, 4);
  const n = names.length;
  return (<>
    <Env kind="room" intensity={0.55} bg={0x2a2420} />
    <Sun pos={[3, 6, 5]} intensity={3.2} size={4} />
    <hemisphereLight args={[0xfff4e6, 0x6a4a30, 0.5]} />
    <mesh position={[0, 2, -1.5]} receiveShadow><planeGeometry args={[10, 5]} /><meshStandardMaterial {...wr} roughness={0.9} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 10]} /><meshStandardMaterial {...fr} roughness={0.6} /></mesh>
    {actors.map((a, i) => <ActorNode key={i} actor={a} pos={[(i - (n - 1) / 2) * 0.9, 0, 0]} rotY={+(P.get('rot') || 0)} />)}
    <Cam fn={t => cam === 'face' ? { pos: [(+P.get('fx') || 0), 1.62, 0.75], look: [(+P.get('fx') || 0), 1.6, 0], fov: 30 }
      : cam === 'side' ? { pos: [3.5, 1.1, 1.0], look: [0, 0.9, 0], fov: 35 }
      : { pos: [0, 1.1, 2.2 + n * 0.9], look: [0, 0.9, 0], fov: 35 }} />
  </>);
}
