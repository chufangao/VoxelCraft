'use strict';

(function (VC) {
  const { BLOCK, BLOCK_DEFS, CHUNK_SIZE, CHUNK_HEIGHT } = VC;

  // Vertex stride = 9 floats: [x, y, z, u, v, tile, shade, sky, block]
  const STRIDE = 9;

  // Ambient Occlusion brightness curve (classic Minecraft 4-level AO)
  const AO_CURVE = [0.46, 0.65, 0.82, 1.0];

  // 6 block faces with CCW outward winding, UVs, directional shade, and AO neighbor axes
  // Corners order: 0=(0,0), 1=(1,0), 2=(1,1), 3=(0,1)
  const FACES = [
    {
      name: 'top',
      dir: [0, 1, 0],
      shade: 1.0,
      uAxis: [1, 0, 0],
      vAxis: [0, 0, 1],
      corners: [
        [0, 1, 1, 0, 1, -1, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 0, 1, -1],
        [0, 1, 0, 0, 0, -1, -1],
      ],
    },
    {
      name: 'bottom',
      dir: [0, -1, 0],
      shade: 0.56,
      uAxis: [1, 0, 0],
      vAxis: [0, 0, 1],
      corners: [
        [0, 0, 0, 0, 1, -1, -1],
        [1, 0, 0, 1, 1, 1, -1],
        [1, 0, 1, 1, 0, 1, 1],
        [0, 0, 1, 0, 0, -1, 1],
      ],
    },
    {
      name: 'north', // -Z
      dir: [0, 0, -1],
      shade: 0.86,
      uAxis: [1, 0, 0],
      vAxis: [0, 1, 0],
      corners: [
        [1, 0, 0, 0, 1, 1, -1],
        [0, 0, 0, 1, 1, -1, -1],
        [0, 1, 0, 1, 0, -1, 1],
        [1, 1, 0, 0, 0, 1, 1],
      ],
    },
    {
      name: 'south', // +Z
      dir: [0, 0, 1],
      shade: 0.86,
      uAxis: [1, 0, 0],
      vAxis: [0, 1, 0],
      corners: [
        [0, 0, 1, 0, 1, -1, -1],
        [1, 0, 1, 1, 1, 1, -1],
        [1, 1, 1, 1, 0, 1, 1],
        [0, 1, 1, 0, 0, -1, 1],
      ],
    },
    {
      name: 'east', // +X
      dir: [1, 0, 0],
      shade: 0.74,
      uAxis: [0, 0, 1],
      vAxis: [0, 1, 0],
      corners: [
        [1, 0, 1, 0, 1, 1, -1],
        [1, 0, 0, 1, 1, -1, -1],
        [1, 1, 0, 1, 0, -1, 1],
        [1, 1, 1, 0, 0, 1, 1],
      ],
    },
    {
      name: 'west', // -X
      dir: [-1, 0, 0],
      shade: 0.74,
      uAxis: [0, 0, 1],
      vAxis: [0, 1, 0],
      corners: [
        [0, 0, 0, 0, 1, -1, -1],
        [0, 0, 1, 1, 1, 1, -1],
        [0, 1, 1, 1, 0, 1, 1],
        [0, 1, 0, 0, 0, -1, 1],
      ],
    },
  ];

  // Dynamic growable float buffer
  class MeshBuilder {
    constructor(initialFloats = 16384) {
      this.buf = new Float32Array(initialFloats);
      this.len = 0;
    }

    ensure(extra) {
      if (this.len + extra > this.buf.length) {
        const next = new Float32Array(Math.max(this.buf.length * 2, this.len + extra));
        next.set(this.buf);
        this.buf = next;
      }
    }

    pushVert(x, y, z, u, v, tile, shade, sky, blk) {
      this.ensure(STRIDE);
      const b = this.buf;
      let i = this.len;
      b[i++] = x; b[i++] = y; b[i++] = z;
      b[i++] = u; b[i++] = v; b[i++] = tile;
      b[i++] = shade; b[i++] = sky; b[i++] = blk;
      this.len = i;
    }

    pushQuad(v0, v1, v2, v3, flipDiag = false) {
      if (flipDiag) {
        this.pushVert(...v1); this.pushVert(...v2); this.pushVert(...v3);
        this.pushVert(...v1); this.pushVert(...v3); this.pushVert(...v0);
      } else {
        this.pushVert(...v0); this.pushVert(...v1); this.pushVert(...v2);
        this.pushVert(...v0); this.pushVert(...v2); this.pushVert(...v3);
      }
    }

    toFloat32Array() {
      return this.buf.subarray(0, this.len);
    }
  }

  function vertexAO(side1, side2, corner) {
    if (side1 && side2) return 0;
    return 3 - (side1 + side2 + corner);
  }

  function buildChunkMesh(world, chunk) {
    const opaque = new MeshBuilder(24576);
    const water = new MeshBuilder(4096);

    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const blocks = chunk.blocks;

    // Fast neighbor getter (reads chunk directly if inside, else world)
    const getB = (lx, y, lz) => {
      if (y < 0 || y >= CHUNK_HEIGHT) return BLOCK.AIR;
      if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
        return blocks[(y << 8) | (lz << 4) | lx];
      }
      return world.getBlock(wx0 + lx, y, wz0 + lz);
    };

    const isOccluding = (lx, y, lz) => {
      const b = getB(lx, y, lz);
      const d = BLOCK_DEFS[b];
      return d && d.opaque ? 1 : 0;
    };

    const getL = (lx, y, lz) => {
      if (y >= CHUNK_HEIGHT) return [15, 0];
      if (y < 0) return [0, 0];
      if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
        const v = chunk.light[(y << 8) | (lz << 4) | lx];
        return [v >> 4, v & 15];
      }
      return world.getLight(wx0 + lx, y, wz0 + lz);
    };

    for (let y = 0; y < CHUNK_HEIGHT; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const b = blocks[(y << 8) | (lz << 4) | lx];
          if (b === BLOCK.AIR) continue;

          const def = BLOCK_DEFS[b];
          const wx = wx0 + lx;
          const wz = wz0 + lz;

          // Crossed X-shaped flora (tall grass, flowers)
          if (def.cross) {
            const tile = def.faces.north;
            const [sky, blk] = getL(lx, y, lz);
            const s = sky / 15;
            const bl = blk / 15;
            const m = 0.08;
            // Diagonal 1 (both sides)
            opaque.pushQuad(
              [wx + m, y, wz + m, 0, 1, tile, 0.92, s, bl],
              [wx + 1 - m, y, wz + 1 - m, 1, 1, tile, 0.92, s, bl],
              [wx + 1 - m, y + 1, wz + 1 - m, 1, 0, tile, 0.92, s, bl],
              [wx + m, y + 1, wz + m, 0, 0, tile, 0.92, s, bl]
            );
            opaque.pushQuad(
              [wx + 1 - m, y, wz + 1 - m, 0, 1, tile, 0.92, s, bl],
              [wx + m, y, wz + m, 1, 1, tile, 0.92, s, bl],
              [wx + m, y + 1, wz + m, 1, 0, tile, 0.92, s, bl],
              [wx + 1 - m, y + 1, wz + 1 - m, 0, 0, tile, 0.92, s, bl]
            );
            // Diagonal 2 (both sides)
            opaque.pushQuad(
              [wx + m, y, wz + 1 - m, 0, 1, tile, 0.85, s, bl],
              [wx + 1 - m, y, wz + m, 1, 1, tile, 0.85, s, bl],
              [wx + 1 - m, y + 1, wz + m, 1, 0, tile, 0.85, s, bl],
              [wx + m, y + 1, wz + 1 - m, 0, 0, tile, 0.85, s, bl]
            );
            opaque.pushQuad(
              [wx + 1 - m, y, wz + m, 0, 1, tile, 0.85, s, bl],
              [wx + m, y, wz + 1 - m, 1, 1, tile, 0.85, s, bl],
              [wx + m, y + 1, wz + 1 - m, 1, 0, tile, 0.85, s, bl],
              [wx + 1 - m, y + 1, wz + m, 0, 0, tile, 0.85, s, bl]
            );
            continue;
          }

          // 3D Torch geometry (slim glowing stick)
          if (def.torch) {
            const tile = def.faces.north;
            const x0 = wx + 0.43, x1 = wx + 0.57;
            const z0 = wz + 0.43, z1 = wz + 0.57;
            const y0 = y, y1 = y + 0.72;
            const u0 = 6 / 16, u1 = 10 / 16;
            const v0 = 2 / 16, v1 = 1.0;
            // 4 sides + glowing top
            opaque.pushQuad([x0, y0, z1, u0, v1, tile, 1, 1, 1], [x1, y0, z1, u1, v1, tile, 1, 1, 1], [x1, y1, z1, u1, v0, tile, 1, 1, 1], [x0, y1, z1, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x1, y0, z0, u0, v1, tile, 1, 1, 1], [x0, y0, z0, u1, v1, tile, 1, 1, 1], [x0, y1, z0, u1, v0, tile, 1, 1, 1], [x1, y1, z0, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x1, y0, z1, u0, v1, tile, 1, 1, 1], [x1, y0, z0, u1, v1, tile, 1, 1, 1], [x1, y1, z0, u1, v0, tile, 1, 1, 1], [x1, y1, z1, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x0, y0, z0, u0, v1, tile, 1, 1, 1], [x0, y0, z1, u1, v1, tile, 1, 1, 1], [x0, y1, z1, u1, v0, tile, 1, 1, 1], [x0, y1, z0, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x0, y1, z1, 7 / 16, 4 / 16, tile, 1, 1, 1], [x1, y1, z1, 9 / 16, 4 / 16, tile, 1, 1, 1], [x1, y1, z0, 9 / 16, 2 / 16, tile, 1, 1, 1], [x0, y1, z0, 7 / 16, 2 / 16, tile, 1, 1, 1]);
            continue;
          }

          const target = def.translucent ? water : opaque;
          const isWater = def.fluid;
          const waterTopDrop = isWater && getB(lx, y + 1, lz) !== BLOCK.WATER ? 0.125 : 0;

          for (let f = 0; f < 6; f++) {
            const face = FACES[f];
            const nx = lx + face.dir[0];
            const ny = y + face.dir[1];
            const nz = lz + face.dir[2];

            const nb = getB(nx, ny, nz);
            const nbDef = BLOCK_DEFS[nb];

            // Face culling rules:
            // - Skip if neighbor is opaque
            // - Skip internal faces between identical translucent blocks (water-water, glass-glass)
            if (nbDef.opaque) continue;
            if (def.translucent && nb === b) continue;

            const tile = def.faces[face.name];
            const [skyRaw, blkRaw] = getL(nx, ny, nz);
            const selfGlow = def.light / 15;
            const skyF = skyRaw / 15;
            const blkF = Math.max(blkRaw / 15, selfGlow);

            const verts = [null, null, null, null];
            const aos = [3, 3, 3, 3];

            for (let c = 0; c < 4; c++) {
              const corner = face.corners[c];
              let vx = wx + corner[0];
              let vy = y + corner[1];
              let vz = wz + corner[2];
              if (waterTopDrop > 0 && corner[1] === 1) {
                vy -= waterTopDrop;
              }

              let ao = 3;
              if (!def.translucent && selfGlow === 0) {
                const su = corner[5];
                const sv = corner[6];
                const s1 = isOccluding(nx + face.uAxis[0] * su, ny + face.uAxis[1] * su, nz + face.uAxis[2] * su);
                const s2 = isOccluding(nx + face.vAxis[0] * sv, ny + face.vAxis[1] * sv, nz + face.vAxis[2] * sv);
                const cr = isOccluding(
                  nx + face.uAxis[0] * su + face.vAxis[0] * sv,
                  ny + face.uAxis[1] * su + face.vAxis[1] * sv,
                  nz + face.uAxis[2] * su + face.vAxis[2] * sv
                );
                ao = vertexAO(s1, s2, cr);
              }
              aos[c] = ao;
              const shade = face.shade * AO_CURVE[ao];
              verts[c] = [vx, vy, vz, corner[3], corner[4], tile, shade, skyF, blkF];
            }

            // Flip quad diagonal when needed to fix AO interpolation artifacts
            const flip = aos[0] + aos[2] < aos[1] + aos[3];
            target.pushQuad(verts[0], verts[1], verts[2], verts[3], flip);
          }
        }
      }
    }

    return {
      opaque: opaque.toFloat32Array(),
      water: water.toFloat32Array(),
    };
  }

  VC.mesher = {
    STRIDE,
    buildChunkMesh,
  };
})(window.VC || (window.VC = {}));
