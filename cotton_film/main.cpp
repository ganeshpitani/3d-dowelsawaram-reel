// Master C++20 3D Film Renderer for "Cotton Dora - Dowleswaram Anicut"
// Style #159 ("Awnings after rain") — 24 fps, 2,111 frames (87.958s)
// Supports:
//   --preview FRAME WIDTH HEIGHT OUT.ppm   (renders one diagnostic frame to PPM)
//   --batch   FIRST COUNT WIDTH HEIGHT OUT.rgb THREADS  (multi-threaded raw RGB24 dump)
//   --stdout  FIRST COUNT WIDTH HEIGHT THREADS          (multi-threaded raw RGB24 to binary stdout)
#include "shots_a.hpp"
#include "shots_b.hpp"
#include <thread>
#include <atomic>
#include <string>
#include <cstdio>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif

// Exact frame boundaries matching the 87.950s Telugu voiceover @ 24 fps!
struct ShotDef {
    int start, end;
    const char* name;
    void (*fn)(Stage&, float);
};

static const ShotDef TIMELINE[] = {
    {   0,  244, "01_pooja",         shots::shot01_pooja        }, // 0.00 - 10.17s
    { 244,  443, "02_famine",        shots::shot02_famine       }, // 10.17 - 18.46s
    { 443,  633, "03_wasted_river",  shots::shot03_wasted_river }, // 18.46 - 26.38s
    { 633,  764, "04_cotton_survey", shots::shot04_cotton_survey}, // 26.38 - 31.83s
    { 764,  898, "05_sand_problem",  shots::shot05_sand_problem }, // 31.83 - 37.42s
    { 898, 1098, "06_kallanai",      shots::shot06_kallanai     }, // 37.42 - 45.75s
    {1098, 1282, "07_construction",  shots::shot07_construction }, // 45.75 - 53.42s
    {1282, 1386, "08_opposition",    shots::shot08_opposition   }, // 53.42 - 57.75s
    {1386, 1528, "09_anicut_open",   shots::shot09_anicut_open  }, // 57.75 - 63.67s
    {1528, 1793, "10_rice_bowl",     shots::shot10_rice_bowl    }, // 63.67 - 74.71s
    {1793, 1992, "11_museum_dora",   shots::shot11_museum_dora  }, // 74.71 - 83.00s
    {1992, 2111, "12_final_meal",    shots::shot12_final_meal   }, // 83.00 - 87.96s
};
static constexpr int TOTAL_FRAMES = 2111;

static void renderFrame(int globalFrame, int w, int h, uint8_t* outRGB) {
    globalFrame = clamp(globalFrame, 0, TOTAL_FRAMES - 1);
    for (const auto& sh : TIMELINE) {
        if (globalFrame >= sh.start && globalFrame < sh.end) {
            Stage s(w, h, 2, float(globalFrame), 'd');
            sh.fn(s, float(globalFrame - sh.start));
            s.toRGB(outRGB);
            return;
        }
    }
}

static bool writePPM(const char* path, int w, int h, const uint8_t* rgb) {
    FILE* fp = std::fopen(path, "wb");
    if (!fp) return false;
    std::fprintf(fp, "P6\n%d %d\n255\n", w, h);
    bool ok = std::fwrite(rgb, 1, size_t(w) * h * 3, fp) == size_t(w) * h * 3;
    std::fclose(fp);
    return ok;
}

int main(int argc, char** argv) {
    if (argc < 2) {
        std::fprintf(stderr, "Usage:\n"
            "  render --preview FRAME W H OUT.ppm\n"
            "  render --keyframes W H OUT_DIR THREADS\n"
            "  render --stdout FIRST COUNT W H THREADS\n");
        return 2;
    }
    std::string mode = argv[1];
    if (mode == "--preview" && argc == 6) {
        int f = std::stoi(argv[2]), w = std::stoi(argv[3]), h = std::stoi(argv[4]);
        vector<uint8_t> rgb(size_t(w) * h * 3);
        renderFrame(f, w, h, rgb.data());
        if (!writePPM(argv[5], w, h, rgb.data())) return 1;
        return 0;
    }
    if (mode == "--keyframes" && argc == 6) {
        // Render 16 diagnostic frames spanning all 12 shots in parallel!
        int w = std::stoi(argv[2]), h = std::stoi(argv[3]);
        std::string outDir = argv[4];
        int nThreads = max(1, std::stoi(argv[5]));
        const int keys[] = {
            40, 145,         // Shot 01: wide courtyard + Devudi pakkane portrait reveal
            340,             // Shot 02: Dokkala Karuvu sand slipping & mother
            520, 605,        // Shot 03: Godavari rushing + dry trough
            680, 745,        // Shot 04: Cotton on horseback + surveying with spyglass
            865,             // Shot 05: Sand scour + sinking test stone
            990, 1075,       // Shot 06: Kallanai cascade + Cotton & Tamil mason
            1210,            // Shot 07: Dowleswaram masonry construction & labourers
            1355,            // Shot 08: Officers vs Cotton under striped awning
            1475,            // Shot 09: 1852 Anicut sluice gates rushing Style-159 water!
            1620, 1745,      // Shot 10: Sprouting green fields + Rice Bowl harvest
            1860, 1955,      // Shot 11: Cotton Museum tools/model + Cotton Dora bronze statue
            2055             // Shot 12: Steaming annam rice + hand + Cotton portrait
        };
        int nKeys = int(sizeof(keys) / sizeof(keys[0]));
        std::atomic<int> nextIdx{0};
        vector<std::thread> pool;
        for (int t = 0; t < min(nThreads, nKeys); t++) {
            pool.emplace_back([&]() {
                vector<uint8_t> rgb(size_t(w) * h * 3);
                while (true) {
                    int idx = nextIdx.fetch_add(1);
                    if (idx >= nKeys) break;
                    int fr = keys[idx];
                    renderFrame(fr, w, h, rgb.data());
                    char path[512];
                    std::snprintf(path, sizeof(path), "%s/key_%02d_f%04d.ppm", outDir.c_str(), idx + 1, fr);
                    writePPM(path, w, h, rgb.data());
                    std::fprintf(stderr, "Rendered keyframe %02d/%02d (frame %d)\n", idx + 1, nKeys, fr);
                }
            });
        }
        for (auto& th : pool) th.join();
        return 0;
    }
    if (mode == "--stdout" && argc == 7) {
#ifdef _WIN32
        _setmode(_fileno(stdout), _O_BINARY);
#endif
        int first = std::stoi(argv[2]), count = std::stoi(argv[3]);
        int w = std::stoi(argv[4]), h = std::stoi(argv[5]);
        int nThreads = max(1, std::stoi(argv[6]));
        size_t frameBytes = size_t(w) * h * 3;
        // Render in parallel chunks of nThreads*2 frames so RAM stays tiny (~50MB) and stdout stays strictly ordered!
        int chunkSize = nThreads * 2;
        vector<vector<uint8_t>> bufs(chunkSize, vector<uint8_t>(frameBytes));
        for (int base = 0; base < count; base += chunkSize) {
            int curN = min(chunkSize, count - base);
            std::atomic<int> nextLocal{0};
            vector<std::thread> pool;
            for (int t = 0; t < min(nThreads, curN); t++) {
                pool.emplace_back([&]() {
                    while (true) {
                        int k = nextLocal.fetch_add(1);
                        if (k >= curN) break;
                        renderFrame(first + base + k, w, h, bufs[k].data());
                    }
                });
            }
            for (auto& th : pool) th.join();
            for (int k = 0; k < curN; k++) {
                if (std::fwrite(bufs[k].data(), 1, frameBytes, stdout) != frameBytes) return 1;
            }
            int done = base + curN;
            if (done % 48 == 0 || done == count) {
                std::fprintf(stderr, "Rendered %d / %d frames (global %d)\n", done, count, first + done - 1);
                std::fflush(stderr);
            }
        }
        return std::fflush(stdout) != 0;
    }
    return 2;
}
