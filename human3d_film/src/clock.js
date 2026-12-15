// The single film clock. renderFrame(f) sets it; every component reads it inside useFrame.
export const clock = { t: 0, frame: 0, fps: 30, local: 0 };
