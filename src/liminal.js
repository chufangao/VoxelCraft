'use strict';

(function (VC) {
  const { BLOCK, CHUNK_SIZE } = VC;
  const { hash2D, hash3D, clamp } = VC.math;

  const LIMINAL_KEYS = [
    'backrooms',
    'poolrooms',
    'endless_mall',
    'infinite_hotel',
    'parking_garage',
    'suburbia',
    'metro_station',
    'checker_void',
    'infinite_library',
    'brutalist_monolith',
  ];

  const REALMS = {
    overworld: {
      id: 'overworld',
      name: 'Regular Overworld (Minecraft)',
      shortName: 'Overworld',
      category: 'regular',
      audioMode: 'overworld',
      allowMobs: true,
      clouds: true,
      atmosphere: null,
      spawnY: null,
    },
    backrooms: {
      id: 'backrooms',
      name: 'Level 0 — The Backrooms',
      shortName: 'The Backrooms',
      category: 'liminal',
      audioMode: 'hum',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.14,
        ambientMin: 0.032,
        horrorGrade: 0.88,
        gradeTint: [1.04, 1.0, 0.78],
        zenith: [0.06, 0.06, 0.03],
        horizon: [0.11, 0.10, 0.05],
        fogColor: [0.08, 0.075, 0.04],
        fogStart: 4,
        fogEnd: 24,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 33.2,
    },
    poolrooms: {
      id: 'poolrooms',
      name: 'Level 37 — The Poolrooms',
      shortName: 'The Poolrooms',
      category: 'liminal',
      audioMode: 'echo',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.28,
        ambientMin: 0.045,
        horrorGrade: 0.80,
        gradeTint: [0.80, 1.02, 1.04],
        zenith: [0.06, 0.14, 0.17],
        horizon: [0.10, 0.20, 0.22],
        fogColor: [0.08, 0.16, 0.18],
        fogStart: 5,
        fogEnd: 30,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 33.2,
    },
    endless_mall: {
      id: 'endless_mall',
      name: 'The Dead Mall',
      shortName: 'Dead Mall',
      category: 'liminal',
      audioMode: 'echo',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.15,
        ambientMin: 0.034,
        horrorGrade: 0.88,
        gradeTint: [0.90, 0.88, 1.05],
        zenith: [0.04, 0.04, 0.08],
        horizon: [0.09, 0.07, 0.12],
        fogColor: [0.06, 0.055, 0.09],
        fogStart: 5,
        fogEnd: 28,
        starVis: 0.4,
        sunsetGlow: 0,
      },
      spawnY: 33.2,
    },
    infinite_hotel: {
      id: 'infinite_hotel',
      name: 'Level 5 — The Endless Hotel',
      shortName: 'Endless Hotel',
      category: 'liminal',
      audioMode: 'dream',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.07,
        ambientMin: 0.024,
        horrorGrade: 0.94,
        gradeTint: [1.08, 0.86, 0.74],
        zenith: [0.02, 0.01, 0.01],
        horizon: [0.05, 0.03, 0.02],
        fogColor: [0.04, 0.025, 0.02],
        fogStart: 3,
        fogEnd: 22,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 33.2,
    },
    parking_garage: {
      id: 'parking_garage',
      name: 'Level 1 — Endless Parking Deck',
      shortName: 'Parking Deck',
      category: 'liminal',
      audioMode: 'hum',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.07,
        ambientMin: 0.024,
        horrorGrade: 0.96,
        gradeTint: [0.84, 0.92, 0.98],
        zenith: [0.02, 0.025, 0.03],
        horizon: [0.05, 0.055, 0.065],
        fogColor: [0.04, 0.045, 0.055],
        fogStart: 3,
        fogEnd: 23,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 33.2,
    },
    suburbia: {
      id: 'suburbia',
      name: 'Level 94 — Dreamcore Suburbia',
      shortName: 'Dream Suburbia',
      category: 'liminal',
      audioMode: 'dream',
      allowMobs: false,
      clouds: true,
      atmosphere: {
        sunBright: 0.34,
        ambientMin: 0.06,
        horrorGrade: 0.72,
        gradeTint: [0.86, 0.94, 1.0],
        zenith: [0.10, 0.16, 0.24],
        horizon: [0.22, 0.28, 0.34],
        fogColor: [0.20, 0.26, 0.31],
        fogStart: 8,
        fogEnd: 38,
        starVis: 0.25,
        sunsetGlow: 0,
      },
      spawnY: null,
    },
    metro_station: {
      id: 'metro_station',
      name: 'The Ghost Subway',
      shortName: 'Ghost Subway',
      category: 'liminal',
      audioMode: 'hum',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.09,
        ambientMin: 0.026,
        horrorGrade: 0.94,
        gradeTint: [0.82, 1.04, 0.92],
        zenith: [0.02, 0.04, 0.04],
        horizon: [0.05, 0.08, 0.07],
        fogColor: [0.04, 0.065, 0.06],
        fogStart: 4,
        fogEnd: 25,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 34.2,
    },
    checker_void: {
      id: 'checker_void',
      name: 'The Checkerboard Void',
      shortName: 'Checker Void',
      category: 'liminal',
      audioMode: 'dream',
      allowMobs: false,
      clouds: true,
      atmosphere: {
        sunBright: 0.24,
        ambientMin: 0.042,
        horrorGrade: 0.78,
        gradeTint: [1.02, 0.84, 1.08],
        zenith: [0.04, 0.02, 0.10],
        horizon: [0.18, 0.07, 0.20],
        fogColor: [0.14, 0.06, 0.16],
        fogStart: 7,
        fogEnd: 38,
        starVis: 0.95,
        sunsetGlow: 0.2,
      },
      spawnY: 33.2,
    },
    infinite_library: {
      id: 'infinite_library',
      name: 'The Endless Archive',
      shortName: 'Endless Archive',
      category: 'liminal',
      audioMode: 'dream',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.07,
        ambientMin: 0.024,
        horrorGrade: 0.92,
        gradeTint: [1.08, 0.90, 0.74],
        zenith: [0.03, 0.02, 0.015],
        horizon: [0.06, 0.04, 0.025],
        fogColor: [0.05, 0.035, 0.02],
        fogStart: 3,
        fogEnd: 24,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 33.2,
    },
    brutalist_monolith: {
      id: 'brutalist_monolith',
      name: 'Brutalist Megastructure',
      shortName: 'Megastructure',
      category: 'liminal',
      audioMode: 'echo',
      allowMobs: false,
      clouds: false,
      atmosphere: {
        sunBright: 0.18,
        ambientMin: 0.035,
        horrorGrade: 0.96,
        gradeTint: [0.84, 0.88, 0.94],
        zenith: [0.08, 0.09, 0.11],
        horizon: [0.16, 0.17, 0.19],
        fogColor: [0.14, 0.15, 0.17],
        fogStart: 5,
        fogEnd: 32,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 45.2,
    },
  };

  function pickRealmFromSeed(seed, choice = 'auto') {
    if (choice && choice !== 'auto' && REALMS[choice]) {
      return choice;
    }
    const r = hash2D(seed | 0, 1337, 7919);
    if (r < 0.5) return 'overworld';
    const idx = Math.floor(((r - 0.5) * 2) * LIMINAL_KEYS.length) % LIMINAL_KEYS.length;
    return LIMINAL_KEYS[idx];
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  // =========================================================================
  // 1. LEVEL 0 — THE BACKROOMS
  //    4 Organic Macro Districts:
  //      - Irregular BSP Office Labyrinth (jittered room sizes, desks, vents, EXIT signs)
  //      - Vaulted Double-Height Pillar Hall (hanging HVAC ductwork, tall columns)
  //      - The Pitfalls Chamber (narrow balance beams over a deep dark shaft)
  //      - Level 0.2 Utility / Pipe Breach (steel grates over flooded trenches, rusted bulkheads)
  // =========================================================================
  function genBackrooms(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const MACRO = 16;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const mx = Math.floor(wx / MACRO);
        const mz = Math.floor(wz / MACRO);
        const rx = mod(wx, MACRO);
        const rz = mod(wz, MACRO);

        const distSpawn = Math.hypot(wx - 1.5, wz - 1.5);
        const zNoise = world.contNoise.fbm2(wx * 0.018, wz * 0.018, 2);
        const mNoise = world.moistNoise.fbm2(wx * 0.022, wz * 0.022, 2);

        // Determine macro architectural district (keep immediate spawn a rich asymmetric office junction)
        let zone = 'office';
        if (distSpawn > 13) {
          if (zNoise > 0.20) zone = 'pillars';
          else if (zNoise < -0.22) zone = 'utility';
          else if (mNoise > 0.25 && (Math.abs(mx) + Math.abs(mz)) > 1) zone = 'pitfalls';
        }

        const ceilY = zone === 'pillars' ? 42 : 37;
        const wallMat = (mNoise < -0.14 || hash3D(wx, 33, wz, seed ^ 19) < 0.14)
          ? BLOCK.STAINED_WALLPAPER
          : BLOCK.WALLPAPER;

        // Subfloor & floor
        chunk.setBlock(lx, 22, lz, BLOCK.BEDROCK);
        if (zone === 'pitfalls' && rx >= 3 && rx <= 12 && rz >= 3 && rz <= 12) {
          // Deep ominous Pitfalls shaft (y=23..31) with narrow 1-block grid balance beams at y=32!
          for (let y = 23; y <= 24; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          if (rx === 7 && rz === 7) chunk.setBlock(lx, 25, lz, BLOCK.EXIT_SIGN); // Eerie red glow deep in the pit!
          const onBeam = (rx === 6 || rx === 10 || rz === 6 || rz === 10);
          if (onBeam) {
            chunk.setBlock(lx, 31, lz, BLOCK.WALLPAPER);
            chunk.setBlock(lx, 32, lz, BLOCK.DAMP_CARPET);
          }
        } else if (zone === 'utility') {
          // Flooded concrete subfloor trench covered by see-through steel floor grates!
          for (let y = 23; y <= 29; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          const inTrench = (rx >= 5 && rx <= 10) || (rz >= 5 && rz <= 10);
          if (inTrench) {
            chunk.setBlock(lx, 30, lz, (rx === 7 && rz === 7) ? BLOCK.SKYLIGHT : BLOCK.CONCRETE);
            chunk.setBlock(lx, 31, lz, BLOCK.WATER);
            chunk.setBlock(lx, 32, lz, BLOCK.IRON_GRATE);
          } else {
            chunk.setBlock(lx, 30, lz, BLOCK.CONCRETE);
            chunk.setBlock(lx, 31, lz, BLOCK.CONCRETE);
            chunk.setBlock(lx, 32, lz, (rx === 4 || rx === 11 || rz === 4 || rz === 11) ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);
          }
        } else {
          for (let y = 23; y <= 30; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 31, lz, BLOCK.CONCRETE);
          // Occasional shallow damp carpet leak puddle
          const isLeak = distSpawn > 6 && mNoise < -0.24 && hash2D(wx, wz, seed ^ 88) < 0.25;
          chunk.setBlock(lx, 32, lz, isLeak ? BLOCK.WATER : BLOCK.DAMP_CARPET);
        }

        // Ceiling, 1x3 linear fluorescent troffers, HVAC vent returns & overhead ductwork
        const trofferX = (rx >= 3 && rx <= 5) || (rx >= 11 && rx <= 13);
        const trofferZ = (rz === 4 || rz === 12);
        const isVent = (rx === 8 && (rz === 3 || rz === 11));
        const sectorLit = (mx === 0 && mz === 0) || hash2D(mx * 2 + (rx >> 3), mz * 2 + (rz >> 3), seed ^ 101) > 0.42;

        if (isVent) {
          chunk.setBlock(lx, ceilY, lz, BLOCK.VENT_DUCT);
        } else if (trofferX && trofferZ && sectorLit) {
          chunk.setBlock(lx, ceilY, lz, BLOCK.FLUORESCENT);
        } else {
          chunk.setBlock(lx, ceilY, lz, zone === 'utility' ? BLOCK.CONCRETE : BLOCK.CEILING_TILE);
        }
        chunk.setBlock(lx, ceilY + 1, lz, BLOCK.CONCRETE);

        // Exposed overhead concrete beams & hanging HVAC duct trunks in Pillar Hall & Utility zones
        if (zone === 'pillars') {
          if (rx % 8 === 0 || rz % 8 === 0) chunk.setBlock(lx, ceilY - 1, lz, BLOCK.CONCRETE);
          if (rx === 4 && rz >= 0) chunk.setBlock(lx, ceilY - 2, lz, BLOCK.VENT_DUCT);
        } else if (zone === 'utility') {
          if (rz === 2 || rx === 13) chunk.setBlock(lx, 36, lz, BLOCK.VENT_DUCT);
        }

        // Clear immediate 3x3 spawn landing at (1.5, 33.2, 1.5)
        if (distSpawn < 2.6) continue;

        // Irregular BSP Subdivision per 16x16 macro block (breaks uniform grid completely!)
        const splitX = 5 + ((hash2D(mx, mz, seed ^ 111) * 7) | 0); // 5..11
        const splitZ = 5 + ((hash2D(mx, mz, seed ^ 112) * 7) | 0); // 5..11
        const doorOuterZ = 2 + ((hash2D(mx, mz, seed ^ 113) * 10) | 0);
        const doorOuterX = 2 + ((hash2D(mx, mz, seed ^ 114) * 10) | 0);
        const doorInnerZ = 1 + ((hash2D(mx, mz, seed ^ 115) * 12) | 0);
        const doorInnerX = 1 + ((hash2D(mx, mz, seed ^ 116) * 12) | 0);

        if (zone === 'pillars') {
          // Staggered off-kilter wallpaper columns & freestanding partition fins
          const px = mod(wx + ((mz & 1) * 3), 6);
          const pz = mod(wz + ((mx & 1) * 2), 6);
          if (px <= 1 && pz <= 1) {
            for (let y = 33; y < ceilY; y++) {
              chunk.setBlock(lx, y, lz, y === 33 ? BLOCK.STAINED_WALLPAPER : wallMat);
            }
          }
          continue;
        }

        if (zone === 'pitfalls') {
          // Perimeter walls with wide entrance archways into the Pitfalls room
          const onEdge = rx === 0 || rz === 0;
          const isGate = (rx === 0 && rz >= 5 && rz <= 10) || (rz === 0 && rx >= 5 && rx <= 10);
          if (onEdge && !isGate) {
            for (let y = 33; y < ceilY; y++) chunk.setBlock(lx, y, lz, wallMat);
          } else if (onEdge && (rz === 7 || rx === 7)) {
            chunk.setBlock(lx, 36, lz, BLOCK.EXIT_SIGN);
          }
          continue;
        }

        let wall = false;
        let isDoorway = false;
        let doorLintels = false;

        // Outer macro boundary walls (not always present -> creates long merged hallways!)
        if (rx === 0 && hash2D(mx, mz, seed ^ 120) < 0.68) {
          if (Math.abs(rz - doorOuterZ) <= 1) {
            isDoorway = true;
            doorLintels = rz === doorOuterZ;
          } else {
            wall = true;
          }
        }
        if (rz === 0 && hash2D(mx, mz, seed ^ 121) < 0.68) {
          if (Math.abs(rx - doorOuterX) <= 1) {
            isDoorway = true;
            doorLintels = rx === doorOuterX;
          } else {
            wall = true;
          }
        }

        // Jittered internal BSP sub-walls (asymmetric room widths & crooked corridors!)
        if (!wall && rx === splitX && hash2D(mx, mz, seed ^ 122) < 0.78) {
          if (Math.abs(rz - doorInnerZ) <= 1) {
            isDoorway = true;
          } else {
            wall = true;
          }
        }
        if (!wall && rz === splitZ && hash2D(mx, mz, seed ^ 123) < 0.78) {
          if (Math.abs(rx - doorInnerX) <= 1) {
            isDoorway = true;
          } else {
            wall = true;
          }
        }

        const primaryWall = zone === 'utility' ? BLOCK.RUSTED_METAL : wallMat;

        if (wall) {
          // Occasional interior glass observation window cut into office partition walls
          const hasWindow = zone === 'office' && hash2D(mx, mz, seed ^ 128) < 0.25 && ((rx === splitX && rz === splitZ - 2) || (rz === splitZ && rx === splitX - 2));
          for (let y = 33; y < ceilY; y++) {
            if (hasWindow && (y === 34 || y === 35)) {
              chunk.setBlock(lx, y, lz, BLOCK.GLASS);
            } else {
              chunk.setBlock(lx, y, lz, y === 33 && hash2D(wx, wz, seed ^ 129) < 0.35 ? BLOCK.STAINED_WALLPAPER : primaryWall);
            }
          }
        } else if (isDoorway) {
          // Doorframe header lintel at y=36, occasionally topped with a glowing red EXIT sign!
          const putExit = doorLintels && hash2D(mx, mz, seed ^ 130) < 0.28;
          chunk.setBlock(lx, 36, lz, putExit ? BLOCK.EXIT_SIGN : primaryWall);
        } else {
          // Realistic interior props inside rooms (never blocking doorways)
          const propRoll = hash2D(mx, mz, seed ^ 140);
          if (rx === splitX + 2 && rz === splitZ + 2 && splitX <= 12 && splitZ <= 12) {
            if (propRoll < 0.25) {
              // Abandoned wooden office desk + lone lamp/torch or bookshelf cabinet
              chunk.setBlock(lx, 33, lz, BLOCK.OAK_PLANKS);
            } else if (propRoll < 0.42) {
              chunk.setBlock(lx, 33, lz, BLOCK.BOOKSHELF);
              chunk.setBlock(lx, 34, lz, BLOCK.BOOKSHELF);
            } else if (propRoll < 0.56) {
              // Eerie humming Vending Machine in a dark breakroom corner!
              chunk.setBlock(lx, 33, lz, BLOCK.VENDING_MACHINE);
              chunk.setBlock(lx, 34, lz, BLOCK.VENDING_MACHINE);
            } else if (propRoll < 0.72) {
              // Off-center structural pillar
              for (let y = 33; y < ceilY; y++) chunk.setBlock(lx, y, lz, primaryWall);
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // 2. LEVEL 37 — THE POOLROOMS
  //    Multi-Zone Aquatic Megastructure:
  //      - Circular Roman Thermal Rotundas with cascading central fountain pillars & domed oculi
  //      - Elevated Upper Mezzanine Balconies (y=38) & grand tiled staircases rising from pools
  //      - Glowing Underwater Skylight Grate Drains
  //      - Neglected Drained Deep-End Chambers (cracked algae tiles, deep dry pits, red EXIT signs)
  // =========================================================================
  function genPoolrooms(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const MACRO = 24;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const mx = Math.floor(wx / MACRO);
        const mz = Math.floor(wz / MACRO);
        const rx = mod(wx, MACRO);
        const rz = mod(wz, MACRO);

        const distSpawn = Math.hypot(wx - 1.5, wz - 1.5);
        const zoneN = world.contNoise.fbm2(wx * 0.016, wz * 0.016, 2);
        const decayN = world.moistNoise.fbm2(wx * 0.02, wz * 0.02, 2);

        const isDrained = distSpawn > 16 && decayN < -0.20;
        const isRotunda = (mx === 0 && mz === 0) || zoneN > 0.12;
        const tileMat = (isDrained || hash3D(wx, 31, wz, seed ^ 211) < 0.11)
          ? BLOCK.CRACKED_POOL_TILE
          : BLOCK.POOL_TILE;

        chunk.setBlock(lx, 23, lz, BLOCK.BEDROCK);
        for (let y = 24; y <= 27; y++) chunk.setBlock(lx, y, lz, tileMat);

        const cx = 11.5, cz = 11.5;
        const rad = Math.hypot(rx - cx, rz - cz);

        if (isRotunda) {
          // Grand Circular Roman Bath Rotunda (radius 11)
          const onPerimeterWalk = rad >= 8.8 || (rx <= 2 || rz <= 2);
          const onCenterFountain = rad <= 2.1;
          const onShallowRing = rad >= 7.0 && rad < 8.8;

          if (onPerimeterWalk) {
            for (let y = 28; y <= 32; y++) chunk.setBlock(lx, y, lz, tileMat);
          } else if (onCenterFountain) {
            // Central waterfall fountain column!
            for (let y = 28; y <= 44; y++) {
              chunk.setBlock(lx, y, lz, rad <= 1.1 ? tileMat : (y <= 33 ? tileMat : BLOCK.WATER));
            }
          } else {
            // Circular pool basin with glowing underwater grate drains!
            const isUnderLight = Math.abs(rad - 4.8) < 0.65 && ((rx === 11 || rx === 12) || (rz === 11 || rz === 12));
            chunk.setBlock(lx, 28, lz, isUnderLight ? BLOCK.SKYLIGHT : tileMat);
            chunk.setBlock(lx, 29, lz, isUnderLight ? BLOCK.IRON_GRATE : (onShallowRing ? tileMat : (isDrained ? BLOCK.AIR : BLOCK.WATER)));
            for (let y = 30; y <= 32; y++) {
              if (onShallowRing && y === 30) chunk.setBlock(lx, y, lz, tileMat);
              else if (!isDrained) chunk.setBlock(lx, y, lz, BLOCK.WATER);
            }
          }

          // Ring of 8 classical tiled columns around the rotunda + upper mezzanine gallery (y=38)
          const colRing = Math.abs(rad - 9.3) < 0.75 && ((rx % 5 === 0) || (rz % 5 === 0));
          if (colRing && distSpawn > 2.5) {
            for (let y = 33; y <= 43; y++) chunk.setBlock(lx, y, lz, tileMat);
          }

          // Upper Mezzanine Balcony around outer edges (y=38) + grand tiled stairs climbing out of pool!
          if ((rx <= 2 || rz <= 2) && !(rx <= 2 && rz <= 2)) {
            chunk.setBlock(lx, 38, lz, tileMat);
            if (rx === 2 || rz === 2) chunk.setBlock(lx, 39, lz, BLOCK.GLASS);
          }
          // Walkable staircase ascending from y=32 (rz=4) up to y=38 (rz=10) along rx=1..2
          if (rx >= 1 && rx <= 2 && rz >= 4 && rz <= 9) {
            const sy = 33 + (rz - 4);
            chunk.setBlock(lx, sy, lz, tileMat);
            chunk.setBlock(lx, sy - 1, lz, tileMat);
            // Clear headroom above stairs
            for (let cy = sy + 1; cy <= sy + 3; cy++) chunk.setBlock(lx, cy, lz, BLOCK.AIR);
          }

          // High domed coffered ceiling with glowing circular oculus skylight!
          const domeY = rad < 4.5 ? 46 : rad < 8.0 ? 45 : 44;
          if (rad < 3.2) {
            chunk.setBlock(lx, domeY, lz, isDrained ? BLOCK.IRON_GRATE : BLOCK.SKYLIGHT);
          } else {
            chunk.setBlock(lx, domeY, lz, tileMat);
          }
        } else {
          // Asymmetric Labyrinth of Narrow Aqueduct Canals, Changing Cubicles & Deep Drained Pits
          const subX = mod(wx, 12);
          const subZ = mod(wz, 12);
          const gx = Math.floor(wx / 12);
          const gz = Math.floor(wz / 12);
          const hType = hash2D(gx, gz, seed ^ 220);

          const isBridge = (subX >= 5 && subX <= 6) || (subZ <= 1);
          if (isBridge) {
            for (let y = 28; y <= 32; y++) chunk.setBlock(lx, y, lz, tileMat);
            if ((subX === 5 || subX === 6) && subZ === 6 && isDrained) {
              chunk.setBlock(lx, 32, lz, BLOCK.IRON_GRATE);
            }
          } else if (isDrained) {
            // Deep ominous drained diving pit (y=25..32 empty!) with rusted floor drain & ladder steps
            chunk.setBlock(lx, 25, lz, (subX === 8 && subZ === 8) ? BLOCK.IRON_GRATE : BLOCK.CRACKED_POOL_TILE);
            if (subX === 2 && subZ >= 3 && subZ <= 9) {
              const stepY = 26 + (subZ - 3);
              chunk.setBlock(lx, stepY, lz, BLOCK.CRACKED_POOL_TILE);
            }
          } else {
            // Canal water with glowing submerged strip lights
            chunk.setBlock(lx, 28, lz, (subX === 3 && subZ === 6) ? BLOCK.SKYLIGHT : tileMat);
            for (let y = 29; y <= 32; y++) chunk.setBlock(lx, y, lz, BLOCK.WATER);
          }

          // Barrel-vaulted arched walls & tiled changing-stall alcoves
          const wallX = subX === 0 && hType < 0.72;
          const wallZ = subZ === 0 && hType > 0.28;
          const archZ = subZ >= 4 && subZ <= 7;
          const archX = subX >= 4 && subX <= 7;

          for (let y = 33; y <= 41; y++) {
            let solid = (subX === 0 && subZ === 0);
            if (wallX && (!archZ || y >= 39 || (y === 38 && (subZ === 4 || subZ === 7)))) solid = true;
            if (wallZ && (!archX || y >= 39 || (y === 38 && (subX === 4 || subX === 7)))) solid = true;
            // Tiled changing cubicles in dry rooms
            if (!solid && hType > 0.75 && subZ === 8 && (subX === 3 || subX === 9) && y <= 36) solid = true;
            if (solid) chunk.setBlock(lx, y, lz, tileMat);
          }

          if (wallX && subZ === 5 && isDrained) {
            chunk.setBlock(lx, 38, lz, BLOCK.EXIT_SIGN);
          }

          // Barrel vault ceiling curve
          const vaultDrop = (subX === 1 || subX === 11 || subZ === 1 || subZ === 11) ? 1 : 0;
          const isLight = subX >= 5 && subX <= 6 && subZ >= 5 && subZ <= 6 && !isDrained;
          chunk.setBlock(lx, 42 - vaultDrop, lz, isLight ? BLOCK.SKYLIGHT : tileMat);
          if (vaultDrop > 0) chunk.setBlock(lx, 42, lz, tileMat);
        }
      }
    }
  }

  // =========================================================================
  // 3. THE DEAD MALL
  //    Abandoned 1990s Shopping Center:
  //      - Grand Fountain Rotunda + Dual Escalator Staircases to walkable 2nd Floor!
  //      - 90s Food Court with Terracotta Tiles, Kiosks, Tables & Vending Machine Banks
  //      - Varied Storefronts (Bookstore, Neon Arcade, Shuttered Shops) + Employee Back-Corridors
  // =========================================================================
  function genEndlessMall(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const PERIOD = 32;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, PERIOD);
        const rz = mod(wz, PERIOD);
        const cellX = Math.floor(wx / PERIOD);
        const cellZ = Math.floor(wz / PERIOD);
        const distSpawn = Math.hypot(wx - 1.5, wz - 1.5);

        const isFoodCourt = ((cellX + cellZ) & 1) !== 0;

        chunk.setBlock(lx, 30, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 31, lz, BLOCK.CONCRETE);
        chunk.setBlock(lx, 32, lz, isFoodCourt ? BLOCK.TERRACOTTA_TILE : BLOCK.MALL_TILE);

        // Grand 12-block wide intersecting atrium concourses (rx < 12 or rz < 12)
        const inConcourseX = rz < 12;
        const inConcourseZ = rx < 12;
        const inIntersection = inConcourseX && inConcourseZ;
        const inAtrium = inConcourseX || inConcourseZ;

        if (inAtrium) {
          // 1. Central Rotunda Fountain or Food Court Seating at Concourse Intersections
          if (inIntersection && distSpawn > 2.8) {
            const dCenter = Math.hypot(rx - 6, rz - 6);
            if (!isFoodCourt) {
              // Tiered Dark Marble & Cyan Neon Atrium Fountain!
              if (dCenter <= 1.2) {
                chunk.setBlock(lx, 32, lz, BLOCK.NEON_CYAN);
                chunk.setBlock(lx, 33, lz, BLOCK.DARK_MARBLE);
                chunk.setBlock(lx, 34, lz, BLOCK.DARK_MARBLE);
                chunk.setBlock(lx, 35, lz, BLOCK.WATER);
              } else if (dCenter <= 3.2) {
                chunk.setBlock(lx, 32, lz, BLOCK.NEON_CYAN);
                chunk.setBlock(lx, 33, lz, BLOCK.WATER);
              } else if (dCenter <= 4.1) {
                chunk.setBlock(lx, 33, lz, BLOCK.DARK_MARBLE);
              }
            } else {
              // Food court café tables + planters
              if ((rx === 4 || rx === 8) && (rz === 4 || rz === 8)) {
                chunk.setBlock(lx, 33, lz, BLOCK.OAK_PLANKS);
              }
            }
          }

          // 2. Walkable Escalator Staircases connecting Ground (y=32) -> 2nd Floor Mezzanine (y=39)!
          if (inConcourseX && !inConcourseZ && rz >= 4 && rz <= 5 && rx >= 14 && rx <= 20) {
            const stepY = 33 + (rx - 14); // 33..39
            chunk.setBlock(lx, stepY, lz, BLOCK.IRON_GRATE);
            chunk.setBlock(lx, stepY - 1, lz, BLOCK.DARK_MARBLE);
            if (rz === 4 || rz === 5) {
              // Escalator glass balustrade
            }
          }
          // Bridge landing from top of escalator (rx=21..22) to upper balconies (rz=0..2 & rz=9..11)
          if (inConcourseX && !inConcourseZ && rx >= 21 && rx <= 22) {
            chunk.setBlock(lx, 39, lz, BLOCK.MALL_TILE);
            if (rx === 22 && rz >= 3 && rz <= 8) chunk.setBlock(lx, 40, lz, BLOCK.GLASS);
          }

          // 3. Upper 2nd-Floor Mezzanine Promenade (y=39) + Glass Guardrails
          const isBalcony = (inConcourseX && !inConcourseZ && (rz <= 2 || rz >= 9)) ||
                            (inConcourseZ && !inConcourseX && (rx <= 2 || rx >= 9));
          if (isBalcony) {
            chunk.setBlock(lx, 39, lz, BLOCK.MALL_TILE);
            const isRail = (inConcourseX && (rz === 2 || rz === 9)) || (inConcourseZ && (rx === 2 || rx === 9));
            if (isRail && !(rx >= 20 && rx <= 22)) chunk.setBlock(lx, 40, lz, BLOCK.GLASS);
          }

          // Indoor brick planters with trees & benches along straight concourse medians
          if (!inIntersection && inConcourseZ && rx >= 5 && rx <= 6 && (rz === 16 || rz === 26)) {
            chunk.setBlock(lx, 33, lz, BLOCK.DIRT);
            chunk.setBlock(lx, 34, lz, BLOCK.BIRCH_LOG);
            chunk.setBlock(lx, 35, lz, BLOCK.BIRCH_LOG);
            chunk.setBlock(lx, 36, lz, BLOCK.BIRCH_LEAVES);
          }

          // High Barrel-Pitched Glass Skylight Atrium Roof (y=46..48)
          const pitch = inIntersection ? 2 : (rx >= 3 && rx <= 8) || (rz >= 3 && rz <= 8) ? 1 : 0;
          const isRib = (rx % 6 === 0) || (rz % 6 === 0);
          const skyLit = hash2D(cellX, cellZ, seed ^ 305) > 0.35;
          chunk.setBlock(lx, 46 + pitch, lz, isRib ? BLOCK.DARK_MARBLE : (skyLit ? BLOCK.SKYLIGHT : BLOCK.GLASS));
        } else {
          // Retail Store Block (rx in 12..31, rz in 12..31) + Back-of-House Employee Service Corridor!
          const shopType = (Math.abs(cellX * 3 + cellZ * 5)) % 4; // 0: Bookstore, 1: Arcade, 2: Food Kiosk, 3: Shuttered Dept Store
          const neonBlock = ((cellX + cellZ) & 1) === 0 ? BLOCK.NEON_CYAN : BLOCK.NEON_PINK;

          // Back-of-house dark concrete employee corridor cutting through center of retail block (rx in 21..22)
          const inServiceHall = rx >= 21 && rx <= 22;

          // Floors & ceilings for Ground Shop (y=32..38) and Upper Shop (y=39..45)
          if (shopType === 1 && !inServiceHall) chunk.setBlock(lx, 32, lz, BLOCK.CHECKER_TILE);
          chunk.setBlock(lx, 38, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 39, lz, shopType === 0 ? BLOCK.OAK_PLANKS : BLOCK.MALL_TILE);
          chunk.setBlock(lx, 45, lz, BLOCK.CEILING_TILE);
          chunk.setBlock(lx, 46, lz, BLOCK.CONCRETE);

          // Sparse shop lighting & HVAC ducts
          if (inServiceHall) {
            chunk.setBlock(lx, 37, lz, rz % 8 === 0 ? BLOCK.EXIT_SIGN : BLOCK.VENT_DUCT);
          } else if ((rx === 16 || rx === 27) && (rz === 16 || rz === 26)) {
            if (hash2D(wx, wz, seed ^ 312) > 0.45) chunk.setBlock(lx, 38, lz, BLOCK.FLUORESCENT);
            if (hash2D(wx, wz, seed ^ 313) > 0.5) chunk.setBlock(lx, 45, lz, BLOCK.FLUORESCENT);
          }

          const onFrontFace = rx === 12 || rx === 31 || rz === 12 || rz === 31;
          const onServiceWall = (rx === 20 || rx === 23) && rz > 12 && rz < 31;

          if (onFrontFace) {
            const isServiceExit = inServiceHall && (rz === 12 || rz === 31);
            const isShopEntrance = (rz >= 17 && rz <= 19) || (rx >= 17 && rx <= 19);

            for (let y = 33; y <= 44; y++) {
              if (y === 38) continue;
              if (isServiceExit) {
                if (y === 36) chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN);
                else if (y >= 37) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
              } else if (y === 37 || y === 44) {
                chunk.setBlock(lx, y, lz, neonBlock);
              } else if (isShopEntrance && (y <= 36 || (y >= 40 && y <= 42))) {
                // Half-lowered steel security shutter on shuttered shops!
                if (shopType === 3 && (y === 35 || y === 36 || y === 42)) {
                  chunk.setBlock(lx, y, lz, BLOCK.IRON_GRATE);
                }
              } else if (y === 34 || y === 35 || y === 41 || y === 42) {
                chunk.setBlock(lx, y, lz, BLOCK.GLASS);
              } else {
                chunk.setBlock(lx, y, lz, BLOCK.DARK_MARBLE);
              }
            }
          } else if (onServiceWall) {
            const isBackDoor = rz === 22;
            for (let y = 33; y <= 44; y++) {
              if (y === 38) continue;
              if (isBackDoor && (y === 33 || y === 34 || y === 40 || y === 41)) continue;
              chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
            }
          } else if (!inServiceHall) {
            // Rich distinct shop interiors!
            if (shopType === 0 && (rz === 16 || rz === 20 || rz === 25) && rx >= 14 && rx <= 18) {
              // Abandoned Bookstore aisles
              chunk.setBlock(lx, 33, lz, BLOCK.BOOKSHELF);
              chunk.setBlock(lx, 34, lz, BLOCK.BOOKSHELF);
              chunk.setBlock(lx, 35, lz, BLOCK.BOOKSHELF);
            } else if (shopType === 1 && (rx === 15 || rx === 27) && (rz % 3 === 0)) {
              // Dark Vaporwave Arcade cabinets & Vending Machines
              chunk.setBlock(lx, 33, lz, rz % 6 === 0 ? BLOCK.VENDING_MACHINE : BLOCK.DARK_MARBLE);
              chunk.setBlock(lx, 34, lz, rz % 6 === 0 ? BLOCK.VENDING_MACHINE : neonBlock);
            } else if (shopType === 2 && rz === 15 && rx >= 14 && rx <= 19) {
              // Food Court Counter & glowing menu board + Vending Machines
              chunk.setBlock(lx, 33, lz, rx === 19 ? BLOCK.VENDING_MACHINE : BLOCK.TERRACOTTA_TILE);
              if (rx === 19) chunk.setBlock(lx, 34, lz, BLOCK.VENDING_MACHINE);
              chunk.setBlock(lx, 36, lz, neonBlock);
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // 4. LEVEL 5 — THE ENDLESS HOTEL
  //    Grand Overlook / Art-Deco Horror Hotel:
  //      - Double-Height Marble Ballroom & Grand Sweeping Staircase Lobby
  //      - Staggered Non-Grid Guest Corridors with Ice/Vending Alcoves & Elevators
  //      - Fully Furnished Suites (Beds, Desks, Wardrobes + Tiled En-Suite Bathrooms!)
  //      - Claustrophobic Brick & Rusted-Steel Sub-Basement Boiler Tunnels (y=25..31)
  // =========================================================================
  function genInfiniteHotel(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const MACRO = 24;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const mx = Math.floor(wx / MACRO);
        const mz = Math.floor(wz / MACRO);
        const rx = mod(wx, MACRO);
        const rz = mod(wz, MACRO);
        const distSpawn = Math.hypot(wx - 1.5, wz - 1.5);

        const isBallroom = !(mx === 0 && mz === 0) && hash2D(mx, mz, seed ^ 401) < 0.28;

        // Sub-basement Boiler Room beneath the hotel (y=24..30)!
        chunk.setBlock(lx, 24, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 25, lz, BLOCK.BRICKS);
        const inBoilerHall = rx <= 4 || rz <= 4;
        if (!inBoilerHall) {
          for (let y = 26; y <= 30; y++) chunk.setBlock(lx, y, lz, BLOCK.BRICKS);
        } else {
          if (rx === 0 && rz % 6 === 0) {
            chunk.setBlock(lx, 26, lz, BLOCK.FURNACE);
            chunk.setBlock(lx, 27, lz, BLOCK.VENT_DUCT);
            chunk.setBlock(lx, 28, lz, BLOCK.VENT_DUCT);
          }
          if (rx === 2 && rz === 2) chunk.setBlock(lx, 30, lz, BLOCK.EXIT_SIGN);
        }

        // Main Hotel Floor (y=32) + Boiler stairwell opening!
        const inBasementStair = !isBallroom && rx === 2 && rz >= 14 && rz <= 20 && distSpawn > 4;
        if (inBasementStair) {
          const sy = 32 - (rz - 14); // 32 down to 26
          chunk.setBlock(lx, sy, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, sy - 1, lz, BLOCK.BRICKS);
        } else {
          chunk.setBlock(lx, 31, lz, BLOCK.OAK_PLANKS);
          const isMarbleBorder = isBallroom && (rx <= 1 || rx >= 22 || rz <= 1 || rz >= 22 || ((rx + rz) % 6 === 0));
          chunk.setBlock(lx, 32, lz, isMarbleBorder ? BLOCK.DARK_MARBLE : BLOCK.HOTEL_CARPET);
        }

        if (isBallroom) {
          // Double-Height Grand Ballroom (y=33..43) with Crystal Chandeliers & Mezzanine Balcony!
          chunk.setBlock(lx, 44, lz, BLOCK.DARK_MARBLE);
          const onOuter = rx === 0 || rx === 23 || rz === 0 || rz === 23;
          const isEntry = (rx <= 3 || rz <= 3);

          if (onOuter && !isEntry) {
            for (let y = 33; y <= 43; y++) chunk.setBlock(lx, y, lz, BLOCK.HOTEL_WALL);
          }

          // Upper Ballroom Gallery (y=38) + Grand Staircase
          if ((rx <= 3 || rx >= 20 || rz <= 3 || rz >= 20) && !(rx >= 4 && rx <= 19 && rz >= 4 && rz <= 19)) {
            chunk.setBlock(lx, 38, lz, BLOCK.DARK_MARBLE);
            if (rx === 3 || rx === 20 || rz === 3 || rz === 20) chunk.setBlock(lx, 39, lz, BLOCK.OAK_PLANKS);
          }
          // Grand sweeping center stairs (rx=11..12, rz=6..11)
          if (rx >= 11 && rx <= 12 && rz >= 4 && rz <= 9) {
            const sy = 38 - (rz - 4);
            chunk.setBlock(lx, sy, lz, BLOCK.HOTEL_CARPET);
            chunk.setBlock(lx, sy - 1, lz, BLOCK.DARK_MARBLE);
          }

          // Hanging Crystal Chandelier in center of ballroom!
          const dc = Math.hypot(rx - 11.5, rz - 11.5);
          if (dc <= 1.6) {
            chunk.setBlock(lx, 43, lz, BLOCK.DARK_MARBLE);
            chunk.setBlock(lx, 42, lz, BLOCK.GLASS);
            chunk.setBlock(lx, 41, lz, dc < 0.8 ? BLOCK.GLOWSTONE : BLOCK.GLASS);
          }
          continue;
        }

        // Standard Wing Ceiling
        chunk.setBlock(lx, 37, lz, BLOCK.CEILING_TILE);
        chunk.setBlock(lx, 38, lz, BLOCK.OAK_PLANKS);

        // Asymmetric intersecting corridors: main hall rx in [0..3], cross hall rz in [0..3], plus service alcove
        const inHall = rx <= 3 || rz <= 3;

        if (inHall) {
          // Warm sconce chandeliers, EXIT signs at intersections, & Elevator / Vending Alcoves
          if ((rx === 1 && rz % 8 === 0) || (rz === 1 && rx % 8 === 0)) {
            if (hash2D(wx, wz, seed ^ 410) > 0.3) chunk.setBlock(lx, 37, lz, BLOCK.GLOWSTONE);
          }
          if (rx === 2 && rz === 13) chunk.setBlock(lx, 36, lz, BLOCK.EXIT_SIGN);
        } else {
          // Two large furnished suites per 20x20 block (split at rx=13), each with an En-Suite Tiled Bathroom!
          const suiteIdx = rx < 13 ? 0 : 1;
          const sx = suiteIdx === 0 ? rx - 4 : rx - 14; // 0..8 or 0..9
          const sz = rz - 4; // 0..19

          const outerWall = rx === 4 || rx === 13 || rx === 23 || rz === 4 || rz === 13 || rz === 23;
          // En-suite bathroom box in corner of each room (sx in 0..3, sz in 0..3 or 10..13)
          const lzRoom = sz % 10; // 0..9
          const inBath = sx >= 5 && sx <= 8 && lzRoom >= 6 && lzRoom <= 9;
          const bathWall = (sx === 5 && lzRoom >= 6) || (lzRoom === 6 && sx >= 5);
          const bathDoor = sx === 5 && lzRoom === 7;

          // Corridor doorway into each suite (some doors sealed, most open!)
          const isSuiteDoor = (rx === 4 && (rz === 7 || rz === 17)) || (rz === 4 && (rx === 8 || rx === 18));

          if (inBath && !outerWall) {
            chunk.setBlock(lx, 32, lz, BLOCK.POOL_TILE);
            if (sx === 7 && lzRoom === 8) chunk.setBlock(lx, 37, lz, BLOCK.FLUORESCENT);
          }

          if (outerWall) {
            // Elevator doors & Vending machine alcove facing hallway!
            const isElevator = rx === 4 && (rz === 11 || rz === 12);
            const isVending = rz === 4 && rx === 12;
            for (let y = 33; y <= 36; y++) {
              if (isSuiteDoor && y <= 34) continue;
              if (isVending && y <= 34) {
                chunk.setBlock(lx, y, lz, BLOCK.VENDING_MACHINE);
              } else if (isElevator && y <= 35) {
                chunk.setBlock(lx, y, lz, BLOCK.RUSTED_METAL);
              } else {
                chunk.setBlock(lx, y, lz, BLOCK.HOTEL_WALL);
              }
            }
          } else if (bathWall) {
            for (let y = 33; y <= 36; y++) {
              if (bathDoor && y <= 34) continue;
              chunk.setBlock(lx, y, lz, BLOCK.PLASTER_WHITE);
            }
          } else if (inBath) {
            // Glass shower stall & porcelain sink inside bathroom
            if (sx === 8 && lzRoom === 8) chunk.setBlock(lx, 33, lz, BLOCK.GLASS);
            if (sx === 7 && lzRoom === 9) chunk.setBlock(lx, 33, lz, BLOCK.DARK_MARBLE);
          } else {
            // Bedroom Furniture: Double bed (snow pillows + burgundy blanket), desk + lamp, bookshelf!
            if (sx >= 1 && sx <= 2 && lzRoom >= 2 && lzRoom <= 4) {
              chunk.setBlock(lx, 33, lz, lzRoom === 2 ? BLOCK.SNOW_BLOCK : BLOCK.HOTEL_CARPET);
              if (lzRoom === 2) chunk.setBlock(lx, 34, lz, BLOCK.OAK_PLANKS); // Headboard
            } else if (sx === 7 && lzRoom === 2) {
              chunk.setBlock(lx, 33, lz, BLOCK.OAK_PLANKS);
              if (hash2D(mx + suiteIdx, mz, seed ^ 433) > 0.4) chunk.setBlock(lx, 34, lz, BLOCK.TORCH);
            } else if (sx >= 5 && sx <= 6 && lzRoom === 1) {
              chunk.setBlock(lx, 33, lz, BLOCK.BOOKSHELF);
              chunk.setBlock(lx, 34, lz, BLOCK.BOOKSHELF);
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // 5. LEVEL 1 — ENDLESS PARKING DECK
  //    Industrial Concrete Megagarage:
  //      - 3 Stacked Concrete Decks (y=24, 32, 40) with Waffle-Slab Girder Ceilings
  //      - Parked Blocky Cars & Vans (some with eerie headlights still glowing in the dark!)
  //      - Driveable Ramps in Every Sector + Glass/Concrete Stairwell Cores with EXIT signs
  //      - Steel Storm-Drain Grates over Flooded Subfloor Puddles & Overhead HVAC Ducts
  // =========================================================================
  function genParkingGarage(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const MACRO = 24;
    const DECKS = [24, 32, 40];

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const mx = Math.floor(wx / MACRO);
        const mz = Math.floor(wz / MACRO);
        const rx = mod(wx, MACRO);
        const rz = mod(wz, MACRO);
        const distSpawn = Math.hypot(wx - 1.5, wz - 1.5);

        chunk.setBlock(lx, 21, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 22, lz, BLOCK.CONCRETE);
        chunk.setBlock(lx, 23, lz, BLOCK.WATER); // Dark water beneath bottom storm grates

        const isPillar = ((rx === 6 || rx === 7 || rx === 17 || rx === 18) && (rz === 6 || rz === 7 || rz === 17 || rz === 18)) && distSpawn > 3;
        const inDriveLane = rx <= 5 || rz <= 5;
        const inRamp = rx >= 8 && rx <= 11 && rz >= 8 && rz <= 15;
        // Enclosed pedestrian stairwell & elevator core at rx in 19..23, rz in 19..23
        const inStairCore = rx >= 19 && rz >= 19;

        for (let d = 0; d < DECKS.length; d++) {
          const fy = DECKS[d];
          const cy = fy + 7;

          // Deck Floor
          if (!inRamp || d === 0) {
            if (inStairCore && rx >= 20 && rx <= 22 && rz >= 20 && rz <= 22) {
              if (d === 0) chunk.setBlock(lx, fy, lz, BLOCK.CONCRETE);
            } else if (inDriveLane) {
              const isDrain = rx === 3 && rz === 12;
              const isLaneLine = (rx === 2 && (rz & 3) === 0);
              chunk.setBlock(lx, fy, lz, isDrain ? BLOCK.IRON_GRATE : isLaneLine ? BLOCK.HAZARD_STRIPE : BLOCK.ASPHALT);
            } else {
              // Painted white stall lines every 4 blocks
              const isStallLine = (rz % 4 === 0) && rx >= 12 && rx <= 16;
              chunk.setBlock(lx, fy, lz, isStallLine ? BLOCK.PLASTER_WHITE : BLOCK.CONCRETE);
            }
          }

          // Structural Columns with hazard bumper stripes
          if (isPillar) {
            for (let y = fy + 1; y <= cy; y++) {
              chunk.setBlock(lx, y, lz, y === fy + 2 ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);
            }
          }

          // Enclosed Pedestrian Stairwell Core + Glowing EXIT Sign + Vending Machine
          if (inStairCore) {
            const onCoreWall = rx === 19 || rx === 23 || rz === 19 || rz === 23;
            const isCoreDoor = rx === 19 && rz === 21;
            if (onCoreWall) {
              for (let y = fy + 1; y <= cy; y++) {
                if (isCoreDoor && y <= fy + 2) continue;
                if (isCoreDoor && y === fy + 3) chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN);
                else if (y === fy + 3 && (rx === 19 || rz === 19)) chunk.setBlock(lx, y, lz, BLOCK.GLASS);
                else chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
              }
            } else if (rx === 18 && rz === 20) {
              chunk.setBlock(lx, fy + 1, lz, BLOCK.VENDING_MACHINE);
              chunk.setBlock(lx, fy + 2, lz, BLOCK.VENDING_MACHINE);
            }
          }

          // Abandoned Parked Blocky Vehicles in Parking Bays (rx in 13..16, stalls every 4 Z)!
          const stallIdx = Math.floor(rz / 4);
          const sz = rz % 4; // 0=line, 1..3=bay
          const hasCar = !inStairCore && rx >= 13 && rx <= 16 && stallIdx >= 2 && stallIdx <= 3 &&
                         hash2D(mx * 10 + stallIdx, mz * 10 + d, seed ^ 515) < 0.48;
          if (hasCar && sz >= 1 && sz <= 2) {
            const carStyle = hash2D(mx + stallIdx, mz + d, seed ^ 516);
            const bodyBlock = carStyle < 0.35 ? BLOCK.RUSTED_METAL : carStyle < 0.7 ? BLOCK.PLASTER_WHITE : BLOCK.TERRACOTTA_TILE;
            const headlightsOn = carStyle > 0.78;
            // Tires & undercarriage at fy+1, cabin glass at fy+2
            if ((rx === 13 || rx === 16)) {
              chunk.setBlock(lx, fy + 1, lz, rx === 13 && headlightsOn ? BLOCK.GLOWSTONE : BLOCK.DARK_MARBLE);
            } else {
              chunk.setBlock(lx, fy + 1, lz, bodyBlock);
              chunk.setBlock(lx, fy + 2, lz, rx === 14 ? BLOCK.GLASS : bodyBlock);
            }
          }

          // Waffle-Slab Ceiling Girder Ribs, HVAC Exhaust Ducts & Sparse Fluorescent Tubes
          if (!inRamp && !inStairCore) {
            const isGirder = (rx % 6 === 0) || (rz % 6 === 0);
            const isDuct = rx === 4;
            const isTube = rx === 2 && (rz % 8 === 2 || rz % 8 === 3);
            const tubeLit = (mx === 0 && mz === 0 && d === 1) || hash2D(mx * 3 + d, mz * 3 + (rz >> 3), seed ^ 530) > 0.46;

            if (isDuct) {
              chunk.setBlock(lx, cy - 1, lz, BLOCK.VENT_DUCT);
            } else if (isTube && tubeLit) {
              chunk.setBlock(lx, cy, lz, BLOCK.FLUORESCENT);
            } else if (isGirder && d < DECKS.length - 1) {
              chunk.setBlock(lx, cy, lz, BLOCK.CONCRETE);
            }
            if (d === DECKS.length - 1) {
              chunk.setBlock(lx, cy + 1, lz, (isTube && tubeLit) ? BLOCK.FLUORESCENT : BLOCK.CONCRETE);
            }
          }
        }

        // Sloped Vehicle Ramps connecting Deck 24 -> 32 -> 40
        if (inRamp) {
          const stepH = rz - 7; // 1..8
          chunk.setBlock(lx, 24 + stepH, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 32 + stepH, lz, BLOCK.CONCRETE);
          if (rx === 8 || rx === 11) {
            chunk.setBlock(lx, 25 + stepH, lz, BLOCK.HAZARD_STRIPE);
            chunk.setBlock(lx, 33 + stepH, lz, BLOCK.HAZARD_STRIPE);
          }
        }
      }
    }
  }

  // =========================================================================
  // 6. LEVEL 94 — DREAMCORE SUBURBIA
  //    Uncanny Valley Neighborhood:
  //      - Winding Sine-Curved Asphalt Streets, Concrete Sidewalks & Glowing Streetlamps!
  //      - 4 Distinct Lot Archetypes:
  //          (0) 2-Story House with Porch, Chimney, Lit Attic Window & Backyard Pool
  //          (1) Mid-Century Ranch House with Terracotta Patio
  //          (2) Tall Narrow White Hilltop Chapel / Clocktower Silhouette
  //          (3) Empty Neighborhood Park with Gazebo, Benches & Lone Tree
  // =========================================================================
  function genSuburbia(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const LOT = 28;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;

        // Domain-warped winding roads so streets curve organically instead of a rigid grid!
        const warpX = wx + Math.sin(wz * 0.035) * 5.5;
        const warpZ = wz + Math.cos(wx * 0.035) * 5.5;
        const rx = mod(Math.floor(warpX), LOT);
        const rz = mod(Math.floor(warpZ), LOT);
        const lotX = Math.floor(warpX / LOT);
        const lotZ = Math.floor(warpZ / LOT);

        const inRoadX = rz < 5;
        const inRoadZ = rx < 5;
        const inRoad = inRoadX || inRoadZ;
        const onSidewalk = !inRoad && (rz === 5 || rx === 5);

        const lotRoll = hash2D(lotX, lotZ, seed ^ 601);
        const lotType = lotRoll < 0.42 ? 0 : lotRoll < 0.72 ? 1 : lotRoll < 0.86 ? 2 : 3;

        // Smooth rolling hills outside building footprints
        const hill = world.contNoise.fbm2(wx * 0.016, wz * 0.016, 2) * 8 + Math.sin(wx * 0.04) * 1.8;
        const inBuildPad = rx >= 8 && rx <= 23 && rz >= 8 && rz <= 23;
        const baseLotH = 32 + Math.max(0, Math.round(world.contNoise.noise2(lotX * 0.4, lotZ * 0.4) * 4));
        const h = (inRoad || onSidewalk) ? 32 : inBuildPad ? baseLotH : Math.max(32, Math.floor(32 + hill));

        chunk.setBlock(lx, 0, lz, BLOCK.BEDROCK);
        for (let y = 1; y < h; y++) chunk.setBlock(lx, y, lz, y >= h - 2 ? BLOCK.DIRT : BLOCK.STONE);

        if (inRoad) {
          const isStripe = (rz === 2 && !inRoadZ && (mod(wx, 4) < 2)) || (rx === 2 && !inRoadX && (mod(wz, 4) < 2));
          chunk.setBlock(lx, h, lz, isStripe ? BLOCK.PLASTER_WHITE : BLOCK.ASPHALT);
          continue;
        }

        if (onSidewalk) {
          chunk.setBlock(lx, h, lz, BLOCK.CONCRETE);
          // Glowing Streetlamps spaced along the curving sidewalks!
          if ((rx === 5 && rz === 14) || (rz === 5 && rx === 14)) {
            for (let sy = 1; sy <= 4; sy++) chunk.setBlock(lx, h + sy, lz, BLOCK.IRON_GRATE);
            chunk.setBlock(lx, h + 5, lz, BLOCK.GLOWSTONE);
          }
          continue;
        }

        chunk.setBlock(lx, h, lz, BLOCK.GRASS);

        // White picket boundary fence around house lots
        if (lotType <= 1 && ((rx === 7 || rx === 24) && rz >= 7 && rz <= 24 || (rz === 7 || rz === 24) && rx >= 7 && rx <= 24)) {
          if (!(rz === 7 && rx >= 13 && rx <= 15) && ((rx + rz) & 1) === 0) {
            chunk.setBlock(lx, h + 1, lz, BLOCK.PLASTER_WHITE);
          }
        }

        if (lotType === 0) {
          // Archetype 0: 2-Story Uncanny Colonial House + Front Porch + Backyard Pool!
          if (rx >= 10 && rx <= 18 && rz >= 9 && rz <= 16) {
            const hx = rx - 10; // 0..8
            const hz = rz - 9;  // 0..7
            chunk.setBlock(lx, h, lz, hz <= 1 ? BLOCK.CONCRETE : BLOCK.OAK_PLANKS);

            if (hz <= 1) {
              // Covered front porch
              if ((hx === 0 || hx === 8 || hx === 3 || hx === 5) && hz === 0) {
                for (let py = 1; py <= 3; py++) chunk.setBlock(lx, h + py, lz, BLOCK.PLASTER_WHITE);
              }
              chunk.setBlock(lx, h + 4, lz, BLOCK.BRICKS);
            } else {
              const onWall = hx === 0 || hx === 8 || hz === 2 || hz === 7;
              chunk.setBlock(lx, h + 4, lz, BLOCK.OAK_PLANKS); // 2nd story floor
              for (let dy = 1; dy <= 7; dy++) {
                if (hx === 8 && hz === 6) {
                  chunk.setBlock(lx, h + dy, lz, BLOCK.BRICKS); // Brick chimney!
                } else if (onWall) {
                  const isDoor = hz === 2 && hx === 4 && dy <= 2;
                  const isWin = (dy === 2 || dy === 6) && (hx === 2 || hx === 6 || hz === 4);
                  if (isDoor) continue;
                  chunk.setBlock(lx, h + dy, lz, isWin ? BLOCK.GLASS : BLOCK.PLASTER_WHITE);
                }
              }
              // Gabled roof + 1 eerie glowing upstairs attic light!
              const roofStep = Math.min(hx, 8 - hx);
              chunk.setBlock(lx, h + 8 + Math.floor(roofStep * 0.6), lz, BLOCK.BRICKS);
              if (hx === 4 && hz === 4 && hash2D(lotX, lotZ, seed ^ 615) > 0.35) {
                chunk.setBlock(lx, h + 6, lz, BLOCK.GLOWSTONE);
              }
            }
          } else if (rx >= 12 && rx <= 18 && rz >= 19 && rz <= 22) {
            // Sunken glowing backyard swimming pool!
            const onRim = rx === 12 || rx === 18 || rz === 19 || rz === 22;
            chunk.setBlock(lx, h, lz, onRim ? BLOCK.POOL_TILE : BLOCK.WATER);
            chunk.setBlock(lx, h - 1, lz, (rx === 15 && rz === 20) ? BLOCK.SKYLIGHT : BLOCK.POOL_TILE);
          }
        } else if (lotType === 1) {
          // Archetype 1: Mid-Century Ranch House + Terracotta Patio
          if (rx >= 9 && rx <= 20 && rz >= 11 && rz <= 17) {
            const onWall = rx === 9 || rx === 20 || rz === 11 || rz === 17;
            chunk.setBlock(lx, h, lz, rx >= 17 ? BLOCK.TERRACOTTA_TILE : BLOCK.OAK_PLANKS);
            for (let dy = 1; dy <= 3; dy++) {
              if (rx < 17 && onWall) {
                const isDoor = rz === 11 && rx === 13 && dy <= 2;
                const isWin = dy === 2 && (rx === 11 || rx === 15 || rz === 14);
                if (!isDoor) chunk.setBlock(lx, h + dy, lz, isWin ? BLOCK.GLASS : BLOCK.PLASTER_WHITE);
              } else if (rx === 20 && (rz === 11 || rz === 17)) {
                chunk.setBlock(lx, h + dy, lz, BLOCK.OAK_LOG);
              }
            }
            chunk.setBlock(lx, h + 4, lz, BLOCK.DARK_MARBLE);
          }
        } else if (lotType === 2) {
          // Archetype 2: Eerie White Liminal Chapel / Steeple Silhouette
          if (rx >= 12 && rx <= 18 && rz >= 10 && rz <= 20) {
            const onWall = rx === 12 || rx === 18 || rz === 10 || rz === 20;
            chunk.setBlock(lx, h, lz, BLOCK.DARK_MARBLE);
            for (let dy = 1; dy <= 6; dy++) {
              if (onWall) {
                const isDoor = rz === 10 && rx === 15 && dy <= 3;
                const isStainedWin = (rx === 12 || rx === 18) && (rz % 3 === 0) && dy >= 2 && dy <= 5;
                if (!isDoor) chunk.setBlock(lx, h + dy, lz, isStainedWin ? BLOCK.NEON_CYAN : BLOCK.PLASTER_WHITE);
              }
            }
            const peak = 3 - Math.abs(rx - 15);
            chunk.setBlock(lx, h + 7 + peak, lz, BLOCK.DARK_MARBLE);
            // Tall narrow bell steeple at front!
            if (rx >= 14 && rx <= 16 && rz >= 10 && rz <= 12) {
              for (let sy = 8; sy <= 15; sy++) {
                chunk.setBlock(lx, h + sy, lz, sy === 13 ? BLOCK.GLOWSTONE : BLOCK.PLASTER_WHITE);
              }
            }
          }
        } else {
          // Archetype 3: Empty Neighborhood Park + Gazebo + Lone Oak Tree
          if (rx >= 13 && rx <= 17 && rz >= 13 && rz <= 17) {
            chunk.setBlock(lx, h, lz, BLOCK.COBBLESTONE);
            if ((rx === 13 || rx === 17) && (rz === 13 || rz === 17)) {
              for (let y = 1; y <= 3; y++) chunk.setBlock(lx, h + y, lz, BLOCK.OAK_PLANKS);
            }
            chunk.setBlock(lx, h + 4, lz, BLOCK.OAK_PLANKS);
            if (rx === 15 && rz === 15) chunk.setBlock(lx, h + 3, lz, BLOCK.GLOWSTONE);
          } else if (rx === 21 && rz === 21) {
            for (let y = 1; y <= 4; y++) chunk.setBlock(lx, h + y, lz, BLOCK.OAK_LOG);
            for (let dx = -1; dx <= 1; dx++) {
              chunk.setBlock(lx, h + 5, lz, BLOCK.OAK_LEAVES);
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // 7. THE GHOST SUBWAY
  //    Multi-Level Underground Transit Hub:
  //      - Barrel-Vaulted Station Cavern + Upper Ticket Mezzanine (y=40) with Turnstiles!
  //      - Walkable Tiled Staircases connecting Platform (y=33) <-> Mezzanine (y=40)
  //      - Abandoned Walk-Through Voxel Subway Train Cars stopped on Track 1!
  //      - Recessed Neon Ad Billboards, Vending Kiosks & Glowing EXIT Signs
  // =========================================================================
  function genMetroStation(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const PERIOD_X = 26;
    const PERIOD_Z = 24;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, PERIOD_X); // 0..25
        const rz = mod(wz, PERIOD_Z); // 0..23
        const carCellZ = Math.floor(wz / PERIOD_Z);

        chunk.setBlock(lx, 29, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 30, lz, BLOCK.CONCRETE);

        // X-Profile (0..25):
        // 0..6   = West Platform (spawn at x=1.5, y=34.2, z=1.5!)
        // 7..11  = Track 1 (with stopped derelict Walk-Through Subway Train Cars!)
        // 12..16 = Track 2 (open dark gravel/rail pit with glowing 3rd rail)
        // 17..23 = East Platform + Staircase up to Mezzanine
        // 24..25 = Tiled Station Outer Wall with Recessed Neon Billboards & Cross-Tunnels

        const inTrack1 = rx >= 7 && rx <= 11;
        const inTrack2 = rx >= 12 && rx <= 16;
        const inTracks = inTrack1 || inTrack2;
        const inOuterWall = rx >= 24 || rx === 0;

        // Barrel-vaulted ceiling height across station cavern (y=44..47)
        const archDist = Math.abs(rx - 12.5);
        const ceilY = archDist < 5 ? 47 : archDist < 9 ? 46 : 45;
        const isArchRib = rz % 8 === 0;
        chunk.setBlock(lx, ceilY, lz, isArchRib ? BLOCK.DARK_MARBLE : BLOCK.SUBWAY_TILE);
        chunk.setBlock(lx, ceilY + 1, lz, BLOCK.CONCRETE);

        if ((rx === 4 || rx === 12 || rx === 20) && (rz % 6 === 2 || rz % 6 === 3)) {
          chunk.setBlock(lx, ceilY, lz, BLOCK.FLUORESCENT);
        }

        // Upper Ticket Mezzanine Overpass Bridge at y=40 (spanning across tracks for rz in 0..7!)
        if (rz <= 7 && rx >= 1 && rx <= 23) {
          const isStairOpening = rx >= 19 && rx <= 21 && rz >= 1 && rz <= 7;
          if (!isStairOpening) {
            chunk.setBlock(lx, 40, lz, BLOCK.TERRACOTTA_TILE);
            if (rz === 7) chunk.setBlock(lx, 41, lz, BLOCK.GLASS); // Overlook railing above tracks!
            // Turnstile gates & Ticket Booth on Mezzanine!
            if (rz === 3 && rx >= 4 && rx <= 14) {
              chunk.setBlock(lx, 41, lz, (rx & 1) ? BLOCK.IRON_GRATE : BLOCK.AIR);
            }
            if (rx >= 15 && rx <= 17 && rz >= 2 && rz <= 4) {
              chunk.setBlock(lx, 41, lz, BLOCK.DARK_MARBLE);
              chunk.setBlock(lx, 42, lz, BLOCK.GLASS);
              chunk.setBlock(lx, 43, lz, BLOCK.EXIT_SIGN);
            }
          }
        }

        if (inOuterWall) {
          const isCrossPassage = rz >= 14 && rz <= 18;
          for (let y = 31; y < ceilY; y++) {
            if (isCrossPassage && y >= 34 && y <= 37) continue;
            if (isCrossPassage && y === 38 && rz === 16) {
              chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN);
            } else if (y >= 35 && y <= 37 && rz >= 8 && rz <= 11) {
              // Backlit Neon Subway Ad Billboard!
              chunk.setBlock(lx, y, lz, (carCellZ & 1) ? BLOCK.NEON_CYAN : BLOCK.NEON_PINK);
            } else {
              chunk.setBlock(lx, y, lz, BLOCK.SUBWAY_TILE);
            }
          }
          continue;
        }

        if (inTracks) {
          const isRail = rx === 8 || rx === 10 || rx === 13 || rx === 15;
          chunk.setBlock(lx, 31, lz, isRail ? BLOCK.RUSTED_METAL : BLOCK.GRAVEL);

          // Derelict Stopped Subway Train Car on Track 1 (rx in 7..11, rz in 2..20) in most cells!
          const hasCar = inTrack1 && rz >= 2 && rz <= 20 && mod(carCellZ, 3) !== 2;
          if (hasCar) {
            // Undercarriage bogies at y=32, car floor at y=33 (level with platform!), roof at y=37
            chunk.setBlock(lx, 32, lz, BLOCK.RUSTED_METAL);
            chunk.setBlock(lx, 33, lz, BLOCK.CHECKER_TILE);
            chunk.setBlock(lx, 37, lz, (rx === 9 && (rz === 6 || rz === 15)) ? BLOCK.FLUORESCENT : BLOCK.RUSTED_METAL);

            const onCarSide = rx === 7 || rx === 11;
            const onCarEnd = rz === 2 || rz === 20;
            const isOpenDoor = (rx === 7 && ((rz >= 5 && rz <= 6) || (rz >= 15 && rz <= 16))) ||
                               (onCarEnd && rx === 9);

            for (let y = 34; y <= 36; y++) {
              if (isOpenDoor && y <= 35) continue;
              if (onCarSide || onCarEnd) {
                const isWin = y === 35 && (rz % 3 !== 0);
                chunk.setBlock(lx, y, lz, isWin ? BLOCK.GLASS : (y === 34 ? BLOCK.NEON_CYAN : BLOCK.PLASTER_WHITE));
              } else if (y === 34 && rx === 10 && (rz >= 8 && rz <= 13)) {
                // Interior passenger bench
                chunk.setBlock(lx, y, lz, BLOCK.HOTEL_CARPET);
              }
            }
          }
        } else {
          // West & East Platforms (y=33)
          for (let y = 31; y <= 32; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          const isYellowEdge = rx === 6 || rx === 17;
          chunk.setBlock(lx, 33, lz, isYellowEdge ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);

          // Walkable Staircase on East Platform ascending from y=33 (rz=13) up to Mezzanine y=40 (rz=7)!
          if (rx >= 19 && rx <= 21 && rz >= 7 && rz <= 13) {
            const stepY = 33 + (13 - rz); // 33..39
            chunk.setBlock(lx, stepY, lz, BLOCK.SUBWAY_TILE);
            if (stepY > 33) chunk.setBlock(lx, stepY - 1, lz, BLOCK.CONCRETE);
          } else {
            // Platform columns, benches & glowing Vending Machines
            if ((rx === 3 || rx === 20) && rz === 10) {
              for (let y = 34; y < ceilY; y++) chunk.setBlock(lx, y, lz, BLOCK.DARK_MARBLE);
            } else if (rx === 3 && rz >= 15 && rz <= 17) {
              chunk.setBlock(lx, 34, lz, BLOCK.OAK_PLANKS);
            } else if (rx === 2 && rz === 21) {
              chunk.setBlock(lx, 34, lz, BLOCK.VENDING_MACHINE);
              chunk.setBlock(lx, 35, lz, BLOCK.VENDING_MACHINE);
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // 8. THE CHECKERBOARD VOID
  //    Surreal Escher & Vaporwave Monument Valley:
  //      - Multi-Tiered Terraced Plazas & Sunken Neon Reflection Pools
  //      - Greco-Roman Ruined White Colonnades & Dark Marble Obelisks
  //      - Criss-Crossing Escher Staircases, Skybridges & Floating Tesseracts
  // =========================================================================
  function genCheckerVoid(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const MACRO = 24;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const mx = Math.floor(wx / MACRO);
        const mz = Math.floor(wz / MACRO);
        const rx = mod(wx, MACRO);
        const rz = mod(wz, MACRO);
        const distSpawn = Math.hypot(wx - 1.5, wz - 1.5);

        // Stepped terrace elevation (spawn cell always at y=32)
        const n = world.contNoise.noise2(mx * 0.45, mz * 0.45);
        const terraceH = (mx === 0 && mz === 0) ? 32 : (n > 0.16 ? 36 : n < -0.16 ? 28 : 32);

        chunk.setBlock(lx, 24, lz, BLOCK.BEDROCK);
        for (let y = 25; y < terraceH; y++) {
          chunk.setBlock(lx, y, lz, y === terraceH - 1 ? BLOCK.DARK_MARBLE : BLOCK.CHECKER_TILE);
        }

        const feat = hash2D(mx, mz, seed ^ 801);
        const neon = ((mx + mz) & 1) === 0 ? BLOCK.NEON_CYAN : BLOCK.NEON_PINK;

        // Floor or Sunken Glowing Pool
        if (distSpawn > 5 && feat < 0.30 && rx >= 5 && rx <= 18 && rz >= 5 && rz <= 18) {
          const onRim = rx === 5 || rx === 18 || rz === 5 || rz === 18;
          chunk.setBlock(lx, terraceH - 1, lz, (rx === 11 || rz === 11) ? neon : BLOCK.DARK_MARBLE);
          chunk.setBlock(lx, terraceH, lz, onRim ? BLOCK.DARK_MARBLE : BLOCK.WATER);
        } else {
          chunk.setBlock(lx, terraceH, lz, BLOCK.CHECKER_TILE);
        }

        if (distSpawn < 3.0) continue;

        // 1. Classical Greco-Roman Colonnade Ruins & Broken Pediments
        if (feat >= 0.30 && feat < 0.58) {
          const onCol = (rx === 4 || rx === 19) && (rz % 4 === 0) && rz >= 4 && rz <= 20;
          if (onCol) {
            const brokenTop = 6 + ((hash2D(wx, wz, seed ^ 812) * 4) | 0);
            for (let dy = 1; dy <= brokenTop; dy++) chunk.setBlock(lx, terraceH + dy, lz, BLOCK.PLASTER_WHITE);
          }
          // Architrave beam connecting intact columns
          if ((rx === 4 || rx === 19) && rz >= 4 && rz <= 16) {
            chunk.setBlock(lx, terraceH + 8, lz, BLOCK.PLASTER_WHITE);
          }
        }

        // 2. Towering Dark Marble Obelisk with Glowing Neon Core
        if (feat >= 0.58 && feat < 0.78 && rx >= 10 && rx <= 13 && rz >= 10 && rz <= 13) {
          const isCore = rx >= 11 && rx <= 12 && rz >= 11 && rz <= 12;
          const topH = isCore ? 18 : 15;
          for (let dy = 1; dy <= topH; dy++) {
            chunk.setBlock(lx, terraceH + dy, lz, (isCore && (dy % 4 === 0 || dy >= 16)) ? neon : BLOCK.DARK_MARBLE);
          }
        }

        // 3. Escher Stairways & Elevated Skybridges connecting terraces (y=32 -> y=42)!
        if (rz >= 1 && rz <= 2 && rx >= 6 && rx <= 15) {
          const sy = terraceH + 1 + (rx - 6);
          chunk.setBlock(lx, sy, lz, BLOCK.CHECKER_TILE);
          chunk.setBlock(lx, sy - 1, lz, BLOCK.DARK_MARBLE);
        }
        if (rz >= 1 && rz <= 2 && rx >= 16 && rx <= 23) {
          chunk.setBlock(lx, terraceH + 10, lz, BLOCK.CHECKER_TILE);
          if (rz === 1) chunk.setBlock(lx, terraceH + 11, lz, neon);
        }

        // 4. Giant Neon Portals & Floating Glass Tesseracts Overhead
        if (rx === 12 && rz >= 7 && rz <= 16 && (mx === 0 && mz === 0 || feat < 0.30)) {
          if (rz === 7 || rz === 16) {
            for (let dy = 1; dy <= 11; dy++) chunk.setBlock(lx, terraceH + dy, lz, neon);
          } else {
            chunk.setBlock(lx, terraceH + 11, lz, neon);
          }
        }
        if (feat > 0.65 && rx >= 7 && rx <= 11 && rz >= 15 && rz <= 19) {
          for (let y = 50; y <= 54; y++) {
            const shell = rx === 7 || rx === 11 || rz === 15 || rz === 19 || y === 50 || y === 54;
            chunk.setBlock(lx, y, lz, shell ? BLOCK.GLASS : BLOCK.NEON_PINK);
          }
        }
      }
    }
  }

  // =========================================================================
  // 9. THE ENDLESS ARCHIVE
  //    Cathedral of Babel:
  //      - Grand 3-Story Octagonal Domed Reading Rotundas (Study Tables, Desk Lamps, Chandeliers)
  //      - Claustrophobic Multi-Aisle Book-Stack Labyrinths & Iron-Grate Catwalks
  //      - Wrap-Around Wooden Staircases connecting Galleries y=24, y=32, y=40
  // =========================================================================
  function genInfiniteLibrary(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const MACRO = 24;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const mx = Math.floor(wx / MACRO);
        const mz = Math.floor(wz / MACRO);
        const rx = mod(wx, MACRO);
        const rz = mod(wz, MACRO);
        const distSpawn = Math.hypot(wx - 1.5, wz - 1.5);

        const isRotunda = (mx === 0 && mz === 0) || ((mx + mz) & 1) === 0;

        chunk.setBlock(lx, 23, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 24, lz, ((rx + rz) % 6 === 0) ? BLOCK.DARK_MARBLE : BLOCK.OAK_PLANKS);

        if (isRotunda) {
          // Towering 3-Story Octagonal Cathedral Reading Hall!
          const dx = Math.abs(rx - 11.5);
          const dz = Math.abs(rz - 11.5);
          const octDist = Math.max(dx, dz) + Math.min(dx, dz) * 0.42;
          const inWell = octDist < 6.8;

          // Gallery floors at y=32 (spawn level!) and y=40 around the octagonal well
          if (!inWell) {
            chunk.setBlock(lx, 32, lz, rx <= 2 || rz <= 2 ? BLOCK.DARK_MARBLE : BLOCK.OAK_PLANKS);
            chunk.setBlock(lx, 40, lz, BLOCK.IRON_GRATE); // Upper steel-grate archive catwalk!
            if (Math.abs(octDist - 7.1) < 0.6 && distSpawn > 2.5) {
              chunk.setBlock(lx, 33, lz, BLOCK.OAK_PLANKS); // Mezzanine balustrade
              chunk.setBlock(lx, 41, lz, BLOCK.OAK_PLANKS);
            }
          }

          // Ground-floor (y=24) & Mezzanine (y=32) long mahogany study tables with glowing banker lamps!
          if (inWell && (rx === 9 || rx === 14) && rz >= 8 && rz <= 15) {
            chunk.setBlock(lx, 25, lz, BLOCK.OAK_PLANKS);
            if (rz === 10 || rz === 13) chunk.setBlock(lx, 26, lz, BLOCK.TORCH);
          }

          // Towering perimeter Bookshelf Walls & Mahogany Columns
          const isOuterWall = (rx === 0 || rz === 0);
          const isArchDoor = (rx === 0 && rz >= 9 && rz <= 14) || (rz === 0 && rx >= 9 && rx <= 14);
          const isPillar = (rx === 4 || rx === 19) && (rz === 4 || rz === 19);

          for (let y = 25; y <= 49; y++) {
            if (isPillar) {
              chunk.setBlock(lx, y, lz, BLOCK.OAK_LOG);
            } else if (isOuterWall) {
              if (isArchDoor && ((y >= 25 && y <= 28) || (y >= 33 && y <= 36) || (y >= 41 && y <= 44))) continue;
              chunk.setBlock(lx, y, lz, (y === 32 || y === 40 || y >= 48) ? BLOCK.OAK_LOG : BLOCK.BOOKSHELF);
            }
          }

          // Walkable Staircases connecting y=24 <-> y=32 <-> y=40!
          if (rx === 3 && rz >= 6 && rz <= 13) {
            const sy = 32 + (rz - 6); // 32..39 -> climbs to y=40
            chunk.setBlock(lx, sy, lz, BLOCK.OAK_PLANKS);
          }
          if (rz === 3 && rx >= 6 && rx <= 13) {
            const sy = 32 - (rx - 6); // 32..25 -> descends to y=24
            chunk.setBlock(lx, sy, lz, BLOCK.OAK_PLANKS);
          }

          // Grand Hanging Chandelier + Stained Skylight Dome at y=50..52
          const domeY = octDist < 5 ? 52 : 50;
          chunk.setBlock(lx, domeY, lz, octDist < 2.6 ? BLOCK.SKYLIGHT : BLOCK.OAK_PLANKS);
          if (rx >= 11 && rx <= 12 && rz >= 11 && rz <= 12) {
            for (let y = 37; y < domeY; y++) {
              chunk.setBlock(lx, y, lz, (y === 37 || y === 43) ? BLOCK.GLOWSTONE : BLOCK.IRON_GRATE);
            }
          }
        } else {
          // Claustrophobic Multi-Aisle Book-Stack Labyrinth!
          chunk.setBlock(lx, 32, lz, (rx % 4 === 2) ? BLOCK.IRON_GRATE : BLOCK.OAK_PLANKS);
          chunk.setBlock(lx, 40, lz, BLOCK.IRON_GRATE);
          chunk.setBlock(lx, 48, lz, BLOCK.OAK_PLANKS);

          // Parallel towering bookshelf stacks every 4 blocks with irregular cross-gaps
          const inStack = (rx % 4 === 0) && !(rz >= 10 && rz <= 13) && !(rz === (hash2D(mx + rx, mz, seed ^ 912) * 20 | 0));
          if (inStack) {
            for (let y = 25; y <= 47; y++) {
              if (y === 32 || y === 40) continue;
              chunk.setBlock(lx, y, lz, (y % 6 === 0) ? BLOCK.OAK_LOG : BLOCK.BOOKSHELF);
            }
          }
          if (rx % 8 === 2 && rz % 8 === 4) {
            chunk.setBlock(lx, 39, lz, BLOCK.GLOWSTONE);
            chunk.setBlock(lx, 47, lz, BLOCK.GLOWSTONE);
          }
        }
      }
    }
  }

  // =========================================================================
  // 10. BRUTALIST MEGASTRUCTURE
  //     BLAME! / Control Cyclopean Concrete Abyss:
  //       - Multi-Elevation Intersecting Concrete Causeways (y=44, y=60) & Slung Steel-Grate Catwalks (y=36)
  //       - Diagonal Flying Buttresses & Grand Exterior Cliffside Staircases
  //       - Colossal Hollow Cylindrical Reactor Silos with Glowing Vertical Cores & EXIT Hatches
  // =========================================================================
  function genBrutalistMonolith(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const CELL = 32;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const gx = Math.floor(wx / CELL);
        const gz = Math.floor(wz / CELL);
        const rx = mod(wx, CELL);
        const rz = mod(wz, CELL);

        // Deep abyss floor far below
        chunk.setBlock(lx, 6, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 7, lz, BLOCK.CONCRETE);

        // 1. Main Brutalist Causeways (y=44, spawn at 1.5, 45.2, 1.5) & Upper Aqueducts (y=60)
        const onBridgeX = rz <= 4;
        const onBridgeZ = rx <= 4;
        if (onBridgeX || onBridgeZ) {
          const isCenterGrate = (rx === 2 && !onBridgeX) || (rz === 2 && !onBridgeZ);
          chunk.setBlock(lx, 44, lz, isCenterGrate ? BLOCK.IRON_GRATE : BLOCK.CONCRETE);
          chunk.setBlock(lx, 60, lz, BLOCK.CONCRETE);

          // Heavy brutalist concrete parapet walls + recessed strip lights
          const isOuter = (onBridgeX && !onBridgeZ && (rz === 0 || rz === 4)) ||
                          (onBridgeZ && !onBridgeX && (rx === 0 || rx === 4));
          if (isOuter) {
            chunk.setBlock(lx, 45, lz, (rx % 8 === 0 || rz % 8 === 0) ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);
            chunk.setBlock(lx, 61, lz, BLOCK.CONCRETE);
          }
          // Underslung maintenance steel-grate catwalk & HVAC pipe trunk at y=37 beneath main bridge!
          chunk.setBlock(lx, 37, lz, BLOCK.IRON_GRATE);
          if (rx === 2 || rz === 2) chunk.setBlock(lx, 42, lz, BLOCK.VENT_DUCT);
          if ((rx === 1 && rz % 10 === 0) || (rz === 1 && rx % 10 === 0)) {
            chunk.setBlock(lx, 44, lz, BLOCK.SKYLIGHT);
          }
        }

        // Walkable Exterior Monumental Staircase climbing from Main Bridge (y=44) up to Upper Bridge (y=60)!
        if (rz >= 5 && rz <= 6 && rx >= 6 && rx <= 21) {
          const sy = 44 + (rx - 5); // 45..60
          chunk.setBlock(lx, sy, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, sy - 1, lz, BLOCK.CONCRETE);
          if (rz === 6) chunk.setBlock(lx, sy + 1, lz, BLOCK.IRON_GRATE);
        }
        // Staircase descending from Main Bridge (y=44) down to Underslung Catwalk (y=37)
        if (rx >= 5 && rx <= 6 && rz >= 6 && rz <= 12) {
          const sy = 44 - (rz - 5); // 43..37
          chunk.setBlock(lx, sy, lz, BLOCK.IRON_GRATE);
        }

        // Diagonal Flying Concrete Buttress Struts spanning across the abyss!
        if (Math.abs(rx - rz) <= 1 && rx >= 6 && rx <= 28) {
          const by = 22 + rx;
          chunk.setBlock(lx, by, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, by - 1, lz, BLOCK.CONCRETE);
        }

        // 2. Colossal Reactor Silo OR Brutalist Cathedral Monolith in each quadrant (rx in 9..28, rz in 9..28)
        const isSilo = ((gx + gz) & 1) !== 0;
        const towerTop = 70 + Math.floor(hash2D(gx, gz, seed ^ 1001) * 24);

        if (isSilo) {
          // Giant Cylindrical Concrete Reactor Silo with Glowing Central Energy Conduit!
          const dSilo = Math.hypot(rx - 18.5, rz - 18.5);
          if (dSilo <= 9.5) {
            const onShell = dSilo >= 7.8;
            const onCore = dSilo <= 1.8;
            const onCatwalk = (Math.abs(rx - 18.5) <= 1.2 || Math.abs(rz - 18.5) <= 1.2);
            const isDoor = rx <= 11 && Math.abs(rz - 18.5) <= 1.8;

            for (let y = 8; y <= towerTop; y++) {
              if (onCore) {
                chunk.setBlock(lx, y, lz, (y % 5 === 0) ? BLOCK.SKYLIGHT : BLOCK.RUSTED_METAL);
              } else if (onShell) {
                if (isDoor && ((y >= 45 && y <= 48) || (y >= 38 && y <= 40))) continue;
                if (isDoor && y === 49) { chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN); continue; }
                const slit = (y % 12 >= 4 && y % 12 <= 9) && (Math.abs(rx - 18.5) <= 1.0 || Math.abs(rz - 18.5) <= 1.0);
                if (!slit) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
              } else if ((y === 44 || y === 37 || y === 60) && onCatwalk) {
                chunk.setBlock(lx, y, lz, BLOCK.IRON_GRATE);
              }
            }
          }
          // Connecting bridge spur into Silo entrance at y=44 & y=37
          if (rx >= 5 && rx <= 11 && rz >= 17 && rz <= 20) {
            chunk.setBlock(lx, 44, lz, BLOCK.CONCRETE);
            chunk.setBlock(lx, 37, lz, BLOCK.IRON_GRATE);
          }
        } else if (rx >= 10 && rx <= 27 && rz >= 10 && rz <= 27) {
          // Stepped Coffered Brutalist Tower with Cantilevered Overhangs
          const onShell = rx === 10 || rx === 27 || rz === 10 || rz === 27;
          const isSlit = rx === 15 || rx === 22 || rz === 15 || rz === 22;
          const isDoor = rx === 10 && rz >= 17 && rz <= 20;

          for (let y = 8; y <= towerTop; y++) {
            if (onShell) {
              if (isDoor && y >= 45 && y <= 49) continue;
              if (isDoor && y === 50) { chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN); continue; }
              if (isSlit && ((y >= 47 && y <= 57) || (y >= 63 && y <= 75))) continue;
              chunk.setBlock(lx, y, lz, (y % 16 === 0) ? BLOCK.DARK_MARBLE : BLOCK.CONCRETE);
            } else if (y === 44 || y === 60 || y === towerTop) {
              const inChasm = rx >= 15 && rx <= 22 && rz >= 15 && rz <= 22;
              if (!inChasm) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
            }
          }
          if (rx >= 5 && rx <= 9 && rz >= 17 && rz <= 20) {
            chunk.setBlock(lx, 44, lz, BLOCK.CONCRETE);
          }
        }
      }
    }
  }

  function generateLiminalChunk(world, chunk, realmId) {
    switch (realmId) {
      case 'backrooms':          return genBackrooms(world, chunk);
      case 'poolrooms':          return genPoolrooms(world, chunk);
      case 'endless_mall':       return genEndlessMall(world, chunk);
      case 'infinite_hotel':     return genInfiniteHotel(world, chunk);
      case 'parking_garage':     return genParkingGarage(world, chunk);
      case 'suburbia':           return genSuburbia(world, chunk);
      case 'metro_station':      return genMetroStation(world, chunk);
      case 'checker_void':       return genCheckerVoid(world, chunk);
      case 'infinite_library':   return genInfiniteLibrary(world, chunk);
      case 'brutalist_monolith': return genBrutalistMonolith(world, chunk);
      default:                   return genBackrooms(world, chunk);
    }
  }

  function getSafeSpawn(world, realmId) {
    const meta = REALMS[realmId] || REALMS.overworld;
    if (meta.spawnY !== null) {
      return { x: 1.5, y: meta.spawnY, z: 1.5 };
    }
    const sy = world.getSurfaceHeight(1, 1);
    return { x: 1.5, y: sy + 1.5, z: 1.5 };
  }

  VC.liminal = {
    LIMINAL_KEYS,
    REALMS,
    pickRealmFromSeed,
    generateLiminalChunk,
    getSafeSpawn,
  };
})(window.VC || (window.VC = {}));
