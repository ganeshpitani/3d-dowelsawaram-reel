// Camera rig: animate the rig (target, lookAtOffset, boomLength, boomYaw, boomPitch, fov), never the raw camera.
import * as THREE from 'three';

const D2R = Math.PI / 180;
export class CameraRig {
  constructor(camera) {
    this.camera = camera; this.target = new THREE.Vector3(); this.lookAtOffset = new THREE.Vector3();
    this.boomLength = 2.47; this.boomYaw = 0; this.boomPitch = 0; this.fov = 40;
  }
  apply() {
    const c = this.camera, y = this.boomYaw * D2R, p = this.boomPitch * D2R;
    c.fov = this.fov; c.updateProjectionMatrix();
    c.position.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(this.boomLength).add(this.target);
    const right = new THREE.Vector3(Math.cos(y), 0, -Math.sin(y));
    const look = this.target.clone().addScaledVector(right, this.lookAtOffset.x).add(new THREE.Vector3(0, this.lookAtOffset.y, 0));
    c.lookAt(look); c.updateMatrixWorld(true);
  }
  screen(pt) { const v = pt.clone().project(this.camera); return { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5 }; }
  // rule-of-thirds lock: solve lookAtOffset.x so the subject projects to screenX
  lockThirds(subject, screenX) {
    for (let i = 0; i < 4; i++) {
      this.apply();
      const ndc = subject.clone().project(this.camera).x, want = screenX * 2 - 1;
      const k = this.boomLength * Math.tan(this.fov * D2R / 2) * this.camera.aspect;
      this.lookAtOffset.x += (ndc - want) * k;
    }
    this.apply();
  }
}
export const distFor = (h, fov) => h / (2 * Math.tan(fov * D2R / 2)); // d = h / (2 tan(fov/2))
