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
    RIVER: 'River',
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
      this.minY = CHUNK_HEIGHT;
      this.maxY = 0;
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
      if (id !== BLOCK.AIR) {
        if (y < this.minY) this.minY = y;
        if (y > this.maxY) this.maxY = y;
      }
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
        // Wind-sculpted asymmetrical sand dunes
        const dune = Math.abs(Math.sin(wx * 0.03 + hills * 2.2)) * 4.5;
        height = SEA_LEVEL + 3 + (cont + 0.11) * 18 + dune + hills * 5 + detail * 1.5;
      } else if (cont > 0.28 || ridged > 0.72) {
        biome = temp < -0.12 ? BIOME.TAIGA : BIOME.MOUNTAINS;
        const mFactor = Math.max(0, cont - 0.18) * 62 + Math.max(0, ridged - 0.56) * 48;
        height = SEA_LEVEL + 7 + mFactor + hills * 12 + detail * 3.5;
      } else if (temp < -0.22) {
        biome = BIOME.TAIGA;
        height = SEA_LEVEL + 6 + (cont + 0.11) * 26 + hills * 8 + detail * 2;
      } else if (moist > 0.05) {
        biome = BIOME.FOREST;
        height = SEA_LEVEL + 5 + (cont + 0.11) * 22 + hills * 7.5 + detail * 2.2;
      } else {
        biome = BIOME.PLAINS;
        height = SEA_LEVEL + 4 + (cont + 0.11) * 14 + hills * 4.5 + detail * 1.5;
      }

      // Carve winding domain-warped Rivers through inland terrain!
      if (cont >= -0.11 && distSpawn > 26) {
        const rNoise = Math.abs(this.moistNoise.noise2(wx * 0.0042 + hills * 0.22, wz * 0.0042 - hills * 0.22));
        const riverBand = 0.022;
        if (rNoise < riverBand) {
          const t = rNoise / riverBand; // 0 at river center -> 1 at outer bank
          const smoothT = t * t * (3 - 2 * t);
          const bedH = SEA_LEVEL - 3.6;
          height = bedH * (1 - smoothT) + height * smoothT;
          if (height <= SEA_LEVEL + 1) biome = BIOME.RIVER;
        }
      }

      if (spawnBlend < 1) {
        const flatTarget = SEA_LEVEL + 6;
        height = flatTarget * (1 - spawnBlend) + height * spawnBlend;
        if (distSpawn < 24 && (biome === BIOME.OCEAN || biome === BIOME.DESERT || biome === BIOME.RIVER)) {
          biome = BIOME.PLAINS;
        }
      }

      const h = clamp(Math.floor(height), 6, CHUNK_HEIGHT - 16);
      if (h <= SEA_LEVEL + 1 && biome !== BIOME.OCEAN && biome !== BIOME.RIVER && biome !== BIOME.TAIGA) {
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

      // 1. Base terrain, rivers, biomes, caves, strata, ores, water & flora
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const wx = wx0 + lx;
          const wz = wz0 + lz;
          const info = this.getColumnInfo(wx, wz);
          const h = info.height;
          const biome = info.biome;

          chunk.setBlock(lx, 0, lz, BLOCK.BEDROCK);

          const isUnderwater = h < SEA_LEVEL;
          for (let y = 1; y <= h; y++) {
            if (y <= 2 && hash3D(wx, y, wz, this.seed ^ 91) < (3 - y) * 0.42) {
              chunk.setBlock(lx, y, lz, BLOCK.BEDROCK);
              continue;
            }

            // 3D Caves + occasional dramatic surface cave entrances on hillsides!
            const surfaceMargin = (biome === BIOME.MOUNTAINS && h > SEA_LEVEL + 10) ? 0 : (isUnderwater ? 6 : 2);
            if (y >= 4 && y <= h - surfaceMargin) {
              const ca = this.caveNoiseA.noise3(wx * 0.055, y * 0.075, wz * 0.055);
              const cb = this.caveNoiseB.noise3(wx * 0.055, y * 0.075, wz * 0.055);
              const ridge = ca * ca + cb * cb;
              if (ridge < 0.0115 || (y < 24 && ca > 0.34)) {
                continue;
              }
            }

            let blockId = BLOCK.STONE;
            if (y === h) {
              if (isUnderwater) {
                blockId = hash2D(wx, wz, this.seed ^ 12) < 0.38 ? BLOCK.GRAVEL : BLOCK.SAND;
              } else if (biome === BIOME.DESERT || biome === BIOME.BEACH || biome === BIOME.RIVER) {
                blockId = BLOCK.SAND;
              } else if (biome === BIOME.TAIGA || h >= 64) {
                blockId = h >= 68 ? BLOCK.SNOW_BLOCK : BLOCK.SNOW_GRASS;
              } else if (biome === BIOME.MOUNTAINS && h >= 54) {
                blockId = (y % 7 === 0) ? BLOCK.GRAVEL : BLOCK.STONE;
              } else {
                blockId = BLOCK.GRASS;
              }
            } else if (y >= h - 3) {
              if (biome === BIOME.DESERT) {
                blockId = y >= h - 1 ? BLOCK.SAND : (y === 41 ? BLOCK.TERRACOTTA_TILE : BLOCK.SANDSTONE);
              } else if (biome === BIOME.BEACH || biome === BIOME.RIVER || isUnderwater) {
                blockId = BLOCK.SAND;
              } else if (biome === BIOME.MOUNTAINS && h >= 54) {
                blockId = BLOCK.STONE;
              } else {
                blockId = BLOCK.DIRT;
              }
            } else {
              const r = hash3D(wx, y, wz, this.seed ^ 441);
              if (y <= 15 && r < 0.0045) blockId = BLOCK.DIAMOND_ORE;
              else if (y <= 26 && r < 0.011) blockId = BLOCK.GOLD_ORE;
              else if (y <= 46 && r < 0.025) blockId = BLOCK.IRON_ORE;
              else if (y <= 60 && r < 0.044) blockId = BLOCK.COAL_ORE;
              else if (y <= 35 && r > 0.985) blockId = BLOCK.GRAVEL;
            }
            chunk.setBlock(lx, y, lz, blockId);
          }

          if (h < SEA_LEVEL) {
            for (let y = h + 1; y <= SEA_LEVEL; y++) {
              chunk.setBlock(lx, y, lz, BLOCK.WATER);
            }
          }

          // Surface flora, mossy boulders & saguaro cacti
          if (h > SEA_LEVEL) {
            const top = chunk.getBlock(lx, h, lz);
            const rFlora = hash2D(wx, wz, this.seed ^ 777);
            if (top === BLOCK.GRASS) {
              if (rFlora < 0.10) chunk.setBlock(lx, h + 1, lz, BLOCK.TALL_GRASS);
              else if (rFlora < 0.114) chunk.setBlock(lx, h + 1, lz, BLOCK.POPPY);
              else if (rFlora < 0.128) chunk.setBlock(lx, h + 1, lz, BLOCK.DANDELION);
              else if (rFlora > 0.9965 && Math.hypot(wx, wz) > 14) {
                // Natural mossy boulder outcrop!
                chunk.setBlock(lx, h + 1, lz, BLOCK.MOSSY_COBBLE);
              }
            } else if (top === BLOCK.SAND && biome === BIOME.DESERT && rFlora < 0.009) {
              const ch = 2 + ((hash2D(wx, wz, this.seed ^ 778) * 3) | 0);
              for (let cy = 1; cy <= ch; cy++) chunk.setBlock(lx, h + cy, lz, BLOCK.CACTUS);
              // Sandstone desert rock outcrop
            } else if (top === BLOCK.SAND && biome === BIOME.DESERT && rFlora > 0.997) {
              chunk.setBlock(lx, h + 1, lz, BLOCK.SANDSTONE);
            }
          }
        }
      }

      // 2. Varied Cross-Chunk Trees (Ancient Great Oaks, Slender Birches, Layered Alpine Spruces)
      const GRID = 6;
      const gMinX = Math.floor((wx0 - 5) / GRID);
      const gMaxX = Math.floor((wx0 + CHUNK_SIZE + 5) / GRID);
      const gMinZ = Math.floor((wz0 - 5) / GRID);
      const gMaxZ = Math.floor((wz0 + CHUNK_SIZE + 5) / GRID);

      for (let gx = gMinX; gx <= gMaxX; gx++) {
        for (let gz = gMinZ; gz <= gMaxZ; gz++) {
          const rx = hash2D(gx, gz, this.seed ^ 301);
          const rz = hash2D(gx, gz, this.seed ^ 302);
          const tx = gx * GRID + ((rx * GRID) | 0);
          const tz = gz * GRID + ((rz * GRID) | 0);

          if (Math.hypot(tx, tz) < 12) continue;

          const info = this.getColumnInfo(tx, tz);
          if (info.height <= SEA_LEVEL + 1) continue;

          let chance = 0;
          let treeType = 'oak';
          const vRoll = hash2D(gx, gz, this.seed ^ 305);
          if (info.biome === BIOME.FOREST) {
            chance = 0.50;
            treeType = vRoll < 0.30 ? 'birch' : vRoll > 0.82 ? 'great_oak' : 'oak';
          } else if (info.biome === BIOME.PLAINS) {
            chance = 0.08;
            treeType = vRoll > 0.78 ? 'great_oak' : 'oak';
          } else if (info.biome === BIOME.TAIGA) {
            chance = 0.38;
            treeType = 'spruce';
          } else {
            continue;
          }

          if (hash2D(gx, gz, this.seed ^ 303) > chance) continue;
          this._stampTreeIntoChunk(chunk, wx0, wz0, tx, info.height + 1, tz, treeType, gx, gz);
        }
      }

      // 3. Cozy Starter Cottage + Cobblestone Path near spawn (10, 10)
      if (cx >= -1 && cx <= 1 && cz >= -1 && cz <= 1) {
        const baseH = this.getColumnInfo(10, 10).height;
        this._stampCottageIntoChunk(chunk, wx0, wz0, 10, baseH, 10);
      }

      // 4. Regional Procedural Ruins, Watchtowers & Desert Pyramids (every 64x64 world region!)
      const REG = 64;
      const rMinX = Math.floor((wx0 - 12) / REG);
      const rMaxX = Math.floor((wx0 + CHUNK_SIZE + 12) / REG);
      const rMinZ = Math.floor((wz0 - 12) / REG);
      const rMaxZ = Math.floor((wz0 + CHUNK_SIZE + 12) / REG);

      for (let rx = rMinX; rx <= rMaxX; rx++) {
        for (let rz = rMinZ; rz <= rMaxZ; rz++) {
          if (rx === 0 && rz === 0) continue; // Keep spawn region reserved for Starter Cottage
          if (hash2D(rx, rz, this.seed ^ 901) > 0.55) continue;
          const sx = rx * REG + 16 + ((hash2D(rx, rz, this.seed ^ 902) * 32) | 0);
          const sz = rz * REG + 16 + ((hash2D(rx, rz, this.seed ^ 903) * 32) | 0);
          const info = this.getColumnInfo(sx, sz);
          if (info.height <= SEA_LEVEL + 1) continue;
          this._stampLandmarkIntoChunk(chunk, wx0, wz0, sx, info.height, sz, info.biome, rx, rz);
        }
      }
    }

    _stampTreeIntoChunk(chunk, wx0, wz0, tx, ty, tz, type, gx, gz) {
      const logId = type === 'birch' ? BLOCK.BIRCH_LOG : type === 'spruce' ? BLOCK.SPRUCE_LOG : BLOCK.OAK_LOG;
      const leafId = type === 'birch' ? BLOCK.BIRCH_LEAVES : type === 'spruce' ? BLOCK.SPRUCE_LEAVES : BLOCK.OAK_LEAVES;

      const put = (wx, wy, wz, id, overwrite = false) => {
        const lx = wx - wx0;
        const lz = wz - wz0;
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy < 1 || wy >= CHUNK_HEIGHT - 1) return;
        const existing = chunk.getBlock(lx, wy, lz);
        if (overwrite || existing === BLOCK.AIR || existing === BLOCK.TALL_GRASS || existing === BLOCK.POPPY || existing === BLOCK.DANDELION) {
          chunk.setBlock(lx, wy, lz, id);
        }
      };

      if (type === 'great_oak') {
        // Ancient Branching Great Oak with mossy root buttresses & multi-lobe crown!
        const trunkH = 7 + ((hash2D(gx, gz, this.seed ^ 310) * 3) | 0);
        for (let y = 0; y < trunkH; y++) put(tx, ty + y, tz, logId, true);
        // Root buttresses
        put(tx - 1, ty, tz, BLOCK.MOSSY_COBBLE, true);
        put(tx + 1, ty, tz, logId, true);
        put(tx, ty, tz - 1, logId, true);

        const branches = [[-2, trunkH - 2, 0], [2, trunkH - 1, 1], [0, trunkH - 2, -2], [-1, trunkH, 2]];
        for (const [bx, by, bz] of branches) {
          put(tx + Math.sign(bx), ty + by - 1, tz + Math.sign(bz), logId, true);
          put(tx + bx, ty + by, tz + bz, logId, true);
          for (let dy = -1; dy <= 2; dy++) {
            const rad = dy === 2 ? 1 : 2;
            for (let dx = -rad; dx <= rad; dx++) {
              for (let dz = -rad; dz <= rad; dz++) {
                if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) <= 4) {
                  put(tx + bx + dx, ty + by + dy, tz + bz + dz, leafId, false);
                }
              }
            }
          }
        }
        return;
      }

      if (type === 'spruce') {
        // Realistic Tiered Conifer Spruce
        const trunkH = 7 + ((hash2D(gx, gz, this.seed ^ 310) * 4) | 0);
        for (let y = 0; y < trunkH; y++) put(tx, ty + y, tz, logId, true);
        for (let dy = 2; dy <= trunkH + 2; dy++) {
          const fromTop = (trunkH + 2) - dy;
          const rad = fromTop === 0 ? 0 : fromTop <= 2 ? 1 : (dy % 2 === 0 ? 2 : 1);
          for (let dx = -rad; dx <= rad; dx++) {
            for (let dz = -rad; dz <= rad; dz++) {
              if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              if (dx === 0 && dz === 0 && dy < trunkH) continue;
              put(tx + dx, ty + dy, tz + dz, leafId, false);
            }
          }
        }
        return;
      }

      // Standard Oak or Tall Slender Birch
      const trunkH = (type === 'birch' ? 5 : 4) + ((hash2D(gx, gz, this.seed ^ 310) * 3) | 0);
      for (let y = 0; y < trunkH; y++) put(tx, ty + y, tz, logId, true);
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

    _stampLandmarkIntoChunk(chunk, wx0, wz0, cx, cy, cz, biome, rx, rz) {
      const put = (wx, wy, wz, id) => {
        const lx = wx - wx0;
        const lz = wz - wz0;
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy < 1 || wy >= CHUNK_HEIGHT - 1) return;
        chunk.setBlock(lx, wy, lz, id);
      };

      if (biome === BIOME.DESERT) {
        // Stepped Sandstone & Terracotta Desert Pyramid with Hidden Relic Chamber!
        const R = 6;
        for (let dx = -R; dx <= R; dx++) {
          for (let dz = -R; dz <= R; dz++) {
            for (let fy = cy - 3; fy <= cy; fy++) put(cx + dx, fy, cz + dz, BLOCK.SANDSTONE);
            const layerTop = R - Math.max(Math.abs(dx), Math.abs(dz));
            for (let dy = 1; dy <= layerTop; dy++) {
              const inChamber = Math.abs(dx) <= 2 && Math.abs(dz) <= 2 && dy <= 3;
              const inDoor = dx === -R + dy - 1 && dz === 0 && dy <= 2;
              if (inChamber || inDoor) {
                put(cx + dx, cy + dy, cz + dz, BLOCK.AIR);
              } else {
                const trim = (dy === 2 || dy === 4) && (Math.abs(dx) === R - dy || Math.abs(dz) === R - dy);
                put(cx + dx, cy + dy, cz + dz, trim ? BLOCK.TERRACOTTA_TILE : BLOCK.SANDSTONE);
              }
            }
          }
        }
        // Central glowing treasure pedestal inside pyramid!
        put(cx, cy + 1, cz, BLOCK.GOLD_ORE);
        put(cx, cy + 2, cz, BLOCK.TORCH);
      } else if (biome === BIOME.MOUNTAINS || biome === BIOME.PLAINS) {
        // Ruined Medieval Mossy Stone Watchtower!
        const R = 3;
        const towerH = 9 + ((hash2D(rx, rz, this.seed ^ 910) * 4) | 0);
        for (let dx = -R; dx <= R; dx++) {
          for (let dz = -R; dz <= R; dz++) {
            if (Math.abs(dx) === R && Math.abs(dz) === R) continue; // Octagonal corners!
            for (let fy = cy - 4; fy <= cy; fy++) put(cx + dx, fy, cz + dz, BLOCK.COBBLESTONE);

            const onWall = Math.abs(dx) === R || Math.abs(dz) === R || (Math.abs(dx) === R - 1 && Math.abs(dz) === R - 1);
            for (let dy = 1; dy <= towerH; dy++) {
              if (onWall) {
                // Weathered ruined battlements at top
                if (dy === towerH && ((dx + dz) & 1) === 0) { put(cx + dx, cy + dy, cz + dz, BLOCK.AIR); continue; }
                if (dy >= towerH - 1 && hash3D(cx + dx, dy, cz + dz, this.seed ^ 911) < 0.25) continue;
                const isDoor = dx === -R && dz === 0 && dy <= 2;
                const isSlit = (dx === 0 || dz === 0) && (dy === 4 || dy === 7);
                if (isDoor || isSlit) {
                  put(cx + dx, cy + dy, cz + dz, BLOCK.AIR);
                } else {
                  const mossy = hash3D(cx + dx, dy, cz + dz, this.seed ^ 912) < 0.42;
                  put(cx + dx, cy + dy, cz + dz, mossy ? BLOCK.MOSSY_COBBLE : BLOCK.COBBLESTONE);
                }
              } else if (dy === 5) {
                put(cx + dx, cy + dy, cz + dz, BLOCK.OAK_PLANKS);
              } else {
                put(cx + dx, cy + dy, cz + dz, BLOCK.AIR);
              }
            }
          }
        }
        put(cx + 1, cy + 1, cz + 1, BLOCK.CRAFTING_TABLE);
        put(cx, cy + 6, cz, BLOCK.TORCH);
      } else {
        // Overgrown Ancient Forest / Taiga Stone Shrine
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            put(cx + dx, cy, cz + dz, ((dx + dz) & 1) ? BLOCK.MOSSY_COBBLE : BLOCK.COBBLESTONE);
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) {
              for (let dy = 1; dy <= 3; dy++) put(cx + dx, cy + dy, cz + dz, BLOCK.MOSSY_COBBLE);
            }
          }
        }
        put(cx, cy + 1, cz, BLOCK.DARK_MARBLE);
        put(cx, cy + 2, cz, BLOCK.GLOWSTONE);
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

      // Cobblestone garden path leading from spawn toward cottage doorway!
      for (let px = 2; px <= cx - hw - 1; px++) {
        const ph = this.getColumnInfo(px, cz).height;
        put(px, ph, cz, (px & 1) ? BLOCK.COBBLESTONE : BLOCK.GRAVEL);
      }

      // Foundation + Oak Planks floor
      for (let dx = -hw; dx <= hw; dx++) {
        for (let dz = -hd; dz <= hd; dz++) {
          for (let fy = cy - 3; fy <= cy; fy++) {
            put(cx + dx, fy, cz + dz, fy === cy ? BLOCK.OAK_PLANKS : BLOCK.COBBLESTONE);
          }
          for (let iy = 1; iy <= wallH + 2; iy++) {
            put(cx + dx, cy + iy, cz + dz, BLOCK.AIR);
          }
        }
      }

      // Walls with oak log corners, glass windows & brick chimney
      for (let iy = 1; iy <= wallH; iy++) {
        for (let dx = -hw; dx <= hw; dx++) {
          for (let dz = -hd; dz <= hd; dz++) {
            const onX = Math.abs(dx) === hw;
            const onZ = Math.abs(dz) === hd;
            if (!onX && !onZ) continue;
            const isCorner = onX && onZ;
            let b = isCorner ? BLOCK.OAK_LOG : BLOCK.OAK_PLANKS;
            if (dx === -hw && dz === 0 && iy <= 2) b = BLOCK.AIR;
            else if (iy === 2 && ((onZ && Math.abs(dx) <= 1) || (dx === hw && Math.abs(dz) <= 1))) {
              b = BLOCK.GLASS;
            }
            put(cx + dx, cy + iy, cz + dz, b);
          }
        }
      }

      // Pitched brick roof + tall brick chimney on back wall
      for (let r = 0; r <= hw + 1; r++) {
        for (let dz = -hd - 1; dz <= hd + 1; dz++) {
          put(cx - hw - 1 + r, cy + wallH + r, cz + dz, BLOCK.BRICKS);
          put(cx + hw + 1 - r, cy + wallH + r, cz + dz, BLOCK.BRICKS);
        }
      }
      for (let chy = 1; chy <= wallH + 5; chy++) {
        put(cx + hw, cy + chy, cz - 1, BLOCK.BRICKS);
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

    computeChunkLight(chunk, notifyNeighbors = true) {
      const blocks = chunk.blocks;
      const light = chunk.light;
      light.fill(0);

      const skyQ = this._skyQueue;
      const blkQ = this._blkQueue;
      let skyHead = 0, skyTail = 0;
      let blkHead = 0, blkTail = 0;

      // 1. Seed direct skylight from top of every column (outdoor / open-abyss realms only) + emissive blocklight
      const hasOpenSky = !this.realm || this.realm.clouds !== false || this.realmId === 'brutalist_monolith';
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          let sky = hasOpenSky ? 15 : 0;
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

      // 1b. Seed incoming cross-chunk skylight & blocklight from 4 adjacent loaded chunks
      const west = this.getChunk(chunk.cx - 1, chunk.cz);
      const east = this.getChunk(chunk.cx + 1, chunk.cz);
      const north = this.getChunk(chunk.cx, chunk.cz - 1);
      const south = this.getChunk(chunk.cx, chunk.cz + 1);

      const seedFromBorder = (nbChunk, nbFixedX, nbFixedZ, myFixedX, myFixedZ) => {
        if (!nbChunk) return;
        const nbLight = nbChunk.light;
        const alongZ = nbFixedX >= 0;
        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          const yOff = y << 8;
          for (let t = 0; t < CHUNK_SIZE; t++) {
            const nIdx = alongZ ? (yOff | (t << 4) | nbFixedX) : (yOff | (nbFixedZ << 4) | t);
            const nv = nbLight[nIdx];
            if (nv === 0) continue;
            const mIdx = alongZ ? (yOff | (t << 4) | myFixedX) : (yOff | (myFixedZ << 4) | t);
            const mDef = BLOCK_DEFS[blocks[mIdx]];
            if (mDef.lightAtten >= 15) continue;

            const nSky = nv >> 4;
            const nBlk = nv & 15;
            const atten = Math.max(1, mDef.lightAtten);
            if (nSky > atten) {
              const nextSky = nSky - atten;
              if (nextSky > (light[mIdx] >> 4)) {
                light[mIdx] = (nextSky << 4) | (light[mIdx] & 15);
                skyQ[skyTail++] = mIdx;
              }
            }
            if (nBlk > 1) {
              const nextBlk = nBlk - 1;
              if (nextBlk > (light[mIdx] & 15)) {
                light[mIdx] = (light[mIdx] & 0xF0) | nextBlk;
                blkQ[blkTail++] = mIdx;
              }
            }
          }
        }
      };

      seedFromBorder(west, 15, -1, 0, -1);
      seedFromBorder(east, 0, -1, 15, -1);
      seedFromBorder(north, -1, 15, -1, 0);
      seedFromBorder(south, -1, 0, -1, 15);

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

      // 3. Flood-fill blocklight (torches, glowstone, fluorescents, signage, monitors)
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

      // 4. Push brighter border light into loaded cardinal neighbors & refresh seam vertex light
      if (notifyNeighbors) {
        const checkOutflow = (nbChunk, myFixedX, myFixedZ, nbFixedX, nbFixedZ) => {
          if (!nbChunk) return;
          nbChunk.dirtyMesh = true;
          if (nbChunk.dirtyLight) return;
          const nbBlocks = nbChunk.blocks;
          const nbLight = nbChunk.light;
          const alongZ = myFixedX >= 0;
          for (let y = 0; y < CHUNK_HEIGHT; y++) {
            const yOff = y << 8;
            for (let t = 0; t < CHUNK_SIZE; t++) {
              const mIdx = alongZ ? (yOff | (t << 4) | myFixedX) : (yOff | (myFixedZ << 4) | t);
              const mv = light[mIdx];
              if (mv <= 0x11 && (mv >> 4) <= 1 && (mv & 15) <= 1) continue;
              const nIdx = alongZ ? (yOff | (t << 4) | nbFixedX) : (yOff | (nbFixedZ << 4) | t);
              const nDef = BLOCK_DEFS[nbBlocks[nIdx]];
              if (nDef.lightAtten >= 15) continue;
              const atten = Math.max(1, nDef.lightAtten);
              const mSky = mv >> 4;
              const mBlk = mv & 15;
              const nv = nbLight[nIdx];
              if ((mSky - atten > (nv >> 4)) || (mBlk - 1 > (nv & 15))) {
                nbChunk.dirtyLight = true;
                return;
              }
            }
          }
        };

        checkOutflow(west, 0, -1, 15, -1);
        checkOutflow(east, 15, -1, 0, -1);
        checkOutflow(north, -1, 0, -1, 15);
        checkOutflow(south, -1, 15, -1, 0);
      }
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
      if (wy >= CHUNK_HEIGHT) return [this.realm && this.realm.clouds === false ? 0 : 15, 0];
      if (wy < 0) return [0, 0];
      const cx = Math.floor(wx / CHUNK_SIZE);
      const cz = Math.floor(wz / CHUNK_SIZE);
      const chunk = this.chunks.get(`${cx},${cz}`);
      if (!chunk) return [this.realm && this.realm.clouds === false ? 0 : 15, 0];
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

      if (recordEdit) {
        const eKey = `${ix},${iy},${iz}`;
        this.edits.set(eKey, id);
        let list = this.chunkEdits.get(key);
        if (!list) {
          list = [];
          this.chunkEdits.set(key, list);
        }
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

      // Cleanly recompute lighting across the 3x3 chunk neighborhood so removed/added lights never echo across borders
      const localRing = [];
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nb = this.getChunk(cx + dx, cz + dz);
          if (nb) {
            nb.light.fill(0);
            nb.dirtyMesh = true;
            localRing.push(nb);
          }
        }
      }
      for (let i = 0; i < localRing.length; i++) {
        this.computeChunkLight(localRing[i], false);
      }
      for (let i = 0; i < localRing.length; i++) {
        this.computeChunkLight(localRing[i], true);
      }

      return true;
    }

    _markDirty(cx, cz) {
      const nb = this.getChunk(cx, cz);
      if (nb) nb.dirtyMesh = true;
    }

    // Exact 3D DDA voxel raycast with sub-voxel AABB precision for fine detail props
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

      for (let i = 0; i < 72 && dist <= maxDist; i++) {
        const b = this.getBlock(x, y, z);
        if (b !== BLOCK.AIR && b !== BLOCK.WATER) {
          const def = BLOCK_DEFS[b];
          if (def && def.bounds) {
            const bd = def.bounds;
            let tMin = 0;
            let tMax = maxDist;
            let hnx = nx, hny = ny, hnz = nz;
            const axes = [
              [ox, dx, x + bd[0], x + bd[3], -1, 0, 0, 1, 0, 0],
              [oy, dy, y + bd[1], y + bd[4], 0, -1, 0, 0, 1, 0],
              [oz, dz, z + bd[2], z + bd[5], 0, 0, -1, 0, 0, 1],
            ];
            let hit = true;
            for (let a = 0; a < 3; a++) {
              const [ro, rd, bMin, bMax, n0x, n0y, n0z, n1x, n1y, n1z] = axes[a];
              if (Math.abs(rd) < 1e-8) {
                if (ro < bMin || ro > bMax) { hit = false; break; }
              } else {
                let t1 = (bMin - ro) / rd;
                let t2 = (bMax - ro) / rd;
                let enx = n0x, eny = n0y, enz = n0z;
                if (t1 > t2) {
                  const tmp = t1; t1 = t2; t2 = tmp;
                  enx = n1x; eny = n1y; enz = n1z;
                }
                if (t1 > tMin) {
                  tMin = t1;
                  hnx = enx; hny = eny; hnz = enz;
                }
                if (t2 < tMax) tMax = t2;
                if (tMin > tMax) { hit = false; break; }
              }
            }
            if (hit && tMin <= maxDist) {
              return { x, y, z, nx: hnx, ny: hny, nz: hnz, blockId: b, dist: tMin };
            }
          } else {
            return { x, y, z, nx, ny, nz, blockId: b, dist };
          }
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

    // Stream chunks around player with adaptive frame-time budget for long view distances
    updateChunks(playerX, playerZ, renderDist, renderer, maxGenPerFrame = 6, maxMeshPerFrame = 8) {
      const tStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const budgetMs = 7.5;
      const nowFn = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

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
        if (generated >= 2 && nowFn() - tStart > budgetMs * 0.55) break;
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
          if (meshed >= 2 && nowFn() - tStart > budgetMs) break;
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
