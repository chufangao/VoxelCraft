'use strict';

(function (VC) {
  const { mulberry32 } = VC.math;

  // Classic Perlin 2D & 3D gradient noise with deterministic seed
  class PerlinNoise {
    constructor(seed) {
      const rand = mulberry32(seed >>> 0);
      const p = new Uint8Array(256);
      for (let i = 0; i < 256; i++) p[i] = i;
      for (let i = 255; i > 0; i--) {
        const j = (rand() * (i + 1)) | 0;
        const tmp = p[i];
        p[i] = p[j];
        p[j] = tmp;
      }
      this.perm = new Uint8Array(512);
      this.permMod12 = new Uint8Array(512);
      for (let i = 0; i < 512; i++) {
        this.perm[i] = p[i & 255];
        this.permMod12[i] = this.perm[i] % 12;
      }
    }

    static fade(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    static lerp(t, a, b) {
      return a + t * (b - a);
    }

    static grad2(hash, x, y) {
      const h = hash & 7;
      const u = h < 4 ? x : y;
      const v = h < 4 ? y : x;
      return ((h & 1) ? -u : u) + ((h & 2) ? -2.0 * v : 2.0 * v);
    }

    static grad3(hash, x, y, z) {
      const h = hash & 15;
      const u = h < 8 ? x : y;
      const v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
      return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    }

    noise2(x, y) {
      const p = this.perm;
      const X = Math.floor(x) & 255;
      const Y = Math.floor(y) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const u = PerlinNoise.fade(xf);
      const v = PerlinNoise.fade(yf);

      const aa = p[p[X] + Y];
      const ab = p[p[X] + Y + 1];
      const ba = p[p[X + 1] + Y];
      const bb = p[p[X + 1] + Y + 1];

      const x1 = PerlinNoise.lerp(u, PerlinNoise.grad2(aa, xf, yf), PerlinNoise.grad2(ba, xf - 1, yf));
      const x2 = PerlinNoise.lerp(u, PerlinNoise.grad2(ab, xf, yf - 1), PerlinNoise.grad2(bb, xf - 1, yf - 1));
      return PerlinNoise.lerp(v, x1, x2) * 0.45;
    }

    noise3(x, y, z) {
      const p = this.perm;
      const X = Math.floor(x) & 255;
      const Y = Math.floor(y) & 255;
      const Z = Math.floor(z) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const zf = z - Math.floor(z);
      const u = PerlinNoise.fade(xf);
      const v = PerlinNoise.fade(yf);
      const w = PerlinNoise.fade(zf);

      const A = p[X] + Y;
      const AA = p[A] + Z;
      const AB = p[A + 1] + Z;
      const B = p[X + 1] + Y;
      const BA = p[B] + Z;
      const BB = p[B + 1] + Z;

      return PerlinNoise.lerp(
        w,
        PerlinNoise.lerp(
          v,
          PerlinNoise.lerp(u, PerlinNoise.grad3(p[AA], xf, yf, zf), PerlinNoise.grad3(p[BA], xf - 1, yf, zf)),
          PerlinNoise.lerp(u, PerlinNoise.grad3(p[AB], xf, yf - 1, zf), PerlinNoise.grad3(p[BB], xf - 1, yf - 1, zf))
        ),
        PerlinNoise.lerp(
          v,
          PerlinNoise.lerp(u, PerlinNoise.grad3(p[AA + 1], xf, yf, zf - 1), PerlinNoise.grad3(p[BA + 1], xf - 1, yf, zf - 1)),
          PerlinNoise.lerp(u, PerlinNoise.grad3(p[AB + 1], xf, yf - 1, zf - 1), PerlinNoise.grad3(p[BB + 1], xf - 1, yf - 1, zf - 1))
        )
      );
    }

    fbm2(x, y, octaves = 4, lacunarity = 2.0, gain = 0.5) {
      let sum = 0;
      let amp = 1;
      let freq = 1;
      let norm = 0;
      for (let i = 0; i < octaves; i++) {
        sum += this.noise2(x * freq, y * freq) * amp;
        norm += amp;
        amp *= gain;
        freq *= lacunarity;
      }
      return sum / norm;
    }

    ridged2(x, y, octaves = 3) {
      let sum = 0;
      let amp = 1;
      let freq = 1;
      let norm = 0;
      for (let i = 0; i < octaves; i++) {
        const n = 1 - Math.abs(this.noise2(x * freq, y * freq));
        sum += n * n * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2.05;
      }
      return sum / norm;
    }
  }

  VC.PerlinNoise = PerlinNoise;
})(window.VC || (window.VC = {}));
