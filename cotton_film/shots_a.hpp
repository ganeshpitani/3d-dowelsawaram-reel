#pragma once
// Shots 01–06 of "Cotton Dora - Dowleswaram Anicut" in Style #159 ("Awnings after rain")
#include "props.hpp"

namespace shots {
using namespace cast;
using namespace world;

// ============================================================================
// SHOT 01 (Frames 0..244 | 0.00s - 10.17s): POOJA ROOM IN A GODAVARI HOME
// 0.00-1.95: "Godavari jillallo chala intlo"
// 2.35-4.65: "oka British engineer photo pooja room lo untundi"
// 5.05-5.70: "Devudi pakkane."
// 6.45-6.85: "Enduku?"
// 7.35-9.05: "Oka Britisher ki intha gauravam enti?"
// ============================================================================
inline void shot01_pooja(Stage& s, float f) {
    float reveal = S(42, 130, f);
    float closeIn = S(138, 225, f);
    float pray = S(135, 195, f);

    // Vertical 9:16 framing: start showing courtyard verandah + farmer + shrine,
    // glide in on "photo pooja room lo untundi" to frame Deity + Cotton portrait side-by-side!
    V eye = mix(V(1.35f, 1.85f, 3.35f), V(.32f, 1.56f, 2.02f), reveal);
    eye = mix(eye, V(.18f, 1.52f, 1.68f), closeIn);
    V focus = mix(V(-.05f, 1.28f, -.35f), V(.12f, 1.48f, -.55f), reveal);
    focus = mix(focus, V(.20f, 1.50f, -.58f), closeIn);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.30f + .16f * closeIn);

    s.shadows(1024, {3.8f, 5.2f, 4.0f}, {0, 1.2f, -.3f}, .72f);
    Lights l;
    l.key = unit(V(3.2f, 5.0f, 3.8f));
    l.direct = {1.05f, .86f, .60f};
    l.fill = {.38f, .36f, .44f};
    l.rim = {.36f, .46f, .52f};

    // Warm sunlit terracotta floor + woven kolam/rangoli motif
    s.grid(16, 16, ROAD, rgb(0xb8744e), 1, 1, [&](float u, float v) {
        return V((u - .5f) * 8.f, 0, (v - .5f) * 7.f);
    });
    // White rice-flour muggu (kolam) rings on floor in front of altar
    for (int i = 0; i < 12; i++) {
        float a = tau * i / 12.f;
        s.bead({.55f * cs(a), .008f, .78f + .55f * sn(a)}, .035f, ivory, MATTE, 6);
    }
    s.ring({0, .009f, .78f}, X * .42f, Z * .42f, .016f, ivory, MATTE, 28, 4);

    // Cream lime-washed Telugu home back wall & carved teak pillars
    s.box({0, 2.2f, -.88f}, {7.5f, 4.6f, .25f}, rgb(0xe8d9b8), BRICK);
    // Warm ochre wainscoting band
    s.box({0, .55f, -.74f}, {7.5f, 1.1f, .05f}, rgb(0xc98856), BRICK);
    // Left open doorway with carved teak doorframe showing sunlit courtyard & Style-159 striped awning!
    s.box({-2.35f, 1.8f, -.74f}, {1.55f, 3.3f, .08f}, rgb(0x6da6c2), SKY);
    s.box({-1.56f, 1.8f, -.70f}, {.14f, 3.45f, .18f}, wood * .75f, WOOD);
    s.box({-3.14f, 1.8f, -.70f}, {.14f, 3.45f, .18f}, wood * .75f, WOOD);
    s.box({-2.35f, 3.46f, -.70f}, {1.72f, .16f, .18f}, wood * .75f, WOOD);
    stripedAwning(s, pose({-2.25f, 2.55f, -1.35f}, .12f), 2.4f, 1.6f, f, blue, ivory, 8, false);

    // Carved Teakwood Pooja Mandapam (Shrine Cabinet)
    V altarC(0, 0, -.48f);
    s.box(altarC + V(0, .56f, .05f), {1.78f, 1.12f, .74f}, wood * .78f, WOOD);
    s.box(altarC + V(0, 1.14f, .08f), {1.92f, .09f, .86f}, wood * .95f, WOOD);
    // Mandapam ornate pillars & stepped gopuram canopy top
    for (float sx : {-.82f, .82f}) {
        rod(s, altarC + V(sx, 1.16f, .38f), altarC + V(sx, 2.38f, .38f), .055f, .045f, wood * .85f, WOOD, 12);
        s.bead(altarC + V(sx, 1.78f, .38f), .068f, brass, GOLD, 10);
    }
    s.box(altarC + V(0, 2.44f, .05f), {2.05f, .14f, .92f}, wood * .82f, WOOD);
    s.box(altarC + V(0, 2.60f, .02f), {1.62f, .18f, .72f}, wood * .92f, WOOD);
    // Hanging brass temple bells (properly positioned under canopy!)
    for (float bx : {-.54f, .54f}) {
        rod(s, altarC + V(bx, 2.36f, .32f), altarC + V(bx, 2.18f, .32f), .008f, .008f, brass, GOLD, 6);
        Local bl(s, pose(altarC + V(bx, 2.08f, .32f)));
        shape(s, brass * 1.1f, GOLD, {{0, .06f, .06f}, {.04f, .05f, .05f}, {.10f, .028f, .028f}, {.12f, .005f, .005f}}, 16);
    }
    // Red silk altar cloth draped over shelf
    s.box(altarC + V(0, 1.19f, .10f), {1.84f, .025f, .80f}, velour, CLOTH);
    // Mango leaf toranam (festive green leaves + marigolds along mandapam arch)
    for (int i = -6; i <= 6; i++) {
        float lx = i * .125f;
        s.egg(altarC + V(lx, 2.30f, .46f), {.036f, .095f, .014f}, paddy * .92f, LEAF, 8, 5, pose({}, 0, .15f, .08f * i));
        if (i % 2 == 0) s.bead(altarC + V(lx, 2.36f, .47f), .030f, saffron * 1.15f, CLOTH, 7);
    }

    // LEFT SIDE OF ALTAR: Sacred Brass Deity Prabhavali (Temple Arch & Idol)
    {
        Local d(s, pose(altarC + V(-.40f, 1.21f, -.04f)));
        // Stepped brass lotus peetham
        rod(s, {0, 0, 0}, {0, .11f, 0}, .19f, .15f, brass * 1.05f, GOLD, 18);
        // Sculpted golden deity silhouette & prabhavali halo arch
        s.ring({0, .36f, -.04f}, X * .23f, Y * .29f, .026f, brass * 1.12f, GOLD, 26, 6);
        s.bead({0, .66f, -.04f}, .042f, saffron * 1.1f, GOLD, 10);
        // Sculpted idol torso, crown & lotus hands
        shape(s, brass * 1.15f, GOLD, {
            {.11f, .13f, .10f}, {.22f, .10f, .08f}, {.35f, .12f, .08f},
            {.44f, .07f, .07f}, {.51f, .065f, .065f}, {.59f, .042f, .042f}, {.65f, .012f, .012f}
        }, 18);
        // Fresh marigold garland around deity
        for (int i = 0; i <= 10; i++) {
            float a = mix(-1.2f, 1.2f, i / 10.f);
            s.bead({.13f * sn(a), .34f - .16f * cs(a), .09f}, .024f, i % 2 ? melon * 1.1f : saffron * 1.15f, CLOTH, 7);
        }
    }

    // RIGHT SIDE OF ALTAR ("Devudi pakkane!"): Ornate Framed Portrait of Sir Arthur Cotton!
    cottonPortrait(s, pose(altarC + V(.32f, 1.62f, -.03f), -.10f, -.08f), 1.05f, true);

    // Two glowing brass oil lamps (deepams) + brass kumkum plate & incense
    brassLamp(s, pose(altarC + V(-.05f, 1.20f, .28f)), f, .85f);
    brassLamp(s, pose(altarC + V(.68f, 1.20f, .26f)), f + 17.f, .72f);
    // Brass flower plate
    rod(s, altarC + V(.25f, 1.20f, .30f), altarC + V(.25f, 1.23f, .30f), .13f, .15f, brass, GOLD, 18);
    for (int i = 0; i < 6; i++) {
        float a = tau * i / 6.f;
        s.bead(altarC + V(.25f + .06f * cs(a), 1.25f, .30f + .06f * sn(a)), .025f, i % 2 ? saffron * 1.15f : melon * 1.1f, CLOTH, 7);
    }

    // ELDERLY GODAVARI FARMER standing in reverence beside the altar!
    {
        Look m = lookFarmer(0);
        m.smile = .35f;
        m.blink = g(f, 88, 2.5f) + g(f, 185, 2.5f);
        float bow = .12f * pray;
        V root(-.78f, .92f - .04f * pray, .82f);
        Frame bf = pose(root, 2.55f, -.05f - bow, .02f * sn(f * .06f));
        body(s, bf, m);
        head(s, bf.child(pose({0, .70f, .02f}, .18f, -.10f + .16f * pray)), m);
        for (float d : {-1.f, 1.f}) {
            V foot(-.78f + .16f * d, .06f, .86f + .08f * d);
            leg(s, m, root + X * (.09f * d), foot, V(.4f, 0, -.8f));
            shoe(s, pose(foot, 2.5f), m.skin * .9f, m.skin, false);
        }
        // Arms transition smoothly from gentle aarti circle (0..135) to reverent folded Namaskaram (135..244)!
        float aartiA = f * .11f;
        V aartiPos = bf(V(.12f + .10f * cs(aartiA), .34f + .10f * sn(aartiA), .42f));
        V namastePos = bf(V(0, .38f, .28f));
        for (float d : {-1.f, 1.f}) {
            V sh = bf(.18f * d, .47f, 0);
            V handT = mix(d > 0 ? aartiPos : bf(V(-.20f, .18f, .24f)), namastePos + X * (.018f * d), pray);
            V wr = arm(s, m, sh, handT, V(d * .5f, -.7f, -.2f));
            palm(s, wr, mix(V(0, .05f, .12f), V(-d * .04f, .14f, .06f), pray), Y, d, m, .15f * (1.f - pray), .18f);
        }
        if (pray < .75f) {
            // Small brass aarti plate in right hand before lowering
            float sc = 1.f - S(130, 165, f);
            V pl = aartiPos + V(0, -.02f, .07f);
            rod(s, pl, pl + Y * (.02f * sc), .09f * sc, .10f * sc, brass, GOLD, 14);
            s.egg(pl + Y * (.06f * sc), {.018f * sc, .04f * sc, .018f * sc}, V(255, 210, 95), FLAME, 8, 6);
        }
    }

    s.developWithSky([&](Surface a, int, int) {
        V c = shadeSurface(s, l, a, V(178, 152, 126), -6.f, -18.f);
        // Warm oil lamp point glow on altar, portrait & farmer's hands!
        V lampP = altarC + V(-.05f, 1.56f, .28f);
        float d2 = dot(a.p - lampP, a.p - lampP) + .18f;
        float warm = .55f / d2 * (1.f + .08f * sn(f * .8f));
        if (a.mat != FLAME && a.mat != SKY) c += a.c * V(.95f, .62f, .24f) * min(warm, 1.1f);
        return c;
    }, [&](V p, V ray) { return skyDay(p, ray, .25f); });

    contact(s, .30f, .012f);
    applyDOF(s, 3.8f, 7.5f, .65f);
    print(s, .18f, .26f, 2.4f, .055f);
}

// ============================================================================
// SHOT 02 (Frames 244..443 | 10.17s - 18.46s): 1833 DOKKALA KARUVU (FAMINE)
// 10.20-13.60: "1833 lo Andhra coast lo bhayankaramaina karuvu vachindi."
// 14.15-14.90: "Dokkala Karuvu."
// 15.60-17.25: "Lakshala mandi aakalitho chanipoyaru."
// ============================================================================
inline void shot02_famine(Stage& s, float f) {
    float p1 = S(18, 95, f);
    float p2 = S(112, 185, f);

    V eye = mix(V(-1.9f, 2.45f, 4.9f), V(-.65f, 1.25f, 2.55f), p1);
    eye = mix(eye, V(.85f, 1.65f, 3.05f), p2);
    V focus = mix(V(0, .95f, -.5f), V(-.35f, .68f, .35f), p1);
    focus = mix(focus, V(.72f, 1.32f, -.35f), p2);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.26f);

    s.shadows(1024, {-6.f, 7.5f, 3.5f}, {0, .8f, 0}, .62f);
    Lights l;
    l.key = unit(V(-5.5f, 7.5f, 3.2f));
    l.direct = {1.06f, .86f, .56f};
    l.fill = {.46f, .38f, .34f};
    l.rim = {.48f, .38f, .28f};

    // Parched undulating cracked earth landscape
    s.grid(42, 42, SOIL, dryEarth * .92f, 1, 1, [&](float u, float v) {
        float x = (u - .5f) * 24.f, z = (v - .5f) * 22.f - 2.f;
        float h = .18f * fbm(x * .25f, z * .25f) + .35f * S(3.f, 11.f, -z);
        return V(x, h, z);
    });

    // Dry stone village well in mid-background with empty wooden pulley & bucket
    {
        Local w(s, pose({-1.35f, .05f, -2.2f}));
        shape(s, stoneCol * .92f, STONE, {
            {0, .98f, .98f}, {.82f, .96f, .96f}, {.88f, 1.05f, 1.05f}, {.92f, .78f, .78f}, {.10f, .76f, .76f}
        }, 24, .015f);
        for (float sx : {-.92f, .92f})
            rod(s, {sx, .88f, 0}, {sx, 2.25f, 0}, .055f, .048f, wood * .85f, WOOD, 8);
        rod(s, {-1.05f, 2.22f, 0}, {1.05f, 2.22f, 0}, .052f, .052f, wood * .85f, WOOD, 8);
        // Hanging rope & dry tilted wooden bucket swaying gently in hot wind
        float sw = .08f * sn(f * .09f);
        rod(s, {0, 2.22f, 0}, {sw, 1.38f, 0}, .012f, .012f, straw * .85f, CLOTH, 6);
        rod(s, {sw, 1.08f, 0}, {sw, 1.38f, 0}, .14f, .18f, wood * .92f, WOOD, 12);
    }

    // Dry leafless gnarled acacia tree + wilted brown crop stalks
    {
        V tb(2.6f, .1f, -3.4f);
        rod(s, tb, tb + V(-.25f, 2.2f, .1f), .18f, .10f, wood * .7f, WOOD, 10);
        rod(s, tb + V(-.18f, 1.7f, .05f), tb + V(-1.3f, 2.75f, .25f), .08f, .025f, wood * .72f, WOOD, 8);
        rod(s, tb + V(-.22f, 2.0f, .08f), tb + V(.95f, 3.05f, -.2f), .07f, .02f, wood * .72f, WOOD, 8);
    }
    for (int i = 0; i < 36; i++) {
        float sx = randpm(i, 1) * 5.2f, sz = randpm(i, 2) * 4.5f - .8f;
        if (len(V(sx, 0, sz) - V(-.3f, 0, .4f)) < 1.1f) continue;
        V bp(sx, .05f, sz);
        s.tube(4, 3, CLOTH, straw * .68f, [&](float u) {
            return bp + V(.14f * u * u + .04f * sn(f * .1f + i) * u, .38f * u - .16f * u * u, .06f * randpm(i, 3) * u);
        }, .014f);
    }

    // Cracked empty terracotta pots on parched ground
    clayPot(s, pose({.28f, .16f, .88f}, .5f, 1.35f, .4f), .95f, melon * .68f);
    clayPot(s, pose({1.22f, .04f, .35f}, -.3f, 0, 0), 1.05f, melon * .72f);

    // KNEELING FARMER letting dry sand slip through his hands ("Dokkala Karuvu")
    {
        Look m = lookFarmer(1);
        m.shirt = khaki * .88f;
        m.trousers = ivory * .85f;
        m.turbanCol = khaki * .95f;
        m.raise = .35f; // worried brow
        float lift = window(48, 86, 120, 165, f);
        V root(-.38f, .52f, .42f);
        Frame bf = pose(root, .42f, .32f - .10f * lift, 0);
        body(s, bf, m);
        head(s, bf.child(pose({0, .70f, .02f}, -.08f, .28f - .16f * lift)), m);
        for (float d : {-1.f, 1.f}) {
            V kneeP = root + V(d * .22f, -.38f, .22f);
            V footP = root + V(d * .24f, -.44f, -.25f);
            rod(s, root + X * (.09f * d), kneeP, .095f, .072f, m.trousers, CLOTH, 12);
            rod(s, kneeP, footP, .068f, .045f, m.skin, FACE, 10);
            V sh = bf(.18f * d, .47f, 0);
            V handT = bf(V(d * .10f, .02f + .26f * lift, .38f));
            V wr = arm(s, m, sh, handT, V(d * .5f, -.6f, -.2f));
            palm(s, wr, V(-d * .04f, -.03f, .12f), Y, d, m, .45f - .25f * lift, .25f);
        }
        // Trickling fine sunlit dry sand grains falling from his fingers when he lifts his hands!
        if (lift > .15f) {
            V sp = bf(V(0, .02f + .26f * lift, .46f));
            for (int i = 0; i < 42; i++) {
                float ph = frac(f * .045f + noise(i, 7));
                V gp = sp + V(randpm(i, 1) * .08f, -ph * .60f, randpm(i, 2) * .06f);
                if (gp.y > .03f) s.bead(gp, .0085f * (1.f - .35f * ph), straw * 1.18f, DUST, 5);
            }
        }
    }

    // MOTHER IN FADED SAREE looking up at the empty blazing sky
    {
        Look w = lookWoman(1);
        w.trousers = melon * .78f;
        w.shirt = velour * .82f;
        float lookUp = S(105, 160, f);
        V root(.76f, .92f, -.32f);
        Frame bf = pose(root, -.25f, -.04f, 0);
        body(s, bf, w);
        head(s, bf.child(pose({0, .70f, .02f}, .18f * lookUp, -.36f * lookUp)), w);
        for (float d : {-1.f, 1.f}) {
            V foot(.76f + .14f * d, .06f, -.30f);
            leg(s, w, root + X * (.08f * d), foot, V(d * .1f, 0, 1));
            shoe(s, pose(foot, -.2f), w.skin * .9f, w.skin, false);
        }
        // Holding empty clay pot on hip with left arm, right hand shielding eyes toward harsh sun
        V shL = bf(-.18f, .46f, 0), shR = bf(.18f, .46f, 0);
        V wL = arm(s, w, shL, bf(-.26f, .16f, .16f), V(-.6f, -.4f, -.2f));
        palm(s, wL, V(.05f, .06f, .09f), Y, -1, w, .35f);
        clayPot(s, pose(bf(-.34f, .04f, .14f), 0, 0, .25f), .82f, melon * .72f);
        V wR = arm(s, w, shR, mix(bf(.24f, .18f, .18f), bf(.12f, .76f, .16f), lookUp), V(.6f, -.2f, .2f));
        palm(s, wR, V(-.10f, .02f, .05f), Y, 1, w, .15f);
    }

    // Drifting hot dust motes in the air
    for (int i = 0; i < 45; i++) {
        float x = frac(noise(i, 1) + f * .004f) * 8.f - 4.f;
        float y = .3f + noise(i, 2) * 2.6f + .12f * sn(f * .05f + i);
        float z = noise(i, 3) * 5.f - 2.f;
        s.bead({x, y, z}, .012f, straw * 1.15f, DUST, 4);
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(215, 178, 134), -8.f, -22.f);
    }, skyFamine);

    contact(s, .30f, .012f);
    applyDOF(s, 7.5f, 15.f, .62f);
    print(s, .16f, .30f, 3.0f, .06f);
}

// ============================================================================
// SHOT 03 (Frames 443..633 | 18.46s - 26.38s): MIGHTY GODAVARI FLOWING TO SEA
// 18.50-20.40: "Godavari nindaga pravahisthundi."
// 21.15-23.30: "Kani aa neeru antha samudram loki vellipoyedi."
// 23.95-25.50: "Polalaki okka chukka kooda raaledu."
// ============================================================================
inline void shot03_wasted_river(Stage& s, float f) {
    float toSea = S(52, 122, f);
    float toDry = S(124, 178, f);

    // Track from full sparkling river -> sweeping out to sea -> lowering onto dry fields & dry trough!
    V eye = mix(V(-2.6f, 4.4f, 6.8f), V(.8f, 3.8f, 5.2f), toSea);
    eye = mix(eye, V(3.35f, 2.05f, 3.65f), toDry);
    V focus = mix(V(-1.6f, .8f, -2.5f), V(-1.2f, .75f, -7.5f), toSea);
    focus = mix(focus, V(2.75f, .95f, .25f), toDry);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.24f);

    s.shadows(1024, {-8.f, 11.f, 5.f}, {0, .8f, 0}, .55f);
    Lights l;
    l.key = unit(V(-5.f, 8.f, 3.5f));
    l.direct = {1.0f, .88f, .66f};
    l.fill = {.38f, .44f, .54f};
    l.rim = {.30f, .46f, .58f};

    // Sculpted riverbank + submerged riverbed (left: x < 0.8) + HIGH dry earthen bund & cracked fields (right: x > 1.2)
    s.grid(44, 42, SOIL, [&](float u, float v) {
        float x = mix(-9.5f, 9.5f, u), z = mix(-18.f, 8.f, v);
        float bank = S(-.2f, 1.8f, x);
        float bund = .52f * g(x, 1.55f, .65f);
        float y = mix(-.95f, .68f, bank) + bund + .12f * fbm(x * .4f, z * .4f);
        V col = mix(rgb(0x8a7554), dryEarth * .95f, bank);
        return Point({x, y, z}, col, u * 4.f, v * 4.f);
    });

    // Distant Bay of Bengal dark-blue horizon strip
    s.grid(10, 4, WATER, jet * 1.15f, 1, 1, [&](float u, float v) {
        return V(mix(-24.f, 24.f, u), -.15f, mix(-34.f, -17.5f, v));
    });

    // Drifting wooden country boat carried fast down the Godavari toward the sea!
    float boatZ = 3.2f - f * .048f;
    countryBoat(s, pose({-2.1f + .25f * sn(f * .04f), .18f + .04f * sn(f * .16f), boatZ}, .08f * cs(f * .05f), .04f * sn(f * .12f)), false);

    // Dry wooden irrigation sluice trough sitting HIGH on the right bank — bone dry!
    {
        Local tr(s, pose({2.25f, .72f, .25f}, -.12f));
        s.box({0, .06f, 0}, {1.6f, .06f, .46f}, wood * .9f, WOOD);
        for (float dz : {-.22f, .22f}) s.box({0, .18f, dz}, {1.6f, .20f, .05f}, wood * 1.05f, WOOD);
        for (float dx : {-.62f, .62f}) s.box({dx, -.08f, 0}, {.10f, .32f, .54f}, wood * .75f, WOOD);
    }

    // Farmer crouching BESIDE the dry trough in clear 3/4 view so we see his expression, dry trough, AND river behind!
    {
        Look m = lookFarmer(2);
        m.raise = .55f;
        V root(3.25f, 1.56f, .78f);
        Frame bf = pose(root, -1.15f, .22f, 0);
        body(s, bf, m);
        head(s, bf.child(pose({0, .70f, .02f}, .28f, .18f + .16f * toDry)), m);
        for (float d : {-1.f, 1.f}) {
            V foot(3.25f + .08f * d, .74f, .78f + .16f * d);
            leg(s, m, root + Z * (.09f * d), foot, V(-.8f, 0, d * .2f));
            shoe(s, pose(foot, -1.15f), m.skin * .9f, m.skin, false);
        }
        // Reaching down to touch the bone-dry wooden trough ("okka chukka kooda raaledu")
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V wL = arm(s, m, shL, V(2.58f, .92f, .36f), V(-.3f, -.5f, -.6f));
        palm(s, wL, V(-.10f, -.04f, -.04f), Y, -1, m, .12f);
        V wR = arm(s, m, shR, bf(.20f, .22f, .24f), V(.3f, -.5f, .5f));
        palm(s, wR, V(-.06f, -.06f, .08f), Y, 1, m, .32f);
    }

    // Sparse palms on far left bank
    palmTree(s, {-7.8f, .2f, -6.5f}, 4.8f, .6f, .2f, f, 11);
    palmTree(s, {-8.2f, .2f, -12.f}, 5.4f, -.5f, .3f, f, 12);

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(184, 212, 222), -10.f, -30.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .08f); });

    // SIGNATURE STYLE-159 TWO-PASS REFRACTIVE FLOWING GODAVARI RIVER!
    Stage liquid(s.w, s.h, s.ss, s.t, 'w');
    liquid.grid(56, 72, WATER, [&](float u, float v) {
        float x = mix(-9.2f, 1.35f, u), z = mix(-18.f, 7.5f, v);
        float flow = z + f * .14f;
        float y = .04f + .055f * sn(flow * 1.4f + x * .9f) + .032f * cs(flow * 2.7f - x * 1.8f)
                  + .018f * sn(x * 4.5f + flow * 4.1f);
        float streak = S(.72f, .96f, sn(x * 3.8f + sn(flow * .7f)) * cs(flow * 1.1f));
        V col = mix(mix(turquoise, blue * .92f, S(-6.f, -16.f, z)), ivory * .92f, .32f * streak);
        return Point({x, y, z}, col, u, v);
    });
    compositeLiquid(s, liquid, [&](V p, V ray) { return skyDay(p, ray, .08f); }, 1.10f, .30f);

    contact(s, .28f, .011f);
    applyDOF(s, 11.f, 22.f, .60f);
    print(s, .15f, .25f, 2.6f, .055f);
}

// ============================================================================
// SHOT 04 (Frames 633..764 | 26.38s - 31.83s): SIR ARTHUR COTTON ON HORSEBACK
// 26.40-28.10: "Appudu vacharu Sir Arthur Cotton."
// 29.05-31.25: "Gurram meeda nadi ventane tirigi, survey chesaru."
// ============================================================================
inline void shot04_cotton_survey(Stage& s, float f) {
    // Horse trots in smoothly from left-back to foreground-center and reins to a halt at f=68!
    float ride = S(0, 68, f);
    float survey = S(62, 108, f);
    float speed = 1.f - S(52, 70, f);
    float horsePhase = f * .32f * (1.f - .35f * ride);

    // Heroic 3/4 profile gallop/trot along the sunlit Godavari shore -> reins in beside theodolite!
    V horsePos(mix(-3.2f, -.15f, ride), .06f, mix(-.85f, .45f, ride));
    float horseYaw = mix(1.22f, 1.05f, ride); // rich 3/4 side profile showing horse's full silhouette!

    // Tracking camera follows Cotton riding in, then settles slightly closer as he raises his brass spyglass!
    V eye = mix(V(.45f, 2.02f, 4.75f), V(.95f, 1.92f, 3.85f), survey);
    V focus = mix(horsePos + V(.15f, 1.52f, 0), horsePos + V(.32f, 1.68f, .10f), survey);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.24f + .08f * survey);

    s.shadows(1024, {-5.5f, 9.f, 4.5f}, {0, 1.4f, 0}, .60f);
    Lights l;
    l.key = unit(V(-4.5f, 8.2f, 3.8f));
    l.direct = {1.02f, .88f, .65f};
    l.fill = {.38f, .43f, .52f};
    l.rim = {.32f, .48f, .60f};

    // Wet sandy Godavari riverbank (foreground) sloping down into deep turquoise river + distant lush far shore!
    s.grid(38, 38, SAND, [&](float u, float v) {
        float x = mix(-9.f, 10.f, u), z = mix(-16.f, 7.f, v);
        float slope = S(1.4f, -2.5f, z);
        float farBank = S(-10.5f, -15.5f, z);
        float y = mix(.18f, -.72f, slope) + 1.45f * farBank + .10f * fbm(x * .5f, z * .5f);
        V col = mix(mix(straw * .94f, rgb(0x526b6e), slope), olive * .88f, farBank);
        return Point({x, y, z}, col, u * 3.f, v * 3.f);
    });

    // Palm trees along the sunlit Godavari riverbank
    palmTree(s, {-4.2f, .12f, -4.2f}, 5.2f, .55f, .25f, f, 21);
    palmTree(s, {-2.4f, .10f, -6.5f}, 4.7f, -.45f, .3f, f, 22);
    palmTree(s, {3.8f, .05f, -8.5f}, 5.6f, .4f, -.2f, f, 23);

    // Brass Surveyor's Theodolite on tripod waiting on the riverbank + rolled parchment map!
    theodolite(s, pose({1.28f, .08f, .92f}, -.65f));
    // Wooden survey chest beside tripod
    s.box({1.35f, .22f, 1.52f}, {.52f, .34f, .34f}, wood * .88f, WOOD, pose({}, .3f));
    rod(s, {1.15f, .42f, 1.48f}, {1.58f, .42f, 1.58f}, .038f, .038f, ivory * .94f, CLOTH, 10); // rolled map

    // SCULPTED CHESTNUT HORSE + SIR ARTHUR COTTON RIDING!
    Frame saddle = horse(s, pose(horsePos, horseYaw), horsePhase, speed);
    {
        Look c = lookCotton();
        c.smile = .15f;
        c.blink = g(f, 52, 2.f) + g(f, 112, 2.f);
        V root = saddle(0, .06f, 0);
        Frame bf = saddle.child(pose({0, .06f, 0}, -.18f * survey, .06f - .08f * survey, 0));
        body(s, bf, c);
        head(s, bf.child(pose({0, .70f, .02f}, -.32f * survey, -.05f - .05f * survey)), c);

        // Seated legs gripping the saddle & stirrups
        for (float d : {-1.f, 1.f}) {
            V hip = bf(V(d * .14f, .02f, .02f));
            V foot = saddle(V(d * .34f, -.52f, .16f));
            leg(s, c, hip, foot, bf.dir(V(d * .35f, .2f, .9f)));
            shoe(s, pose(foot, horseYaw + d * .15f), c.boots);
        }
        // Left hand holding leather reins; right hand smoothly raises a brass spyglass to survey the river!
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V reinPt = saddle(V(-.08f, .24f, .46f));
        V wL = arm(s, c, shL, reinPt, bf.dir(V(-.6f, -.6f, -.2f)));
        palm(s, wL, bf.dir(V(.02f, -.02f, .12f)), Y, -1, c, .85f);
        // Reins connecting left hand cleanly to the horse's brass bridle bit rings
        rod(s, reinPt, saddle(V(-.09f, .34f, 1.12f)), .010f, .010f, wood * .55f, PAINT, 5);
        rod(s, reinPt, saddle(V(.09f, .34f, 1.12f)), .010f, .010f, wood * .55f, PAINT, 5);

        // Right arm lifts brass spyglass to his eye on "survey chesaru" (f=62..130)
        V restR = saddle(V(.18f, .22f, .38f));
        V glassR = bf(V(.08f, .66f, .24f));
        V wR = arm(s, c, shR, mix(restR, glassR, survey), bf.dir(V(.7f, -.3f, .1f)));
        palm(s, wR, bf.dir(V(-.04f, .04f, .10f)), Y, 1, c, .80f);
        // Brass surveyor's spyglass in right hand!
        V gDir = unit(mix(bf.dir(V(0, -.3f, 1)), bf.dir(V(-.32f, -.04f, 1)), survey));
        rod(s, wR - gDir * .06f, wR + gDir * .34f, .022f, .034f, brass * 1.12f, GOLD, 12);
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(184, 214, 224), -8.f, -24.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .12f); });

    // Sparkling Godavari River in background & wet shoreline splashes under hooves!
    Stage liquid(s.w, s.h, s.ss, s.t, 'w');
    liquid.grid(42, 42, WATER, [&](float u, float v) {
        float x = mix(-8.f, 10.f, u), z = mix(-14.f, 4.5f, v);
        float y = -.14f + .035f * sn(x * 1.6f + f * .14f) + .025f * cs(z * 2.1f - f * .11f);
        return Point({x, y, z}, turquoise, u, v);
    });
    // Hoof splash droplets while horse is trotting (f < 72)
    if (speed > .05f) {
        for (int i = 0; i < 42; i++) {
            float ph = frac(f * .08f + noise(i, 4));
            V dp = horsePos + V(randpm(i, 1) * .6f, .06f + 1.1f * ph * (1.f - ph), randpm(i, 2) * .7f);
            float r = .024f * speed * sn(pi * ph);
            if (r > .004f) liquid.bead(dp, r, ivory, WATER, 6);
        }
    }
    compositeLiquid(s, liquid, [&](V p, V ray) { return skyDay(p, ray, .12f); }, 1.05f, .38f);

    contact(s, .30f, .011f);
    applyDOF(s, 8.5f, 18.f, .62f);
    print(s, .15f, .25f, 2.5f, .055f);
}

// ============================================================================
// SHOT 05 (Frames 764..898 | 31.83s - 37.42s): THE SAND RIVERBED PROBLEM
// 31.85-32.95: "Kani problem enti ante"
// 33.30-34.45: "nadi adugu antha isuka."
// 35.10-36.55: "Isuka meeda anicut ela kadataru?"
// ============================================================================
inline void shot05_sand_problem(Stage& s, float f) {
    float dip = S(24, 72, f);
    float wash = S(68, 122, f); // River surge erodes loose sand & sinks test stone pier!

    // Camera frames BOTH crouching Cotton with his survey staff on left AND sinking test stone pier on right!
    V eye = mix(V(.85f, 2.25f, 3.55f), V(.45f, 1.68f, 2.85f), dip);
    V focus = mix(V(-.18f, .58f, .05f), V(-.08f, .28f, .05f), dip);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.22f);

    s.shadows(1024, {-4.f, 7.5f, 3.5f}, {0, .4f, 0}, .72f);
    Lights l;
    l.key = unit(V(-4.f, 8.f, 3.f));
    l.direct = {1.0f, .88f, .66f};
    l.fill = {.38f, .44f, .53f};
    l.rim = {.30f, .46f, .58f};

    // Detailed visible golden SANDY RIVERBED under clear refractive water!
    // A scour depression physically forms around the stone pier as `wash` increases!
    s.grid(46, 46, SAND, [&](float u, float v) {
        float x = mix(-4.5f, 4.5f, u), z = mix(-5.f, 3.5f, v);
        float bank = S(.1f, -1.6f, x);
        float scour = .36f * wash * g(x, .32f, .62f) * g(z, -.08f, .62f);
        float rip = .035f * sn(x * 7.5f + z * 3.f) + .02f * cs(z * 9.f - x * 2.f);
        float y = mix(-.42f, .34f, bank) - scour + rip;
        V sandCol = mix(straw * 1.06f, rgb(0xd9a85b), .35f + .35f * sn(x * 5.f));
        return Point({x, y, z}, sandCol, u * 4.f, v * 4.f);
    });

    // TEST STONE PIER stacked on loose sand — visibly TILTS & SINKS as river surge washes sand away!
    {
        float sink = .26f * wash;
        float tilt = .42f * wash;
        V pBase(.32f, -.32f - sink, -.08f);
        Frame pf = pose(pBase, .18f, .12f * wash, -tilt);
        // Bottom stone block
        s.box(pf(0, .14f, 0), {.56f, .28f, .52f}, stoneCol, STONE, pf);
        // Second block sliding & tipping
        Frame pf2 = pf.child(pose({.06f * wash, .42f, .02f * wash}, .08f * wash, 0, -.25f * wash));
        s.box(pf2(0, 0, 0), {.50f, .26f, .46f}, stoneCol * 1.08f, STONE, pf2);
        // Top stone tumbling off into the water on "ela kadataru?" (f > 78)!
        float fall = S(76, 114, f);
        V topP = mix(pf2(0, .25f, 0), V(.92f, -.34f, .15f), fall) + Y * (.22f * sn(pi * fall));
        s.box(topP, {.42f, .22f, .38f}, stoneCol * .92f, STONE, pose({}, .4f * fall, .6f * fall, -1.4f * fall));
    }

    // SIR ARTHUR COTTON crouching intently at the sandy water's edge
    {
        Look c = lookCotton();
        c.raise = .55f * wash; // furrowed brow watching the stone sink!
        V root(-.86f, .62f, .28f);
        Frame bf = pose(root, 1.15f, .30f, 0);
        body(s, bf, c);
        head(s, bf.child(pose({0, .70f, .02f}, .08f, .34f + .12f * wash)), c);
        for (float d : {-1.f, 1.f}) {
            V kneeP = root + V(.24f, -.32f, d * .20f);
            V footP = root + V(-.18f, -.44f, d * .22f);
            rod(s, root + Z * (.09f * d), kneeP, .092f, .072f, c.trousers, CLOTH, 12);
            rod(s, kneeP, footP, .068f, .048f, c.trousers, CLOTH, 10);
            shoe(s, pose(footP, 1.1f), c.boots);
        }
        // Left hand resting on knee; right hand dipping a wooden measuring staff into the sandy bed
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V wL = arm(s, c, shL, root + V(.28f, -.20f, -.18f), V(-.2f, -.3f, -.8f));
        palm(s, wL, V(.08f, -.05f, .04f), Y, -1, c, .35f);
        V staffTop(-.16f, .96f, .42f), staffBot(-.08f, -.36f, .16f);
        V wR = arm(s, c, shR, mix(staffBot, staffTop, .65f), V(.3f, -.4f, .7f));
        palm(s, wR, V(.08f, -.02f, -.04f), Y, 1, c, .85f);
        rod(s, staffBot, staffTop, .022f, .020f, wood * 1.1f, WOOD, 10);
        // Brass depth markings on surveyor's staff
        for (int i = 0; i < 4; i++)
            s.ring(mix(staffBot, staffTop, .25f + .16f * i), X * .025f, Z * .025f, .006f, brass, GOLD, 12, 4);
    }

    // Swirl of underwater golden sand cloud kicked up around the sinking stone!
    if (wash > .08f) {
        for (int i = 0; i < 45; i++) {
            float a = noise(i, 1) * tau + f * .06f;
            float r = (.18f + .65f * noise(i, 2)) * wash;
            V sp(.36f + r * cs(a), -.28f + .24f * noise(i, 3) * wash, -.08f + r * sn(a));
            s.bead(sp, .026f * wash, straw * 1.15f, SAND, 5);
        }
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(184, 214, 224), -6.f, -18.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .10f); });

    // CRYSTAL-CLEAR STYLE-159 REFRACTIVE WATER revealing the golden sand riverbed beneath + splash ring!
    Stage liquid(s.w, s.h, s.ss, s.t, 'w');
    float splashRing = window(82, 98, 114, 134, f);
    liquid.grid(56, 56, WATER, [&](float u, float v) {
        float x = mix(-2.2f, 4.5f, u), z = mix(-5.f, 3.2f, v);
        float d = len(V(x - .92f, 0, z - .15f));
        float ringW = .065f * splashRing * sn(14.f * d - f * .55f) * bell(d * 1.2f);
        float surge = .045f * wash * sn(z * 2.5f + f * .22f);
        float y = .04f + .018f * sn(x * 3.8f + f * .16f) + .014f * cs(z * 4.5f - f * .14f) + ringW + surge;
        return Point({x, y, z}, turquoise * 1.05f, u, v);
    });
    // Splash droplets when the top stone drops into the water!
    if (splashRing > .04f) {
        for (int i = 0; i < 48; i++) {
            float a = noise(i, 2) * tau, ph = frac((f - 82.f) * .04f + noise(i, 5) * .35f);
            V vel(cs(a) * (.6f + .8f * noise(i, 3)), 1.6f + 1.4f * noise(i, 4), sn(a) * (.6f + .8f * noise(i, 3)));
            V p = V(.92f, .06f, .15f) + vel * (ph * .6f) - Y * (4.905f * sq(ph * .6f));
            if (p.y > .02f) liquid.bead(p, .022f * splashRing * sn(pi * ph), ivory, WATER, 6);
        }
    }
    compositeLiquid(s, liquid, [&](V p, V ray) { return skyDay(p, ray, .10f); }, 1.0f, .24f);

    contact(s, .30f, .011f);
    applyDOF(s, 5.5f, 12.f, .60f);
    print(s, .14f, .25f, 2.5f, .055f);
}

// ============================================================================
// SHOT 06 (Frames 898..1098 | 37.42s - 45.75s): 2,000-YEAR-OLD KALLANAI WEIR
// 37.45-38.85: "Answer Tamil Nadu lo dorikindi."
// 39.45-42.05: "Karikala Chola kattina 2,000 years old Kallanai."
// 42.75-44.85: "Isuka meeda kuda adi inka nilabadi undi."
// ============================================================================
inline void shot06_kallanai(Stage& s, float f) {
    float panToCotton = S(96, 172, f);

    // Sweeping golden view across the curved ancient granite Kallanai weir -> tracking to Cotton sketching with Tamil mason!
    V eye = mix(V(-2.8f, 3.65f, 6.2f), V(2.45f, 2.15f, 4.35f), panToCotton);
    V focus = mix(V(-.3f, 1.05f, -.6f), V(1.35f, 1.25f, .65f), panToCotton);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.26f);

    s.shadows(1024, {-7.f, 9.5f, 4.5f}, {0, 1.0f, 0}, .58f);
    Lights l;
    l.key = unit(V(-5.5f, 7.8f, 3.8f));
    l.direct = {1.06f, .86f, .58f}; // Rich golden Tamil Nadu sunlight
    l.fill = {.37f, .44f, .52f};
    l.rim = {.36f, .48f, .54f};

    // Golden sandy Kaveri riverbed & mossy stone embankments
    s.grid(38, 38, SAND, [&](float u, float v) {
        float x = mix(-8.5f, 7.5f, u), z = mix(-10.f, 7.f, v);
        float bankR = S(1.6f, 3.4f, x);
        float bankL = S(-4.5f, -6.8f, x);
        float y = mix(-.25f, .95f, max(bankR, bankL)) + .08f * fbm(x * .5f, z * .5f);
        V col = mix(straw * .96f, olive * .78f, max(bankR, bankL) * .7f);
        return Point({x, y, z}, col, u * 3.f, v * 3.f);
    });

    // ANCIENT KALLANAI CURVED INTERLOCKING BOULDER WEIR (Karikala Chola, ~2nd century CE!)
    for (int i = 0; i < 18; i++) {
        float u = float(i) / 17.f;
        float bx = mix(-5.2f, 2.2f, u);
        float bz = -.95f - .75f * sn(pi * u); // graceful ancient curve across the river
        float bh = 1.22f + .16f * noise(i, 1);
        V rockCol = mix(darkStone * 1.15f, rgb(0x6d6a58), noise(i, 2));
        // Massive rough-hewn interlocking granite boulders
        s.egg({bx, bh * .5f, bz}, {.48f, bh * .62f, .62f}, rockCol, STONE, 12, 8, pose({}, .4f * noise(i, 3), .12f * randpm(i, 4)));
        // Lower stepped foundation apron boulders resting visibly on sand
        s.egg({bx + .12f, .26f, bz + .68f}, {.42f, .34f, .46f}, mix(rockCol, olive * .72f, .35f), STONE, 10, 6, pose({}, i * .7f));
    }
    // Weathered Chola stone pillar monument on the sunlit bank
    {
        V pp(3.35f, .90f, -1.35f);
        s.box(pp + V(0, .18f, 0), {.82f, .36f, .82f}, darkStone * 1.18f, STONE);
        s.box(pp + V(0, 1.35f, 0), {.46f, 2.0f, .46f}, stoneCol * .92f, STONE);
        s.box(pp + V(0, 2.45f, 0), {.68f, .24f, .68f}, darkStone * 1.15f, STONE);
        s.egg(pp + V(0, 2.74f, 0), {.26f, .22f, .26f}, brass * .72f, STONE, 12, 8);
    }

    // Lush Tamil Nadu Coconut Palms along Kaveri shore
    palmTree(s, {-5.8f, .85f, -3.5f}, 5.4f, .7f, .3f, f, 31);
    palmTree(s, {4.5f, .92f, -3.8f}, 5.8f, -.65f, .25f, f, 32);
    palmTree(s, {-2.5f, .6f, -8.5f}, 6.2f, .4f, .2f, f, 33);
    palmTree(s, {1.8f, .7f, -9.2f}, 5.5f, -.5f, .2f, f, 34);

    // SIR ARTHUR COTTON sketching the Kallanai technique on solid sunlit stone embankment!
    {
        Look c = lookCotton();
        c.smile = .30f;
        float sketch = sn(f * .22f);
        V root(2.55f, 1.72f, .95f);
        Frame bf = pose(root, -1.18f, .06f, 0);
        body(s, bf, c);
        head(s, bf.child(pose({0, .70f, .02f}, .14f, .18f - .10f * sn(f * .04f))), c);
        for (float d : {-1.f, 1.f}) {
            V foot(2.55f + .08f * d, .86f, .95f + .16f * d);
            leg(s, c, root + Z * (.09f * d), foot, V(-.8f, 0, d * .3f));
            shoe(s, pose(foot, -1.15f), c.boots);
        }
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V bookP = bf(V(-.06f, .26f, .34f));
        V wL = arm(s, c, shL, bookP, bf.dir(V(-.6f, -.6f, -.1f)));
        palm(s, wL, bf.dir(V(.06f, .02f, .10f)), Y, -1, c, .35f);
        // Open leather sketchbook
        s.box(bookP + bf.dir(V(.04f, .04f, .05f)), {.24f, .03f, .18f}, wood * .75f, WOOD, bf);
        s.box(bookP + bf.dir(V(.04f, .06f, .05f)), {.21f, .015f, .16f}, ivory, CLOTH, bf);
        // Right hand sketching with pencil
        V penP = bookP + bf.dir(V(.06f + .03f * sketch, .09f, .06f + .02f * cs(f * .22f)));
        V wR = arm(s, c, shR, penP, bf.dir(V(.6f, -.5f, -.1f)));
        palm(s, wR, bf.dir(V(-.06f, -.04f, .06f)), Y, 1, c, .72f);
        rod(s, penP, penP + V(.02f, .12f, -.04f), .007f, .007f, ink, WOOD, 6);
    }

    // ELDER TAMIL MASTER MASON standing firmly on the embankment pointing to Kallanai!
    {
        Look e = lookFarmer(0);
        e.skin = rgb(0x8a4828);
        e.hair = rgb(0xd4d0ca);
        e.angavastram = true;
        e.accent = saffron;
        e.smile = .35f;
        V root(2.15f, 1.66f, .12f);
        Frame bf = pose(root, -1.65f, .05f, 0);
        body(s, bf, e);
        head(s, bf.child(pose({0, .70f, .02f}, -.35f, .10f)), e);
        for (float d : {-1.f, 1.f}) {
            V foot(2.15f + .06f * d, .82f, .12f + .16f * d);
            leg(s, e, root + Z * (.09f * d), foot, V(-.8f, 0, d * .2f));
            shoe(s, pose(foot, -1.6f), e.skin * .9f, e.skin, false);
        }
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V wL = arm(s, e, shL, bf(-.22f, .16f, .12f), bf.dir(V(-.6f, -.6f, 0)));
        palm(s, wL, bf.dir(V(0, -.1f, .05f)), Y, -1, e, .25f);
        // Right arm gesturing gracefully toward the Kallanai foundation stones!
        V wR = arm(s, e, shR, bf(.12f, .34f + .04f * sn(f * .08f), .54f), bf.dir(V(.6f, -.4f, 0)));
        palm(s, wR, bf.dir(V(-.02f, -.06f, .14f)), Y, 1, e, .12f);
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(202, 212, 198), -9.f, -26.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .26f); });

    // STYLE-159 HYDROSTATIC KALLANAI WATERFALL CASCADING OVER ANCIENT BOULDERS!
    static const WeirHistory kallanaiHist(-40.f, -5.f, 1.24f, .24f); // steady ancient flow!
    Stage liquid(s.w, s.h, s.ss, s.t, 'w');
    // Upstream calm reservoir behind Kallanai
    liquid.grid(36, 26, WATER, [&](float u, float v) {
        float x = mix(-5.8f, 2.6f, u), z = mix(-10.f, -1.2f, v);
        float y = 1.28f + .022f * sn(x * 2.2f + f * .12f) + .016f * cs(z * 2.8f + f * .10f);
        return Point({x, y, z}, turquoise, u, v);
    });
    // Downstream bubbling river over golden sand
    liquid.grid(38, 28, WATER, [&](float u, float v) {
        float x = mix(-5.5f, 2.1f, u), z = mix(-.3f, 6.8f, v);
        float y = .12f + .035f * sn(z * 2.4f - f * .18f + x * 1.2f) + .02f * cs(x * 3.5f + f * .14f);
        return Point({x, y, z}, turquoise * 1.05f, u, v);
    });
    // Connected backtracked Style-159 translucent sheets pouring over Kallanai stone lip!
    emitWeirCascade(liquid, kallanaiHist, 80.f + frac(f / 60.f) * 60.f, -4.4f, 1.4f, -1.25f, .14f, 2.05f, 110);

    compositeLiquid(s, liquid, [&](V p, V ray) { return skyDay(p, ray, .26f); }, 1.15f, .36f);

    contact(s, .30f, .011f);
    applyDOF(s, 10.f, 20.f, .60f);
    print(s, .15f, .25f, 2.5f, .055f);
}

} // namespace shots
