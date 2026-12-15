// Sculpted natural-proportion 3D human anatomy & multi-layer garments + survey horse.
// Coordinates: metres, Y up, character faces +Z, character's left is +X.
#pragma once
#include "sdf.hpp"
#include <map>
#include <cstdio>

enum Outfit { O_COTTON, O_SAREE, O_FARMER, O_OFFICER, O_WORKER, O_FAMINE, O_CHILD };
enum HairStyle { H_SHORT, H_BUN, H_COTTON, H_TURBAN, H_HEADCLOTH, H_CHILD };

struct Params {
  std::string name;
  float height = 1.75f;
  float build = 1.0f;
  float shoulders = 1.0f;
  float hips = 1.0f;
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
  float S = 1.0f;
  std::map<std::string, V3> J;
  std::map<std::string, std::vector<int>> part;

  V3 sc(V3 p) const { return p * S; }
  int bone(const std::string& n) const {
    int i = ch.boneIndex(n);
    if (i < 0) { fprintf(stderr, "missing bone %s\n", n.c_str()); exit(1); }
    return i;
  }

  Prim& push(Prim p, const std::string& grp = "") {
    ch.prims.push_back(p);
    if (!grp.empty()) part[grp].push_back((int)ch.prims.size() - 1);
    return ch.prims.back();
  }
  Prim& sphere(const std::string& b, V3 c, float r, float k, int layer = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_SPHERE; p.a = sc(c); p.r1 = r * S; p.k = k * S; p.bone = bone(b); p.layer = layer; p.bodyPart = (layer == M_SKIN);
    return push(p, grp);
  }
  Prim& cone(const std::string& b, V3 a, V3 c, float r1, float r2, float k, int layer = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_ROUNDCONE; p.a = sc(a); p.b = sc(c); p.r1 = r1 * S; p.r2 = r2 * S; p.k = k * S; p.bone = bone(b); p.layer = layer; p.bodyPart = (layer == M_SKIN);
    return push(p, grp);
  }
  Prim& ell(const std::string& b, V3 c, V3 r, float k, Q rot = Q(), int layer = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_ELLIPSOID; p.c = sc(c); p.s = r * S; p.qinv = rot.conj(); p.k = k * S; p.bone = bone(b); p.layer = layer; p.bodyPart = (layer == M_SKIN);
    return push(p, grp);
  }
  Prim& box(const std::string& b, V3 c, V3 h, float round, float k, Q rot = Q(), int layer = M_SKIN, const std::string& grp = "") {
    Prim p; p.type = P_ROUNDBOX; p.c = sc(c); p.s = h * S; p.round = round * S; p.qinv = rot.conj(); p.k = k * S; p.bone = bone(b); p.layer = layer; p.bodyPart = (layer == M_SKIN);
    return push(p, grp);
  }
  Prim& torus(const std::string& b, V3 c, float R, float r, float k, Q rot = Q(), int layer = M_SKIN) {
    Prim p; p.type = P_TORUS; p.c = sc(c); p.r1 = R * S; p.r2 = r * S; p.qinv = rot.conj(); p.k = k * S; p.bone = bone(b); p.layer = layer; p.bodyPart = false;
    return push(p, "");
  }
  Prim& capcone(const std::string& b, V3 c, float halfH, float rBot, float rTop, V3 squash, float k, int layer) {
    Prim p; p.type = P_CAPCONE; p.c = sc(c); p.s = V3(squash.x, halfH * S, squash.z); p.r1 = rBot * S; p.r2 = rTop * S; p.k = k * S; p.bone = bone(b); p.layer = layer; p.bodyPart = false;
    return push(p, "");
  }
  Prim& sub(Prim& p) { p.op = OP_SUB; p.bodyPart = false; return p; }

  Prim& cloth(std::vector<std::string> groups, float inflate, int layer, float gk = 0.032f, float shell = 0.0f) {
    Prim p; p.type = P_GROUP; p.op = OP_UNION; p.layer = layer; p.inflate = inflate * S; p.gk = gk * S; p.shellThick = shell * S;
    p.bodyPart = false; p.bone = 0;
    for (auto& g : groups) for (int i : part[g]) p.group.push_back(i);
    ch.prims.push_back(p);
    return ch.prims.back();
  }

  Plane planeS(V3 n, V3 through, float bevel = 0.0045f) const {
    n = norm(n);
    return {n, dot(n, sc(through)), bevel * S};
  }
  void clipY(Prim& p, float lo, float hi, float bevel = 0.0045f) {
    if (lo > -1e7f) p.clips.push_back({V3(0, -1, 0), -lo * S, bevel * S});
    if (hi < 1e7f) p.clips.push_back({V3(0, 1, 0), hi * S, bevel * S});
  }

  void addBone(const std::string& n, const std::string& parent, V3 pos) {
    Bone b; b.name = n; b.parent = parent.empty() ? -1 : ch.boneIndex(parent); b.pos = sc(pos);
    ch.bones.push_back(b); J[n] = pos;
  }

  void skeleton() {
    float sw = P.shoulders, hw = P.hips;
    addBone("hips", "", {0, 0.965f, 0});
    addBone("spine", "hips", {0, 1.075f, -0.005f});
    addBone("chest", "spine", {0, 1.235f, -0.012f});
    addBone("neck", "chest", {0, 1.448f, -0.020f});
    addBone("head", "neck", {0, 1.592f, -0.010f});
    for (int side = 0; side < 2; side++) {
      float sx = side == 0 ? 1.f : -1.f;
      std::string s = side == 0 ? "L" : "R";
      addBone("clav" + s, "chest", {sx * 0.028f, 1.425f, 0.0f});
      // Clean 45-deg A-pose so underarm/torso skin and sleeves never web together
      V3 sh(sx * 0.176f * sw, 1.410f, -0.016f);
      V3 dir = norm(V3(sx * 0.707f, -0.707f, -0.035f));
      V3 el = sh + dir * 0.286f;
      V3 wr = el + norm(dir + V3(0, 0, 0.095f)) * 0.250f;
      V3 hd = norm(dir + V3(0, 0, 0.05f));
      Q hq = qfromto({0, -1, 0}, hd);
      V3 kn = wr + hd * 0.085f, fb = kn + hd * 0.039f;
      addBone("arm" + s, "clav" + s, sh);
      addBone("fore" + s, "arm" + s, el);
      addBone("hand" + s, "fore" + s, wr);
      addBone("fing" + s, "hand" + s, kn);
      addBone("fingB" + s, "fing" + s, fb);
      addBone("thumb" + s, "hand" + s, wr + hq.rot(V3(-sx * 0.008f, -0.024f, 0.026f)));
      addBone("thigh" + s, "hips", {sx * 0.088f * hw, 0.922f, 0.0f});
      addBone("shin" + s, "thigh" + s, {sx * 0.093f * hw, 0.502f, 0.012f});
      addBone("foot" + s, "shin" + s, {sx * 0.096f * hw, 0.082f, -0.020f});
      addBone("toe" + s, "foot" + s, {sx * 0.100f * hw, 0.022f, 0.116f});
    }
  }

  void body() {
    float b = P.build, f = P.female ? 1.f : 0.f;
    float hw = P.hips, sw = P.shoulders;
    // Pelvis & glutes
    ell("hips", {0, 0.950f, -0.006f}, V3(0.150f * hw * (1 + 0.08f * f), 0.108f, 0.098f) * b, 0.0f, Q(), M_SKIN, "pelvis");
    ell("hips", {0.062f * hw, 0.904f, -0.054f}, V3(0.070f, 0.080f, 0.058f) * b * (1 + 0.09f * f), 0.048f, Q(), M_SKIN, "pelvis");
    ell("hips", {-0.062f * hw, 0.904f, -0.054f}, V3(0.070f, 0.080f, 0.058f) * b * (1 + 0.09f * f), 0.048f, Q(), M_SKIN, "pelvis");
    // Waist & abdomen
    ell("spine", {0, 1.095f, 0.004f + 0.028f * P.belly}, V3(0.128f * (1 - 0.07f * f), 0.132f, 0.088f + 0.045f * P.belly) * b, 0.065f, Q(), M_SKIN, "torso");
    // Ribcage, lats & pectorals
    ell("chest", {0, 1.285f, -0.012f}, V3(0.146f * sw * (1 - 0.06f * f), 0.160f, 0.098f) * b, 0.065f, Q(), M_SKIN, "torso");
    ell("chest", {0.066f, 1.330f, -0.058f}, V3(0.065f, 0.084f, 0.038f) * b, 0.045f, Q(), M_SKIN, "torso");
    ell("chest", {-0.066f, 1.330f, -0.058f}, V3(0.065f, 0.084f, 0.038f) * b, 0.045f, Q(), M_SKIN, "torso");
    if (!P.female) {
      ell("chest", {0.062f, 1.324f, 0.044f}, V3(0.064f, 0.044f, 0.022f) * b, 0.038f, qaxis({0, 0, 1}, -0.18f), M_SKIN, "torso");
      ell("chest", {-0.062f, 1.324f, 0.044f}, V3(0.064f, 0.044f, 0.022f) * b, 0.038f, qaxis({0, 0, 1}, 0.18f), M_SKIN, "torso");
    } else {
      sphere("chest", {0.066f, 1.274f, 0.056f}, 0.052f * b, 0.048f, M_SKIN, "torso");
      sphere("chest", {-0.066f, 1.274f, 0.056f}, 0.052f * b, 0.048f, M_SKIN, "torso");
    }
    // Trapezius, clavicles & cylindrical neck
    cone("chest", {0.034f, 1.452f, -0.030f}, {0.162f * sw, 1.418f, -0.022f}, 0.036f * b, 0.030f * b, 0.045f, M_SKIN, "torso");
    cone("chest", {-0.034f, 1.452f, -0.030f}, {-0.162f * sw, 1.418f, -0.022f}, 0.036f * b, 0.030f * b, 0.045f, M_SKIN, "torso");
    cone("neck", {0, 1.420f, -0.020f}, {0, 1.605f, -0.012f}, 0.052f * b * (1 - 0.10f * f), 0.045f * (1 - 0.08f * f), 0.038f, M_SKIN, "neck");

    for (int side = 0; side < 2; side++) {
      float sx = side == 0 ? 1.f : -1.f;
      std::string s = side == 0 ? "L" : "R";
      V3 sh = J["arm" + s], el = J["fore" + s], wr = J["hand" + s], kn = J["fing" + s];
      float bf = b * (1 - 0.11f * f);
      // Deltoid & upper arm
      sphere("arm" + s, sh + V3(sx * 0.004f, -0.014f, 0.002f), 0.043f * bf, 0.042f, M_SKIN, "arm" + s);
      cone("arm" + s, sh + V3(0, -0.018f, 0), el, 0.040f * bf, 0.031f * bf, 0.028f, M_SKIN, "arm" + s);
      ell("arm" + s, lerp(sh, el, 0.45f) + V3(0, 0, 0.015f), V3(0.028f, 0.068f, 0.027f) * bf, 0.028f, qfromto({0, -1, 0}, norm(el - sh)), M_SKIN, "arm" + s);
      // Forearm & wrist
      cone("fore" + s, el, wr, 0.033f * bf, 0.022f * bf, 0.020f, M_SKIN, "fore" + s);
      ell("fore" + s, lerp(el, wr, 0.26f) + V3(0, 0, 0.004f), V3(0.033f, 0.066f, 0.029f) * bf, 0.028f, qfromto({0, -1, 0}, norm(wr - el)), M_SKIN, "fore" + s);
      // Sculpted palm, thumb & four distinct fingers
      float hs = P.female ? 0.90f : 1.0f;
      V3 down = norm(kn - wr);
      Q handRot = qfromto({0, -1, 0}, down);
      box("hand" + s, lerp(wr, kn, 0.54f), V3(0.0130f, 0.043f, 0.039f) * hs, 0.0115f * hs, 0.016f, handRot, M_SKIN, "hand" + s);
      sphere("hand" + s, wr + down * 0.004f, 0.024f * hs, 0.018f, M_SKIN, "hand" + s);
      V3 tb = J["thumb" + s];
      V3 tt = tb + handRot.rot(V3(-sx * 0.004f, -0.048f, 0.027f)) * hs;
      cone("thumb" + s, tb + handRot.rot(V3(0, 0.012f, -0.007f)), tb + (tt - tb) * 0.5f, 0.0120f * hs, 0.0100f * hs, 0.010f, M_SKIN, "hand" + s);
      cone("thumb" + s, tb + (tt - tb) * 0.5f, tt, 0.0100f * hs, 0.0082f * hs, 0.005f, M_SKIN, "hand" + s);
      const float zoff[4] = {0.0265f, 0.009f, -0.009f, -0.0255f};
      const float flen[4] = {0.072f, 0.080f, 0.075f, 0.058f};
      for (int i = 0; i < 4; i++) {
        V3 base = kn + V3(0, 0, zoff[i] * hs) + down * (i == 0 || i == 3 ? -0.0035f : 0.0f);
        V3 mid = base + down * (flen[i] * 0.50f * hs);
        V3 tip = base + down * (flen[i] * hs);
        float r = (i == 3 ? 0.0074f : 0.0084f) * hs;
        cone("fing" + s, base - down * 0.007f, mid, r, r * 0.92f, 0.005f, M_SKIN, "hand" + s);
        cone("fingB" + s, mid, tip, r * 0.92f, r * 0.78f, 0.004f, M_SKIN, "hand" + s);
      }
      // Thigh, knee, calf, ankle, foot
      V3 hp = J["thigh" + s], knee = J["shin" + s], an = J["foot" + s], toe = J["toe" + s];
      float lb = b * (1 + 0.05f * f);
      cone("thigh" + s, hp + V3(sx * 0.008f, 0.01f, 0), knee, 0.082f * lb, 0.049f * b, 0.048f, M_SKIN, "thigh" + s);
      ell("thigh" + s, lerp(hp, knee, 0.40f) + V3(sx * 0.008f, 0, 0.018f), V3(0.068f, 0.128f, 0.066f) * lb, 0.048f, Q(), M_SKIN, "thigh" + s);
      sphere("shin" + s, knee + V3(0, 0, 0.015f), 0.044f * b, 0.032f, M_SKIN, "shin" + s);
      cone("shin" + s, knee, an + V3(0, 0.02f, 0), 0.047f * b, 0.029f * b, 0.028f, M_SKIN, "shin" + s);
      ell("shin" + s, lerp(knee, an, 0.28f) + V3(sx * 0.004f, 0, -0.022f), V3(0.043f, 0.098f, 0.044f) * b, 0.038f, Q(), M_SKIN, "shin" + s);
      sphere("foot" + s, an, 0.032f * b, 0.018f, M_SKIN, "foot" + s);
      ell("foot" + s, V3(an.x, 0.040f, an.z + 0.026f), V3(0.035f, 0.030f, 0.078f), 0.028f, qaxis({1, 0, 0}, 0.11f), M_SKIN, "foot" + s);
      ell("toe" + s, V3(toe.x - sx * 0.003f, 0.022f, toe.z + 0.020f), V3(0.038f, 0.020f, 0.038f), 0.018f, Q(), M_SKIN, "foot" + s);
    }
  }

  V3 hc(V3 p) const { V3 o = J.at("head"); return o + (p - o) * P.headScale; }
  float hr(float r) const { return r * P.headScale; }

  void head() {
    float f = P.female ? 1.f : 0.f;
    float jaw = 1.f - 0.10f * f;
    // Balanced human cranium, midface & proportional chin (classic 1/3 facial thirds!)
    ell("head", hc({0, 1.690f, -0.013f}), V3(0.072f, 0.085f, 0.092f) * P.headScale, 0.0f, Q(), M_SKIN, "head");
    ell("head", hc({0, 1.644f, 0.026f}), V3(0.059f * jaw, 0.066f, 0.066f) * P.headScale, 0.036f, Q(), M_SKIN, "head");
    cone("head", hc({0.049f * jaw, 1.624f, -0.006f}), hc({0.014f, 1.576f, 0.066f}), hr(0.022f), hr(0.018f), 0.034f, M_SKIN, "head");
    cone("head", hc({-0.049f * jaw, 1.624f, -0.006f}), hc({-0.014f, 1.576f, 0.066f}), hr(0.022f), hr(0.018f), 0.034f, M_SKIN, "head");
    ell("head", hc({0, 1.576f, 0.069f}), V3(0.023f * jaw, 0.016f, 0.017f) * P.headScale, 0.022f, Q(), M_SKIN, "head");
    // Cheekbones & soft muzzle fullness
    sphere("head", hc({0.043f, 1.650f, 0.058f}), hr(0.020f), 0.028f, M_SKIN, "head");
    sphere("head", hc({-0.043f, 1.650f, 0.058f}), hr(0.020f), 0.028f, M_SKIN, "head");
    ell("head", hc({0, 1.608f, 0.070f}), V3(0.026f, 0.016f, 0.017f) * P.headScale, 0.020f, Q(), M_SKIN, "head");
    // Gentle supraorbital brow arch
    cone("head", hc({-0.038f, 1.693f, 0.075f}), hc({0.038f, 1.693f, 0.075f}), hr(0.0085f - 0.0020f * f), hr(0.0085f - 0.0020f * f), 0.020f, M_SKIN, "head");

    // Clean almond eye sockets + smooth sculpted upper/lower eyelid folds (no clipped sphere notches!)
    V3 eL = hc({0.030f, 1.670f, 0.074f}), eR = hc({-0.030f, 1.670f, 0.074f});
    ch.eyeL = sc(eL); ch.eyeR = sc(eR); ch.eyeR_ = hr(0.0115f) * S;
    for (float sx : {1.f, -1.f}) {
      V3 e = sx > 0 ? eL : eR;
      sub(sphere("head", e + V3(0, 0.000f, 0.011f) * P.headScale, hr(0.0138f), 0.006f));
      cone("head", e + V3(-sx * 0.011f, 0.0055f, 0.007f) * P.headScale, e + V3(sx * 0.012f, 0.0045f, 0.004f) * P.headScale, hr(0.0038f), hr(0.0035f), 0.004f, M_SKIN, "head");
      cone("head", e + V3(-sx * 0.010f, -0.0068f, 0.006f) * P.headScale, e + V3(sx * 0.011f, -0.0062f, 0.003f) * P.headScale, hr(0.0030f), hr(0.0028f), 0.004f, M_SKIN, "head");
    }

    // Refined nose bridge, tip & alar wings
    cone("head", hc({0, 1.675f, 0.083f}), hc({0, 1.637f, 0.104f}), hr(0.0056f), hr(0.0078f), 0.011f, M_SKIN, "head");
    sphere("head", hc({0, 1.635f, 0.1035f}), hr(0.0084f - 0.0010f * f), 0.007f, M_SKIN, "head");
    sphere("head", hc({0.0110f, 1.631f, 0.093f}), hr(0.0062f), 0.006f, M_SKIN, "head");
    sphere("head", hc({-0.0110f, 1.631f, 0.093f}), hr(0.0062f), 0.006f, M_SKIN, "head");
    sub(sphere("head", hc({0.0064f, 1.6255f, 0.097f}), hr(0.0022f), 0.002f));
    sub(sphere("head", hc({-0.0064f, 1.6255f, 0.097f}), hr(0.0022f), 0.002f));

    // Prominent, natural curved lips on M_LIPS sitting cleanly outside the muzzle skin!
    sub(cone("head", hc({-0.019f, 1.6065f, 0.094f}), hc({0.019f, 1.6065f, 0.094f}), hr(0.0011f), hr(0.0011f), 0.0018f));
    float lf = 1.f + 0.15f * f;
    cone("head", hc({0.0f, 1.6105f, 0.0935f}), hc({0.0195f, 1.6068f, 0.0845f}), hr(0.0038f * lf), hr(0.0022f), 0.0035f, M_LIPS);
    cone("head", hc({0.0f, 1.6105f, 0.0935f}), hc({-0.0195f, 1.6068f, 0.0845f}), hr(0.0038f * lf), hr(0.0022f), 0.0035f, M_LIPS);
    cone("head", hc({-0.0155f, 1.6020f, 0.0880f}), hc({0.0155f, 1.6020f, 0.0880f}), hr(0.0038f * lf), hr(0.0038f * lf), 0.0035f, M_LIPS);
    ell("head", hc({0.0f, 1.6018f, 0.0915f}), V3(0.013f, 0.0040f * lf, 0.0048f) * P.headScale, 0.003f, Q(), M_LIPS);

    // Tucked natural ears
    for (float sx : {1.f, -1.f}) {
      ell("head", hc({sx * 0.074f, 1.656f, -0.012f}), V3(0.0085f, 0.026f, 0.016f) * P.headScale, 0.007f, qaxis({0, 1, 0}, sx * 0.28f), M_SKIN, "head");
      sub(sphere("head", hc({sx * 0.0815f, 1.654f, -0.009f}), hr(0.0070f), 0.0035f));
    }

    hairAndFeatures();
  }

  void hairAndFeatures() {
    float hs = P.headScale;
    V3 crc = hc({0, 1.692f, -0.014f});
    auto hairCap = [&](float infl, float shell = 0.0035f) -> Prim& {
      Prim& p = ell("head", crc, V3(0.073f + infl, 0.088f + infl, 0.094f + infl) * hs, 0.008f, Q(), M_HAIR);
      p.shellThick = shell * S;
      p.noiseAmp = 0.0012f * S; p.noiseFreq = 220.f; p.noiseKind = 2;
      return p;
    };

    if (P.hair == H_COTTON) {
      // Sir Arthur Cotton: dignified receding high forehead, neatly combed temple hair & back hair
      Prim& h = hairCap(0.0065f, 0.0038f);
      h.clips.push_back(planeS(V3(0, -1, 0.72f), hc({0, 1.724f, 0.078f}), 0.005f));
      h.clips.push_back(planeS(V3(0, -1, -0.18f), hc({0, 1.622f, -0.062f}), 0.005f));
      for (float sx : {1.f, -1.f}) {
        h.clips.push_back(planeS(V3(sx * 0.30f, -1, 0.58f), hc({sx * 0.068f, 1.668f, 0.022f}), 0.005f));
        // Combed temple sweep
        Prim& sw = ell("head", hc({sx * 0.066f, 1.682f, 0.014f}), V3(0.013f, 0.026f, 0.038f) * hs, 0.008f, qaxis({0, 0, 1}, -sx * 0.18f), M_HAIR);
        sw.noiseAmp = 0.001f * S; sw.noiseFreq = 220.f; sw.noiseKind = 2;
      }
    } else if (P.hair == H_SHORT || P.hair == H_CHILD) {
      Prim& h = hairCap(P.hair == H_CHILD ? 0.0085f : 0.0075f, 0.0040f);
      h.clips.push_back(planeS(V3(0, -1, 0.65f), hc({0, 1.704f, 0.084f}), 0.005f));
      h.clips.push_back(planeS(V3(0, -1, -0.16f), hc({0, 1.620f, -0.062f}), 0.005f));
      for (float sx : {1.f, -1.f}) h.clips.push_back(planeS(V3(sx * 0.34f, -1, 0.52f), hc({sx * 0.068f, 1.664f, 0.026f}), 0.005f));
    } else if (P.hair == H_BUN) {
      Prim& h = hairCap(0.0068f, 0.0038f);
      h.clips.push_back(planeS(V3(0, -1, 0.76f), hc({0, 1.706f, 0.084f}), 0.005f));
      for (float sx : {1.f, -1.f}) h.clips.push_back(planeS(V3(sx * 0.22f, -1, 0.68f), hc({sx * 0.068f, 1.648f, 0.020f}), 0.005f));
      Prim& bun = sphere("head", hc({0, 1.628f, -0.106f}), hr(0.040f), 0.016f, M_HAIR);
      bun.noiseAmp = 0.0012f * S; bun.noiseFreq = 260.f; bun.noiseKind = 2;
      // Jasmine mallepuvvu garland around bun + subtle bindi on forehead
      Prim& fl = torus("head", hc({0, 1.632f, -0.104f}), hr(0.039f), hr(0.0065f), 0.0f, qaxis({1, 0, 0}, 1.22f), M_EXTRA);
      fl.noiseAmp = 0.0015f * S; fl.noiseFreq = 360.f;
      sphere("head", hc({0, 1.689f, 0.0835f}), hr(0.0028f), 0.0f, M_TOP);
    } else if (P.hair == H_TURBAN || P.hair == H_HEADCLOTH) {
      bool big = P.hair == H_TURBAN;
      for (int i = 0; i < (big ? 4 : 2); i++) {
        float y = 1.704f + i * 0.018f;
        float R = (big ? 0.080f : 0.077f) - i * 0.005f;
        Prim& t = torus("head", hc({0, y, -0.014f}), hr(R), hr(0.0165f), 0.006f, qaxis({1, 0, 0}, -0.11f - i * 0.03f) * qaxis({0, 0, 1}, (i % 2 ? 0.05f : -0.05f)), M_ACCENT);
        t.noiseAmp = 0.0018f * S; t.noiseFreq = 110.f;
      }
      if (big) ell("head", hc({0, 1.766f, -0.018f}), V3(0.068f, 0.032f, 0.078f) * hs, 0.008f, Q(), M_ACCENT);
      // Clean dark hair visible below turban at nape & temples
      Prim& h = hairCap(0.0055f, 0.003f);
      h.clips.push_back(planeS(V3(0, 1, 0), hc({0, 1.706f, 0}), 0.004f));
      h.clips.push_back(planeS(V3(0, -1, -0.2f), hc({0, 1.622f, -0.06f}), 0.004f));
      h.clips.push_back(planeS(V3(0, 0, 1), hc({0, 0, 0.025f}), 0.004f));
    }

    // Neat Victorian sideburns (trimmed cleanly at mid-jaw so they NEVER merge into neck/collar!)
    if (P.whiskers) {
      for (float sx : {1.f, -1.f}) {
        Prim& w = cone("head", hc({sx * 0.066f, 1.664f, 0.004f}), hc({sx * 0.056f, 1.616f, 0.032f}), hr(0.0095f), hr(0.0115f), 0.006f, M_HAIR);
        w.noiseAmp = 0.0012f * S; w.noiseFreq = 260.f; w.noiseKind = 2;
      }
    }
    if (P.moustache) {
      for (float sx : {1.f, -1.f}) {
        Prim& m = cone("head", hc({0.0f, 1.616f, 0.099f}), hc({sx * 0.026f, 1.607f, 0.088f}), hr(0.0056f), hr(0.0034f), 0.003f, M_HAIR);
        m.noiseAmp = 0.0008f * S; m.noiseFreq = 360.f; m.noiseKind = 2;
      }
    }
    // Natural arched eyebrows sitting proud of the supraorbital skin!
    for (float sx : {1.f, -1.f}) {
      cone("head", hc({sx * 0.012f, 1.694f, 0.090f}), hc({sx * 0.032f, 1.699f, 0.085f}), hr(0.0046f), hr(0.0042f), 0.0025f, M_HAIR);
      cone("head", hc({sx * 0.032f, 1.699f, 0.085f}), hc({sx * 0.048f, 1.693f, 0.075f}), hr(0.0042f), hr(0.0026f), 0.0025f, M_HAIR);
    }
  }

  void sleeve(const std::string& s, float infl, int layer, float t, float shell = 0.0035f) {
    std::vector<std::string> g = {"arm" + s, "torso"};
    if (t >= 1.f) g.push_back("fore" + s);
    Prim& p = cloth(g, infl, layer, 0.045f, shell);
    V3 a = J["arm" + s], e = J["fore" + s], w = J["hand" + s];
    V3 d = t < 1.f ? norm(e - a) : norm(w - e);
    V3 at = t < 1.f ? lerp(a, e, t) : lerp(e, w, t - 1.f);
    p.clips.push_back(planeS(d, at, 0.004f));
    V3 dU = norm(e - a);
    p.clips.push_back(planeS(-dU, a - dU * 0.035f, 0.004f));
    p.noiseAmp = 0.0010f * S; p.noiseFreq = 28.f;
  }

  void outfit() {
    switch (P.outfit) {
      case O_COTTON: {
        // 1) Ivory shirt collar & cuffs (M_ACCENT)
        Prim& shirt = cloth({"neck", "torso"}, 0.0065f, M_ACCENT, 0.04f);
        clipY(shirt, 1.33f, 1.495f, 0.004f);
        shirt.clips.push_back(planeS(norm(V3(0, 0.65f, 1.0f)), {0, 1.482f, 0.056f}, 0.004f));
        sleeve("L", 0.0065f, M_ACCENT, 1.94f);
        sleeve("R", 0.0065f, M_ACCENT, 1.94f);

        // 2) Warm buff-gold waistcoat (M_EXTRA)
        Prim& vest = cloth({"torso", "pelvis"}, 0.0095f, M_EXTRA, 0.038f);
        clipY(vest, 1.02f, 1.415f, 0.004f);

        // 3) Dark navy silk cravat knot + full wrap-around 1840s British Engineer frock coat (M_TOP)
        ell("neck", {0, 1.450f, 0.055f}, V3(0.022f, 0.014f, 0.013f), 0.004f, Q(), M_TOP);
        cone("chest", {0, 1.445f, 0.058f}, {0, 1.385f, 0.082f}, 0.016f, 0.009f, 0.005f, M_TOP);
        Prim& coat = cloth({"torso", "pelvis"}, 0.0155f, M_TOP, 0.045f);
        clipY(coat, 0.94f, 1.482f, 0.0045f);
        // Clean V-opening at upper chest revealing buff waistcoat & ivory collar
        Prim& vCut = box("chest", {0, 1.36f, 0.095f}, {0.042f, 0.13f, 0.08f}, 0.012f, 0.012f, qaxis({1, 0, 0}, -0.15f), M_TOP);
        sub(vCut);
        sleeve("L", 0.0110f, M_TOP, 1.86f);
        sleeve("R", 0.0110f, M_TOP, 1.86f);
        // Seamless Savile-Row tapered frock coat skirt from waist (y=1.00) down to mid-thigh (y=0.58)
        Prim& tails = capcone("hips", {0, 0.79f, -0.006f}, 0.21f, 0.222f, 0.160f, V3(1.02f, 1, 0.86f), 0.055f, M_TOP);
        tails.skirt = true; tails.noiseAmp = 0.0014f * S; tails.noiseFreq = 12.f; tails.noiseKind = 1;

        // 4) Tailored fawn trousers (M_BOTTOM) & dark leather field boots (M_SHOE)
        Prim& tr = cloth({"thighL", "thighR", "shinL", "shinR", "pelvis"}, 0.0105f, M_BOTTOM, 0.035f);
        clipY(tr, 0.23f, 0.99f, 0.004f);
        Prim& bt = cloth({"footL", "footR", "shinL", "shinR"}, 0.0115f, M_SHOE, 0.022f);
        clipY(bt, -0.5f, 0.25f, 0.004f);
      } break;

      case O_OFFICER: {
        // Scarlet East India Company officer coatee (M_TOP)
        Prim& coat = cloth({"torso", "pelvis"}, 0.013f, M_TOP, 0.04f, 0.004f);
        clipY(coat, 0.85f, 1.490f, 0.004f);
        sleeve("L", 0.0095f, M_TOP, 1.88f, 0.0035f);
        sleeve("R", 0.0095f, M_TOP, 1.88f, 0.0035f);
        Prim& tun = capcone("hips", {0, 0.85f, -0.006f}, 0.13f, 0.188f, 0.172f, V3(1.0f, 1, 0.86f), 0.025f, M_TOP);
        tun.skirt = true; tun.shellThick = 0.004f * S;
        // White diagonal cross-belts (M_ACCENT)
        for (float sx : {1.f, -1.f}) {
          Prim& belt = cloth({"torso"}, 0.0185f, M_ACCENT, 0.038f, 0.0028f);
          V3 n = norm(V3(sx * 0.62f, 1.0f, 0));
          belt.clips.push_back({n, dot(n, sc({0, 1.24f, 0})) + 0.021f * S, 0.003f * S});
          belt.clips.push_back({-n, -dot(n, sc({0, 1.24f, 0})) + 0.021f * S, 0.003f * S});
          clipY(belt, 1.00f, 1.45f, 0.003f);
          // Gold shoulder epaulet (M_EXTRA)
          ell("arm" + std::string(sx > 0 ? "L" : "R"), J[sx > 0 ? "armL" : "armR"] + V3(sx * 0.012f, 0.024f, 0), V3(0.042f, 0.016f, 0.034f), 0.005f, Q(), M_EXTRA);
        }
        Prim& tr = cloth({"thighL", "thighR", "shinL", "shinR", "pelvis"}, 0.0115f, M_BOTTOM, 0.035f, 0.0035f);
        clipY(tr, 0.23f, 1.00f, 0.004f);
        Prim& bt = cloth({"footL", "footR", "shinL", "shinR"}, 0.010f, M_SHOE, 0.022f);
        clipY(bt, -0.5f, 0.25f, 0.004f);
      } break;

      case O_SAREE: {
        // Fitted saree blouse (M_ACCENT)
        Prim& bl = cloth({"torso"}, 0.0070f, M_ACCENT, 0.035f, 0.0032f);
        clipY(bl, 1.168f, 1.456f, 0.004f);
        bl.clips.push_back(planeS(norm(V3(0, 1, 0.92f)), {0, 1.402f, 0.058f}, 0.004f));
        sleeve("L", 0.0070f, M_ACCENT, 0.38f, 0.003f);
        sleeve("R", 0.0070f, M_ACCENT, 0.38f, 0.003f);
        // Pleated saree skirt + waist wrap + diagonal pallu drape (M_TOP) — smooth taper at waist!
        Prim& sk = capcone("hips", {0, 0.51f, 0.0f}, 0.49f, 0.262f, 0.166f, V3(1.03f, 1, 0.88f), 0.055f, M_TOP);
        sk.skirt = true; sk.noiseAmp = 0.0018f * S; sk.noiseFreq = 24.f; sk.noiseKind = 1;
        clipY(sk, 0.02f, 1.02f, 0.005f);
        Prim& waist = cloth({"pelvis", "torso", "thighL", "thighR"}, 0.015f, M_TOP, 0.045f);
        clipY(waist, 0.76f, 1.05f, 0.005f);
        Prim& pallu = cloth({"torso", "pelvis"}, 0.0155f, M_TOP, 0.045f, 0.0035f);
        V3 n = norm(V3(-0.74f, 1.0f, 0.0f));
        V3 c0 = {0.02f, 1.24f, 0};
        pallu.clips.push_back({n, dot(n, sc(c0)) + 0.072f * S, 0.004f * S});
        pallu.clips.push_back({-n, -dot(n, sc(c0)) + 0.072f * S, 0.004f * S});
        clipY(pallu, 0.98f, 1.48f, 0.004f);
        Prim& pd = cone("chest", J["armL"] + V3(0.01f, 0.025f, -0.04f), V3(0.15f, 0.94f, -0.095f), 0.032f, 0.052f, 0.025f, M_TOP);
        pd.noiseAmp = 0.002f * S; pd.noiseFreq = 32.f; pd.noiseKind = 1;
        // Gold/glass wrist bangles (M_EXTRA)
        for (std::string s : {"L", "R"}) {
          V3 wr = J["hand" + s], el = J["fore" + s];
          Q rq = qfromto({0, 1, 0}, norm(wr - el));
          torus("fore" + s, lerp(el, wr, 0.88f), 0.027f, 0.0045f, 0.0f, rq, M_EXTRA);
        }
      } break;

      case O_FARMER: case O_FAMINE: {
        bool fam = P.outfit == O_FAMINE;
        // Pleated cotton dhoti / pancha (M_BOTTOM)
        Prim& dh = cloth({"pelvis", "thighL", "thighR", "shinL", "shinR"}, fam ? 0.0115f : 0.0145f, M_BOTTOM, 0.045f, 0.0035f);
        clipY(dh, fam ? 0.52f : 0.16f, 1.02f, 0.0045f);
        dh.noiseAmp = 0.0022f * S; dh.noiseFreq = 24.f;
        if (!fam) {
          // Soft cotton half-kurta (M_TOP)
          Prim& kt = cloth({"torso", "pelvis"}, 0.0105f, M_TOP, 0.04f, 0.0035f);
          clipY(kt, 0.85f, 1.462f, 0.004f);
          kt.clips.push_back(planeS(norm(V3(0, 0.8f, 1.0f)), {0, 1.44f, 0.06f}, 0.004f));
          sleeve("L", 0.009f, M_TOP, 0.54f, 0.0032f);
          sleeve("R", 0.009f, M_TOP, 0.54f, 0.0032f);
          // Folded kanduva towel over right shoulder (M_EXTRA)
          Prim& tw = cloth({"torso"}, 0.0165f, M_EXTRA, 0.04f, 0.0035f);
          tw.clips.push_back({V3(1, 0, 0), -0.070f * S, 0.004f * S});
          tw.clips.push_back({V3(-1, 0, 0), 0.168f * S, 0.004f * S});
          clipY(tw, 1.12f, 1.485f, 0.004f);
        } else {
          // Worn thin shoulder cloth (M_TOP)
          Prim& up = cloth({"torso"}, 0.0085f, M_TOP, 0.04f, 0.003f);
          V3 n = norm(V3(0.78f, 1.0f, 0)); V3 c0 = {0, 1.25f, 0};
          up.clips.push_back({n, dot(n, sc(c0)) + 0.052f * S, 0.004f * S});
          up.clips.push_back({-n, -dot(n, sc(c0)) + 0.052f * S, 0.004f * S});
          clipY(up, 1.04f, 1.48f, 0.004f);
        }
      } break;

      case O_WORKER: {
        // Rolled knee-length work dhoti (M_BOTTOM) + waist sash (M_EXTRA)
        Prim& sh = cloth({"pelvis", "thighL", "thighR"}, 0.0135f, M_BOTTOM, 0.045f, 0.0035f);
        clipY(sh, 0.62f, 1.01f, 0.0045f);
        sh.noiseAmp = 0.002f * S; sh.noiseFreq = 26.f;
        Prim& sash = cloth({"pelvis", "torso"}, 0.0165f, M_EXTRA, 0.035f, 0.003f);
        clipY(sash, 0.95f, 1.05f, 0.004f);
      } break;

      case O_CHILD: {
        Prim& sh = cloth({"torso", "pelvis"}, 0.0090f, M_TOP, 0.038f, 0.0032f);
        clipY(sh, 0.82f, 1.462f, 0.004f);
        sh.clips.push_back(planeS(norm(V3(0, 0.9f, 1.0f)), {0, 1.44f, 0.055f}, 0.004f));
        sleeve("L", 0.0085f, M_TOP, 0.46f, 0.003f);
        sleeve("R", 0.0085f, M_TOP, 0.46f, 0.003f);
        Prim& sr = cloth({"pelvis", "thighL", "thighR"}, 0.0125f, M_BOTTOM, 0.04f, 0.0032f);
        clipY(sr, 0.58f, 1.03f, 0.004f);
      } break;
    }
  }

  Character build(const Params& p) {
    P = p; S = p.height / 1.75f; ch.name = p.name;
    skeleton(); body(); head(); outfit();
    return ch;
  }
};

// ------------------------------------------------------------------ Survey Horse (multi-layer coat, mane/tail, hooves, saddle & bridle)
inline Character buildHorse() {
  Character ch; ch.name = "horse";
  auto add = [&](const char* n, const char* par, V3 p) {
    Bone b; b.name = n; b.parent = par ? ch.boneIndex(par) : -1; b.pos = p; ch.bones.push_back(b);
  };
  add("body", nullptr, {0, 1.22f, 0});
  add("neck", "body", {0, 1.42f, 0.62f});
  add("head", "neck", {0, 1.86f, 0.95f});
  add("tail", "body", {0, 1.42f, -0.82f});
  const char* legs[4] = {"FL", "FR", "BL", "BR"};
  for (int i = 0; i < 4; i++) {
    float sx = (i % 2 == 0) ? 1.f : -1.f; bool front = i < 2;
    float z = front ? 0.58f : -0.62f;
    Bone bu; bu.name = std::string("up") + legs[i]; bu.parent = 0; bu.pos = {sx * 0.15f, front ? 1.05f : 1.12f, z}; ch.bones.push_back(bu);
    Bone bm; bm.name = std::string("lo") + legs[i]; bm.parent = (int)ch.bones.size() - 1; bm.pos = {sx * 0.15f, front ? 0.55f : 0.58f, front ? z + 0.02f : z - 0.12f}; ch.bones.push_back(bm);
    Bone bh; bh.name = std::string("hoof") + legs[i]; bh.parent = (int)ch.bones.size() - 1; bh.pos = {sx * 0.15f, 0.14f, front ? z + 0.03f : z - 0.06f}; ch.bones.push_back(bh);
  }
  auto mk = [&](PType t, int bone, int layer, float k) {
    Prim p; p.type = t; p.bone = bone; p.layer = layer; p.k = k; p.bodyPart = (layer == M_SKIN); return p;
  };
  auto ell = [&](int bone, V3 c, V3 r, float k, Q q = Q(), int layer = M_SKIN) {
    Prim p = mk(P_ELLIPSOID, bone, layer, k); p.c = c; p.s = r; p.qinv = q.conj(); ch.prims.push_back(p); return (int)ch.prims.size() - 1;
  };
  auto cone = [&](int bone, V3 a, V3 b, float r1, float r2, float k, int layer = M_SKIN) {
    Prim p = mk(P_ROUNDCONE, bone, layer, k); p.a = a; p.b = b; p.r1 = r1; p.r2 = r2; ch.prims.push_back(p); return (int)ch.prims.size() - 1;
  };
  auto sph = [&](int bone, V3 c, float r, float k, int layer = M_SKIN) {
    Prim p = mk(P_SPHERE, bone, layer, k); p.a = c; p.r1 = r; ch.prims.push_back(p); return (int)ch.prims.size() - 1;
  };
  int B = 0, N = 1, H = 2, T = 3;
  ell(B, {0, 1.22f, -0.02f}, {0.245f, 0.295f, 0.71f}, 0.0f);
  ell(B, {0, 1.25f, 0.50f}, {0.235f, 0.305f, 0.29f}, 0.11f);
  ell(B, {0, 1.30f, -0.55f}, {0.265f, 0.295f, 0.33f}, 0.11f);
  ell(B, {0, 1.42f, 0.20f}, {0.12f, 0.12f, 0.39f}, 0.11f);
  cone(N, {0, 1.40f, 0.58f}, {0, 1.82f, 0.90f}, 0.195f, 0.098f, 0.11f);
  cone(H, {0, 1.88f, 0.95f}, {0, 1.62f, 1.25f}, 0.098f, 0.060f, 0.055f);
  ell(H, {0, 1.79f, 1.02f}, {0.084f, 0.108f, 0.098f}, 0.055f);
  sph(H, {0, 1.60f, 1.27f}, 0.068f, 0.045f);
  for (float sx : {1.f, -1.f}) {
    cone(H, {sx * 0.042f, 1.93f, 0.92f}, {sx * 0.052f, 2.045f, 0.90f}, 0.022f, 0.008f, 0.018f);
    sph(H, {sx * 0.075f, 1.82f, 1.06f}, 0.021f, 0.0f, M_EXTRA);
  }
  // Mane & tail on M_HAIR
  { int i = cone(N, {0, 1.60f, 0.54f}, {0, 1.95f, 0.88f}, 0.055f, 0.042f, 0.01f, M_HAIR);
    ch.prims[i].noiseAmp = 0.010f; ch.prims[i].noiseFreq = 42.f; ch.prims[i].noiseKind = 2;
    ch.prims[i].clips.push_back({norm(V3(0, -1, 0.45f)), -dot(norm(V3(0, -1, 0.45f)), V3(0, 1.62f, 0.62f)), 0.005f}); }
  { int i = cone(T, {0, 1.45f, -0.85f}, {0, 0.74f, -1.03f}, 0.048f, 0.072f, 0.02f, M_HAIR);
    ch.prims[i].noiseAmp = 0.012f; ch.prims[i].noiseFreq = 36.f; ch.prims[i].noiseKind = 2; }
  // Legs & hooves
  for (int i = 0; i < 4; i++) {
    int u = 4 + i * 3, m = u + 1, h = u + 2; bool front = i < 2;
    V3 pu = ch.bones[u].pos, pm = ch.bones[m].pos, ph = ch.bones[h].pos;
    cone(u, pu + V3(0, front ? 0.12f : 0.15f, front ? -0.02f : 0.03f), pm, front ? 0.108f : 0.145f, 0.054f, 0.095f);
    sph(m, pm, 0.054f, 0.028f);
    cone(m, pm, ph, 0.044f, 0.035f, 0.028f);
    sph(h, ph, 0.044f, 0.018f);
    int hi = cone(h, ph + V3(0, -0.015f, 0), ph + V3(0, -0.115f, 0.028f), 0.045f, 0.056f, 0.008f, M_SHOE);
    ch.prims[hi].clips.push_back({V3(0, -1, 0), 0.0f, 0.003f});
  }
  // Saddle blanket (M_ACCENT) & leather English saddle (M_TOP)
  { int i = ell(B, {0, 1.48f, 0.05f}, {0.295f, 0.105f, 0.32f}, 0.01f, Q(), M_ACCENT);
    ch.prims[i].shellThick = 0.006f; ch.prims[i].clips.push_back({V3(0, -1, 0), -1.36f, 0.005f}); }
  { int i = ell(B, {0, 1.50f, 0.05f}, {0.22f, 0.095f, 0.24f}, 0.01f, Q(), M_TOP);
    ch.prims[i].shellThick = 0.008f; ch.prims[i].clips.push_back({V3(0, -1, 0), -1.45f, 0.005f}); }
  return ch;
}
