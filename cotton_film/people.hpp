#pragma once
// Style #159 Sculpted 3D Performer Rig + Indian / 1840s Madras Engineers Costumes
// Adapted from study159/src/53/people.hpp
#include "theatre.hpp"

namespace cast {
// Style #159 signature color palette
const V ink       = rgb(0x15141d);
const V ivory     = rgb(0xffedc8);
const V brass     = rgb(0xd99442);
const V red       = rgb(0xc5372c);
const V blue      = rgb(0x156685);
const V jet       = rgb(0x14354d);
const V turquoise = rgb(0x39b9af);
const V saffron   = rgb(0xf9b52d);
const V wood      = rgb(0x91552f);
const V melon     = rgb(0xe26346);
const V olive     = rgb(0x51793a);
const V straw     = rgb(0xe9bc6b);
const V velour    = rgb(0xb53640);
const V khaki     = rgb(0xd8c398);
const V stoneCol  = rgb(0x8e8679);
const V darkStone = rgb(0x5b5853);
const V paddy     = rgb(0x4d9c3a);
const V lushGreen = rgb(0x2f7d32);
const V dryEarth  = rgb(0xb68d5c);
const V bronze    = rgb(0x8c6738);

struct Look {
    V skin = rgb(0xb86d42), hair = rgb(0x2a1d20), shirt = ivory, trousers = rgb(0x1e4361), boots = rgb(0x382a2b);
    V accent = saffron, turbanCol = ivory;
    float female = 0, loose = .75f, sleeve = .65f;
    bool pithHat = false, officerHat = false, turban = false, beard = false, mustache = false, sideburns = false;
    bool bun = false, dhoti = false, saree = false, angavastram = false, tunic = false, bare = false;
    float blink = 0, gaze = 0, raise = 0, mouth = 0, smile = 0;
};

inline void head(Stage& s, Frame skull, Look m, int detail = 1) {
    Local l(s, skull);
    V flesh = m.skin, hair = m.hair, lip = mix(flesh * .73f, rgb(0xb13242), m.female * .83f);
    float f = m.female;
    s.grid(detail ? 34 : 16, detail ? 26 : 12, FACE, [&](float u, float v) {
        float a = tau * u, b = pi * (v - .5f), h = sn(b), face = S(0, .85f, cs(a));
        float width = cs(b) * (.105f - .009f * f) * (1.f - (.22f + .12f * f) * S(-.15f, -.95f, h));
        float x = sn(a) * width, y = .146f * h, z = cs(a) * cs(b) * .111f + .024f * S(0, -.85f, h);
        z += face * (.008f * g(h, -.38f, .19f) * g(abs(x), .048f, .03f) + .009f * g(h, .17f, .11f)
                   - .009f * g(h, -.02f, .105f) * g(abs(x), .039f, .027f) + .017f * g(h, -.72f, .21f));
        return Point({x, y, z}, mix(flesh, flesh * V(1, .80f, .78f), face * g(h, -.27f, .16f) * g(abs(x), .056f, .028f)), u, v);
    }, true);

    for (float d : {-1.f, 1.f}) {
        s.egg({d * (.098f - .009f * f), -.017f, .004f}, {.02f, .031f, .016f}, flesh * .94f, FACE, 10, 6);
        Local eye(s, pose({d * .041f, .001f, .101f}, d * .31f, 0, d * .05f));
        float opening = 1.f - .97f * m.blink;
        s.egg({0, 0, .001f}, {.025f, .013f * opening, .008f}, ivory, EYE, 12, 6);
        if (opening > .1f) {
            s.egg({m.gaze * .012f, .001f, .008f}, {.011f, .012f * opening, .004f}, hair * .65f, IRIS, 10, 6);
            if (detail) {
                s.egg({m.gaze * .012f, .001f, .010f}, {.0065f, .009f * opening, .003f}, ink * .42f, IRIS, 8, 5);
                s.bead({m.gaze * .012f - .003f, .004f * opening, .013f}, .0026f, ivory * 1.3f, GLINT, 6);
            }
        }
        s.tube(9, 4, LASH, ink, [&](float t) {
            return V((.053f * t - .025f) * d, .012f * opening * sn(pi * t) + .004f * t * t, .004f + .005f * sn(pi * t));
        }, [&](float t) { return .0015f + .002f * f * t; });
        s.tube(9, 4, HAIR, hair * .77f, [&](float t) {
            return V((.059f * t - .026f) * d, .024f + .009f * sn(pi * t) + m.raise * (.018f - .013f * t), .003f + .005f * sn(pi * t));
        }, [&](float t) { return (.0063f - .0025f * f) * (1.f - .68f * t * t); });
    }
    // Nose
    s.egg({0, -.018f, .114f}, {.014f, .034f, .015f}, flesh, FACE, 12, 8, pose({}, 0, -.31f));
    s.egg({0, -.037f, .126f - f * .005f}, {.022f - .005f * f, .016f, .019f - f * .004f}, flesh * V(1, .93f, .9f), FACE, 12, 7);
    // Mouth & lips
    auto bow = [&](float t) { float x = 2 * t - 1; return V(x * .032f, -.067f + (.010f * m.smile) * x * x, .116f - .011f * x * x); };
    s.tube(12, 5, LIPS, ink, [&](float t) { return bow(t) - Y * (.008f * m.mouth); }, [&](float t) { return .0024f + .011f * m.mouth * sn(pi * t); });
    for (float d : {-1.f, 1.f}) s.tube(12, 5, LIPS, lip, [&](float t) {
        return bow(t) + Y * (d * .004f * sn(pi * t) + (d > 0 ? .003f * sq(sn(tau * t)) : -.019f * m.mouth * sn(pi * t)));
    }, [&](float t) { return .001f + (.003f + .002f * f) * sn(pi * t); });

    // Facial hair (mustache / sideburns / beard)
    if (m.beard || m.mustache) for (float d : {-1.f, 1.f}) {
        s.tube(12, 6, HAIR, hair, [&](float t) {
            return cubic(V(0, -.051f, .124f), V(.032f * d, -.042f, .135f), V(.044f * d, -.066f, .115f), V(.067f * d, -.058f, .095f), t);
        }, [&](float t) { return .013f * (1.f - t * t); });
    }
    if (m.beard || m.sideburns) for (float d : {-1.f, 1.f}) {
        s.egg({d * .092f, -.005f, .036f}, {.018f, .048f, .026f}, hair, HAIR, 10, 6);
        if (m.beard) s.egg({d * .048f, -.092f, .072f}, {.042f, .044f, .038f}, hair, HAIR, 10, 6);
    }
    if (m.beard) s.egg({0, -.112f, .085f}, {.052f, .044f, .044f}, hair, HAIR, 12, 6);

    // Hair scalp
    s.grid(32, 12, HAIR, [&](float u, float v) {
        float a = u * tau, h = mix(-1.12f + 1.61f * S(-.6f, .93f, cs(a)) + .06f * sn(4 * a), pi * .5f, v);
        return Point({(.111f - .009f * f) * sn(a) * cs(h), .158f * sn(h) + .004f, .126f * cs(a) * cs(h) - .008f},
                     hair * (1.f + .1f * sn(15 * a + v * 2)), u, v);
    }, true);

    if (m.bun) {
        V knot(0, .095f, -.112f);
        s.egg(knot, {.072f, .072f, .075f}, hair, HAIR, 16, 10);
        // White jasmine flowers garland around bun
        for (int i = -4; i <= 4; i++) {
            float a = i * .24f;
            s.bead(knot + V(.068f * sn(a), -.02f, .02f + .035f * cs(a)), .014f, ivory * 1.15f, CLOTH, 7);
        }
        // Bindi
        s.bead({0, .032f, .118f}, .007f, red, PAINT, 7);
    }
    // Traditional South Indian cloth turban (talapaga)
    if (m.turban) {
        Local h(s, pose({0, .105f, -.006f}, 0, -.08f, .04f));
        s.egg({0, .025f, 0}, {.138f, .088f, .148f}, m.turbanCol, CLOTH, 20, 10);
        for (int i = 0; i < 4; i++) {
            s.ring({0, -.018f + .022f * i, .005f}, X * (.132f - .006f * i), Z * (.142f - .006f * i),
                   .024f, i == 1 ? m.turbanCol * .92f : m.turbanCol, CLOTH, 24, 6);
        }
        s.egg({.075f, .045f, .09f}, {.04f, .032f, .03f}, m.accent, CLOTH, 10, 6);
    }
    // 1840s British Colonial Pith Helmet (Sir Arthur Cotton)
    if (m.pithHat) {
        Local h(s, pose({0, .112f, -.004f}, 0, -.06f, 0));
        // Rounded dome
        shape(s, khaki * 1.08f, CLOTH, {
            {-.01f, .122f, .142f}, {.025f, .126f, .146f}, {.072f, .112f, .128f},
            {.115f, .078f, .088f}, {.138f, .032f, .036f}, {.146f, .002f, .002f}
        }, 28, .01f);
        // Wide flared brim (front & back dip)
        s.grid(32, 6, CLOTH, khaki * 1.04f, 1, 1, [&](float u, float v) {
            float a = tau * u;
            float rx = .122f + .085f * v, rz = .142f + .115f * v;
            float dip = -.036f * v - .024f * v * cs(2 * a);
            return V(sn(a) * rx, dip, cs(a) * rz);
        }, true);
        // Leather/blue puggaree hatband + brass ventilator button on top
        s.ring({0, .016f, 0}, X * .128f, Z * .148f, .016f, blue * 1.15f, CLOTH, 28, 6);
        s.bead({0, .152f, 0}, .018f, brass, METAL, 10);
    }
    // East India Company officer peaked cap / bicorn-style cap
    if (m.officerHat) {
        Local h(s, pose({0, .095f, -.008f}, 0, -.04f, -.04f));
        shape(s, jet * 1.15f, CLOTH, {
            {-.015f, .112f, .128f}, {.015f, .118f, .135f}, {.062f, .142f, .152f, -.01f},
            {.095f, .125f, .136f, -.015f}, {.102f, .002f, .002f}
        }, 24, .012f);
        s.egg({0, -.012f, .118f}, {.108f, .009f, .082f}, ink * 1.4f, PAINT, 18, 6, pose({}, 0, .14f));
        s.ring({0, .012f, 0}, X * .119f, Z * .134f, .012f, brass, METAL, 24, 5);
        s.egg({0, .042f, .141f}, {.022f, .022f, .006f}, brass, METAL, 10, 5);
    }
}

inline void body(Stage& s, Frame f, Look m) {
    Local l(s, f);
    float w = m.loose, a = m.female;
    V torsoCol = m.bare ? m.skin : m.shirt;
    Material torsoMat = m.bare ? FACE : CLOTH;
    shape(s, torsoCol, torsoMat, {
        {-.065f, .104f, .076f}, {-.04f, .14f, .112f}, {.042f, .148f + .026f * w, .106f + .02f * w},
        {.13f, .12f + .043f * w, .091f + .038f * w, .01f}, {.21f, .125f + .049f * w, .098f + .035f * w, .012f},
        {.315f, .158f + .017f * w, .116f + .011f * w, .018f}, {.37f, .176f, .126f, .024f + .017f * a},
        {.43f, .187f, .111f, .02f}, {.483f, .193f, .086f}, {.519f, .148f, .071f},
        {.543f, .071f, .064f}, {.548f, .002f, .002f}
    }, 30, m.bare ? 0.f : w * .025f, 9);
    // Neck
    shape(s, m.skin, FACE, {
        {.488f, .087f, .075f}, {.56f, .062f, .056f}, {.66f, .059f, .056f, .015f}, {.698f, .077f, .063f, .021f}
    }, 16);

    // British Engineer / Officer military frock coat details (longer tailored coat skirt, belt, brass buttons)
    if (m.tunic) {
        shape(s, m.shirt * .96f, CLOTH, {
            {-.34f, .215f, .175f}, {-.20f, .192f, .152f}, {-.04f, .172f, .135f}, {.08f, .165f, .126f}
        }, 24, .024f, 8);
        // Leather waist belt + brass buckle
        s.ring({0, .095f, .006f}, X * .168f, Z * .134f, .024f, wood * .7f, PAINT, 26, 6);
        s.box({0, .095f, .148f}, {.062f, .052f, .018f}, brass, METAL);
        // Diagonal Sam Browne strap
        s.tube(14, 5, PAINT, wood * .75f, [&](float u) {
            return V(mix(-.12f, .135f, u), mix(.10f, .49f, u), .136f + .012f * sn(pi * u));
        }, .018f);
        // Brass buttons down front
        for (int i = 0; i < 4; i++)
            s.bead({0, .17f + .085f * i, .142f}, .013f, brass, METAL, 8);
        // Epaulettes
        for (float d : {-1.f, 1.f})
            s.box({d * .165f, .505f, 0}, {.09f, .018f, .048f}, brass * .92f, METAL, pose({}, 0, 0, -d * .18f));
    }
    // Traditional Telugu Angavastram (folded shawl over shoulder)
    if (m.angavastram) {
        s.grid(6, 18, CLOTH, m.accent, 1, 1, [&](float u, float v) {
            float a = pi * v;
            return V(-.115f + .095f * u + .025f * sn(a), .18f + .345f * sn(a), .152f * cs(a) + .012f);
        });
    }
    // Full pleated Indian Saree skirt + draped pallu + gold border!
    if (m.saree) {
        shape(s, m.trousers, CLOTH, {
            {-.84f, .255f, .225f}, {-.62f, .235f, .205f}, {-.36f, .212f, .185f},
            {-.12f, .188f, .158f}, {.04f, .168f, .135f}, {.10f, .155f, .125f}
        }, 28, .055f, 12);
        // Gold zari hem border near ankles
        s.ring({0, -.80f, 0}, X * .254f, Z * .224f, .018f, saffron * 1.05f, SILK, 26, 5);
        // Diagonal pleated pallu across torso & left shoulder
        s.grid(8, 20, CLOTH, m.trousers * 1.06f, 1, 1, [&](float u, float v) {
            float a = pi * v;
            float x = mix(.13f, -.13f, v) + (u - .5f) * .12f;
            float y = mix(.04f, .51f, v) + .03f * sn(a);
            float z = .152f * sn(a) + .018f;
            return V(x, y, z);
        });
        s.tube(16, 5, SILK, saffron, [&](float v) {
            float a = pi * v;
            return V(mix(.16f, -.08f, v), mix(.04f, .51f, v) + .03f * sn(a), .156f * sn(a) + .022f);
        }, .012f);
    }
    // Dhoti / Pancha waist wrap (full ankle-length wrap when wearing shirt, knee-wrap when labourer)
    if (m.dhoti) {
        if (!m.bare) {
            shape(s, m.trousers, CLOTH, {
                {-.78f, .225f, .195f}, {-.48f, .205f, .178f}, {-.18f, .192f, .160f},
                {-.02f, .176f, .142f}, {.09f, .165f, .132f}
            }, 24, .042f, 10);
            s.ring({0, -.74f, 0}, X * .224f, Z * .194f, .014f, m.accent, CLOTH, 24, 5);
        } else {
            shape(s, m.trousers, CLOTH, {
                {-.26f, .205f, .165f}, {-.12f, .190f, .152f}, {-.02f, .175f, .138f}, {.09f, .165f, .130f}
            }, 22, .035f, 9);
        }
        s.ring({0, .06f, .005f}, X * .174f, Z * .138f, .016f, m.accent, CLOTH, 24, 5);
    }
}

inline V arm(Stage& s, Look m, V a, V b, V pole) {
    float length = .313f, fore = .286f;
    b = limit(a, b, length + fore);
    V elbow = solve(a, b, length, fore, pole);
    float w = m.loose, d = m.female;
    {
        Local l(s, segment(a, elbow));
        float r = .063f + .025f * w - .012f * d;
        bool hasSleeve = !m.bare && m.sleeve > 0;
        V c = hasSleeve ? m.shirt : m.skin;
        shape(s, c, hasSleeve ? CLOTH : FACE, {
            {-.92f * r, .008f, .008f}, {-.72f * r, .64f * r, .64f * r}, {-.4f * r, .91f * r, .9f * r},
            {.018f, r, r}, {.107f, .91f * r, .88f * r}, {.165f, .86f * r, .91f * r, .002f}, {.241f, .73f * r, .71f * r},
            {.284f, .66f * r, .67f * r}, {length, .66f * r, .66f * r}, {length + .036f, .008f, .008f}
        }, 16, hasSleeve ? w * .035f : 0.f);
    }
    {
        Local l(s, segment(elbow, b));
        float r = .052f - .01f * d;
        bool covered = !m.bare && m.sleeve >= .94f;
        if (covered) r += .018f * w;
        shape(s, covered ? m.shirt : m.skin, covered ? CLOTH : FACE, {
            {-.039f, .009f, .009f}, {-.024f, .72f * r, .81f * r}, {0, .87f * r, .89f * r},
            {.077f, r, .94f * r}, {.117f, .93f * r, .89f * r}, {.188f, .73f * r, .7f * r},
            {.255f, .62f * r, .58f * r}, {fore, .62f * r, .59f * r}, {fore + .014f, .021f, .018f}
        }, 16, covered ? w * .03f : 0.f);
        if (!m.bare && m.sleeve > 0) {
            float y = covered ? fore - .055f : .001f;
            float w1 = covered ? .73f : 1.12f;
            rod(s, Y * (y - .011f), Y * (y + .04f), r * w1 * 1.07f, r * w1, m.shirt * .91f, CLOTH, 12);
        }
    }
    return b;
}

inline void palm(Stage& s, V b, V along, V normal, float d, Look m, float curl = 0, float spread = .45f) {
    Local l(s, segment(b, b + along, normal));
    V skin = m.skin; float w = 1.f - .13f * m.female;
    s.egg({0, .047f, 0}, {.041f * w, .067f, .025f * w}, skin, FACE, 12, 7);
    for (int i = 0; i < 4; i++) {
        float x = (i - 1.5f) * .0184f * w * d, r = .0108f * w;
        V a(x, .081f, 0), c = a + V(x * spread * .51f, .049f * cs(.95f * curl), .04f * sn(.95f * curl));
        float end = .045f - (i == 3 ? .017f : i == 1 ? 0 : .006f);
        V e = c + V(x * spread * .46f, end * cs(curl * 2.58f), end * sn(curl * 2.58f));
        s.tube(6, 5, FACE, skin, [&](float t) { return cubic(a, mix(a, c, .65f), mix(c, e, .09f), e, t); },
               [&](float t) { return r * (1.f - .22f * t - .61f * pow16(t)); });
    }
    s.tube(7, 6, FACE, skin, [&](float t) {
        return cubic(V(-d * .023f, .029f), V(-d * .06f, .05f, .019f),
                     V(-d * .07f, .075f, .024f + curl * .024f),
                     V(d * (-.072f + .049f * curl), .093f, .027f + .04f * curl), t);
    }, [&](float t) { return .016f * w * (1.f - .31f * t - .58f * pow16(t)); });
}

inline V leg(Stage& s, Look m, V a, V b, V kneeDir) {
    V knee = solve(a, b, .452f, .446f, kneeDir);
    float w = m.loose;
    float r = .104f + .02f * w - .014f * m.female, k = .052f + .032f * w;
    {
        Local l(s, segment(a, knee));
        shape(s, m.trousers, CLOTH, {
            {-.098f, .015f, .022f}, {-.074f, .74f * r, .76f * r}, {-.019f, .93f * r, 1.12f * r, -.009f},
            {.058f, r, 1.14f * r}, {.14f, r * .95f, r * 1.08f, .007f}, {.244f, r * .86f, r * .91f, .011f},
            {.324f, r * .69f + .008f * w, r * .77f, .009f}, {.397f, k * 1.08f, k * 1.17f},
            {.442f, k, k * 1.03f}, {.478f, k * .83f, k * .85f}, {.5f, .014f, .017f}
        }, 16, .03f * w);
    }
    {
        Local l(s, segment(knee, b));
        float r1 = .066f + .014f * w - .013f * m.female, r2 = .031f + .039f * w;
        V lowerCol = (m.dhoti && m.bare) ? m.skin : m.trousers;
        Material lowerMat = (m.dhoti && m.bare) ? FACE : CLOTH;
        shape(s, lowerCol, lowerMat, {
            {-.048f, .017f, .021f}, {-.023f, .89f * k, .92f * k}, {0, k, k * 1.03f},
            {.064f, r1 * .91f, r1, -.01f}, {.134f, r1, 1.11f * r1, -.014f}, {.194f, .94f * r1, r1, -.012f},
            {.27f, .46f * (r1 + r2), .52f * (r1 + r2), -.006f}, {.351f, r2, r2},
            {.407f, r2, r2}, {.454f, r2, r2}, {.476f, .024f, .026f}
        }, 16, lowerMat == CLOTH ? .028f * w : 0.f);
    }
    return knee;
}

inline void shoe(Stage& s, Frame f, V c, V sole = ink, bool boot = true) {
    Local l(s, f);
    Local sh(s, segment({0, 0, -.075f}, {0, 0, .25f}, Y));
    shape(s, c, boot ? PAINT : FACE, {
        {0, .019f, .021f, -.024f}, {.012f, .043f, .057f, -.012f}, {.04f, .052f, .071f, -.004f},
        {.079f, .054f, .077f, .001f}, {.119f, .052f, .065f, -.011f}, {.156f, .055f, .049f, -.024f},
        {.21f, .066f, .044f, -.034f}, {.254f, .063f, .039f, -.036f}, {.283f, .051f, .033f, -.04f},
        {.296f, .028f, .022f, -.049f}, {.299f, .003f, .004f, -.05f}
    }, 16);
    if (boot) {
        shape(s, sole, RUBBER, {
            {-.003f, .01f, .014f, -.074f}, {.014f, .051f, .016f, -.074f}, {.071f, .059f, .016f, -.074f},
            {.2f, .069f, .016f, -.074f}, {.289f, .053f, .013f, -.068f}, {.304f, .019f, .01f, -.062f}
        }, 14);
    }
}

// Preset character looks
inline Look lookCotton() {
    Look m;
    m.skin = rgb(0xe5ab85);
    m.hair = rgb(0x5a463a); // warm brown-grey distinguished hair
    m.shirt = khaki * 1.05f;
    m.trousers = rgb(0x2d4356);
    m.boots = rgb(0x3a241b);
    m.loose = .38f;
    m.sleeve = 1.0f;
    m.pithHat = true;
    m.tunic = true;
    m.sideburns = true;
    m.mustache = true;
    return m;
}
inline Look lookOfficer() {
    Look m;
    m.skin = rgb(0xe2a888);
    m.hair = rgb(0x4a3931);
    m.shirt = rgb(0x9b2c2e); // Madras red/scarlet or dark navy EIC coat
    m.trousers = ivory * .92f;
    m.boots = rgb(0x251d1b);
    m.loose = .32f;
    m.sleeve = 1.0f;
    m.officerHat = true;
    m.tunic = true;
    m.mustache = true;
    return m;
}
inline Look lookFarmer(int variant = 0) {
    Look m;
    m.skin = variant % 2 == 0 ? rgb(0xa35a34) : rgb(0x914c2a);
    m.hair = variant == 0 ? rgb(0x96918c) : rgb(0x211919);
    m.shirt = variant % 3 == 0 ? ivory : (variant % 3 == 1 ? saffron * .9f : khaki);
    m.trousers = ivory * .96f;
    m.accent = variant % 2 == 0 ? saffron : melon;
    m.turbanCol = variant % 2 == 0 ? ivory : saffron * .95f;
    m.loose = .55f;
    m.sleeve = .45f;
    m.dhoti = true;
    m.angavastram = (variant == 0 || variant == 3);
    m.turban = (variant != 0);
    m.mustache = true;
    m.boots = m.skin * .9f;
    return m;
}
inline Look lookLabourer(int variant = 0) {
    Look m;
    m.skin = variant % 2 == 0 ? rgb(0x924d29) : rgb(0xa55b33);
    m.hair = rgb(0x1f1717);
    m.shirt = m.skin;
    m.trousers = variant % 2 == 0 ? ivory * .92f : khaki * .9f;
    m.accent = variant % 3 == 0 ? melon : (variant % 3 == 1 ? saffron : blue);
    m.turbanCol = variant % 2 == 0 ? melon * .9f : ivory * .95f;
    m.bare = true;
    m.dhoti = true;
    m.turban = true;
    m.mustache = true;
    m.loose = .35f;
    m.boots = m.skin * .85f;
    return m;
}
inline Look lookWoman(int variant = 0) {
    Look m;
    m.female = 1.0f;
    m.skin = variant % 2 == 0 ? rgb(0xb0633b) : rgb(0x9e5430);
    m.hair = rgb(0x1e1518);
    m.shirt = variant % 2 == 0 ? velour : turquoise * .85f;
    m.trousers = variant % 2 == 0 ? saffron * .95f : melon;
    m.accent = saffron;
    m.loose = .35f;
    m.sleeve = .45f;
    m.bun = true;
    m.saree = true;
    m.boots = m.skin * .9f;
    return m;
}
} // namespace cast
