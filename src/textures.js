'use strict';

(function (VC) {
  const { TILE, TOTAL_TILES, BLOCK_DEFS, ITEM_DEFS, BLOCK, ITEM } = VC;
  const { mulberry32 } = VC.math;

  const TEX_SIZE = 16;

  // Deterministic pixel noise helper per tile
  function makeTileCanvas(drawFn) {
    const c = document.createElement('canvas');
    c.width = TEX_SIZE;
    c.height = TEX_SIZE;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawFn(ctx);
    return c;
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function varyColor(rgb, delta) {
    const r = Math.max(0, Math.min(255, Math.round(rgb[0] + delta)));
    const g = Math.max(0, Math.min(255, Math.round(rgb[1] + delta)));
    const b = Math.max(0, Math.min(255, Math.round(rgb[2] + delta)));
    return `rgb(${r},${g},${b})`;
  }

  function fillNoisy(ctx, baseHex, spread, seed, extraFn) {
    const rgb = hexToRgb(baseHex);
    const rand = mulberry32(seed);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = (rand() * 2 - 1) * spread;
        ctx.fillStyle = varyColor(rgb, d);
        ctx.fillRect(x, y, 1, 1);
        if (extraFn) extraFn(ctx, x, y, rand);
      }
    }
  }

  function generateAllTiles() {
    const tiles = new Array(TOTAL_TILES);

    // 0: GRASS_TOP
    tiles[TILE.GRASS_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#62a83c', 18, 101, (c, x, y, r) => {
        if (r() < 0.14) {
          c.fillStyle = r() < 0.5 ? '#4c8e2d' : '#7ac24c';
          c.fillRect(x, y, 1, 1);
        }
      });
    });

    // 2: DIRT
    tiles[TILE.DIRT] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#866043', 16, 102, (c, x, y, r) => {
        const v = r();
        if (v < 0.08) {
          c.fillStyle = '#5e422d';
          c.fillRect(x, y, 1, 1);
        } else if (v > 0.93) {
          c.fillStyle = '#a07958';
          c.fillRect(x, y, 1, 1);
        }
      });
    });

    // 1: GRASS_SIDE
    tiles[TILE.GRASS_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.DIRT], 0, 0);
      const rand = mulberry32(103);
      const grassRgb = hexToRgb('#5ea439');
      const overhang = [3, 4, 3, 5, 4, 3, 4, 6, 4, 3, 5, 4, 3, 4, 5, 3];
      for (let x = 0; x < 16; x++) {
        const h = overhang[x];
        for (let y = 0; y < h; y++) {
          ctx.fillStyle = varyColor(grassRgb, (rand() * 2 - 1) * 16);
          ctx.fillRect(x, y, 1, 1);
        }
        ctx.fillStyle = '#437828';
        ctx.fillRect(x, h - 1, 1, 1);
      }
    });

    // 3: STONE
    tiles[TILE.STONE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#848484', 15, 104, (c, x, y, r) => {
        if (r() < 0.08) {
          c.fillStyle = '#686868';
          c.fillRect(x, y, 2, 1);
        } else if (r() > 0.94) {
          c.fillStyle = '#9c9c9c';
          c.fillRect(x, y, 2, 1);
        }
      });
    });

    // 4: COBBLESTONE
    tiles[TILE.COBBLESTONE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#7b7b7b', 16, 105);
      // Cobble stone outlines
      ctx.fillStyle = '#4d4d4d';
      const cracks = [
        [0, 3, 16, 1], [0, 8, 16, 1], [0, 13, 16, 1],
        [4, 0, 1, 3], [11, 0, 1, 3],
        [2, 4, 1, 4], [8, 4, 1, 4], [14, 4, 1, 4],
        [5, 9, 1, 4], [12, 9, 1, 4],
        [1, 14, 1, 2], [9, 14, 1, 2],
      ];
      for (const [x, y, w, h] of cracks) ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#9e9e9e';
      ctx.fillRect(1, 1, 2, 1);
      ctx.fillRect(6, 5, 2, 1);
      ctx.fillRect(10, 10, 2, 1);
      ctx.fillRect(3, 10, 1, 2);
    });

    // 5: BEDROCK
    tiles[TILE.BEDROCK] = makeTileCanvas((ctx) => {
      const rand = mulberry32(106);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const v = rand();
          const c = v < 0.35 ? 28 : v < 0.7 ? 56 : v < 0.9 ? 88 : 118;
          ctx.fillStyle = `rgb(${c},${c},${c})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 6: SAND
    tiles[TILE.SAND] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#dfd49d', 13, 107, (c, x, y, r) => {
        if (r() < 0.08) {
          c.fillStyle = '#c8bc82';
          c.fillRect(x, y, 1, 1);
        } else if (r() > 0.94) {
          c.fillStyle = '#f1e7b8';
          c.fillRect(x, y, 1, 1);
        }
      });
    });

    // 7: GRAVEL
    tiles[TILE.GRAVEL] = makeTileCanvas((ctx) => {
      const rand = mulberry32(108);
      const pal = ['#7a7673', '#948f8a', '#615d5a', '#a8a29d', '#6e6a66'];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = pal[(rand() * pal.length) | 0];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // Log helper
    function drawLogTop(ctx, barkHex, innerHex, ringHex, seed) {
      fillNoisy(ctx, innerHex, 10, seed);
      ctx.fillStyle = barkHex;
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      ctx.strokeStyle = ringHex;
      ctx.lineWidth = 1;
      ctx.strokeRect(3.5, 3.5, 9, 9);
      ctx.strokeRect(5.5, 5.5, 5, 5);
    }

    function drawLogSide(ctx, baseHex, darkHex, lightHex, seed) {
      const rand = mulberry32(seed);
      const base = hexToRgb(baseHex);
      for (let x = 0; x < 16; x++) {
        const stripe = x % 4 === 0 ? -16 : x % 4 === 2 ? 10 : 0;
        for (let y = 0; y < 16; y++) {
          const n = (rand() * 2 - 1) * 10 + stripe;
          ctx.fillStyle = varyColor(base, n);
          ctx.fillRect(x, y, 1, 1);
          if (rand() < 0.06) {
            ctx.fillStyle = darkHex;
            ctx.fillRect(x, y, 1, 2);
          } else if (rand() > 0.96) {
            ctx.fillStyle = lightHex;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    function drawPlanks(ctx, baseHex, seamHex, seed) {
      fillNoisy(ctx, baseHex, 10, seed);
      ctx.fillStyle = seamHex;
      for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      ctx.fillRect(7, 1, 1, 3);
      ctx.fillRect(13, 5, 1, 3);
      ctx.fillRect(4, 9, 1, 3);
      ctx.fillRect(11, 13, 1, 3);
    }

    function drawLeaves(ctx, baseHex, darkHex, lightHex, seed) {
      const rand = mulberry32(seed);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const v = rand();
          if (v < 0.22) continue; // cutout transparency
          ctx.fillStyle = v < 0.52 ? darkHex : v < 0.84 ? baseHex : lightHex;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // 8..11: OAK
    tiles[TILE.OAK_LOG_TOP] = makeTileCanvas((ctx) => drawLogTop(ctx, '#5c462c', '#b79362', '#8f6d43', 109));
    tiles[TILE.OAK_LOG_SIDE] = makeTileCanvas((ctx) => drawLogSide(ctx, '#6b5033', '#493520', '#876744', 110));
    tiles[TILE.OAK_PLANKS] = makeTileCanvas((ctx) => drawPlanks(ctx, '#b8945f', '#7d5f36', 111));
    tiles[TILE.OAK_LEAVES] = makeTileCanvas((ctx) => drawLeaves(ctx, '#478d2e', '#2d631c', '#64ad41', 112));

    // 12..15: BIRCH
    tiles[TILE.BIRCH_LOG_TOP] = makeTileCanvas((ctx) => drawLogTop(ctx, '#d9d8cf', '#d7c69e', '#b5a278', 113));
    tiles[TILE.BIRCH_LOG_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#e2e0d8', 9, 114);
      const knots = [[2, 3, 4, 1], [10, 2, 3, 1], [6, 7, 5, 1], [1, 11, 3, 1], [9, 12, 5, 2], [4, 14, 3, 1]];
      ctx.fillStyle = '#363636';
      for (const [x, y, w, h] of knots) ctx.fillRect(x, y, w, h);
    });
    tiles[TILE.BIRCH_PLANKS] = makeTileCanvas((ctx) => drawPlanks(ctx, '#d7c593', '#a69262', 115));
    tiles[TILE.BIRCH_LEAVES] = makeTileCanvas((ctx) => drawLeaves(ctx, '#66a945', '#4a8530', '#84c45c', 116));

    // 16..18: SPRUCE
    tiles[TILE.SPRUCE_LOG_TOP] = makeTileCanvas((ctx) => drawLogTop(ctx, '#3b2818', '#8a6942', '#64492b', 117));
    tiles[TILE.SPRUCE_LOG_SIDE] = makeTileCanvas((ctx) => drawLogSide(ctx, '#47311e', '#2c1d11', '#5e432b', 118));
    tiles[TILE.SPRUCE_LEAVES] = makeTileCanvas((ctx) => drawLeaves(ctx, '#346646', '#214730', '#487f5a', 119));

    // 19: WATER
    tiles[TILE.WATER] = makeTileCanvas((ctx) => {
      const rand = mulberry32(120);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const wave = Math.sin((x + y * 0.5) * 0.8) * 14 + (rand() * 10 - 5);
          const r = Math.max(0, Math.min(255, Math.round(42 + wave * 0.5)));
          const g = Math.max(0, Math.min(255, Math.round(126 + wave)));
          const b = Math.max(0, Math.min(255, Math.round(212 + wave * 0.7)));
          ctx.fillStyle = `rgba(${r},${g},${b},0.78)`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 20: GLASS
    tiles[TILE.GLASS] = makeTileCanvas((ctx) => {
      ctx.fillStyle = 'rgba(185, 232, 248, 0.16)';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(220, 245, 255, 0.88)';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      // Glint streaks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fillRect(3, 3, 2, 1); ctx.fillRect(2, 4, 2, 1); ctx.fillRect(2, 5, 1, 1);
      ctx.fillRect(11, 11, 2, 1); ctx.fillRect(12, 10, 1, 1);
    });

    // 21: BRICKS
    tiles[TILE.BRICKS] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#9f4a3c', 14, 121);
      ctx.fillStyle = '#c8c3b8';
      for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      for (let row = 0; row < 4; row++) {
        const y = row * 4 + 1;
        const off = (row & 1) ? 4 : 0;
        ctx.fillRect(off, y, 1, 3);
        ctx.fillRect((off + 8) % 16, y, 1, 3);
      }
    });

    // 22..25: ORES
    function drawOre(ctx, oreHex, hiHex, seed) {
      ctx.drawImage(tiles[TILE.STONE], 0, 0);
      const spots = [[3, 3], [4, 4], [10, 2], [11, 3], [6, 8], [7, 9], [12, 10], [11, 11], [3, 12], [4, 11]];
      const rand = mulberry32(seed);
      for (const [x, y] of spots) {
        ctx.fillStyle = oreHex;
        ctx.fillRect(x, y, 2, 2);
        if (rand() > 0.45) {
          ctx.fillStyle = hiHex;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    tiles[TILE.COAL_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#222222', '#424242', 122));
    tiles[TILE.IRON_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#d4a684', '#f2cfb2', 123));
    tiles[TILE.GOLD_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#f2c835', '#fff08a', 124));
    tiles[TILE.DIAMOND_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#38e3e8', '#a8ffff', 125));

    // 26..27: CRAFTING TABLE
    tiles[TILE.CRAFTING_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#a67a47', 10, 126);
      ctx.fillStyle = '#5e3f21';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      // 3x3 crafting grid lines
      ctx.fillRect(5, 1, 1, 14); ctx.fillRect(10, 1, 1, 14);
      ctx.fillRect(1, 5, 14, 1); ctx.fillRect(1, 10, 14, 1);
    });
    tiles[TILE.CRAFTING_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.OAK_PLANKS], 0, 0);
      ctx.fillStyle = '#5c3c1e';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      // Saw & hammer silhouettes
      ctx.fillStyle = '#b4bcc2';
      ctx.fillRect(4, 5, 2, 7);
      ctx.fillRect(10, 5, 3, 2);
      ctx.fillStyle = '#6b4726';
      ctx.fillRect(11, 7, 1, 5);
    });

    // 28..30: FURNACE
    tiles[TILE.FURNACE_TOP] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.STONE], 0, 0);
      ctx.fillStyle = '#575757';
      ctx.strokeStyle = '#4a4a4a';
      ctx.strokeRect(0.5, 0.5, 15, 15);
      ctx.strokeRect(3.5, 3.5, 9, 9);
    });
    tiles[TILE.FURNACE_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.COBBLESTONE], 0, 0);
      ctx.fillStyle = '#525252';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
    });
    tiles[TILE.FURNACE_FRONT] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.FURNACE_SIDE], 0, 0);
      ctx.fillStyle = '#242424';
      ctx.fillRect(3, 3, 10, 4);
      ctx.fillRect(4, 10, 8, 4);
      ctx.fillStyle = '#e86a24';
      ctx.fillRect(5, 12, 6, 2);
      ctx.fillStyle = '#ffd045';
      ctx.fillRect(6, 13, 4, 1);
    });

    // 31: TORCH (centered stick + glowing flame)
    tiles[TILE.TORCH] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#75532c';
      ctx.fillRect(7, 6, 2, 10);
      ctx.fillStyle = '#996f3c';
      ctx.fillRect(7, 7, 1, 9);
      ctx.fillStyle = '#ff6a00';
      ctx.fillRect(6, 3, 4, 3);
      ctx.fillStyle = '#ffcf24';
      ctx.fillRect(7, 2, 2, 3);
      ctx.fillStyle = '#fff9bd';
      ctx.fillRect(7, 3, 2, 2);
    });

    // 32..33: SNOW
    tiles[TILE.SNOW_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#f0f6fa', 8, 127);
    });
    tiles[TILE.SNOW_GRASS_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.DIRT], 0, 0);
      const overhang = [4, 5, 4, 6, 4, 3, 5, 6, 5, 4, 5, 3, 4, 5, 6, 4];
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = '#eef5fa';
        ctx.fillRect(x, 0, 1, overhang[x]);
        ctx.fillStyle = '#cfe0eb';
        ctx.fillRect(x, overhang[x] - 1, 1, 1);
      }
    });

    // 34..35: SANDSTONE
    tiles[TILE.SANDSTONE_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#e2d7a4', 10, 128);
      ctx.strokeStyle = '#c4b682';
      ctx.strokeRect(0.5, 0.5, 15, 15);
    });
    tiles[TILE.SANDSTONE_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#ddd09b', 10, 129);
      ctx.fillStyle = '#c4b47c';
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 12, 16, 1);
      ctx.fillStyle = '#efe5b8';
      ctx.fillRect(0, 0, 16, 2);
    });

    // 36..37: CACTUS
    tiles[TILE.CACTUS_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#4b8c32', 12, 130);
      ctx.strokeStyle = '#2d5c1c';
      ctx.strokeRect(2.5, 2.5, 11, 11);
    });
    tiles[TILE.CACTUS_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#4c8e32', 10, 131);
      ctx.fillStyle = '#2f611c';
      for (let x = 2; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16);
      ctx.fillStyle = '#1b3610';
      for (let y = 2; y < 16; y += 4) {
        ctx.fillRect(1, y, 1, 1);
        ctx.fillRect(9, y + 1, 1, 1);
      }
    });

    // 38: TALL_GRASS (cutout billboard)
    tiles[TILE.TALL_GRASS] = makeTileCanvas((ctx) => {
      const blades = [
        [2, 7, 2, 9], [4, 5, 2, 11], [7, 4, 2, 12], [10, 6, 2, 10], [13, 8, 2, 8],
        [5, 8, 1, 8], [11, 4, 1, 12],
      ];
      for (let i = 0; i < blades.length; i++) {
        const [x, y, w, h] = blades[i];
        ctx.fillStyle = i % 2 === 0 ? '#4e9b2f' : '#6cc040';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#89d657';
        ctx.fillRect(x, y, 1, 2);
      }
    });

    // 39: POPPY
    tiles[TILE.POPPY] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#387d22';
      ctx.fillRect(7, 8, 2, 8);
      ctx.fillRect(5, 11, 2, 2);
      ctx.fillRect(9, 10, 2, 2);
      ctx.fillStyle = '#dc2420';
      ctx.fillRect(5, 4, 6, 5);
      ctx.fillRect(6, 3, 4, 6);
      ctx.fillStyle = '#ff4b3e';
      ctx.fillRect(6, 4, 2, 2);
      ctx.fillStyle = '#241414';
      ctx.fillRect(7, 6, 2, 2);
    });

    // 40: DANDELION
    tiles[TILE.DANDELION] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#3e8526';
      ctx.fillRect(7, 9, 2, 7);
      ctx.fillRect(5, 12, 2, 2);
      ctx.fillStyle = '#f5d21f';
      ctx.fillRect(5, 5, 6, 5);
      ctx.fillRect(6, 4, 4, 6);
      ctx.fillStyle = '#fff178';
      ctx.fillRect(6, 5, 3, 2);
    });

    // 41: GLOWSTONE
    tiles[TILE.GLOWSTONE] = makeTileCanvas((ctx) => {
      const rand = mulberry32(132);
      const pal = ['#a8772e', '#d9a944', '#f7da74', '#fff5b8', '#8a5d20'];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = pal[(rand() * pal.length) | 0];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 42: BOOKSHELF
    tiles[TILE.BOOKSHELF] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.OAK_PLANKS], 0, 0);
      ctx.fillStyle = '#2a1e13';
      ctx.fillRect(1, 2, 14, 5);
      ctx.fillRect(1, 9, 14, 5);
      const colors = ['#b03030', '#3266a8', '#3c8f44', '#c99b32', '#7a3e8c', '#c95b32'];
      for (let x = 1; x < 15; x += 2) {
        ctx.fillStyle = colors[(x * 3) % colors.length];
        ctx.fillRect(x, 2, 2, 5);
        ctx.fillStyle = colors[(x * 5 + 2) % colors.length];
        ctx.fillRect(x, 9, 2, 5);
      }
    });

    // 43..45: TNT
    tiles[TILE.TNT_TOP] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#b53124';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#403834';
      for (let y = 2; y < 14; y += 3) {
        for (let x = 2; x < 14; x += 3) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
      ctx.fillStyle = '#e8dfc4';
      ctx.fillRect(7, 6, 2, 4);
    });
    tiles[TILE.TNT_BOTTOM] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#99281d', 12, 133);
    });
    tiles[TILE.TNT_SIDE] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#c43628';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#99261b';
      for (let x = 0; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16);
      ctx.fillStyle = '#f0eee8';
      ctx.fillRect(0, 5, 16, 6);
      // Pixel "TNT"
      ctx.fillStyle = '#181818';
      // T
      ctx.fillRect(2, 6, 3, 1); ctx.fillRect(3, 7, 1, 3);
      // N
      ctx.fillRect(6, 6, 1, 4); ctx.fillRect(7, 7, 1, 1); ctx.fillRect(8, 8, 1, 1); ctx.fillRect(9, 6, 1, 4);
      // T
      ctx.fillRect(11, 6, 3, 1); ctx.fillRect(12, 7, 1, 3);
    });

    // 46..55: Break crack stages (10 stages)
    for (let stage = 0; stage < 10; stage++) {
      tiles[TILE.CRACK_0 + stage] = makeTileCanvas((ctx) => {
        const rand = mulberry32(900 + stage * 37);
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        const rays = 3 + stage;
        for (let r = 0; r < rays; r++) {
          let x = 7 + ((rand() * 3) | 0) - 1;
          let y = 7 + ((rand() * 3) | 0) - 1;
          const steps = 2 + Math.floor(stage * 0.9);
          const dx = rand() * 2 - 1;
          const dy = rand() * 2 - 1;
          for (let s = 0; s < steps; s++) {
            const ix = Math.max(0, Math.min(15, Math.round(x)));
            const iy = Math.max(0, Math.min(15, Math.round(y)));
            ctx.fillRect(ix, iy, 1, 1);
            x += dx + (rand() - 0.5) * 0.9;
            y += dy + (rand() - 0.5) * 0.9;
          }
        }
      });
    }

    // 56: WALLPAPER (Backrooms damp mono-yellow subtle vertical/chevron pattern)
    tiles[TILE.WALLPAPER] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#cfc378', 8, 256);
      ctx.fillStyle = '#bfb162';
      for (let x = 0; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16);
      // Subtle arrow/diamond wallpaper motif
      ctx.fillStyle = '#b4a554';
      for (let y = 2; y < 16; y += 6) {
        for (let x = 2; x < 16; x += 4) {
          ctx.fillRect(x, y, 1, 2);
          ctx.fillRect(x - 1, y + 1, 3, 1);
        }
      }
      // Subtle damp baseboard stain at bottom
      ctx.fillStyle = '#8b7b43';
      ctx.fillRect(0, 14, 16, 2);
    });

    // 57: DAMP_CARPET (Backrooms moist tan-mustard carpet)
    tiles[TILE.DAMP_CARPET] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#9f9058', 14, 257, (c, x, y, r) => {
        if (r() < 0.14) {
          c.fillStyle = '#7e703f';
          c.fillRect(x, y, 1, 1);
        }
      });
    });

    // 58: CEILING_TILE (Office acoustic drop-ceiling with aluminum grid)
    tiles[TILE.CEILING_TILE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#dcd7c2', 7, 258, (c, x, y, r) => {
        if (r() < 0.12) {
          c.fillStyle = '#a8a28d';
          c.fillRect(x, y, 1, 1);
        }
      });
      ctx.fillStyle = '#8f8b7a';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(15, 0, 1, 16);
    });

    // 59: FLUORESCENT (Bright recessed buzzing office light panel)
    tiles[TILE.FLUORESCENT] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#b4b09b';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#fffde6';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#e7e4c5';
      ctx.fillRect(1, 7, 14, 1);
    });

    // 60: POOL_TILE (Poolrooms glossy white / pale aqua 4x4 glazed ceramic grid)
    tiles[TILE.POOL_TILE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#edf6f7', 5, 260);
      ctx.fillStyle = '#a8cbd1';
      for (let i = 0; i < 16; i += 4) {
        ctx.fillRect(i, 0, 1, 16);
        ctx.fillRect(0, i, 16, 1);
      }
      // Crisp specular corner glints
      ctx.fillStyle = '#ffffff';
      for (let y = 1; y < 16; y += 4) {
        for (let x = 1; x < 16; x += 4) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 61: SKYLIGHT (Glowing pale cyan-white skylight diffuser)
    tiles[TILE.SKYLIGHT] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#d0e9ee';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#e9fbff';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#a8c8d0';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
    });

    // 62: CONCRETE (Poured brutalist grey concrete with subtle tie-holes & seams)
    tiles[TILE.CONCRETE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#8b8f94', 11, 262);
      ctx.fillStyle = '#707479';
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillStyle = '#5c6065';
      ctx.fillRect(3, 3, 1, 1);
      ctx.fillRect(12, 3, 1, 1);
      ctx.fillRect(3, 11, 1, 1);
      ctx.fillRect(12, 11, 1, 1);
    });

    // 63: HAZARD_STRIPE (Yellow & black diagonal parking/subway safety stripe)
    tiles[TILE.HAZARD_STRIPE] = makeTileCanvas((ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const band = ((x + y) >> 2) & 1;
          ctx.fillStyle = band === 0 ? '#dfb822' : '#262628';
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
    });

    // 64: ASPHALT (Dark matte road surface)
    tiles[TILE.ASPHALT] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#383b40', 12, 264, (c, x, y, r) => {
        if (r() > 0.94) {
          c.fillStyle = '#595d64';
          c.fillRect(x, y, 1, 1);
        }
      });
    });

    // 65: HOTEL_CARPET (Deep burgundy geometric hotel carpet)
    tiles[TILE.HOTEL_CARPET] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#6e1f2b', 9, 265);
      ctx.fillStyle = '#9e3b38';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      ctx.fillStyle = '#c28d44';
      for (let y = 3; y < 16; y += 8) {
        for (let x = 3; x < 16; x += 8) {
          ctx.fillRect(x, y, 2, 2);
          ctx.fillRect(x - 1, y + 1, 4, 1);
          ctx.fillRect(x + 1, y - 1, 1, 4);
        }
      }
    });

    // 66: HOTEL_WALL (Vintage striped wallpaper + dark mahogany wainscoting)
    tiles[TILE.HOTEL_WALL] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#8b7355', 6, 266);
      ctx.fillStyle = '#735c42';
      for (let x = 0; x < 16; x += 3) ctx.fillRect(x, 0, 1, 10);
      ctx.fillStyle = '#472a1d';
      ctx.fillRect(0, 10, 16, 6);
      ctx.fillStyle = '#2e1910';
      ctx.fillRect(0, 10, 16, 1);
      ctx.fillRect(3, 12, 10, 3);
      ctx.fillStyle = '#5c3827';
      ctx.fillRect(4, 12, 8, 2);
    });

    // 67: MALL_TILE (90s pastel cream & seafoam-teal checkerboard terrazzo)
    tiles[TILE.MALL_TILE] = makeTileCanvas((ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const chk = ((x >> 3) + (y >> 3)) & 1;
          ctx.fillStyle = chk === 0 ? '#ebe4d6' : '#a9d3ce';
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(8, 0, 1, 16);
    });

    // 68: SUBWAY_TILE (Glossy white rectangular subway bricks with pale grout)
    tiles[TILE.SUBWAY_TILE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#e2e8e6', 5, 268);
      ctx.fillStyle = '#9aa5a3';
      for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      for (let row = 0; row < 4; row++) {
        const off = (row & 1) ? 4 : 0;
        ctx.fillRect(off, row * 4 + 1, 1, 3);
        ctx.fillRect((off + 8) % 16, row * 4 + 1, 1, 3);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(5, 5, 6, 1);
    });

    // 69: CHECKER_TILE (Surreal high-contrast black & white checkerboard)
    tiles[TILE.CHECKER_TILE] = makeTileCanvas((ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const chk = ((x >> 3) + (y >> 3)) & 1;
          ctx.fillStyle = chk === 0 ? '#f2f2f6' : '#181822';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 70: NEON_CYAN (Glowing electric cyan neon panel)
    tiles[TILE.NEON_CYAN] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#0e6678';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#33e8f5';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#c8ffff';
      ctx.fillRect(4, 4, 8, 8);
    });

    // 71: NEON_PINK (Glowing vaporwave magenta-pink neon panel)
    tiles[TILE.NEON_PINK] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#7a195a';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#ff4ec4';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#ffd4f5';
      ctx.fillRect(4, 4, 8, 8);
    });

    // 72: PLASTER_WHITE (Uncanny matte off-white suburban plaster)
    tiles[TILE.PLASTER_WHITE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#eceae0', 6, 272);
      ctx.fillStyle = '#d4d1c4';
      ctx.fillRect(0, 15, 16, 1);
    });

    // 73: STAINED_WALLPAPER (Peeling water-damaged Backrooms wallpaper with mold & exposed lath)
    tiles[TILE.STAINED_WALLPAPER] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.WALLPAPER], 0, 0);
      const rand = mulberry32(273);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const damp = (y / 16) * 0.55 + rand() * 0.5;
          if (damp > 0.72) {
            ctx.fillStyle = damp > 0.88 ? '#4a4126' : '#7c6e3c';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      // Torn plaster patch
      ctx.fillStyle = '#6c685e';
      ctx.fillRect(9, 4, 4, 3);
      ctx.fillRect(10, 3, 2, 5);
    });

    // 74: CRACKED_POOL_TILE (Chipped ceramic tile with dark hairline cracks & algae stain)
    tiles[TILE.CRACKED_POOL_TILE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.POOL_TILE], 0, 0);
      ctx.fillStyle = '#3b5249';
      ctx.fillRect(4, 3, 1, 3);
      ctx.fillRect(5, 5, 2, 1);
      ctx.fillRect(6, 6, 1, 3);
      ctx.fillRect(11, 9, 2, 3);
      // Algae / damp grime along bottom grout
      ctx.fillStyle = 'rgba(54, 96, 72, 0.55)';
      ctx.fillRect(0, 12, 16, 4);
      ctx.fillRect(2, 8, 5, 4);
    });

    // 75: VENT_DUCT (Galvanized sheet-metal HVAC duct & louvered air grille)
    tiles[TILE.VENT_DUCT] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#8e969d', 8, 275);
      ctx.fillStyle = '#5a6066';
      ctx.strokeStyle = '#5a6066';
      ctx.strokeRect(0.5, 0.5, 15, 15);
      // Corner rivets
      ctx.fillStyle = '#cfd6dc';
      ctx.fillRect(2, 2, 1, 1); ctx.fillRect(13, 2, 1, 1);
      ctx.fillRect(2, 13, 1, 1); ctx.fillRect(13, 13, 1, 1);
      // Louver slats
      for (let y = 4; y <= 11; y += 2) {
        ctx.fillStyle = '#2d3136';
        ctx.fillRect(3, y, 10, 1);
        ctx.fillStyle = '#aeb6bd';
        ctx.fillRect(3, y + 1, 10, 1);
      }
    });

    // 76: IRON_GRATE (See-through industrial steel mesh grate with cutout holes!)
    tiles[TILE.IRON_GRATE] = makeTileCanvas((ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const border = x === 0 || x === 15 || y === 0 || y === 15;
          const bar = (x % 4 === 0) || (y % 4 === 0);
          if (border || bar) {
            ctx.fillStyle = border ? '#3a3e42' : ((x + y) & 1 ? '#555b61' : '#464b50');
            ctx.fillRect(x, y, 1, 1);
          }
          // Non-bar pixels stay transparent for cutout floor grates!
        }
      }
    });

    // 77: EXIT_SIGN (Glowing emergency red/green EXIT sign box)
    tiles[TILE.EXIT_SIGN] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#26282b';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#dedede';
      ctx.fillRect(1, 4, 14, 8);
      ctx.fillStyle = '#d91e2a';
      ctx.fillRect(2, 5, 12, 6);
      // Crisp pixel "EXIT" lettering in bright white
      ctx.fillStyle = '#fff5f5';
      // E
      ctx.fillRect(3, 6, 2, 1); ctx.fillRect(3, 6, 1, 4); ctx.fillRect(3, 8, 2, 1); ctx.fillRect(3, 9, 2, 1);
      // X
      ctx.fillRect(6, 6, 1, 1); ctx.fillRect(8, 6, 1, 1); ctx.fillRect(7, 7, 1, 2); ctx.fillRect(6, 9, 1, 1); ctx.fillRect(8, 9, 1, 1);
      // I
      ctx.fillRect(10, 6, 1, 4);
      // T
      ctx.fillRect(12, 6, 2, 1); ctx.fillRect(12, 7, 1, 3);
    });

    // 78: VENDING_FRONT (Glowing retro 90s illuminated soda/snack vending machine)
    tiles[TILE.VENDING_FRONT] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#1d2430';
      ctx.fillRect(0, 0, 16, 16);
      // Illuminated glass display window
      ctx.fillStyle = '#d8f6ff';
      ctx.fillRect(2, 2, 9, 10);
      const canColors = ['#e63946', '#2a9d8f', '#f4a261', '#4361ee', '#e9c46a'];
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = '#5c6773';
        ctx.fillRect(2, 4 + row * 3, 9, 1);
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = canColors[(row * 3 + col) % canColors.length];
          ctx.fillRect(3 + col * 2, 2 + row * 3, 1, 2);
        }
      }
      // Coin slot & keypad column
      ctx.fillStyle = '#374151';
      ctx.fillRect(12, 2, 2, 10);
      ctx.fillStyle = '#52ff9a';
      ctx.fillRect(12, 4, 2, 1);
      ctx.fillStyle = '#ff595e';
      ctx.fillRect(12, 6, 1, 1);
      // Dispense chute
      ctx.fillStyle = '#0d1017';
      ctx.fillRect(3, 13, 8, 2);
    });

    // 79: RUSTED_METAL (Corroded industrial steel bulkhead with rust streaks)
    tiles[TILE.RUSTED_METAL] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#565a5e', 10, 279, (c, x, y, r) => {
        if (r() < 0.24) {
          c.fillStyle = r() < 0.5 ? '#7a4424' : '#5e331b';
          c.fillRect(x, y, 1, 1);
        }
      });
      ctx.fillStyle = '#36393c';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      ctx.fillRect(7, 0, 1, 16);
    });

    // 80: DARK_MARBLE (Polished charcoal-black marble with gold/white veining)
    tiles[TILE.DARK_MARBLE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#22242a', 7, 280);
      ctx.fillStyle = '#454954';
      ctx.fillRect(2, 1, 3, 1); ctx.fillRect(5, 2, 3, 1); ctx.fillRect(8, 3, 2, 1);
      ctx.fillRect(1, 10, 4, 1); ctx.fillRect(5, 11, 4, 1); ctx.fillRect(9, 12, 3, 1);
      ctx.fillStyle = '#9c8b65';
      ctx.fillRect(4, 2, 2, 1); ctx.fillRect(7, 11, 2, 1);
      ctx.strokeStyle = '#15161a';
      ctx.strokeRect(0.5, 0.5, 15, 15);
    });

    // 81: TERRACOTTA_TILE (Warm terracotta red-ochre quarry floor tiles)
    tiles[TILE.TERRACOTTA_TILE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#a65438', 10, 281);
      ctx.fillStyle = '#6e3522';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      ctx.fillRect(0, 0, 1, 8);
      ctx.fillRect(8, 0, 1, 8);
      ctx.fillRect(4, 8, 1, 8);
      ctx.fillRect(12, 8, 1, 8);
    });

    // 82: MOSSY_COBBLE (Ancient cobblestone overgrown with creeping green moss)
    tiles[TILE.MOSSY_COBBLE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.COBBLESTONE], 0, 0);
      const rand = mulberry32(282);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (rand() < 0.28) {
            ctx.fillStyle = rand() < 0.5 ? '#3e6b2c' : '#55873a';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    });

    return tiles;
  }

  // Upload all 16x16 tiles into a single WebGL2 TEXTURE_2D_ARRAY (zero bleeding!)
  function createTextureArray(gl, tiles) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, TEX_SIZE, TEX_SIZE, tiles.length);

    for (let i = 0; i < tiles.length; i++) {
      const ctx = tiles[i].getContext('2d');
      const imgData = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
      gl.texSubImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        0, 0, i,
        TEX_SIZE, TEX_SIZE, 1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        imgData.data
      );
    }

    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    return tex;
  }

  // Generate crisp 36x36 isometric block icons & pixel item/tool icons for UI
  function generateIcons(tiles) {
    const icons = {};

    function renderIsometricBlock(def) {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      if (def.cross || def.torch) {
        const src = tiles[def.faces.north];
        ctx.drawImage(src, 4, 4, 40, 40);
        return c.toDataURL();
      }

      const top = tiles[def.faces.top];
      const left = tiles[def.faces.west];
      const right = tiles[def.faces.north];

      // Top face (diamond)
      ctx.save();
      ctx.translate(24, 6);
      ctx.transform(1, 0.5, -1, 0.5, 0, 0);
      ctx.drawImage(top, 0, 0, 18, 18);
      ctx.restore();

      // Left face
      ctx.save();
      ctx.translate(6, 15);
      ctx.transform(1, 0.5, 0, 1.12, 0, 0);
      ctx.drawImage(left, 0, 0, 18, 18);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, 0, 18, 18);
      ctx.restore();

      // Right face
      ctx.save();
      ctx.translate(24, 24);
      ctx.transform(1, -0.5, 0, 1.12, 0, 0);
      ctx.drawImage(right, 0, 0, 18, 18);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(0, 0, 18, 18);
      ctx.restore();

      return c.toDataURL();
    }

    for (const key in BLOCK_DEFS) {
      const id = Number(key);
      if (id === BLOCK.AIR) continue;
      icons[id] = renderIsometricBlock(BLOCK_DEFS[id]);
    }

    // Draw 16x16 pixel art tool & material icons
    const tierColors = {
      wood: ['#b68952', '#7d592e'],
      stone: ['#9b9b9b', '#696969'],
      iron: ['#e2e7eb', '#9da6ad'],
      diamond: ['#4be8ee', '#1fa6b5'],
    };

    function drawPixelItem(drawFn) {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const ctx = c.getContext('2d');
      drawFn(ctx);
      return c.toDataURL();
    }

    function drawStick(ctx) {
      ctx.fillStyle = '#755029';
      for (let i = 0; i < 10; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
      ctx.fillStyle = '#9e703d';
      for (let i = 0; i < 10; i++) ctx.fillRect(3 + i, 12 - i, 1, 1);
    }

    function drawTool(type, tier) {
      const [main, dark] = tierColors[tier];
      return drawPixelItem((ctx) => {
        // Handle
        ctx.fillStyle = '#755029';
        for (let i = 0; i < 8; i++) ctx.fillRect(2 + i, 13 - i, 2, 2);
        if (type === 'pickaxe') {
          ctx.fillStyle = dark;
          ctx.fillRect(5, 2, 7, 2);
          ctx.fillRect(11, 3, 2, 2);
          ctx.fillRect(12, 5, 2, 5);
          ctx.fillStyle = main;
          ctx.fillRect(5, 2, 6, 1);
          ctx.fillRect(11, 4, 2, 5);
        } else if (type === 'axe') {
          ctx.fillStyle = dark;
          ctx.fillRect(7, 2, 6, 5);
          ctx.fillRect(10, 6, 4, 3);
          ctx.fillStyle = main;
          ctx.fillRect(8, 2, 4, 4);
          ctx.fillRect(11, 6, 2, 2);
        } else if (type === 'shovel') {
          ctx.fillStyle = dark;
          ctx.fillRect(9, 2, 5, 5);
          ctx.fillStyle = main;
          ctx.fillRect(10, 2, 3, 4);
        } else if (type === 'sword') {
          // Guard
          ctx.fillStyle = '#5c3c1e';
          ctx.fillRect(4, 9, 5, 1);
          ctx.fillRect(6, 11, 1, 3);
          // Blade
          ctx.fillStyle = dark;
          for (let i = 0; i < 8; i++) ctx.fillRect(6 + i, 9 - i, 2, 2);
          ctx.fillStyle = main;
          for (let i = 0; i < 8; i++) ctx.fillRect(7 + i, 8 - i, 1, 1);
        }
      });
    }

    icons[ITEM.STICK] = drawPixelItem(drawStick);
    icons[ITEM.COAL] = drawPixelItem((ctx) => {
      ctx.fillStyle = '#1f1f1f';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillRect(5, 3, 6, 10);
      ctx.fillStyle = '#404040';
      ctx.fillRect(5, 5, 3, 3);
    });
    icons[ITEM.IRON_INGOT] = drawPixelItem((ctx) => {
      ctx.fillStyle = '#9aa3aa';
      ctx.fillRect(2, 6, 12, 5);
      ctx.fillStyle = '#e6ecef';
      ctx.fillRect(3, 5, 10, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 6, 5, 1);
    });
    icons[ITEM.GOLD_INGOT] = drawPixelItem((ctx) => {
      ctx.fillStyle = '#bd8e1e';
      ctx.fillRect(2, 6, 12, 5);
      ctx.fillStyle = '#fad037';
      ctx.fillRect(3, 5, 10, 4);
      ctx.fillStyle = '#fff599';
      ctx.fillRect(4, 6, 5, 1);
    });
    icons[ITEM.DIAMOND] = drawPixelItem((ctx) => {
      ctx.fillStyle = '#1896a3';
      ctx.fillRect(5, 2, 6, 12);
      ctx.fillRect(3, 4, 10, 8);
      ctx.fillStyle = '#5cf0f7';
      ctx.fillRect(5, 4, 6, 8);
      ctx.fillStyle = '#d4ffff';
      ctx.fillRect(6, 5, 2, 3);
    });
    icons[ITEM.APPLE] = drawPixelItem((ctx) => {
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(7, 2, 2, 3);
      ctx.fillStyle = '#469e2c';
      ctx.fillRect(9, 2, 3, 2);
      ctx.fillStyle = '#c41f1f';
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillRect(5, 4, 6, 10);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(5, 6, 2, 2);
    });
    icons[ITEM.PORKCHOP] = drawPixelItem((ctx) => {
      ctx.fillStyle = '#753f23';
      ctx.fillRect(3, 5, 10, 7);
      ctx.fillStyle = '#b86839';
      ctx.fillRect(4, 6, 8, 5);
      ctx.fillStyle = '#e8b690';
      ctx.fillRect(5, 7, 3, 2);
    });

    for (const key in ITEM_DEFS) {
      const def = ITEM_DEFS[key];
      if (def.toolType) {
        icons[def.id] = drawTool(def.toolType, def.tier);
      }
    }

    return icons;
  }

  VC.textures = {
    TEX_SIZE,
    generateAllTiles,
    createTextureArray,
    generateIcons,
  };
})(window.VC || (window.VC = {}));
