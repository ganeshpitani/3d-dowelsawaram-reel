// Multi-layer Signed Distance Field primitives for clean anatomical + garment sub-meshes.
#pragma once
#include "vec.hpp"
#include <vector>
#include <string>

enum MatId {
  M_SKIN = 0,
  M_HAIR = 1,
  M_TOP = 2,
  M_BOTTOM = 3,
  M_ACCENT = 4,
  M_SHOE = 5,
  M_LIPS = 6,
  M_EXTRA = 7,
  M_COUNT = 8
};

enum PType { P_SPHERE, P_ROUNDCONE, P_ELLIPSOID, P_ROUNDBOX, P_TORUS, P_CAPCONE, P_GROUP };
enum POp { OP_UNION, OP_SUB };

inline float smin(float a, float b, float k) {
  if (k <= 1e-5f) return std::min(a, b);
  float h = std::max(k - std::fabs(a - b), 0.f) / k;
  return std::min(a, b) - h * h * k * 0.25f;
}
inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }

// Deterministic 3D value noise for subtle cloth folds and hair texture
inline float hash3(int x, int y, int z) {
  int n = x * 374761393 + y * 668265263 + z * 2147483647;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) & 0x7fffffff) / float(0x7fffffff);
}
inline float vnoise(V3 p) {
  int ix = (int)std::floor(p.x), iy = (int)std::floor(p.y), iz = (int)std::floor(p.z);
  float fx = p.x - ix, fy = p.y - iy, fz = p.z - iz;
  fx = fx * fx * (3.f - 2.f * fx);
  fy = fy * fy * (3.f - 2.f * fy);
  fz = fz * fz * (3.f - 2.f * fz);
  auto H = [&](int dx, int dy, int dz) { return hash3(ix + dx, iy + dy, iz + dz); };
  float c00 = mixf(H(0,0,0), H(1,0,0), fx), c10 = mixf(H(0,1,0), H(1,1,0), fx);
  float c01 = mixf(H(0,0,1), H(1,0,1), fx), c11 = mixf(H(0,1,1), H(1,1,1), fx);
  return mixf(mixf(c00, c10, fy), mixf(c01, c11, fy), fz) * 2.f - 1.f;
}

struct Plane {
  V3 n;
  float d = 0;
  float bevel = 0.004f; // smooth bevel radius so clipped hems have soft rolled edges!
};

struct Bone {
  std::string name;
  int parent = -1;
  V3 pos;
};

struct Prim {
  PType type = P_SPHERE;
  POp op = OP_UNION;
  int layer = M_SKIN;     // Each layer (0..M_COUNT-1) is meshed cleanly as its own smooth sub-mesh!
  int bone = 0;
  bool bodyPart = true;   // Contributes to skeletal skin-weight field
  bool skirt = false;     // Uses hip+thigh blend override
  V3 a, b, c, s;
  float r1 = 0, r2 = 0, round = 0, k = 0.02f;
  Q qinv;
  std::vector<int> group;
  float inflate = 0, gk = 0.03f;
  float shellThick = 0;   // If > 0, turns solid into a smooth hollow shell of half-thickness shellThick
  float noiseAmp = 0, noiseFreq = 0;
  int noiseKind = 0;      // 0 = isotropic, 1 = vertical pleats, 2 = hair strands
  std::vector<Plane> clips;
  V3 bc; float br = 0;
};

struct Character {
  std::string name;
  std::vector<Bone> bones;
  std::vector<Prim> prims;
  V3 eyeL, eyeR;
  float eyeR_ = 0.012f;
  V3 bmin, bmax;
  int boneIndex(const std::string& n) const {
    for (size_t i = 0; i < bones.size(); i++) if (bones[i].name == n) return (int)i;
    return -1;
  }
};

inline float sdRoundCone(V3 p, V3 a, V3 b, float r1, float r2) {
  V3 ba = b - a;
  float l2 = dot(ba, ba);
  if (l2 < 1e-8f) return len(p - a) - r1;
  float rr = r1 - r2;
  float a2 = l2 - rr * rr;
  if (a2 <= 1e-8f) return len(p - a) - std::max(r1, r2);
  float il2 = 1.f / l2;
  V3 pa = p - a;
  float y = dot(pa, ba);
  float z = y - l2;
  V3 x2v = pa * l2 - ba * y;
  float x2 = dot(x2v, x2v);
  float y2 = y * y * l2;
  float z2 = z * z * l2;
  float k = (rr >= 0.f ? 1.f : -1.f) * rr * rr * x2;
  if ((z > 0.f ? 1.f : -1.f) * a2 * z2 > k) return std::sqrt(x2 + z2) * il2 - r2;
  if ((y > 0.f ? 1.f : -1.f) * a2 * y2 < k) return std::sqrt(x2 + y2) * il2 - r1;
  return (std::sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

inline float sdEllipsoid(V3 p, V3 r) {
  V3 pr = cdiv(p, r);
  float k0 = len(pr);
  if (k0 < 1e-6f) return -std::min(r.x, std::min(r.y, r.z));
  float k1 = len(cdiv(p, cmul(r, r)));
  return k0 * (k0 - 1.f) / k1;
}

inline float sdRoundBox(V3 p, V3 b, float r) {
  V3 q = cabs(p) - b;
  return len(cmax(q, 0.f)) + std::min(std::max(q.x, std::max(q.y, q.z)), 0.f) - r;
}

inline float sdTorus(V3 p, float R, float r) {
  float qx = std::sqrt(p.x * p.x + p.z * p.z) - R;
  return std::sqrt(qx * qx + p.y * p.y) - r;
}

inline float sdCapCone(V3 p, float h, float r1, float r2) {
  float qx = std::sqrt(p.x * p.x + p.z * p.z), qy = p.y;
  float k1x = r2, k1y = h;
  float k2x = r2 - r1, k2y = 2.f * h;
  float cax = qx - std::min(qx, qy < 0.f ? r1 : r2);
  float cay = std::fabs(qy) - h;
  float t = clampf(((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y), 0.f, 1.f);
  float cbx = qx - k1x + k2x * t;
  float cby = qy - k1y + k2y * t;
  float s = (cbx < 0.f && cay < 0.f) ? -1.f : 1.f;
  return s * std::sqrt(std::min(cax * cax + cay * cay, cbx * cbx + cby * cby));
}

inline float primRaw(const Character& ch, const Prim& pr, V3 p) {
  switch (pr.type) {
    case P_SPHERE: return len(p - pr.a) - pr.r1;
    case P_ROUNDCONE: return sdRoundCone(p, pr.a, pr.b, pr.r1, pr.r2);
    case P_ELLIPSOID: return sdEllipsoid(pr.qinv.rot(p - pr.c), pr.s);
    case P_ROUNDBOX: return sdRoundBox(pr.qinv.rot(p - pr.c), pr.s, pr.round);
    case P_TORUS: return sdTorus(pr.qinv.rot(p - pr.c), pr.r1, pr.r2);
    case P_CAPCONE: {
      V3 q = p - pr.c;
      float sc = std::min(pr.s.x, pr.s.z);
      q.x /= pr.s.x; q.z /= pr.s.z;
      return sdCapCone(q, pr.s.y, pr.r1, pr.r2) * sc;
    }
    case P_GROUP: {
      float d = 1e9f;
      for (int idx : pr.group) {
        const Prim& g = ch.prims[idx];
        float lb = len(p - g.bc) - g.br;
        if (lb > d + pr.gk + pr.inflate) continue;
        d = smin(d, primRaw(ch, g, p), pr.gk);
      }
      return d - pr.inflate;
    }
  }
  return 1e9f;
}

inline float primValue(const Character& ch, const Prim& pr, V3 p) {
  float d = primRaw(ch, pr, p);
  if (pr.noiseAmp > 0.f && std::fabs(d) < pr.noiseAmp * 5.f + 0.025f) {
    if (pr.noiseKind == 1) {
      float ang = std::atan2(p.x, p.z);
      d += pr.noiseAmp * std::sin(ang * pr.noiseFreq + 0.7f * std::sin(p.y * 12.f));
    } else if (pr.noiseKind == 2) {
      d += pr.noiseAmp * vnoise(V3(p.x * pr.noiseFreq, p.y * pr.noiseFreq * 0.45f, p.z * pr.noiseFreq));
    } else {
      d += pr.noiseAmp * vnoise(p * pr.noiseFreq);
    }
  }
  for (const Plane& pl : pr.clips) {
    d = smax(d, dot(pl.n, p) - pl.d, pl.bevel);
  }
  return d;
}
