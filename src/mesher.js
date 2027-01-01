'use strict';

(function (VC) {
  const { BLOCK, BLOCK_DEFS, CHUNK_SIZE, CHUNK_HEIGHT } = VC;

  // Vertex stride = 9 floats: [x, y, z, u, v, tile, shade, sky, block]
  const STRIDE = 9;

  // Ambient Occlusion brightness curve (classic 4-level AO)
  const AO_CURVE = [0.44, 0.64, 0.82, 1.0];

  // 6 block faces with CCW outward winding, UVs, directional shade, and AO neighbor axes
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

  class MeshBuilder {
    constructor(initialFloats = 24576) {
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

  // Emit a fine 3D sub-voxel box [x0..x1, y0..y1, z0..z1] inside cell (wx, y, wz) with proportional texel UVs
  function emitSubBox(out, wx, y, wz, x0, y0, z0, x1, y1, z1, tileSpec, defaultFaces, skyF, blkF, fullFaceUV = false) {
    const X0 = wx + x0, X1 = wx + x1;
    const Y0 = y + y0, Y1 = y + y1;
    const Z0 = wz + z0, Z1 = wz + z1;

    let fTop, fBot, fN, fS, fE, fW;
    if (typeof tileSpec === 'number') {
      fTop = fBot = fN = fS = fE = fW = tileSpec;
    } else if (tileSpec && typeof tileSpec === 'object') {
      fTop = tileSpec.top; fBot = tileSpec.bottom;
      fN = tileSpec.north; fS = tileSpec.south;
      fE = tileSpec.east; fW = tileSpec.west;
    } else {
      fTop = defaultFaces.top; fBot = defaultFaces.bottom;
      fN = defaultFaces.north; fS = defaultFaces.south;
      fE = defaultFaces.east; fW = defaultFaces.west;
    }

    const ux0 = fullFaceUV ? 0 : x0, ux1 = fullFaceUV ? 1 : x1;
    const uz0 = fullFaceUV ? 0 : z0, uz1 = fullFaceUV ? 1 : z1;
    const vy0 = fullFaceUV ? 0 : (1 - y1), vy1 = fullFaceUV ? 1 : (1 - y0);

    // +Y Top
    out.pushQuad(
      [X0, Y1, Z1, ux0, uz1, fTop, 1.0, skyF, blkF],
      [X1, Y1, Z1, ux1, uz1, fTop, 1.0, skyF, blkF],
      [X1, Y1, Z0, ux1, uz0, fTop, 1.0, skyF, blkF],
      [X0, Y1, Z0, ux0, uz0, fTop, 1.0, skyF, blkF]
    );
    // -Y Bottom
    out.pushQuad(
      [X0, Y0, Z0, ux0, uz1, fBot, 0.56, skyF, blkF],
      [X1, Y0, Z0, ux1, uz1, fBot, 0.56, skyF, blkF],
      [X1, Y0, Z1, ux1, uz0, fBot, 0.56, skyF, blkF],
      [X0, Y0, Z1, ux0, uz0, fBot, 0.56, skyF, blkF]
    );
    // -Z North
    out.pushQuad(
      [X1, Y0, Z0, fullFaceUV ? 0 : (1 - x1), vy1, fN, 0.86, skyF, blkF],
      [X0, Y0, Z0, fullFaceUV ? 1 : (1 - x0), vy1, fN, 0.86, skyF, blkF],
      [X0, Y1, Z0, fullFaceUV ? 1 : (1 - x0), vy0, fN, 0.86, skyF, blkF],
      [X1, Y1, Z0, fullFaceUV ? 0 : (1 - x1), vy0, fN, 0.86, skyF, blkF]
    );
    // +Z South
    out.pushQuad(
      [X0, Y0, Z1, ux0, vy1, fS, 0.86, skyF, blkF],
      [X1, Y0, Z1, ux1, vy1, fS, 0.86, skyF, blkF],
      [X1, Y1, Z1, ux1, vy0, fS, 0.86, skyF, blkF],
      [X0, Y1, Z1, ux0, vy0, fS, 0.86, skyF, blkF]
    );
    // +X East
    out.pushQuad(
      [X1, Y0, Z1, fullFaceUV ? 0 : (1 - z1), vy1, fE, 0.74, skyF, blkF],
      [X1, Y0, Z0, fullFaceUV ? 1 : (1 - z0), vy1, fE, 0.74, skyF, blkF],
      [X1, Y1, Z0, fullFaceUV ? 1 : (1 - z0), vy0, fE, 0.74, skyF, blkF],
      [X1, Y1, Z1, fullFaceUV ? 0 : (1 - z1), vy0, fE, 0.74, skyF, blkF]
    );
    // -X West
    out.pushQuad(
      [X0, Y0, Z0, uz0, vy1, fW, 0.74, skyF, blkF],
      [X0, Y0, Z1, uz1, vy1, fW, 0.74, skyF, blkF],
      [X0, Y1, Z1, uz1, vy0, fW, 0.74, skyF, blkF],
      [X0, Y1, Z0, uz0, vy0, fW, 0.74, skyF, blkF]
    );
  }

  function buildChunkMesh(world, chunk) {
    if (chunk.minY > chunk.maxY) {
      return { opaque: new Float32Array(0), water: new Float32Array(0) };
    }

    const opaque = new MeshBuilder(32768);
    const water = new MeshBuilder(4096);

    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const blocks = chunk.blocks;
    const lightArr = chunk.light;
    const defaultSky = world.realm && world.realm.clouds === false ? 0 : 15;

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

    const readSky = (lx, y, lz) => {
      if (y >= CHUNK_HEIGHT) return defaultSky;
      if (y < 0) return 0;
      if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
        return lightArr[(y << 8) | (lz << 4) | lx] >> 4;
      }
      return world.getLight(wx0 + lx, y, wz0 + lz)[0];
    };

    const readBlk = (lx, y, lz) => {
      if (y < 0 || y >= CHUNK_HEIGHT) return 0;
      if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
        return lightArr[(y << 8) | (lz << 4) | lx] & 15;
      }
      return world.getLight(wx0 + lx, y, wz0 + lz)[1];
    };

    const yStart = Math.max(0, chunk.minY);
    const yEnd = Math.min(CHUNK_HEIGHT - 1, chunk.maxY);

    for (let y = yStart; y <= yEnd; y++) {
      const yShift = y << 8;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const zShift = yShift | (lz << 4);
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const b = blocks[zShift | lx];
          if (b === BLOCK.AIR) continue;

          const def = BLOCK_DEFS[b];
          const wx = wx0 + lx;
          const wz = wz0 + lz;

          // 1. Crossed X-shaped flora (tall grass, flowers)
          if (def.cross) {
            const tile = def.faces.north;
            const s = readSky(lx, y, lz) / 15;
            const bl = readBlk(lx, y, lz) / 15;
            const m = 0.08;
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

          // 2. 3D Torch geometry (slim glowing stick)
          if (def.torch) {
            const tile = def.faces.north;
            const x0 = wx + 0.43, x1 = wx + 0.57;
            const z0 = wz + 0.43, z1 = wz + 0.57;
            const y0 = y, y1 = y + 0.72;
            const u0 = 6 / 16, u1 = 10 / 16;
            const v0 = 2 / 16, v1 = 1.0;
            opaque.pushQuad([x0, y0, z1, u0, v1, tile, 1, 1, 1], [x1, y0, z1, u1, v1, tile, 1, 1, 1], [x1, y1, z1, u1, v0, tile, 1, 1, 1], [x0, y1, z1, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x1, y0, z0, u0, v1, tile, 1, 1, 1], [x0, y0, z0, u1, v1, tile, 1, 1, 1], [x0, y1, z0, u1, v0, tile, 1, 1, 1], [x1, y1, z0, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x1, y0, z1, u0, v1, tile, 1, 1, 1], [x1, y0, z0, u1, v1, tile, 1, 1, 1], [x1, y1, z0, u1, v0, tile, 1, 1, 1], [x1, y1, z1, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x0, y0, z0, u0, v1, tile, 1, 1, 1], [x0, y0, z1, u1, v1, tile, 1, 1, 1], [x0, y1, z1, u1, v0, tile, 1, 1, 1], [x0, y1, z0, u0, v0, tile, 1, 1, 1]);
            opaque.pushQuad([x0, y1, z1, 7 / 16, 4 / 16, tile, 1, 1, 1], [x1, y1, z1, 9 / 16, 4 / 16, tile, 1, 1, 1], [x1, y1, z0, 9 / 16, 2 / 16, tile, 1, 1, 1], [x0, y1, z0, 7 / 16, 2 / 16, tile, 1, 1, 1]);
            continue;
          }

          // 3. Auto-connecting 3D Industrial Pipe Conduit (fine 0.24 diameter pipes + bolted flanges + hangers)
          if (b === BLOCK.PIPE_CONDUIT) {
            const skyF = readSky(lx, y, lz) / 15;
            const blkF = readBlk(lx, y, lz) / 15;
            const tile = def.faces.north;
            const isPipeNb = (nb) => nb === BLOCK.PIPE_CONDUIT || nb === BLOCK.VENT_DUCT || nb === BLOCK.FURNACE;
            let cxN = isPipeNb(getB(lx - 1, y, lz));
            let cxP = isPipeNb(getB(lx + 1, y, lz));
            let czN = isPipeNb(getB(lx, y, lz - 1));
            let czP = isPipeNb(getB(lx, y, lz + 1));
            const cyP = isPipeNb(getB(lx, y + 1, lz));
            const cyN = isPipeNb(getB(lx, y - 1, lz));

            // If isolated, align along adjacent walls or default Z run
            if (!cxN && !cxP && !czN && !czP && !cyP && !cyN) {
              if (isOccluding(lx - 1, y, lz) || isOccluding(lx + 1, y, lz)) {
                cxN = cxP = true;
              } else {
                czN = czP = true;
              }
            }

            // Central bolted junction collar
            emitSubBox(opaque, wx, y, wz, 0.34, 0.34, 0.34, 0.66, 0.66, 0.66, tile, def.faces, skyF, blkF);
            if (cxN) {
              emitSubBox(opaque, wx, y, wz, 0.0, 0.38, 0.38, 0.34, 0.62, 0.62, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.02, 0.33, 0.33, 0.09, 0.67, 0.67, VC.TILE.RUSTED_METAL, def.faces, skyF, blkF);
            }
            if (cxP) {
              emitSubBox(opaque, wx, y, wz, 0.66, 0.38, 0.38, 1.0, 0.62, 0.62, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.91, 0.33, 0.33, 0.98, 0.67, 0.67, VC.TILE.RUSTED_METAL, def.faces, skyF, blkF);
            }
            if (czN) {
              emitSubBox(opaque, wx, y, wz, 0.38, 0.38, 0.0, 0.62, 0.62, 0.34, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.33, 0.33, 0.02, 0.67, 0.67, 0.09, VC.TILE.RUSTED_METAL, def.faces, skyF, blkF);
            }
            if (czP) {
              emitSubBox(opaque, wx, y, wz, 0.38, 0.38, 0.66, 0.62, 0.62, 1.0, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.33, 0.33, 0.91, 0.67, 0.67, 0.98, VC.TILE.RUSTED_METAL, def.faces, skyF, blkF);
            }
            if (cyP) {
              emitSubBox(opaque, wx, y, wz, 0.38, 0.66, 0.38, 0.62, 1.0, 0.62, tile, def.faces, skyF, blkF);
            } else if (isOccluding(lx, y + 1, lz)) {
              // Ceiling mounting strap
              emitSubBox(opaque, wx, y, wz, 0.46, 0.66, 0.46, 0.54, 1.0, 0.54, VC.TILE.RUSTED_METAL, def.faces, skyF, blkF);
            }
            if (cyN) {
              emitSubBox(opaque, wx, y, wz, 0.38, 0.0, 0.38, 0.62, 0.34, 0.62, tile, def.faces, skyF, blkF);
            }
            continue;
          }

          // 4. Auto-connecting 3D Steel Safety Railing / Balustrade
          if (b === BLOCK.RAILING) {
            const skyF = readSky(lx, y, lz) / 15;
            const blkF = readBlk(lx, y, lz) / 15;
            const tile = def.faces.north;
            const canJoin = (nb) => nb === BLOCK.RAILING || (BLOCK_DEFS[nb] && BLOCK_DEFS[nb].opaque);
            let cxN = canJoin(getB(lx - 1, y, lz));
            let cxP = canJoin(getB(lx + 1, y, lz));
            let czN = canJoin(getB(lx, y, lz - 1));
            let czP = canJoin(getB(lx, y, lz + 1));
            if (!cxN && !cxP && !czN && !czP) cxN = cxP = true;

            // Center vertical post
            emitSubBox(opaque, wx, y, wz, 0.44, 0.0, 0.44, 0.56, 0.98, 0.56, tile, def.faces, skyF, blkF);
            if (cxN) {
              emitSubBox(opaque, wx, y, wz, 0.0, 0.88, 0.45, 0.44, 0.97, 0.55, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.0, 0.46, 0.46, 0.44, 0.53, 0.54, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.16, 0.0, 0.46, 0.23, 0.88, 0.54, tile, def.faces, skyF, blkF);
            }
            if (cxP) {
              emitSubBox(opaque, wx, y, wz, 0.56, 0.88, 0.45, 1.0, 0.97, 0.55, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.56, 0.46, 0.46, 1.0, 0.53, 0.54, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.77, 0.0, 0.46, 0.84, 0.88, 0.54, tile, def.faces, skyF, blkF);
            }
            if (czN) {
              emitSubBox(opaque, wx, y, wz, 0.45, 0.88, 0.0, 0.55, 0.97, 0.44, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.46, 0.46, 0.0, 0.54, 0.53, 0.44, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.46, 0.0, 0.16, 0.54, 0.88, 0.23, tile, def.faces, skyF, blkF);
            }
            if (czP) {
              emitSubBox(opaque, wx, y, wz, 0.45, 0.88, 0.56, 0.55, 0.97, 1.0, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.46, 0.46, 0.56, 0.54, 0.53, 1.0, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.46, 0.0, 0.77, 0.54, 0.88, 0.84, tile, def.faces, skyF, blkF);
            }
            continue;
          }

          // 5. Auto-connecting 3D Rusted Containment / Asylum Iron Bars
          if (b === BLOCK.IRON_BARS) {
            const skyF = readSky(lx, y, lz) / 15;
            const blkF = readBlk(lx, y, lz) / 15;
            const tile = def.faces.north;
            const canJoin = (nb) => nb === BLOCK.IRON_BARS || (BLOCK_DEFS[nb] && BLOCK_DEFS[nb].opaque);
            let cxN = canJoin(getB(lx - 1, y, lz));
            let cxP = canJoin(getB(lx + 1, y, lz));
            let czN = canJoin(getB(lx, y, lz - 1));
            let czP = canJoin(getB(lx, y, lz + 1));
            if (!cxN && !cxP && !czN && !czP) cxN = cxP = true;

            // Center vertical iron rod
            emitSubBox(opaque, wx, y, wz, 0.46, 0.0, 0.46, 0.54, 1.0, 0.54, tile, def.faces, skyF, blkF);
            if (cxN) {
              emitSubBox(opaque, wx, y, wz, 0.17, 0.0, 0.465, 0.24, 1.0, 0.535, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.0, 0.22, 0.47, 0.46, 0.28, 0.53, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.0, 0.74, 0.47, 0.46, 0.80, 0.53, tile, def.faces, skyF, blkF);
            }
            if (cxP) {
              emitSubBox(opaque, wx, y, wz, 0.76, 0.0, 0.465, 0.83, 1.0, 0.535, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.54, 0.22, 0.47, 1.0, 0.28, 0.53, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.54, 0.74, 0.47, 1.0, 0.80, 0.53, tile, def.faces, skyF, blkF);
            }
            if (czN) {
              emitSubBox(opaque, wx, y, wz, 0.465, 0.0, 0.17, 0.535, 1.0, 0.24, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.47, 0.22, 0.0, 0.53, 0.28, 0.46, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.47, 0.74, 0.0, 0.53, 0.80, 0.46, tile, def.faces, skyF, blkF);
            }
            if (czP) {
              emitSubBox(opaque, wx, y, wz, 0.465, 0.0, 0.76, 0.535, 1.0, 0.83, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.47, 0.22, 0.54, 0.53, 0.28, 1.0, tile, def.faces, skyF, blkF);
              emitSubBox(opaque, wx, y, wz, 0.47, 0.74, 0.54, 0.53, 0.80, 1.0, tile, def.faces, skyF, blkF);
            }
            continue;
          }

          // 6. Declarative multi-box sub-voxel 3D props (EXIT signs, hanging bulbs, emergency beacons, CRT monitors, desks, chairs, barricades)
          if (def.boxes) {
            const skyBase = readSky(lx, y, lz) / 15;
            const blkBase = readBlk(lx, y, lz) / 15;
            const fullUV = b === BLOCK.EXIT_SIGN || b === BLOCK.CRT_MONITOR || b === BLOCK.CAUTION_BARRICADE;
            for (let bi = 0; bi < def.boxes.length; bi++) {
              const bx = def.boxes[bi];
              const glow = bx[7] || 0;
              emitSubBox(opaque, wx, y, wz, bx[0], bx[1], bx[2], bx[3], bx[4], bx[5], bx[6], def.faces, skyBase, Math.max(blkBase, glow), fullUV && bi === (b === BLOCK.CAUTION_BARRICADE ? 0 : def.boxes.length - 1));
            }
            continue;
          }

          // 7. Full-cube blocks (with smooth 4-sample per-vertex lighting + vertex AO)
          const target = def.translucent ? water : opaque;
          const isWater = def.fluid;
          const waterTopDrop = isWater && getB(lx, y + 1, lz) !== BLOCK.WATER ? 0.125 : 0;
          const selfGlow = def.light / 15;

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
            // - Skip internal faces between adjacent steel grates so grate floors stay crisp
            if (nbDef.opaque) continue;
            if (def.translucent && nb === b) continue;
            if (b === BLOCK.IRON_GRATE && nb === BLOCK.IRON_GRATE) continue;

            const tile = def.faces[face.name];
            const baseSky = readSky(nx, ny, nz);
            const baseBlk = readBlk(nx, ny, nz);

            const verts = [null, null, null, null];
            const aos = [3, 3, 3, 3];
            const bright = [0, 0, 0, 0];

            const ux = face.uAxis[0], uy = face.uAxis[1], uz = face.uAxis[2];
            const vxA = face.vAxis[0], vyA = face.vAxis[1], vzA = face.vAxis[2];

            for (let c = 0; c < 4; c++) {
              const corner = face.corners[c];
              let vx = wx + corner[0];
              let vy = y + corner[1];
              let vz = wz + corner[2];
              if (waterTopDrop > 0 && corner[1] === 1) {
                vy -= waterTopDrop;
              }

              const su = corner[5];
              const sv = corner[6];
              const p1x = nx + ux * su, p1y = ny + uy * su, p1z = nz + uz * su;
              const p2x = nx + vxA * sv, p2y = ny + vyA * sv, p2z = nz + vzA * sv;
              const p3x = p1x + vxA * sv, p3y = p1y + vyA * sv, p3z = p1z + vzA * sv;

              const b1 = getB(p1x, p1y, p1z);
              const b2 = getB(p2x, p2y, p2z);
              const d1 = BLOCK_DEFS[b1];
              const d2 = BLOCK_DEFS[b2];
              const s1 = d1 && d1.opaque ? 1 : 0;
              const s2 = d2 && d2.opaque ? 1 : 0;

              let s3 = 1;
              let d3 = null;
              if (!(s1 && s2)) {
                const b3 = getB(p3x, p3y, p3z);
                d3 = BLOCK_DEFS[b3];
                s3 = d3 && d3.opaque ? 1 : 0;
              }

              let ao = 3;
              if (!def.translucent && selfGlow === 0) {
                ao = vertexAO(s1, s2, s3);
              }
              aos[c] = ao;

              // Smooth per-vertex skylight & blocklight averaged across non-occluding corner voxels
              let sumSky = baseSky;
              let sumBlk = baseBlk;
              let samples = 1;

              if (!s1) {
                sumSky += readSky(p1x, p1y, p1z);
                sumBlk += readBlk(p1x, p1y, p1z);
                samples++;
              } else if (d1 && d1.light > 0) {
                sumBlk += d1.light;
                samples++;
              }

              if (!s2) {
                sumSky += readSky(p2x, p2y, p2z);
                sumBlk += readBlk(p2x, p2y, p2z);
                samples++;
              } else if (d2 && d2.light > 0) {
                sumBlk += d2.light;
                samples++;
              }

              if (!(s1 && s2)) {
                if (!s3) {
                  sumSky += readSky(p3x, p3y, p3z);
                  sumBlk += readBlk(p3x, p3y, p3z);
                  samples++;
                } else if (d3 && d3.light > 0) {
                  sumBlk += d3.light;
                  samples++;
                }
              }

              const inv = 1 / (samples * 15);
              const vSky = sumSky * inv;
              const vBlk = Math.max(sumBlk * inv, selfGlow);
              const shade = face.shade * AO_CURVE[ao];

              bright[c] = shade * (0.25 + Math.max(vSky, vBlk));
              verts[c] = [vx, vy, vz, corner[3], corner[4], tile, shade, vSky, vBlk];
            }

            // Flip quad diagonal to keep both AO and smooth vertex lighting crease-free
            const aoDiff = (aos[0] + aos[2]) - (aos[1] + aos[3]);
            const flip = aoDiff < 0 || (aoDiff === 0 && Math.abs(bright[0] - bright[2]) > Math.abs(bright[1] - bright[3]) + 0.015);
            target.pushQuad(verts[0], verts[1], verts[2], verts[3], flip);

            // Emit underside of top water surface so underwater views see the surface even with backface culling enabled
            if (isWater && f === 0 && nb !== BLOCK.WATER) {
              target.pushQuad(verts[3], verts[2], verts[1], verts[0], flip);
            }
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
