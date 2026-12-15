#pragma once
// Style #159 ("Awnings after rain") 3D Software Rasterizer & Film Engine
// Adapted from study159/src/53/theatre.hpp with near-plane clipping,
// high-speed scanline rasterization, and Windows binary frame output.
#include <algorithm>
#include <array>
#include <vector>
#include <cstdint>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <type_traits>
#include <initializer_list>
#include <utility>

using std::min, std::max, std::clamp, std::vector, std::abs, std::sqrt;
constexpr float pi = 3.14159265359f, tau = 2.0f * pi;

inline float sn(float t) { return sinf(t); }
inline float cs(float t) { return cosf(t); }
inline float sq(float x) { return x * x; }
inline float sat(float x) { return clamp(x, 0.f, 1.f); }
inline float lin(float a, float b, float x) { return sat((x - a) / (b - a)); }
inline float smooth(float x) { return x * x * (3.f - 2.f * x); }
inline float S(float a, float b, float x) { return smooth(lin(a, b, x)); }
inline float bell(float x) { return expf(-x * x); }
inline float g(float x, float a, float w) { return bell((x - a) / w); }
inline float window(float a, float b, float c, float d, float t) { return S(a, b, t) * S(d, c, t); }
inline float frac(float t) { return t - floorf(t); }
inline float pos(float a) { return max(0.f, a); }

inline uint32_t mix32(uint32_t v) {
    v ^= v >> 16; v *= 0x7feb352du;
    v ^= v >> 15; v *= 0x846ca68bu;
    v ^= v >> 16; return v;
}
inline float noise(int x, int y = 0, int z = 0) {
    return (mix32(uint32_t(x) * 23771863u + uint32_t(y) * 32734619u + uint32_t(z) * 96241717u) >> 8) * 0x1p-24f;
}
inline float randpm(int x, int y = 0, int z = 0) { return noise(x, y, z) * 2.f - 1.f; }

struct V {
    float x, y, z;
    constexpr V() : x(0), y(0), z(0) {}
    constexpr V(float x, float y, float z = 0) : x(x), y(y), z(z) {}
    constexpr V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
    constexpr V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
    constexpr V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
    constexpr V operator*(float b) const { return {x * b, y * b, z * b}; }
    constexpr V operator/(float b) const { return *this * (1.f / b); }
    constexpr V operator-() const { return {-x, -y, -z}; }
    V& operator+=(V b) { return *this = *this + b; }
    V& operator-=(V b) { return *this = *this - b; }
    V& operator*=(float b) { return *this = *this * b; }
};
constexpr V operator*(float a, V b) { return b * a; }
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1), white(1, 1, 1);
constexpr V rgb(unsigned v) { return V(float((v >> 16) & 255), float((v >> 8) & 255), float(v & 255)); }

inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float len(V a) { return sqrt(dot(a, a)); }
inline V unit(V a) { return a / sqrt(max(1e-18f, dot(a, a))); }
inline float luma(V a) { return dot(a, V(.245f, .67f, .085f)); }

template<typename T> inline T mix(T a, T b, float t) { return a + (b - a) * t; }
template<typename T> inline T cubic(T a, T b, T c, T d, float t) {
    return mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t);
}
template<typename T> inline T spline(T a, T b, T c, T d, float t) {
    return b + ((c - a) + ((a * 2 - b * 5 + c * 4 - d) + ((b - c) * 3 + d - a) * t) * t) * (.5f * t);
}
inline float cue(float t, std::initializer_list<std::pair<float, float>> p) {
    auto last = *p.begin();
    for (auto v : p) {
        if (v.first > t) return v.first == last.first ? last.second : mix(last.second, v.second, S(last.first, v.first, t));
        last = v;
    }
    return last.second;
}

inline V yaw(V p, float a) { return {p.x * cs(a) + p.z * sn(a), p.y, p.z * cs(a) - p.x * sn(a)}; }
inline V pitch(V p, float a) { return {p.x, p.y * cs(a) - p.z * sn(a), p.z * cs(a) + p.y * sn(a)}; }
inline V roll(V p, float a) { return {p.x * cs(a) - p.y * sn(a), p.y * cs(a) + p.x * sn(a), p.z}; }

struct Frame {
    V p = {}, x = X, y = Y, z = Z;
    V dir(V a) const { return x * a.x + y * a.y + z * a.z; }
    V operator()(V a) const { return p + dir(a); }
    V operator()(float a, float b, float c = 0) const { return (*this)(V(a, b, c)); }
    V inverse(V a) const { V b = a - p; return {dot(x, b), dot(y, b), dot(z, b)}; }
    Frame child(Frame f) const { return {(*this)(f.p), dir(f.x), dir(f.y), dir(f.z)}; }
};
inline Frame pose(V p, float a = 0, float b = 0, float c = 0) {
    auto turn = [&](V v) { return yaw(pitch(roll(v, c), b), a); };
    return {p, turn(X), turn(Y), turn(Z)};
}

struct View {
    Frame f;
    float lens = 1000.f, w2 = 360.f, h2 = 640.f;
    View() = default;
    View(int w, int h, V eye, V focus, float wScale, V up = Y) {
        V z = unit(eye - focus), x = unit(cross(up, z));
        f = {eye, x, cross(z, x), z};
        lens = w * wScale;
        w2 = w * .5f;
        h2 = h * .5f;
    }
    V screen(V a) const {
        V v = f.inverse(a);
        if (-v.z <= 0.12f) return {w2 + v.x * (1.f / 0.01f) * lens, h2 - v.y * (1.f / 0.01f) * lens, 100.f};
        float q = 1.f / (-v.z);
        return {w2 + v.x * q * lens, h2 - v.y * q * lens, q};
    }
};

enum Material {
    MATTE, FACE, LIPS, LASH, EYE, IRIS, GLINT, HAIR, METAL, GEM, CLOTH, CREAM, WAX,
    FLAME, EMBER, WALL, GLASS, ARCH, DUST, LINE, STEEL, LAMP, SILK, WOOD, BLACK,
    SCREEN, SUEDE, WATER, SOIL, BRICK, ROAD, RUBBER, FLOOR, RIM, SKY, PAINT, LIGHT,
    STONE, SAND, LEAF, GOLD, RICE
};

struct Point {
    V p, c; float u, v;
    Point(V p, V c, float u = 0, float v = 0) : p(p), c(c), u(u), v(v) {}
};
struct Vertex { V p, n, c; float u, v; };
struct Tri { int a, b, c; Material mat; };
struct Hit { float depth = 0, u = 0, v = 0; int t = -1; };
struct Surface { V p, n, c, view; float u, v; Material mat; };

struct Stage {
    int w, h, ss, W, H;
    float t;
    char look;
    bool control = false;
    Frame F;
    View cam, light;
    int LS = 0;
    V def = {179, 221, 229};
    vector<Vertex> verts;
    vector<Tri> tri;
    vector<V> pro, shpro;
    vector<Hit> hits;
    vector<float> shadow, z;
    vector<V> absorption;
    vector<V> color;

    Stage(int w, int h, int ss, float t, char l = 'd') : w(w), h(h), ss(ss), W(w * ss), H(h * ss), t(t), look(l) {
        verts.reserve(150000);
        tri.reserve(280000);
    }

    template<class Func> void grid(int a, int b, Material mat, Func fn, bool wrapU = false, bool wrapV = false) {
        int start = int(verts.size()), step = a + 1;
        for (int j = 0; j <= b; j++) for (int i = 0; i <= a; i++) {
            float u = float(i) / a, v = float(j) / b;
            Point q = fn(u, v);
            verts.push_back({F(q.p), {}, q.c, q.u, q.v});
        }
        Vertex* p = verts.data() + start;
        for (int j = 0; j <= b; j++) for (int i = 0; i <= a; i++) {
            int k = j * step + i;
            int prev = i ? i - 1 : (wrapU ? a - 1 : 0), next = i < a ? i + 1 : (wrapU ? 1 : a);
            int low = j ? j - 1 : (wrapV ? b - 1 : 0), high = j < b ? j + 1 : (wrapV ? 1 : b);
            p[k].n = unit(cross(p[j * step + next].p - p[j * step + prev].p, p[high * step + i].p - p[low * step + i].p));
            if (i < a && j < b) {
                int l = k + start;
                tri.push_back({l, l + 1, l + step, mat});
                tri.push_back({l + 1, l + step + 1, l + step, mat});
            }
        }
    }
    template<class Func> void grid(int a, int b, Material m, V c, float su, float sv, Func fn, bool loop = false) {
        grid(a, b, m, [&](float u, float v) { return Point(fn(u, v), c, su * u, sv * v); }, loop);
    }
    void egg(V p, V r, V c, Material m, int a = 20, int b = 12, Frame ax = {}) {
        grid(a, b, m, c, tau * max(r.x, r.z), r.y * pi, [&](float u, float v) {
            float l = (v - .5f) * 3.1414f;
            return p + ax.dir(r * V(sn(tau * u) * cs(l), sn(l), cs(tau * u) * cs(l)));
        }, true);
    }
    template<class Func, class Rad> void tube(int a, int b, Material mat, V c, Func fn, Rad rad, V normal = Z) {
        vector<V> line(a + 1), ex(a + 1), ey(a + 1);
        vector<float> radii(a + 1), l(a + 1, 0.f);
        for (int i = 0; i <= a; i++) {
            float u = float(i) / a;
            line[i] = fn(u);
            if constexpr (std::is_arithmetic_v<Rad>) radii[i] = float(rad); else radii[i] = rad(u);
            if (i) l[i] = l[i - 1] + len(line[i] - line[i - 1]);
        }
        for (int i = 0; i <= a; i++) {
            V dir = unit(line[min(i + 1, a)] - line[max(i - 1, 0)]);
            if (abs(dot(dir, normal)) > .995f) normal = abs(dir.y) > .9f ? X : Y;
            ex[i] = unit(cross(normal, dir));
            ey[i] = cross(dir, ex[i]);
            normal = ey[i];
        }
        grid(b, a, mat, [&](float v, float u) {
            int i = int(u * a + .5f);
            return Point(line[i] + (ex[i] * sn(v * tau) + ey[i] * cs(v * tau)) * radii[i], c, l[i], v * tau * radii[a / 2]);
        }, true);
    }
    void stick(V a, V b, float r, V c, Material mat, int sides = 10) {
        tube(1, sides, mat, c, [&](float u) { return mix(a, b, u); }, r);
    }
    void box(V center, V size, V c, Material m = MATTE, Frame r = {}) {
        V a = r.x * (size.x * .5f), b = r.y * (size.y * .5f), d = r.z * (size.z * .5f);
        auto sides = [&](V x, V y, V z) {
            for (float k : {-1.f, 1.f})
                grid(1, 1, m, c, len(x) * 2, len(y) * 2, [&](float u, float v) {
                    return center + x * (2 * u - 1) + y * (2 * v - 1) + z * k;
                });
        };
        sides(a, b, d); sides(b, d, a); sides(d, a, b);
    }
    void ring(V p, V x, V y, float r, V c, Material m = METAL, int seg = 36, int sides = 6) {
        tube(seg, sides, m, c, [&](float u) { return p + x * cs(tau * u) + y * sn(tau * u); }, r, unit(cross(x, y)));
    }
    void bead(V p, float r, V c, Material m = MATTE, int seg = 10) {
        egg(p, {r, r, r}, c, m, seg, max(4, seg / 2));
    }
    void shadows(int n, V source, V target, float angle) {
        LS = n;
        light = View(n, n, source, target, angle);
    }

    template<bool depth> void raster() {
        int a = depth ? LS : W, b = depth ? LS : H;
        auto& pts = depth ? shpro : pro;
        pts.resize(verts.size());
        View frame = depth ? light : cam;
        for (int i = 0; i < int(verts.size()); i++) pts[i] = frame.screen(verts[i].p);
        if (depth) shadow.assign(a * b, 0.f); else hits.assign(a * b, {});
        for (int n = 0; n < int(tri.size()); n++) {
            auto [i, j, k, m] = tri[n];
            if constexpr (depth) {
                if (m == FLAME || m == EMBER || m == DUST || m == GLINT || m == WALL || m == GLASS || m == LAMP || m == SKY || m == LIGHT || m == WATER)
                    continue;
            }
            V p = pts[i], q = pts[j], r = pts[k];
            // Reject any triangle crossing behind or too close to camera near plane (1/0.15m = 6.67)
            if (max(max(p.z, q.z), r.z) >= 8.0f) continue;
            float xmin = min(min(p.x, q.x), r.x), ymin = min(min(p.y, q.y), r.y);
            float xmax = max(max(p.x, q.x), r.x), ymax = max(max(p.y, q.y), r.y);
            if (xmax < 0 || ymax < 0 || xmin >= a || ymin >= b) continue;
            int x0 = max(0, int(xmin + .5f)), x1 = min(a, int(xmax + .5f));
            int y0 = max(0, int(ymin + .5f)), y1 = min(b, int(ymax + .5f));
            V e = q - p, f = r - p;
            float det = e.x * f.y - e.y * f.x;
            if (abs(det) < 1e-7f) continue;
            float invDet = 1.f / det;
            float du = f.y * invDet, dv = -e.y * invDet;
            float fxD = f.x * invDet, exD = e.x * invDet;
            for (int y = y0; y < y1; y++) {
                float dy = y + .5f - p.y;
                float u = (x0 + .5f - p.x) * du - dy * fxD;
                float v = (x0 + .5f - p.x) * dv + dy * exD;
                int l = y * a + x0;
                for (int x = x0; x < x1; x++, l++, u += du, v += dv) {
                    if (u < -.00003f || v < -.00003f || u + v > 1.00003f) continue;
                    float zv = p.z + e.z * u + f.z * v;
                    if constexpr (depth) {
                        if (zv > shadow[l]) shadow[l] = zv;
                    } else {
                        if (zv > hits[l].depth) hits[l] = {zv, u, v, n};
                    }
                }
            }
        }
    }

    float visibility(V p, float bias = .008f) const {
        if (!LS) return 1.f;
        V a = light.screen(p);
        float x = a.x - .5f, y = a.y - .5f;
        if (x < 0 || y < 0 || x >= LS - 1 || y >= LS - 1) return 1.f;
        int i = int(x) + int(y) * LS;
        x = frac(x); y = frac(y);
        auto read = [&](int idx) { return sat((a.z - shadow[idx]) / (sq(a.z) * bias) + 1.5f); };
        return mix(mix(read(i), read(i + 1), x), mix(read(i + LS), read(i + LS + 1), x), y);
    }

    Surface surface(Hit h) const {
        Tri tr = tri[h.t];
        auto& a = verts[tr.a]; auto& b = verts[tr.b]; auto& c = verts[tr.c];
        float j = h.u * pro[tr.b].z / h.depth, k = h.v * pro[tr.c].z / h.depth, i = 1.f - j - k;
        V p = a.p * i + b.p * j + c.p * k;
        V v = unit(cam.f.p - p);
        V n = unit(a.n * i + b.n * j + c.n * k);
        if (dot(v, n) < 0) n = -n;
        return {p, n, a.c * i + b.c * j + c.c * k, v, a.u * i + b.u * j + c.u * k, a.v * i + b.v * j + c.v * k, tr.mat};
    }

    // Ray direction for background sky pixels
    V rayDir(float sx, float sy) const {
        float vx = (sx - cam.w2) / cam.lens;
        float vy = -(sy - cam.h2) / cam.lens;
        return unit(cam.f.dir(V(vx, vy, -1.f)));
    }

    template<class Shader, class SkyFn> void developWithSky(Shader fn, SkyFn skyFn) {
        if (LS) raster<true>();
        raster<false>();
        color.assign(w * h, {});
        z.assign(w * h, 0.f);
        if (ss == 2) {
            for (int y = 0; y < H; y += 2) for (int x = 0; x < W; x += 2) {
                int k = y * W + x, l = (y / 2) * w + x / 2;
                Hit a = hits[k], b = hits[k + 1], c = hits[k + W], d = hits[k + W + 1];
                z[l] = max(max(a.depth, b.depth), max(c.depth, d.depth));
                if (a.t == b.t && a.t == c.t && a.t == d.t) {
                    if (a.t < 0) color[l] = skyFn(cam.f.p, rayDir(x + 1.f, y + 1.f));
                    else {
                        Hit e{(a.depth + d.depth) * .5f, (a.u + d.u) * .5f, (a.v + d.v) * .5f, a.t};
                        color[l] = fn(surface(e), x, y);
                    }
                } else {
                    int sub = 0;
                    for (Hit hh : {a, b, c, d}) {
                        int sx = x + (sub & 1), sy = y + (sub >> 1);
                        color[l] += (hh.t < 0 ? skyFn(cam.f.p, rayDir(sx + .5f, sy + .5f)) : fn(surface(hh), sx, sy)) * .25f;
                        sub++;
                    }
                }
            }
        } else {
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
                auto& d = hits[y * W + x];
                int l = (y / ss) * w + x / ss;
                V c = d.t < 0 ? skyFn(cam.f.p, rayDir(x + .5f, y + .5f)) : fn(surface(d), x, y);
                color[l] += c * (1.f / (ss * ss));
                z[l] = max(z[l], d.depth);
            }
        }
    }

    template<class Shader> void develop(Shader fn) {
        developWithSky(fn, [&](V, V) { return def; });
    }

    vector<V> blur(const vector<V>& orig, int r, int count = 2) const {
        r = max(1, r);
        vector<V> a(orig), b(a.size());
        float scale = 1.f / (r * 2 + 1);
        for (int k = 0; k < count; k++) {
            for (int y = 0; y < h; y++) {
                int l = y * w; V avg;
                for (int i = -r; i <= r; i++) avg += a[l + clamp(i, 0, w - 1)];
                for (int x = 0; x < w; x++) {
                    b[l + x] = avg * scale;
                    avg += a[l + min(x + r + 1, w - 1)] - a[l + max(0, x - r)];
                }
            }
            for (int x = 0; x < w; x++) {
                V avg;
                for (int i = -r; i <= r; i++) avg += b[x + clamp(i, 0, h - 1) * w];
                for (int y = 0; y < h; y++) {
                    a[y * w + x] = avg * scale;
                    avg += b[x + min(y + r + 1, h - 1) * w] - b[x + max(0, y - r) * w];
                }
            }
        }
        return a;
    }

    void toRGB(uint8_t* out) const {
        auto clip = [](float f) { return uint8_t(clamp(int(f + .5f), 0, 255)); };
        for (int l = 0; l < w * h; l++) {
            V c = color[l];
            out[l * 3 + 0] = clip(c.x);
            out[l * 3 + 1] = clip(c.y);
            out[l * 3 + 2] = clip(c.z);
        }
    }
};

struct Local {
    Stage& s; Frame old;
    Local(Stage& s, Frame f) : s(s), old(s.F) { s.F = s.F.child(f); }
    ~Local() { s.F = old; }
};

inline V normperp(V p, V d) {
    V q = p - d * dot(p, d);
    if (dot(q, q) < 1e-7f) q = cross(abs(d.y) < .8f ? Y : Z, d);
    return unit(q);
}
inline Frame segment(V a, V b, V front = Z) {
    V y = unit(b - a), z = normperp(front, y);
    return {a, cross(y, z), y, z};
}
inline Frame aim(V a, V b, V up = Y) {
    V z = unit(b - a), y = normperp(up, z);
    return {a, cross(y, z), y, z};
}
inline V reflect(V u, V n) { return u - n * (2.f * dot(u, n)); }
inline float pow4(float x) { return sq(sq(x)); }
inline float pow8(float x) { return sq(pow4(x)); }
inline float pow16(float x) { return sq(pow8(x)); }
inline float pow32(float x) { return sq(pow16(x)); }
inline float pow64(float x) { return sq(pow32(x)); }
inline V wave(float a) { return {cs(a), 0, sn(a)}; }
inline V circle(float a) { return {cs(a), sn(a), 0}; }

inline float value(float u, float v) {
    int x = int(floorf(u)), y = int(floorf(v));
    float t = smooth(u - x), r = smooth(v - y);
    return mix(mix(noise(x, y), noise(x + 1, y), t), mix(noise(x, y + 1), noise(x + 1, y + 1), t), r) - .5f;
}
inline float fbm(float u, float v) {
    return .6f * value(u, v) + .27f * value(1.f + 2.17f * u, 2.17f * v) + .13f * value(4.5f * u, 4.5f * v + 5.4f);
}
inline V sample(const vector<V>& c, int w, int h, float x, float y) {
    x = clamp(x, 0.f, w - 1.01f); y = clamp(y, 0.f, h - 1.01f);
    int i = int(y) * w + int(x);
    return mix(mix(c[i], c[i + 1], frac(x)), mix(c[i + w], c[i + w + 1], frac(x)), frac(y));
}

inline void contact(Stage& s, float strength = .32f, float radius = .012f) {
    int r = max(2, int(radius * min(s.w, s.h))), r2 = max(1, r / 3);
    for (int y = r; y < s.h - r; y++) for (int x = r; x < s.w - r; x++) {
        int i = y * s.w + x; float z = s.z[i];
        if (z <= 0) continue;
        auto edge = [&](int d, float k) {
            float a = (s.z[i + d] - z) * k, b = (s.z[i - d] - z) * k;
            float m = max(a, b), fade = sat(2.3f - abs(m) * .18f);
            return sat(max(a, b) + min(min(a, b), 0.f)) * fade;
        };
        float a = .9f / (z * radius);
        float sum = edge(r, a) + edge(s.w * r, a) + edge((s.w + 1) * r2, 2 * a) + edge((s.w - 1) * r2, 2 * a);
        s.color[i] *= 1.f - .25f * strength * sum;
    }
}

inline void print(Stage& s, float halo = .143f, float vignette = .272f, float grain = 2.8f, float diffusion = .057f) {
    int n = s.w * s.h;
    vector<V> highlights(n);
    for (int i = 0; i < n; i++) {
        V c = s.color[i];
        highlights[i] = c * sat((luma(c) - 142.f) * .007f);
    }
    int baseDim = min(s.w, s.h);
    auto outer = s.blur(highlights, max(2, baseDim / 36));
    auto inner = s.blur(highlights, max(1, baseDim / 120), 1);
    auto soft = s.blur(s.color, max(1, baseDim / 360), 1);
    auto film = [](float x) { return x <= 192.f ? x : 192.f + (x - 192.f) / (1.f + (x - 192.f) / 68.f); };
    for (int y = 0; y < s.h; y++) for (int x = 0; x < s.w; x++) {
        int i = y * s.w + x;
        float a = (x + .5f) / s.w - .5f, b = (y + .5f) / s.h - .5f;
        float r = 1.6f * sq(a) + 1.8f * sq(b);
        V c = (mix(s.color[i], soft[i], diffusion) + (outer[i] * .82f + inner[i] * .35f) * halo) * (1.f - vignette * r);
        V d(film(c.x), film(c.y), film(c.z));
        float gr = (randpm(x, y) + randpm(x, y, int(s.t) * 7 + 1) * .56f) * grain * (.5f + .5f * sat(luma(d) * .025f));
        s.color[i] = d + white * gr;
    }
}

struct Lights {
    V key = unit(V(-4.f, 8.f, 3.f));
    V direct = {1.f, .87f, .653f};
    V fill = {.379f, .421f, .509f};
    V rim = {.28f, .442f, .564f};
    V bounce = {.14f, .10f, .07f};

    V shade(Surface a, float vis = 1.f, float k = 1.f) const {
        if (a.mat == LAMP || a.mat == LIGHT || a.mat == SKY || a.mat == GLINT || a.mat == FLAME) return a.c;
        float nd = dot(a.n, key), v = sat(dot(a.n, a.view)), glance = pow4(1.f - v);
        float softness = (a.mat == FACE || a.mat == LIPS || a.mat == RICE) ? .43f : .15f;
        float diff = sat((nd + softness) / (1.f + softness)) * vis * k;
        V c = a.c * (direct * diff + fill * (.72f + .28f * a.n.y) + bounce * pos(-a.n.y));
        float h = pos(dot(a.n, unit(a.view + key)));
        float highlight = 0, edge = .3f;
        switch (a.mat) {
            case FACE: case LIPS:
                highlight = 28.f * pow32(h); edge = .64f;
                c += a.c * V(.11f, .042f, .024f) * pos(-nd);
                break;
            case EYE: case IRIS: highlight = 290.f * pow64(h); edge = .65f; break;
            case METAL: case STEEL: case GEM: case GOLD: {
                V r = reflect(-a.view, a.n);
                float strip = pow16(pos(r.x * .5f + r.y * .82f + r.z * .28f));
                c += a.c * (strip * 1.4f + .68f * glance + .34f * S(-.16f, .15f, r.y));
                highlight = 275.f * pow64(h); edge = 1.f;
                break;
            }
            case SILK: case HAIR: highlight = 70.f * pow16(h); edge = 1.22f; break;
            case GLASS: highlight = 340.f * pow64(h); edge = .95f; break;
            case PAINT: highlight = 105.f * pow32(h); edge = .7f; break;
            case CLOTH: case SUEDE: edge = .56f; break;
            case LEAF: highlight = 42.f * pow16(h); edge = .75f; c += a.c * V(.08f, .14f, .02f) * pos(-nd); break;
            case RICE: highlight = 48.f * pow32(h); edge = .55f; break;
            case STONE: case BRICK: highlight = 24.f * pow16(h); edge = .35f; break;
            case SAND: case SOIL: highlight = 18.f * pow8(h); edge = .28f; break;
            default: break;
        }
        c += direct * (highlight * vis * k) + rim * (edge * 225.f * sq(1.f - v) * (.25f + .75f * pos(a.n.y - a.n.x * .8f)));
        return c;
    }
};

struct Rib { float y, x, z, f = 0, side = 0; };
inline void shape(Stage& s, V c, Material m, std::initializer_list<Rib> rows, int seg = 22, float pleat = 0, int frequency = 10) {
    const Rib* v = rows.begin();
    int n = int(rows.size()) - 1;
    s.grid(seg, n, m, [&](float u, float t) {
        int i = int(t * n + .5f);
        auto q = v[i];
        float a = tau * u, d = 1.f + pleat * sn(a * frequency + t * 3.f) * sn(t * pi);
        return Point({q.side + sn(a) * q.x * d, q.y, q.f + cs(a) * q.z * d}, c, u, t);
    }, true);
}
inline void rod(Stage& s, V a, V b, float ra, float rb, V c, Material m = MATTE, int sides = 14) {
    if (len(b - a) < .0001f) return;
    Local l(s, segment(a, b));
    float d = len(b - a);
    shape(s, c, m, {{0, .0001f, .0001f}, {0, ra, ra}, {d, rb, rb}, {d, .0001f, .0001f}}, sides);
}
inline V solve(V a, V b, float l1, float l2, V pole) {
    float d = clamp(len(b - a), abs(l1 - l2) + .0001f, l1 + l2 - .0001f);
    V u = unit(b - a);
    float q = (d * d + sq(l1) - sq(l2)) / (2.f * d);
    return a + u * q + normperp(pole, u) * sqrt(max(0.f, l1 * l1 - q * q));
}
inline V limit(V a, V b, float radius) { return a + unit(b - a) * min(len(b - a), radius); }
