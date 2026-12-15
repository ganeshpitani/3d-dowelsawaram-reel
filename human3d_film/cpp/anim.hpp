// Procedural character animation: FK rig, analytic two-bone IK, keyed controls with smooth easing,
// breathing / weight-shift / micro-motion layers. Produces per-frame local bone quaternions.
#pragma once
#include "sdf.hpp"
#include <map>
#include <functional>
#include <cstdio>

struct Rig {
  std::vector<Bone> B; int NB = 0;
  std::map<std::string, int> id;
  std::vector<V3> off;   // rest offset from parent
  int operator[](const std::string& n) const { auto it = id.find(n); if (it == id.end()) { fprintf(stderr, "rig: no bone %s\n", n.c_str()); exit(1); } return it->second; }
  V3 rest(const std::string& n) const { return B[(*this)[n]].pos; }
  void init(const std::vector<Bone>& bones) {
    B = bones; NB = (int)B.size(); off.resize(NB);
    for (int i = 0; i < NB; i++) { id[B[i].name] = i; off[i] = B[i].parent >= 0 ? B[i].pos - B[B[i].parent].pos : B[i].pos; }
  }
};

struct Pose {
  std::vector<Q> L; V3 root;
  std::vector<Q> W; std::vector<V3> P;
  const Rig* r = nullptr;
  void init(const Rig& rig) { r = &rig; L.assign(rig.NB, Q()); root = V3(); }
  void fk() {
    W.resize(r->NB); P.resize(r->NB);
    for (int i = 0; i < r->NB; i++) {
      int p = r->B[i].parent;
      if (p < 0) { W[i] = L[i]; P[i] = r->off[i] + root; }
      else { W[i] = W[p] * L[i]; P[i] = P[p] + W[p].rot(r->off[i]); }
    }
  }
  Q& operator()(const std::string& n) { return L[(*r)[n]]; }
  void e(const std::string& n, float x, float y, float z) { L[(*r)[n]] = qeuler(x, y, z); }
  void pre(const std::string& n, Q q) { Q& l = L[(*r)[n]]; l = q * l; }
  V3 pos(const std::string& n) { return P[(*r)[n]]; }
  Q wrot(const std::string& n) { return W[(*r)[n]]; }
  // point given in the frame of a bone (rest-aligned axes)
  V3 in(const std::string& n, V3 o) { int i = (*r)[n]; return P[i] + W[i].rot(o); }
  V3 dir(const std::string& n, V3 d) { return W[(*r)[n]].rot(d); }
};

// ---------------------------------------------------------------- IK
inline void ik2(Pose& p, const std::string& u, const std::string& m, const std::string& e, V3 target, V3 pole, V3 restPole) {
  const Rig& R = *p.r;
  p.fk();
  int iu = R[u], im = R[m], ie = R[e];
  V3 a = p.P[iu];
  float L1 = len(R.B[im].pos - R.B[iu].pos), L2 = len(R.B[ie].pos - R.B[im].pos);
  V3 rdU = norm(R.B[im].pos - R.B[iu].pos), rdL = norm(R.B[ie].pos - R.B[im].pos);
  V3 tv = target - a; float d = clampf(len(tv), 0.05f, (L1 + L2) * 0.9995f); V3 dir = norm(tv);
  float cosA = clampf((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sinA = std::sqrt(1 - cosA * cosA);
  V3 pp = pole - dir * dot(pole, dir); if (len(pp) < 1e-4f) pp = V3(0, 0, 1); pp = norm(pp);
  V3 E = a + dir * (L1 * cosA) + pp * (L1 * sinA);
  V3 T = a + dir * d;
  Q Wu = qframe(rdU, restPole, norm(E - a), pp);
  V3 ldir = norm(T - E);
  V3 pp2 = pp - ldir * dot(pp, ldir); if (len(pp2) < 1e-4f) pp2 = pp; pp2 = norm(pp2);
  Q Wl = qframe(rdL, restPole, ldir, pp2);
  int par = R.B[iu].parent;
  Q Wp = par >= 0 ? p.W[par] : Q();
  p.L[iu] = qnorm(Wp.conj() * Wu);
  p.L[im] = qnorm(Wu.conj() * Wl);
  p.fk();
}
inline float sgn(const std::string& s) { return s == "L" ? 1.f : -1.f; }
inline void armIK(Pose& p, const std::string& s, V3 target, V3 pole) { ik2(p, "arm" + s, "fore" + s, "hand" + s, target, norm(pole), V3(0, 0, -1)); }
inline void legIK(Pose& p, const std::string& s, V3 target, V3 pole) { ik2(p, "thigh" + s, "shin" + s, "foot" + s, target, norm(pole), V3(0, 0, 1)); }
// orient hand in world: finger direction + palm normal
inline void handAim(Pose& p, const std::string& s, V3 fingerDir, V3 palmN) {
  const Rig& R = *p.r;
  p.fk();
  V3 rd = norm(R.rest("fing" + s) - R.rest("hand" + s));
  V3 rp = norm(V3(-sgn(s) * 0.707f, -0.707f, 0)); rp = norm(rp - rd * dot(rp, rd));
  Q Wh = qframe(rd, rp, norm(fingerDir), norm(palmN));
  p("hand" + s) = qnorm(p.wrot("fore" + s).conj() * Wh);
  p.fk();
}
// finger curl (0 = straight, 1 = fist)
inline void curl(Pose& p, const std::string& s, float c, float thumb = -1) {
  float sx = sgn(s);
  V3 ax(0, 0, -sx);
  p("fing" + s) = qaxis(ax, c * 1.35f);
  p("fingB" + s) = qaxis(ax, c * 1.5f);
  if (thumb < 0) thumb = c * 0.6f;
  p("thumb" + s) = qaxis(V3(0, 1, 0), -sx * thumb * 0.6f) * qaxis(ax, thumb * 0.5f);
}
// head/neck aim (yaw, pitch in radians), split between neck and head
inline void look(Pose& p, float yaw, float pitch, float roll = 0) {
  p.pre("neck", qeuler(pitch * 0.4f, yaw * 0.4f, roll * 0.5f));
  p.pre("head", qeuler(pitch * 0.6f, yaw * 0.6f, roll * 0.5f));
}

// ---------------------------------------------------------------- keyframe helpers
struct Key { float t; float v; };
inline float kf(float t, std::initializer_list<Key> keys) {
  const Key* k = keys.begin(); size_t n = keys.size();
  if (t <= k[0].t) return k[0].v;
  for (size_t i = 0; i + 1 < n; i++) if (t < k[i + 1].t) { float u = (t - k[i].t) / (k[i + 1].t - k[i].t); return mixf(k[i].v, k[i + 1].v, smoother01(u)); }
  return k[n - 1].v;
}
inline float wob(float t, float seed) {   // organic micro motion in [-1,1]
  return 0.5f * std::sin(t * 1.37f + seed) + 0.3f * std::sin(t * 2.71f + seed * 1.7f) + 0.2f * std::sin(t * 4.13f + seed * 2.3f);
}
inline float bounce(float t) {  // damped spring 0 -> 1 with slight overshoot
  if (t <= 0) return 0; if (t >= 1.6f) return 1;
  return 1 - std::exp(-6.5f * t) * std::cos(10.0f * t);
}

// ---------------------------------------------------------------- base poses
inline void breathe(Pose& p, float t, float amt = 1) {
  float b = std::sin(t * 2 * 3.14159f / 4.2f);
  p.pre("chest", qeuler(-0.018f * b * amt, 0, 0));
  p.pre("spine", qeuler(0.006f * b * amt, 0, 0));
  p.pre("neck", qeuler(0.012f * b * amt, 0, 0));
  p.pre("clavL", qeuler(0, 0, 0.012f * b * amt));
  p.pre("clavR", qeuler(0, 0, -0.012f * b * amt));
}
// relaxed standing: slight contrapposto, arms hanging with soft elbows
inline void stand(Pose& p, float t, float shift = 1, float seed = 0) {
  float ws = wob(t * 0.35f, seed) * shift;
  p.root = V3(0.012f * ws, -0.006f - 0.004f * std::fabs(ws), 0);
  p.e("hips", 0.02f, 0.03f * wob(t * 0.3f, seed + 3), -0.025f * ws);
  p.e("spine", 0.01f, 0, 0.018f * ws);
  p.e("chest", -0.02f, 0.02f * wob(t * 0.4f, seed + 1), 0.012f * ws);
  p.fk();
  // feet planted
  float sx[2] = {1, -1};
  const char* S[2] = {"L", "R"};
  for (int i = 0; i < 2; i++) {
    V3 an = p.r->rest(std::string("foot") + S[i]);
    legIK(p, S[i], V3(an.x + sx[i] * 0.01f, an.y, an.z + (i ? 0.03f : -0.01f)), V3(sx[i] * 0.12f, 0, 1));
  }
  breathe(p, t);
}
inline void armsHang(Pose& p, float t, float seed = 0, float swing = 0) {
  for (std::string s : {"L", "R"}) {
    float sx = sgn(s);
    V3 sh = p.pos("arm" + s);
    float w = wob(t * 0.5f, seed + sx * 4) * 0.012f;
    V3 tgt = sh + p.dir("chest", V3(sx * 0.055f, -0.545f, 0.045f + w + swing * sx));
    armIK(p, s, tgt, p.dir("chest", V3(sx * 0.35f, 0, -1)));
    handAim(p, s, p.dir("chest", V3(sx * 0.05f, -1, 0.12f + swing * sx * 0.6f)), p.dir("chest", V3(-sx, 0, 0.08f)));
    curl(p, s, 0.28f + 0.04f * wob(t, seed + sx));
  }
}

// ---------------------------------------------------------------- clips
struct Clip { std::string name; float dur; bool loop; std::function<void(Pose&, float)> f; };

inline std::vector<Clip> humanClips(const Rig& R) {
  std::vector<Clip> C;
  const float PI = 3.14159265f;
  C.push_back({"idle", 8.0f, true, [](Pose& p, float t) { stand(p, t); armsHang(p, t); look(p, 0.12f * wob(t * 0.3f, 2), 0.04f * wob(t * 0.25f, 5)); }});
  C.push_back({"idle2", 8.0f, true, [](Pose& p, float t) { stand(p, t, 1.4f, 7); armsHang(p, t, 3); look(p, 0.18f * wob(t * 0.25f, 9), -0.05f + 0.04f * wob(t * 0.2f, 1)); }});
  // hands clasped behind the back, surveying
  C.push_back({"handsBack", 8.0f, true, [](Pose& p, float t) {
    stand(p, t, 0.8f, 4);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      armIK(p, s, p.in("hips", V3(sx * 0.03f, 0.02f, -0.17f)), p.dir("chest", V3(sx, -0.2f, -0.3f)));
      handAim(p, s, p.dir("hips", V3(-sx * 0.7f, -0.5f, -0.2f)), p.dir("hips", V3(0, 0.2f, 1))); curl(p, s, 0.5f); }
    look(p, 0.3f * wob(t * 0.22f, 3), -0.03f);
  }});
  // walk cycle, in place (browser moves the root at WALK_SPEED)
  const float WT = 1.0f, WL = 0.42f;
  auto walkLegs = [=](Pose& p, float t, float bob) {
    float ph = std::fmod(t / WT, 1.0f);
    p.root = V3(0, -0.035f - bob * 0.018f * std::cos(ph * 4 * PI), 0);
    p.e("hips", 0.03f, 0.09f * std::sin(ph * 2 * PI), 0.035f * std::cos(ph * 2 * PI));
    p.e("spine", 0.02f, -0.05f * std::sin(ph * 2 * PI), -0.02f * std::cos(ph * 2 * PI));
    p.e("chest", 0.0f, -0.07f * std::sin(ph * 2 * PI), -0.01f * std::cos(ph * 2 * PI));
    p.fk();
    for (int i = 0; i < 2; i++) {
      std::string s = i ? "R" : "L"; float sx = i ? -1.f : 1.f;
      float q = std::fmod(ph + (i ? 0.5f : 0.0f), 1.0f);
      V3 an = p.r->rest("foot" + s);
      float z, y = an.y, pitch = 0;
      if (q < 0.6f) { float u = q / 0.6f; z = mixf(WL * 0.5f, -WL * 0.5f, u); pitch = mixf(-0.1f, 0.0f, smooth01(u * 4)) + 0.35f * smooth01((u - 0.7f) / 0.3f); y += 0.035f * smooth01((u - 0.6f) / 0.4f); }
      else { float u = (q - 0.6f) / 0.4f; float su = smoother01(u); z = mixf(-WL * 0.5f, WL * 0.5f, su); y += 0.09f * std::sin(u * PI) + 0.035f * (1 - smooth01(u * 3)); pitch = mixf(0.35f, -0.15f, smooth01(u)); }
      legIK(p, s, V3(an.x * 0.85f, y, an.z + z), V3(sx * 0.08f, 0, 1));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(pitch, 0, 0));
      p("toe" + s) = qeuler(q > 0.45f && q < 0.62f ? -pitch * 0.8f : 0.0f, 0, 0);
    }
    p.fk();
    return ph;
  };
  C.push_back({"walk", WT * 2, true, [=](Pose& p, float t) {
    float ph = walkLegs(p, t, 1);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      float sw = 0.16f * std::sin(ph * 2 * PI + (s == "L" ? PI : 0));
      V3 sh = p.pos("arm" + s);
      armIK(p, s, sh + p.dir("chest", V3(sx * 0.07f, -0.535f + 0.04f * std::fabs(sw), 0.03f + sw)), p.dir("chest", V3(sx * 0.3f, 0, -1)));
      handAim(p, s, p.dir("chest", V3(sx * 0.06f, -1, sw * 0.8f)), p.dir("chest", V3(-sx, 0, 0.1f))); curl(p, s, 0.35f);
    }
    breathe(p, t, 0.6f); look(p, 0.04f * std::sin(ph * 2 * PI), 0.03f);
  }});
  // walking with a load on the head (both hands steadying it)
  C.push_back({"carryHead", WT * 2, true, [=](Pose& p, float t) {
    float ph = walkLegs(p, t, 0.6f);
    p.pre("chest", qeuler(-0.04f, 0.05f * std::sin(ph * 2 * PI), 0));
    p.fk();
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 top = p.in("head", V3(sx * 0.13f, 0.19f, 0.0f));
      armIK(p, s, top, p.dir("chest", V3(sx, 0.2f, -0.3f)));
      handAim(p, s, p.dir("head", V3(-sx * 0.4f, 1, 0)), p.dir("head", V3(-sx, 0.2f, 0))); curl(p, s, 0.35f);
    }
    look(p, 0, 0.05f);
  }});
  // namaste: hands rise to the chest, palms together, head bows
  C.push_back({"namaste", 8.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 2);
    float a = kf(t, {{0.0f, 0}, {1.1f, 1}});
    float bow = kf(t, {{0.6f, 0}, {1.6f, 1}, {5.5f, 1}, {6.6f, 0.6f}});
    p.pre("chest", qeuler(0.08f * bow, 0, 0)); p.fk();
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.055f, -0.545f, 0.05f));
      V3 pray = p.in("chest", V3(sx * 0.012f, 0.08f, 0.21f));
      armIK(p, s, lerp(hang, pray, a), p.dir("chest", V3(sx * 1.0f, -0.6f, -0.3f)));
      V3 fd = lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(0, 1, 0.12f)), a);
      V3 pn = lerp(p.dir("chest", V3(-sx, 0, 0)), p.dir("chest", V3(-sx, 0, 0)), a);
      handAim(p, s, fd, pn); curl(p, s, mixf(0.3f, 0.05f, a), mixf(0.2f, 0.0f, a));
    }
    look(p, 0, 0.32f * bow + 0.03f * wob(t, 1));
  }});
  // light the lamp: lean in, right hand reaches forward-low, then returns to namaste
  C.push_back({"lamp", 6.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.4f, 6);
    float reach = kf(t, {{0, 0}, {0.9f, 1}, {2.4f, 1}, {3.2f, 0}});
    float pray = kf(t, {{2.9f, 0}, {3.9f, 1}});
    p.pre("spine", qeuler(0.22f * reach, 0, 0)); p.pre("chest", qeuler(0.18f * reach, 0, 0)); p.fk();
    { std::string s = "R"; float sx = -1;
      V3 hang = p.pos("armR") + p.dir("chest", V3(sx * 0.055f, -0.545f, 0.05f));
      V3 lamp = p.in("hips", V3(-0.06f, 0.03f, 0.55f)) + V3(0.02f * std::sin(t * 9) * reach * 0.3f, 0, 0);
      V3 pr = p.in("chest", V3(-0.012f, 0.08f, 0.21f));
      V3 tg = lerp(lerp(hang, lamp, reach), pr, pray);
      armIK(p, s, tg, p.dir("chest", V3(-1, -0.4f, -0.5f)));
      handAim(p, s, lerp(p.dir("hips", V3(0.1f, -0.5f, 1)), p.dir("chest", V3(0, 1, 0.12f)), pray), lerp(p.dir("hips", V3(0.3f, -1, 0)), p.dir("chest", V3(1, 0, 0)), pray));
      curl(p, s, mixf(0.55f, 0.05f, pray), 0.6f * (1 - pray)); }
    { std::string s = "L"; float sx = 1;
      V3 hang = p.pos("armL") + p.dir("chest", V3(sx * 0.055f, -0.545f, 0.05f));
      V3 pr = p.in("chest", V3(0.012f, 0.08f, 0.21f));
      V3 belly = p.in("spine", V3(0.06f, 0.03f, 0.16f));
      armIK(p, s, lerp(lerp(hang, belly, reach * 0.7f), pr, pray), p.dir("chest", V3(1, -0.4f, -0.5f)));
      handAim(p, s, lerp(p.dir("chest", V3(0, -1, 0.3f)), p.dir("chest", V3(0, 1, 0.12f)), pray), p.dir("chest", V3(-1, 0, 0))); curl(p, s, mixf(0.3f, 0.05f, pray)); }
    look(p, -0.05f * reach, 0.35f * reach + 0.2f * pray);
  }});
  // offer a garland: both hands lift forward to head height, then lower it onto something in front
  C.push_back({"garland", 6.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.4f, 8);
    float up = kf(t, {{0, 0}, {1.2f, 1}, {2.4f, 1}, {3.4f, 0.55f}, {4.6f, 0.55f}, {5.6f, 0.0f}});
    float fwd = kf(t, {{0.8f, 0}, {2.6f, 1}, {4.6f, 1}, {5.6f, 0}});
    p.pre("spine", qeuler(0.05f * fwd, 0, 0)); p.pre("chest", qeuler(0.08f * fwd - 0.04f * up, 0, 0)); p.fk();
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.055f, -0.545f, 0.05f));
      V3 hi = p.in("chest", V3(sx * 0.17f, 0.32f, 0.3f + 0.2f * fwd));
      armIK(p, s, lerp(hang, hi, up), p.dir("chest", V3(sx, -0.5f, -0.4f)));
      handAim(p, s, lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(-sx * 0.3f, 0.9f, 0.5f)), up), lerp(p.dir("chest", V3(-sx, 0, 0)), p.dir("chest", V3(-sx * 0.6f, 0, -0.6f)), up));
      curl(p, s, mixf(0.3f, 0.65f, up), 0.5f);
    }
    look(p, 0, -0.15f * up + 0.15f * fwd);
  }});
  // riding (seated); the browser parents the hips to the saddle
  auto ridePose = [=](Pose& p, float t) {
    float ph = std::fmod(t / 1.2f, 1.0f);
    float bob = std::sin(ph * 4 * PI);
    p.root = V3(0, 0.008f * bob, 0);
    p.e("hips", -0.06f + 0.03f * std::sin(ph * 2 * PI), 0, 0.015f * std::sin(ph * 2 * PI));
    p.e("spine", 0.06f - 0.02f * bob, 0, 0); p.e("chest", 0.0f, 0, 0);
    p.fk();
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 tgt = p.in("hips", V3(sx * 0.3f, -0.62f, 0.14f));
      legIK(p, s, tgt, p.dir("hips", V3(sx * 0.6f, 0.1f, 1)));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(0.15f, sx * 0.2f, 0));
    }
    breathe(p, t, 0.6f);
  };
  auto reins = [=](Pose& p, float t, const std::string& s) { float sx = sgn(s);
    V3 tg = p.in("hips", V3(sx * 0.09f, 0.22f + 0.01f * std::sin(t * 10.4f), 0.36f));
    armIK(p, s, tg, p.dir("chest", V3(sx, -0.3f, -0.5f)));
    handAim(p, s, p.dir("hips", V3(-sx * 0.5f, -0.2f, 1)), p.dir("hips", V3(-sx * 0.2f, -1, 0))); curl(p, s, 0.85f, 0.4f); };
  C.push_back({"ride", 4.8f, true, [=](Pose& p, float t) { ridePose(p, t); reins(p, t, "L"); reins(p, t, "R"); look(p, 0.2f * wob(t * 0.3f, 4), 0.02f); }});
  // riding, then lifting a telescope to the right eye to survey the far bank
  C.push_back({"rideSurvey", 6.0f, false, [=](Pose& p, float t) {
    ridePose(p, t);
    reins(p, t, "L");
    float up = kf(t, {{0.3f, 0}, {1.3f, 1}, {4.6f, 1}, {5.6f, 0}});
    p.pre("chest", qeuler(0, -0.25f * up, 0)); p.fk();
    V3 eye = p.in("head", V3(-0.03f, 0.075f, 0.16f));
    V3 rein = p.in("hips", V3(-0.09f, 0.22f, 0.36f));
    armIK(p, "R", lerp(rein, eye, up), p.dir("chest", V3(-1, -0.6f, -0.2f)));
    handAim(p, "R", lerp(p.dir("hips", V3(0.5f, -0.2f, 1)), p.dir("chest", V3(0.15f, 0.2f, 1)), up), lerp(p.dir("hips", V3(0.2f, -1, 0)), p.dir("chest", V3(1, 0, 0)), up));
    curl(p, "R", 0.85f, 0.5f);
    look(p, -0.35f * up + 0.08f * wob(t, 2), -0.05f * up);
  }});
  // crouch, scoop sand with the right hand, rise half up holding it out, palm up
  C.push_back({"scoop", 6.0f, false, [=](Pose& p, float t) {
    float down = kf(t, {{0, 0}, {1.1f, 1}, {2.2f, 1}, {3.2f, 0.45f}});
    float hand = kf(t, {{0.4f, 0}, {1.3f, 1}, {2.3f, 1}, {3.3f, 2}});
    p.root = V3(0, -0.42f * down, 0.0f);
    p.e("hips", 0.35f * down, 0, 0); p.e("spine", 0.18f * down, 0, 0); p.e("chest", 0.12f * down - 0.08f * std::max(0.f, hand - 1), 0, 0);
    p.fk();
    legIK(p, "L", V3(0.11f, 0.085f, 0.06f), p.dir("hips", V3(0.4f, 0, 1)));
    legIK(p, "R", V3(-0.12f, 0.085f, -0.16f), p.dir("hips", V3(-0.3f, -0.3f, 1)));
    p("footL") = qnorm(p.wrot("shinL").conj()); p("footR") = qnorm(p.wrot("shinR").conj() * qeuler(-0.3f * down, 0, 0));
    breathe(p, t);
    V3 hang = p.pos("armR") + p.dir("chest", V3(-0.055f, -0.545f, 0.05f));
    V3 ground = V3(-0.14f, 0.07f, 0.42f);
    V3 show = p.in("chest", V3(-0.12f, -0.05f, 0.42f));
    V3 tg = hand < 1 ? lerp(hang, ground, hand) : lerp(ground, show, hand - 1);
    armIK(p, "R", tg, p.dir("chest", V3(-1, -0.2f, -0.5f)));
    float h1 = clampf(hand - 1, 0, 1);
    handAim(p, "R", lerp(V3(0, -0.3f, 1), p.dir("chest", V3(0.1f, 0.0f, 1)), h1), lerp(V3(0, -1, 0), V3(0, 1, 0), h1));
    curl(p, "R", 0.3f + 0.35f * clampf(hand, 0, 1) - 0.25f * h1, 0.4f);
    armIK(p, "L", p.in("shinL", V3(0.01f, 0.05f, 0.08f)), p.dir("chest", V3(1, 0, -0.3f)));
    handAim(p, "L", p.dir("shinL", V3(-0.3f, -1, 0.3f)), p.dir("shinL", V3(-0.5f, 0, -1))); curl(p, "L", 0.45f);
    look(p, 0.0f, 0.45f * down + 0.15f * h1);
  }});
  // thinking: right hand to the chin, left arm across the waist, slow head tilt
  C.push_back({"think", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.6f, 11);
    armIK(p, "L", p.in("spine", V3(-0.03f, 0.04f, 0.17f)), p.dir("chest", V3(1, -0.3f, -0.4f)));
    handAim(p, "L", p.dir("spine", V3(-1, 0, 0.2f)), p.dir("spine", V3(0, 0.2f, -1))); curl(p, "L", 0.35f);
    V3 chin = p.in("head", V3(-0.02f, -0.045f, 0.13f));
    armIK(p, "R", chin, p.dir("chest", V3(-0.3f, -1, 0.1f)));
    handAim(p, "R", p.dir("head", V3(0.2f, 0.9f, 0.3f)), p.dir("head", V3(0.5f, 0, -1))); curl(p, "R", 0.6f, 0.3f);
    look(p, 0.1f * wob(t * 0.4f, 3), 0.08f + 0.05f * wob(t * 0.3f, 1), 0.12f + 0.06f * wob(t * 0.35f, 8));
  }});
  // present / explain with the right hand open toward something
  C.push_back({"present", 6.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.6f, 5);
    float a = bounce(t / 1.0f) * kf(t, {{0, 1}, {4.8f, 1}, {5.9f, 0}});
    p.pre("chest", qeuler(0, -0.15f * a, 0)); p.fk();
    V3 hang = p.pos("armR") + p.dir("chest", V3(-0.055f, -0.545f, 0.05f));
    V3 out = p.in("chest", V3(-0.42f, 0.02f, 0.38f));
    armIK(p, "R", lerp(hang, out, a), p.dir("chest", V3(-0.4f, -1, -0.3f)));
    handAim(p, "R", lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(-0.6f, 0.1f, 0.8f)), a), lerp(p.dir("chest", V3(1, 0, 0)), p.dir("chest", V3(0.1f, 1, 0.1f)), a));
    curl(p, "R", mixf(0.3f, 0.1f, a));
    { V3 h = p.pos("armL") + p.dir("chest", V3(0.055f, -0.545f, 0.05f)); armIK(p, "L", h, p.dir("chest", V3(0.35f, 0, -1)));
      handAim(p, "L", p.dir("chest", V3(0.05f, -1, 0.12f)), p.dir("chest", V3(-1, 0, 0.08f))); curl(p, "L", 0.3f); }
    look(p, -0.4f * a, 0.0f);
  }});
  // arms crossed, then a slow disapproving head shake
  C.push_back({"crossShake", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 13);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 el = p.in("chest", V3(-sx * 0.15f, -0.08f + (s == "L" ? 0.02f : 0.0f), 0.14f));
      armIK(p, s, el, p.dir("chest", V3(sx * 0.6f, -1, 0)));
      handAim(p, s, p.dir("chest", V3(-sx, -0.1f, 0.1f)), p.dir("chest", V3(0, 0, -1))); curl(p, s, 0.45f); }
    float sh = std::sin(t * 2 * PI * 1.6f) * (kf(std::fmod(t, 6.0f), {{0.3f, 0}, {0.6f, 1}, {2.2f, 1}, {2.6f, 0}}));
    look(p, 0.22f * sh + 0.05f * wob(t, 2), 0.05f, -0.04f);
  }});
  // slam a fist on the table, lean in, then stand firm
  C.push_back({"slam", 5.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.3f, 17);
    float raise = kf(t, {{0, 0}, {0.35f, 1}, {0.5f, 1}});
    float hit = kf(t, {{0.5f, 0}, {0.62f, 1}});
    float lean = kf(t, {{0.4f, 0}, {0.7f, 1}, {2.4f, 1}, {3.2f, 0.2f}});
    p.pre("spine", qeuler(0.2f * lean, 0, 0)); p.pre("chest", qeuler(0.14f * lean, 0.1f * lean, 0)); p.fk();
    V3 hang = p.pos("armR") + p.dir("chest", V3(-0.055f, -0.545f, 0.05f));
    V3 up = p.in("chest", V3(-0.2f, 0.05f, 0.25f));
    V3 table = V3(-0.17f, 0.8f, 0.4f);
    V3 tg = hit > 0 ? lerp(up, table, hit) : lerp(hang, up, raise);
    float back = kf(t, {{2.6f, 0}, {3.6f, 1}});
    tg = lerp(tg, hang, back);
    armIK(p, "R", tg, p.dir("chest", V3(-1, -0.2f, -0.5f)));
    handAim(p, "R", lerp(p.dir("chest", V3(0, -1, 0.3f)), p.dir("chest", V3(0, -1, 0.1f)), back), p.dir("chest", V3(1, 0, 0))); curl(p, "R", 0.9f * (1 - back) + 0.3f * back, 0.6f);
    V3 hl = p.pos("armL") + p.dir("chest", V3(0.055f, -0.545f, 0.05f));
    V3 tl = V3(0.2f, 0.81f, 0.36f);
    armIK(p, "L", lerp(hl, tl, lean * (1 - back)), p.dir("chest", V3(1, -0.2f, -0.5f)));
    handAim(p, "L", p.dir("chest", V3(0, -1, 0.4f)), p.dir("chest", V3(-0.2f, -1, 0))); curl(p, "L", 0.2f);
    look(p, 0.0f, -0.1f * lean + 0.05f * back);
  }});
  // famine: sitting on the ground hugging the knees, head down
  C.push_back({"sitSad", 8.0f, true, [=](Pose& p, float t) {
    p.root = V3(0, -0.8f, 0);
    p.e("hips", -0.35f, 0, 0); p.e("spine", 0.45f, 0, 0); p.e("chest", 0.3f + 0.02f * std::sin(t * 1.3f), 0, 0); p.fk();
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      legIK(p, s, V3(sx * 0.13f, 0.075f, 0.38f), V3(sx * 0.15f, 1, 0.2f));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(0.0f, 0, 0)); }
    breathe(p, t, 1.4f);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 kn = p.pos("shin" + s);
      armIK(p, s, kn + V3(-sx * 0.1f, -0.06f, 0.05f), p.dir("chest", V3(sx, -0.3f, -0.4f)));
      handAim(p, s, V3(-sx, -0.3f, 0), V3(0, 0, -1)); curl(p, s, 0.5f); }
    look(p, 0.05f * wob(t * 0.2f, 1), 0.45f + 0.04f * wob(t * 0.3f, 2));
  }});
  // famine: a standing man weakens and sinks to his knees, then sits back on his heels
  C.push_back({"collapse", 6.0f, false, [=](Pose& p, float t) {
    float k = kf(t, {{0.2f, 0}, {1.6f, 1}});
    float sit = kf(t, {{1.6f, 0}, {2.8f, 1}});
    p.root = V3(0, -0.44f * k - 0.2f * sit, -0.08f * k);
    p.e("hips", -0.1f * k + 0.3f * sit, 0, 0.04f * k); p.e("spine", 0.15f * k + 0.1f * sit, 0, 0); p.e("chest", 0.2f * k + 0.1f * sit, 0, 0); p.fk();
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 an = p.r->rest("foot" + s);
      V3 stand_ = V3(an.x, an.y, an.z);
      V3 kneel = V3(sx * 0.12f, 0.06f, -0.48f);
      legIK(p, s, lerp(stand_, kneel, smooth01(k * 1.1f - (s == "L" ? 0.1f : 0))), V3(sx * 0.1f, -0.6f * k, 1));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(1.2f * k, 0, 0));
    }
    breathe(p, t, 1.6f);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.07f, -0.54f, 0.05f));
      V3 knee = p.pos("shin" + s) + V3(0, 0.05f, 0.05f);
      armIK(p, s, lerp(hang, knee, sit), p.dir("chest", V3(sx * 0.4f, 0, -1)));
      handAim(p, s, p.dir("chest", V3(0, -1, 0.2f)), p.dir("chest", V3(-sx, 0, 0))); curl(p, s, 0.35f); }
    look(p, 0, 0.2f + 0.35f * k);
  }});
  // looking up at the sky with a hand shading the eyes
  C.push_back({"lookSky", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.6f, 19);
    float a = kf(std::fmod(t, 6.0f), {{0, 1}, {6, 1}});
    V3 brow = p.in("head", V3(-0.01f, 0.1f, 0.16f));
    armIK(p, "R", brow, p.dir("chest", V3(-1, -0.4f, 0)));
    handAim(p, "R", p.dir("head", V3(1, 0.05f, 0.2f)), p.dir("head", V3(0, -1, 0.2f))); curl(p, "R", 0.15f);
    { V3 h = p.pos("armL") + p.dir("chest", V3(0.055f, -0.545f, 0.05f)); armIK(p, "L", h, p.dir("chest", V3(0.35f, 0, -1)));
      handAim(p, "L", p.dir("chest", V3(0.05f, -1, 0.12f)), p.dir("chest", V3(-1, 0, 0.08f))); curl(p, "L", 0.3f); }
    look(p, 0.25f * wob(t * 0.25f, 4), -0.45f * a + 0.04f * wob(t * 0.4f, 7));
  }});
  // planting paddy: bent at the hips, hands alternately pressing seedlings into the mud
  C.push_back({"plant", 2.4f, true, [=](Pose& p, float t) {
    float ph = std::fmod(t / 2.4f, 1.0f);
    p.root = V3(0, -0.1f, -0.05f);
    p.e("hips", 0.75f, 0.05f * std::sin(ph * 2 * PI), 0); p.e("spine", 0.3f, 0, 0); p.e("chest", 0.2f, 0.08f * std::sin(ph * 2 * PI), 0); p.fk();
    legIK(p, "L", V3(0.13f, 0.085f, 0.1f), p.dir("hips", V3(0.2f, -0.5f, 1)));
    legIK(p, "R", V3(-0.13f, 0.085f, -0.1f), p.dir("hips", V3(-0.2f, -0.5f, 1)));
    p("footL") = qnorm(p.wrot("shinL").conj()); p("footR") = qnorm(p.wrot("shinR").conj());
    breathe(p, t);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      float q = std::fmod(ph + (s == "L" ? 0 : 0.5f), 1.0f);
      float dip = std::max(0.f, std::sin(q * 2 * PI));
      V3 tg = V3(sx * 0.14f + 0.05f * std::cos(q * 2 * PI), 0.12f + 0.16f * (1 - dip), 0.48f + 0.05f * std::sin(q * 2 * PI));
      armIK(p, s, tg, p.dir("chest", V3(sx, 0, -0.3f)));
      handAim(p, s, V3(0, -1, 0.3f), V3(-sx * 0.3f, 0, -1)); curl(p, s, 0.55f); }
    look(p, 0, -0.25f);
  }});
  // joy: arms rise up and open
  C.push_back({"cheer", 5.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 23);
    float a = bounce(std::max(0.f, t - 0.2f) / 0.9f) * kf(t, {{0, 1}, {3.8f, 1}, {4.8f, 0.0f}});
    p.root.y += 0.03f * a * std::max(0.f, std::sin(t * 7));
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.055f, -0.545f, 0.05f));
      V3 up = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.3f, 0.42f, 0.18f));
      armIK(p, s, lerp(hang, up, a), p.dir("chest", V3(sx, -0.5f, -0.6f)));
      handAim(p, s, lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(sx * 0.4f, 1, 0.2f)), a), p.dir("chest", V3(-sx * 0.5f, 0, 1))); curl(p, s, 0.25f); }
    look(p, 0, -0.25f * a);
  }});
  // sitting cross-legged on the floor and eating with the right hand
  auto sitCross = [=](Pose& p, float t) {
    p.root = V3(0, -0.8f, 0);
    p.e("hips", -0.15f, 0, 0); p.e("spine", 0.12f, 0, 0); p.e("chest", 0.06f, 0, 0); p.fk();
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      legIK(p, s, V3(-sx * 0.1f, 0.07f, 0.24f + (s == "L" ? 0.03f : 0)), V3(sx * 1, 0.25f, 0.4f));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(0.2f, -sx * 0.8f, sx * 0.6f)); }
    breathe(p, t);
  };
  C.push_back({"sitCross", 8.0f, true, [=](Pose& p, float t) {
    sitCross(p, t);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      armIK(p, s, p.in("hips", V3(sx * 0.17f, 0.06f, 0.24f)), p.dir("chest", V3(sx, 0, -0.6f)));
      handAim(p, s, p.dir("hips", V3(-sx * 0.2f, -0.5f, 1)), p.dir("hips", V3(0, -1, 0))); curl(p, s, 0.35f); }
    look(p, 0.15f * wob(t * 0.3f, 2), 0.08f);
  }});
  C.push_back({"eat", 3.0f, true, [=](Pose& p, float t) {
    sitCross(p, t);
    float ph = std::fmod(t / 3.0f, 1.0f);
    float lift = kf(ph, {{0.0f, 0}, {0.18f, 0}, {0.45f, 1}, {0.62f, 1}, {0.9f, 0}});
    float mix = kf(ph, {{0.0f, 0}, {0.08f, 1}, {0.16f, 0}});
    p.pre("chest", qeuler(0.1f * lift, 0, 0)); p.fk();
    V3 leaf = V3(-0.06f + 0.03f * mix, 0.09f, 0.42f);
    V3 mouth = p.in("head", V3(0.0f, -0.035f, 0.17f));
    armIK(p, "R", lerp(leaf, mouth, lift), p.dir("chest", V3(-1, -0.5f, -0.4f)));
    handAim(p, "R", lerp(V3(0.2f, -0.6f, 1), p.dir("head", V3(0.3f, 0.2f, -1)), lift), lerp(V3(0, -1, 0), p.dir("head", V3(0, 1, 0)), lift)); curl(p, "R", 0.55f, 0.5f);
    armIK(p, "L", p.in("hips", V3(0.17f, 0.06f, 0.24f)), p.dir("chest", V3(1, 0, -0.6f)));
    handAim(p, "L", p.dir("hips", V3(0.2f, -0.5f, 1)), p.dir("hips", V3(0, -1, 0))); curl(p, "L", 0.35f);
    look(p, 0.0f, 0.3f - 0.3f * lift);
  }});
  // hammering a stone: kneeling on one knee, both hands on a hammer handle
  C.push_back({"hammer", 1.2f, true, [=](Pose& p, float t) {
    float ph = std::fmod(t / 1.2f, 1.0f);
    float sw = ph < 0.6f ? smoother01(ph / 0.6f) : 1 - smoother01((ph - 0.6f) / 0.12f);
    p.root = V3(0, -0.5f, 0);
    p.e("hips", 0.25f, 0, 0); p.e("spine", 0.15f + 0.1f * (1 - sw), 0, 0); p.e("chest", 0.25f - 0.35f * sw, 0, 0); p.fk();
    legIK(p, "L", V3(0.12f, 0.085f, 0.3f), p.dir("hips", V3(0.2f, 0.4f, 1)));
    legIK(p, "R", V3(-0.12f, 0.12f, -0.38f), p.dir("hips", V3(-0.2f, -1, 0.3f)));
    p("footL") = qnorm(p.wrot("shinL").conj()); p("footR") = qnorm(p.wrot("shinR").conj() * qeuler(0.9f, 0, 0));
    breathe(p, t);
    V3 lo = V3(0.0f, 0.4f, 0.4f), hi = p.in("chest", V3(0.0f, 0.4f, 0.1f));
    V3 tg = lerp(lo, hi, sw);
    for (std::string s : {"L", "R"}) { float sx = sgn(s);
      armIK(p, s, tg + V3(sx * 0.03f, s == "L" ? -0.06f : 0.0f, 0), p.dir("chest", V3(sx, -0.6f, -0.3f)));
      handAim(p, s, p.dir("chest", V3(-sx, 0.0f, 0.1f)), p.dir("chest", V3(0, sw > 0.5f ? -1.f : 1.f, 0))); curl(p, s, 0.95f, 0.8f); }
    look(p, 0, 0.35f - 0.2f * sw);
  }});
  (void)R;
  return C;
}

// ---------------------------------------------------------------- horse
inline std::vector<Clip> horseClips(const Rig& R) {
  std::vector<Clip> C;
  const float PI = 3.14159265f;
  auto legs = [=](Pose& p, float t, float speed) {
    float ph = std::fmod(t / 1.2f, 1.0f);
    const char* L[4] = {"FL", "FR", "BL", "BR"};
    float off[4] = {0.0f, 0.5f, 0.75f, 0.25f};   // four-beat walk
    for (int i = 0; i < 4; i++) {
      float q = std::fmod(ph + off[i], 1.0f) * 2 * PI;
      bool front = i < 2;
      float sw = std::sin(q) * speed, lift = std::max(0.f, -std::cos(q)) * speed;
      p.e(std::string("up") + L[i], -0.32f * sw, 0, 0);
      p.e(std::string("lo") + L[i], front ? -0.9f * lift * lift : 0.6f * lift, 0, 0);
      p.e(std::string("hoof") + L[i], front ? -0.6f * lift : -0.5f * lift, 0, 0);
    }
    p.root = V3(0, 0.02f * std::sin(ph * 4 * PI) * speed, 0);
    p.e("body", 0.0f, 0.0f, 0.02f * std::sin(ph * 2 * PI) * speed);
    p.e("neck", 0.06f * std::sin(ph * 4 * PI) * speed, 0, 0);
    p.e("head", -0.04f * std::sin(ph * 4 * PI + 0.6f) * speed, 0, 0);
    p.e("tail", 0.1f, 0.15f * std::sin(t * 2.1f), 0);
  };
  C.push_back({"walk", 2.4f, true, [=](Pose& p, float t) { legs(p, t, 1.0f); }});
  C.push_back({"idle", 6.0f, true, [=](Pose& p, float t) { legs(p, 0, 0.0f); p.e("neck", 0.25f + 0.05f * wob(t * 0.4f, 1), 0.1f * wob(t * 0.3f, 2), 0); p.e("tail", 0.1f, 0.3f * wob(t * 0.8f, 3), 0); }});
  (void)R;
  return C;
}

inline void writeClips(const Rig& R, const std::vector<Clip>& C, const std::string& path, float fps = 30) {
  FILE* f = fopen(path.c_str(), "wb");
  fprintf(f, "{\"fps\":%g,\"bones\":[", fps);
  for (int i = 0; i < R.NB; i++) fprintf(f, "%s\"%s\"", i ? "," : "", R.B[i].name.c_str());
  fprintf(f, "],\"clips\":{");
  for (size_t c = 0; c < C.size(); c++) {
    int N = (int)std::round(C[c].dur * fps);
    fprintf(f, "%s\n\"%s\":{\"frames\":%d,\"loop\":%s,\"q\":[", c ? "," : "", C[c].name.c_str(), N, C[c].loop ? "true" : "false");
    std::vector<V3> roots;
    for (int i = 0; i < N; i++) {
      Pose p; p.init(R);
      C[c].f(p, i / fps);
      for (int b = 0; b < R.NB; b++) { Q q = qnorm(p.L[b]); fprintf(f, "%s%.4f,%.4f,%.4f,%.4f", (i || b) ? "," : "", q.x, q.y, q.z, q.w); }
      roots.push_back(p.root);
    }
    fprintf(f, "],\"root\":[");
    for (int i = 0; i < N; i++) fprintf(f, "%s%.4f,%.4f,%.4f", i ? "," : "", roots[i].x, roots[i].y, roots[i].z);
    fprintf(f, "]}");
  }
  fprintf(f, "}}\n");
  fclose(f);
}
