// Turns a Character (SDF primitives + skeleton) into a skinned triangle mesh:
// grid evaluation -> surface nets -> Newton projection onto the surface -> SDF normals,
// distance-based skin weights restricted to each bone's ancestor/descendant chain, baked AO.
#pragma once
#include "sdf.hpp"
#include <thread>
#include <vector>
#include <array>
#include <cstdio>
#include <cstdint>
#include <string>

struct Eval { float d; int mat; bool skirt; };

inline void computeBounds(Character& ch) {
  for (auto& p : ch.prims) {
    switch (p.type) {
      case P_SPHERE: p.bc = p.a; p.br = p.r1; break;
      case P_ROUNDCONE: p.bc = (p.a + p.b) * 0.5f; p.br = len(p.b - p.a) * 0.5f + std::max(p.r1, p.r2); break;
      case P_ELLIPSOID: p.bc = p.c; p.br = std::max(p.s.x, std::max(p.s.y, p.s.z)); break;
      case P_ROUNDBOX: p.bc = p.c; p.br = len(p.s); break;
      case P_TORUS: p.bc = p.c; p.br = p.r1 + p.r2; break;
      case P_CAPCONE: p.bc = p.c; p.br = std::sqrt(p.s.y * p.s.y + std::max(p.r1, p.r2) * std::max(p.r1, p.r2)) / std::min(p.s.x, p.s.z); break;
      default: break;
    }
  }
  for (auto& p : ch.prims) if (p.type == P_GROUP) {
    V3 lo(1e9, 1e9, 1e9), hi(-1e9, -1e9, -1e9);
    for (int gi : p.group) { auto& q = ch.prims[gi];
      lo = V3(std::min(lo.x, q.bc.x - q.br), std::min(lo.y, q.bc.y - q.br), std::min(lo.z, q.bc.z - q.br));
      hi = V3(std::max(hi.x, q.bc.x + q.br), std::max(hi.y, q.bc.y + q.br), std::max(hi.z, q.bc.z + q.br)); }
    p.bc = (lo + hi) * 0.5f; p.br = len(hi - lo) * 0.5f + p.inflate + p.gk;
  }
  V3 lo(1e9, 1e9, 1e9), hi(-1e9, -1e9, -1e9);
  for (auto& p : ch.prims) if (p.op != OP_SUB) {
    lo = V3(std::min(lo.x, p.bc.x - p.br), std::min(lo.y, p.bc.y - p.br), std::min(lo.z, p.bc.z - p.br));
    hi = V3(std::max(hi.x, p.bc.x + p.br), std::max(hi.y, p.bc.y + p.br), std::max(hi.z, p.bc.z + p.br));
  }
  ch.bmin = lo; ch.bmax = hi;
}

inline Eval sceneEval(const Character& ch, V3 p) {
  float d = 1e9f; int mat = 0; float cd = 1e9f; int cmat = 0; bool skirt = false; float bestBody = 1e9f;
  for (const Prim& pr : ch.prims) {
    float lb = len(p - pr.bc) - pr.br - pr.noiseAmp;
    if (pr.op == OP_UNION) {
      if (lb > d + pr.k) continue;
      float v = primValue(ch, pr, p);
      if (v < bestBody) { bestBody = v; mat = pr.mat; }
      d = smin(d, v, pr.k);
    } else if (pr.op == OP_SUB) {
      if (lb > pr.k - d) continue;
      float v = primValue(ch, pr, p);
      d = smax(d, -v, pr.k);
    } else {
      if (lb > cd + pr.k && lb > d) continue;
      float v = primValue(ch, pr, p);
      if (v < cd) { cmat = pr.mat; skirt = pr.skirt; }
      cd = smin(cd, v, pr.k);
    }
  }
  Eval e;
  if (cd < d + 0.0004f) { e.d = std::min(d, cd); e.mat = cmat; e.skirt = skirt; }
  else { e.d = d; e.mat = mat; e.skirt = false; }
  return e;
}
inline float sceneD(const Character& ch, V3 p) { return sceneEval(ch, p).d; }
inline V3 sceneGrad(const Character& ch, V3 p, float e) {
  return V3(sceneD(ch, p + V3(e, 0, 0)) - sceneD(ch, p - V3(e, 0, 0)),
            sceneD(ch, p + V3(0, e, 0)) - sceneD(ch, p - V3(0, e, 0)),
            sceneD(ch, p + V3(0, 0, e)) - sceneD(ch, p - V3(0, 0, e))) / (2 * e);
}

template <class F> void parallelFor(int n, F f) {
  int T = std::max(1u, std::thread::hardware_concurrency());
  std::vector<std::thread> th;
  for (int t = 0; t < T; t++) th.emplace_back([&, t] { for (int i = t; i < n; i += T) f(i); });
  for (auto& x : th) x.join();
}

struct MeshOut {
  std::vector<V3> pos, nrm;
  std::vector<std::array<uint16_t, 4>> si;
  std::vector<std::array<float, 4>> sw;
  std::vector<float> ao;
  std::vector<int> vmat;
  std::vector<uint32_t> idx;
  std::vector<std::array<int, 3>> groups;   // mat, start, count
};

inline MeshOut meshCharacter(Character& ch, float h, float weightSigma) {
  computeBounds(ch);
  V3 lo = ch.bmin - V3(2 * h, 2 * h, 2 * h), hi = ch.bmax + V3(2 * h, 2 * h, 2 * h);
  int nx = (int)((hi.x - lo.x) / h) + 2, ny = (int)((hi.y - lo.y) / h) + 2, nz = (int)((hi.z - lo.z) / h) + 2;
  fprintf(stderr, "[%s] grid %dx%dx%d (h=%.4f) prims=%zu\n", ch.name.c_str(), nx, ny, nz, h, ch.prims.size());
  std::vector<float> F((size_t)nx * ny * nz);
  auto I = [&](int i, int j, int k) { return ((size_t)k * ny + j) * nx + i; };
  // coarse pass to skip empty space: evaluate at 4h, refine only near the surface
  const int C = 4;
  int cx = nx / C + 2, cy = ny / C + 2, cz = nz / C + 2;
  std::vector<float> G((size_t)cx * cy * cz);
  parallelFor(cz, [&](int k) { for (int j = 0; j < cy; j++) for (int i = 0; i < cx; i++)
    G[((size_t)k * cy + j) * cx + i] = sceneD(ch, lo + V3(i * C * h, j * C * h, k * C * h)); });
  float band = C * h * 1.8f;
  parallelFor(nz, [&](int k) {
    for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) {
      int ci = i / C, cj = j / C, ck = k / C;
      float g = G[((size_t)ck * cy + cj) * cx + ci];
      float g2 = G[((size_t)std::min(ck + 1, cz - 1) * cy + std::min(cj + 1, cy - 1)) * cx + std::min(ci + 1, cx - 1)];
      if (std::fabs(g) > band && std::fabs(g2) > band && (g > 0) == (g2 > 0)) { F[I(i, j, k)] = g; continue; }
      F[I(i, j, k)] = sceneD(ch, lo + V3(i * h, j * h, k * h));
    }
  });
  // surface nets: one vertex per sign-changing cell
  MeshOut M;
  std::vector<int> cellV((size_t)nx * ny * nz, -1);
  const int E[12][2] = {{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
  for (int k = 0; k < nz - 1; k++) for (int j = 0; j < ny - 1; j++) for (int i = 0; i < nx - 1; i++) {
    float v[8]; int mask = 0;
    for (int c = 0; c < 8; c++) { v[c] = F[I(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; if (v[c] < 0) mask |= 1 << c; }
    if (mask == 0 || mask == 255) continue;
    V3 acc; int n = 0;
    for (auto& e : E) {
      float a = v[e[0]], b = v[e[1]];
      if ((a < 0) == (b < 0)) continue;
      float t = a / (a - b);
      V3 pa((e[0] & 1), ((e[0] >> 1) & 1), ((e[0] >> 2) & 1)), pb((e[1] & 1), ((e[1] >> 1) & 1), ((e[1] >> 2) & 1));
      acc += lerp(pa, pb, t); n++;
    }
    acc = acc / (float)n;
    cellV[I(i, j, k)] = (int)M.pos.size();
    M.pos.push_back(lo + V3((i + acc.x) * h, (j + acc.y) * h, (k + acc.z) * h));
  }
  size_t NV = M.pos.size();
  fprintf(stderr, "[%s] vertices %zu\n", ch.name.c_str(), NV);
  // quads
  auto quad = [&](int a, int b, int c, int d, bool flip) {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) std::swap(b, d);
    M.idx.insert(M.idx.end(), {(uint32_t)a, (uint32_t)b, (uint32_t)c, (uint32_t)a, (uint32_t)c, (uint32_t)d});
  };
  for (int k = 1; k < nz - 1; k++) for (int j = 1; j < ny - 1; j++) for (int i = 1; i < nx - 1; i++) {
    bool in0 = F[I(i, j, k)] < 0;
    if (in0 != (F[I(i + 1, j, k)] < 0))
      quad(cellV[I(i, j - 1, k - 1)], cellV[I(i, j, k - 1)], cellV[I(i, j, k)], cellV[I(i, j - 1, k)], !in0);
    if (in0 != (F[I(i, j + 1, k)] < 0))
      quad(cellV[I(i - 1, j, k - 1)], cellV[I(i - 1, j, k)], cellV[I(i, j, k)], cellV[I(i, j, k - 1)], !in0);
    if (in0 != (F[I(i, j, k + 1)] < 0))
      quad(cellV[I(i - 1, j - 1, k)], cellV[I(i, j - 1, k)], cellV[I(i, j, k)], cellV[I(i - 1, j, k)], !in0);
  }
  std::vector<float>().swap(F); std::vector<int>().swap(cellV);
  // project, normals, materials, AO, weights
  M.nrm.resize(NV); M.si.resize(NV); M.sw.resize(NV); M.ao.resize(NV); M.vmat.resize(NV);
  int NB = (int)ch.bones.size();
  // bone chain distance (ancestor/descendant only)
  std::vector<std::vector<int>> chainDist(NB, std::vector<int>(NB, 99));
  for (int b = 0; b < NB; b++) { int d = 0; for (int a = b; a >= 0; a = ch.bones[a].parent, d++) { chainDist[b][a] = std::min(chainDist[b][a], d); chainDist[a][b] = std::min(chainDist[a][b], d); } }
  float S = 1.0f;
  std::vector<char> skirtV(NV, 0);
  parallelFor((int)NV, [&](int vi) {
    V3 p = M.pos[vi];
    for (int it = 0; it < 3; it++) {
      float d = sceneD(ch, p); V3 g = sceneGrad(ch, p, h * 0.25f); float gl = dot(g, g);
      if (gl < 1e-8f) break;
      V3 step = g * (d / gl);
      if (len(step) > h) step = norm(step) * h;
      p -= step;
    }
    M.pos[vi] = p;
    V3 n = norm(sceneGrad(ch, p, h * 0.5f));
    M.nrm[vi] = n;
    Eval ev = sceneEval(ch, p);
    M.vmat[vi] = ev.mat; skirtV[vi] = ev.skirt;
    // ambient occlusion along the normal (iq style)
    float occ = 0, sca = 1;
    for (int i = 1; i <= 5; i++) { float hh = 0.006f * i; float dd = sceneD(ch, p + n * hh); occ += (hh - dd) * sca; sca *= 0.75f; }
    // plus a wider sample
    float far1 = sceneD(ch, p + n * 0.05f);
    float ao = clampf(1.0f - 9.0f * occ, 0.0f, 1.0f) * (0.75f + 0.25f * clampf(far1 / 0.05f, 0, 1));
    M.ao[vi] = ao;
    // skin weights: distance of p to each bone's own body primitives
    std::vector<float> db(NB, 1e9f);
    for (const Prim& pr : ch.prims) {
      if (!pr.bodyPart || pr.op != OP_UNION) continue;
      float lb = len(p - pr.bc) - pr.br;
      if (lb > db[pr.bone]) continue;
      db[pr.bone] = std::min(db[pr.bone], primValue(ch, pr, p));
    }
    int best = 0; for (int b = 1; b < NB; b++) if (db[b] < db[best]) best = b;
    std::vector<std::pair<float, int>> cand;
    for (int b = 0; b < NB; b++) {
      if (db[b] > 1e8f || chainDist[best][b] > 2) continue;
      float w = std::exp(-(db[b] - db[best]) / weightSigma);
      if (w > 0.01f) cand.push_back({w, b});
    }
    std::sort(cand.begin(), cand.end(), [](auto& a, auto& b) { return a.first > b.first; });
    std::array<uint16_t, 4> ii{0, 0, 0, 0}; std::array<float, 4> ww{0, 0, 0, 0}; float sum = 0;
    for (int q = 0; q < 4 && q < (int)cand.size(); q++) { ii[q] = (uint16_t)cand[q].second; ww[q] = cand[q].first; sum += ww[q]; }
    for (auto& w : ww) w /= sum;
    M.si[vi] = ii; M.sw[vi] = ww;
  });
  (void)S;
  // skirt override: hips plus a share of the nearer thigh, growing toward the hem
  int hips = ch.boneIndex("hips"), tL = ch.boneIndex("thighL"), tR = ch.boneIndex("thighR");
  if (hips >= 0 && tL >= 0) {
    float waistY = ch.bones[hips].pos.y, kneeY = ch.bones[ch.boneIndex("shinL")].pos.y;
    for (size_t v = 0; v < NV; v++) if (skirtV[v]) {
      V3 p = M.pos[v];
      float fall = smooth01((waistY - p.y) / (waistY - kneeY)) * 0.62f;
      float side = clampf(p.x / 0.09f, -1, 1);
      float wl = std::max(0.f, side) * fall, wr = std::max(0.f, -side) * fall;
      float c = (1 - std::fabs(side)) * fall * 0.5f; wl += c; wr += c;
      M.si[v] = {(uint16_t)hips, (uint16_t)tL, (uint16_t)tR, 0};
      M.sw[v] = {1 - wl - wr, wl, wr, 0};
    }
  }
  // orient every triangle against the SDF normal and split by material
  size_t NT = M.idx.size() / 3;
  std::vector<std::vector<uint32_t>> byMat(M_COUNT);
  for (size_t t = 0; t < NT; t++) {
    uint32_t a = M.idx[t * 3], b = M.idx[t * 3 + 1], c = M.idx[t * 3 + 2];
    V3 fn = cross(M.pos[b] - M.pos[a], M.pos[c] - M.pos[a]);
    V3 vn = M.nrm[a] + M.nrm[b] + M.nrm[c];
    if (dot(fn, vn) < 0) std::swap(b, c);
    int ma = M.vmat[a], mb = M.vmat[b], mc = M.vmat[c];
    int m = (mb == mc) ? mb : ma;
    byMat[m].insert(byMat[m].end(), {a, b, c});
  }
  M.idx.clear();
  for (int m = 0; m < M_COUNT; m++) if (!byMat[m].empty()) {
    M.groups.push_back({m, (int)M.idx.size(), (int)byMat[m].size()});
    M.idx.insert(M.idx.end(), byMat[m].begin(), byMat[m].end());
  }
  fprintf(stderr, "[%s] triangles %zu\n", ch.name.c_str(), M.idx.size() / 3);
  return M;
}

inline void writeMesh(const Character& ch, const MeshOut& M, const std::string& base) {
  FILE* f = fopen((base + ".bin").c_str(), "wb");
  size_t NV = M.pos.size();
  for (auto& p : M.pos) fwrite(&p, 4, 3, f);
  for (auto& n : M.nrm) fwrite(&n, 4, 3, f);
  for (auto& s : M.si) fwrite(s.data(), 2, 4, f);
  for (auto& w : M.sw) fwrite(w.data(), 4, 4, f);
  fwrite(M.ao.data(), 4, NV, f);
  fwrite(M.idx.data(), 4, M.idx.size(), f);
  fclose(f);
  FILE* j = fopen((base + ".json").c_str(), "wb");
  fprintf(j, "{\"name\":\"%s\",\"vertexCount\":%zu,\"indexCount\":%zu,\n\"bones\":[", ch.name.c_str(), NV, M.idx.size());
  for (size_t b = 0; b < ch.bones.size(); b++)
    fprintf(j, "%s{\"name\":\"%s\",\"parent\":%d,\"pos\":[%.5f,%.5f,%.5f]}", b ? "," : "", ch.bones[b].name.c_str(), ch.bones[b].parent, ch.bones[b].pos.x, ch.bones[b].pos.y, ch.bones[b].pos.z);
  fprintf(j, "],\n\"groups\":[");
  for (size_t g = 0; g < M.groups.size(); g++) fprintf(j, "%s[%d,%d,%d]", g ? "," : "", M.groups[g][0], M.groups[g][1], M.groups[g][2]);
  fprintf(j, "],\n\"eyeL\":[%.5f,%.5f,%.5f],\"eyeR\":[%.5f,%.5f,%.5f],\"eyeRadius\":%.5f,\n\"bmin\":[%.4f,%.4f,%.4f],\"bmax\":[%.4f,%.4f,%.4f]}\n",
          ch.eyeL.x, ch.eyeL.y, ch.eyeL.z, ch.eyeR.x, ch.eyeR.y, ch.eyeR.z, ch.eyeR_, ch.bmin.x, ch.bmin.y, ch.bmin.z, ch.bmax.x, ch.bmax.y, ch.bmax.z);
  fclose(j);
}
