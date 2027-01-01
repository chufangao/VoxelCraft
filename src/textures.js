'use strict';

(function (VC) {
  const { TILE, TOTAL_TILES, BLOCK_DEFS, ITEM_DEFS, BLOCK, ITEM } = VC;
  const { mulberry32 } = VC.math;

  // 32x32 HD procedural pixel-art textures (4x finer micro-detail per block face!)
  const TEX_SIZE = 32;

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
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const d = (rand() * 2 - 1) * spread;
        ctx.fillStyle = varyColor(rgb, d);
        ctx.fillRect(x, y, 1, 1);
        if (extraFn) extraFn(ctx, x, y, rand);
      }
    }
  }

  // Tiny crisp 3x5 pixel font renderer for 32x32 signs & OSD labels
  const TINY_FONT = {
    E: ['111', '100', '110', '100', '111'],
    X: ['101', '101', '010', '101', '101'],
    I: ['111', '010', '010', '010', '111'],
    T: ['111', '010', '010', '010', '010'],
    N: ['101', '111', '111', '101', '101'],
    C: ['111', '100', '100', '100', '111'],
    A: ['010', '101', '111', '101', '101'],
    M: ['101', '111', '101', '101', '101'],
    '0': ['111', '101', '101', '101', '111'],
    '4': ['101', '101', '111', '001', '001'],
  };

  function drawTinyText(ctx, text, startX, startY, color, scale = 1) {
    ctx.fillStyle = color;
    let cx = startX;
    for (let i = 0; i < text.length; i++) {
      const glyph = TINY_FONT[text[i]];
      if (glyph) {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 3; c++) {
            if (glyph[r][c] === '1') {
              ctx.fillRect(cx + c * scale, startY + r * scale, scale, scale);
            }
          }
        }
      }
      cx += 4 * scale;
    }
  }

  function generateAllTiles() {
    const tiles = new Array(TOTAL_TILES);

    // 0: GRASS_TOP (32x32 fine lush blades & clover micro-tufts)
    tiles[TILE.GRASS_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#60a63a', 17, 101, (c, x, y, r) => {
        const v = r();
        if (v < 0.12) {
          c.fillStyle = '#478628';
          c.fillRect(x, y, 1, 2);
        } else if (v > 0.89) {
          c.fillStyle = '#7bc44d';
          c.fillRect(x, y, 1, 1);
        }
      });
    });

    // 2: DIRT (32x32 rich soil, pebbles & root flecks)
    tiles[TILE.DIRT] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#855f42', 16, 102, (c, x, y, r) => {
        const v = r();
        if (v < 0.06) {
          c.fillStyle = '#593e29';
          c.fillRect(x, y, 2, 1);
        } else if (v > 0.94) {
          c.fillStyle = '#a67f5e';
          c.fillRect(x, y, 2, 2);
        }
      });
    });

    // 1: GRASS_SIDE
    tiles[TILE.GRASS_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.DIRT], 0, 0);
      const rand = mulberry32(103);
      const grassRgb = hexToRgb('#5ea439');
      for (let x = 0; x < 32; x++) {
        const h = 5 + Math.floor(Math.sin(x * 0.7) * 2 + rand() * 5);
        for (let y = 0; y < h; y++) {
          ctx.fillStyle = varyColor(grassRgb, (rand() * 2 - 1) * 16);
          ctx.fillRect(x, y, 1, 1);
        }
        ctx.fillStyle = '#3d6e23';
        ctx.fillRect(x, h - 1, 1, 1);
      }
    });

    // 3: STONE (32x32 stratified sedimentary rock)
    tiles[TILE.STONE] = makeTileCanvas((ctx) => {
      const rand = mulberry32(104);
      const base = hexToRgb('#828282');
      for (let y = 0; y < 32; y++) {
        const band = Math.sin(y * 0.55) * 6;
        for (let x = 0; x < 32; x++) {
          const d = band + (rand() * 2 - 1) * 12;
          ctx.fillStyle = varyColor(base, d);
          ctx.fillRect(x, y, 1, 1);
          if (rand() < 0.04) {
            ctx.fillStyle = '#626262';
            ctx.fillRect(x, y, 3, 1);
          } else if (rand() > 0.96) {
            ctx.fillStyle = '#9e9e9e';
            ctx.fillRect(x, y, 2, 1);
          }
        }
      }
    });

    // 4: COBBLESTONE (32x32 fitted irregular fieldstones with mortar & highlights)
    tiles[TILE.COBBLESTONE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#7a7a7a', 15, 105);
      ctx.fillStyle = '#454545';
      const rows = [0, 6, 12, 19, 25];
      for (let r = 0; r < rows.length; r++) {
        const ry = rows[r];
        ctx.fillRect(0, ry, 32, 1);
        const nextY = r + 1 < rows.length ? rows[r + 1] : 32;
        const off = (r * 5) % 8;
        for (let x = off; x < 32; x += 8) {
          ctx.fillRect(x, ry + 1, 1, nextY - ry - 1);
          ctx.fillStyle = '#9e9e9e';
          ctx.fillRect((x + 2) % 32, ry + 1, 3, 1);
          ctx.fillStyle = '#454545';
        }
      }
    });

    // 5: BEDROCK
    tiles[TILE.BEDROCK] = makeTileCanvas((ctx) => {
      const rand = mulberry32(106);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const v = rand();
          const c = v < 0.35 ? 24 : v < 0.7 ? 52 : v < 0.9 ? 84 : 114;
          ctx.fillStyle = `rgb(${c},${c},${c})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 6: SAND (32x32 wind-rippled fine sand grains)
    tiles[TILE.SAND] = makeTileCanvas((ctx) => {
      const rand = mulberry32(107);
      const base = hexToRgb('#dfd49d');
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const ripple = Math.sin((x * 0.25 + y * 0.65)) * 6;
          ctx.fillStyle = varyColor(base, ripple + (rand() * 2 - 1) * 9);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 7: GRAVEL
    tiles[TILE.GRAVEL] = makeTileCanvas((ctx) => {
      const rand = mulberry32(108);
      const pal = ['#7a7673', '#948f8a', '#5e5a57', '#aba5a0', '#6e6a66'];
      fillNoisy(ctx, '#76726f', 10, 1080);
      for (let i = 0; i < 140; i++) {
        const x = (rand() * 31) | 0;
        const y = (rand() * 31) | 0;
        ctx.fillStyle = pal[(rand() * pal.length) | 0];
        ctx.fillRect(x, y, 2, 2);
      }
    });

    function drawLogTop(ctx, barkHex, innerHex, ringHex, seed) {
      fillNoisy(ctx, innerHex, 9, seed);
      ctx.fillStyle = barkHex;
      ctx.fillRect(0, 0, 32, 3);
      ctx.fillRect(0, 29, 32, 3);
      ctx.fillRect(0, 0, 3, 32);
      ctx.fillRect(29, 0, 3, 32);
      ctx.strokeStyle = ringHex;
      ctx.lineWidth = 1;
      for (let r = 5.5; r <= 12.5; r += 3) {
        ctx.strokeRect(16 - r, 16 - r, r * 2, r * 2);
      }
    }

    function drawLogSide(ctx, baseHex, darkHex, lightHex, seed) {
      const rand = mulberry32(seed);
      const base = hexToRgb(baseHex);
      for (let x = 0; x < 32; x++) {
        const furrow = Math.sin(x * 0.95) * 13;
        for (let y = 0; y < 32; y++) {
          ctx.fillStyle = varyColor(base, furrow + (rand() * 2 - 1) * 9);
          ctx.fillRect(x, y, 1, 1);
          if (rand() < 0.05) {
            ctx.fillStyle = darkHex;
            ctx.fillRect(x, y, 1, 3);
          } else if (rand() > 0.96) {
            ctx.fillStyle = lightHex;
            ctx.fillRect(x, y, 1, 2);
          }
        }
      }
    }

    function drawPlanks(ctx, baseHex, seamHex, hiHex, seed) {
      fillNoisy(ctx, baseHex, 9, seed);
      const rand = mulberry32(seed ^ 77);
      // Fine horizontal wood grain streaks
      ctx.fillStyle = seamHex;
      for (let i = 0; i < 48; i++) {
        ctx.globalAlpha = 0.22;
        ctx.fillRect((rand() * 28) | 0, (rand() * 32) | 0, 3 + ((rand() * 6) | 0), 1);
      }
      ctx.globalAlpha = 1.0;
      for (let y = 0; y < 32; y += 8) {
        ctx.fillStyle = seamHex;
        ctx.fillRect(0, y, 32, 1);
        ctx.fillStyle = hiHex;
        ctx.fillRect(0, y + 1, 32, 1);
      }
      ctx.fillStyle = seamHex;
      const joints = [[14, 1], [26, 9], [9, 17], [22, 25]];
      for (const [jx, jy] of joints) {
        ctx.fillRect(jx, jy, 1, 7);
        ctx.fillRect(jx - 2, jy + 2, 1, 1);
        ctx.fillRect(jx + 2, jy + 5, 1, 1);
      }
    }

    function drawLeaves(ctx, baseHex, darkHex, lightHex, seed) {
      const rand = mulberry32(seed);
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const v = rand();
          if (v < 0.20) continue;
          ctx.fillStyle = v < 0.50 ? darkHex : v < 0.82 ? baseHex : lightHex;
          ctx.fillRect(x, y, 2, 2);
          if (rand() > 0.55) {
            ctx.fillStyle = lightHex;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    // 8..18: OAK, BIRCH, SPRUCE
    tiles[TILE.OAK_LOG_TOP] = makeTileCanvas((ctx) => drawLogTop(ctx, '#5c462c', '#b79362', '#8f6d43', 109));
    tiles[TILE.OAK_LOG_SIDE] = makeTileCanvas((ctx) => drawLogSide(ctx, '#6b5033', '#493520', '#876744', 110));
    tiles[TILE.OAK_PLANKS] = makeTileCanvas((ctx) => drawPlanks(ctx, '#b8945f', '#7a5c33', '#caa772', 111));
    tiles[TILE.OAK_LEAVES] = makeTileCanvas((ctx) => drawLeaves(ctx, '#478d2e', '#2d631c', '#64ad41', 112));

    tiles[TILE.BIRCH_LOG_TOP] = makeTileCanvas((ctx) => drawLogTop(ctx, '#d9d8cf', '#d7c69e', '#b5a278', 113));
    tiles[TILE.BIRCH_LOG_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#e4e2da', 8, 114);
      const knots = [[3, 5, 7, 2], [20, 4, 6, 2], [11, 13, 9, 2], [2, 21, 6, 2], [18, 24, 9, 3], [8, 28, 6, 1]];
      ctx.fillStyle = '#323232';
      for (const [x, y, w, h] of knots) ctx.fillRect(x, y, w, h);
    });
    tiles[TILE.BIRCH_PLANKS] = makeTileCanvas((ctx) => drawPlanks(ctx, '#d7c593', '#a69262', '#e8d8ab', 115));
    tiles[TILE.BIRCH_LEAVES] = makeTileCanvas((ctx) => drawLeaves(ctx, '#66a945', '#4a8530', '#84c45c', 116));

    tiles[TILE.SPRUCE_LOG_TOP] = makeTileCanvas((ctx) => drawLogTop(ctx, '#3b2818', '#8a6942', '#64492b', 117));
    tiles[TILE.SPRUCE_LOG_SIDE] = makeTileCanvas((ctx) => drawLogSide(ctx, '#47311e', '#2c1d11', '#5e432b', 118));
    tiles[TILE.SPRUCE_LEAVES] = makeTileCanvas((ctx) => drawLeaves(ctx, '#346646', '#214730', '#487f5a', 119));

    // 19: WATER (32x32 caustic ripples)
    tiles[TILE.WATER] = makeTileCanvas((ctx) => {
      const rand = mulberry32(120);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const wave = Math.sin((x * 0.42 + y * 0.24)) * 13 + Math.cos((x * 0.2 - y * 0.45)) * 8 + (rand() * 6 - 3);
          const r = Math.max(0, Math.min(255, Math.round(38 + wave * 0.55)));
          const g = Math.max(0, Math.min(255, Math.round(132 + wave)));
          const b = Math.max(0, Math.min(255, Math.round(216 + wave * 0.7)));
          ctx.fillStyle = `rgba(${r},${g},${b},0.76)`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 20: GLASS (32x32 crisp architectural window frame with mullion bevel & diagonal reflection streaks)
    tiles[TILE.GLASS] = makeTileCanvas((ctx) => {
      ctx.fillStyle = 'rgba(182, 226, 244, 0.15)';
      ctx.fillRect(0, 0, 32, 32);
      // Outer crisp metallic/glass frame
      ctx.fillStyle = 'rgba(215, 242, 252, 0.90)';
      ctx.fillRect(0, 0, 32, 1);
      ctx.fillRect(0, 31, 32, 1);
      ctx.fillRect(0, 0, 1, 32);
      ctx.fillRect(31, 0, 1, 32);
      ctx.fillStyle = 'rgba(110, 155, 175, 0.55)';
      ctx.fillRect(1, 1, 30, 1);
      ctx.fillRect(1, 1, 1, 30);
      // Diagonal specular glass glints
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(5 + i, 10 - i, 2, 1);
      }
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(21 + i, 25 - i, 2, 1);
      }
    });

    // 21: BRICKS (32x32 4-course detailed masonry brickwork with mortar shadow & weathered bricks)
    tiles[TILE.BRICKS] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#9c483a', 14, 121);
      const rand = mulberry32(1210);
      for (let row = 0; row < 4; row++) {
        const y0 = row * 8;
        const off = (row & 1) ? 8 : 0;
        for (let b = 0; b < 2; b++) {
          const bx = (off + b * 16) % 32;
          const tint = (rand() * 24 - 12);
          ctx.fillStyle = tint > 4 ? 'rgba(195,95,72,0.28)' : tint < -4 ? 'rgba(70,25,20,0.25)' : 'rgba(0,0,0,0)';
          ctx.fillRect(bx, y0 + 1, 15, 7);
        }
        ctx.fillStyle = '#c9c3b6';
        ctx.fillRect(0, y0, 32, 1);
        ctx.fillStyle = '#7a3328';
        ctx.fillRect(0, y0 + 7, 32, 1);
        ctx.fillStyle = '#c9c3b6';
        ctx.fillRect(off, y0 + 1, 1, 7);
        ctx.fillRect((off + 16) % 32, y0 + 1, 1, 7);
      }
    });

    // 22..25: ORES
    function drawOre(ctx, oreHex, hiHex, darkHex, seed) {
      ctx.drawImage(tiles[TILE.STONE], 0, 0);
      const spots = [
        [5, 5, 4, 3], [19, 4, 4, 4], [11, 14, 5, 3],
        [22, 18, 4, 4], [6, 22, 4, 4], [15, 25, 4, 3],
      ];
      const rand = mulberry32(seed);
      for (const [x, y, w, h] of spots) {
        ctx.fillStyle = darkHex;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = oreHex;
        ctx.fillRect(x, y, w - 1, h - 1);
        if (rand() > 0.3) {
          ctx.fillStyle = hiHex;
          ctx.fillRect(x + 1, y + 1, 1, 1);
        }
      }
    }
    tiles[TILE.COAL_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#252525', '#4a4a4a', '#121212', 122));
    tiles[TILE.IRON_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#d4a684', '#f7d8be', '#8f664a', 123));
    tiles[TILE.GOLD_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#f2c835', '#fff5a6', '#a88116', 124));
    tiles[TILE.DIAMOND_ORE] = makeTileCanvas((ctx) => drawOre(ctx, '#38e3e8', '#c2ffff', '#178a94', 125));

    // 26..27: CRAFTING TABLE
    tiles[TILE.CRAFTING_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#a67a47', 10, 126);
      ctx.fillStyle = '#5e3f21';
      ctx.fillRect(0, 0, 32, 2); ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(0, 0, 2, 32); ctx.fillRect(30, 0, 2, 32);
      ctx.fillRect(10, 2, 2, 28); ctx.fillRect(20, 2, 2, 28);
      ctx.fillRect(2, 10, 28, 2); ctx.fillRect(2, 20, 28, 2);
    });
    tiles[TILE.CRAFTING_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.OAK_PLANKS], 0, 0);
      ctx.fillStyle = '#5c3c1e';
      ctx.fillRect(0, 0, 32, 4);
      ctx.fillRect(0, 0, 3, 32);
      ctx.fillRect(29, 0, 3, 32);
      ctx.fillStyle = '#c2cad0';
      ctx.fillRect(8, 10, 4, 14);
      ctx.fillRect(20, 10, 6, 4);
      ctx.fillStyle = '#6b4726';
      ctx.fillRect(22, 14, 2, 10);
    });

    // 28..30: FURNACE
    tiles[TILE.FURNACE_TOP] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.STONE], 0, 0);
      ctx.strokeStyle = '#4a4a4a';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 30, 30);
      ctx.strokeRect(7, 7, 18, 18);
    });
    tiles[TILE.FURNACE_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.COBBLESTONE], 0, 0);
      ctx.fillStyle = '#4d4d4d';
      ctx.fillRect(0, 0, 32, 3);
      ctx.fillRect(0, 29, 32, 3);
    });
    tiles[TILE.FURNACE_FRONT] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.FURNACE_SIDE], 0, 0);
      ctx.fillStyle = '#1d1d1d';
      ctx.fillRect(6, 6, 20, 9);
      ctx.fillRect(8, 20, 16, 8);
      ctx.fillStyle = '#eb6b23';
      ctx.fillRect(10, 23, 12, 5);
      ctx.fillStyle = '#ffd64d';
      ctx.fillRect(12, 25, 8, 3);
    });

    // 31: TORCH (32x32 centered stick + glowing ember flame — proportional to 6/16..10/16 UVs!)
    tiles[TILE.TORCH] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#75532c';
      ctx.fillRect(14, 12, 4, 20);
      ctx.fillStyle = '#996f3c';
      ctx.fillRect(14, 13, 2, 19);
      ctx.fillStyle = '#ff6a00';
      ctx.fillRect(12, 5, 8, 7);
      ctx.fillStyle = '#ffcf24';
      ctx.fillRect(14, 4, 4, 6);
      ctx.fillStyle = '#fff9bd';
      ctx.fillRect(14, 6, 4, 4);
    });

    // 32..33: SNOW
    tiles[TILE.SNOW_TOP] = makeTileCanvas((ctx) => fillNoisy(ctx, '#f0f6fa', 7, 127));
    tiles[TILE.SNOW_GRASS_SIDE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.DIRT], 0, 0);
      const rand = mulberry32(1270);
      for (let x = 0; x < 32; x++) {
        const h = 6 + Math.floor(Math.sin(x * 0.6) * 2 + rand() * 4);
        ctx.fillStyle = '#eef5fa';
        ctx.fillRect(x, 0, 1, h);
        ctx.fillStyle = '#c8dce8';
        ctx.fillRect(x, h - 1, 1, 1);
      }
    });

    // 34..35: SANDSTONE
    tiles[TILE.SANDSTONE_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#e2d7a4', 9, 128);
      ctx.strokeStyle = '#c4b682';
      ctx.strokeRect(1.5, 1.5, 29, 29);
    });
    tiles[TILE.SANDSTONE_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#ddd09b', 9, 129);
      ctx.fillStyle = '#c4b47c';
      for (const y of [6, 14, 23]) ctx.fillRect(0, y, 32, 2);
      ctx.fillStyle = '#efe5b8';
      ctx.fillRect(0, 0, 32, 4);
    });

    // 36..37: CACTUS
    tiles[TILE.CACTUS_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#4b8c32', 11, 130);
      ctx.strokeStyle = '#2d5c1c';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, 24, 24);
    });
    tiles[TILE.CACTUS_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#4c8e32', 10, 131);
      ctx.fillStyle = '#2f611c';
      for (let x = 4; x < 32; x += 8) ctx.fillRect(x, 0, 2, 32);
      ctx.fillStyle = '#e8e2c5';
      for (let y = 4; y < 32; y += 6) {
        ctx.fillRect(3, y, 1, 2);
        ctx.fillRect(19, y + 2, 1, 2);
      }
    });

    // 38..40: FLORA
    tiles[TILE.TALL_GRASS] = makeTileCanvas((ctx) => {
      const blades = [
        [3, 14, 3, 18], [7, 10, 3, 22], [13, 7, 3, 25], [18, 11, 3, 21],
        [23, 9, 3, 23], [27, 15, 3, 17], [10, 16, 2, 16], [21, 14, 2, 18],
      ];
      for (let i = 0; i < blades.length; i++) {
        const [x, y, w, h] = blades[i];
        ctx.fillStyle = i % 2 === 0 ? '#4e9b2f' : '#6cc040';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#89d657';
        ctx.fillRect(x, y, 1, 4);
      }
    });
    tiles[TILE.POPPY] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#387d22';
      ctx.fillRect(15, 15, 2, 17);
      ctx.fillRect(11, 22, 4, 3);
      ctx.fillRect(17, 20, 4, 3);
      ctx.fillStyle = '#dc2420';
      ctx.fillRect(10, 8, 12, 9);
      ctx.fillRect(12, 6, 8, 12);
      ctx.fillStyle = '#ff5447';
      ctx.fillRect(12, 8, 4, 4);
      ctx.fillStyle = '#241414';
      ctx.fillRect(14, 12, 4, 4);
    });
    tiles[TILE.DANDELION] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#3e8526';
      ctx.fillRect(15, 17, 2, 15);
      ctx.fillRect(11, 23, 4, 3);
      ctx.fillStyle = '#f5d21f';
      ctx.fillRect(10, 9, 12, 9);
      ctx.fillRect(12, 7, 8, 12);
      ctx.fillStyle = '#fff38a';
      ctx.fillRect(12, 9, 5, 4);
    });

    // 41: GLOWSTONE (32x32 crystalline amber lantern cluster)
    tiles[TILE.GLOWSTONE] = makeTileCanvas((ctx) => {
      const rand = mulberry32(132);
      const pal = ['#8a5d20', '#b37e30', '#dfa944', '#fbe07c', '#fff9c7'];
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          ctx.fillStyle = pal[(rand() * pal.length) | 0];
          ctx.fillRect(x, y, 2, 2);
        }
      }
      ctx.strokeStyle = '#6e4715';
      ctx.strokeRect(0.5, 0.5, 31, 31);
    });

    // 42: BOOKSHELF (32x32 detailed twin-shelf library case with gilded book spines!)
    tiles[TILE.BOOKSHELF] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.OAK_PLANKS], 0, 0);
      ctx.fillStyle = '#22170e';
      ctx.fillRect(2, 3, 28, 11);
      ctx.fillRect(2, 18, 28, 11);
      const colors = ['#9e2a2b', '#2b588f', '#357a3c', '#b88b28', '#683278', '#8f4726', '#3d5a6c'];
      const rand = mulberry32(1420);
      for (const sy of [3, 18]) {
        let bx = 3;
        while (bx < 28) {
          const bw = 2 + ((rand() * 2) | 0);
          const bh = 9 + ((rand() * 2) | 0);
          ctx.fillStyle = colors[(rand() * colors.length) | 0];
          ctx.fillRect(bx, sy + (11 - bh), bw, bh);
          ctx.fillStyle = '#e6cf8b';
          ctx.fillRect(bx, sy + (11 - bh) + 2, bw, 1);
          bx += bw + 1;
        }
      }
    });

    // 43..45: TNT
    tiles[TILE.TNT_TOP] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#b53124', 8, 1430);
      ctx.fillStyle = '#38302c';
      for (let y = 4; y < 28; y += 6) {
        for (let x = 4; x < 28; x += 6) ctx.fillRect(x, y, 4, 4);
      }
      ctx.fillStyle = '#ede3c7';
      ctx.fillRect(14, 13, 4, 6);
    });
    tiles[TILE.TNT_BOTTOM] = makeTileCanvas((ctx) => fillNoisy(ctx, '#99281d', 10, 133));
    tiles[TILE.TNT_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#c43628', 8, 1440);
      ctx.fillStyle = '#8f2217';
      for (let x = 0; x < 32; x += 8) ctx.fillRect(x, 0, 1, 32);
      ctx.fillStyle = '#f2f0ea';
      ctx.fillRect(0, 10, 32, 12);
      drawTinyText(ctx, 'TNT', 5, 11, '#181818', 2);
    });

    // 46..55: Break crack stages (32x32 branching fractures)
    for (let stage = 0; stage < 10; stage++) {
      tiles[TILE.CRACK_0 + stage] = makeTileCanvas((ctx) => {
        const rand = mulberry32(900 + stage * 37);
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        const rays = 4 + stage * 2;
        for (let r = 0; r < rays; r++) {
          let x = 15 + ((rand() * 5) | 0) - 2;
          let y = 15 + ((rand() * 5) | 0) - 2;
          const steps = 4 + Math.floor(stage * 1.8);
          const dx = rand() * 2 - 1;
          const dy = rand() * 2 - 1;
          for (let s = 0; s < steps; s++) {
            const ix = Math.max(0, Math.min(31, Math.round(x)));
            const iy = Math.max(0, Math.min(31, Math.round(y)));
            ctx.fillRect(ix, iy, 1, 1);
            x += dx + (rand() - 0.5) * 1.1;
            y += dy + (rand() - 0.5) * 1.1;
          }
        }
      });
    }

    // =========================================================================
    // 32x32 HD LIMINAL & HORROR ARCHITECTURAL TEXTURES
    // =========================================================================

    // 56: WALLPAPER (32x32 Classic Backrooms Level-0 Ornate Damask Mono-Yellow Wallpaper + Baseboard)
    tiles[TILE.WALLPAPER] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#cfc274', 7, 256);
      // Subtle vertical wallpaper roll seams & pinstripes
      ctx.fillStyle = '#c1b262';
      for (let x = 0; x < 32; x += 8) ctx.fillRect(x, 0, 1, 29);
      // Fine Victorian damask diamond/fleur motif every 8x8
      ctx.fillStyle = '#b1a14f';
      for (let gy = 0; gy < 28; gy += 8) {
        for (let gx = 0; gx < 32; gx += 8) {
          const cx = gx + ((gy & 8) ? 4 : 0);
          if (cx >= 1 && cx <= 30) {
            ctx.fillRect(cx, gy + 1, 1, 5);
            ctx.fillRect(cx - 1, gy + 2, 3, 3);
            ctx.fillRect(cx - 2, gy + 3, 5, 1);
          }
        }
      }
      // Molded wooden baseboard with damp shadow line
      ctx.fillStyle = '#756635';
      ctx.fillRect(0, 28, 32, 1);
      ctx.fillStyle = '#8f7e45';
      ctx.fillRect(0, 29, 32, 3);
    });

    // 57: DAMP_CARPET (32x32 Woven Berber loop-pile carpet with soggy water-stain patches)
    tiles[TILE.DAMP_CARPET] = makeTileCanvas((ctx) => {
      const rand = mulberry32(257);
      const base = hexToRgb('#9d8e56');
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const weave = ((x + (y & 1)) % 2 === 0 ? 6 : -6);
          const stain = Math.sin(x * 0.22) * Math.cos(y * 0.25) * 9;
          ctx.fillStyle = varyColor(base, weave + stain + (rand() * 2 - 1) * 7);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 58: CEILING_TILE (32x32 Pin-perforated acoustic drop-ceiling board + beveled aluminum T-grid)
    tiles[TILE.CEILING_TILE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#dbd6c1', 6, 258, (c, x, y, r) => {
        if (r() < 0.09 && x > 1 && x < 30 && y > 1 && y < 30) {
          c.fillStyle = '#9c9783';
          c.fillRect(x, y, 1, 1);
        }
      });
      // Aluminum T-bar frame
      ctx.fillStyle = '#858172';
      ctx.fillRect(0, 0, 32, 1); ctx.fillRect(0, 0, 1, 32);
      ctx.fillRect(0, 31, 32, 1); ctx.fillRect(31, 0, 1, 32);
      ctx.fillStyle = '#efece0';
      ctx.fillRect(1, 1, 30, 1); ctx.fillRect(1, 1, 1, 30);
    });

    // 59: FLUORESCENT (32x32 Prismatic acrylic office troffer showing twin glowing T8 tubes inside!)
    tiles[TILE.FLUORESCENT] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#8b8878';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#b7b3a0';
      ctx.fillRect(1, 1, 30, 30);
      // Diffuser bed
      ctx.fillStyle = '#f2eed0';
      ctx.fillRect(3, 3, 26, 26);
      // Twin bright T8 fluorescent tubes glowing behind diffuser
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 7, 24, 6);
      ctx.fillRect(4, 19, 24, 6);
      // Fine prismatic parabolic louver ribs
      ctx.fillStyle = 'rgba(185, 180, 148, 0.55)';
      for (let x = 6; x < 28; x += 4) ctx.fillRect(x, 3, 1, 26);
      ctx.fillRect(3, 15, 26, 2);
    });

    // 60: POOL_TILE (32x32 Crisp 8x8 mosaic glazed ceramic mini-tiles — 64 glossy tiles per block!)
    tiles[TILE.POOL_TILE] = makeTileCanvas((ctx) => {
      const rand = mulberry32(260);
      ctx.fillStyle = '#9ec3ca';
      ctx.fillRect(0, 0, 32, 32);
      for (let ty = 0; ty < 8; ty++) {
        for (let tx = 0; tx < 8; tx++) {
          const x0 = tx * 4 + 1;
          const y0 = ty * 4 + 1;
          const tint = (rand() * 12 - 6);
          ctx.fillStyle = varyColor([236, 247, 249], tint);
          ctx.fillRect(x0, y0, 3, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x0, y0, 1, 1);
        }
      }
    });

    // 61: SKYLIGHT (32x32 Architectural coffered cyan-white daylight diffuser)
    tiles[TILE.SKYLIGHT] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#96bac2';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#ddf7fc';
      ctx.fillRect(2, 2, 28, 28);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 5, 22, 22);
      ctx.fillStyle = '#bde6ee';
      ctx.fillRect(15, 2, 2, 28);
      ctx.fillRect(2, 15, 28, 2);
    });

    // 62: CONCRETE (32x32 Board-formed brutalist poured concrete with tie-rod holes & micro-fissures)
    tiles[TILE.CONCRETE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#888c91', 10, 262);
      ctx.fillStyle = '#6c7075';
      ctx.fillRect(0, 15, 32, 1);
      ctx.fillRect(0, 31, 32, 1);
      ctx.fillRect(31, 0, 1, 32);
      ctx.fillStyle = '#9ea3a8';
      ctx.fillRect(0, 0, 32, 1);
      ctx.fillRect(0, 16, 32, 1);
      // Formwork tie holes with recessed shadow
      for (const [hx, hy] of [[6, 7], [25, 7], [6, 23], [25, 23]]) {
        ctx.fillStyle = '#4c4f54';
        ctx.fillRect(hx, hy, 2, 2);
        ctx.fillStyle = '#a4a8ad';
        ctx.fillRect(hx, hy + 2, 2, 1);
      }
    });

    // 63: HAZARD_STRIPE (32x32 Scuffed industrial yellow/black safety warning chevrons)
    tiles[TILE.HAZARD_STRIPE] = makeTileCanvas((ctx) => {
      const rand = mulberry32(263);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const band = ((x + y) >> 3) & 1;
          const wear = (rand() * 16 - 8);
          ctx.fillStyle = band === 0 ? varyColor([224, 182, 32], wear) : varyColor([34, 35, 38], wear);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(0, 30, 32, 2);
    });

    // 64: ASPHALT (32x32 Coarse aggregate dark road tarmac)
    tiles[TILE.ASPHALT] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#35383d', 12, 264, (c, x, y, r) => {
        if (r() > 0.94) {
          c.fillStyle = '#5c6068';
          c.fillRect(x, y, 1, 1);
        } else if (r() < 0.04) {
          c.fillStyle = '#1f2124';
          c.fillRect(x, y, 2, 1);
        }
      });
    });

    // 65: HOTEL_CARPET (32x32 Iconic Overlook geometric hexagonal crimson/gold/burgundy carpet!)
    tiles[TILE.HOTEL_CARPET] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#631923', 8, 265);
      for (let gy = 0; gy < 32; gy += 16) {
        for (let gx = 0; gx < 32; gx += 16) {
          const ox = gx + ((gy === 16) ? 8 : 0);
          const cx = ox % 32;
          // Outer gold/orange hexagon ring
          ctx.fillStyle = '#c88732';
          ctx.fillRect((cx + 4) % 32, gy + 2, 8, 12);
          ctx.fillRect((cx + 2) % 32, gy + 4, 12, 8);
          // Inner dark brown border
          ctx.fillStyle = '#381216';
          ctx.fillRect((cx + 5) % 32, gy + 4, 6, 8);
          // Crimson core
          ctx.fillStyle = '#b0282e';
          ctx.fillRect((cx + 6) % 32, gy + 5, 4, 6);
        }
      }
    });

    // 66: HOTEL_WALL (32x32 Ornate gold-striped wallpaper + raised mahogany wainscoting panels)
    tiles[TILE.HOTEL_WALL] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#8c7456', 6, 266);
      ctx.fillStyle = '#735c40';
      for (let x = 0; x < 32; x += 4) ctx.fillRect(x, 0, 1, 19);
      ctx.fillStyle = '#a88f68';
      for (let x = 2; x < 32; x += 8) ctx.fillRect(x, 2, 1, 15);
      // Chair rail & mahogany wainscoting
      ctx.fillStyle = '#2d180f';
      ctx.fillRect(0, 19, 32, 2);
      ctx.fillStyle = '#4a2b1d';
      ctx.fillRect(0, 21, 32, 11);
      for (const px of [3, 18]) {
        ctx.strokeStyle = '#29150d';
        ctx.strokeRect(px + 0.5, 23.5, 11, 6);
        ctx.fillStyle = '#5e3827';
        ctx.fillRect(px + 2, 25, 8, 3);
      }
    });

    // 67: MALL_TILE (32x32 Polished 90s speckled terrazzo checkerboard)
    tiles[TILE.MALL_TILE] = makeTileCanvas((ctx) => {
      const rand = mulberry32(267);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const chk = ((x >> 4) + (y >> 4)) & 1;
          const base = chk === 0 ? [236, 229, 215] : [162, 208, 203];
          ctx.fillStyle = varyColor(base, (rand() * 12 - 6));
          ctx.fillRect(x, y, 1, 1);
          if (rand() > 0.94) {
            ctx.fillStyle = chk === 0 ? '#b5a995' : '#7aa8a2';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, 0, 32, 1); ctx.fillRect(0, 16, 32, 1);
      ctx.fillRect(0, 0, 1, 32); ctx.fillRect(16, 0, 1, 32);
    });

    // 68: SUBWAY_TILE (32x32 Beveled glossy ceramic subway bricks)
    tiles[TILE.SUBWAY_TILE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#dfe6e4', 5, 268);
      for (let row = 0; row < 4; row++) {
        const y0 = row * 8;
        const off = (row & 1) ? 8 : 0;
        ctx.fillStyle = '#8d9997';
        ctx.fillRect(0, y0, 32, 1);
        ctx.fillRect(off, y0 + 1, 1, 7);
        ctx.fillRect((off + 16) % 32, y0 + 1, 1, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect((off + 2) % 32, y0 + 2, 11, 1);
        ctx.fillRect((off + 18) % 32, y0 + 2, 11, 1);
      }
    });

    // 69: CHECKER_TILE (32x32 High-contrast veined marble checkerboard)
    tiles[TILE.CHECKER_TILE] = makeTileCanvas((ctx) => {
      const rand = mulberry32(269);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const chk = ((x >> 4) + (y >> 4)) & 1;
          const base = chk === 0 ? [242, 242, 247] : [22, 22, 32];
          ctx.fillStyle = varyColor(base, (rand() * 8 - 4));
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 70..71: NEON_CYAN & NEON_PINK
    tiles[TILE.NEON_CYAN] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#0c5261';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#25dce8';
      ctx.fillRect(3, 3, 26, 26);
      ctx.fillStyle = '#d4ffff';
      ctx.fillRect(7, 7, 18, 18);
    });
    tiles[TILE.NEON_PINK] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#631349';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#ff42c0';
      ctx.fillRect(3, 3, 26, 26);
      ctx.fillStyle = '#ffdbf6';
      ctx.fillRect(7, 7, 18, 18);
    });

    // 72: PLASTER_WHITE
    tiles[TILE.PLASTER_WHITE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#ebe9df', 6, 272);
      ctx.fillStyle = '#cfccc0';
      ctx.fillRect(0, 30, 32, 2);
    });

    // 73: STAINED_WALLPAPER (32x32 Torn water-damaged wallpaper with creeping black mold & exposed wood lath!)
    tiles[TILE.STAINED_WALLPAPER] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.WALLPAPER], 0, 0);
      const rand = mulberry32(273);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const stain = (y / 32) * 0.55 + (1 - y / 32) * (x > 16 ? 0.25 : 0) + rand() * 0.48;
          if (stain > 0.72) {
            ctx.fillStyle = stain > 0.90 ? '#2b2516' : '#695c32';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      // Torn hole exposing dark plaster & horizontal wooden lath slats
      ctx.fillStyle = '#474239';
      ctx.fillRect(16, 7, 10, 9);
      ctx.fillStyle = '#735838';
      ctx.fillRect(17, 8, 8, 2);
      ctx.fillRect(17, 12, 8, 2);
    });

    // 74: CRACKED_POOL_TILE (32x32 Missing mosaic tiles, jagged dark cracks & creeping black/green mildew)
    tiles[TILE.CRACKED_POOL_TILE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.POOL_TILE], 0, 0);
      // Chipped missing mosaic squares
      ctx.fillStyle = '#3a4240';
      ctx.fillRect(9, 5, 3, 3);
      ctx.fillRect(13, 9, 3, 3);
      ctx.fillRect(21, 17, 3, 3);
      // Jagged fracture line
      ctx.fillStyle = '#242e2b';
      for (let i = 0; i < 14; i++) {
        ctx.fillRect(7 + i, 4 + Math.floor(i * 1.2), 1, 2);
      }
      // Mold & algae seepage at base
      const rand = mulberry32(274);
      for (let y = 18; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          if (rand() < (y - 16) / 20) {
            ctx.fillStyle = rand() < 0.4 ? 'rgba(28, 52, 38, 0.72)' : 'rgba(54, 92, 68, 0.55)';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    });

    // 75: VENT_DUCT (32x32 Brushed galvanized HVAC louver grille with bolts)
    tiles[TILE.VENT_DUCT] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#8d959c', 8, 275);
      ctx.strokeStyle = '#52585e';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 30, 30);
      ctx.fillStyle = '#d4dce3';
      for (const [rx, ry] of [[3, 3], [27, 3], [3, 27], [27, 27]]) ctx.fillRect(rx, ry, 2, 2);
      for (let y = 6; y <= 24; y += 3) {
        ctx.fillStyle = '#282c30';
        ctx.fillRect(5, y, 22, 1);
        ctx.fillStyle = '#b4bcc4';
        ctx.fillRect(5, y + 1, 22, 1);
      }
    });

    // 76: IRON_GRATE (32x32 Fine industrial diamond-mesh see-through walkway grate!)
    tiles[TILE.IRON_GRATE] = makeTileCanvas((ctx) => {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const border = x <= 1 || x >= 30 || y <= 1 || y >= 30;
          const mainBar = (x % 8 === 0) || (y % 8 === 0);
          const subMesh = ((x + y) % 4 === 0) && ((x - y + 32) % 4 === 0);
          if (border || mainBar || subMesh) {
            ctx.fillStyle = border ? '#34383c' : mainBar ? '#52585e' : '#40454a';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    });

    // 77: EXIT_SIGN (32x32 High-detail illuminated red "EXIT" emergency sign face)
    tiles[TILE.EXIT_SIGN] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#2a2d30';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#e4e7eb';
      ctx.fillRect(1, 3, 30, 26);
      ctx.fillStyle = '#cf1924';
      ctx.fillRect(3, 5, 26, 22);
      // Crisp 2x scale "EXIT" typography!
      drawTinyText(ctx, 'EXIT', 2, 11, '#ffffff', 2);
    });

    // 78: VENDING_FRONT (32x32 Retro illuminated vending machine with individual drink cans & LED display!)
    tiles[TILE.VENDING_FRONT] = makeTileCanvas((ctx) => {
      ctx.fillStyle = '#181e29';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#2a3344';
      ctx.fillRect(1, 1, 30, 30);
      // Backlit display glass
      ctx.fillStyle = '#d9f7ff';
      ctx.fillRect(3, 3, 19, 21);
      const canCols = ['#e63946', '#2a9d8f', '#f4a261', '#3a86ff', '#e9c46a', '#8338ec'];
      for (let row = 0; row < 4; row++) {
        const sy = 7 + row * 5;
        ctx.fillStyle = '#525e6b';
        ctx.fillRect(3, sy, 19, 1);
        for (let col = 0; col < 5; col++) {
          ctx.fillStyle = canCols[(row * 5 + col) % canCols.length];
          ctx.fillRect(4 + col * 3 + (col > 2 ? 1 : 0), sy - 3, 2, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(4 + col * 3 + (col > 2 ? 1 : 0), sy - 2, 1, 1);
        }
      }
      // Control panel & LED price display
      ctx.fillStyle = '#11151d';
      ctx.fillRect(24, 3, 5, 21);
      ctx.fillStyle = '#38ff9c';
      ctx.fillRect(25, 5, 3, 2);
      ctx.fillStyle = '#ff4d5a';
      ctx.fillRect(25, 9, 2, 1);
      ctx.fillStyle = '#9aa5b1';
      for (let ky = 12; ky <= 18; ky += 2) ctx.fillRect(25, ky, 3, 1);
      // Pickup flap
      ctx.fillStyle = '#0a0d12';
      ctx.fillRect(4, 26, 18, 4);
    });

    // 79: RUSTED_METAL (32x32 Corroded steel bulkhead with rivets & rust streaks)
    tiles[TILE.RUSTED_METAL] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#54585c', 10, 279, (c, x, y, r) => {
        if (r() < 0.25) {
          c.fillStyle = r() < 0.5 ? '#7c4322' : '#592f18';
          c.fillRect(x, y, 1, 2);
        }
      });
      ctx.fillStyle = '#303336';
      ctx.fillRect(0, 0, 32, 1); ctx.fillRect(0, 16, 32, 1);
      ctx.fillRect(15, 0, 1, 32);
      ctx.fillStyle = '#7e848a';
      for (let x = 3; x < 32; x += 6) {
        ctx.fillRect(x, 2, 1, 1);
        ctx.fillRect(x, 18, 1, 1);
      }
    });

    // 80: DARK_MARBLE (32x32 Polished obsidian marble with fine gold & white mineral veins)
    tiles[TILE.DARK_MARBLE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#202228', 6, 280);
      ctx.fillStyle = '#484d59';
      for (let i = 0; i < 20; i++) {
        ctx.fillRect((3 + i) % 32, 4 + Math.floor(i * 0.6), 2, 1);
        ctx.fillRect((14 + i) % 32, 19 + Math.floor(i * 0.5), 2, 1);
      }
      ctx.fillStyle = '#a89468';
      for (let i = 0; i < 9; i++) {
        ctx.fillRect((7 + i) % 32, 6 + Math.floor(i * 0.6), 1, 1);
      }
      ctx.strokeStyle = '#131418';
      ctx.strokeRect(0.5, 0.5, 31, 31);
    });

    // 81: TERRACOTTA_TILE (32x32 Running-bond quarry terracotta pavers)
    tiles[TILE.TERRACOTTA_TILE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#a65438', 10, 281);
      ctx.fillStyle = '#693220';
      for (let y = 0; y < 32; y += 8) {
        ctx.fillRect(0, y, 32, 1);
        const off = ((y >> 3) & 1) ? 8 : 0;
        ctx.fillRect(off, y, 1, 8);
        ctx.fillRect(off + 16, y, 1, 8);
      }
    });

    // 82: MOSSY_COBBLE
    tiles[TILE.MOSSY_COBBLE] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.COBBLESTONE], 0, 0);
      const rand = mulberry32(282);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          if (rand() < 0.28) {
            ctx.fillStyle = rand() < 0.5 ? '#3b6929' : '#558a3b';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    });

    // =========================================================================
    // 83..95: NEW SUB-VOXEL & HORROR PROP TEXTURES (32x32)
    // =========================================================================

    // 83: PIPE_METAL (Cylindrical shaded galvanized steel conduit with rust joints)
    tiles[TILE.PIPE_METAL] = makeTileCanvas((ctx) => {
      const rand = mulberry32(283);
      for (let y = 0; y < 32; y++) {
        const cyl = Math.cos(((y - 15.5) / 16) * Math.PI * 0.8) * 32;
        for (let x = 0; x < 32; x++) {
          const rust = rand() < 0.08 ? -22 : 0;
          ctx.fillStyle = varyColor([118, 126, 134], cyl + rust + (rand() * 8 - 4));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(15, 0, 2, 32);
    });

    // 84: BULB_GLOW (Warm glowing tungsten filament bulb)
    tiles[TILE.BULB_GLOW] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#ffefc2', 8, 284);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, 8, 16, 16);
      ctx.fillStyle = '#ffb732';
      ctx.strokeStyle = '#ff9e1b';
      ctx.strokeRect(1.5, 1.5, 29, 29);
    });

    // 85: EMERGENCY_RED (Crimson Fresnel-ribbed alarm beacon lens)
    tiles[TILE.EMERGENCY_RED] = makeTileCanvas((ctx) => {
      for (let y = 0; y < 32; y++) {
        const rib = (y % 4 === 0) ? -35 : (y % 4 === 2) ? 35 : 0;
        ctx.fillStyle = varyColor([225, 26, 34], rib);
        ctx.fillRect(0, y, 32, 1);
      }
      ctx.fillStyle = '#ff9ea4';
      ctx.fillRect(10, 6, 12, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(13, 10, 6, 12);
    });

    // 86: CRT_SCREEN (Eerie 1990s phosphor surveillance CRT screen with static & unblinking watching eye!)
    tiles[TILE.CRT_SCREEN] = makeTileCanvas((ctx) => {
      // Bezel frame
      ctx.fillStyle = '#2d302c';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#141a1d';
      ctx.fillRect(3, 3, 26, 23);
      // Phosphor cyan-green scanline static
      const rand = mulberry32(286);
      for (let y = 4; y < 25; y++) {
        const scan = (y & 1) ? 0.68 : 1.0;
        for (let x = 4; x < 28; x++) {
          const n = (65 + rand() * 95) * scan;
          ctx.fillStyle = `rgb(${Math.round(n * 0.55)},${Math.round(n * 1.05)},${Math.round(n * 1.12)})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Uncanny dark watching eye silhouette inside the surveillance feed!
      ctx.fillStyle = '#e8ffff';
      ctx.fillRect(11, 12, 10, 5);
      ctx.fillRect(13, 11, 6, 7);
      ctx.fillStyle = '#080c0e';
      ctx.fillRect(14, 12, 4, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(15, 13, 1, 1);
      // OSD "CAM04" label + green power LED on bezel
      drawTinyText(ctx, 'CAM04', 5, 5, '#b8fff0', 1);
      ctx.fillStyle = '#38ff7a';
      ctx.fillRect(26, 28, 2, 2);
    });

    // 87: CRT_CASING (Retro computer/monitor housing plastic with cooling vents)
    tiles[TILE.CRT_CASING] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#454844', 6, 287);
      ctx.fillStyle = '#262825';
      for (let y = 6; y <= 22; y += 3) {
        ctx.fillRect(6, y, 20, 1);
      }
      ctx.strokeStyle = '#323531';
      ctx.strokeRect(0.5, 0.5, 31, 31);
    });

    // 88: DESK_WOOD (Fine dark walnut executive furniture veneer)
    tiles[TILE.DESK_WOOD] = makeTileCanvas((ctx) => {
      const rand = mulberry32(288);
      const base = hexToRgb('#6b472b');
      for (let y = 0; y < 32; y++) {
        const grain = Math.sin(y * 0.75) * 9;
        for (let x = 0; x < 32; x++) {
          ctx.fillStyle = varyColor(base, grain + (rand() * 8 - 4));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.strokeStyle = '#4a2f1b';
      ctx.strokeRect(0.5, 0.5, 31, 31);
    });

    // 89..90: LOCKER_FRONT & LOCKER_SIDE (Industrial steel locker doors with louvers & handle)
    tiles[TILE.LOCKER_SIDE] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#515c63', 6, 290);
      ctx.strokeStyle = '#343c42';
      ctx.strokeRect(0.5, 0.5, 31, 31);
    });
    tiles[TILE.LOCKER_FRONT] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.LOCKER_SIDE], 0, 0);
      // Twin vertical locker doors
      for (const lx of [2, 17]) {
        ctx.strokeStyle = '#2b3238';
        ctx.strokeRect(lx + 0.5, 2.5, 12, 27);
        // Number tag
        ctx.fillStyle = '#cfd8de';
        ctx.fillRect(lx + 4, 4, 4, 2);
        // Louver vents top & bottom
        ctx.fillStyle = '#22282d';
        for (let vy = 8; vy <= 13; vy += 2) ctx.fillRect(lx + 3, vy, 7, 1);
        for (let vy = 22; vy <= 26; vy += 2) ctx.fillRect(lx + 3, vy, 7, 1);
        // Recessed chrome latch
        ctx.fillStyle = '#adb8c2';
        ctx.fillRect(lx + 9, 15, 2, 4);
      }
    });

    // 91 & 95: BLOOD_FLOOR & RED_CARPET_STAIN (Horror dried crimson crime-scene splatter & drag streaks!)
    tiles[TILE.BLOOD_FLOOR] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.CONCRETE], 0, 0);
      const rand = mulberry32(291);
      // Irregular dark coagulated crimson pool & drag marks
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const d = Math.hypot((x - 15) * 0.9, (y - 16) * 1.1) + Math.sin(x * 0.5 + y * 0.3) * 3.5;
          if (d < 10.5 + rand() * 3.5) {
            ctx.fillStyle = d < 6.5 ? '#3d080a' : '#6b1114';
            ctx.fillRect(x, y, 1, 1);
          } else if (rand() < 0.035) {
            ctx.fillStyle = '#590d10';
            ctx.fillRect(x, y, 2, 1);
          }
        }
      }
    });
    tiles[TILE.RED_CARPET_STAIN] = makeTileCanvas((ctx) => {
      ctx.drawImage(tiles[TILE.CONCRETE], 0, 0);
      ctx.fillStyle = 'rgba(78, 12, 14, 0.75)';
      ctx.fillRect(0, 0, 32, 6);
      ctx.fillRect(8, 6, 3, 9);
      ctx.fillRect(21, 6, 2, 12);
    });

    // 92: HOSPITAL_WALL (Sterile institutional asylum wall: cracked upper plaster + seafoam-green lower tiles)
    tiles[TILE.HOSPITAL_WALL] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#e2e5dc', 6, 292);
      // Hairline plaster crack
      ctx.fillStyle = '#9aa095';
      for (let i = 0; i < 9; i++) ctx.fillRect(19 + (i >> 1), 3 + i, 1, 1);
      // Rubber bumper guard rail
      ctx.fillStyle = '#3c4a45';
      ctx.fillRect(0, 14, 32, 2);
      // Pale institutional green ceramic tile wainscot (y=16..31)
      fillNoisy(ctx, '#8eb5a5', 5, 2921);
      // Redraw upper plaster above rail
      const rand = mulberry32(2922);
      const topRgb = hexToRgb('#e2e5dc');
      for (let y = 0; y < 14; y++) {
        for (let x = 0; x < 32; x++) {
          ctx.fillStyle = varyColor(topRgb, (rand() * 2 - 1) * 6);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#3c4a45';
      ctx.fillRect(0, 14, 32, 2);
      ctx.fillStyle = '#688c7e';
      for (let y = 16; y < 32; y += 4) ctx.fillRect(0, y, 32, 1);
      for (let x = 0; x < 32; x += 4) ctx.fillRect(x, 16, 1, 16);
      // Rust/grime drip at bottom
      ctx.fillStyle = 'rgba(72, 54, 38, 0.45)';
      ctx.fillRect(0, 29, 32, 3);
    });

    // 93: IRON_BAR_TEX (Corroded wrought-iron prison/asylum bars)
    tiles[TILE.IRON_BAR_TEX] = makeTileCanvas((ctx) => {
      fillNoisy(ctx, '#383b3e', 9, 293, (c, x, y, r) => {
        if (r() < 0.22) {
          c.fillStyle = '#5e3219';
          c.fillRect(x, y, 1, 2);
        }
      });
    });

    // 94: CAUTION_WOOD (Weathered timber sawhorse legs)
    tiles[TILE.CAUTION_WOOD] = makeTileCanvas((ctx) => {
      drawPlanks(ctx, '#9c7c4c', '#5e4728', '#b89662', 294);
    });

    return tiles;
  }

  // Upload all 32x32 tiles into a single WebGL2 TEXTURE_2D_ARRAY (zero atlas bleeding!)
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

  // Generate crisp 48x48 isometric block icons & pixel item/tool icons for Hotbar / Inventory UI
  function generateIcons(tiles) {
    const icons = {};

    function renderIsometricBlock(def) {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      if (def.cross || def.torch || def.id === BLOCK.HANGING_BULB || def.id === BLOCK.EMERGENCY_LIGHT || def.id === BLOCK.EXIT_SIGN) {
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
          ctx.fillStyle = '#5c3c1e';
          ctx.fillRect(4, 9, 5, 1);
          ctx.fillRect(6, 11, 1, 3);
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
