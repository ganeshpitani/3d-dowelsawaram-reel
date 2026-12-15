// Character + animation generator.
// usage: gen <outdir> [only-name]
#include "body.hpp"
#include "mesh.hpp"
#include "anim.hpp"
#include <chrono>

int main(int argc, char** argv) {
  std::string out = argc > 1 ? argv[1] : "assets";
  std::string only = argc > 2 ? argv[2] : "";
  auto t0 = std::chrono::steady_clock::now();
  struct Spec { Params p; float h; bool lo; };
  std::vector<Spec> specs;
  auto mk = [&](const char* name, float height, Outfit o, HairStyle hs, float build, bool female = false) {
    Params p; p.name = name; p.height = height; p.outfit = o; p.hair = hs; p.build = build; p.female = female; return p; };
  Params cotton = mk("cotton", 1.80f, O_COTTON, H_RECEDING, 1.0f); cotton.whiskers = true; cotton.shoulders = 1.03f;
  Params woman = mk("woman", 1.58f, O_SAREE, H_BUN, 0.95f, true); woman.hips = 1.06f; woman.shoulders = 0.92f;
  Params farmer = mk("farmer", 1.68f, O_FARMER, H_TURBAN, 0.95f); farmer.moustache = true;
  Params officer = mk("officer", 1.77f, O_OFFICER, H_SHORT, 1.06f); officer.belly = 0.6f; officer.whiskers = true;
  Params worker = mk("worker", 1.66f, O_WORKER, H_HEADCLOTH, 0.92f); worker.moustache = true;
  Params famine = mk("famine", 1.66f, O_FAMINE, H_SHORT, 0.8f);
  Params child = mk("child", 1.18f, O_CHILD, H_CHILD, 0.92f); child.headScale = 1.22f;
  for (auto& p : {cotton, woman, farmer, officer, child}) specs.push_back({p, 0.0032f, false});
  for (auto& p : {worker, famine, farmer, woman}) specs.push_back({p, 0.0032f, false});
  for (auto& p : {worker, famine, farmer, woman}) specs.push_back({p, 0.0075f, true});
  for (auto& s : specs) {
    std::string nm = s.p.name + (s.lo ? "_lo" : "");
    if (!only.empty() && only != nm && only != "anim") continue;
    if (only == "anim") break;
    Builder b; Character ch = b.build(s.p);
    ch.name = nm;
    MeshOut M = meshCharacter(ch, s.h * (s.p.height / 1.75f), 0.011f * (s.p.height / 1.75f));
    writeMesh(ch, M, out + "/" + nm);
    auto t1 = std::chrono::steady_clock::now();
    fprintf(stderr, "[%s] done at %.1fs\n", nm.c_str(), std::chrono::duration<double>(t1 - t0).count());
  }
  if (only.empty() || only == "horse") {
    Character h = buildHorse();
    MeshOut M = meshCharacter(h, 0.0055f, 0.03f);
    writeMesh(h, M, out + "/horse");
  }
  if (only.empty() || only == "anim") {
    Builder b; Params base; base.name = "base"; Character ch = b.build(base);
    Rig R; R.init(ch.bones);
    writeClips(R, humanClips(R), out + "/clips_human.json");
    Character h = buildHorse(); Rig RH; RH.init(h.bones);
    writeClips(RH, horseClips(RH), out + "/clips_horse.json");
    fprintf(stderr, "clips written\n");
  }
  return 0;
}
