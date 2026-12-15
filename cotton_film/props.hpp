#pragma once
// Shared 3D Props, Environment, Hydrostatic Weir Spillway, and Style-159 Shaders
#include "people.hpp"

namespace world {
using namespace cast;

// Style #159 Painted Sky with clouds and directional sun glow (balanced for vivid blue-teal water reflections)
inline V skyDay(V p, V ray, float warmth = 0.0f) {
    float h = ray.y + .12f * sn(ray.x * 5.f) + .03f * cs(ray.z * 21.f);
    V horiz = mix(V(168, 212, 224), V(232, 198, 152), warmth);
    V zenith = mix(V(32, 134, 198), V(58, 128, 182), warmth);
    V c = mix(horiz, zenith, S(-.04f, .58f, h));
    float cloud = S(.06f, .28f, fbm(3.2f * ray.x + .02f * p.x, 6.2f * ray.z));
    V cloudCol = mix(V(246, 268, 282), V(268, 242, 204), warmth);
    c = mix(c, cloudCol, .62f * cloud * S(.02f, .22f, ray.y));
    V sunDir = unit(V(-.32f, .66f - .22f * warmth, -.65f));
    c += mix(V(210, 168, 96), V(245, 156, 78), warmth) * pow16(pos(dot(ray, sunDir)));
    return c;
}

inline V skyFamine(V p, V ray) {
    float h = ray.y + .08f * sn(ray.x * 4.f);
    V c = mix(V(232, 188, 134), V(172, 148, 128), S(.0f, .65f, h));
    float haze = S(-.04f, .25f, fbm(2.5f * ray.x + .01f * p.x, 4.f * ray.z));
    c = mix(c, V(245, 210, 162), .38f * haze);
    V sunDir = unit(V(-.22f, .52f, -.82f));
    c += V(295, 224, 128) * pow16(pos(dot(ray, sunDir)));
    return c;
}

// Style #159 standard surface material detailer (matches market.hpp)
inline V shadeSurface(const Stage& s, const Lights& l, Surface a, V fogCol, float fogNear = -14.f, float fogFar = -36.f) {
    V p = a.p;
    float vis = s.visibility(p + a.n * .012f, .011f);
    if (a.mat == WOOD) a.c *= .83f + .21f * value((p.x + p.z) * 4.f, p.y * 55.f);
    if (a.mat == CLOTH) {
        float weave = .048f * sn(a.u * 170.f) * cs(a.v * 145.f);
        a.c *= .965f + weave + .045f * value(a.u * 110.f, a.v * 35.f);
    }
    if (a.mat == STONE || a.mat == BRICK) {
        float grain = .14f * fbm(p.x * 3.8f + p.z * 2.1f, p.y * 5.2f);
        float mortar = S(.03f, .07f, min(frac(p.x * 1.8f + .5f * (int(floorf(p.y * 3.2f)) & 1)), frac(p.y * 3.2f)));
        a.c *= (.86f + .14f * mortar) * (1.f + grain);
    }
    if (a.mat == SAND) {
        float rip = .08f * sn(p.x * 9.f + p.z * 4.f) + .12f * fbm(p.x * 3.5f, p.z * 3.5f);
        a.c *= .95f + rip;
    }
    if (a.mat == SOIL) {
        // Cracked dry earth / mud texture
        float f1 = fbm(p.x * 2.1f, p.z * 2.1f);
        float crack = S(.02f, .075f, abs(sn(p.x * 3.7f + 1.8f * f1) * cs(p.z * 3.4f - 1.6f * f1)));
        a.c *= (.54f + .48f * crack) * (.92f + .16f * value(p.x * 7.f, p.z * 7.f));
    }
    if (a.mat == ROAD) {
        float u = p.x * 2.f + .5f * (int(floorf(p.z * 3.f)) & 1), v = p.z * 3.f;
        V stone = V(122, 98, 88) + V(48, 42, 36) * value(u, v);
        float grout = S(.025f, .066f, min(frac(u), frac(v)));
        float puddle = S(-.18f, .09f, fbm(p.x * .9f, p.z * .9f));
        V ray = reflect(-a.view, unit(Y + V(.016f * sn(u * 14.f), 0, .027f * cs(9.f * v))));
        V c = stone * ((.62f + .38f * grout) * (.58f + .5f * vis));
        c = mix(c, skyDay(p, ray) * .76f, .24f * puddle);
        return mix(c, fogCol, .42f * S(fogNear, fogFar, p.z));
    }
    V c = l.shade(a, vis);
    if (a.mat == FACE || a.mat == CLOTH) c += a.c * (.17f * (1.f - vis));
    if (a.mat == PAINT || a.mat == LEAF) c += a.c * (.16f * (1.f - vis));
    return mix(c, fogCol, .48f * S(fogNear, fogFar, p.z));
}

// Style #159 Two-Pass Refractive + Reflective Liquid Compositor (directly from market.hpp)
template<class SkyFn>
inline void compositeLiquid(Stage& s, Stage& liquid, SkyFn skyFn, float frothBoost = 1.0f, float tintMix = 0.36f) {
    liquid.cam = s.cam;
    liquid.def = {};
    liquid.develop([&](Surface a, int x, int y) {
        int i = (y / 2) * s.w + x / 2;
        float z = liquid.hits[y * s.W + x].depth;
        if (z < s.z[i]) return V{};
        V p = a.p, n = a.n;
        V refracted = sample(s.color, s.w, s.h, x * .5f + 10.f * n.x, y * .5f + 13.f * n.z);
        V ray = reflect(-a.view, n);
        V skyColor = skyFn(p, ray);
        float rim = 1.f - pos(dot(n, a.view));
        float froth = (pow4(rim) + .51f * pow8(pos(dot(ray, unit(V(.364f, .89f, -.31f)))))) * frothBoost;
        V tint = (a.c.x + a.c.y + a.c.z > 10.f) ? (a.c * (1.f / 255.f)) : V(.59f, .821f, .864f);
        V deep = refracted * V(.48f, .76f, .84f) + tint * 78.f;
        V c = mix(deep, skyColor * .92f, tintMix + .22f * sq(rim));
        if (a.mat == GLASS) {
            // Falling translucent sheet (connected weir waterfall)
            c = mix(c, V(146, 208, 226), .34f);
            c = mix(s.color[i], c, S(.01f, .16f, a.v));
        }
        c += V(132, 184, 216) * froth;
        return c - s.color[i];
    });
    for (int i = 0; i < s.w * s.h; i++) s.color[i] += liquid.color[i];
}

// Style #159 Shallow DOF helper
inline void applyDOF(Stage& s, float nearDist = 11.f, float farDist = 18.f, float amount = .75f) {
    auto bg = s.blur(s.color, max(1, min(s.w, s.h) / 190));
    for (int i = 0; i < s.w * s.h; i++) {
        float dist = 1.f / max(.001f, s.z[i]);
        s.color[i] = mix(s.color[i], bg[i], amount * S(nearDist, farDist, dist));
    }
}

// Style #159 Striped Canvas Awning (direct visual signature!)
inline void stripedAwning(Stage& s, Frame f, float width, float depth, float t, V stripeA = blue, V stripeB = ivory, int stripes = 10, bool poles = true) {
    Local l(s, f);
    float hw = width * .5f, hd = depth * .5f;
    auto hFn = [&](float x, float z) {
        float slope = -.24f * (z + hd) / depth;
        float sag = -.065f * sn(pi * (x + hw) / width) * sn(pi * (z + hd) / depth);
        float breeze = .016f * sn(x * 4.5f + t * .14f) * cs(z * 3.2f + t * .09f);
        return slope + sag + breeze;
    };
    for (int i = 0; i < stripes; i++) {
        V c = i % 2 ? stripeB : stripeA;
        auto top = [&](float u, float v) {
            float x = mix(-hw, hw, (u + i) / stripes), z = mix(-hd, hd, v);
            return V(x, hFn(x, z), z);
        };
        s.grid(6, 18, CLOTH, c, 1, 1, top);
        // Scalloped hanging valance with saffron trim & tassel
        auto hem = [&](float u, float v) {
            return top(u, 1) + V(.012f * v * cs(t * .16f + i), -v * (.13f + .065f * sn(pi * u)), .035f * v);
        };
        s.grid(6, 4, CLOTH, c, 1, 1, hem);
        s.tube(8, 4, CLOTH, saffron, [&](float u) { return hem(u, 1); }, .006f);
        V tassel = hem(.5f, 1);
        s.bead(tassel, .016f, saffron, CLOTH, 6);
    }
    if (poles) {
        for (float sx : {-hw + .08f, hw - .08f}) for (float sz : {-hd + .08f, hd - .08f}) {
            float y = hFn(sx, sz);
            rod(s, {sx, -2.5f, sz}, {sx, y + .02f, sz}, .034f, .030f, wood, WOOD, 10);
            s.bead({sx, y + .05f, sz}, .05f, brass, METAL, 10);
        }
    }
}

// Ornate Framed 3D Relief Portrait of Sir Arthur Cotton + Marigold Garland
inline void cottonPortrait(Stage& s, Frame f, float scale = 1.0f, bool garland = true) {
    Local l(s, f);
    float w = .46f * scale, h = .60f * scale;
    // Backing teak panel
    s.box({0, 0, -.025f * scale}, {w + .11f * scale, h + .11f * scale, .035f * scale}, wood * .72f, WOOD);
    // Inner antique sepia parchment / painted canvas
    s.box({0, 0, -.004f * scale}, {w, h, .01f * scale}, rgb(0xd8c49e), CLOTH);
    // Subtle dark vignette backdrop behind bust
    s.egg({0, .03f * scale, .003f * scale}, {w * .42f, h * .40f, .004f * scale}, rgb(0x4b4238), MATTE, 20, 12);
    // Gold/brass molded frame bars
    float bw = .052f * scale, bd = .045f * scale;
    s.box({0, h * .5f + bw * .45f, .008f * scale}, {w + bw * 2.1f, bw, bd}, brass * .92f, GOLD);
    s.box({0, -h * .5f - bw * .45f, .008f * scale}, {w + bw * 2.1f, bw, bd}, brass * .92f, GOLD);
    s.box({-w * .5f - bw * .45f, 0, .008f * scale}, {bw, h + bw * 1.1f, bd}, brass * .92f, GOLD);
    s.box({w * .5f + bw * .45f, 0, .008f * scale}, {bw, h + bw * 1.1f, bd}, brass * .92f, GOLD);
    // Corner brass rosettes
    for (float sx : {-1.f, 1.f}) for (float sy : {-1.f, 1.f})
        s.bead({sx * (w * .5f + bw * .45f), sy * (h * .5f + bw * .45f), .032f * scale}, .026f * scale, saffron * .95f, GOLD, 8);

    // Sculpted 3D bas-relief portrait of Sir Arthur Cotton (high collar, mustache, sideburns, calm eyes)
    {
        Local relief(s, pose({0, -.04f * scale, .008f * scale}));
        // Shoulders & Victorian Madras Engineers uniform coat in rich warm tones
        V coatCol = rgb(0x233345), skinCol = rgb(0xc88d65), hairCol = rgb(0x887f76);
        s.egg({0, -.12f * scale, .012f * scale}, {.155f * scale, .105f * scale, .028f * scale}, coatCol, CLOTH, 18, 10);
        // White Victorian collar & cravat
        s.egg({0, -.035f * scale, .024f * scale}, {.052f * scale, .042f * scale, .020f * scale}, ivory * .92f, CLOTH, 14, 8);
        s.box({0, -.085f * scale, .035f * scale}, {.028f * scale, .075f * scale, .012f * scale}, brass, GOLD);
        // Sculpted head in shallow relief
        s.egg({0, .095f * scale, .026f * scale}, {.084f * scale, .110f * scale, .038f * scale}, skinCol, FACE, 20, 14);
        // Silver-grey side hair & Victorian sideburns (classic Sir Arthur Cotton portrait look!)
        for (float d : {-1.f, 1.f}) {
            s.egg({d * .082f * scale, .105f * scale, .024f * scale}, {.032f * scale, .062f * scale, .026f * scale}, hairCol, HAIR, 12, 8);
            s.egg({d * .068f * scale, .042f * scale, .034f * scale}, {.026f * scale, .045f * scale, .022f * scale}, hairCol, HAIR, 10, 6);
            // Eyes (high contrast iris & dark brow so portrait reads crisply!)
            s.egg({d * .031f * scale, .108f * scale, .058f * scale}, {.015f * scale, .009f * scale, .008f * scale}, ivory, EYE, 10, 6);
            s.bead({d * .031f * scale, .108f * scale, .066f * scale}, .0085f * scale, ink, IRIS, 7);
            // Brows
            s.box({d * .032f * scale, .130f * scale, .062f * scale}, {.036f * scale, .011f * scale, .010f * scale}, rgb(0x4b423c), HAIR);
            // Mustache
            s.egg({d * .023f * scale, .054f * scale, .064f * scale}, {.030f * scale, .013f * scale, .013f * scale}, rgb(0x5b524a), HAIR, 10, 6, pose({}, 0, 0, -d * .22f));
        }
        // Nose & gentle mouth
        s.egg({0, .085f * scale, .066f * scale}, {.013f * scale, .026f * scale, .018f * scale}, skinCol * .92f, FACE, 10, 6);
        s.egg({0, .036f * scale, .060f * scale}, {.026f * scale, .008f * scale, .009f * scale}, rgb(0x7c4a38), LIPS, 10, 5);
        // Distinguished high forehead crown hair
        s.egg({0, .185f * scale, .022f * scale}, {.080f * scale, .036f * scale, .028f * scale}, hairCol, HAIR, 14, 8);
    }

    // Marigold & jasmine flower garland draped across top & sides of portrait frame!
    if (garland) {
        int n = 22;
        for (int i = 0; i <= n; i++) {
            float u = float(i) / n;
            float x = mix(-w * .56f, w * .56f, u);
            float drape = h * .55f - .12f * scale * sn(pi * u);
            V col = (i % 3 == 0) ? melon * 1.1f : (i % 3 == 1 ? saffron * 1.15f : ivory * 1.1f);
            s.bead({x, drape, .048f * scale}, .028f * scale, col, CLOTH, 8);
        }
        // Hanging side tassels of marigold
        for (float sx : {-1.f, 1.f}) {
            for (int j = 0; j < 7; j++) {
                V col = (j % 2 == 0) ? saffron * 1.12f : melon * 1.05f;
                s.bead({sx * (w * .54f), h * .50f - j * .058f * scale, .045f * scale}, .024f * scale, col, CLOTH, 7);
            }
        }
    }
}

// Traditional South Indian Brass Deepam (Oil Lamp) with animated flame
inline void brassLamp(Stage& s, Frame f, float t, float scale = 1.0f) {
    Local l(s, f);
    shape(s, brass * 1.08f, GOLD, {
        {0, .11f * scale, .11f * scale},
        {.025f * scale, .095f * scale, .095f * scale},
        {.055f * scale, .032f * scale, .032f * scale},
        {.22f * scale, .024f * scale, .024f * scale},
        {.27f * scale, .045f * scale, .045f * scale},
        {.32f * scale, .115f * scale, .115f * scale},
        {.35f * scale, .125f * scale, .125f * scale},
        {.355f * scale, .095f * scale, .095f * scale},
        {.31f * scale, .04f * scale, .04f * scale}
    }, 22);
    // Oil pool + wick + warm animated flame
    float flick = sn(t * .75f) * .008f + cs(t * 1.3f) * .005f;
    s.egg({0, .33f * scale, .07f * scale}, {.015f * scale, .012f * scale, .04f * scale}, ink * 1.8f, CLOTH, 8, 5);
    V flPos(flick * scale, .395f * scale, .095f * scale);
    s.egg(flPos, {.022f * scale, .052f * scale * (1.f + .12f * sn(t * .9f)), .022f * scale}, V(255, 198, 72), FLAME, 10, 8);
    s.egg(flPos - Y * (.012f * scale), {.013f * scale, .030f * scale, .013f * scale}, V(255, 248, 210), FLAME, 8, 6);
}

// Sculpted Terracotta Water Pot (Kunda)
inline void clayPot(Stage& s, Frame f, float scale = 1.0f, V col = melon * .78f) {
    Local l(s, f);
    shape(s, col, BRICK, {
        {0, .09f * scale, .09f * scale},
        {.06f * scale, .165f * scale, .165f * scale},
        {.15f * scale, .205f * scale, .205f * scale},
        {.24f * scale, .175f * scale, .175f * scale},
        {.30f * scale, .105f * scale, .105f * scale},
        {.34f * scale, .118f * scale, .118f * scale},
        {.355f * scale, .132f * scale, .132f * scale}
    }, 20);
}

// Coconut Palm Tree (Godavari & Kaveri delta signature!)
inline void palmTree(Stage& s, V base, float height, float leanX, float leanZ, float t, int seed = 0) {
    V trunkCol = rgb(0x7c6148) * (.88f + .22f * noise(seed, 1));
    auto spine = [&](float u) {
        float bend = u * u;
        float sway = .08f * u * u * sn(t * .09f + seed * 1.7f);
        return base + V(leanX * bend + sway, height * u, leanZ * bend);
    };
    s.tube(14, 8, WOOD, trunkCol, spine, [&](float u) {
        float ring = 1.f + .06f * sn(u * 48.f);
        return mix(.22f, .10f, u) * ring;
    });
    V top = spine(1.f);
    // Coconuts cluster
    for (int i = 0; i < 4; i++) {
        float a = i * 1.55f + seed;
        s.egg(top + V(.14f * cs(a), -.12f, .14f * sn(a)), {.09f, .11f, .09f}, olive * .85f, PAINT, 8, 5);
    }
    // Arched palm fronds
    for (int i = 0; i < 9; i++) {
        float a = tau * i / 9.f + .4f * noise(seed, i);
        float lenF = 1.65f + .45f * noise(i, seed);
        float droop = .55f + .35f * (i % 2);
        float waveF = .08f * sn(t * .12f + i + seed);
        V dir(cs(a), 0, sn(a)), side(-sn(a), 0, cs(a));
        V fCol = mix(olive, paddy, .35f + .35f * noise(i, seed + 3));
        s.grid(10, 4, LEAF, fCol, 1, 1, [&](float u, float v) {
            float r = u * lenF;
            float y = .35f * sn(pi * u * .85f) - droop * u * u + waveF * u;
            float w = .28f * sn(pi * u) * (1.f - .3f * u);
            float vv = (v - .5f) * 2.f;
            float fold = -.09f * abs(vv) * sn(pi * u);
            return top + dir * r + side * (vv * w) + Y * (y + fold);
        });
    }
}

// Sculpted 3D Chestnut Horse with animated 4-leg trot/walk & rider mount point!
inline Frame horse(Stage& s, Frame f, float phase, float speed = 1.0f) {
    Local l(s, f);
    V coat = rgb(0x8a4526), dark = rgb(0x3a1e14), saddleCol = rgb(0x5a321e);
    float bob = .045f * speed * sn(phase * 2.f);
    V bodyC(0, 1.18f + bob, 0);

    // Barrel torso + chest + hindquarters
    s.egg(bodyC, {.31f, .34f, .78f}, coat, SUEDE, 22, 14);
    s.egg(bodyC + V(0, .06f, .52f), {.29f, .33f, .34f}, coat * 1.04f, SUEDE, 16, 10);
    s.egg(bodyC + V(0, .05f, -.52f), {.30f, .33f, .35f}, coat * .96f, SUEDE, 16, 10);

    // Arched muscular neck
    float headNod = .08f * speed * sn(phase * 2.f - .8f);
    V neckBase = bodyC + V(0, .14f, .58f);
    V poll = neckBase + V(0, .64f + headNod, .42f);
    rod(s, neckBase, poll, .21f, .13f, coat, SUEDE, 14);
    // Flowing dark mane along neck crest
    for (int i = 0; i < 8; i++) {
        float u = float(i) / 7.f;
        V mp = mix(neckBase, poll, u) + V(.03f * sn(phase + i), .11f, -.08f);
        s.egg(mp, {.04f, .09f, .07f}, dark, HAIR, 8, 5);
    }

    // Sculpted horse head, muzzle, ears, eyes, bridle
    Frame headF = pose(poll + V(0, .02f, .05f), 0, .55f + headNod * .5f, 0);
    {
        Local hl(s, headF);
        s.egg({0, 0, .14f}, {.11f, .12f, .18f}, coat, SUEDE, 14, 10);
        s.egg({0, -.02f, .36f}, {.078f, .085f, .16f}, coat * .92f, SUEDE, 12, 8);
        s.egg({0, -.03f, .48f}, {.072f, .075f, .065f}, dark * 1.3f, SUEDE, 10, 6); // velvet muzzle
        for (float d : {-1.f, 1.f}) {
            // Ears
            rod(s, {d * .065f, .09f, .02f}, {d * .085f, .24f, .05f}, .032f, .009f, coat, SUEDE, 8);
            // Eyes
            s.bead({d * .102f, .04f, .16f}, .022f, ink, EYE, 8);
            s.bead({d * .115f, .045f, .17f}, .006f, ivory, GLINT, 5);
            // Brass bridle ring
            s.bead({d * .085f, -.03f, .40f}, .018f, brass, METAL, 7);
        }
        // Leather bridle straps
        s.ring({0, -.02f, .39f}, X * .085f, Y * .09f, .012f, dark, PAINT, 16, 4);
        s.ring({0, .01f, .12f}, X * .115f, Y * .125f, .012f, dark, PAINT, 16, 4);
    }

    // Saddle & blanket
    s.egg(bodyC + V(0, .28f, -.02f), {.32f, .12f, .34f}, blue * 1.1f, CLOTH, 16, 8); // blue saddle cloth
    s.egg(bodyC + V(0, .34f, -.04f), {.26f, .09f, .28f}, saddleCol, PAINT, 16, 8);
    s.box(bodyC + V(0, .38f, -.25f), {.28f, .08f, .10f}, saddleCol * .85f, PAINT); // cantle

    // Flowing tail
    V tailBase = bodyC + V(0, .12f, -.78f);
    s.tube(10, 7, HAIR, dark, [&](float u) {
        return tailBase + V(.09f * sn(phase + u * 2.f) * u, -.72f * u, -.28f * sn(u * 1.4f) - .15f * u);
    }, [&](float u) { return .055f + .045f * sn(pi * u); });

    // 4 Articulated 2-bone legs with natural horse gait
    for (int legIdx = 0; legIdx < 4; legIdx++) {
        bool front = legIdx < 2;
        float side = (legIdx % 2 == 0) ? -1.f : 1.f;
        float legPh = phase + (front ? (side < 0 ? 0.f : pi) : (side < 0 ? pi * .85f : pi * 1.85f));
        float stride = .34f * speed * sn(legPh);
        float lift = max(0.f, .22f * speed * cs(legPh));
        V hip = bodyC + V(side * .20f, -.12f, front ? .48f : -.50f);
        V hoof(side * .20f, .05f + lift, (front ? .50f : -.52f) + stride);
        V knee = solve(hip, hoof, .54f, .52f, front ? Z : -Z);
        rod(s, hip, knee, .088f, .056f, coat * .95f, SUEDE, 10);
        rod(s, knee, hoof, .052f, .038f, coat * .82f, SUEDE, 10);
        // Dark hoof
        rod(s, hoof + Y * .04f, hoof - Y * .05f, .048f, .055f, dark, PAINT, 10);
    }

    // Return rider seat frame in world coordinates
    return f.child(pose(bodyC + V(0, .42f, -.02f)));
}

// Antique Brass Theodolite on Wooden Surveyor Tripod
inline void theodolite(Stage& s, Frame f) {
    Local l(s, f);
    V headP(0, 1.28f, 0);
    // 3 splayed wooden tripod legs
    for (int i = 0; i < 3; i++) {
        float a = tau * i / 3.f + .4f;
        V foot(.52f * cs(a), 0, .52f * sn(a));
        rod(s, foot, headP - Y * .04f, .022f, .028f, wood, WOOD, 8);
        rod(s, foot, foot + Y * .12f, .016f, .024f, brass, METAL, 8);
    }
    // Brass leveling plate + vertical yoke
    rod(s, headP - Y * .04f, headP + Y * .03f, .10f, .095f, brass, GOLD, 16);
    for (float d : {-1.f, 1.f})
        rod(s, headP + V(d * .065f, .02f, 0), headP + V(d * .065f, .19f, 0), .015f, .013f, brass, GOLD, 8);
    // Brass vertical compass ring & telescope tube
    s.ring(headP + V(.08f, .17f, 0), Y * .085f, Z * .085f, .010f, brass * 1.1f, GOLD, 22, 5);
    rod(s, headP + V(0, .17f, -.22f), headP + V(0, .17f, .26f), .024f, .036f, brass * 1.05f, GOLD, 14);
    s.bead(headP + V(0, .17f, .265f), .030f, turquoise * 1.1f, GLASS, 10); // objective lens
}

// Traditional Godavari Wooden Country Boat (Padava)
inline void countryBoat(Stage& s, Frame f, bool cargoStones = false) {
    Local l(s, f);
    // Curved hull shell
    s.grid(20, 10, WOOD, wood * .85f, 1, 1, [&](float u, float v) {
        float z = (u - .5f) * 3.8f;
        float taper = sn(pi * u);
        float a = (v - .5f) * pi;
        float x = sn(a) * .78f * taper;
        float y = (.35f - .42f * cs(a)) * (.5f + .5f * taper) + .35f * sq(2.f * u - 1.f);
        return V(x, y, z);
    });
    // Wooden gunwale trim & cross benches
    for (float d : {-1.f, 1.f}) {
        s.tube(18, 5, WOOD, wood * 1.18f, [&](float u) {
            float z = (u - .5f) * 3.8f, taper = sn(pi * u);
            return V(d * .78f * taper, .35f * (.5f + .5f * taper) + .35f * sq(2.f * u - 1.f), z);
        }, .038f);
    }
    // Solid inner wooden deck floorboard so water never pokes through hull
    s.egg({0, .14f, 0}, {.56f, .05f, 1.35f}, wood * .78f, WOOD, 14, 6);
    for (float bz : {-.85f, 0.f, .85f})
        s.box({0, .30f, bz}, {1.15f, .05f, .22f}, wood * 1.1f, WOOD);
    if (cargoStones) {
        for (int i = 0; i < 6; i++) {
            float sx = ((i % 2) - .5f) * .42f, sz = ((i / 2) - 1.f) * .52f;
            s.box({sx, .38f, sz}, {.36f, .28f, .38f}, stoneCol * (.88f + .2f * noise(i, 4)), STONE, pose({}, .2f * i));
        }
    }
}

// Lush Rice Paddy Clump (dense lush swaying emerald-gold stalks!)
inline void paddyClump(Stage& s, V pos, float growth, float t, int seed) {
    if (growth < .04f) return;
    float h = (.22f + .76f * growth) * (.85f + .3f * noise(seed, 2));
    float sway = (.08f + .07f * growth) * sn(t * .12f + pos.x * .9f + pos.z * .6f);
    V goldHead = mix(paddy * 1.25f, saffron * 1.05f, .48f * S(.55f, 1.f, growth));
    for (int i = 0; i < 7; i++) {
        float a = tau * i / 7.f + noise(seed, i);
        V dir(cs(a), 0, sn(a));
        s.tube(4, 3, LEAF, i % 3 == 0 ? goldHead : paddy * (.84f + .32f * noise(i, seed)), [&](float u) {
            return pos + dir * (.26f * u * growth) + V(sway * u * u, h * u - .22f * u * u * u * growth, 0);
        }, [&](float u) { return (.026f - .014f * u) * (.45f + .55f * growth); });
    }
}

// Style #159 Hydrostatic Weir Spillway History (DIRECTLY adapted from market.hpp!)
// Solves water head behind a lifting sluice gate / stone crest, debits outflow,
// and lets us backtrack falling water sheets & crown splashes with physical continuity.
struct WeirRecord {
    float level = 0, flux = 0, rate = 0;
};
struct WeirHistory {
    static constexpr int N = 160;
    WeirRecord frames[N];
    WeirHistory(float gateStartFrame = 28.f, float gateEndFrame = 72.f, float crestY = 1.65f, float maxHead = 0.62f) {
        float head = 0.0f;
        for (int f = 0; f < N; f++) {
            float open = S(gateStartFrame, gateEndFrame, float(f));
            // Head builds and pours smoothly over weir crest as sluice lifts
            head = mix(0.02f, maxHead, open) * (1.f + .06f * sn(f * .18f));
            float q = 1.77f * sqrt(max(0.f, head)) * head * (0.25f + 2.4f * open);
            frames[f] = {crestY + head, q, S(0.02f, 0.95f, q)};
        }
    }
    WeirRecord get(float f) const {
        int i = clamp(int(f), 0, N - 2);
        float u = sat(f - i);
        auto a = frames[i], b = frames[i + 1];
        return {mix(a.level, b.level, u), mix(a.flux, b.flux, u), mix(a.rate, b.rate, u)};
    }
};

// Emit Style-159 Backtracked Falling Water Sheet + Crown Splash + Droplets over a Weir Lip!
inline void emitWeirCascade(Stage& liquid, const WeirHistory& hist, float fLocal,
                            float xMin, float xMax, float lipZ, float basinY, float launchSpeedZ = 2.6f, int droplets = 140) {
    auto now = hist.get(fLocal);
    auto impactRec = hist.get(fLocal - 9.5f);
    float impact = impactRec.rate;
    if (now.rate + impact < .005f) return;

    // 3 layered translucent backtracked falling sheets (Style #159 exact technique!)
    for (int j = 0; j < 3; j++) {
        liquid.grid(24, 30, GLASS, [&](float u, float v) {
            float age = .52f * v;
            auto r = hist.get(fLocal - age * 24.f);
            float x = mix(xMin, xMax, u) + .04f * sn(14.f * u + fLocal * .35f + j * 2.f) * v;
            float z = lipZ + age * (launchSpeedZ + .12f * j + .14f * cs(9.f * u + fLocal * .42f));
            float y = r.level - .03f * j - .22f * age - 4.905f * sq(age);
            y += .035f * sn(11.f * u + v * 10.f + fLocal * .45f) * sn(pi * v);
            y = max(y, basinY - .05f);
            V col = mix(blue, turquoise * 1.15f, .35f + .25f * v);
            return Point({x, y, z}, col, u, r.rate);
        });
    }
    // Impact foaming crown splash where sheet hits lower canal basin!
    if (impact > .01f) {
        float impactZ = lipZ + launchSpeedZ * .46f;
        liquid.grid(42, 8, WATER, [&](float u, float v) {
            float x = mix(xMin - .18f, xMax + .18f, u);
            float z = impactZ + (v - .5f) * .95f * impact;
            float ridge = sn(pi * v) * (.22f + .16f * sn(16.f * u + fLocal * .55f)) * impact;
            return Point({x, basinY + ridge, z}, ivory * .92f, u, v);
        });
        // Flying ballistic water droplets (Style #159 egg-elongated velocity droplets!)
        for (int i = 0; i < droplets; i++) {
            float phase = frac(fLocal * .055f + noise(i, 6));
            float age = .68f * phase;
            auto r = hist.get(fLocal - 9.5f - age * 24.f);
            if (r.rate < .02f) continue;
            float sx = mix(xMin, xMax, noise(i, 1));
            V start(sx, basinY + .08f, impactZ + randpm(i, 2) * .25f);
            V vel(randpm(i, 3) * 1.2f, 1.8f + 2.4f * noise(i, 4), .6f + 1.6f * noise(i, 5));
            V p = start + vel * age - Y * (4.905f * sq(age));
            if (p.y < basinY - .1f) continue;
            float rad = (.014f + .024f * noise(i, 9)) * r.rate * sn(phase * pi);
            liquid.egg(p, {rad, rad * 1.85f, rad}, ivory, WATER, 6, 4, segment(p, p + vel - Y * (9.81f * age)));
        }
    }
}

// Sculpted Bronze Statue of Sir Arthur Cotton on Granite Pedestal (Shot 11)
inline void cottonStatue(Stage& s, Frame f) {
    Local l(s, f);
    // Stepped granite pedestal
    s.box({0, .12f, 0}, {1.65f, .24f, 1.65f}, stoneCol * .92f, STONE);
    s.box({0, .34f, 0}, {1.30f, .22f, 1.30f}, stoneCol, STONE);
    s.box({0, .95f, 0}, {.92f, 1.02f, .92f}, stoneCol * 1.06f, STONE);
    s.box({0, 1.50f, 0}, {1.06f, .10f, 1.06f}, stoneCol * .95f, STONE);
    // Brass inscription plaque on front of pedestal
    s.box({0, 1.00f, .47f}, {.62f, .34f, .03f}, brass * .92f, GOLD);

    // Bronze hero bust & figure of Sir Arthur Cotton
    Look b = lookCotton();
    b.skin = bronze * 1.12f;
    b.hair = bronze * .92f;
    b.shirt = bronze * .96f;
    b.trousers = bronze * .90f;
    b.boots = bronze * .82f;
    b.pithHat = false; // bare-headed dignified bronze portrait statue (like Dowleswaram!)
    b.sideburns = true;
    b.mustache = true;
    V root(0, 2.38f, 0);
    Frame bf = pose(root, .08f, -.03f, 0);
    // Standing heroic bronze figure
    body(s, bf, b);
    head(s, bf.child(pose({0, .70f, .02f}, -.05f, -.04f)), b);
    for (float d : {-1.f, 1.f}) {
        V foot(d * .16f, 1.58f, d * .04f);
        leg(s, b, root + X * (.095f * d), foot, V(d * .1f, 0, 1));
        shoe(s, pose(foot, d * .12f), b.boots);
    }
    // Right hand holding rolled blueprint scroll; left hand resting near chest
    V shL = bf(-.18f, .47f, 0), shR = bf(.18f, .47f, 0);
    V wL = arm(s, b, shL, bf(-.22f, .16f, .14f), V(-.6f, -.4f, -.2f));
    palm(s, wL, V(.05f, -.1f, .08f), Y, -1, b, .45f);
    V wR = arm(s, b, shR, bf(.18f, .26f, .24f), V(.6f, -.3f, -.2f));
    palm(s, wR, V(-.08f, .05f, .12f), Y, 1, b, .85f);
    // Bronze scroll in right hand
    rod(s, wR + V(-.02f, -.10f, .04f), wR + V(.04f, .26f, .12f), .028f, .028f, bronze * 1.15f, METAL, 10);

    // Fresh bright saffron & orange marigold garland around the bronze statue's shoulders!
    for (int i = 0; i <= 18; i++) {
        float u = float(i) / 18.f;
        float a = mix(-1.2f, 1.2f, u);
        V gp = bf(V(.16f * sn(a), .46f - .36f * cs(a * .9f), .16f * cs(a) + .04f));
        V col = (i % 3 == 0) ? melon * 1.15f : (i % 3 == 1 ? saffron * 1.2f : ivory * 1.1f);
        s.bead(gp, .036f, col, CLOTH, 8);
    }
}

} // namespace world
