// Small vector / quaternion math used by the character builder and the animation solver.
#pragma once
#include <cmath>
#include <algorithm>

struct V3 {
  float x = 0, y = 0, z = 0;
  V3() {}
  V3(float a, float b, float c) : x(a), y(b), z(c) {}
  V3 operator+(const V3& o) const { return {x + o.x, y + o.y, z + o.z}; }
  V3 operator-(const V3& o) const { return {x - o.x, y - o.y, z - o.z}; }
  V3 operator-() const { return {-x, -y, -z}; }
  V3 operator*(float s) const { return {x * s, y * s, z * s}; }
  V3 operator/(float s) const { return {x / s, y / s, z / s}; }
  V3 mul(const V3& o) const { return {x * o.x, y * o.y, z * o.z}; }
  V3& operator+=(const V3& o) { x += o.x; y += o.y; z += o.z; return *this; }
  V3& operator-=(const V3& o) { x -= o.x; y -= o.y; z -= o.z; return *this; }
  V3& operator*=(float s) { x *= s; y *= s; z *= s; return *this; }
};
inline float dot(const V3& a, const V3& b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V3 cross(const V3& a, const V3& b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float len(const V3& a) { return std::sqrt(dot(a, a)); }
inline V3 norm(const V3& a) { float l = len(a); return l > 1e-9f ? a / l : V3(0, 1, 0); }
inline V3 lerp(const V3& a, const V3& b, float t) { return a + (b - a) * t; }
inline float clampf(float v, float a, float b) { return std::max(a, std::min(b, v)); }
inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
inline float smooth01(float t) { t = clampf(t, 0, 1); return t * t * (3 - 2 * t); }
inline float smoother01(float t) { t = clampf(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }

struct Q {
  float x = 0, y = 0, z = 0, w = 1;
  Q() {}
  Q(float a, float b, float c, float d) : x(a), y(b), z(c), w(d) {}
  Q operator*(const Q& b) const {
    return {w * b.x + x * b.w + y * b.z - z * b.y,
            w * b.y - x * b.z + y * b.w + z * b.x,
            w * b.z + x * b.y - y * b.x + z * b.w,
            w * b.w - x * b.x - y * b.y - z * b.z};
  }
  Q conj() const { return {-x, -y, -z, w}; }
  V3 rot(const V3& v) const {
    V3 u(x, y, z);
    V3 t = cross(u, v) * 2.0f;
    return v + t * w + cross(u, t);
  }
};
inline Q qnorm(Q q) { float l = std::sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w); return {q.x / l, q.y / l, q.z / l, q.w / l}; }
inline Q qaxis(V3 a, float ang) { a = norm(a); float s = std::sin(ang * 0.5f); return {a.x * s, a.y * s, a.z * s, std::cos(ang * 0.5f)}; }
// intrinsic order: yaw (Y) then pitch (X) then roll (Z)  -> q = Y * X * Z
inline Q qeuler(float ex, float ey, float ez) { return qaxis({0, 1, 0}, ey) * qaxis({1, 0, 0}, ex) * qaxis({0, 0, 1}, ez); }
inline Q qslerp(Q a, Q b, float t) {
  float d = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  if (d < 0) { b = {-b.x, -b.y, -b.z, -b.w}; d = -d; }
  if (d > 0.9995f) return qnorm({mixf(a.x, b.x, t), mixf(a.y, b.y, t), mixf(a.z, b.z, t), mixf(a.w, b.w, t)});
  float th = std::acos(d), s = std::sin(th);
  float wa = std::sin((1 - t) * th) / s, wb = std::sin(t * th) / s;
  return {a.x * wa + b.x * wb, a.y * wa + b.y * wb, a.z * wa + b.z * wb, a.w * wa + b.w * wb};
}
// shortest rotation taking unit a onto unit b
inline Q qfromto(V3 a, V3 b) {
  a = norm(a); b = norm(b);
  float d = dot(a, b);
  if (d < -0.9999f) { V3 ax = std::fabs(a.x) < 0.9f ? cross(a, {1, 0, 0}) : cross(a, {0, 1, 0}); return qaxis(ax, 3.14159265f); }
  V3 c = cross(a, b);
  return qnorm({c.x, c.y, c.z, 1 + d});
}
// rotation that maps the orthonormal frame (a1, a2) onto (b1, b2): first axis exact, second as close as possible
inline Q qframe(V3 a1, V3 a2, V3 b1, V3 b2) {
  Q q1 = qfromto(a1, b1);
  V3 a2r = q1.rot(a2);
  b1 = norm(b1);
  V3 p = norm(a2r - b1 * dot(a2r, b1));
  V3 t = norm(b2 - b1 * dot(b2, b1));
  float ang = std::atan2(dot(cross(p, t), b1), dot(p, t));
  return qaxis(b1, ang) * q1;
}
