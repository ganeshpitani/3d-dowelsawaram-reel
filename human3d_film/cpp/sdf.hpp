// Signed-distance primitives and the scene description of one character (body + clothing + hair).
// Every primitive belongs to a bone (used for skin weights) and a material slot.
#pragma once
#include "vec.hpp"
#include <vector>
#include <string>

enum PType { P_SPHERE, P_ELLIPSOID, P_ROUNDCONE, P_ROUNDBOX, P_TORUS, P_GROUP, P_CAPCONE };
enum POp { OP_UNION, OP_SUB, OP_CLOTH };
// material slots (colours are assigned per character in the browser)
enum Mat { M_SKIN = 0, M_HAIR = 1, M_TOP = 2, M_BOTTOM = 3, M_ACCENT = 4, M_SHOE = 5, M_LIPS = 6, M_EXTRA = 7, M_COUNT = 8 };

struct Plane { V3 n; float d; };  // keep where dot(n,p) - d <= 0 ... we store as: value = dot(n,p)-d, kept region value<=0

struct Prim {
  PType type = P_SPHERE;
  POp op = OP_UNION;
  int mat = M_SKIN, bone = 0;
  float k = 0.0f;           // smooth blend radius
  V3 a, b;                  // sphere centre / cone ends
  float r1 = 0, r2 = 0;     // radii
  V3 c;                     // local frame centre (ellipsoid/box/torus)
  Q qinv;                   // world -> local rotation
  V3 s{1, 1, 1};            // ellipsoid radii / box half size
  float round = 0;          // box rounding
  std::vector<Plane> clips; // hard clipping half-spaces (cuffs, hems, hairlines)
  std::vector<int> group;   // P_GROUP: indices of body prims to inflate
  float inflate = 0;        // P_GROUP inflation
  float gk = 0.02f;         // P_GROUP internal blend
  float noiseAmp = 0, noiseFreq = 0; // surface ripple (hair, pleats)
  int noiseKind = 0;        // 0 = isotropic ripple, 1 = vertical pleats, 2 = hair strands
  bool skirt = false;       // skin-weight override for skirts / coat tails / dhoti
  bool bodyPart = true;     // contributes to skin weights
  V3 bc; float br = 1e9f;   // bounding sphere
};

inline float sdSphere(V3 p, V3 c, float r) { return len(p - c) - r; }
inline float sdEllipsoid(V3 p, V3 r) {   // p already local
  float k0 = len(V3(p.x / r.x, p.y / r.y, p.z / r.z));
  float k1 = len(V3(p.x / (r.x * r.x), p.y / (r.y * r.y), p.z / (r.z * r.z)));
  return k1 > 1e-9f ? k0 * (k0 - 1.0f) / k1 : -std::min(r.x, std::min(r.y, r.z));
}
// iq round cone between a and b with radii r1, r2
inline float sdRoundCone(V3 p, V3 a, V3 b, float r1, float r2) {
  V3 ba = b - a; float l2 = dot(ba, ba); float rr = r1 - r2; float a2 = l2 - rr * rr; float il2 = 1.0f / l2;
  V3 pa = p - a; float y = dot(pa, ba); float z = y - l2;
  V3 xv = pa * l2 - ba * y; float x2 = dot(xv, xv);
  float y2 = y * y * l2; float z2 = z * z * l2;
  float k = (rr > 0 ? 1.0f : -1.0f) * rr * rr * x2;
  if ((z > 0 ? 1.0f : -1.0f) * a2 * z2 > k) return std::sqrt(x2 + z2) * il2 - r2;
  if ((y > 0 ? 1.0f : -1.0f) * a2 * y2 < k) return std::sqrt(x2 + y2) * il2 - r1;
  return (std::sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
inline float sdRoundBox(V3 p, V3 b, float r) {
  V3 q(std::fabs(p.x) - b.x + r, std::fabs(p.y) - b.y + r, std::fabs(p.z) - b.z + r);
  V3 m(std::max(q.x, 0.f), std::max(q.y, 0.f), std::max(q.z, 0.f));
  return len(m) + std::min(std::max(q.x, std::max(q.y, q.z)), 0.0f) - r;
}
inline float sdTorus(V3 p, float R, float r) { float qx = std::sqrt(p.x * p.x + p.z * p.z) - R; return std::sqrt(qx * qx + p.y * p.y) - r; }
// capped cone along local y from y=-h (radius r1) to y=+h (radius r2)
inline float sdCapCone(V3 p, float h, float r1, float r2) {
  float qx = std::sqrt(p.x * p.x + p.z * p.z), qy = p.y;
  float k1x = r2, k1y = h, k2x = r2 - r1, k2y = 2 * h;
  float cax = qx - std::min(qx, (qy < 0) ? r1 : r2), cay = std::fabs(qy) - h;
  float t = clampf(((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
  float cbx = qx - k1x + k2x * t, cby = qy - k1y + k2y * t;
  float s = (cbx < 0 && cay < 0) ? -1.f : 1.f;
  return s * std::sqrt(std::min(cax * cax + cay * cay, cbx * cbx + cby * cby));
}
inline float smin(float a, float b, float k) {
  if (k <= 0) return std::min(a, b);
  float h = std::max(k - std::fabs(a - b), 0.0f) / k;
  return std::min(a, b) - h * h * k * 0.25f;
}
inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }

inline float hash3(int x, int y, int z) {
  unsigned h = (unsigned)(x * 374761393 + y * 668265263 + z * 2147483647u);
  h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16;
  return (h & 0xffffff) / float(0xffffff);
}
inline float vnoise(V3 p) {
  int ix = (int)std::floor(p.x), iy = (int)std::floor(p.y), iz = (int)std::floor(p.z);
  float fx = p.x - ix, fy = p.y - iy, fz = p.z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  float v = 0;
  for (int dz = 0; dz < 2; dz++) for (int dy = 0; dy < 2; dy++) for (int dx = 0; dx < 2; dx++) {
    float w = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
    v += w * hash3(ix + dx, iy + dy, iz + dz);
  }
  return v * 2 - 1;
}

struct Bone { std::string name; int parent; V3 pos; };

struct Character {
  std::string name;
  std::vector<Bone> bones;
  std::vector<Prim> prims;
  V3 eyeL, eyeR; float eyeR_ = 0.012f;   // eyeball centres (rest, world)
  V3 bmin, bmax;
  int boneIndex(const std::string& n) const { for (size_t i = 0; i < bones.size(); i++) if (bones[i].name == n) return (int)i; return -1; }
};

float primValue(const Character& ch, const Prim& pr, V3 p);

inline float primRaw(const Character& ch, const Prim& pr, V3 p) {
  float d = 1e9f;
  switch (pr.type) {
    case P_SPHERE: d = sdSphere(p, pr.a, pr.r1); break;
    case P_ELLIPSOID: { V3 l = pr.qinv.rot(p - pr.c); d = sdEllipsoid(l, pr.s); } break;
    case P_ROUNDCONE: d = sdRoundCone(p, pr.a, pr.b, pr.r1, pr.r2); break;
    case P_ROUNDBOX: { V3 l = pr.qinv.rot(p - pr.c); d = sdRoundBox(l, pr.s, pr.round); } break;
    case P_TORUS: { V3 l = pr.qinv.rot(p - pr.c); d = sdTorus(l, pr.r1, pr.r2); } break;
    case P_CAPCONE: { V3 l = pr.qinv.rot(p - pr.c); l = V3(l.x / pr.s.x, l.y, l.z / pr.s.z); d = sdCapCone(l, pr.r1 * 0 + pr.s.y, pr.r1, pr.r2) * std::min(pr.s.x, pr.s.z); } break;
    case P_GROUP: {
      d = 1e9f;
      for (int gi : pr.group) d = smin(d, primValue(ch, ch.prims[gi], p), pr.gk);
      d -= pr.inflate;
    } break;
  }
  return d;
}

inline float primValue(const Character& ch, const Prim& pr, V3 p) {
  float d = primRaw(ch, pr, p);
  if (pr.noiseAmp > 0) {
    if (pr.noiseKind == 0) d += pr.noiseAmp * vnoise(p * pr.noiseFreq);
    else if (pr.noiseKind == 1) d += pr.noiseAmp * std::sin(std::atan2(p.x - pr.c.x, p.z - pr.c.z) * pr.noiseFreq);
    else d += pr.noiseAmp * (0.6f * std::sin(p.x * pr.noiseFreq + 3.0f * vnoise(p * 30.f)) + 0.4f * vnoise(p * pr.noiseFreq * 0.5f));
  }
  for (const Plane& pl : pr.clips) d = std::max(d, dot(pl.n, p) - pl.d);
  return d;
}
