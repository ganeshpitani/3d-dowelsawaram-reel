// Frame-Accurate Ambient SFX & Score Bed Synthesizer for "Cotton Dora - Dowleswaram Anicut"
// Outputs 48 kHz 16-bit Stereo WAV synced to the exact 24 fps / 2,111-frame master clock (87.958s)
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
#include <algorithm>

static constexpr int SR = 48000;
static constexpr double DURATION = 2111.0 / 24.0; // 87.958333s exact
static constexpr int NSAMPLES = int(DURATION * SR + 0.5);
static constexpr double PI = 3.14159265358979323846;

static inline double clampd(double x, double a, double b) { return std::max(a, std::min(b, x)); }
static inline double smooth(double a, double b, double x) {
    double t = clampd((x - a) / (b - a), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
}
static inline double win(double a, double b, double c, double d, double t) {
    return smooth(a, b, t) * (1.0 - smooth(c, d, t));
}

struct Rng {
    uint32_t s = 0x13579bdfu;
    double next() {
        s ^= s << 13; s ^= s >> 17; s ^= s << 5;
        return (double(s) / 4294967296.0) * 2.0 - 1.0;
    }
};

struct OnePoleLP {
    double z = 0;
    double step(double x, double fc) {
        double a = 1.0 - std::exp(-2.0 * PI * fc / SR);
        z += a * (x - z);
        return z;
    }
};

struct BiquadBP {
    double x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    double step(double x, double fc, double q) {
        double w0 = 2.0 * PI * clampd(fc, 30.0, 14000.0) / SR;
        double alpha = std::sin(w0) / (2.0 * std::max(0.25, q));
        double cw = std::cos(w0);
        double a0 = 1.0 + alpha;
        double b0 = alpha / a0, b2 = -alpha / a0;
        double a1 = (-2.0 * cw) / a0, a2 = (1.0 - alpha) / a0;
        double y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = y;
        return y;
    }
};

static double templeBell(double t, double t0, double f0 = 587.33) {
    double dt = t - t0;
    if (dt < 0 || dt > 5.5) return 0.0;
    double env = (1.0 - std::exp(-dt * 240.0)) * std::exp(-dt * 1.15);
    return env * (0.55 * std::sin(2 * PI * f0 * dt)
                + 0.28 * std::sin(2 * PI * f0 * 2.01 * dt) * std::exp(-dt * 0.8)
                + 0.14 * std::sin(2 * PI * f0 * 2.98 * dt) * std::exp(-dt * 1.8)
                + 0.08 * std::sin(2 * PI * f0 * 4.12 * dt) * std::exp(-dt * 2.6));
}

static double hoofBeat(double t, double t0, double pitchScale = 1.0) {
    double dt = t - t0;
    if (dt < 0 || dt > 0.18) return 0.0;
    double thud = std::sin(2 * PI * (115.0 * pitchScale) * dt) * std::exp(-dt * 38.0);
    double click = std::sin(2 * PI * (620.0 * pitchScale) * dt) * std::exp(-dt * 95.0);
    return 0.65 * thud + 0.35 * click;
}

static double chiselClink(double t, double t0, double f0) {
    double dt = t - t0;
    if (dt < 0 || dt > 0.35) return 0.0;
    double env = std::exp(-dt * 18.0);
    return env * (0.5 * std::sin(2 * PI * f0 * dt) + 0.35 * std::sin(2 * PI * f0 * 1.47 * dt) + 0.2 * std::sin(2 * PI * f0 * 2.31 * dt));
}

static double birdChirp(double t, double t0, double fBase) {
    double dt = t - t0;
    if (dt < 0 || dt > 0.22) return 0.0;
    double env = std::sin(PI * dt / 0.22);
    double freq = fBase + 520.0 * std::sin(PI * dt / 0.14);
    return 0.16 * env * env * std::sin(2 * PI * freq * dt);
}

int main(int argc, char** argv) {
    const char* outPath = (argc > 1) ? argv[1] : "cotton_film/sfx_bed.wav";
    std::vector<int16_t> pcm(size_t(NSAMPLES) * 2, 0);

    Rng rngL, rngR; rngR.s = 0x98765432u;
    OnePoleLP lpWaterL, lpWaterR, lpDeepL, lpDeepR, lpSprayL, lpSprayR;
    BiquadBP bpWindL, bpWindR, bpSurfL, bpSurfR, bpSplashL, bpSplashR;

    // Precompute horse hoof timestamps during Shot 04 trot (26.40s -> 29.00s)
    std::vector<double> hooves;
    for (double ht = 26.52; ht < 28.95; ht += 0.31) {
        hooves.push_back(ht);
        hooves.push_back(ht + 0.11);
    }
    // Precompute stone chisel clinks during Shot 07 Dowleswaram construction (46.5s -> 53.0s)
    std::vector<std::pair<double, double>> clinks;
    for (int i = 0; i < 16; i++) {
        double ct = 46.6 + i * 0.41 + 0.09 * std::sin(i * 2.3);
        clinks.push_back({ct, 1850.0 + 380.0 * std::sin(i * 1.7)});
    }
    // Precompute morning delta birds during Shot 10 Rice Bowl (66.5s -> 74.2s)
    std::vector<std::pair<double, double>> birds = {
        {66.8, 2850}, {67.15, 3100}, {68.9, 2650}, {69.2, 2980},
        {71.2, 3200}, {71.55, 2900}, {73.1, 2750}, {73.45, 3150}
    };

    for (int i = 0; i < NSAMPLES; i++) {
        double t = double(i) / SR;
        double nL = rngL.next(), nR = rngR.next();

        double L = 0.0, R = 0.0;

        // 1. SHOT 01 (0.00 - 10.17s): Pooja Room — warm tanpura drone + brass temple bells on opening & "Devudi pakkane" (5.05s)
        double w1 = win(0.0, 0.3, 9.6, 10.3, t);
        if (w1 > 0.0) {
            double drone = 0.045 * (std::sin(2 * PI * 146.83 * t) + 0.55 * std::sin(2 * PI * 220.0 * t) + 0.25 * std::sin(2 * PI * 293.66 * t));
            double bell = 0.16 * templeBell(t, 0.18, 587.33) + 0.19 * templeBell(t, 5.05, 659.25);
            L += w1 * (drone + bell * 0.92);
            R += w1 * (drone + bell * 1.08);
        }

        // 2. SHOT 02 (10.17 - 18.46s): 1833 Famine — hollow dry wind + gentle trickling sand (13.4-15.8s)
        double w2 = win(10.0, 10.6, 17.9, 18.7, t);
        if (w2 > 0.0) {
            double fWind = 310.0 + 135.0 * std::sin(t * 0.65);
            double windL = bpWindL.step(nL, fWind, 3.2);
            double windR = bpWindR.step(nR, fWind * 1.06, 3.2);
            double sandW = win(13.2, 13.8, 15.2, 16.0, t);
            double sand = 0.06 * sandW * (nL - lpSprayL.step(nL, 2800.0));
            L += w2 * (0.28 * windL + sand);
            R += w2 * (0.28 * windR + sand * 0.85);
        }

        // 3. SHOT 03 (18.46 - 26.38s): Full Godavari rushing to the Bay of Bengal, fading to dry hush at 24s
        double w3 = win(18.2, 18.9, 25.8, 26.6, t);
        if (w3 > 0.0) {
            double riverFade = 1.0 - 0.65 * smooth(23.6, 25.2, t);
            double rivL = lpWaterL.step(nL, 950.0 + 240.0 * std::sin(t * 1.3));
            double rivR = lpWaterR.step(nR, 920.0 + 240.0 * std::cos(t * 1.2));
            double seaSw = win(20.6, 21.6, 23.6, 24.4, t) * (0.55 + 0.45 * std::sin(t * 1.4));
            double surfL = bpSurfL.step(nL, 260.0, 1.4) * seaSw;
            double surfR = bpSurfR.step(nR, 280.0, 1.4) * seaSw;
            L += w3 * (0.26 * riverFade * rivL + 0.34 * surfL);
            R += w3 * (0.26 * riverFade * rivR + 0.34 * surfR);
        }

        // 4. SHOT 04 (26.38 - 31.83s): Cotton riding on horseback along sunlit riverbank
        double w4 = win(26.1, 26.7, 31.4, 32.0, t);
        if (w4 > 0.0) {
            double hb = 0.0;
            for (size_t k = 0; k < hooves.size(); k++)
                hb += hoofBeat(t, hooves[k], (k % 2 == 0) ? 1.0 : 1.14);
            double rivL = lpWaterL.step(nL, 780.0);
            double rivR = lpWaterR.step(nR, 820.0);
            L += w4 * (0.14 * rivL + 0.28 * hb);
            R += w4 * (0.14 * rivR + 0.24 * hb);
        }

        // 5. SHOT 05 (31.83 - 37.42s): Sandy riverbed lapping + STONE COLLAPSE SPLASH at 35.25s!
        double w5 = win(31.6, 32.1, 37.0, 37.6, t);
        if (w5 > 0.0) {
            double lap = 0.14 * (0.7 + 0.3 * std::sin(t * 3.1));
            double rivL = lpWaterL.step(nL, 740.0), rivR = lpWaterR.step(nR, 760.0);
            double splEnv = (t >= 35.22 && t < 36.6) ? std::exp(-(t - 35.22) * 3.8) : 0.0;
            double plop = (t >= 35.22 && t < 35.48) ? std::sin(2 * PI * (160.0 - 90.0 * (t - 35.22)) * (t - 35.22)) * std::exp(-(t - 35.22) * 18.0) : 0.0;
            double spL = bpSplashL.step(nL, 1450.0, 0.9) * splEnv;
            double spR = bpSplashR.step(nR, 1520.0, 0.9) * splEnv;
            L += w5 * (lap * rivL + 0.45 * spL + 0.22 * plop);
            R += w5 * (lap * rivR + 0.45 * spR + 0.22 * plop);
        }

        // 6. SHOT 06 (37.42 - 45.75s): Ancient Kallanai waterfall cascade + warm golden resonance
        double w6 = win(37.2, 37.8, 45.2, 46.0, t);
        if (w6 > 0.0) {
            double deepL = lpDeepL.step(nL, 340.0), deepR = lpDeepR.step(nR, 355.0);
            double casL = lpWaterL.step(nL, 1550.0), casR = lpWaterR.step(nR, 1620.0);
            double warmPad = 0.038 * (std::sin(2 * PI * 196.0 * t) + 0.5 * std::sin(2 * PI * 293.66 * t));
            L += w6 * (0.24 * deepL + 0.18 * casL + warmPad);
            R += w6 * (0.24 * deepR + 0.18 * casR + warmPad);
        }

        // 7. SHOT 07 (45.75 - 53.42s): 1847 Dowleswaram construction — stone chiseling, bustling river worksite
        double w7 = win(45.5, 46.1, 53.0, 53.7, t);
        if (w7 > 0.0) {
            double rivL = lpWaterL.step(nL, 680.0), rivR = lpWaterR.step(nR, 710.0);
            double cl = 0.0;
            for (const auto& c : clinks) cl += chiselClink(t, c.first, c.second);
            L += w7 * (0.15 * rivL + 0.18 * cl);
            R += w7 * (0.15 * rivR + 0.15 * cl);
        }

        // 8. SHOT 08 (53.42 - 57.75s): Striped awning breeze + firm resolute hand-on-table thump at 56.05s ("Kani Cotton aagaledu")
        double w8 = win(53.2, 53.7, 57.4, 58.0, t);
        if (w8 > 0.0) {
            double brL = bpWindL.step(nL, 420.0, 2.2), brR = bpWindR.step(nR, 450.0, 2.2);
            double thump = (t >= 56.04 && t < 56.25) ? 0.34 * std::sin(2 * PI * 92.0 * (t - 56.04)) * std::exp(-(t - 56.04) * 26.0) : 0.0;
            L += w8 * (0.14 * brL + thump);
            R += w8 * (0.14 * brR + thump);
        }

        // 9. SHOT 09 (57.75 - 63.67s): 1852 ANICUT READY -> SLUICE GATE WINCH + GLORIOUS STYLE-159 WATERFALL RUSH AT 60.25s!
        double w9 = win(57.5, 58.0, 63.2, 64.2, t);
        if (w9 > 0.0) {
            // Iron winch ratchets while sluice lifts (59.2 - 60.3s)
            double ratchet = 0.0;
            for (double rt = 59.25; rt < 60.28; rt += 0.17)
                ratchet += chiselClink(t, rt, 920.0) * 0.45;
            // Massive surging spillway waterfall rush swelling right at 60.20s!
            double rush = smooth(59.4, 60.8, t);
            double roarL = lpDeepL.step(nL, 420.0 + 380.0 * rush);
            double roarR = lpDeepR.step(nR, 440.0 + 380.0 * rush);
            double foamL = lpWaterL.step(nL, 2200.0);
            double foamR = lpWaterR.step(nR, 2350.0);
            double triumph = 0.055 * rush * (std::sin(2 * PI * 146.83 * t) + 0.6 * std::sin(2 * PI * 220.0 * t) + 0.45 * std::sin(2 * PI * 293.66 * t) + 0.35 * std::sin(2 * PI * 369.99 * t));
            L += w9 * (0.28 * ratchet + (0.36 * roarL + 0.24 * foamL) * (0.22 + 0.78 * rush) + triumph);
            R += w9 * (0.24 * ratchet + (0.36 * roarR + 0.24 * foamR) * (0.22 + 0.78 * rush) + triumph);
        }

        // 10. SHOT 10 (63.67 - 74.71s): Lush emerald paddy fields, sparkling canal stream, cheerful morning birdsong!
        double w10 = win(63.4, 64.2, 74.2, 75.0, t);
        if (w10 > 0.0) {
            double streamL = lpWaterL.step(nL, 1250.0), streamR = lpWaterR.step(nR, 1320.0);
            double b = 0.0;
            for (const auto& br : birds) b += birdChirp(t, br.first, br.second);
            double pad = 0.042 * (std::sin(2 * PI * 146.83 * t) + 0.55 * std::sin(2 * PI * 220.0 * t) + 0.4 * std::sin(2 * PI * 369.99 * t));
            L += w10 * (0.18 * streamL + pad + b * 0.8);
            R += w10 * (0.18 * streamR + pad + b * 1.1);
        }

        // 11. SHOT 11 (74.71 - 83.00s): Heritage Museum calm -> Warm triumphant chord for "Cotton Dora" (79.5s+)
        double w11 = win(74.4, 75.1, 82.6, 83.3, t);
        if (w11 > 0.0) {
            double dora = smooth(79.3, 80.3, t);
            double warm = (0.032 + 0.045 * dora) * (std::sin(2 * PI * 146.83 * t) + 0.6 * std::sin(2 * PI * 220.0 * t) + 0.45 * std::sin(2 * PI * 293.66 * t) + 0.3 * std::sin(2 * PI * 440.0 * t));
            double bell = 0.14 * templeBell(t, 79.85, 587.33);
            L += w11 * (warm + bell);
            R += w11 * (warm + bell * 0.92);
        }

        // 12. SHOT 12 (83.00 - 87.96s): Final Meal — serene emotional warm gratitude chord & gentle bell decay
        double w12 = win(82.7, 83.4, 86.9, 87.95, t);
        if (w12 > 0.0) {
            double chord = 0.058 * (std::sin(2 * PI * 146.83 * t) + 0.65 * std::sin(2 * PI * 220.0 * t) + 0.5 * std::sin(2 * PI * 293.66 * t) + 0.35 * std::sin(2 * PI * 369.99 * t));
            double bell = 0.15 * templeBell(t, 85.75, 587.33);
            L += w12 * (chord + bell * 0.95);
            R += w12 * (chord + bell * 1.05);
        }

        // Soft limiter & master gentle bed level (keeps voiceover 100% dominant and crystal clear!)
        auto softClip = [](double v) { return std::tanh(v * 0.72); };
        pcm[size_t(i) * 2 + 0] = int16_t(clampd(softClip(L) * 32767.0, -32767.0, 32767.0));
        pcm[size_t(i) * 2 + 1] = int16_t(clampd(softClip(R) * 32767.0, -32767.0, 32767.0));
    }

    // Write standard 44-byte RIFF PCM WAV header + stereo data
    FILE* fp = std::fopen(outPath, "wb");
    if (!fp) return 1;
    uint32_t dataBytes = uint32_t(pcm.size() * 2);
    uint32_t riffSize = 36 + dataBytes;
    uint16_t fmt = 1, ch = 2, bits = 16, blockAlign = 4;
    uint32_t sr = SR, byteRate = SR * 4, fmtSize = 16;
    std::fwrite("RIFF", 1, 4, fp); std::fwrite(&riffSize, 4, 1, fp);
    std::fwrite("WAVEfmt ", 1, 8, fp); std::fwrite(&fmtSize, 4, 1, fp);
    std::fwrite(&fmt, 2, 1, fp); std::fwrite(&ch, 2, 1, fp);
    std::fwrite(&sr, 4, 1, fp); std::fwrite(&byteRate, 4, 1, fp);
    std::fwrite(&blockAlign, 2, 1, fp); std::fwrite(&bits, 2, 1, fp);
    std::fwrite("data", 1, 4, fp); std::fwrite(&dataBytes, 4, 1, fp);
    std::fwrite(pcm.data(), 2, pcm.size(), fp);
    std::fclose(fp);
    std::fprintf(stderr, "Wrote synced ambient SFX bed: %s (%.3fs, %d samples)\n", outPath, DURATION, NSAMPLES);
    return 0;
}
