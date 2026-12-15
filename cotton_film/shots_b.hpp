#pragma once
// Shots 07–12 of "Cotton Dora - Dowleswaram Anicut" in Style #159 ("Awnings after rain")
#include "props.hpp"

namespace shots {
using namespace cast;
using namespace world;

// ============================================================================
// SHOT 07 (Frames 1098..1282 | 45.75s - 53.42s): 1847 DOWLESWARAM CONSTRUCTION
// 45.80-46.70: "Ade technique tho"
// 46.95-49.60: "1847 lo Dowleswaram daggara pani start chesaru."
// 50.35-52.60: "Velalla mandi kooleelu, raallu, sunnam."
// ============================================================================
inline void shot07_construction(Stage& s, float f) {
    float craneDown = S(18, 128, f);

    // Start near striped field awning overlooking Dowleswaram, crane smoothly down into bustling stone & lime masonry work!
    V eye = mix(V(-2.4f, 4.35f, 6.4f), V(1.65f, 2.75f, 5.25f), craneDown);
    V focus = mix(V(0, 1.35f, -.6f), V(.15f, 1.15f, -.35f), craneDown);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.24f);

    s.shadows(1024, {-7.f, 10.f, 5.f}, {0, 1.2f, 0}, .56f);
    Lights l;
    l.key = unit(V(-5.f, 8.2f, 3.8f));
    l.direct = {1.03f, .87f, .64f};
    l.fill = {.38f, .43f, .52f};
    l.rim = {.32f, .46f, .56f};

    // Riverbed + wide solid earthen cofferdam work embankment (z >= 0.45 is solid ground at y = 0.62!)
    s.grid(34, 34, SAND, [&](float u, float v) {
        float x = mix(-9.f, 9.f, u), z = mix(-11.f, 6.5f, v);
        float causeway = S(-.15f, .65f, z);
        float y = mix(-.35f, .62f, causeway) + .04f * fbm(x * .5f, z * .5f);
        return Point({x, y, z}, mix(straw * .9f, dryEarth * .95f, causeway), u * 3.f, v * 3.f);
    });

    // RISING DOWLESWARAM ANICUT MASONRY WALL (uniform solid 1.85m work crest so workers walk firmly on top!)
    for (int i = -6; i <= 6; i++) {
        float x = i * .92f;
        float h = 1.85f;
        s.box({x, h * .5f, -1.1f}, {.88f, h, 1.55f}, stoneCol * (.92f + .14f * noise(i, 1)), STONE);
        // Bright white sunnam (lime mortar) cap layer being laid!
        s.box({x, h + .04f, -1.1f}, {.84f, .08f, 1.48f}, ivory * .98f, MATTE);
        if (i % 2 == 0) {
            s.egg({x, h * .5f, -1.88f}, {.28f, h * .5f, .32f}, stoneCol * 1.05f, STONE, 10, 6);
        }
    }

    // Wooden A-Frame Hoist Crane lifting a heavy dressed granite stone block onto the weir!
    {
        float hoist = .5f + .5f * sn(f * .045f - .8f);
        V base(1.25f, 1.88f, -1.05f);
        V apex = base + V(.15f, 2.45f, .25f);
        rod(s, base + V(-.75f, 0, -.35f), apex, .06f, .048f, wood, WOOD, 8);
        rod(s, base + V(.75f, 0, -.35f), apex, .06f, .048f, wood, WOOD, 8);
        rod(s, base + V(0, 0, .75f), apex, .055f, .045f, wood * .9f, WOOD, 8);
        float stoneY = mix(2.55f, 2.15f, hoist);
        V stoneP = V(apex.x + .06f * sn(f * .1f), stoneY, apex.z);
        rod(s, apex, stoneP + Y * .22f, .016f, .016f, straw * .9f, CLOTH, 6);
        s.box(stoneP, {.66f, .38f, .52f}, stoneCol * 1.08f, STONE, pose({}, .08f * sn(f * .08f)));
    }

    // Piles of dressed granite stones + white lime mortar (sunnam) troughs on the foreground embankment!
    for (int i = 0; i < 8; i++) {
        V sp(-2.4f + (i % 4) * .48f, .74f + (i / 4) * .28f, 1.65f + randpm(i, 2) * .12f);
        s.box(sp, {.42f, .26f, .34f}, stoneCol * (.88f + .2f * noise(i, 3)), STONE, pose({}, randpm(i, 4) * .25f));
    }
    s.box({2.25f, .72f, 1.65f}, {1.25f, .24f, .95f}, wood * .85f, WOOD);
    s.box({2.25f, .85f, 1.65f}, {1.12f, .06f, .84f}, ivory * 1.04f, MATTE); // gleaming white sunnam!

    // Stone-carrying wooden country barges floating on the Godavari behind the weir!
    countryBoat(s, pose({-2.8f + .012f * f, .20f, -4.4f}, 1.48f), true);
    countryBoat(s, pose({2.4f - .010f * f, .20f, -5.6f}, -1.52f), true);

    // Striped Style-159 Field Awning on the left bluff shading Cotton's site desk
    stripedAwning(s, pose({-2.75f, 3.12f, 2.45f}, .28f), 2.8f, 2.0f, f, blue, ivory, 8, true);

    // 7 SCULPTED 3D LABOURERS (kooleelu) planted SOLIDLY on the masonry crest (y=1.93) and work embankment (y=0.62)!
    for (int w = 0; w < 7; w++) {
        Look m = lookLabourer(w);
        float walkCycle = f * .19f + w * 1.35f;
        float progress = frac(w * .17f + f * .0042f);
        bool onWall = (w < 3);
        float groundY = onWall ? 1.93f : .62f;
        V pos = onWall
            ? V(mix(-3.2f, 2.6f, frac(w * .33f + f * .0025f)), groundY, -1.08f + .12f * randpm(w, 1))
            : V(mix(-2.4f, 2.2f, progress), groundY, 1.12f + .38f * sn(w * 2.1f));
        float facing = onWall ? 1.57f : 1.45f;
        V root = pos + V(0, .86f + .025f * abs(sn(walkCycle)), 0);
        Frame bf = pose(root, facing, .08f, .04f * sn(walkCycle));
        body(s, bf, m);
        head(s, bf.child(pose({0, .70f, .02f}, -.12f, .04f)), m, 0);
        for (float d : {-1.f, 1.f}) {
            float st = .24f * sn(walkCycle + (d > 0 ? 0.f : pi));
            float lf = max(0.f, .09f * cs(walkCycle + (d > 0 ? 0.f : pi)));
            V foot = pos + V(st, .04f + lf, d * .12f);
            leg(s, m, root + Z * (.09f * d), foot, V(.8f, 0, d * .2f));
        }
        // Carrying woven basket of lime (sunnam) or dressed stone overhead!
        V loadP = bf(V(0, .94f, .02f));
        for (float d : {-1.f, 1.f}) {
            V sh = bf(.18f * d, .47f, 0);
            V wr = arm(s, m, sh, loadP + bf.dir(V(d * .22f, -.04f, .04f)), bf.dir(V(d * .7f, .1f, .4f)));
            palm(s, wr, bf.dir(V(-d * .05f, .06f, 0)), Y, d, m, .4f);
        }
        if (w % 2 == 0) {
            // Woven basket filled with white sunnam
            rod(s, loadP - Y * .02f, loadP + Y * .16f, .15f, .24f, straw * .82f, CLOTH, 12);
            s.egg(loadP + Y * .16f, {.20f, .07f, .20f}, ivory * 1.02f, MATTE, 10, 5);
        } else {
            // Dressed granite stone block
            s.box(loadP + Y * .08f, {.38f, .20f, .28f}, stoneCol, STONE, bf);
        }
    }

    // SIR ARTHUR COTTON directing the masonry work from the foreground causeway!
    {
        Look c = lookCotton();
        V root(-.85f, 1.48f, 2.05f);
        Frame bf = pose(root, 2.75f, -.04f, 0);
        body(s, bf, c);
        head(s, bf.child(pose({0, .70f, .02f}, .20f, -.08f)), c);
        for (float d : {-1.f, 1.f}) {
            V foot(-.85f + .16f * d, .60f, 2.05f + .06f * d);
            leg(s, c, root + X * (.09f * d), foot, V(.3f, 0, -.9f));
            shoe(s, pose(foot, 2.7f), c.boots);
        }
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V wL = arm(s, c, shL, bf(-.16f, .22f, .28f), bf.dir(V(-.6f, -.5f, 0)));
        palm(s, wL, bf.dir(V(.06f, 0, .10f)), Y, -1, c, .75f);
        rod(s, wL - V(.05f, 0, .05f), wL + V(.25f, .08f, -.10f), .028f, .028f, ivory, CLOTH, 8); // blueprint scroll
        V wR = arm(s, c, shR, bf(.18f, .52f + .06f * sn(f * .09f), .45f), bf.dir(V(.6f, -.2f, 0)));
        palm(s, wR, bf.dir(V(0, .04f, .14f)), Y, 1, c, .15f);
    }

    // Subtle lime dust puffs drifting near masonry wall
    for (int i = 0; i < 24; i++) {
        float ph = frac(f * .025f + noise(i, 5));
        V dp(mix(-3.f, 2.5f, noise(i, 1)), 1.5f + ph * 1.1f, -1.0f + randpm(i, 2) * .6f);
        s.bead(dp, .07f * sn(pi * ph), ivory * 1.05f, DUST, 5);
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(188, 212, 220), -10.f, -26.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .15f); });

    // Refractive Godavari River water flowing around the rising masonry construction!
    Stage liquid(s.w, s.h, s.ss, s.t, 'w');
    liquid.grid(42, 42, WATER, [&](float u, float v) {
        float x = mix(-9.f, 9.f, u), z = mix(-11.f, 1.8f, v);
        float y = .08f + .035f * sn(x * 1.8f + f * .14f) + .022f * cs(z * 2.2f - f * .12f);
        return Point({x, y, z}, turquoise, u, v);
    });
    compositeLiquid(s, liquid, [&](V p, V ray) { return skyDay(p, ray, .15f); }, 1.05f, .36f);

    contact(s, .30f, .011f);
    applyDOF(s, 11.f, 22.f, .60f);
    print(s, .15f, .25f, 2.5f, .055f);
}

// ============================================================================
// SHOT 08 (Frames 1282..1386 | 53.42s - 57.75s): SKEPTICAL OFFICERS VS COTTON
// 53.45-55.55: "Chala mandi officers idi dabbu waste annaru."
// 56.10-56.95: "Kani Cotton aagaledu."
// ============================================================================
inline void shot08_opposition(Stage& s, float f) {
    // 53.42s -> f=0; "Kani Cotton aagaledu" hits at f=64 (56.10s)!
    float resolve = S(54, 88, f);
    float dismiss = window(6, 22, 48, 66, f);

    // Pure Style #159 striped blue-and-ivory awning framing!
    V eye = mix(V(-.35f, 2.05f, 3.85f), V(.85f, 1.85f, 2.95f), resolve);
    V focus = mix(V(-.05f, 1.45f, -.15f), V(.58f, 1.52f, .05f), resolve);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.32f);

    s.shadows(1024, {-4.5f, 8.f, 3.5f}, {0, 1.4f, 0}, .72f);
    Lights l;
    l.key = unit(V(-4.f, 8.f, 3.f));
    l.direct = {1.0f, .87f, .65f};
    l.fill = {.38f, .42f, .51f};
    l.rim = {.28f, .44f, .56f};

    // Flagstone field terrace + distant river & rising Anicut visible behind them!
    s.grid(16, 16, ROAD, straw, 1, 1, [&](float u, float v) {
        return V((u - .5f) * 12.f, 0, (v - .5f) * 10.f);
    });
    // Distant Anicut masonry silhouette behind the terrace
    s.box({0, .9f, -5.8f}, {12.f, 1.8f, 1.2f}, stoneCol * .92f, STONE);

    // SIGNATURE STYLE-159 STRIPED BLUE & IVORY FIELD AWNING OVERHEAD!
    stripedAwning(s, pose({0, 2.85f, -.15f}), 4.2f, 2.8f, f, blue, ivory, 12, true);

    // Heavy teak drafting table between the skeptical officers and Cotton
    s.box({0, .86f, -.05f}, {2.1f, .10f, 1.15f}, wood, WOOD);
    for (float dx : {-.92f, .92f}) for (float dz : {-.46f, .46f})
        s.box({dx, .42f, dz - .05f}, {.09f, .84f, .09f}, wood * .85f, WOOD);
    // Unrolled Dowleswaram Anicut engineering blueprint on the table!
    s.box({.15f, .925f, -.02f}, {1.25f, .016f, .78f}, ivory * 1.02f, CLOTH);
    // Drawn turquoise river & brick dam lines on blueprint
    s.box({.15f, .936f, -.02f}, {1.05f, .008f, .16f}, blue * 1.2f, PAINT);
    s.box({.15f, .938f, -.02f}, {.10f, .010f, .56f}, melon, PAINT);
    // Brass compass & stacks of gold coins (ledger) on the officer's side
    s.box({-.68f, .93f, .08f}, {.34f, .04f, .42f}, velour * .85f, WOOD); // red ledger book
    for (int i = 0; i < 4; i++)
        rod(s, {-.42f + .08f * (i % 2), .92f, -.18f + .09f * (i / 2)}, {-.42f + .08f * (i % 2), .99f + .03f * i, -.18f + .09f * (i / 2)}, .028f, .028f, saffron, GOLD, 10);

    // TWO SKEPTICAL EAST INDIA COMPANY OFFICERS on the left — both cleanly visible in 9:16 frame!
    for (int o = 0; o < 2; o++) {
        Look m = lookOfficer();
        if (o == 1) { m.shirt = rgb(0x213548); m.hair = rgb(0x7c746e); } // second officer in navy coat
        m.raise = .5f * dismiss;
        m.mouth = .4f * dismiss * (0.5f + 0.5f * sn(f * .45f + o));
        V root(o == 0 ? -.42f : -.96f, .92f, o == 0 ? -.76f : -.48f);
        float shake = .26f * sn(f * .28f + o) * dismiss;
        Frame bf = pose(root, o == 0 ? .45f : .85f, .04f, 0);
        body(s, bf, m);
        head(s, bf.child(pose({0, .70f, .02f}, shake, .08f)), m);
        for (float d : {-1.f, 1.f}) {
            V foot = root + V(d * .15f, -.86f, .05f);
            leg(s, m, root + X * (.09f * d), foot, V(.3f, 0, .9f));
            shoe(s, pose(foot, o == 0 ? .65f : 1.15f), m.boots);
        }
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V wL = arm(s, m, shL, bf(-.22f, .18f, .18f), bf.dir(V(-.6f, -.5f, 0)));
        palm(s, wL, bf.dir(V(0, -.05f, .10f)), Y, -1, m, .3f);
        // Dismissive hand wave toward the ledger/blueprint!
        V waveP = bf(V(.22f + .16f * sn(f * .24f + o) * dismiss, .28f + .18f * dismiss, .42f));
        V wR = arm(s, m, shR, waveP, bf.dir(V(.6f, -.4f, 0)));
        palm(s, wR, bf.dir(V(.06f, .08f, .12f)), Y, 1, m, .10f, .65f);
    }

    // SIR ARTHUR COTTON on the right — unshaken, planting hand firmly on blueprint & stepping forward!
    {
        Look c = lookCotton();
        c.smile = .12f * resolve;
        V root(.76f + .10f * resolve, .94f, -.25f + .18f * resolve);
        Frame bf = pose(root, mix(-.95f, -.38f, resolve), .06f - .09f * resolve, 0);
        body(s, bf, c);
        head(s, bf.child(pose({0, .70f, .02f}, -.15f * (1.f - resolve), -.06f * resolve)), c);
        for (float d : {-1.f, 1.f}) {
            V foot = root + V(d * .16f, -.88f, d * .06f);
            leg(s, c, root + X * (.09f * d), foot, V(-.2f, 0, .9f));
            shoe(s, pose(foot, -.55f), c.boots);
        }
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        // Left hand planted firmly on the Anicut blueprint!
        V wL = arm(s, c, shL, V(.35f, .96f, -.04f), bf.dir(V(-.6f, -.4f, -.2f)));
        palm(s, wL, V(-.12f, -.03f, -.02f), Y, -1, c, .15f, .35f);
        // Right hand raises decisively on "Kani Cotton aagaledu!" (f > 56) pointing forward toward construction!
        V wR = arm(s, c, shR, mix(bf(.24f, .20f, .16f), bf(.22f, .54f, .44f), resolve), bf.dir(V(.6f, -.3f, 0)));
        palm(s, wR, bf.dir(V(0, .06f, .14f)), Y, 1, c, .20f);
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(172, 198, 208), -7.f, -20.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .12f); });

    contact(s, .32f, .012f);
    applyDOF(s, 7.5f, 14.f, .68f);
    print(s, .15f, .26f, 2.6f, .057f);
}

// ============================================================================
// SHOT 09 (Frames 1386..1528 | 57.75s - 63.67s): 1852 ANICUT READY & SLUICE RUSH!
// 57.80-59.40: "1852 ki anicut ready."
// 60.25-62.90: "Godavari neeru canals lo, polalloki parugettindi."
// ============================================================================
inline void shot09_anicut_open(Stage& s, float f) {
    // EXACT AUDIO SYNC:
    // f = 0..42 (57.75-59.50s): Majestic finished Dowleswaram Anicut gleaming in sun; workers turning sluice wheels.
    // f = 42..65 (59.50-60.46s): Timber sluice gates lift!
    // f = 60..142 (60.25-63.67s): "Godavari neeru canals lo, polalloki parugettindi" -> MASSIVE STYLE-159 WATER RUSH!
    float gateOpen = S(36, 76, f);
    float follow = S(42, 128, f);
    float canalRush = S(58, 134, f);

    // Signature Style-159 tracking camera: lowers from high view of the gleaming Anicut crest to dramatic waterfall & rushing canal profile!
    V eye = mix(V(-2.2f, 4.95f, 6.2f), V(2.15f, 2.85f, 5.65f), follow);
    V focus = mix(V(0, 1.55f, -.65f), V(.15f, .88f, 1.65f), follow);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.24f + .08f * follow);

    s.shadows(1024, {-6.5f, 10.f, 4.5f}, {0, 1.4f, 0}, .58f);
    Lights l;
    l.key = unit(V(-4.5f, 8.2f, 3.5f));
    l.direct = {1.02f, .88f, .65f};
    l.fill = {.38f, .44f, .53f};
    l.rim = {.30f, .48f, .62f};

    // Stone-lined lower irrigation canal channel & lush riverbank walls!
    s.grid(36, 36, STONE, [&](float u, float v) {
        float x = mix(-8.f, 8.f, u), z = mix(-9.f, 8.5f, v);
        float wall = S(1.9f, 2.65f, abs(x));
        float y = mix(-.25f, 1.55f, wall) + .05f * fbm(x * .6f, z * .6f);
        V col = wall > .45f ? mix(stoneCol, olive * .85f, S(2.8f, 4.8f, abs(x))) : darkStone * 1.1f;
        return Point({x, y, z}, col, u * 4.f, v * 4.f);
    });

    // MAJESTIC COMPLETED DOWLESWARAM ANICUT ARCHED MASONRY BARRAGE!
    // Left & right wing piers + 3 monumental masonry arches spanning the spillway
    for (int p = -2; p <= 2; p++) {
        float px = p * 1.85f;
        s.box({px, 1.65f, -.95f}, {.62f, 3.3f, 2.0f}, stoneCol * 1.04f, STONE);
        // Ornamental Victorian stone finial cap
        s.box({px, 3.38f, -.95f}, {.76f, .18f, 2.15f}, ivory * .92f, STONE);
        s.egg({px, 3.62f, -.95f}, {.22f, .20f, .22f}, brass * .95f, GOLD, 10, 6);
    }
    // Masonry crest sill & arched walkway bridge across top of Anicut
    s.box({0, .82f, -1.0f}, {7.8f, 1.64f, 1.75f}, stoneCol * .96f, STONE);
    s.box({0, 3.12f, -.95f}, {8.2f, .36f, 1.65f}, stoneCol * 1.06f, STONE);
    // Decorative stone balustrade along the Anicut top bridge
    for (int i = -10; i <= 10; i++)
        rod(s, {i * .36f, 3.30f, -.22f}, {i * .36f, 3.68f, -.22f}, .035f, .030f, ivory * .92f, STONE, 6);
    s.box({0, 3.70f, -.22f}, {7.6f, .08f, .12f}, ivory * .95f, STONE);

    // TWO LIFTING TIMBER & IRON SLUICE GATES (center-left & center-right bays)!
    for (float gx : {-.925f, .925f}) {
        float liftY = 1.92f + 1.05f * gateOpen;
        s.box({gx, liftY, -.55f}, {1.28f, .92f, .14f}, wood * .82f, WOOD);
        // Iron bracing bands on sluice gate
        for (float dy : {-.28f, 0.f, .28f})
            s.box({gx, liftY + dy, -.46f}, {1.26f, .07f, .04f}, jet * 1.15f, STEEL);
        // Vertical iron lift screw rising up to winch wheel on the bridge!
        rod(s, {gx, liftY + .45f, -.55f}, {gx, 3.95f, -.55f}, .038f, .038f, jet * 1.2f, STEEL, 8);
        // Spinning iron winch wheel on top bridge
        float spin = gateOpen * tau * 2.5f;
        s.ring({gx, 3.82f, -.55f}, X * .26f, Z * .26f, .024f, brass, GOLD, 18, 5);
        for (int k = 0; k < 4; k++) {
            float a = spin + k * pi * .5f;
            rod(s, {gx, 3.82f, -.55f}, {gx + .26f * cs(a), 3.82f, -.55f + .26f * sn(a)}, .014f, .014f, brass, GOLD, 6);
        }
    }

    // Palm trees flanking the glorious Anicut banks
    palmTree(s, {-4.4f, 1.55f, -2.5f}, 5.5f, .5f, .2f, f, 41);
    palmTree(s, {4.6f, 1.55f, -2.2f}, 5.8f, -.6f, .2f, f, 42);

    // Celebratory workers & Sir Arthur Cotton on the top bridge / stone embankment cheering as water rushes out!
    {
        Look c = lookCotton();
        c.smile = .55f;
        V root(2.85f, 2.42f, 1.15f);
        Frame bf = pose(root, -1.15f, -.04f, 0);
        body(s, bf, c);
        head(s, bf.child(pose({0, .70f, .02f}, .18f * follow, -.04f)), c);
        for (float d : {-1.f, 1.f}) {
            V foot(2.85f + .08f * d, 1.56f, 1.15f + .15f * d);
            leg(s, c, root + Z * (.09f * d), foot, V(-.8f, 0, d * .2f));
            shoe(s, pose(foot, -1.1f), c.boots);
        }
        V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
        V wL = arm(s, c, shL, bf(-.20f, .18f, .16f), bf.dir(V(-.6f, -.5f, 0)));
        palm(s, wL, bf.dir(V(0, -.06f, .10f)), Y, -1, c, .3f);
        V wR = arm(s, c, shR, mix(bf(.20f, .25f, .22f), bf(.22f, .78f, .25f), canalRush), bf.dir(V(.6f, .1f, 0)));
        palm(s, wR, bf.dir(V(0, .12f, .04f)), Y, 1, c, .1f);
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(184, 214, 224), -10.f, -28.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .12f); });

    // ========================================================================
    // SIGNATURE STYLE #159 HYDROSTATIC SPILLWAY CASCADE + RUSHING CANAL!
    // ========================================================================
    static const WeirHistory anicutHist(36.f, 76.f, 1.66f, .52f);
    Stage liquid(s.w, s.h, s.ss, s.t, 'w');

    // Upstream high Godavari reservoir brimming behind the Anicut
    liquid.grid(36, 22, WATER, [&](float u, float v) {
        float x = mix(-6.5f, 6.5f, u), z = mix(-9.f, -.75f, v);
        float y = 2.28f + .028f * sn(x * 2.2f + f * .14f) + .020f * cs(z * 2.5f + f * .12f);
        return Point({x, y, z}, blue * 1.05f, u, v);
    });

    // TWO MASSIVE STYLE-159 BACKTRACKED WATERFALL SHEETS pouring through both lifted sluice gates!
    emitWeirCascade(liquid, anicutHist, f, -1.52f, -.32f, -.42f, .18f, 3.0f, 110);
    emitWeirCascade(liquid, anicutHist, f, .32f, 1.52f, -.42f, .18f, 3.0f, 110);

    // Rushing foaming irrigation canal surging forward toward the viewer ("canals lo, polalloki parugettindi!")
    if (canalRush > .01f) {
        float frontZ = mix(.55f, 8.2f, canalRush);
        liquid.grid(38, 46, WATER, [&](float u, float v) {
            float x = mix(-1.95f, 1.95f, u), z = mix(.2f, frontZ, v);
            float surge = .12f * sn(z * 2.8f - f * .42f + x * 1.4f) + .05f * cs(x * 5.2f + z * 3.1f);
            float frontCurl = .14f * sn(pi * S(.75f, 1.f, v));
            float y = .16f + .26f * canalRush + surge * canalRush + frontCurl;
            V col = mix(turquoise * 1.08f, ivory * .95f, .45f * S(.82f, 1.f, v));
            return Point({x, y, z}, col, u, v);
        });
    }

    compositeLiquid(s, liquid, [&](V p, V ray) { return skyDay(p, ray, .12f); }, 1.25f, .36f);

    contact(s, .30f, .011f);
    applyDOF(s, 11.f, 22.f, .60f);
    print(s, .16f, .25f, 2.5f, .057f);
}

// ============================================================================
// SHOT 10 (Frames 1528..1793 | 63.67s - 74.71s): DRY LAND TO LUSH RICE BOWL!
// 63.70-66.25: "Endipoyina bhoomi antha pachani vari polaluga maarindi."
// 66.90-69.70: "Ippudu daadapu 10 lakh ekaralu ee neetitho pandutunnayi."
// 70.60-73.75: "Anduke Godavari delta ni Rice Bowl of Andhra Pradesh antaru."
// ============================================================================
inline void shot10_rice_bowl(Stage& s, float f) {
    // 0..75: Water tongue floods in & green shoots sprout across cracked soil!
    // 75..165: Camera cranes majestically up over vast emerald delta & canals (10 lakh acres)!
    // 165..265: Golden-green Rice Bowl panorama with joyful farmers harvesting golden sheaves!
    float bloom = S(8, 95, f);
    float rise = S(68, 175, f);
    float glide = S(160, 260, f);

    V eye = mix(V(-1.2f, 1.75f, 4.45f), V(1.65f, 3.85f, 6.45f), rise);
    eye = mix(eye, V(2.45f, 3.25f, 5.25f), glide);
    V focus = mix(V(0, .55f, -.5f), V(-.15f, .75f, -1.8f), rise);
    focus = mix(focus, V(-.35f, .95f, -.65f), glide);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.25f);

    s.shadows(1024, {-6.5f, 10.f, 5.f}, {0, .8f, 0}, .52f);
    Lights l;
    l.key = unit(V(-5.f, 8.f, 4.f));
    l.direct = {1.05f, .90f, .64f};
    l.fill = {.38f, .46f, .50f};
    l.rim = {.34f, .52f, .50f};

    // Terraced Godavari delta fields transforming from parched brown soil -> lush smooth emerald green carpet!
    s.grid(42, 42, LEAF, [&](float u, float v) {
        float x = mix(-10.f, 10.f, u), z = mix(-14.f, 7.f, v);
        float inCanal = S(.85f, .52f, abs(x - .45f * sn(z * .25f)));
        float bund = .14f * g(frac((z + 14.f) / 4.2f), .5f, .05f) * (1.f - inCanal);
        float waveGrow = S(mix(-5.f, 6.f, bloom), mix(-8.f, 3.f, bloom), z - abs(x) * .45f);
        float y = mix(.05f, -.32f, inCanal) + bund + .06f * fbm(x * .4f, z * .4f);
        V col = mix(dryEarth * .92f, mix(paddy * .92f, lushGreen * 1.15f, .45f + .35f * value(x * 2.f, z * 2.f)), waveGrow);
        return Point({x, y, z}, col, u * 4.f, v * 4.f);
    });

    // Dense lush emerald-gold rice paddy field grid!
    for (int iz = -10; iz <= 5; iz++) {
        for (int ix = -6; ix <= 6; ix++) {
            float px = ix * .78f + randpm(ix, iz) * .24f;
            float pz = iz * .78f + randpm(iz, ix) * .24f;
            if (abs(px - .45f * sn(pz * .25f)) < .92f) continue; // keep canal clear
            float delay = (abs(px) * 4.0f + (pz + 6.f) * 3.0f);
            float gr = S(delay, delay + 42.f, f);
            paddyClump(s, {px, .05f, pz}, gr, f, ix * 31 + iz * 17);
        }
    }

    // Lush coconut palm groves framing the Godavari delta horizon!
    palmTree(s, {-5.5f, .1f, -6.2f}, 5.6f, .6f, .2f, f, 51);
    palmTree(s, {-3.2f, .1f, -9.8f}, 6.0f, -.4f, .3f, f, 52);
    palmTree(s, {4.8f, .1f, -5.8f}, 5.4f, -.5f, .2f, f, 53);
    palmTree(s, {6.2f, .1f, -9.4f}, 5.8f, .5f, -.2f, f, 54);
    palmTree(s, {0.5f, .1f, -11.5f}, 6.2f, .3f, .2f, f, 55);

    // Joyful Godavari farmers harvesting lush golden paddy sheaves on the right & left fields!
    for (int k = 0; k < 2; k++) {
        bool isW = (k == 1);
        Look m = isW ? lookWoman(0) : lookFarmer(3);
        m.smile = .65f;
        V base(k == 0 ? -1.85f : 1.95f, .08f, k == 0 ? .85f : -.45f);
        V root = base + V(0, .88f, 0);
        float sway = .08f * sn(f * .08f + k * 2.f);
        Frame bf = pose(root, k == 0 ? .75f : -.85f, .06f, sway);
        body(s, bf, m);
        head(s, bf.child(pose({0, .70f, .02f}, k == 0 ? -.15f : .18f, -.05f)), m);
        for (float d : {-1.f, 1.f}) {
            V foot = base + V(d * .16f, .06f, .04f);
            leg(s, m, root + X * (.09f * d), foot, V(d * .2f, 0, .9f));
        }
        // Holding bundled golden paddy harvest sheaf!
        V sheafP = bf(V(k == 0 ? .18f : -.18f, .26f, .26f));
        for (float d : {-1.f, 1.f}) {
            V sh = bf(.18f * d, .47f, 0);
            V wr = arm(s, m, sh, sheafP + bf.dir(V(d * .14f, .02f, .04f)), bf.dir(V(d * .6f, -.4f, 0)));
            palm(s, wr, bf.dir(V(-d * .05f, .04f, .08f)), Y, d, m, .75f);
        }
        // Sculpted fan-shaped golden rice harvest bundle (sheaf of drooping stalks tied with straw band!)
        float sheafGrow = S(55, 115, f);
        if (sheafGrow > .05f) {
            for (int st = 0; st < 11; st++) {
                float a = tau * st / 11.f;
                V topOff = V(.18f * cs(a) + .12f, .42f, .14f * sn(a) + .05f) * sheafGrow;
                V botOff = V(.08f * cs(a) - .10f, -.22f, .06f * sn(a)) * sheafGrow;
                rod(s, sheafP + botOff, sheafP + topOff, .016f, .022f, st % 2 ? saffron * 1.05f : straw * 1.08f, LEAF, 5);
            }
            s.ring(sheafP, X * .09f * sheafGrow, Z * .09f * sheafGrow, .018f, melon, CLOTH, 14, 4); // tie band
        }
    }

    s.developWithSky([&](Surface a, int, int) {
        return shadeSurface(s, l, a, V(190, 218, 212), -10.f, -28.f);
    }, [&](V p, V ray) { return skyDay(p, ray, .18f); });

    // Sparkling turquoise irrigation canal winding right down the center of the emerald fields!
    Stage liquid(s.w, s.h, s.ss, s.t, 'w');
    float waterReach = mix(-4.5f, 7.2f, S(0, 62, f));
    liquid.grid(26, 48, WATER, [&](float u, float v) {
        float z = mix(-14.f, waterReach, v);
        float cx = .45f * sn(z * .25f);
        float x = cx + (u - .5f) * 1.55f;
        float y = .04f + .022f * sn(z * 2.5f - f * .24f) + .014f * cs(x * 4.f + f * .16f);
        return Point({x, y, z}, turquoise * 1.08f, u, v);
    });
    compositeLiquid(s, liquid, [&](V p, V ray) { return skyDay(p, ray, .18f); }, 1.1f, .38f);

    contact(s, .28f, .011f);
    applyDOF(s, 11.f, 22.f, .58f);
    print(s, .16f, .24f, 2.5f, .055f);
}

// ============================================================================
// SHOT 11 (Frames 1793..1992 | 74.71s - 83.00s): COTTON MUSEUM & COTTON DORA!
// 74.75-78.95: "Dowleswaram Cotton Museum lo, aayana vaadina tools, anicut model ippatiki chudochu."
// 79.85-82.20: "Raithulu aayanni ippatiki Cotton Dora ani pilustharu."
// ============================================================================
inline void shot11_museum_dora(Stage& s, float f) {
    // Clean visual cut at f=114 (79.46s, right in the 0.9s silence before "Raithulu aayanni...")!
    bool isStatue = (f >= 114.f);

    if (!isStatue) {
        // PART A (f=0..113 | 74.71-79.46s): DOWLESWARAM COTTON MUSEUM HALL
        float pan = S(6, 106, f);
        V eye = mix(V(-1.25f, 1.88f, 2.55f), V(1.15f, 1.82f, 2.35f), pan);
        V focus = mix(V(-.35f, 1.12f, -.08f), V(.35f, 1.14f, -.12f), pan);
        s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.32f);

        s.shadows(1024, {-3.5f, 6.f, 4.f}, {0, 1.1f, 0}, .75f);
        Lights l;
        l.key = unit(V(-3.2f, 6.2f, 3.8f));
        l.direct = {1.04f, .88f, .64f};
        l.fill = {.40f, .42f, .48f};
        l.rim = {.34f, .45f, .52f};

        // Warm heritage museum timber floor & arched colonial gallery wall
        s.grid(14, 14, ROAD, wood * .85f, 1, 1, [&](float u, float v) {
            return V((u - .5f) * 9.f, 0, (v - .5f) * 7.f);
        });
        s.box({0, 2.3f, -1.65f}, {9.f, 4.8f, .25f}, rgb(0xe4d5b6), BRICK);
        // Framed archival Cotton portrait hanging on museum gallery wall behind display!
        cottonPortrait(s, pose({0, 2.15f, -1.48f}), 1.15f, false);

        // Polished Teak Museum Display Table
        s.box({0, .88f, -.10f}, {2.65f, .10f, 1.35f}, wood * .82f, WOOD);
        for (float dx : {-1.15f, 1.15f}) for (float dz : {-.52f, .52f})
            s.box({dx, .42f, dz - .10f}, {.10f, .84f, .10f}, wood * .72f, WOOD);
        // Deep blue velvet display mat
        s.box({0, .94f, -.10f}, {2.45f, .02f, 1.16f}, jet * 1.15f, CLOTH);

        // LEFT HALF OF TABLE: Sir Arthur Cotton's Antique Brass Surveying Tools!
        // Brass theodolite head
        {
            V tp(-.72f, .96f, -.05f);
            rod(s, tp, tp + Y * .10f, .12f, .11f, brass, GOLD, 16);
            for (float d : {-1.f, 1.f}) rod(s, tp + V(d * .07f, .08f, 0), tp + V(d * .07f, .28f, 0), .016f, .014f, brass, GOLD, 8);
            s.ring(tp + V(.08f, .26f, 0), Y * .095f, Z * .095f, .011f, brass * 1.1f, GOLD, 22, 5);
            rod(s, tp + V(0, .26f, -.22f), tp + V(0, .26f, .26f), .026f, .038f, brass * 1.08f, GOLD, 14);
        }
        // Brass drafting compass / dividers & wooden parallel ruler & open survey journal
        rod(s, {-1.05f, .96f, .25f}, {-.82f, .97f, .05f}, .010f, .006f, brass, GOLD, 6);
        rod(s, {-1.05f, .96f, .25f}, {-.78f, .97f, .28f}, .010f, .006f, brass, GOLD, 6);
        s.bead({-1.05f, .97f, .25f}, .020f, brass, GOLD, 8);
        s.box({-.42f, .965f, .26f}, {.34f, .025f, .24f}, ivory * .98f, CLOTH, pose({}, .18f)); // open engineering journal

        // RIGHT HALF OF TABLE: Detailed Miniature Scale 3D Model of the DOWLESWARAM ANICUT!
        {
            Local mod(s, pose({.48f, .96f, -.08f}, -.15f));
            // Wooden base plinth
            s.box({0, .03f, 0}, {1.28f, .06f, .88f}, wood * 1.05f, WOOD);
            // Miniature sandy riverbed & miniature green delta banks
            s.box({0, .07f, -.18f}, {1.18f, .03f, .44f}, straw * .95f, SAND);
            s.box({0, .07f, .22f}, {1.18f, .03f, .36f}, paddy * 1.05f, LEAF);
            // Miniature turquoise glass Godavari river & branching miniature canals!
            s.box({0, .092f, -.18f}, {1.16f, .02f, .38f}, turquoise * 1.1f, GLASS);
            for (float cx : {-.34f, 0.f, .34f})
                s.box({cx, .090f, .22f}, {.10f, .02f, .36f}, turquoise * 1.12f, GLASS);
            // Miniature white/stone Dowleswaram Anicut arched barrage across the model!
            s.box({0, .14f, .02f}, {1.12f, .10f, .11f}, ivory * .94f, STONE);
            for (int p = -4; p <= 4; p++) {
                s.box({p * .125f, .18f, .02f}, {.04f, .14f, .14f}, stoneCol * 1.08f, STONE);
            }
            s.box({0, .24f, .02f}, {1.14f, .025f, .09f}, ivory, STONE); // miniature roadway bridge!
        }

        s.developWithSky([&](Surface a, int, int) {
            return shadeSurface(s, l, a, V(184, 168, 148), -6.f, -18.f);
        }, [&](V p, V ray) { return skyDay(p, ray, .25f); });

        contact(s, .30f, .012f);
        applyDOF(s, 4.2f, 8.5f, .62f);
        print(s, .17f, .25f, 2.4f, .055f);
    } else {
        // PART B (f=114..198 | 79.46-83.00s): SUNLIT BRONZE STATUE OF COTTON DORA & GRATEFUL FARMERS!
        float f2 = f - 114.f;
        float hero = S(0, 76, f2);

        // Heroic upward orbit framing the marigold-garlanded Cotton Dora statue with farmers offering Namaskaram!
        V eye = mix(V(-1.45f, 1.95f, 4.65f), V(.95f, 2.25f, 3.95f), hero);
        V focus = mix(V(0, 2.05f, 0), V(0, 2.28f, 0), hero);
        s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.28f);

        s.shadows(1024, {-5.5f, 9.5f, 4.5f}, {0, 1.6f, 0}, .60f);
        Lights l;
        l.key = unit(V(-4.5f, 8.2f, 3.8f));
        l.direct = {1.06f, .88f, .60f};
        l.fill = {.38f, .44f, .52f};
        l.rim = {.36f, .50f, .58f};

        // Sunlit stone plaza surrounded by lush green delta lawns & palms
        s.grid(16, 16, ROAD, straw, 1, 1, [&](float u, float v) {
            return V((u - .5f) * 14.f, 0, (v - .5f) * 14.f);
        });
        palmTree(s, {-3.8f, 0, -4.2f}, 5.5f, .5f, .2f, f, 61);
        palmTree(s, {4.1f, 0, -4.6f}, 5.8f, -.6f, .2f, f, 62);
        // Striped Style-159 courtyard pavilion awning visible in background left!
        stripedAwning(s, pose({-4.2f, 2.9f, -1.8f}, .55f), 2.8f, 1.8f, f, blue, ivory, 8, true);

        // HEROIC BRONZE STATUE OF SIR ARTHUR COTTON ("Cotton Dora") with saffron marigold garland!
        cottonStatue(s, pose({0, 0, -.15f}));

        // Two grateful Godavari farmers framed cleanly inside the 9:16 shot with folded hands (Namaskaram)!
        for (int k = 0; k < 2; k++) {
            bool isW = (k == 1);
            Look m = isW ? lookWoman(0) : lookFarmer(0);
            m.smile = .70f;
            float sx = k == 0 ? -.96f : .96f;
            V root(sx, .92f, .72f);
            Frame bf = pose(root, k == 0 ? 2.15f : -2.15f, -.04f, 0);
            body(s, bf, m);
            head(s, bf.child(pose({0, .70f, .02f}, 0, -.26f)), m); // looking warmly up at Cotton Dora!
            for (float d : {-1.f, 1.f}) {
                V foot(sx + d * .12f, .06f, .78f + d * .08f);
                leg(s, m, root + X * (.08f * d), foot, V(-sx * .4f, 0, -.6f));
                shoe(s, pose(foot, k == 0 ? 2.1f : -2.1f), m.skin * .9f, m.skin, false);
            }
            // Folded hands in Namaskaram
            V nam = bf(V(0, .39f, .28f));
            for (float d : {-1.f, 1.f}) {
                V sh = bf(.18f * d, .47f, 0);
                V wr = arm(s, m, sh, nam + X * (.016f * d), bf.dir(V(d * .5f, -.7f, -.1f)));
                palm(s, wr, bf.dir(V(-d * .03f, .14f, .06f)), Y, d, m, .05f, .12f);
            }
        }

        s.developWithSky([&](Surface a, int, int) {
            return shadeSurface(s, l, a, V(194, 218, 224), -8.f, -24.f);
        }, [&](V p, V ray) { return skyDay(p, ray, .22f); });

        contact(s, .30f, .012f);
        applyDOF(s, 8.f, 16.f, .60f);
        print(s, .17f, .25f, 2.5f, .055f);
    }
}

// ============================================================================
// SHOT 12 (Frames 1992..2111 | 83.00s - 87.96s): FINAL MEAL — ANNAM & GRATITUDE
// 83.05-85.10: "Next time meeru annam tinetappudu gurthupettukondi."
// 85.85-87.85: "Aa annam lo konchem Cotton kastam kuda undi."
// ============================================================================
inline void shot12_final_meal(Stage& s, float f) {
    // 0..56 (83.00-85.33s): Intimate warm shot of steaming snowy white rice on fresh banana leaf / brass plate.
    // 56..119 (85.33-87.96s): Warm hand reaches gently & pauses in quiet gratitude as camera tilts gently up
    // revealing sunlit Cotton Dora portrait on the warm wall behind + soft golden closing fade!
    float tilt = S(42, 102, f);
    float reach = S(18, 66, f);
    float fadeOut = S(104, 118, f);

    V eye = mix(V(.12f, 1.62f, 1.65f), V(.04f, 1.48f, 1.88f), tilt);
    V focus = mix(V(0, .92f, .02f), V(0, 1.38f, -.52f), tilt);
    s.cam = View(s.w * s.ss, s.h * s.ss, eye, focus, 1.36f);

    s.shadows(1024, {-3.5f, 5.5f, 3.5f}, {0, 1.0f, 0}, .72f);
    Lights l;
    l.key = unit(V(-3.2f, 5.2f, 3.2f));
    l.direct = {1.08f, .88f, .60f}; // Golden afternoon sunlight
    l.fill = {.40f, .38f, .44f};
    l.rim = {.38f, .48f, .52f};

    // Warm sunlit teak dining table
    s.box({0, .82f, .05f}, {2.4f, .10f, 1.65f}, wood * .90f, WOOD);
    // Warm cream wall behind with open sunlit window on left (showing green Godavari fields)
    s.box({0, 2.2f, -.95f}, {7.f, 4.4f, .20f}, rgb(0xe8d9b8), BRICK);
    // Sunlit Portrait of Sir Arthur Cotton with fresh marigold garland on the warm wall behind!
    cottonPortrait(s, pose({0, 1.72f, -.80f}), .95f, true);
    // Glowing brass lamp on side shelf
    brassLamp(s, pose({-.72f, .87f, -.52f}), f, .68f);

    // Traditional Polished Brass Thali Plate & Fresh Green Banana Leaf!
    V plateC(0, .88f, .08f);
    rod(s, plateC, plateC + Y * .035f, .30f, .34f, brass * 1.12f, GOLD, 28);
    // Fresh glossy emerald banana leaf laid across the brass plate
    s.grid(22, 12, LEAF, paddy * .92f, 1, 1, [&](float u, float v) {
        float a = (u - .5f) * 2.f, b = (v - .5f) * 2.f;
        float r = sqrt(a * a + b * b);
        float edge = sat(1.f - sq(r));
        return plateC + V(a * .32f, .038f + .012f * (1.f - edge) + .005f * sn(a * 16.f), b * .25f);
    });

    // MOUND OF STEAMING SNOWY-WHITE RICE (ANNAM) sculpted from soft organic clusters + grains!
    V riceC = plateC + V(-.02f, .05f, .02f);
    s.egg(riceC + Y * .035f, {.175f, .095f, .155f}, rgb(0xfffaf0), RICE, 20, 12);
    for (int i = 0; i < 65; i++) {
        float a = noise(i, 1) * tau, rad = .15f * sqrt(noise(i, 2));
        float rx = rad * cs(a), rz = rad * sn(a) * .88f;
        float ry = .092f * sqrt(max(0.f, 1.f - (rx * rx + rz * rz) / .034f));
        s.egg(riceC + V(rx, ry + .025f, rz), {.018f, .011f, .010f}, rgb(0xfffdf6), RICE, 6, 4, pose({}, noise(i, 3) * tau, .3f));
    }
    // Small brass katori bowls of golden dal & pickle beside the rice on the thali
    rod(s, plateC + V(.17f, .035f, -.11f), plateC + V(.17f, .095f, -.11f), .055f, .068f, brass, GOLD, 16);
    s.egg(plateC + V(.17f, .090f, -.11f), {.058f, .012f, .058f}, saffron * 1.05f, PAINT, 12, 6);
    rod(s, plateC + V(-.18f, .035f, -.12f), plateC + V(-.18f, .090f, -.12f), .050f, .062f, brass, GOLD, 16);
    s.egg(plateC + V(-.18f, .086f, -.12f), {.052f, .012f, .052f}, melon * .92f, PAINT, 12, 6);
    // Brass tumbler of clear water beside the plate
    rod(s, plateC + V(.42f, 0, -.05f), plateC + V(.42f, .18f, -.05f), .052f, .064f, brass * 1.1f, GOLD, 18);

    // Delicate slender curling wisps of warm steam rising gently from the hot rice (no solid balls!)
    for (int i = 0; i < 4; i++) {
        float ph = frac(f * .014f + i * .25f);
        float alpha = sn(pi * ph);
        V baseS = riceC + V((i - 1.5f) * .052f, .11f + .06f * ph, (i % 2 - .5f) * .04f);
        s.tube(10, 4, DUST, rgb(0xfff5e4), [&](float u) {
            float y = u * .24f * (.4f + .6f * alpha);
            float sway = .024f * sn(u * 5.2f - f * .14f + i * 1.9f) * u;
            return baseS + V(sway, y, .012f * cs(u * 4.f + i));
        }, [&](float u) { return .0038f * sn(pi * u) * alpha; });
    }

    // Warm sculpted hand gently reaching toward the rice and pausing with heartfelt reverence!
    {
        Look m = lookFarmer(1);
        m.sleeve = .35f;
        V shoulder(.62f, 1.32f, .72f);
        V handTarget = mix(V(.42f, 1.14f, .52f), V(.16f, 1.02f, .18f), reach);
        V wr = arm(s, m, shoulder, handTarget, V(.6f, -.3f, .2f));
        palm(s, wr, V(-.11f, -.05f, -.08f), Y, 1, m, .35f + .15f * reach, .25f);
    }

    s.developWithSky([&](Surface a, int, int) {
        V c = shadeSurface(s, l, a, V(188, 162, 134), -5.f, -15.f);
        // Soft warm lamp glow
        V lampP(-.72f, 1.15f, -.52f);
        float d2 = dot(a.p - lampP, a.p - lampP) + .22f;
        if (a.mat != FLAME) c += a.c * V(.85f, .55f, .22f) * min(.42f / d2, .85f);
        return c;
    }, [&](V p, V ray) { return skyDay(p, ray, .30f); });

    contact(s, .30f, .012f);
    applyDOF(s, 3.0f, 6.2f, .52f);
    print(s, .19f, .28f, 2.3f, .06f);

    // Gentle warm golden fade to black in the last 0.6 seconds after the final word finishes
    if (fadeOut > .001f) {
        float keep = 1.f - fadeOut;
        for (auto& c : s.color) c *= keep;
    }
}

} // namespace shots
