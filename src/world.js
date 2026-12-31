'use strict';

(function (VC) {
  const { BLOCK, BLOCK_DEFS, isSolid, isOpaque } = VC;
  const { PerlinNoise } = VC;
  const { clamp, hash2D, hash3D, hashString } = VC.math;

  const CHUNK_SIZE = 16;
  const CHUNK_HEIGHT = 128;
  const SEA_LEVEL = 32;

  const BIOME = {
    OCEAN: 'Ocean',
    BEACH: 'Beach',
    PLAINS: 'Plains',
    FOREST: 'Forest',
    DESERT: 'Desert',
    MOUNTAINS: 'Mountains',
    TAIGA: 'Snowy Taiga',
  };

  class Chunk {
    constructor(cx, cz) {
      this.cx = cx;
      this.cz = cz;
      this.key = `${cx},${cz}`;
      this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
      this.light = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
      this.dirtyMesh = true;
      this.dirtyLight = true;
      this.opaqueMesh = null;
      this.waterMesh = null;
    }

    idx(x, y, z) {
      return (y << 8) | (z << 4) | x;
    }

    getBlock(x, y, z) {
      if (y < 0 || y >= CHUNK_HEIGHT) return BLOCK.AIR;
      return this.blocks[(y << 8) | (z << 4) | x];
    }

    setBlock(x, y, z, id) {
      if (y < 0 || y >= CHUNK_HEIGHT) return;
      this.blocks[(y << 8) | (z << 4) | x] = id;
    }

    getSkyLight(x, y, z) {
      if (y >= CHUNK_HEIGHT) return 15;
      if (y < 0) return 0;
      return this.light[(y << 8) | (z << 4) | x] >> 4;
    }

    getBlockLight(x, y, z) {
      if (y < 0 || y >= CHUNK_HEIGHT) return 0;
      return this.light[(y << 8) | (z << 4) | x] & 15;
    }

    setSkyLight(x, y, z, val) {
      const i = (y << 8) | (z << 4) | x;
      this.light[i] = ((val & 15) << 4) | (this.light[i] & 15);
    }

    setBlockLight(x, y, z, val) {
      const i = (y << 8) | (z << 4) | x;
      this.light[i] = (this.light[i] & 0xF0) | (val & 15);
    }
  }

  class World {
    constructor(seedInput, realmChoice = 'auto') {
      this.seedText = String(seedInput || Math.floor(Math.random() * 9999999));
      this.seed = hashString(this.seedText);
      this.realmId = VC.liminal ? VC.liminal.pickRealmFromSeed(this.seed, realmChoice) : 'overworld';
      this.realm = VC.liminal ? VC.liminal.REALMS[this.realmId] : { id: 'overworld', name: 'Regular Overworld', shortName: 'Overworld', category: 'regular', allowMobs: true, clouds: true, atmosphere: null };

      this.contNoise = new PerlinNoise(this.seed ^ 0x12345678);
      this.hillNoise = new PerlinNoise(this.seed ^ 0x9abcdef0);
      this.detailNoise = new PerlinNoise(this.seed ^ 0x55aa55aa);
      this.tempNoise = new PerlinNoise(this.seed ^ 0x2468ace0);
      this.moistNoise = new PerlinNoise(this.seed ^ 0x13579bdf);
      this.caveNoiseA = new PerlinNoise(this.seed ^ 0x77113399);
      this.caveNoiseB = new PerlinNoise(this.seed ^ 0x4488cc22);

      this.chunks = new Map();
      this.edits = new Map(); // "x,y,z" -> blockId
      this.chunkEdits = new Map(); // "cx,cz" -> Array<[lx, y, lz, id]>

      // Reusable BFS queues for fast lighting without GC churn
      this._skyQueue = new Int32Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE * 2);
      this._blkQueue = new Int32Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE * 2);
    }

    chunkCoords(wx, wz) {
      return [Math.floor(wx / CHUNK_SIZE), Math.floor(wz / CHUNK_SIZE)];
    }

    getChunk(cx, cz) {
      return this.chunks.get(`${cx},${cz}`) || null;
    }

    getSpawnPoint() {
      if (this.realmId !== 'overworld' && VC.liminal) {
        return VC.liminal.getSafeSpawn(this, this.realmId);
      }
      const sy = this.getSurfaceHeight(0, 0);
      return { x: 0.5, y: sy + 1.5, z: 0.5 };
    }

    getColumnInfo(wx, wz) {
      const temp = this.tempNoise.fbm2(wx * 0.0032, wz * 0.0032, 3);
      const moist = this.moistNoise.fbm2(wx * 0.0032, wz * 0.0032, 3);
      const cont = this.contNoise.fbm2(wx * 0.0042, wz * 0.0042, 4);
      const hills = this.hillNoise.fbm2(wx * 0.014, wz * 0.014, 3);
      const ridged = this.hillNoise.ridged2(wx * 0.0075, wz * 0.0075, 3);
      const detail = this.detailNoise.noise2(wx * 0.045, wz * 0.045);

      // Gentle flat spawn clearing near (0, 0) so spawn is always scenic & playable
      const distSpawn = Math.hypot(wx, wz);
      const spawnBlend = clamp((distSpawn - 18) / 28, 0, 1);

      let height;
      let biome;
      if (cont < -0.18) {
        biome = BIOME.OCEAN;
        height = SEA_LEVEL - 10 + (cont + 0.18) * 32 + hills * 4;
      } else if (cont < -0.11) {
        biome = BIOME.BEACH;
        height = SEA_LEVEL + (cont + 0.11) * 18 + detail * 1.5;
      } else if (temp > 0.22 && moist < 0.06) {
        biome = BIOME.DESERT;
        height = SEA_LEVEL + 4 + (cont + 0.11) * 20 + hills * 7 + detail * 2;
      } else if (cont > 0.28 || ridged > 0.72) {
        biome = temp < -0.12 ? BIOME.TAIGA : BIOME.MOUNTAINS;
        const mFactor = Math.max(0, cont - 0.18) * 58 + Math.max(0, ridged - 0.58) * 44;
        height = SEA_LEVEL + 7 + mFactor + hills * 11 + detail * 3;
      } else if (temp < -0.22) {
        biome = BIOME.TAIGA;
        height = SEA_LEVEL + 6 + (cont + 0.11) * 26 + hills * 8 + detail * 2;
      } else if (moist > 0.05) {
        biome = BIOME.FOREST;
        height = SEA_LEVEL + 5 + (cont + 0.11) * 22 + hills * 7 + detail * 2;
      } else {
        biome = BIOME.PLAINS;
        height = SEA_LEVEL + 4 + (cont + 0.11) * 14 + hills * 4.5 + detail * 1.5;
      }

      if (spawnBlend < 1) {
        const flatTarget = SEA_LEVEL + 6;
        height = flatTarget * (1 - spawnBlend) + height * spawnBlend;
        if (distSpawn < 24 && (biome === BIOME.OCEAN || biome === BIOME.DESERT)) {
          biome = BIOME.PLAINS;
        }
      }

      const h = clamp(Math.floor(height), 6, CHUNK_HEIGHT - 16);
      if (h <= SEA_LEVEL + 1 && biome !== BIOME.OCEAN && biome !== BIOME.TAIGA) {
        biome = h < SEA_LEVEL ? BIOME.OCEAN : BIOME.BEACH;
      }
      return { height: h, biome };
    }

    getBiomeAt(wx, wz) {
      if (this.realmId !== 'overworld') return this.realm.shortName;
      return this.getColumnInfo(wx, wz).biome;
    }

    getSurfaceHeight(wx, wz) {
      const cx = Math.floor(wx / CHUNK_SIZE);
      const cz = Math.floor(wz / CHUNK_SIZE);
      const chunk = this.getChunk(cx, cz);
      if (chunk) {
        const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        for (let y = CHUNK_HEIGHT - 1; y >= 1; y--) {
          const b = chunk.getBlock(lx, y, lz);
          if (isSolid(b)) return y;
        }
      }
      return Math.max(SEA_LEVEL, this.getColumnInfo(wx, wz).height);
    }

    generateChunk(cx, cz) {
      const key = `${cx},${cz}`;
      if (this.chunks.has(key)) return this.chunks.get(key);

      const chunk = new Chunk(cx, cz);

      if (this.realmId !== 'overworld' && VC.liminal) {
        VC.liminal.generateLiminalChunk(this, chunk, this.realmId);
      } else {
        this._generateOverworldChunk(chunk, cx, cz);
      }

      // Re-apply saved player block edits for this chunk
      const saved = this.chunkEdits.get(key);
      if (saved) {
        for (let i = 0; i < saved.length; i++) {
          const [lx, y, lz, id] = saved[i];
          chunk.setBlock(lx, y, lz, id);
        }
      }

      this.chunks.set(key, chunk);
      this.computeChunkLight(chunk);

      // Mark already-loaded neighbors dirty so seam faces & AO update
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dx, dz] of dirs) {
        const nb = this.getChunk(cx + dx, cz + dz);
        if (nb) nb.dirtyMesh = true;
      }

      return chunk;
    }

    _generateOverworldChunk(chunk, cx, cz) {
      const wx0 = cx * CHUNK_SIZE;
      const wz0 = cz * CHUNK_SIZE;

      const colHeights = new Int16Array(CHUNK_SIZE * CHUNK_SIZE);
      const colBiomes = new Array(CHUNK_SIZE * CHUNK_SIZE);

      // 1. Base terrain, biomes, caves, ores, water
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const wx = wx0 + lx;
          const wz = wz0 + lz;
          const info = this.getColumnInfo(wx, wz);
          const h = info.height;
          const biome = info.biome;
          colHeights[(lz << 4) | lx] = h;
          colBiomes[(lz << 4) | lx] = biome;

          chunk.setBlock(lx, 0, lz, BLOCK.BEDROCK);

          const isUnderwater = h < SEA_LEVEL;
          for (let y = 1; y <= h; y++) {
            // Bedrock jagged transition at y=1..2
            if (y <= 2 && hash3D(wx, y, wz, this.seed ^ 91) < (3 - y) * 0.42) {
              chunk.setBlock(lx, y, lz, BLOCK.BEDROCK);
              continue;
            }

            // 3D Caves (stay away from underwater ocean floor to avoid weird holes)
            if (y >= 4 && y <= h - (isUnderwater ? 6 : 2)) {
              const ca = this.caveNoiseA.noise3(wx * 0.055, y * 0.075, wz * 0.055);
              const cb = this.caveNoiseB.noise3(wx * 0.055, y * 0.075, wz * 0.055);
              const ridge = ca * ca + cb * cb;
              if (ridge < 0.0115 || (y < 24 && ca > 0.34)) {
                continue; // leave AIR
              }
            }

            let blockId = BLOCK.STONE;
            if (y === h) {
              if (isUnderwater) {
                blockId = hash2D(wx, wz, this.seed ^ 12) < 0.3 ? BLOCK.GRAVEL : BLOCK.SAND;
              } else if (biome === BIOME.DESERT || biome === BIOME.BEACH) {
                blockId = BLOCK.SAND;
              } else if (biome === BIOME.TAIGA || h >= 64) {
                blockId = h >= 68 ? BLOCK.SNOW_BLOCK : BLOCK.SNOW_GRASS;
              } else if (biome === BIOME.MOUNTAINS && h >= 55) {
                blockId = BLOCK.STONE;
              } else {
                blockId = BLOCK.GRASS;
              }
            } else if (y >= h - 3) {
              if (biome === BIOME.DESERT) {
                blockId = y >= h - 2 ? BLOCK.SAND : BLOCK.SANDSTONE;
              } else if (biome === BIOME.BEACH || isUnderwater) {
                blockId = BLOCK.SAND;
              } else if (biome === BIOME.MOUNTAINS && h >= 55) {
                blockId = BLOCK.STONE;
              } else {
                blockId = BLOCK.DIRT;
              }
            } else {
              // Ores inside stone
              const r = hash3D(wx, y, wz, this.seed ^ 441);
              if (y <= 15 && r < 0.0045) blockId = BLOCK.DIAMOND_ORE;
              else if (y <= 26 && r < 0.011) blockId = BLOCK.GOLD_ORE;
              else if (y <= 46 && r < 0.025) blockId = BLOCK.IRON_ORE;
              else if (y <= 60 && r < 0.044) blockId = BLOCK.COAL_ORE;
              else if (y <= 35 && r > 0.985) blockId = BLOCK.GRAVEL;
            }
            chunk.setBlock(lx, y, lz, blockId);
          }

          // Water up to sea level
          if (h < SEA_LEVEL) {
            for (let y = h + 1; y <= SEA_LEVEL; y++) {
              chunk.setBlock(lx, y, lz, BLOCK.WATER);
            }
          }

          // Surface flora (tall grass, poppies, dandelions, desert cactus)
          if (h > SEA_LEVEL) {
            const top = chunk.getBlock(lx, h, lz);
            const rFlora = hash2D(wx, wz, this.seed ^ 777);
            if (top === BLOCK.GRASS) {
              if (rFlora < 0.095) chunk.setBlock(lx, h + 1, lz, BLOCK.TALL_GRASS);
              else if (rFlora < 0.106) chunk.setBlock(lx, h + 1, lz, BLOCK.POPPY);
              else if (rFlora < 0.117) chunk.setBlock(lx, h + 1, lz, BLOCK.DANDELION);
            } else if (top === BLOCK.SAND && biome === BIOME.DESERT && rFlora < 0.007) {
              const ch = 2 + ((hash2D(wx, wz, this.seed ^ 778) * 2) | 0);
              for (let cy = 1; cy <= ch; cy++) chunk.setBlock(lx, h + cy, lz, BLOCK.CACTUS);
            }
          }
        }
      }

      // 2. Cross-chunk seamless Trees (jittered 6x6 world grid — zero chunk border clipping!)
      const GRID = 6;
      const gMinX = Math.floor((wx0 - 4) / GRID);
      const gMaxX = Math.floor((wx0 + CHUNK_SIZE + 4) / GRID);
      const gMinZ = Math.floor((wz0 - 4) / GRID);
      const gMaxZ = Math.floor((wz0 + CHUNK_SIZE + 4) / GRID);

      for (let gx = gMinX; gx <= gMaxX; gx++) {
        for (let gz = gMinZ; gz <= gMaxZ; gz++) {
          const rx = hash2D(gx, gz, this.seed ^ 301);
          const rz = hash2D(gx, gz, this.seed ^ 302);
          const tx = gx * GRID + ((rx * GRID) | 0);
          const tz = gz * GRID + ((rz * GRID) | 0);

          // Keep immediate spawn (0, 0) clear for landing & starter cottage
          if (Math.hypot(tx, tz) < 11) continue;

          const info = this.getColumnInfo(tx, tz);
          if (info.height <= SEA_LEVEL + 1) continue;

          let chance = 0;
          let treeType = 'oak';
          if (info.biome === BIOME.FOREST) {
            chance = 0.52;
            treeType = hash2D(gx, gz, this.seed ^ 305) < 0.35 ? 'birch' : 'oak';
          } else if (info.biome === BIOME.PLAINS) {
            chance = 0.09;
            treeType = 'oak';
          } else if (info.biome === BIOME.TAIGA) {
            chance = 0.36;
            treeType = 'spruce';
          } else {
            continue;
          }

          if (hash2D(gx, gz, this.seed ^ 303) > chance) continue;

          this._stampTreeIntoChunk(chunk, wx0, wz0, tx, info.height + 1, tz, treeType, gx, gz);
        }
      }

      // 3. Cozy Starter Cottage near spawn (around x=8, z=8) so the world has a welcoming landmark!
      if (cx >= 0 && cx <= 1 && cz >= 0 && cz <= 1) {
        const baseH = this.getColumnInfo(10, 10).height;
        this._stampCottageIntoChunk(chunk, wx0, wz0, 10, baseH, 10);
      }
    }

    _stampTreeIntoChunk(chunk, wx0, wz0, tx, ty, tz, type, gx, gz) {
      const logId = type === 'birch' ? BLOCK.BIRCH_LOG : type === 'spruce' ? BLOCK.SPRUCE_LOG : BLOCK.OAK_LOG;
      const leafId = type === 'birch' ? BLOCK.BIRCH_LEAVES : type === 'spruce' ? BLOCK.SPRUCE_LEAVES : BLOCK.OAK_LEAVES;
      const trunkH = type === 'spruce'
        ? 6 + ((hash2D(gx, gz, this.seed ^ 310) * 3) | 0)
        : 4 + ((hash2D(gx, gz, this.seed ^ 310) * 3) | 0);

      const put = (wx, wy, wz, id, overwrite = false) => {
        const lx = wx - wx0;
        const lz = wz - wz0;
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy < 1 || wy >= CHUNK_HEIGHT - 1) return;
        const existing = chunk.getBlock(lx, wy, lz);
        if (overwrite || existing === BLOCK.AIR || existing === BLOCK.TALL_GRASS || existing === BLOCK.POPPY || existing === BLOCK.DANDELION) {
          chunk.setBlock(lx, wy, lz, id);
        }
      };

      // Trunk
      for (let y = 0; y < trunkH; y++) {
        put(tx, ty + y, tz, logId, true);
      }

      if (type === 'spruce') {
        // Conical pine foliage
        for (let dy = 2; dy <= trunkH + 1; dy++) {
          const rad = dy === trunkH + 1 ? 0 : dy >= trunkH - 1 ? 1 : 2;
          for (let dx = -rad; dx <= rad; dx++) {
            for (let dz = -rad; dz <= rad; dz++) {
              if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              if (dx === 0 && dz === 0 && dy < trunkH) continue;
              put(tx + dx, ty + dy, tz + dz, leafId, false);
            }
          }
        }
      } else {
        // Classic rounded oak / birch canopy
        for (let dy = trunkH - 2; dy <= trunkH + 1; dy++) {
          const rad = dy >= trunkH ? 1 : 2;
          for (let dx = -rad; dx <= rad; dx++) {
            for (let dz = -rad; dz <= rad; dz++) {
              if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && hash3D(tx + dx, ty + dy, tz + dz, 99) < 0.65) continue;
              if (dx === 0 && dz === 0 && dy < trunkH) continue;
              put(tx + dx, ty + dy, tz + dz, leafId, false);
            }
          }
        }
      }
    }

    _stampCottageIntoChunk(chunk, wx0, wz0, cx, cy, cz) {
      const put = (wx, wy, wz, id) => {
        const lx = wx - wx0;
        const lz = wz - wz0;
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy < 1 || wy >= CHUNK_HEIGHT - 1) return;
        chunk.setBlock(lx, wy, lz, id);
      };

      const hw = 3; // 7x7 cozy starter house
      const hd = 3;
      const wallH = 4;

      // Foundation + Oak Planks floor
      for (let dx = -hw; dx <= hw; dx++) {
        for (let dz = -hd; dz <= hd; dz++) {
          for (let fy = cy - 3; fy <= cy; fy++) {
            put(cx + dx, fy, cz + dz, fy === cy ? BLOCK.OAK_PLANKS : BLOCK.COBBLESTONE);
          }
          // Clear interior
          for (let iy = 1; iy <= wallH + 2; iy++) {
            put(cx + dx, cy + iy, cz + dz, BLOCK.AIR);
          }
        }
      }

      // Walls with oak log corners & glass windows
      for (let iy = 1; iy <= wallH; iy++) {
        for (let dx = -hw; dx <= hw; dx++) {
          for (let dz = -hd; dz <= hd; dz++) {
            const onX = Math.abs(dx) === hw;
            const onZ = Math.abs(dz) === hd;
            if (!onX && !onZ) continue;
            const isCorner = onX && onZ;
            let b = isCorner ? BLOCK.OAK_LOG : BLOCK.OAK_PLANKS;
            // Doorway facing spawn (-X side)
            if (dx === -hw && dz === 0 && iy <= 2) b = BLOCK.AIR;
            // Windows
            else if (iy === 2 && ((onZ && Math.abs(dx) <= 1) || (dx === hw && Math.abs(dz) <= 1))) {
              b = BLOCK.GLASS;
            }
            put(cx + dx, cy + iy, cz + dz, b);
          }
        }
      }

      // Pitched brick roof
      for (let r = 0; r <= hw + 1; r++) {
        for (let dz = -hd - 1; dz <= hd + 1; dz++) {
          put(cx - hw - 1 + r, cy + wallH + r, cz + dz, BLOCK.BRICKS);
          put(cx + hw + 1 - r, cy + wallH + r, cz + dz, BLOCK.BRICKS);
        }
      }

      // Cozy interior furnishings: Crafting Table, Furnace, Bookshelf, Torches!
      put(cx + 2, cy + 1, cz - 2, BLOCK.CRAFTING_TABLE);
      put(cx + 2, cy + 1, cz - 1, BLOCK.FURNACE);
      put(cx + 2, cy + 1, cz + 2, BLOCK.BOOKSHELF);
      put(cx + 2, cy + 2, cz + 2, BLOCK.BOOKSHELF);
      put(cx, cy + 1, cz, BLOCK.TORCH);
      put(cx - hw - 1, cy + 2, cz - 1, BLOCK.TORCH);
      put(cx - hw - 1, cy + 2, cz + 1, BLOCK.TORCH);
    }

    computeChunkLight(chunk) {
      const blocks = chunk.blocks;
      const light = chunk.light;
      light.fill(0);

      const skyQ = this._skyQueue;
      const blkQ = this._blkQueue;
      let skyHead = 0, skyTail = 0;
      let blkHead = 0, blkTail = 0;

      // 1. Seed direct skylight from top of every column + emissive blocklight
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          let sky = 15;
          for (let y = CHUNK_HEIGHT - 1; y >= 0; y--) {
            const idx = (y << 8) | (lz << 4) | lx;
            const b = blocks[idx];
            const def = BLOCK_DEFS[b];
            if (def.light > 0) {
              light[idx] = (light[idx] & 0xF0) | def.light;
              blkQ[blkTail++] = idx;
            }
            if (sky > 0) {
              if (def.lightAtten >= 15) {
                sky = 0;
              } else {
                sky = Math.max(0, sky - def.lightAtten);
                if (sky > 0) {
                  light[idx] = (sky << 4) | (light[idx] & 15);
                  skyQ[skyTail++] = idx;
                }
              }
            }
          }
        }
      }

      // 2. Flood-fill skylight inside chunk (6-neighborhood)
      while (skyHead < skyTail) {
        const idx = skyQ[skyHead++];
        const cur = light[idx] >> 4;
        if (cur <= 1) continue;
        const lx = idx & 15;
        const lz = (idx >> 4) & 15;
        const y = idx >> 8;

        const trySpread = (nx, ny, nz) => {
          const nIdx = (ny << 8) | (nz << 4) | nx;
          const def = BLOCK_DEFS[blocks[nIdx]];
          if (def.lightAtten >= 15) return;
          const next = cur - Math.max(1, def.lightAtten);
          if (next > (light[nIdx] >> 4)) {
            light[nIdx] = (next << 4) | (light[nIdx] & 15);
            skyQ[skyTail++] = nIdx;
          }
        };

        if (lx > 0) trySpread(lx - 1, y, lz);
        if (lx < 15) trySpread(lx + 1, y, lz);
        if (lz > 0) trySpread(lx, y, lz - 1);
        if (lz < 15) trySpread(lx, y, lz + 1);
        if (y > 0) trySpread(lx, y - 1, lz);
        if (y < CHUNK_HEIGHT - 1) trySpread(lx, y + 1, lz);
      }

      // 3. Flood-fill blocklight (torches, glowstone)
      while (blkHead < blkTail) {
        const idx = blkQ[blkHead++];
        const cur = light[idx] & 15;
        if (cur <= 1) continue;
        const lx = idx & 15;
        const lz = (idx >> 4) & 15;
        const y = idx >> 8;

        const trySpread = (nx, ny, nz) => {
          const nIdx = (ny << 8) | (nz << 4) | nx;
          const def = BLOCK_DEFS[blocks[nIdx]];
          if (def.lightAtten >= 15) return;
          const next = cur - 1;
          if (next > (light[nIdx] & 15)) {
            light[nIdx] = (light[nIdx] & 0xF0) | next;
            blkQ[blkTail++] = nIdx;
          }
        };

        if (lx > 0) trySpread(lx - 1, y, lz);
        if (lx < 15) trySpread(lx + 1, y, lz);
        if (lz > 0) trySpread(lx, y, lz - 1);
        if (lz < 15) trySpread(lx, y, lz + 1);
        if (y > 0) trySpread(lx, y - 1, lz);
        if (y < CHUNK_HEIGHT - 1) trySpread(lx, y + 1, lz);
      }

      chunk.dirtyLight = false;
      chunk.dirtyMesh = true;
    }

    getBlock(wx, wy, wz) {
      if (wy < 0 || wy >= CHUNK_HEIGHT) return BLOCK.AIR;
      const cx = Math.floor(wx / CHUNK_SIZE);
      const cz = Math.floor(wz / CHUNK_SIZE);
      const chunk = this.chunks.get(`${cx},${cz}`);
      if (!chunk) return BLOCK.AIR;
      const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      return chunk.getBlock(lx, wy | 0, lz);
    }

    getLight(wx, wy, wz) {
      if (wy >= CHUNK_HEIGHT) return [15, 0];
      if (wy < 0) return [0, 0];
      const cx = Math.floor(wx / CHUNK_SIZE);
      const cz = Math.floor(wz / CHUNK_SIZE);
      const chunk = this.chunks.get(`${cx},${cz}`);
      if (!chunk) return [15, 0];
      const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const v = chunk.light[((wy | 0) << 8) | (lz << 4) | lx];
      return [v >> 4, v & 15];
    }

    setBlock(wx, wy, wz, id, recordEdit = true) {
      const ix = Math.floor(wx);
      const iy = Math.floor(wy);
      const iz = Math.floor(wz);
      if (iy < 0 || iy >= CHUNK_HEIGHT) return false;

      const cx = Math.floor(ix / CHUNK_SIZE);
      const cz = Math.floor(iz / CHUNK_SIZE);
      const key = `${cx},${cz}`;
      const chunk = this.chunks.get(key);
      if (!chunk) return false;

      const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      if (chunk.getBlock(lx, iy, lz) === id) return false;

      chunk.setBlock(lx, iy, lz, id);
      chunk.dirtyLight = true;
      chunk.dirtyMesh = true;

      if (recordEdit) {
        const eKey = `${ix},${iy},${iz}`;
        this.edits.set(eKey, id);
        let list = this.chunkEdits.get(key);
        if (!list) {
          list = [];
          this.chunkEdits.set(key, list);
        }
        // Update or push edit entry
        let found = false;
        for (let i = 0; i < list.length; i++) {
          if (list[i][0] === lx && list[i][1] === iy && list[i][2] === lz) {
            list[i][3] = id;
            found = true;
            break;
          }
        }
        if (!found) list.push([lx, iy, lz, id]);
      }

      // Mark adjacent chunks dirty if edit touches border (or light radius for torches)
      if (lx === 0) this._markDirty(cx - 1, cz);
      if (lx === 15) this._markDirty(cx + 1, cz);
      if (lz === 0) this._markDirty(cx, cz - 1);
      if (lz === 15) this._markDirty(cx, cz + 1);
      return true;
    }

    _markDirty(cx, cz) {
      const nb = this.getChunk(cx, cz);
      if (nb) nb.dirtyMesh = true;
    }

    // Exact 3D DDA voxel raycast (Amanatides & Woo)
    raycast(ox, oy, oz, dx, dy, dz, maxDist = 5.5) {
      let x = Math.floor(ox);
      let y = Math.floor(oy);
      let z = Math.floor(oz);

      const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
      const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
      const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

      const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
      const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
      const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;

      let tMaxX = dx > 0 ? (x + 1 - ox) * tDeltaX : dx < 0 ? (ox - x) * tDeltaX : Infinity;
      let tMaxY = dy > 0 ? (y + 1 - oy) * tDeltaY : dy < 0 ? (oy - y) * tDeltaY : Infinity;
      let tMaxZ = dz > 0 ? (z + 1 - oz) * tDeltaZ : dz < 0 ? (oz - z) * tDeltaZ : Infinity;

      let nx = 0, ny = 0, nz = 0;
      let dist = 0;

      for (let i = 0; i < 64 && dist <= maxDist; i++) {
        const b = this.getBlock(x, y, z);
        if (b !== BLOCK.AIR && b !== BLOCK.WATER) {
          return { x, y, z, nx, ny, nz, blockId: b, dist };
        }
        if (tMaxX < tMaxY) {
          if (tMaxX < tMaxZ) {
            x += stepX; dist = tMaxX; tMaxX += tDeltaX;
            nx = -stepX; ny = 0; nz = 0;
          } else {
            z += stepZ; dist = tMaxZ; tMaxZ += tDeltaZ;
            nx = 0; ny = 0; nz = -stepZ;
          }
        } else {
          if (tMaxY < tMaxZ) {
            y += stepY; dist = tMaxY; tMaxY += tDeltaY;
            nx = 0; ny = -stepY; nz = 0;
          } else {
            z += stepZ; dist = tMaxZ; tMaxZ += tDeltaZ;
            nx = 0; ny = 0; nz = -stepZ;
          }
        }
      }
      return null;
    }

    // Stream chunks around player & unload distant ones
    updateChunks(playerX, playerZ, renderDist, renderer, maxGenPerFrame = 3, maxMeshPerFrame = 4) {
      const pcx = Math.floor(playerX / CHUNK_SIZE);
      const pcz = Math.floor(playerZ / CHUNK_SIZE);
      const rSq = (renderDist + 0.5) * (renderDist + 0.5);
      const unloadSq = (renderDist + 2.5) * (renderDist + 2.5);

      // Unload far chunks
      for (const [key, chunk] of this.chunks) {
        const dx = chunk.cx - pcx;
        const dz = chunk.cz - pcz;
        if (dx * dx + dz * dz > unloadSq) {
          renderer.deleteChunkMeshes(chunk);
          this.chunks.delete(key);
        }
      }

      // Spiral-like sorted candidates around player (closest first!)
      const needed = [];
      for (let dz = -renderDist; dz <= renderDist; dz++) {
        for (let dx = -renderDist; dx <= renderDist; dx++) {
          const d2 = dx * dx + dz * dz;
          if (d2 > rSq) continue;
          const cx = pcx + dx;
          const cz = pcz + dz;
          if (!this.chunks.has(`${cx},${cz}`)) {
            needed.push([d2, cx, cz]);
          }
        }
      }
      needed.sort((a, b) => a[0] - b[0]);

      let generated = 0;
      for (let i = 0; i < needed.length && generated < maxGenPerFrame; i++) {
        this.generateChunk(needed[i][1], needed[i][2]);
        generated++;
      }

      // Relight & rebuild dirty chunks (closest first)
      const dirty = [];
      for (const chunk of this.chunks.values()) {
        if (chunk.dirtyLight || chunk.dirtyMesh) {
          const dx = chunk.cx - pcx;
          const dz = chunk.cz - pcz;
          dirty.push([dx * dx + dz * dz, chunk]);
        }
      }
      dirty.sort((a, b) => a[0] - b[0]);

      let meshed = 0;
      for (let i = 0; i < dirty.length && meshed < maxMeshPerFrame; i++) {
        const ch = dirty[i][1];
        if (ch.dirtyLight) this.computeChunkLight(ch);
        if (ch.dirtyMesh) {
          const data = VC.mesher.buildChunkMesh(this, ch);
          renderer.uploadChunkMesh(ch, data);
          ch.dirtyMesh = false;
          meshed++;
        }
      }
    }

    serializeEdits() {
      const arr = [];
      for (const [k, id] of this.edits) arr.push([k, id]);
      return arr;
    }

    loadEdits(arr) {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const [k, id] = arr[i];
        const parts = k.split(',');
        const wx = Number(parts[0]);
        const wy = Number(parts[1]);
        const wz = Number(parts[2]);
        const cx = Math.floor(wx / CHUNK_SIZE);
        const cz = Math.floor(wz / CHUNK_SIZE);
        const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const cKey = `${cx},${cz}`;
        this.edits.set(k, id);
        let list = this.chunkEdits.get(cKey);
        if (!list) {
          list = [];
          this.chunkEdits.set(cKey, list);
        }
        list.push([lx, wy, lz, id]);
      }
    }
  }

  VC.CHUNK_SIZE = CHUNK_SIZE;
  VC.CHUNK_HEIGHT = CHUNK_HEIGHT;
  VC.SEA_LEVEL = SEA_LEVEL;
  VC.BIOME = BIOME;
  VC.World = World;
})(window.VC || (window.VC = {}));
