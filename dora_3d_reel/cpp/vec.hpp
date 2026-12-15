// Clean 3D vector & quaternion math for C++ character sculpting, meshing, and IK animation.
#pragma once
#include <cmath>
#include <algorithm>

struct V3 {
  float x = 0, y = 0, z = 0;
  constexpr V3() = default;
  constexpr V3(float a, float b, float c) : x(a), y(b), z(c) {}
  V3 operator+(V3 o) const { return {x + o.x, y + o.y, z + o.z}; }
  V3 operator-(V3 o) const { return {x - o.x, y - o.y, z - o.z}; }
  V3 operator-() const { return {-x, -y, -z}; }
  V3 operator*(float s) const { return {x * s, y * s, z * s}; }
  V3 operator/(float s) const { float inv = 1.0f / s; return {x * inv, y * inv, z * inv}; }
  V3& operator+=(V3 o) { x += o.x; y += o.y; z += o.z; return *this; }
  V3& operator-=(V3 o) { x -= o.x; y -= o.y; z -= o.z; return *this; }
};
inline V3 operator*(float s, V3 v) { return v * s; }
inline V3 cmul(V3 a, V3 b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
inline V3 cdiv(V3 a, V3 b) { return {a.x / b.x, a.y / b.y, a.z / b.z}; }
inline V3 cabs(V3 a) { return {std::fabs(a.x), std::fabs(a.y), std::fabs(a.z)}; }
inline V3 cmax(V3 a, float b) { return {std::max(a.x, b), std::max(a.y, b), std::max(a.z, b)}; }
inline float dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float len(V3 a) { return std::sqrt(dot(a, a)); }
inline V3 norm(V3 a) { float l = len(a); return l > 1e-8f ? a / l : V3(0, 1, 0); }
inline float clampf(float x, float a, float b) { return std::max(a, std::min(b, x)); }
inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
inline V3 lerp(V3 a, V3 b, float t) { return a + (b - a) * t; }
inline float smooth01(float x) { x = clampf(x, 0.f, 1.f); return x * x * (3.f - 2.f * x); }
inline float smoother01(float x) { x = clampf(x, 0.f, 1.f); return x * x * x * (x * (x * 6.f - 15.f) + 10.f); }

struct Q {
  float x = 0, y = 0, z = 0, w = 1;
  constexpr Q() = default;
  constexpr Q(float a, float b, float c, float d) : x(a), y(b), z(c), w(d) {}
  Q conj() const { return {-x, -y, -z, w}; }
  Q operator*(Q b) const {
    return {w * b.x + x * b.w + y * b.z - z * b.y,
            w * b.y - x * b.z + y * b.w + z * b.x,
            w * b.z + x * b.y - y * b.x + z * b.w,
            w * b.w - x * b.x - y * b.y - z * b.z};
  }
  V3 rot(V3 v) const {
    V3 u(x, y, z);
    float s = w;
    return u * (2.f * dot(u, v)) + v * (s * s - dot(u, u)) + cross(u, v) * (2.f * s);
  }
};
inline Q qnorm(Q q) {
  float l = std::sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
  return l > 1e-8f ? Q(q.x / l, q.y / l, q.z / l, q.w / l) : Q();
}
inline Q qaxis(V3 axis, float rad) {
  axis = norm(axis);
  float s = std::sin(rad * 0.5f), c = std::cos(rad * 0.5f);
  return qnorm({axis.x * s, axis.y * s, axis.z * s, c});
}
inline Q qeuler(float rx, float ry, float rz) {
  return qnorm(qaxis({0, 1, 0}, ry) * qaxis({1, 0, 0}, rx) * qaxis({0, 0, 1}, rz));
}
inline Q qfromto(V3 a, V3 b) {
  a = norm(a); b = norm(b);
  float d = dot(a, b);
  if (d > 0.99995f) return Q();
  if (d < -0.99995f) {
    V3 ortho = std::fabs(a.x) < 0.8f ? cross(a, {1, 0, 0}) : cross(a, {0, 1, 0});
    return qaxis(ortho, 3.14159265f);
  }
  V3 c = cross(a, b);
  return qnorm({c.x, c.y, c.z, 1.f + d});
}
// Orthonormal frame rotation mapping (f0, u0) -> (f1, u1)
inline Q qframe(V3 f0, V3 u0, V3 f1, V3 u1) {
  f0 = norm(f0); f1 = norm(f1);
  u0 = norm(u0 - f0 * dot(u0, f0));
  u1 = norm(u1 - f1 * dot(u1, f1));
  Q q1 = qfromto(f0, f1);
  V3 u0r = q1.rot(u0);
  V3 cr = cross(u0r, u1);
  float ang = std::atan2(dot(cr, f1), clampf(dot(u0r, u1), -1.f, 1.f));
  return qnorm(qaxis(f1, ang) * q1);
}
