// Multi-layer watertight Surface-Nets mesher with tangential Laplacian relaxation,
// exact per-layer SDF projection & gradient normals (ZERO material sawtooth edges!),
// full-character multi-layer Ambient Occlusion, and anatomical chain-constrained skin weights.
#pragma once
#include "sdf.hpp"
#include <thread>
#include <vector>
#include <array>
#include <cstdio>
#include <cstdint>
#include <string>

template <class F> void parallelFor(int n, F f) {
  int T = std::max(1u, std::thread::hardware_concurrency());
  if (n <= 0) return;
  T = std::min(T, n);
  std::vector<std::thread> th;
  th.reserve(T);
  for (int t = 0; t < T; t++) th.emplace_back([&, t, T, n] { for (int i = t; i < n; i += T) f(i); });
  for (auto& x : th) x.join();
}

inline void computeBounds(Character& ch) {
  for (auto& p : ch.prims) {
    switch (p.type) {
      case P_SPHERE: p.bc = p.a; p.br = p.r1 + p.shellThick * 2.f; break;
      case P_ROUNDCONE: p.bc = (p.a + p.b) * 0.5f; p.br = len(p.b - p.a) * 0.5f + std::max(p.r1, p.r2) + p.shellThick * 2.f; break;
      case P_ELLIPSOID: p.bc = p.c; p.br = std::max(p.s.x, std::max(p.s.y, p.s.z)) + p.shellThick * 2.f; break;
      case P_ROUNDBOX: p.bc = p.c; p.br = len(p.s) + p.round + p.shellThick * 2.f; break;
      case P_TORUS: p.bc = p.c; p.br = p.r1 + p.r2 + p.shellThick * 2.f; break;
      case P_CAPCONE: {
        float msc = std::max(1.f, std::max(p.s.x, p.s.z));
        p.bc = p.c;
        p.br = std::sqrt(p.s.y * p.s.y + std::max(p.r1, p.r2) * std::max(p.r1, p.r2)) * msc + p.shellThick * 2.f;
      } break;
      default: break;
    }
  }
  for (auto& p : ch.prims) if (p.type == P_GROUP) {
    V3 lo(1e9f, 1e9f, 1e9f), hi(-1e9f, -1e9f, -1e9f);
    for (int gi : p.group) {
      const auto& q = ch.prims[gi];
      lo = {std::min(lo.x, q.bc.x - q.br), std::min(lo.y, q.bc.y - q.br), std::min(lo.z, q.bc.z - q.br)};
      hi = {std::max(hi.x, q.bc.x + q.br), std::max(hi.y, q.bc.y + q.br), std::max(hi.z, q.bc.z + q.br)};
    }
    p.bc = (lo + hi) * 0.5f;
    p.br = len(hi - lo) * 0.5f + p.inflate + p.gk + p.shellThick * 2.f;
  }
  V3 lo(1e9f, 1e9f, 1e9f), hi(-1e9f, -1e9f, -1e9f);
  for (const auto& p : ch.prims) if (p.op != OP_SUB) {
    lo = {std::min(lo.x, p.bc.x - p.br), std::min(lo.y, p.bc.y - p.br), std::min(lo.z, p.bc.z - p.br)};
    hi = {std::max(hi.x, p.bc.x + p.br), std::max(hi.y, p.bc.y + p.br), std::max(hi.z, p.bc.z + p.br)};
  }
  ch.bmin = lo;
  ch.bmax = hi;
}

// Evaluate SDF of a single material layer
inline float layerD(const Character& ch, const std::vector<int>& layerPrims, V3 p, bool* outSkirt = nullptr) {
  float d = 1e9f;
  bool sk = false;
  for (int idx : layerPrims) {
    const Prim& pr = ch.prims[idx];
    float lb = len(p - pr.bc) - pr.br - pr.noiseAmp * 2.f;
    if (pr.op == OP_UNION) {
      if (lb > d + pr.k) continue;
      float v = primValue(ch, pr, p);
      if (v < d) sk = pr.skirt;
      d = smin(d, v, pr.k);
    } else {
      if (lb > pr.k - d) continue;
      float v = primValue(ch, pr, p);
      d = smax(d, -v, pr.k);
    }
  }
  if (outSkirt) *outSkirt = sk;
  return d;
}

inline V3 layerGrad(const Character& ch, const std::vector<int>& layerPrims, V3 p, float e) {
  return V3(
    layerD(ch, layerPrims, p + V3(e, 0, 0)) - layerD(ch, layerPrims, p - V3(e, 0, 0)),
    layerD(ch, layerPrims, p + V3(0, e, 0)) - layerD(ch, layerPrims, p - V3(0, e, 0)),
    layerD(ch, layerPrims, p + V3(0, 0, e)) - layerD(ch, layerPrims, p - V3(0, 0, e))
  ) / (2.f * e);
}

// Evaluate full-character SDF across all layers (used for multi-layer contact Ambient Occlusion)
inline float fullSceneD(const Character& ch, const std::array<std::vector<int>, M_COUNT>& byLayer, V3 p) {
  float best = 1e9f;
  for (int L = 0; L < M_COUNT; L++) {
    if (byLayer[L].empty()) continue;
    best = std::min(best, layerD(ch, byLayer[L], p));
  }
  return best;
}

struct MeshOut {
  std::vector<V3> pos, nrm;
  std::vector<std::array<uint16_t, 4>> si;
  std::vector<std::array<float, 4>> sw;
  std::vector<float> ao;
  std::vector<uint32_t> idx;
  std::vector<std::array<int, 3>> groups; // mat, start, count
};

inline MeshOut meshCharacter(Character& ch, float baseH, float weightSigma) {
  computeBounds(ch);
  std::array<std::vector<int>, M_COUNT> byLayer;
  for (size_t i = 0; i < ch.prims.size(); i++) {
    int L = clampf((float)ch.prims[i].layer, 0.f, (float)(M_COUNT - 1));
    byLayer[L].push_back((int)i);
  }

  int NB = (int)ch.bones.size();
  std::vector<std::vector<int>> chainDist(NB, std::vector<int>(NB, 99));
  for (int b = 0; b < NB; b++) {
    int d = 0;
    for (int a = b; a >= 0; a = ch.bones[a].parent, d++) {
      chainDist[b][a] = std::min(chainDist[b][a], d);
      chainDist[a][b] = std::min(chainDist[a][b], d);
    }
  }

  MeshOut M;
  int hips = ch.boneIndex("hips"), tL = ch.boneIndex("thighL"), tR = ch.boneIndex("thighR"), shL = ch.boneIndex("shinL");

  for (int L = 0; L < M_COUNT; L++) {
    const auto& lprims = byLayer[L];
    if (lprims.empty()) continue;
    bool hasUnion = false;
    V3 lmin(1e9f, 1e9f, 1e9f), lmax(-1e9f, -1e9f, -1e9f);
    for (int idx : lprims) {
      const Prim& pr = ch.prims[idx];
      if (pr.op != OP_UNION) continue;
      hasUnion = true;
      lmin = {std::min(lmin.x, pr.bc.x - pr.br), std::min(lmin.y, pr.bc.y - pr.br), std::min(lmin.z, pr.bc.z - pr.br)};
      lmax = {std::max(lmax.x, pr.bc.x + pr.br), std::max(lmax.y, pr.bc.y + pr.br), std::max(lmax.z, pr.bc.z + pr.br)};
    }
    if (!hasUnion) continue;

    // Fine resolution for lips, hair, and accent details (collars/turbans)
    float h = (L == M_LIPS) ? baseH * 0.55f : (L == M_HAIR || L == M_ACCENT || L == M_EXTRA) ? baseH * 0.82f : baseH;
    V3 lo = lmin - V3(3 * h, 3 * h, 3 * h), hi = lmax + V3(3 * h, 3 * h, 3 * h);
    int nx = (int)((hi.x - lo.x) / h) + 2;
    int ny = (int)((hi.y - lo.y) / h) + 2;
    int nz = (int)((hi.z - lo.z) / h) + 2;

    std::vector<float> F((size_t)nx * ny * nz);
    auto I = [&](int i, int j, int k) { return ((size_t)k * ny + j) * nx + i; };

    const int C = 4;
    int cx = nx / C + 2, cy = ny / C + 2, cz = nz / C + 2;
    std::vector<float> G((size_t)cx * cy * cz);
    parallelFor(cz, [&](int k) {
      for (int j = 0; j < cy; j++)
        for (int i = 0; i < cx; i++)
          G[((size_t)k * cy + j) * cx + i] = layerD(ch, lprims, lo + V3(i * C * h, j * C * h, k * C * h));
    });
    float band = C * h * 1.85f;
    parallelFor(nz, [&](int k) {
      for (int j = 0; j < ny; j++) {
        for (int i = 0; i < nx; i++) {
          int ci = i / C, cj = j / C, ck = k / C;
          float g1 = G[((size_t)ck * cy + cj) * cx + ci];
          float g2 = G[((size_t)std::min(ck + 1, cz - 1) * cy + std::min(cj + 1, cy - 1)) * cx + std::min(ci + 1, cx - 1)];
          if (std::fabs(g1) > band && std::fabs(g2) > band && (g1 > 0) == (g2 > 0)) {
            F[I(i, j, k)] = g1;
          } else {
            F[I(i, j, k)] = layerD(ch, lprims, lo + V3(i * h, j * h, k * h));
          }
        }
      }
    });

    std::vector<V3> lpos;
    std::vector<uint32_t> lidx;
    std::vector<int> cellV((size_t)nx * ny * nz, -1);
    const int E[12][2] = {{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};

    for (int k = 0; k < nz - 1; k++) {
      for (int j = 0; j < ny - 1; j++) {
        for (int i = 0; i < nx - 1; i++) {
          float v[8]; int mask = 0;
          for (int c = 0; c < 8; c++) {
            v[c] = F[I(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
            if (v[c] < 0) mask |= 1 << c;
          }
          if (mask == 0 || mask == 255) continue;
          V3 acc; int cnt = 0;
          for (auto& e : E) {
            float a = v[e[0]], b = v[e[1]];
            if ((a < 0) == (b < 0)) continue;
            float t = a / (a - b);
            V3 pa((float)(e[0] & 1), (float)((e[0] >> 1) & 1), (float)((e[0] >> 2) & 1));
            V3 pb((float)(e[1] & 1), (float)((e[1] >> 1) & 1), (float)((e[1] >> 2) & 1));
            acc += lerp(pa, pb, t);
            cnt++;
          }
          acc = acc / (float)cnt;
          cellV[I(i, j, k)] = (int)lpos.size();
          lpos.push_back(lo + V3((i + acc.x) * h, (j + acc.y) * h, (k + acc.z) * h));
        }
      }
    }
    if (lpos.empty()) continue;

    auto quad = [&](int a, int b, int c, int d, bool flip) {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) std::swap(b, d);
      lidx.insert(lidx.end(), {(uint32_t)a, (uint32_t)b, (uint32_t)c, (uint32_t)a, (uint32_t)c, (uint32_t)d});
    };
    for (int k = 1; k < nz - 1; k++) {
      for (int j = 1; j < ny - 1; j++) {
        for (int i = 1; i < nx - 1; i++) {
          bool in0 = F[I(i, j, k)] < 0;
          if (in0 != (F[I(i + 1, j, k)] < 0))
            quad(cellV[I(i, j - 1, k - 1)], cellV[I(i, j, k - 1)], cellV[I(i, j, k)], cellV[I(i, j - 1, k)], !in0);
          if (in0 != (F[I(i, j + 1, k)] < 0))
            quad(cellV[I(i - 1, j, k - 1)], cellV[I(i - 1, j, k)], cellV[I(i, j, k)], cellV[I(i, j, k - 1)], !in0);
          if (in0 != (F[I(i, j, k + 1)] < 0))
            quad(cellV[I(i - 1, j - 1, k)], cellV[I(i, j - 1, k)], cellV[I(i, j, k)], cellV[I(i - 1, j, k)], !in0);
        }
      }
    }
    if (lidx.empty()) continue;
    std::vector<float>().swap(F);
    std::vector<int>().swap(cellV);

    size_t NV = lpos.size();
    // Build vertex adjacency for tangential Laplacian relaxation
    std::vector<std::vector<uint32_t>> adj(NV);
    for (size_t t = 0; t < lidx.size(); t += 3) {
      uint32_t a = lidx[t], b = lidx[t + 1], c = lidx[t + 2];
      adj[a].push_back(b); adj[a].push_back(c);
      adj[b].push_back(a); adj[b].push_back(c);
      adj[c].push_back(a); adj[c].push_back(b);
    }

    auto projectPass = [&]() {
      parallelFor((int)NV, [&](int vi) {
        V3 p = lpos[vi];
        for (int it = 0; it < 3; it++) {
          float d = layerD(ch, lprims, p);
          V3 g = layerGrad(ch, lprims, p, h * 0.25f);
          float gl = dot(g, g);
          if (gl < 1e-8f) break;
          V3 step = g * (d / gl);
          if (len(step) > h * 0.9f) step = norm(step) * (h * 0.9f);
          p -= step;
        }
        lpos[vi] = p;
      });
    };

    projectPass();
    // 2 tangential smoothing + re-projection passes remove grid stair-stepping while preserving sharp creases
    std::vector<V3> tmpPos(NV);
    for (int pass = 0; pass < 2; pass++) {
      parallelFor((int)NV, [&](int vi) {
        const auto& nb = adj[vi];
        if (nb.empty()) { tmpPos[vi] = lpos[vi]; return; }
        V3 avg;
        for (uint32_t u : nb) avg += lpos[u];
        avg = avg / (float)nb.size();
        V3 n = norm(layerGrad(ch, lprims, lpos[vi], h * 0.45f));
        V3 delta = avg - lpos[vi];
        V3 tang = delta - n * dot(delta, n);
        tmpPos[vi] = lpos[vi] + tang * 0.45f;
      });
      lpos.swap(tmpPos);
      projectPass();
    }

    std::vector<V3> lnrm(NV);
    std::vector<float> lao(NV);
    std::vector<std::array<uint16_t, 4>> lsi(NV);
    std::vector<std::array<float, 4>> lsw(NV);

    parallelFor((int)NV, [&](int vi) {
      V3 p = lpos[vi];
      V3 n = norm(layerGrad(ch, lprims, p, h * 0.45f));
      lnrm[vi] = n;
      bool isSkirt = false;
      layerD(ch, lprims, p, &isSkirt);

      // Multi-layer Ambient Occlusion sampled against the full assembled character
      float occ = 0.f, sca = 1.f;
      for (int s = 1; s <= 5; s++) {
        float hh = 0.0065f * s;
        float dd = fullSceneD(ch, byLayer, p + n * hh);
        occ += std::max(0.f, hh - dd) * sca;
        sca *= 0.72f;
      }
      float farD = fullSceneD(ch, byLayer, p + n * 0.055f);
      lao[vi] = clampf(1.f - 7.5f * occ, 0.15f, 1.f) * (0.78f + 0.22f * clampf(farD / 0.055f, 0.f, 1.f));

      // Skin weights: distance to body primitives along valid ancestor/descendant chains
      if (isSkirt && hips >= 0 && tL >= 0 && shL >= 0) {
        float waistY = ch.bones[hips].pos.y, kneeY = ch.bones[shL].pos.y;
        float fall = smooth01((waistY - p.y) / std::max(0.05f, waistY - kneeY)) * 0.64f;
        float side = clampf(p.x / 0.095f, -1.f, 1.f);
        float wl = std::max(0.f, side) * fall, wr = std::max(0.f, -side) * fall;
        float c = (1.f - std::fabs(side)) * fall * 0.5f;
        wl += c; wr += c;
        lsi[vi] = {(uint16_t)hips, (uint16_t)tL, (uint16_t)tR, 0};
        lsw[vi] = {1.f - wl - wr, wl, wr, 0.f};
      } else {
        std::vector<float> db(NB, 1e9f);
        for (const Prim& pr : ch.prims) {
          if (!pr.bodyPart || pr.op != OP_UNION) continue;
          float lb = len(p - pr.bc) - pr.br;
          if (lb > db[pr.bone]) continue;
          db[pr.bone] = std::min(db[pr.bone], primRaw(ch, pr, p));
        }
        int best = 0;
        for (int b = 1; b < NB; b++) if (db[b] < db[best]) best = b;
        std::vector<std::pair<float, int>> cand;
        for (int b = 0; b < NB; b++) {
          if (db[b] > 1e8f || chainDist[best][b] > 2) continue;
          float w = std::exp(-(db[b] - db[best]) / weightSigma);
          if (w > 0.01f) cand.push_back({w, b});
        }
        std::sort(cand.begin(), cand.end(), [](const auto& a, const auto& b) { return a.first > b.first; });
        std::array<uint16_t, 4> ii{0, 0, 0, 0};
        std::array<float, 4> ww{0, 0, 0, 0};
        float sum = 0.f;
        for (int q = 0; q < 4 && q < (int)cand.size(); q++) {
          ii[q] = (uint16_t)cand[q].second;
          ww[q] = cand[q].first;
          sum += ww[q];
        }
        if (sum > 0.f) for (auto& w : ww) w /= sum; else ww[0] = 1.f;
        lsi[vi] = ii;
        lsw[vi] = ww;
      }
    });

    // Orient triangles consistently with SDF normals and append to combined multi-group mesh
    uint32_t vBase = (uint32_t)M.pos.size();
    int iStart = (int)M.idx.size();
    for (size_t t = 0; t < lidx.size(); t += 3) {
      uint32_t a = lidx[t], b = lidx[t + 1], c = lidx[t + 2];
      V3 fn = cross(lpos[b] - lpos[a], lpos[c] - lpos[a]);
      V3 vn = lnrm[a] + lnrm[b] + lnrm[c];
      if (dot(fn, vn) < 0.f) std::swap(b, c);
      M.idx.push_back(vBase + a);
      M.idx.push_back(vBase + b);
      M.idx.push_back(vBase + c);
    }
    int iCount = (int)M.idx.size() - iStart;
    if (iCount > 0) {
      M.groups.push_back({L, iStart, iCount});
      M.pos.insert(M.pos.end(), lpos.begin(), lpos.end());
      M.nrm.insert(M.nrm.end(), lnrm.begin(), lnrm.end());
      M.si.insert(M.si.end(), lsi.begin(), lsi.end());
      M.sw.insert(M.sw.end(), lsw.begin(), lsw.end());
      M.ao.insert(M.ao.end(), lao.begin(), lao.end());
    }
  }
  fprintf(stderr, "[%s] multi-layer mesh: %zu verts, %zu tris across %zu clean material sub-meshes\n",
          ch.name.c_str(), M.pos.size(), M.idx.size() / 3, M.groups.size());
  return M;
}

inline void writeMesh(const Character& ch, const MeshOut& M, const std::string& base) {
  FILE* f = fopen((base + ".bin").c_str(), "wb");
  size_t NV = M.pos.size();
  for (const auto& p : M.pos) fwrite(&p, 4, 3, f);
  for (const auto& n : M.nrm) fwrite(&n, 4, 3, f);
  for (const auto& s : M.si) fwrite(s.data(), 2, 4, f);
  for (const auto& w : M.sw) fwrite(w.data(), 4, 4, f);
  fwrite(M.ao.data(), 4, NV, f);
  fwrite(M.idx.data(), 4, M.idx.size(), f);
  fclose(f);

  FILE* j = fopen((base + ".json").c_str(), "wb");
  fprintf(j, "{\"name\":\"%s\",\"vertexCount\":%zu,\"indexCount\":%zu,\n\"bones\":[", ch.name.c_str(), NV, M.idx.size());
  for (size_t b = 0; b < ch.bones.size(); b++) {
    fprintf(j, "%s{\"name\":\"%s\",\"parent\":%d,\"pos\":[%.5f,%.5f,%.5f]}",
            b ? "," : "", ch.bones[b].name.c_str(), ch.bones[b].parent,
            ch.bones[b].pos.x, ch.bones[b].pos.y, ch.bones[b].pos.z);
  }
  fprintf(j, "],\n\"groups\":[");
  for (size_t g = 0; g < M.groups.size(); g++) {
    fprintf(j, "%s[%d,%d,%d]", g ? "," : "", M.groups[g][0], M.groups[g][1], M.groups[g][2]);
  }
  fprintf(j, "],\n\"eyeL\":[%.5f,%.5f,%.5f],\"eyeR\":[%.5f,%.5f,%.5f],\"eyeRadius\":%.5f,\n\"bmin\":[%.4f,%.4f,%.4f],\"bmax\":[%.4f,%.4f,%.4f]}\n",
          ch.eyeL.x, ch.eyeL.y, ch.eyeL.z, ch.eyeR.x, ch.eyeR.y, ch.eyeR.z, ch.eyeR_,
          ch.bmin.x, ch.bmin.y, ch.bmin.z, ch.bmax.x, ch.bmax.y, ch.bmax.z);
  fclose(j);
}
