// High-precision C++ procedural character & horse animation engine:
// FK rig, clavicle-assisted analytic two-bone IK, smooth C2 quintic keyframing,
// biomechanical contrapposto, breathing, weight transfer, and 26 story-synced clips.
#pragma once
#include "sdf.hpp"
#include <map>
#include <functional>
#include <cstdio>

struct Rig {
  std::vector<Bone> B;
  int NB = 0;
  std::map<std::string, int> id;
  std::vector<V3> off;
  int operator[](const std::string& n) const {
    auto it = id.find(n);
    if (it == id.end()) { fprintf(stderr, "rig missing bone %s\n", n.c_str()); exit(1); }
    return it->second;
  }
  V3 rest(const std::string& n) const { return B[(*this)[n]].pos; }
  void init(const std::vector<Bone>& bones) {
    B = bones; NB = (int)B.size(); off.resize(NB);
    for (int i = 0; i < NB; i++) {
      id[B[i].name] = i;
      off[i] = B[i].parent >= 0 ? B[i].pos - B[B[i].parent].pos : B[i].pos;
    }
  }
};

struct Pose {
  std::vector<Q> L;
  V3 root;
  std::vector<Q> W;
  std::vector<V3> P;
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
  void pre(const std::string& n, Q q) { Q& l = L[(*r)[n]]; l = qnorm(q * l); }
  V3 pos(const std::string& n) { return P[(*r)[n]]; }
  Q wrot(const std::string& n) { return W[(*r)[n]]; }
  V3 in(const std::string& n, V3 o) { int i = (*r)[n]; return P[i] + W[i].rot(o); }
  V3 dir(const std::string& n, V3 d) { return W[(*r)[n]].rot(d); }
};

inline float sgn(const std::string& s) { return s == "L" ? 1.f : -1.f; }

inline void ik2(Pose& p, const std::string& u, const std::string& m, const std::string& e, V3 target, V3 pole, V3 restPole) {
  const Rig& R = *p.r;
  p.fk();
  int iu = R[u], im = R[m], ie = R[e];
  V3 a = p.P[iu];
  float L1 = len(R.B[im].pos - R.B[iu].pos), L2 = len(R.B[ie].pos - R.B[im].pos);
  V3 rdU = norm(R.B[im].pos - R.B[iu].pos), rdL = norm(R.B[ie].pos - R.B[im].pos);
  V3 tv = target - a;
  // Soft knee/elbow cushion near full extension prevents pop/snap
  float maxReach = (L1 + L2) * 0.996f;
  float rawD = len(tv);
  float d = clampf(rawD, 0.05f, maxReach);
  V3 dir = rawD > 1e-5f ? tv / rawD : V3(0, -1, 0);
  float cosA = clampf((L1 * L1 + d * d - L2 * L2) / (2.f * L1 * d), -1.f, 1.f);
  float sinA = std::sqrt(std::max(0.f, 1.f - cosA * cosA));
  V3 pp = pole - dir * dot(pole, dir);
  if (len(pp) < 1e-4f) pp = V3(0, 0, 1);
  pp = norm(pp);
  V3 E = a + dir * (L1 * cosA) + pp * (L1 * sinA);
  V3 T = a + dir * d;
  Q Wu = qframe(rdU, restPole, norm(E - a), pp);
  V3 ldir = norm(T - E);
  V3 pp2 = pp - ldir * dot(pp, ldir);
  if (len(pp2) < 1e-4f) pp2 = pp;
  pp2 = norm(pp2);
  Q Wl = qframe(rdL, restPole, ldir, pp2);
  int par = R.B[iu].parent;
  Q Wp = par >= 0 ? p.W[par] : Q();
  p.L[iu] = qnorm(Wp.conj() * Wu);
  p.L[im] = qnorm(Wu.conj() * Wl);
  p.fk();
}

// Clavicle-assisted arm IK: shoulder girdle leads natural reaches and raises!
inline void armIK(Pose& p, const std::string& s, V3 target, V3 pole) {
  float sx = sgn(s);
  p.fk();
  V3 chestOrigin = p.pos("chest");
  Q chestInv = p.wrot("chest").conj();
  V3 localT = chestInv.rot(target - chestOrigin);
  float elev = clampf((localT.y - 0.02f) * 0.35f, -0.06f, 0.24f);
  float prot = clampf((localT.z - 0.08f) * 0.30f, -0.08f, 0.20f);
  p.pre("clav" + s, qeuler(0.f, -sx * prot, sx * elev));
  ik2(p, "arm" + s, "fore" + s, "hand" + s, target, norm(pole), V3(0, 0, -1));
}

inline void legIK(Pose& p, const std::string& s, V3 target, V3 pole) {
  ik2(p, "thigh" + s, "shin" + s, "foot" + s, target, norm(pole), V3(0, 0, 1));
}

inline void handAim(Pose& p, const std::string& s, V3 fingerDir, V3 palmN) {
  const Rig& R = *p.r;
  p.fk();
  V3 rd = norm(R.rest("fing" + s) - R.rest("hand" + s));
  V3 rp = norm(V3(-sgn(s) * 0.707f, -0.707f, 0));
  rp = norm(rp - rd * dot(rp, rd));
  Q Wh = qframe(rd, rp, norm(fingerDir), norm(palmN));
  p("hand" + s) = qnorm(p.wrot("fore" + s).conj() * Wh);
  p.fk();
}

inline void curl(Pose& p, const std::string& s, float c, float thumb = -1.f) {
  float sx = sgn(s);
  V3 ax(0, 0, -sx);
  p("fing" + s) = qaxis(ax, c * 1.32f);
  p("fingB" + s) = qaxis(ax, c * 1.48f);
  if (thumb < 0.f) thumb = c * 0.58f;
  p("thumb" + s) = qaxis(V3(0, 1, 0), -sx * thumb * 0.58f) * qaxis(ax, thumb * 0.48f);
}

inline void look(Pose& p, float yaw, float pitch, float roll = 0.f) {
  p.pre("neck", qeuler(pitch * 0.42f, yaw * 0.42f, roll * 0.45f));
  p.pre("head", qeuler(pitch * 0.58f, yaw * 0.58f, roll * 0.55f));
}

struct Key { float t; float v; };
inline float kf(float t, std::initializer_list<Key> keys) {
  const Key* k = keys.begin(); size_t n = keys.size();
  if (t <= k[0].t) return k[0].v;
  for (size_t i = 0; i + 1 < n; i++) {
    if (t < k[i + 1].t) {
      float u = (t - k[i].t) / (k[i + 1].t - k[i].t);
      return mixf(k[i].v, k[i + 1].v, smoother01(u));
    }
  }
  return k[n - 1].v;
}
inline float wob(float t, float seed) {
  return 0.50f * std::sin(t * 1.31f + seed) + 0.32f * std::sin(t * 2.57f + seed * 1.7f) + 0.18f * std::sin(t * 3.97f + seed * 2.3f);
}
inline float bounce(float t) {
  if (t <= 0.f) return 0.f;
  if (t >= 1.6f) return 1.f;
  return 1.f - std::exp(-6.2f * t) * std::cos(9.4f * t);
}

inline void breathe(Pose& p, float t, float amt = 1.f) {
  float b = std::sin(t * 2.f * 3.14159265f / 4.0f);
  float bLag = std::sin(t * 2.f * 3.14159265f / 4.0f - 0.35f);
  p.pre("spine", qeuler(0.006f * b * amt, 0, 0));
  p.pre("chest", qeuler(-0.017f * bLag * amt, 0, 0));
  p.pre("neck", qeuler(0.011f * bLag * amt, 0, 0));
  p.pre("clavL", qeuler(0, 0, 0.010f * bLag * amt));
  p.pre("clavR", qeuler(0, 0, -0.010f * bLag * amt));
}

inline void stand(Pose& p, float t, float shift = 1.f, float seed = 0.f) {
  float ws = wob(t * 0.34f, seed) * shift;
  p.root = V3(0.014f * ws, -0.006f - 0.004f * std::fabs(ws), 0);
  p.e("hips", 0.018f, 0.032f * wob(t * 0.28f, seed + 3.f), -0.026f * ws);
  p.e("spine", 0.010f, -0.012f * wob(t * 0.28f, seed + 3.f), 0.018f * ws);
  p.e("chest", -0.018f, 0.022f * wob(t * 0.38f, seed + 1.f), 0.012f * ws);
  p.fk();
  float sx[2] = {1.f, -1.f};
  const char* S[2] = {"L", "R"};
  for (int i = 0; i < 2; i++) {
    V3 an = p.r->rest(std::string("foot") + S[i]);
    legIK(p, S[i], V3(an.x + sx[i] * 0.012f, an.y, an.z + (i ? 0.028f : -0.012f)), V3(sx[i] * 0.12f, 0, 1));
  }
  breathe(p, t);
}

inline void armsHang(Pose& p, float t, float seed = 0.f, float swing = 0.f) {
  for (std::string s : {"L", "R"}) {
    float sx = sgn(s);
    V3 sh = p.pos("arm" + s);
    float w = wob(t * 0.48f, seed + sx * 4.f) * 0.014f;
    V3 tgt = sh + p.dir("chest", V3(sx * 0.058f, -0.538f, 0.048f + w + swing * sx));
    armIK(p, s, tgt, p.dir("chest", V3(sx * 0.36f, 0, -1)));
    handAim(p, s, p.dir("chest", V3(sx * 0.04f, -1, 0.13f + swing * sx * 0.6f)), p.dir("chest", V3(-sx, 0, 0.09f)));
    curl(p, s, 0.26f + 0.05f * wob(t * 0.7f, seed + sx));
  }
}

struct Clip { std::string name; float dur; bool loop; std::function<void(Pose&, float)> f; };

inline std::vector<Clip> humanClips(const Rig& R) {
  std::vector<Clip> C;
  const float PI = 3.14159265f;

  C.push_back({"idle", 8.0f, true, [](Pose& p, float t) {
    stand(p, t, 1.0f, 0.f); armsHang(p, t, 0.f);
    look(p, 0.13f * wob(t * 0.30f, 2.f), 0.04f * wob(t * 0.25f, 5.f), 0.02f * wob(t * 0.22f, 1.f));
  }});

  C.push_back({"idle2", 8.0f, true, [](Pose& p, float t) {
    stand(p, t, 1.35f, 7.f); armsHang(p, t, 3.f);
    look(p, 0.18f * wob(t * 0.26f, 9.f), -0.04f + 0.04f * wob(t * 0.22f, 1.f));
  }});

  C.push_back({"handsBack", 8.0f, true, [](Pose& p, float t) {
    stand(p, t, 0.85f, 4.f);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      armIK(p, s, p.in("hips", V3(sx * 0.032f, 0.025f, -0.165f)), p.dir("chest", V3(sx, -0.2f, -0.35f)));
      handAim(p, s, p.dir("hips", V3(-sx * 0.7f, -0.5f, -0.2f)), p.dir("hips", V3(0, 0.2f, 1)));
      curl(p, s, 0.48f);
    }
    look(p, 0.26f * wob(t * 0.22f, 3.f), -0.03f);
  }});

  const float WT = 1.0f, WL = 0.42f;
  auto walkLegs = [=](Pose& p, float t, float bob) {
    float ph = std::fmod(t / WT, 1.0f);
    p.root = V3(0.012f * std::sin(ph * 2 * PI), -0.032f - bob * 0.018f * std::cos(ph * 4 * PI), 0);
    p.e("hips", 0.028f, 0.085f * std::sin(ph * 2 * PI), 0.034f * std::cos(ph * 2 * PI));
    p.e("spine", 0.018f, -0.045f * std::sin(ph * 2 * PI), -0.018f * std::cos(ph * 2 * PI));
    p.e("chest", 0.0f, -0.072f * std::sin(ph * 2 * PI), -0.012f * std::cos(ph * 2 * PI));
    p.fk();
    for (int i = 0; i < 2; i++) {
      std::string s = i ? "R" : "L"; float sx = i ? -1.f : 1.f;
      float q = std::fmod(ph + (i ? 0.5f : 0.0f), 1.0f);
      V3 an = p.r->rest("foot" + s);
      float z, y = an.y, pitch = 0.f;
      if (q < 0.6f) {
        float u = q / 0.6f;
        z = mixf(WL * 0.5f, -WL * 0.5f, u);
        pitch = mixf(-0.14f, 0.0f, smooth01(u * 4.f)) + 0.34f * smooth01((u - 0.68f) / 0.32f);
        y += 0.034f * smooth01((u - 0.6f) / 0.4f);
      } else {
        float u = (q - 0.6f) / 0.4f;
        z = mixf(-WL * 0.5f, WL * 0.5f, smoother01(u));
        y += 0.088f * std::sin(u * PI) + 0.034f * (1.f - smooth01(u * 3.f));
        pitch = mixf(0.34f, -0.16f, smooth01(u));
      }
      legIK(p, s, V3(an.x * 0.86f, y, an.z + z), V3(sx * 0.08f, 0, 1));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(pitch, 0, 0));
      p("toe" + s) = qeuler(q > 0.44f && q < 0.62f ? -pitch * 0.78f : 0.0f, 0, 0);
    }
    p.fk();
    return ph;
  };

  C.push_back({"walk", WT * 2.f, true, [=](Pose& p, float t) {
    float ph = walkLegs(p, t, 1.f);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      float sw = 0.165f * std::sin(ph * 2 * PI + (s == "L" ? PI : 0));
      float swLag = 0.14f * std::sin(ph * 2 * PI + (s == "L" ? PI : 0) - 0.35f);
      V3 sh = p.pos("arm" + s);
      armIK(p, s, sh + p.dir("chest", V3(sx * 0.068f, -0.532f + 0.04f * std::fabs(sw), 0.035f + sw)), p.dir("chest", V3(sx * 0.32f, 0, -1)));
      handAim(p, s, p.dir("chest", V3(sx * 0.05f, -1, swLag * 0.85f)), p.dir("chest", V3(-sx, 0, 0.1f)));
      curl(p, s, 0.32f);
    }
    breathe(p, t, 0.65f);
    look(p, 0.035f * std::sin(ph * 2 * PI), 0.02f);
  }});

  C.push_back({"carryHead", WT * 2.f, true, [=](Pose& p, float t) {
    float ph = walkLegs(p, t, 0.55f);
    p.pre("chest", qeuler(-0.035f, 0.045f * std::sin(ph * 2 * PI), 0));
    p.fk();
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 top = p.in("head", V3(sx * 0.135f, 0.185f, 0.01f));
      armIK(p, s, top, p.dir("chest", V3(sx, 0.2f, -0.28f)));
      handAim(p, s, p.dir("head", V3(-sx * 0.4f, 1, 0)), p.dir("head", V3(-sx, 0.2f, 0)));
      curl(p, s, 0.38f);
    }
    look(p, 0, 0.04f);
  }});

  C.push_back({"namaste", 8.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 2.f);
    float a = kf(t, {{0.0f, 0}, {1.0f, 1}});
    float bow = kf(t, {{0.5f, 0}, {1.5f, 1}, {5.8f, 1}, {7.0f, 0.65f}});
    p.pre("spine", qeuler(0.04f * bow, 0, 0));
    p.pre("chest", qeuler(0.07f * bow, 0, 0));
    p.fk();
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.058f, -0.538f, 0.05f));
      V3 pray = p.in("chest", V3(sx * 0.015f, 0.065f, 0.215f));
      armIK(p, s, lerp(hang, pray, a), p.dir("chest", V3(sx * 0.95f, -0.55f, -0.25f)));
      V3 fd = lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(-sx * 0.08f, 1, 0.14f)), a);
      handAim(p, s, fd, p.dir("chest", V3(-sx, 0, 0)));
      curl(p, s, mixf(0.28f, 0.03f, a), mixf(0.2f, 0.0f, a));
    }
    look(p, 0.02f * wob(t * 0.4f, 3.f), 0.28f * bow + 0.03f * wob(t, 1.f));
  }});

  C.push_back({"lamp", 6.5f, false, [=](Pose& p, float t) {
    stand(p, t, 0.4f, 6.f);
    float reach = kf(t, {{0, 0}, {0.95f, 1}, {2.35f, 1}, {3.25f, 0}});
    float pray = kf(t, {{2.95f, 0}, {4.05f, 1}});
    p.pre("spine", qeuler(0.20f * reach + 0.04f * pray, 0, 0));
    p.pre("chest", qeuler(0.16f * reach + 0.06f * pray, 0, 0));
    p.fk();
    {
      V3 hang = p.pos("armR") + p.dir("chest", V3(-0.058f, -0.538f, 0.05f));
      V3 lamp = p.in("hips", V3(-0.05f, 0.04f, 0.54f)) + V3(0.015f * std::sin(t * 8.f) * reach * 0.3f, 0, 0);
      V3 pr = p.in("chest", V3(-0.013f, 0.085f, 0.215f));
      V3 tg = lerp(lerp(hang, lamp, reach), pr, pray);
      armIK(p, "R", tg, p.dir("chest", V3(-1, -0.4f, -0.45f)));
      handAim(p, "R", lerp(p.dir("hips", V3(0.08f, -0.45f, 1)), p.dir("chest", V3(0, 1, 0.14f)), pray),
              lerp(p.dir("hips", V3(0.3f, -1, 0)), p.dir("chest", V3(1, 0, 0)), pray));
      curl(p, "R", mixf(0.50f, 0.04f, pray), 0.55f * (1.f - pray));
    }
    {
      V3 hang = p.pos("armL") + p.dir("chest", V3(0.058f, -0.538f, 0.05f));
      V3 palluHold = p.in("spine", V3(0.06f, 0.04f, 0.17f));
      V3 pr = p.in("chest", V3(0.013f, 0.085f, 0.215f));
      armIK(p, "L", lerp(lerp(hang, palluHold, reach * 0.75f), pr, pray), p.dir("chest", V3(1, -0.4f, -0.45f)));
      handAim(p, "L", lerp(p.dir("chest", V3(0, -1, 0.3f)), p.dir("chest", V3(0, 1, 0.14f)), pray), p.dir("chest", V3(-1, 0, 0)));
      curl(p, "L", mixf(0.28f, 0.04f, pray));
    }
    look(p, -0.04f * reach, 0.32f * reach + 0.20f * pray);
  }});

  C.push_back({"garland", 6.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.4f, 8.f);
    float up = kf(t, {{0, 0}, {1.15f, 1}, {2.4f, 1}, {3.5f, 0.50f}, {4.8f, 0.50f}, {5.7f, 0.0f}});
    float fwd = kf(t, {{0.7f, 0}, {2.5f, 1}, {4.6f, 1}, {5.7f, 0}});
    p.pre("spine", qeuler(0.05f * fwd, 0, 0));
    p.pre("chest", qeuler(0.08f * fwd - 0.04f * up, 0, 0));
    p.fk();
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.058f, -0.538f, 0.05f));
      V3 hi = p.in("chest", V3(sx * 0.16f, 0.30f, 0.30f + 0.18f * fwd));
      armIK(p, s, lerp(hang, hi, up), p.dir("chest", V3(sx, -0.5f, -0.38f)));
      handAim(p, s, lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(-sx * 0.28f, 0.88f, 0.5f)), up),
              lerp(p.dir("chest", V3(-sx, 0, 0)), p.dir("chest", V3(-sx * 0.6f, 0, -0.6f)), up));
      curl(p, s, mixf(0.28f, 0.60f, up), 0.48f);
    }
    look(p, 0, -0.14f * up + 0.14f * fwd);
  }});

  auto ridePose = [=](Pose& p, float t) {
    float ph = std::fmod(t / 1.2f, 1.0f);
    float bob = std::sin(ph * 4 * PI);
    p.root = V3(0, 0.009f * bob, 0);
    p.e("hips", -0.05f + 0.028f * std::sin(ph * 2 * PI), 0, 0.015f * std::sin(ph * 2 * PI));
    p.e("spine", 0.055f - 0.020f * bob, 0, 0);
    p.e("chest", 0.0f, 0, 0);
    p.fk();
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 tgt = p.in("hips", V3(sx * 0.295f, -0.62f, 0.14f));
      legIK(p, s, tgt, p.dir("hips", V3(sx * 0.6f, 0.1f, 1)));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(0.14f, sx * 0.18f, 0));
    }
    breathe(p, t, 0.65f);
  };
  auto reins = [=](Pose& p, float t, const std::string& s) {
    float sx = sgn(s);
    V3 tg = p.in("hips", V3(sx * 0.088f, 0.22f + 0.01f * std::sin(t * 10.4f), 0.36f));
    armIK(p, s, tg, p.dir("chest", V3(sx, -0.3f, -0.5f)));
    handAim(p, s, p.dir("hips", V3(-sx * 0.5f, -0.2f, 1)), p.dir("hips", V3(-sx * 0.2f, -1, 0)));
    curl(p, s, 0.82f, 0.42f);
  };

  C.push_back({"ride", 4.8f, true, [=](Pose& p, float t) {
    ridePose(p, t); reins(p, t, "L"); reins(p, t, "R");
    look(p, 0.18f * wob(t * 0.32f, 4.f), 0.02f);
  }});

  C.push_back({"rideSurvey", 6.0f, false, [=](Pose& p, float t) {
    ridePose(p, t);
    reins(p, t, "L");
    float up = kf(t, {{0.25f, 0}, {1.20f, 1}, {4.6f, 1}, {5.6f, 0}});
    float pan = 0.22f * std::sin(std::max(0.f, t - 1.1f) * 1.1f) * up;
    p.pre("chest", qeuler(0, -0.18f * up + pan * 0.4f, 0));
    p.fk();
    V3 eye = p.in("head", V3(-0.032f, 0.072f, 0.165f));
    V3 rein = p.in("hips", V3(-0.088f, 0.22f, 0.36f));
    armIK(p, "R", lerp(rein, eye, up), p.dir("chest", V3(-1, -0.55f, -0.15f)));
    handAim(p, "R", lerp(p.dir("hips", V3(0.5f, -0.2f, 1)), p.dir("head", V3(0.12f, 0.18f, 1)), up),
            lerp(p.dir("hips", V3(0.2f, -1, 0)), p.dir("head", V3(1, 0, 0)), up));
    curl(p, "R", 0.80f, 0.48f);
    look(p, -0.22f * up + pan * 0.6f, -0.04f * up);
  }});

  C.push_back({"scoop", 6.0f, false, [=](Pose& p, float t) {
    float down = kf(t, {{0, 0}, {1.05f, 1}, {2.15f, 1}, {3.25f, 0.38f}});
    float hand = kf(t, {{0.35f, 0}, {1.25f, 1}, {2.25f, 1}, {3.30f, 2}});
    p.root = V3(0, -0.40f * down, 0.0f);
    p.e("hips", 0.33f * down, 0, 0);
    p.e("spine", 0.17f * down, 0, 0);
    p.e("chest", 0.12f * down - 0.07f * std::max(0.f, hand - 1.f), 0, 0);
    p.fk();
    legIK(p, "L", V3(0.11f, 0.082f, 0.08f), p.dir("hips", V3(0.35f, 0, 1)));
    legIK(p, "R", V3(-0.12f, 0.082f, -0.16f), p.dir("hips", V3(-0.3f, -0.3f, 1)));
    p("footL") = qnorm(p.wrot("shinL").conj());
    p("footR") = qnorm(p.wrot("shinR").conj() * qeuler(-0.28f * down, 0, 0));
    breathe(p, t);
    V3 hang = p.pos("armR") + p.dir("chest", V3(-0.058f, -0.538f, 0.05f));
    V3 ground = V3(-0.10f, 0.075f, 0.40f);
    V3 show = p.in("chest", V3(-0.08f, -0.03f, 0.42f));
    V3 tg = hand < 1.f ? lerp(hang, ground, hand) : lerp(ground, show, hand - 1.f);
    armIK(p, "R", tg, p.dir("chest", V3(-1, -0.2f, -0.45f)));
    float h1 = clampf(hand - 1.f, 0.f, 1.f);
    handAim(p, "R", lerp(V3(0, -0.3f, 1), p.dir("chest", V3(0.08f, 0.02f, 1)), h1), lerp(V3(0, -1, 0), V3(0, 1, 0), h1));
    curl(p, "R", 0.30f + 0.38f * clampf(hand, 0.f, 1.f) - 0.32f * h1, 0.38f);
    armIK(p, "L", p.in("shinL", V3(0.02f, 0.06f, 0.08f)), p.dir("chest", V3(1, 0, -0.3f)));
    handAim(p, "L", p.dir("shinL", V3(-0.3f, -1, 0.3f)), p.dir("shinL", V3(-0.5f, 0, -1)));
    curl(p, "L", 0.42f);
    look(p, -0.06f * h1, 0.42f * down + 0.14f * h1);
  }});

  C.push_back({"think", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.6f, 11.f);
    armIK(p, "L", p.in("spine", V3(-0.03f, 0.04f, 0.17f)), p.dir("chest", V3(1, -0.3f, -0.4f)));
    handAim(p, "L", p.dir("spine", V3(-1, 0, 0.2f)), p.dir("spine", V3(0, 0.2f, -1)));
    curl(p, "L", 0.35f);
    V3 chin = p.in("head", V3(-0.022f, -0.042f, 0.125f));
    armIK(p, "R", chin, p.dir("chest", V3(-0.35f, -1, 0.1f)));
    handAim(p, "R", p.dir("head", V3(0.2f, 0.88f, 0.3f)), p.dir("head", V3(0.5f, 0, -1)));
    curl(p, "R", 0.56f, 0.30f);
    look(p, 0.10f * wob(t * 0.4f, 3.f), 0.07f + 0.04f * wob(t * 0.3f, 1.f), 0.09f + 0.04f * wob(t * 0.35f, 8.f));
  }});

  // Inspect Kallanai stone: lean forward to press hand onto ancient granite masonry, nod, then gesture across weir
  C.push_back({"inspectStone", 6.5f, false, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 14.f);
    float touch = kf(t, {{0.0f, 0}, {0.9f, 1}, {2.4f, 1}, {3.3f, 0}});
    float gest = kf(t, {{3.1f, 0}, {4.1f, 1}, {5.6f, 1}, {6.4f, 0.2f}});
    p.root.y -= 0.14f * touch;
    p.pre("spine", qeuler(0.18f * touch, 0, 0));
    p.pre("chest", qeuler(0.15f * touch, -0.18f * touch - 0.14f * gest, 0));
    p.fk();
    V3 hangR = p.pos("armR") + p.dir("chest", V3(-0.058f, -0.538f, 0.05f));
    V3 stonePos = p.in("hips", V3(-0.22f, -0.02f, 0.44f));
    V3 sweepPos = p.in("chest", V3(-0.36f, 0.06f, 0.38f));
    V3 tgR = lerp(lerp(hangR, stonePos, touch), sweepPos, gest);
    armIK(p, "R", tgR, p.dir("chest", V3(-0.8f, -0.6f, -0.35f)));
    handAim(p, "R", lerp(p.dir("chest", V3(-0.2f, -0.2f, 1)), p.dir("chest", V3(-0.5f, 0.15f, 0.85f)), gest),
            lerp(p.dir("chest", V3(0, -1, 0.2f)), p.dir("chest", V3(0.1f, 1, 0.1f)), gest));
    curl(p, "R", mixf(0.14f, 0.10f, gest));
    V3 hangL = p.pos("armL") + p.dir("chest", V3(0.058f, -0.538f, 0.05f));
    armIK(p, "L", hangL, p.dir("chest", V3(0.36f, 0, -1)));
    handAim(p, "L", p.dir("chest", V3(0.04f, -1, 0.12f)), p.dir("chest", V3(-1, 0, 0.08f)));
    curl(p, "L", 0.30f);
    float nod = std::sin(std::max(0.f, t - 1.3f) * 7.f) * kf(t, {{1.3f, 0}, {1.5f, 1}, {2.2f, 1}, {2.5f, 0}}) * 0.12f;
    look(p, -0.22f * touch - 0.30f * gest, 0.24f * touch + nod - 0.04f * gest);
  }});

  C.push_back({"present", 6.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.6f, 5.f);
    float a = bounce(t / 0.95f) * kf(t, {{0, 1}, {4.8f, 1}, {5.9f, 0}});
    p.pre("chest", qeuler(0, -0.15f * a, 0));
    p.fk();
    V3 hang = p.pos("armR") + p.dir("chest", V3(-0.058f, -0.538f, 0.05f));
    V3 out = p.in("chest", V3(-0.38f, 0.04f, 0.38f));
    armIK(p, "R", lerp(hang, out, a), p.dir("chest", V3(-0.45f, -1, -0.3f)));
    handAim(p, "R", lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(-0.55f, 0.12f, 0.82f)), a),
            lerp(p.dir("chest", V3(1, 0, 0)), p.dir("chest", V3(0.1f, 1, 0.1f)), a));
    curl(p, "R", mixf(0.28f, 0.10f, a));
    V3 hL = p.pos("armL") + p.dir("chest", V3(0.058f, -0.538f, 0.05f));
    armIK(p, "L", hL, p.dir("chest", V3(0.35f, 0, -1)));
    handAim(p, "L", p.dir("chest", V3(0.05f, -1, 0.12f)), p.dir("chest", V3(-1, 0, 0.08f)));
    curl(p, "L", 0.30f);
    look(p, -0.34f * a, 0.0f);
  }});

  // Directing construction works: left hand holds blueprint scroll, right hand points toward the weir
  C.push_back({"directWorks", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.55f, 9.f);
    float pt = 0.5f + 0.5f * std::sin(t * 2 * PI / 6.0f - 0.6f);
    p.pre("chest", qeuler(0, -0.16f * pt, 0));
    p.fk();
    armIK(p, "L", p.in("chest", V3(0.14f, -0.14f, 0.24f)), p.dir("chest", V3(0.8f, -0.6f, -0.4f)));
    handAim(p, "L", p.dir("chest", V3(-0.3f, 0.1f, 0.9f)), p.dir("chest", V3(0, 1, 0)));
    curl(p, "L", 0.72f, 0.5f);
    V3 restR = p.in("chest", V3(-0.14f, -0.12f, 0.26f));
    V3 pointR = p.in("chest", V3(-0.32f, 0.12f, 0.44f));
    armIK(p, "R", lerp(restR, pointR, pt), p.dir("chest", V3(-0.6f, -0.8f, -0.3f)));
    handAim(p, "R", p.dir("chest", V3(-0.35f, 0.15f, 0.92f)), p.dir("chest", V3(0.2f, -1, 0)));
    curl(p, "R", mixf(0.35f, 0.18f, pt));
    look(p, -0.24f * pt + 0.08f * wob(t * 0.4f, 2.f), -0.04f * pt);
  }});

  C.push_back({"crossShake", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 13.f);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 el = p.in("chest", V3(-sx * 0.145f, -0.08f + (s == "L" ? 0.022f : 0.0f), 0.15f));
      armIK(p, s, el, p.dir("chest", V3(sx * 0.6f, -1, 0)));
      handAim(p, s, p.dir("chest", V3(-sx, -0.1f, 0.1f)), p.dir("chest", V3(0, 0, -1)));
      curl(p, s, 0.42f);
    }
    float sh = std::sin(t * 2 * PI * 1.5f) * kf(std::fmod(t, 6.0f), {{0.3f, 0}, {0.65f, 1}, {2.2f, 1}, {2.65f, 0}});
    look(p, 0.22f * sh + 0.05f * wob(t, 2.f), 0.04f, -0.03f);
  }});

  C.push_back({"dismissWave", 5.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 15.f);
    float wv = kf(std::fmod(t, 5.0f), {{0.2f, 0}, {0.8f, 1}, {2.6f, 1}, {3.3f, 0}});
    float osc = std::sin(t * 7.5f) * wv;
    armIK(p, "L", p.in("hips", V3(0.14f, 0.05f, -0.12f)), p.dir("chest", V3(1, -0.3f, -0.4f)));
    handAim(p, "L", p.dir("hips", V3(0, -1, 0)), p.dir("hips", V3(-1, 0, 0)));
    curl(p, "L", 0.4f);
    V3 hangR = p.pos("armR") + p.dir("chest", V3(-0.058f, -0.538f, 0.05f));
    V3 waveR = p.in("chest", V3(-0.18f + 0.10f * osc, -0.06f, 0.36f));
    armIK(p, "R", lerp(hangR, waveR, wv), p.dir("chest", V3(-0.7f, -0.8f, -0.3f)));
    handAim(p, "R", p.dir("chest", V3(0.2f * osc, 0.1f, 1)), p.dir("chest", V3(0, -1, 0.2f)));
    curl(p, "R", 0.16f);
    look(p, 0.16f * osc, 0.08f * wv);
  }});

  C.push_back({"slam", 5.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.3f, 17.f);
    float raise = kf(t, {{0, 0}, {0.35f, 1}, {0.50f, 1}});
    float hit = kf(t, {{0.50f, 0}, {0.64f, 1}});
    float lean = kf(t, {{0.35f, 0}, {0.68f, 1}, {2.8f, 1}, {3.7f, 0.3f}});
    float back = kf(t, {{3.0f, 0}, {4.0f, 1}});
    p.pre("spine", qeuler(0.18f * lean, 0, 0));
    p.pre("chest", qeuler(0.13f * lean, 0.08f * lean, 0));
    p.fk();
    V3 hang = p.pos("armR") + p.dir("chest", V3(-0.058f, -0.538f, 0.05f));
    V3 up = p.in("chest", V3(-0.18f, 0.06f, 0.26f));
    V3 table = V3(-0.16f, 0.815f, 0.38f);
    V3 tg = hit > 0.f ? lerp(up, table, hit) : lerp(hang, up, raise);
    tg = lerp(tg, hang, back);
    armIK(p, "R", tg, p.dir("chest", V3(-1, -0.2f, -0.5f)));
    handAim(p, "R", p.dir("chest", V3(0, -0.25f, 1)), p.dir("chest", V3(0, -1, 0.15f)));
    curl(p, "R", 0.22f * (1.f - back) + 0.30f * back, 0.35f);
    V3 hl = p.pos("armL") + p.dir("chest", V3(0.058f, -0.538f, 0.05f));
    V3 tl = V3(0.20f, 0.815f, 0.35f);
    armIK(p, "L", lerp(hl, tl, lean * (1.f - back)), p.dir("chest", V3(1, -0.2f, -0.5f)));
    handAim(p, "L", p.dir("chest", V3(0, -0.3f, 1)), p.dir("chest", V3(-0.15f, -1, 0)));
    curl(p, "L", 0.18f);
    look(p, 0.0f, -0.06f * lean + 0.04f * back);
  }});

  C.push_back({"sitSad", 8.0f, true, [=](Pose& p, float t) {
    p.root = V3(0, -0.79f, 0);
    p.e("hips", -0.34f, 0, 0); p.e("spine", 0.44f, 0, 0); p.e("chest", 0.28f + 0.02f * std::sin(t * 1.3f), 0, 0);
    p.fk();
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      legIK(p, s, V3(sx * 0.13f, 0.075f, 0.38f), V3(sx * 0.15f, 1, 0.2f));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj());
    }
    breathe(p, t, 1.35f);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 kn = p.pos("shin" + s);
      armIK(p, s, kn + V3(-sx * 0.09f, -0.05f, 0.05f), p.dir("chest", V3(sx, -0.3f, -0.4f)));
      handAim(p, s, V3(-sx, -0.3f, 0), V3(0, 0, -1));
      curl(p, s, 0.48f);
    }
    look(p, 0.05f * wob(t * 0.2f, 1.f), 0.42f + 0.04f * wob(t * 0.3f, 2.f));
  }});

  C.push_back({"collapse", 6.0f, false, [=](Pose& p, float t) {
    float k = kf(t, {{0.2f, 0}, {1.6f, 1}});
    float sit = kf(t, {{1.6f, 0}, {2.8f, 1}});
    p.root = V3(0, -0.43f * k - 0.20f * sit, -0.08f * k);
    p.e("hips", -0.10f * k + 0.28f * sit, 0, 0.04f * k);
    p.e("spine", 0.15f * k + 0.10f * sit, 0, 0);
    p.e("chest", 0.20f * k + 0.10f * sit, 0, 0);
    p.fk();
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 an = p.r->rest("foot" + s);
      V3 kneel(sx * 0.12f, 0.06f, -0.46f);
      legIK(p, s, lerp(an, kneel, smooth01(k * 1.1f - (s == "L" ? 0.1f : 0))), V3(sx * 0.1f, -0.6f * k, 1));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(1.15f * k, 0, 0));
    }
    breathe(p, t, 1.5f);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.068f, -0.535f, 0.05f));
      V3 knee = p.pos("shin" + s) + V3(0, 0.05f, 0.05f);
      armIK(p, s, lerp(hang, knee, sit), p.dir("chest", V3(sx * 0.4f, 0, -1)));
      handAim(p, s, p.dir("chest", V3(0, -1, 0.2f)), p.dir("chest", V3(-sx, 0, 0)));
      curl(p, s, 0.35f);
    }
    look(p, 0, 0.18f + 0.34f * k);
  }});

  C.push_back({"lookSky", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.6f, 19.f);
    V3 brow = p.in("head", V3(-0.015f, 0.095f, 0.155f));
    armIK(p, "R", brow, p.dir("chest", V3(-1, -0.35f, 0)));
    handAim(p, "R", p.dir("head", V3(1, 0.05f, 0.2f)), p.dir("head", V3(0, -1, 0.2f)));
    curl(p, "R", 0.14f);
    V3 hL = p.pos("armL") + p.dir("chest", V3(0.058f, -0.538f, 0.05f));
    armIK(p, "L", hL, p.dir("chest", V3(0.35f, 0, -1)));
    handAim(p, "L", p.dir("chest", V3(0.05f, -1, 0.12f)), p.dir("chest", V3(-1, 0, 0.08f)));
    curl(p, "L", 0.30f);
    look(p, 0.22f * wob(t * 0.25f, 4.f), -0.42f + 0.04f * wob(t * 0.4f, 7.f));
  }});

  C.push_back({"plant", 2.4f, true, [=](Pose& p, float t) {
    float ph = std::fmod(t / 2.4f, 1.0f);
    p.root = V3(0, -0.10f, -0.05f);
    p.e("hips", 0.72f, 0.05f * std::sin(ph * 2 * PI), 0);
    p.e("spine", 0.28f, 0, 0);
    p.e("chest", 0.18f, 0.08f * std::sin(ph * 2 * PI), 0);
    p.fk();
    legIK(p, "L", V3(0.13f, 0.082f, 0.10f), p.dir("hips", V3(0.2f, -0.5f, 1)));
    legIK(p, "R", V3(-0.13f, 0.082f, -0.10f), p.dir("hips", V3(-0.2f, -0.5f, 1)));
    p("footL") = qnorm(p.wrot("shinL").conj());
    p("footR") = qnorm(p.wrot("shinR").conj());
    breathe(p, t);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      float q = std::fmod(ph + (s == "L" ? 0 : 0.5f), 1.0f);
      float dip = std::max(0.f, std::sin(q * 2 * PI));
      V3 tg(sx * 0.14f + 0.05f * std::cos(q * 2 * PI), 0.12f + 0.16f * (1.f - dip), 0.46f + 0.05f * std::sin(q * 2 * PI));
      armIK(p, s, tg, p.dir("chest", V3(sx, 0, -0.3f)));
      handAim(p, s, V3(0, -1, 0.3f), V3(-sx * 0.3f, 0, -1));
      curl(p, s, 0.52f);
    }
    look(p, 0, -0.22f);
  }});

  C.push_back({"cheer", 5.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 23.f);
    float a = bounce(std::max(0.f, t - 0.15f) / 0.85f) * kf(t, {{0, 1}, {4.0f, 1}, {4.9f, 0.0f}});
    p.root.y += 0.028f * a * std::max(0.f, std::sin(t * 6.8f));
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      V3 hang = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.058f, -0.538f, 0.05f));
      V3 up = p.pos("arm" + s) + p.dir("chest", V3(sx * 0.28f, 0.40f, 0.18f));
      armIK(p, s, lerp(hang, up, a), p.dir("chest", V3(sx, -0.5f, -0.6f)));
      handAim(p, s, lerp(p.dir("chest", V3(0, -1, 0.1f)), p.dir("chest", V3(sx * 0.35f, 1, 0.2f)), a), p.dir("chest", V3(-sx * 0.5f, 0, 1)));
      curl(p, s, 0.22f);
    }
    look(p, 0.08f * std::sin(t * 3.f) * a, -0.24f * a);
  }});

  C.push_back({"guideChild", 6.0f, true, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 25.f);
    float g = 0.55f + 0.45f * std::sin(t * 2 * PI / 6.0f);
    p.pre("chest", qeuler(0.05f, 0.14f, 0));
    p.fk();
    armIK(p, "R", p.in("chest", V3(-0.26f, -0.05f, 0.34f)), p.dir("chest", V3(-0.7f, -0.8f, -0.3f)));
    handAim(p, "R", p.dir("chest", V3(-0.3f, 0.05f, 0.95f)), p.dir("chest", V3(0.1f, 1, 0.1f)));
    curl(p, "R", mixf(0.28f, 0.12f, g));
    armIK(p, "L", p.in("chest", V3(0.24f, -0.22f, 0.16f)), p.dir("chest", V3(0.8f, -0.5f, -0.3f)));
    handAim(p, "L", p.dir("chest", V3(0.2f, -0.8f, 0.4f)), p.dir("chest", V3(-1, 0, 0)));
    curl(p, "L", 0.30f);
    look(p, 0.18f * g, 0.16f);
  }});

  C.push_back({"childPoint", 5.0f, false, [=](Pose& p, float t) {
    stand(p, t, 0.5f, 27.f);
    float a = bounce(std::max(0.f, t - 0.1f) / 0.8f) * kf(t, {{0, 1}, {4.2f, 1}, {4.9f, 0.2f}});
    p.pre("spine", qeuler(0.06f * a, 0, 0));
    p.pre("chest", qeuler(0.05f * a, -0.14f * a, 0));
    p.fk();
    V3 hang = p.pos("armR") + p.dir("chest", V3(-0.058f, -0.538f, 0.05f));
    V3 pt = p.in("chest", V3(-0.18f, 0.06f, 0.44f));
    armIK(p, "R", lerp(hang, pt, a), p.dir("chest", V3(-0.6f, -0.8f, -0.3f)));
    handAim(p, "R", p.dir("chest", V3(-0.15f, 0.08f, 0.98f)), p.dir("chest", V3(0.2f, -1, 0)));
    curl(p, "R", 0.16f);
    V3 hL = p.pos("armL") + p.dir("chest", V3(0.058f, -0.538f, 0.05f));
    armIK(p, "L", hL, p.dir("chest", V3(0.35f, 0, -1)));
    handAim(p, "L", p.dir("chest", V3(0.05f, -1, 0.12f)), p.dir("chest", V3(-1, 0, 0.08f)));
    curl(p, "L", 0.30f);
    look(p, -0.18f * a, 0.06f * a);
  }});

  auto sitCross = [=](Pose& p, float t) {
    p.root = V3(0, -0.79f, 0);
    p.e("hips", -0.14f, 0, 0); p.e("spine", 0.11f, 0, 0); p.e("chest", 0.05f, 0, 0);
    p.fk();
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      legIK(p, s, V3(-sx * 0.10f, 0.068f, 0.24f + (s == "L" ? 0.03f : 0)), V3(sx * 1.f, 0.25f, 0.4f));
      p("foot" + s) = qnorm(p.wrot("shin" + s).conj() * qeuler(0.20f, -sx * 0.78f, sx * 0.58f));
    }
    breathe(p, t);
  };

  C.push_back({"sitCross", 8.0f, true, [=](Pose& p, float t) {
    sitCross(p, t);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      armIK(p, s, p.in("hips", V3(sx * 0.17f, 0.06f, 0.24f)), p.dir("chest", V3(sx, 0, -0.6f)));
      handAim(p, s, p.dir("hips", V3(-sx * 0.2f, -0.5f, 1)), p.dir("hips", V3(0, -1, 0)));
      curl(p, s, 0.34f);
    }
    look(p, 0.14f * wob(t * 0.3f, 2.f), 0.06f);
  }});

  C.push_back({"eat", 3.2f, true, [=](Pose& p, float t) {
    sitCross(p, t);
    float ph = std::fmod(t / 3.2f, 1.0f);
    float lift = kf(ph, {{0.0f, 0}, {0.18f, 0}, {0.46f, 1}, {0.62f, 1}, {0.90f, 0}});
    float mix = kf(ph, {{0.0f, 0}, {0.09f, 1}, {0.18f, 0}});
    p.pre("chest", qeuler(0.09f * lift, 0, 0));
    p.fk();
    V3 leaf(-0.05f + 0.03f * mix, 0.085f, 0.41f);
    V3 mouth = p.in("head", V3(0.0f, -0.036f, 0.165f));
    armIK(p, "R", lerp(leaf, mouth, lift), p.dir("chest", V3(-1, -0.5f, -0.4f)));
    handAim(p, "R", lerp(V3(0.2f, -0.6f, 1), p.dir("head", V3(0.3f, 0.2f, -1)), lift),
            lerp(V3(0, -1, 0), p.dir("head", V3(0, 1, 0)), lift));
    curl(p, "R", 0.52f, 0.48f);
    armIK(p, "L", p.in("hips", V3(0.17f, 0.06f, 0.24f)), p.dir("chest", V3(1, 0, -0.6f)));
    handAim(p, "L", p.dir("hips", V3(0.2f, -0.5f, 1)), p.dir("hips", V3(0, -1, 0)));
    curl(p, "L", 0.34f);
    look(p, 0.0f, 0.28f - 0.28f * lift);
  }});

  C.push_back({"hammer", 1.25f, true, [=](Pose& p, float t) {
    float ph = std::fmod(t / 1.25f, 1.0f);
    float sw = ph < 0.62f ? smoother01(ph / 0.62f) : 1.f - smoother01((ph - 0.62f) / 0.14f);
    p.root = V3(0, -0.49f, 0);
    p.e("hips", 0.24f, 0, 0);
    p.e("spine", 0.15f + 0.10f * (1.f - sw), 0, 0);
    p.e("chest", 0.24f - 0.34f * sw, 0, 0);
    p.fk();
    legIK(p, "L", V3(0.12f, 0.082f, 0.30f), p.dir("hips", V3(0.2f, 0.4f, 1)));
    legIK(p, "R", V3(-0.12f, 0.115f, -0.37f), p.dir("hips", V3(-0.2f, -1, 0.3f)));
    p("footL") = qnorm(p.wrot("shinL").conj());
    p("footR") = qnorm(p.wrot("shinR").conj() * qeuler(0.88f, 0, 0));
    breathe(p, t);
    V3 lo(0.0f, 0.39f, 0.40f), hi = p.in("chest", V3(0.0f, 0.38f, 0.12f));
    V3 tg = lerp(lo, hi, sw);
    for (std::string s : {"L", "R"}) {
      float sx = sgn(s);
      armIK(p, s, tg + V3(sx * 0.03f, s == "L" ? -0.06f : 0.0f, 0), p.dir("chest", V3(sx, -0.6f, -0.3f)));
      handAim(p, s, p.dir("chest", V3(-sx, 0.0f, 0.1f)), p.dir("chest", V3(0, sw > 0.5f ? -1.f : 1.f, 0)));
      curl(p, s, 0.90f, 0.78f);
    }
    look(p, 0, 0.34f - 0.20f * sw);
  }});

  (void)R;
  return C;
}

inline std::vector<Clip> horseClips(const Rig& R) {
  std::vector<Clip> C;
  const float PI = 3.14159265f;
  auto legs = [=](Pose& p, float t, float speed) {
    float ph = std::fmod(t / 1.2f, 1.0f);
    const char* L[4] = {"FL", "FR", "BL", "BR"};
    float off[4] = {0.0f, 0.5f, 0.75f, 0.25f};
    for (int i = 0; i < 4; i++) {
      float q = std::fmod(ph + off[i], 1.0f) * 2 * PI;
      bool front = i < 2;
      float sw = std::sin(q) * speed, lift = std::max(0.f, -std::cos(q)) * speed;
      p.e(std::string("up") + L[i], -0.32f * sw, 0, 0);
      p.e(std::string("lo") + L[i], front ? -0.88f * lift * lift : 0.58f * lift, 0, 0);
      p.e(std::string("hoof") + L[i], front ? -0.58f * lift : -0.48f * lift, 0, 0);
    }
    p.root = V3(0, 0.022f * std::sin(ph * 4 * PI) * speed, 0);
    p.e("body", 0.0f, 0.0f, 0.02f * std::sin(ph * 2 * PI) * speed);
    p.e("neck", 0.065f * std::sin(ph * 4 * PI) * speed, 0, 0);
    p.e("head", -0.045f * std::sin(ph * 4 * PI + 0.6f) * speed, 0, 0);
    p.e("tail", 0.12f, 0.16f * std::sin(t * 2.2f), 0);
  };
  C.push_back({"walk", 2.4f, true, [=](Pose& p, float t) { legs(p, t, 1.0f); }});
  C.push_back({"idle", 6.0f, true, [=](Pose& p, float t) {
    legs(p, 0, 0.0f);
    p.e("neck", 0.24f + 0.05f * wob(t * 0.4f, 1.f), 0.10f * wob(t * 0.3f, 2.f), 0);
    p.e("tail", 0.12f, 0.28f * wob(t * 0.8f, 3.f), 0);
  }});
  (void)R;
  return C;
}

inline void writeClips(const Rig& R, const std::vector<Clip>& C, const std::string& path, float fps = 30.f) {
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
      for (int b = 0; b < R.NB; b++) {
        Q q = qnorm(p.L[b]);
        fprintf(f, "%s%.4f,%.4f,%.4f,%.4f", (i || b) ? "," : "", q.x, q.y, q.z, q.w);
      }
      roots.push_back(p.root);
    }
    fprintf(f, "],\"root\":[");
    for (int i = 0; i < N; i++) fprintf(f, "%s%.4f,%.4f,%.4f", i ? "," : "", roots[i].x, roots[i].y, roots[i].z);
    fprintf(f, "]}");
  }
  fprintf(f, "}}\n");
  fclose(f);
}
