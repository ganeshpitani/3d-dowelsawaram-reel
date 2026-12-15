// Builds natural-proportion human bodies (and a horse) as signed-distance primitive lists.
// Coordinates: metres, Y up, the character faces +Z, character's left side is +X.
#pragma once
#include "sdf.hpp"
#include <map>

enum Outfit { O_COTTON, O_SAREE, O_FARMER, O_OFFICER, O_WORKER, O_FAMINE, O_CHILD, O_ELDER_WOMAN };
enum HairStyle { H_SHORT, H_BUN, H_RECEDING, H_TURBAN, H_HEADCLOTH, H_CHILD };

struct Params {
  std::string name;
  float height = 1.75f;     // overall height
  float build = 1.0f;       // limb / torso girth
  float shoulders = 1.0f;   // shoulder width
  float hips = 1.0f;        // pelvis width
  float headScale = 1.0f;
  bool female = false;
  Outfit outfit = O_FARMER;
  HairStyle hair = H_SHORT;
  bool whiskers = false, moustache = false;
  float belly = 0.0f;
};

struct Builder {
  Character ch;
  Params P;
  float S = 1;              // height scale
  std::map<std::string, V3> J;   // joint positions (base 1.75 m skeleton, before scale)
  std::map<std::string, std::vector<int>> part;   // named body-prim groups for clothing

  V3 sc(V3 p) const { return p * S; }
  int bone(const std::string& n) const { int i = ch.boneIndex(n); if (i < 0) { fprintf(stderr, "no bone %s\n", n.c_str()); exit(1); } return i; }

  // --- primitive helpers (input in base coordinates, scaled on insert)
  Prim& push(Prim p, const std::string& grp) {
    ch.prims.push_back(p);
    if (!grp.empty()) part[grp].push_back((int)ch.prims.size() - 1);
    return ch.prims.back();
  }
  Prim& sphere(const std::string& b, V3 c, float r, float k, int mat = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_SPHERE; p.a = sc(c); p.r1 = r * S; p.k = k * S; p.bone = bone(b); p.mat = mat; return push(p, grp);
  }
  Prim& cone(const std::string& b, V3 a, V3 c, float r1, float r2, float k, int mat = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_ROUNDCONE; p.a = sc(a); p.b = sc(c); p.r1 = r1 * S; p.r2 = r2 * S; p.k = k * S; p.bone = bone(b); p.mat = mat; return push(p, grp);
  }
  Prim& ell(const std::string& b, V3 c, V3 r, float k, Q rot = Q(), int mat = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_ELLIPSOID; p.c = sc(c); p.s = r * S; p.qinv = rot.conj(); p.k = k * S; p.bone = bone(b); p.mat = mat; return push(p, grp);
  }
  Prim& box(const std::string& b, V3 c, V3 h, float round, float k, Q rot = Q(), int mat = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_ROUNDBOX; p.c = sc(c); p.s = h * S; p.round = round * S; p.qinv = rot.conj(); p.k = k * S; p.bone = bone(b); p.mat = mat; return push(p, grp);
  }
  Prim& torus(const std::string& b, V3 c, float R, float r, float k, Q rot = Q(), int mat = M_SKIN) {
    Prim p; p.type = P_TORUS; p.c = sc(c); p.r1 = R * S; p.r2 = r * S; p.qinv = rot.conj(); p.k = k * S; p.bone = bone(b); p.mat = mat; return push(p, "");
  }
  Prim& capcone(const std::string& b, V3 c, float halfH, float rBot, float rTop, V3 squash, float k, int mat) {
    Prim p; p.type = P_CAPCONE; p.c = sc(c); p.s = V3(squash.x, halfH * S, squash.z); p.r1 = rBot * S; p.r2 = rTop * S; p.k = k * S; p.bone = bone(b); p.mat = mat; return push(p, "");
  }
  Prim& sub(Prim& p) { p.op = OP_SUB; p.bodyPart = false; return p; }
  // clothing layer: inflate a set of named body groups, then clip
  Prim& cloth(std::vector<std::string> groups, float inflate, int mat, float gk = 0.03f) {
    Prim p; p.type = P_GROUP; p.op = OP_CLOTH; p.mat = mat; p.inflate = inflate * S; p.gk = gk * S; p.bodyPart = false; p.bone = 0;
    for (auto& g : groups) for (int i : part[g]) p.group.push_back(i);
    ch.prims.push_back(p); return ch.prims.back();
  }
  static Plane above(float y) { return {V3(0, -1, 0), -y}; }       // keep y >= value (scaled later)
  static Plane below(float y) { return {V3(0, 1, 0), y}; }         // keep y <= value
  Plane planeS(V3 n, V3 through) const { n = norm(n); return {n, dot(n, sc(through))}; }  // keep dot(n,p) <= dot(n,through)
  void clipY(Prim& p, float lo, float hi) { if (lo > -1e8f) p.clips.push_back({V3(0, -1, 0), -lo * S}); if (hi < 1e8f) p.clips.push_back({V3(0, 1, 0), hi * S}); }
  Prim& clothPrim(Prim& p) { p.op = OP_CLOTH; p.bodyPart = false; return p; }

  void addBone(const std::string& n, const std::string& parent, V3 pos) {
    Bone b; b.name = n; b.parent = parent.empty() ? -1 : ch.boneIndex(parent); b.pos = sc(pos);
    ch.bones.push_back(b); J[n] = pos;
  }

  // ------------------------------------------------------------------ skeleton
  void skeleton() {
    float sw = P.shoulders, hw = P.hips;
    addBone("hips", "", {0, 0.97f, 0});
    addBone("spine", "hips", {0, 1.075f, -0.005f});
    addBone("chest", "spine", {0, 1.23f, -0.012f});
    addBone("neck", "chest", {0, 1.445f, -0.022f});
    addBone("head", "neck", {0, 1.595f, -0.012f});
    for (int side = 0; side < 2; side++) {
      float sx = side == 0 ? 1.f : -1.f; std::string s = side == 0 ? "L" : "R";
      addBone("clav" + s, "chest", {sx * 0.025f, 1.425f, 0.0f});
      // A-pose rest: arms hang 45 degrees out from the body so the mesh never fuses arm and torso
      V3 sh(sx * 0.178f * sw, 1.41f, -0.018f);
      V3 dir = norm(V3(sx * 0.707f, -0.707f, -0.04f));
      V3 el = sh + dir * 0.29f, wr = el + norm(dir + V3(0, 0, 0.1f)) * 0.252f;
      V3 hd = norm(dir + V3(0, 0, 0.05f));
      Q hq = qfromto({0, -1, 0}, hd);
      V3 kn = wr + hd * 0.087f, fb = kn + hd * 0.04f;
      addBone("arm" + s, "clav" + s, sh);
      addBone("fore" + s, "arm" + s, el);
      addBone("hand" + s, "fore" + s, wr);
      addBone("fing" + s, "hand" + s, kn);
      addBone("fingB" + s, "fing" + s, fb);
      addBone("thumb" + s, "hand" + s, wr + hq.rot(V3(-sx * 0.008f, -0.024f, 0.026f)));
      addBone("thigh" + s, "hips", {sx * 0.088f * hw, 0.925f, 0.0f});
      addBone("shin" + s, "thigh" + s, {sx * 0.094f * hw, 0.505f, 0.012f});
      addBone("foot" + s, "shin" + s, {sx * 0.098f * hw, 0.085f, -0.022f});
      addBone("toe" + s, "foot" + s, {sx * 0.104f * hw, 0.022f, 0.118f});
    }
  }

  // ------------------------------------------------------------------ body
  void body() {
    float b = P.build, f = P.female ? 1.f : 0.f;
    float hw = P.hips, sw = P.shoulders;
    // pelvis and seat
    ell("hips", {0, 0.952f, -0.006f}, V3(0.155f * hw * (1 + 0.08f * f), 0.11f, 0.102f) * b, 0, Q(), M_SKIN, "pelvis");
    ell("hips", {0.064f * hw, 0.905f, -0.058f}, V3(0.072f, 0.082f, 0.062f) * b * (1 + 0.1f * f), 0.05f, Q(), M_SKIN, "pelvis");
    ell("hips", {-0.064f * hw, 0.905f, -0.058f}, V3(0.072f, 0.082f, 0.062f) * b * (1 + 0.1f * f), 0.05f, Q(), M_SKIN, "pelvis");
    // abdomen / waist
    ell("spine", {0, 1.095f, 0.004f + 0.03f * P.belly}, V3(0.132f * (1 - 0.06f * f), 0.135f, 0.09f + 0.05f * P.belly) * b, 0.07f, Q(), M_SKIN, "torso");
    // rib cage and back
    ell("chest", {0, 1.285f, -0.012f}, V3(0.148f * sw * (1 - 0.06f * f), 0.162f, 0.1f) * b, 0.07f, Q(), M_SKIN, "torso");
    ell("chest", {0.068f, 1.33f, -0.062f}, V3(0.068f, 0.085f, 0.04f) * b, 0.05f, Q(), M_SKIN, "torso");
    ell("chest", {-0.068f, 1.33f, -0.062f}, V3(0.068f, 0.085f, 0.04f) * b, 0.05f, Q(), M_SKIN, "torso");
    if (!P.female) {
      ell("chest", {0.064f, 1.322f, 0.045f}, V3(0.066f, 0.046f, 0.024f) * b, 0.04f, qaxis({0, 0, 1}, -0.2f), M_SKIN, "torso");
      ell("chest", {-0.064f, 1.322f, 0.045f}, V3(0.066f, 0.046f, 0.024f) * b, 0.04f, qaxis({0, 0, 1}, 0.2f), M_SKIN, "torso");
    } else {
      sphere("chest", {0.068f, 1.272f, 0.058f}, 0.054f * b, 0.05f, M_SKIN, "torso");
      sphere("chest", {-0.068f, 1.272f, 0.058f}, 0.054f * b, 0.05f, M_SKIN, "torso");
    }
    // trapezius and neck
    cone("chest", {0.035f, 1.455f, -0.032f}, {0.165f * sw, 1.42f, -0.024f}, 0.038f * b, 0.032f * b, 0.05f, M_SKIN, "torso");
    cone("chest", {-0.035f, 1.455f, -0.032f}, {-0.165f * sw, 1.42f, -0.024f}, 0.038f * b, 0.032f * b, 0.05f, M_SKIN, "torso");
    cone("neck", {0, 1.42f, -0.022f}, {0, 1.61f, -0.012f}, 0.054f * b * (1 - 0.1f * f), 0.046f * (1 - 0.08f * f), 0.04f, M_SKIN, "neck");
    if (!P.female) sphere("neck", {0, 1.525f, 0.03f}, 0.011f, 0.02f, M_SKIN, "neck");

    for (int side = 0; side < 2; side++) {
      float sx = side == 0 ? 1.f : -1.f; std::string s = side == 0 ? "L" : "R";
      V3 sh = J["arm" + s], el = J["fore" + s], wr = J["hand" + s], kn = J["fing" + s], fb = J["fingB" + s];
      float bf = b * (1 - 0.12f * f);
      // shoulder cap (deltoid) and upper arm
      sphere("arm" + s, sh + V3(sx * 0.004f, -0.014f, 0.002f), 0.044f * bf, 0.045f, M_SKIN, "arm" + s);
      cone("arm" + s, sh + V3(0, -0.02f, 0), el, 0.041f * bf, 0.032f * bf, 0.03f, M_SKIN, "arm" + s);
      ell("arm" + s, lerp(sh, el, 0.45f) + V3(0, 0, 0.018f), V3(0.029f, 0.07f, 0.028f) * bf, 0.03f, qfromto({0, -1, 0}, norm(el - sh)), M_SKIN, "arm" + s);
      // forearm
      cone("fore" + s, el, wr, 0.034f * bf, 0.023f * bf, 0.02f, M_SKIN, "fore" + s);
      ell("fore" + s, lerp(el, wr, 0.25f) + V3(0, 0, 0.004f), V3(0.034f, 0.068f, 0.03f) * bf, 0.03f, qfromto({0, -1, 0}, norm(wr - el)), M_SKIN, "fore" + s);
      // hand: palm frame (down = along arm, width along z, thickness along x)
      float hs = P.female ? 0.9f : 1.0f;
      V3 down = norm(kn - wr);
      Q handRot = qfromto({0, -1, 0}, down);
      box("hand" + s, lerp(wr, kn, 0.55f), V3(0.0135f, 0.044f, 0.040f) * hs, 0.012f * hs, 0.018f, handRot, M_SKIN, "hand" + s);
      sphere("hand" + s, wr + down * 0.004f, 0.026f * hs, 0.02f, M_SKIN, "hand" + s);
      // thumb: from the palm root toward the front
      V3 tb = J["thumb" + s];
      V3 tt = tb + handRot.rot(V3(-sx * 0.004f, -0.05f, 0.028f)) * hs;
      cone("thumb" + s, tb + handRot.rot(V3(0, 0.012f, -0.008f)), tb + (tt - tb) * 0.5f, 0.0125f * hs, 0.0105f * hs, 0.012f, M_SKIN, "hand" + s);
      cone("thumb" + s, tb + (tt - tb) * 0.5f, tt, 0.0105f * hs, 0.0088f * hs, 0.006f, M_SKIN, "hand" + s);
      // four fingers
      const float zoff[4] = {0.027f, 0.009f, -0.009f, -0.026f};
      const float flen[4] = {0.074f, 0.082f, 0.077f, 0.06f};
      for (int i = 0; i < 4; i++) {
        V3 o = V3(0, 0, zoff[i] * hs);
        V3 base = kn + o + down * (i == 0 || i == 3 ? -0.004f : 0.0f);
        V3 mid = base + down * (flen[i] * 0.5f * hs);
        V3 tip = base + down * (flen[i] * hs);
        float r = (i == 3 ? 0.0078f : 0.0088f) * hs;
        cone("fing" + s, base - down * 0.008f, mid, r, r * 0.93f, 0.006f, M_SKIN, "hand" + s);
        cone("fingB" + s, mid, tip, r * 0.93f, r * 0.8f, 0.004f, M_SKIN, "hand" + s);
      }
      (void)fb;
      // legs
      V3 hp = J["thigh" + s], knee = J["shin" + s], an = J["foot" + s], toe = J["toe" + s];
      float lb = b * (1 + 0.05f * f);
      cone("thigh" + s, hp + V3(sx * 0.01f, 0.01f, 0), knee, 0.084f * lb, 0.05f * b, 0.05f, M_SKIN, "thigh" + s);
      ell("thigh" + s, lerp(hp, knee, 0.4f) + V3(sx * 0.01f, 0, 0.02f), V3(0.07f, 0.13f, 0.068f) * lb, 0.05f, Q(), M_SKIN, "thigh" + s);
      sphere("shin" + s, knee + V3(0, 0.0f, 0.016f), 0.045f * b, 0.035f, M_SKIN, "shin" + s);
      cone("shin" + s, knee, an + V3(0, 0.02f, 0), 0.048f * b, 0.03f * b, 0.03f, M_SKIN, "shin" + s);
      ell("shin" + s, lerp(knee, an, 0.27f) + V3(sx * 0.004f, 0, -0.024f), V3(0.044f, 0.1f, 0.045f) * b, 0.04f, Q(), M_SKIN, "shin" + s);
      // foot and toes
      sphere("foot" + s, an, 0.033f * b, 0.02f, M_SKIN, "foot" + s);
      ell("foot" + s, V3(an.x, 0.042f, an.z + 0.025f), V3(0.036f, 0.032f, 0.08f), 0.03f, qaxis({1, 0, 0}, 0.12f), M_SKIN, "foot" + s);
      ell("toe" + s, V3(toe.x - sx * 0.003f, 0.024f, toe.z + 0.02f), V3(0.04f, 0.021f, 0.04f), 0.02f, Q(), M_SKIN, "foot" + s);
    }
  }

  // ------------------------------------------------------------------ head
  // all head features are authored around the base head joint and scaled by headScale
  V3 hc(V3 p) const { V3 o = J.at("head"); return o + (p - o) * P.headScale; }
  float hr(float r) const { return r * P.headScale; }
  void head() {
    float f = P.female ? 1.f : 0.f;
    float jaw = 1 - 0.12f * f;
    ell("head", hc({0, 1.69f, -0.012f}), V3(0.073f, 0.088f, 0.095f) * P.headScale, 0.0f, Q(), M_SKIN, "head");
    ell("head", hc({0, 1.638f, 0.028f}), V3(0.06f * jaw, 0.079f, 0.072f) * P.headScale, 0.035f, Q(), M_SKIN, "head");
    // jaw line and chin
    cone("head", hc({0.05f * jaw, 1.618f, -0.012f}), hc({0.014f, 1.556f, 0.07f}), hr(0.02f), hr(0.018f), 0.035f, M_SKIN, "head");
    cone("head", hc({-0.05f * jaw, 1.618f, -0.012f}), hc({-0.014f, 1.556f, 0.07f}), hr(0.02f), hr(0.018f), 0.035f, M_SKIN, "head");
    ell("head", hc({0, 1.556f, 0.074f}), V3(0.024f * jaw, 0.019f, 0.018f) * P.headScale, 0.02f, Q(), M_SKIN, "head");
    // cheekbones
    sphere("head", hc({0.045f, 1.648f, 0.063f}), hr(0.019f), 0.025f, M_SKIN, "head");
    sphere("head", hc({-0.045f, 1.648f, 0.063f}), hr(0.019f), 0.025f, M_SKIN, "head");
    // brow ridge
    cone("head", hc({-0.04f, 1.697f, 0.08f}), hc({0.04f, 1.697f, 0.08f}), hr(0.012f - 0.003f * f), hr(0.012f - 0.003f * f), 0.02f, M_SKIN, "head");
    // eye sockets
    V3 eL = hc({0.031f, 1.672f, 0.078f}), eR = hc({-0.031f, 1.672f, 0.078f});
    ch.eyeL = sc(eL); ch.eyeR = sc(eR); ch.eyeR_ = hr(0.0118f) * S;
    for (V3 e : {eL, eR}) {
      sub(sphere("head", e + V3(0, 0.001f, 0.017f) * P.headScale, hr(0.0185f), 0.01f));
      // upper and lower lids (static rims; blinking lids are added in the browser)
      Prim& up = sphere("head", e, hr(0.0136f), 0.004f);
      up.clips.push_back({V3(0, -1, 0), -(e.y + hr(0.0028f)) * S});
      Prim& lo = sphere("head", e, hr(0.0131f), 0.004f);
      lo.clips.push_back({V3(0, 1, 0), (e.y - hr(0.0068f)) * S});
    }
    // nose
    cone("head", hc({0, 1.676f, 0.09f}), hc({0, 1.632f, 0.112f}), hr(0.0062f), hr(0.0088f), 0.01f, M_SKIN, "head");
    sphere("head", hc({0, 1.628f, 0.111f}), hr(0.0094f - 0.0012f * f), 0.008f, M_SKIN, "head");
    sphere("head", hc({0.0125f, 1.623f, 0.1f}), hr(0.0072f), 0.007f, M_SKIN, "head");
    sphere("head", hc({-0.0125f, 1.623f, 0.1f}), hr(0.0072f), 0.007f, M_SKIN, "head");
    sub(sphere("head", hc({0.0072f, 1.6165f, 0.104f}), hr(0.0032f), 0.003f));
    sub(sphere("head", hc({-0.0072f, 1.6165f, 0.104f}), hr(0.0032f), 0.003f));
    // lips and mouth line
    cone("head", hc({-0.019f, 1.601f, 0.091f}), hc({0.019f, 1.601f, 0.091f}), hr(0.0034f + 0.0008f * f), hr(0.0034f + 0.0008f * f), 0.008f, M_LIPS, "head");
    cone("head", hc({-0.016f, 1.5912f, 0.0895f}), hc({0.016f, 1.5912f, 0.0895f}), hr(0.0041f + 0.0008f * f), hr(0.0041f + 0.0008f * f), 0.008f, M_LIPS, "head");
    sub(cone("head", hc({-0.022f, 1.596f, 0.1f}), hc({0.022f, 1.596f, 0.1f}), hr(0.0013f), hr(0.0013f), 0.002f));
    // ears
    for (float sx : {1.f, -1.f}) {
      ell("head", hc({sx * 0.076f, 1.655f, -0.012f}), V3(0.009f, 0.029f, 0.018f) * P.headScale, 0.008f, qaxis({0, 1, 0}, sx * 0.35f), M_SKIN, "head");
      sub(sphere("head", hc({sx * 0.0845f, 1.652f, -0.008f}), hr(0.0085f), 0.004f));
    }
    hairStyle();
  }

  void hairStyle() {
    float hs = P.headScale;
    V3 crc = hc({0, 1.69f, -0.012f});
    auto shell = [&](float infl, int mat) -> Prim& {
      Prim& p = ell("head", crc, V3(0.073f + infl, 0.088f + infl, 0.095f + infl) * hs, 0.0f, Q(), mat);
      p.op = OP_CLOTH; p.bodyPart = false; p.noiseAmp = 0.0018f * S; p.noiseFreq = 260.f; p.noiseKind = 2;
      return p;
    };
    if (P.hair == H_SHORT || P.hair == H_RECEDING || P.hair == H_CHILD) {
      Prim& h = shell(P.hair == H_CHILD ? 0.01f : 0.008f, M_HAIR);
      float front = P.hair == H_RECEDING ? 1.712f : 1.70f;
      // hairline: forehead plane tilted back, sides above the ears, nape at the back
      h.clips.push_back(planeS(V3(0, -1, 0.62f), hc({0, front, 0.09f})));
      h.clips.push_back(planeS(V3(0, -1, -0.15f), hc({0, 1.62f, -0.06f})));
      for (float sx : {1.f, -1.f}) h.clips.push_back(planeS(V3(sx * 0.35f, -1, 0.55f), hc({sx * 0.07f, 1.665f, 0.03f})));
    }
    if (P.hair == H_BUN) {
      Prim& h = shell(0.007f, M_HAIR);
      h.clips.push_back(planeS(V3(0, -1, 0.75f), hc({0, 1.708f, 0.085f})));
      for (float sx : {1.f, -1.f}) h.clips.push_back(planeS(V3(sx * 0.2f, -1, 0.7f), hc({sx * 0.07f, 1.645f, 0.02f})));
      Prim& bun = sphere("head", hc({0, 1.625f, -0.108f}), hr(0.042f), 0.02f, M_HAIR);
      bun.op = OP_CLOTH; bun.bodyPart = false; bun.noiseAmp = 0.0015f * S; bun.noiseFreq = 300.f; bun.noiseKind = 2;
      // jasmine string on the bun (accent)
      Prim& fl = torus("head", hc({0, 1.63f, -0.11f}), hr(0.04f), hr(0.006f), 0.0f, qaxis({1, 0, 0}, 1.2f), M_EXTRA);
      fl.op = OP_CLOTH; fl.bodyPart = false; fl.noiseAmp = 0.002f * S; fl.noiseFreq = 400.f;
    }
    if (P.hair == H_TURBAN || P.hair == H_HEADCLOTH) {
      bool big = P.hair == H_TURBAN;
      for (int i = 0; i < (big ? 4 : 2); i++) {
        float y = 1.705f + i * 0.019f;
        float R = (big ? 0.082f : 0.078f) - i * 0.006f;
        Prim& t = torus("head", hc({0, y, -0.014f}), hr(R), hr(0.017f), 0.006f, qaxis({1, 0, 0}, -0.12f - i * 0.03f), M_ACCENT);
        t.op = OP_CLOTH; t.bodyPart = false; t.noiseAmp = 0.0025f * S; t.noiseFreq = 120.f;
      }
      if (big) { Prim& top = ell("head", hc({0, 1.77f, -0.02f}), V3(0.07f, 0.035f, 0.08f) * hs, 0.01f, Q(), M_ACCENT); top.op = OP_CLOTH; top.bodyPart = false; }
      // short hair under it at the sides
      Prim& h = shell(0.006f, M_HAIR);
      h.clips.push_back(planeS(V3(0, 1, 0), hc({0, 1.71f, 0})));
      h.clips.push_back(planeS(V3(0, -1, -0.2f), hc({0, 1.62f, -0.06f})));
      h.clips.push_back(planeS(V3(0, 0, 1), hc({0, 0, 0.03f})));
    }
    if (P.whiskers) {   // mutton-chop side whiskers that run into the jaw
      for (float sx : {1.f, -1.f}) {
        Prim& w = cone("head", hc({sx * 0.068f, 1.655f, 0.0f}), hc({sx * 0.05f, 1.585f, 0.045f}), hr(0.019f), hr(0.023f), 0.01f, M_HAIR);
        w.op = OP_CLOTH; w.bodyPart = false; w.noiseAmp = 0.003f * S; w.noiseFreq = 200.f; w.noiseKind = 2;
      }
    }
    if (P.moustache) {
      for (float sx : {1.f, -1.f}) {
        Prim& m = cone("head", hc({0.0f, 1.609f, 0.107f}), hc({sx * 0.03f, 1.598f, 0.094f}), hr(0.0065f), hr(0.004f), 0.004f, M_HAIR);
        m.op = OP_CLOTH; m.bodyPart = false; m.noiseAmp = 0.0012f * S; m.noiseFreq = 400.f; m.noiseKind = 2;
      }
    }
    // eyebrows
    for (float sx : {1.f, -1.f}) {
      Prim& e = cone("head", hc({sx * 0.012f, 1.697f, 0.093f}), hc({sx * 0.048f, 1.702f, 0.08f}), hr(0.0052f), hr(0.003f), 0.003f, M_HAIR);
      e.op = OP_CLOTH; e.bodyPart = false;
    }
  }

  // ------------------------------------------------------------------ clothing
  // a sleeve: inflate the arm groups of one side and cut it at fraction t along upper arm (t<1) or forearm (t>=1)
  void sleeve(const std::string& s, float infl, int mat, float t, float gk = 0.03f) {
    std::vector<std::string> g = {"arm" + s, "torso"}; if (t >= 1) g.push_back("fore" + s);
    Prim& p = cloth(g, infl, mat, 0.05f);
    V3 a = J["arm" + s], e = J["fore" + s], w = J["hand" + s];
    V3 d = t < 1 ? norm(e - a) : norm(w - e);
    V3 at = t < 1 ? lerp(a, e, t) : lerp(e, w, t - 1);
    p.clips.push_back(planeS(d, at));
    V3 dU = norm(e - a);
    p.clips.push_back(planeS(-dU, a - dU * 0.03f));   // only from the shoulder outward
    (void)gk;
    p.noiseAmp = 0.0015f * S; p.noiseFreq = 30.f;
  }
  void outfit() {
    switch (P.outfit) {
      case O_COTTON: {
        // dark frock coat with sleeves to the wrist, long tails to the knee
        Prim& coat = cloth({"torso", "pelvis"}, 0.011f, M_TOP, 0.04f);
        coat.noiseAmp = 0.0012f * S; coat.noiseFreq = 30.f;
        coat.clips.push_back(planeS(V3(0, 1, 0), {0, 1.505f, 0}));
        coat.clips.push_back({V3(0, -1, 0), -0.8f * S});
        sleeve("L", 0.008f, M_TOP, 1.88f); sleeve("R", 0.008f, M_TOP, 1.88f);
        Prim& tails = capcone("hips", {0, 0.75f, -0.012f}, 0.21f, 0.205f, 0.168f, V3(1.0f, 1, 0.82f), 0.03f, M_TOP);
        clothPrim(tails); tails.skirt = true; tails.noiseAmp = 0.0016f * S; tails.noiseFreq = 14.f; tails.noiseKind = 1;
        tails.clips.push_back({norm(V3(0, -0.45f, 1)), dot(norm(V3(0, -0.45f, 1)), V3(0, 0.75f, 0.02f)) * S});   // open at the front: tails hang at the sides and back
        // shirt collar and cravat
        Prim& collar = cloth({"neck", "torso"}, 0.008f, M_ACCENT, 0.05f); clipY(collar, 1.42f, 1.535f);
        Prim& bib = cone("chest", {0, 1.445f, 0.078f}, {0, 1.31f, 0.1f}, 0.036f, 0.01f, 0.01f, M_ACCENT); clothPrim(bib);
        Prim& crav = ell("neck", {0, 1.456f, 0.06f}, V3(0.024f, 0.017f, 0.014f), 0.006f, Q(), M_EXTRA); clothPrim(crav);
        // cream trousers and black boots
        Prim& tr = cloth({"thighL", "thighR", "shinL", "shinR", "pelvis"}, 0.013f, M_BOTTOM, 0.035f); clipY(tr, 0.2f, 1.02f);
        Prim& bt = cloth({"footL", "footR", "shinL", "shinR"}, 0.009f, M_SHOE, 0.02f); clipY(bt, -1, 0.21f);
      } break;
      case O_OFFICER: {
        Prim& coat = cloth({"torso", "pelvis"}, 0.012f, M_TOP, 0.04f);
        coat.clips.push_back(planeS(V3(0, 1, 0), {0, 1.505f, 0}));
        coat.clips.push_back({V3(0, -1, 0), -0.84f * S});
        sleeve("L", 0.008f, M_TOP, 1.9f); sleeve("R", 0.008f, M_TOP, 1.9f);
        Prim& coll = cloth({"neck", "torso"}, 0.01f, M_TOP, 0.05f); clipY(coll, 1.42f, 1.51f);
        Prim& tun = capcone("hips", {0, 0.86f, -0.006f}, 0.13f, 0.185f, 0.17f, V3(1.0f, 1, 0.85f), 0.03f, M_TOP);
        clothPrim(tun); tun.skirt = true; tun.noiseAmp = 0.0012f * S; tun.noiseFreq = 12.f; tun.noiseKind = 1;
        // white cross belts
        for (float sx : {1.f, -1.f}) {
          Prim& belt = cloth({"torso"}, 0.019f, M_ACCENT, 0.04f);
          V3 n = norm(V3(sx * 0.62f, 1.0f, 0));
          belt.clips.push_back({n, dot(n, sc({0, 1.24f, 0})) + 0.022f * S});
          belt.clips.push_back({-n, -dot(n, sc({0, 1.24f, 0})) + 0.022f * S});
          clipY(belt, 1.0f, 1.45f);
        }
        Prim& tr = cloth({"thighL", "thighR", "shinL", "shinR", "pelvis"}, 0.011f, M_BOTTOM, 0.035f); clipY(tr, 0.24f, 1.0f);
        Prim& bt = cloth({"footL", "footR", "shinL", "shinR"}, 0.01f, M_SHOE, 0.02f); clipY(bt, -1, 0.25f);
      } break;
      case O_SAREE: case O_ELDER_WOMAN: {
        // blouse with short sleeves (midriff shows), pleated saree skirt, pallu across the chest
        Prim& bl = cloth({"torso"}, 0.006f, M_ACCENT, 0.035f);
        clipY(bl, 1.165f, 1.462f);
        bl.clips.push_back(planeS(norm(V3(0, 1, 0.9f)), {0, 1.40f, 0.06f}));   // scoop neckline
        sleeve("L", 0.006f, M_ACCENT, 0.36f); sleeve("R", 0.006f, M_ACCENT, 0.36f);
        Prim& sk = capcone("hips", {0, 0.51f, 0.0f}, 0.49f, 0.25f, 0.158f, V3(1.0f, 1, 0.86f), 0.06f, M_TOP);
        clothPrim(sk); sk.skirt = true; sk.noiseAmp = 0.0018f * S; sk.noiseFreq = 26.f; sk.noiseKind = 1;
        sk.clips.push_back({V3(0, -1, 0), -0.018f * S});
        Prim& waist = cloth({"pelvis", "torso"}, 0.015f, M_TOP, 0.04f); clipY(waist, 0.9f, 1.06f);
        // pallu: a diagonal band over the left shoulder, down the back
        Prim& pallu = cloth({"torso", "pelvis"}, 0.017f, M_TOP, 0.05f);
        V3 n = norm(V3(-0.75f, 1.0f, 0.0f));
        V3 c0 = {0.02f, 1.24f, 0};
        pallu.clips.push_back({n, dot(n, sc(c0)) + 0.07f * S});
        pallu.clips.push_back({-n, -dot(n, sc(c0)) + 0.07f * S});
        clipY(pallu, 1.0f, 1.5f);
        Prim& pd = cone("armL", J["armL"] + V3(0.01f, 0.03f, -0.04f), V3(0.16f, 0.95f, -0.09f), 0.03f, 0.05f, 0.03f, M_TOP);
        clothPrim(pd); pd.noiseAmp = 0.003f * S; pd.noiseFreq = 40.f; pd.noiseKind = 1;
        pd.bone = bone("chest");
      } break;
      case O_FARMER: case O_FAMINE: {
        bool famine = P.outfit == O_FAMINE;
        // dhoti: loose cloth from the waist, tucked between the legs, to mid-shin
        Prim& dh = cloth({"pelvis", "thighL", "thighR", "shinL", "shinR"}, famine ? 0.012f : 0.014f, M_BOTTOM, 0.045f);
        clipY(dh, famine ? 0.55f : 0.16f, 1.02f);
        dh.noiseAmp = 0.003f * S; dh.noiseFreq = 28.f;
        if (!famine) {
          // half-sleeve kurta / banian
          Prim& kt = cloth({"torso", "pelvis"}, 0.01f, M_TOP, 0.04f);
          clipY(kt, 0.86f, 1.47f);
          kt.noiseAmp = 0.002f * S; kt.noiseFreq = 25.f;
          sleeve("L", 0.009f, M_TOP, 0.55f); sleeve("R", 0.009f, M_TOP, 0.55f);
          // towel (kanduva) on the right shoulder
          Prim& tw = cloth({"torso"}, 0.016f, M_EXTRA, 0.04f);
          tw.clips.push_back({V3(1, 0, 0), -0.075f * S}); tw.clips.push_back({V3(-1, 0, 0), 0.165f * S});
          clipY(tw, 1.16f, 1.5f); tw.noiseAmp = 0.0025f * S; tw.noiseFreq = 40.f;
        } else {
          // a thin worn upper cloth over one shoulder
          Prim& up = cloth({"torso"}, 0.008f, M_TOP, 0.04f);
          V3 n = norm(V3(0.8f, 1.0f, 0)); V3 c0 = {0, 1.25f, 0};
          up.clips.push_back({n, dot(n, sc(c0)) + 0.05f * S}); up.clips.push_back({-n, -dot(n, sc(c0)) + 0.05f * S});
          up.noiseAmp = 0.003f * S; up.noiseFreq = 40.f;
        }
      } break;
      case O_WORKER: {
        Prim& sh = cloth({"pelvis", "thighL", "thighR"}, 0.014f, M_BOTTOM, 0.05f); clipY(sh, 0.72f, 1.0f);
        sh.noiseAmp = 0.002f * S; sh.noiseFreq = 30.f;
      } break;
      case O_CHILD: {
        Prim& sh = cloth({"torso", "pelvis"}, 0.008f, M_TOP, 0.04f); clipY(sh, 0.8f, 1.465f);
        sleeve("L", 0.008f, M_TOP, 0.45f); sleeve("R", 0.008f, M_TOP, 0.45f);
        Prim& sr = cloth({"pelvis", "thighL", "thighR"}, 0.012f, M_BOTTOM, 0.04f); clipY(sr, 0.6f, 1.04f);
      } break;
    }
  }

  Character build(const Params& p) {
    P = p; S = p.height / 1.75f; ch.name = p.name;
    skeleton(); body(); head(); outfit();
    return ch;
  }
};

// ------------------------------------------------------------------ horse
inline Character buildHorse() {
  Character ch; ch.name = "horse";
  auto add = [&](const char* n, const char* par, V3 p) { Bone b; b.name = n; b.parent = par ? ch.boneIndex(par) : -1; b.pos = p; ch.bones.push_back(b); };
  add("body", nullptr, {0, 1.22f, 0});
  add("neck", "body", {0, 1.42f, 0.62f});
  add("head", "neck", {0, 1.86f, 0.95f});
  add("tail", "body", {0, 1.42f, -0.82f});
  const char* legs[4] = {"FL", "FR", "BL", "BR"};
  for (int i = 0; i < 4; i++) {
    float sx = (i % 2 == 0) ? 1.f : -1.f; bool front = i < 2;
    float z = front ? 0.58f : -0.62f;
    std::string u = std::string("up") + legs[i], m = std::string("lo") + legs[i], h = std::string("hoof") + legs[i];
    Bone bu; bu.name = u; bu.parent = 0; bu.pos = {sx * 0.15f, front ? 1.05f : 1.12f, z}; ch.bones.push_back(bu);
    Bone bm; bm.name = m; bm.parent = (int)ch.bones.size() - 1; bm.pos = {sx * 0.15f, front ? 0.55f : 0.58f, front ? z + 0.02f : z - 0.12f}; ch.bones.push_back(bm);
    Bone bh; bh.name = h; bh.parent = (int)ch.bones.size() - 1; bh.pos = {sx * 0.15f, 0.14f, front ? z + 0.03f : z - 0.06f}; ch.bones.push_back(bh);
  }
  auto P_ = [&](PType t, int bone, int mat, float k) { Prim p; p.type = t; p.bone = bone; p.mat = mat; p.k = k; return p; };
  auto ell = [&](int bone, V3 c, V3 r, float k, Q q = Q(), int mat = M_SKIN) { Prim p = P_(P_ELLIPSOID, bone, mat, k); p.c = c; p.s = r; p.qinv = q.conj(); ch.prims.push_back(p); };
  auto cone = [&](int bone, V3 a, V3 b, float r1, float r2, float k, int mat = M_SKIN) { Prim p = P_(P_ROUNDCONE, bone, mat, k); p.a = a; p.b = b; p.r1 = r1; p.r2 = r2; ch.prims.push_back(p); return (int)ch.prims.size() - 1; };
  auto sph = [&](int bone, V3 c, float r, float k, int mat = M_SKIN) { Prim p = P_(P_SPHERE, bone, mat, k); p.a = c; p.r1 = r; ch.prims.push_back(p); };
  int B = 0, N = 1, H = 2, T = 3;
  ell(B, {0, 1.22f, -0.02f}, {0.25f, 0.3f, 0.72f}, 0);
  ell(B, {0, 1.25f, 0.5f}, {0.24f, 0.31f, 0.3f}, 0.12f);
  ell(B, {0, 1.3f, -0.55f}, {0.27f, 0.3f, 0.34f}, 0.12f);
  ell(B, {0, 1.42f, 0.2f}, {0.12f, 0.12f, 0.4f}, 0.12f);   // withers / back line
  cone(N, {0, 1.4f, 0.58f}, {0, 1.82f, 0.9f}, 0.2f, 0.1f, 0.12f);
  cone(H, {0, 1.88f, 0.95f}, {0, 1.62f, 1.25f}, 0.1f, 0.062f, 0.06f);
  ell(H, {0, 1.79f, 1.02f}, {0.085f, 0.11f, 0.1f}, 0.06f);
  sph(H, {0, 1.6f, 1.27f}, 0.07f, 0.05f);
  for (float sx : {1.f, -1.f}) {
    cone(H, {sx * 0.04f, 1.93f, 0.92f}, {sx * 0.05f, 2.04f, 0.9f}, 0.022f, 0.008f, 0.02f);   // ears
    Prim e = P_(P_SPHERE, H, M_EXTRA, 0.0f); e.a = {sx * 0.075f, 1.82f, 1.06f}; e.r1 = 0.02f; e.op = OP_CLOTH; e.bodyPart = false; ch.prims.push_back(e);
  }
  // mane and tail (hair material)
  { int i = cone(N, {0, 1.62f, 0.55f}, {0, 1.95f, 0.88f}, 0.06f, 0.045f, 0.0f, M_HAIR); ch.prims[i].op = OP_CLOTH; ch.prims[i].bodyPart = false; ch.prims[i].noiseAmp = 0.012f; ch.prims[i].noiseFreq = 40.f; ch.prims[i].noiseKind = 2;
    ch.prims[i].clips.push_back({norm(V3(0, -1, 0.45f)), -dot(norm(V3(0, -1, 0.45f)), V3(0, 1.62f, 0.62f))}); }
  { int i = cone(T, {0, 1.45f, -0.85f}, {0, 0.75f, -1.02f}, 0.05f, 0.075f, 0.03f, M_HAIR); ch.prims[i].op = OP_CLOTH; ch.prims[i].bodyPart = false; ch.prims[i].noiseAmp = 0.014f; ch.prims[i].noiseFreq = 35.f; ch.prims[i].noiseKind = 2; }
  // legs
  for (int i = 0; i < 4; i++) {
    int u = 4 + i * 3, m = u + 1, h = u + 2; bool front = i < 2;
    V3 pu = ch.bones[u].pos, pm = ch.bones[m].pos, ph = ch.bones[h].pos;
    cone(u, pu + V3(0, front ? 0.12f : 0.15f, front ? -0.02f : 0.03f), pm, front ? 0.11f : 0.15f, 0.055f, 0.1f);
    sph(m, pm, 0.055f, 0.03f);
    cone(m, pm, ph, 0.045f, 0.036f, 0.03f);
    sph(h, ph, 0.045f, 0.02f);
    Prim hf = P_(P_ROUNDCONE, h, M_SHOE, 0.01f); hf.a = ph + V3(0, -0.02f, 0.0f); hf.b = ph + V3(0, -0.11f, 0.03f); hf.r1 = 0.045f; hf.r2 = 0.055f; hf.op = OP_CLOTH; hf.bodyPart = false;
    hf.clips.push_back({V3(0, -1, 0), 0.0f}); ch.prims.push_back(hf);
  }
  // saddle and blanket
  { Prim s = P_(P_ELLIPSOID, B, M_TOP, 0.02f); s.c = {0, 1.5f, 0.05f}; s.s = {0.29f, 0.1f, 0.3f}; s.op = OP_CLOTH; s.bodyPart = false; s.clips.push_back({V3(0, -1, 0), -1.38f}); ch.prims.push_back(s); }
  { Prim s = P_(P_ELLIPSOID, B, M_ACCENT, 0.02f); s.c = {0, 1.49f, 0.05f}; s.s = {0.2f, 0.085f, 0.2f}; s.op = OP_CLOTH; s.bodyPart = false; s.clips.push_back({V3(0, -1, 0), -1.5f}); ch.prims.push_back(s); }
  return ch;
}
