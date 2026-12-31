'use strict';

(function (VC) {
  const { BLOCK, CHUNK_SIZE, CHUNK_HEIGHT } = VC;
  const { hash2D, hash3D } = VC.math;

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
      atmosphere: null, // uses standard dynamic day/night sky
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
        fogEnd: 23,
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
        fogEnd: 28,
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
        sunBright: 0.14,
        ambientMin: 0.032,
        horrorGrade: 0.88,
        gradeTint: [0.90, 0.88, 1.05],
        zenith: [0.04, 0.04, 0.08],
        horizon: [0.09, 0.07, 0.12],
        fogColor: [0.06, 0.055, 0.09],
        fogStart: 5,
        fogEnd: 26,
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
        sunBright: 0.06,
        ambientMin: 0.022,
        horrorGrade: 0.94,
        gradeTint: [1.08, 0.86, 0.74],
        zenith: [0.02, 0.01, 0.01],
        horizon: [0.05, 0.03, 0.02],
        fogColor: [0.04, 0.025, 0.02],
        fogStart: 3,
        fogEnd: 20,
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
        sunBright: 0.06,
        ambientMin: 0.022,
        horrorGrade: 0.96,
        gradeTint: [0.84, 0.92, 0.98],
        zenith: [0.02, 0.025, 0.03],
        horizon: [0.05, 0.055, 0.065],
        fogColor: [0.04, 0.045, 0.055],
        fogStart: 3,
        fogEnd: 21,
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
        fogEnd: 36,
        starVis: 0.25,
        sunsetGlow: 0,
      },
      spawnY: null, // surface height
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
        sunBright: 0.08,
        ambientMin: 0.025,
        horrorGrade: 0.94,
        gradeTint: [0.82, 1.04, 0.92],
        zenith: [0.02, 0.04, 0.04],
        horizon: [0.05, 0.08, 0.07],
        fogColor: [0.04, 0.065, 0.06],
        fogStart: 4,
        fogEnd: 23,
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
        sunBright: 0.22,
        ambientMin: 0.04,
        horrorGrade: 0.78,
        gradeTint: [1.02, 0.84, 1.08],
        zenith: [0.04, 0.02, 0.10],
        horizon: [0.18, 0.07, 0.20],
        fogColor: [0.14, 0.06, 0.16],
        fogStart: 7,
        fogEnd: 34,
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
        sunBright: 0.06,
        ambientMin: 0.022,
        horrorGrade: 0.92,
        gradeTint: [1.08, 0.90, 0.74],
        zenith: [0.03, 0.02, 0.015],
        horizon: [0.06, 0.04, 0.025],
        fogColor: [0.05, 0.035, 0.02],
        fogStart: 3,
        fogEnd: 22,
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
        fogEnd: 28,
        starVis: 0,
        sunsetGlow: 0,
      },
      spawnY: 45.2,
    },
  };

  // Exact 50% Regular Overworld / 50% one of the 10 Liminal Spaces when choice === 'auto'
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

  // 1. Level 0 — The Backrooms (Yellow wallpaper maze, damp carpet, humming fluorescent drop-ceiling)
  function genBackrooms(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const CELL = 8;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const gx = Math.floor(wx / CELL);
        const gz = Math.floor(wz / CELL);
        const rx = mod(wx, CELL);
        const rz = mod(wz, CELL);

        // Bedrock base + concrete subfloor + damp carpet
        chunk.setBlock(lx, 30, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 31, lz, BLOCK.CONCRETE);
        chunk.setBlock(lx, 32, lz, BLOCK.DAMP_CARPET);

        // Ceiling with sparse humming fluorescent light panels (many burned out for horror chiaroscuro!)
        const isLightTile = (rx === 3 || rx === 4) && (rz === 3 || rz === 4);
        const lightOn = (gx === 0 && gz === 0) || hash2D(gx, gz, seed ^ 101) > 0.44;
        chunk.setBlock(lx, 37, lz, (isLightTile && lightOn) ? BLOCK.FLUORESCENT : BLOCK.CEILING_TILE);
        chunk.setBlock(lx, 38, lz, BLOCK.CONCRETE);

        // Keep spawn room open
        const isSpawnCell = gx === 0 && gz === 0;
        if (isSpawnCell) continue;

        let wall = false;
        // Partition walls on cell edges with guaranteed wide doorways
        if (rx === 0) {
          const hasWall = hash2D(gx, gz, seed ^ 102) < 0.56;
          const isDoor = rz >= 3 && rz <= 5 && hash2D(gx, gz, seed ^ 103) < 0.72;
          if (hasWall && !isDoor) wall = true;
        }
        if (rz === 0) {
          const hasWall = hash2D(gx, gz, seed ^ 104) < 0.56;
          const isDoor = rx >= 3 && rx <= 5 && hash2D(gx, gz, seed ^ 105) < 0.72;
          if (hasWall && !isDoor) wall = true;
        }

        // Occasional interior pillars or half-dividers
        const feat = hash2D(gx, gz, seed ^ 106);
        if (!wall && feat < 0.22 && (rx === 4 && rz === 4)) {
          wall = true;
        } else if (!wall && feat >= 0.22 && feat < 0.36 && rx === 4 && rz >= 2 && rz <= 5) {
          wall = true;
        }

        if (wall) {
          for (let y = 33; y <= 36; y++) chunk.setBlock(lx, y, lz, BLOCK.WALLPAPER);
        }
      }
    }
  }

  // 2. Level 37 — The Poolrooms (Glossy white ceramic basins, turquoise water, arches, skylights)
  function genPoolrooms(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const CELL = 12;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const gx = Math.floor(wx / CELL);
        const gz = Math.floor(wz / CELL);
        const rx = mod(wx, CELL);
        const rz = mod(wz, CELL);

        chunk.setBlock(lx, 27, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 28, lz, BLOCK.POOL_TILE);
        chunk.setBlock(lx, 29, lz, BLOCK.POOL_TILE);

        const roomType = hash2D(gx, gz, seed ^ 201);
        const isWalkway = (rx <= 1 || rx >= CELL - 1 || rz <= 1 || rz >= CELL - 1) || (gx === 0 && gz === 0 && rx <= 3 && rz <= 3);

        if (isWalkway) {
          for (let y = 30; y <= 32; y++) chunk.setBlock(lx, y, lz, BLOCK.POOL_TILE);
        } else {
          // Sunken pool basin with shallow steps or deeper turquoise water
          const isStep = (rx === 2 || rx === CELL - 2 || rz === 2 || rz === CELL - 2) && roomType < 0.6;
          if (isStep) {
            chunk.setBlock(lx, 30, lz, BLOCK.POOL_TILE);
            chunk.setBlock(lx, 31, lz, BLOCK.WATER);
            chunk.setBlock(lx, 32, lz, BLOCK.WATER);
          } else {
            chunk.setBlock(lx, 30, lz, BLOCK.WATER);
            chunk.setBlock(lx, 31, lz, BLOCK.WATER);
            chunk.setBlock(lx, 32, lz, BLOCK.WATER);
          }
        }

        // Tiled columns & arched walls between pool chambers
        const isCornerPillar = (rx === 0 || rx === CELL - 1) && (rz === 0 || rz === CELL - 1);
        const wallX = rx === 0 && hash2D(gx, gz, seed ^ 202) < 0.58;
        const wallZ = rz === 0 && hash2D(gx, gz, seed ^ 203) < 0.58;
        const archOpenZ = rz >= 4 && rz <= 7;
        const archOpenX = rx >= 4 && rx <= 7;

        for (let y = 33; y <= 41; y++) {
          let solid = isCornerPillar;
          if (wallX) {
            const archTop = y >= 39 && (rz === 4 || rz === 7);
            if (!archOpenZ || y >= 40 || archTop) solid = true;
          }
          if (wallZ) {
            const archTop = y >= 39 && (rx === 4 || rx === 7);
            if (!archOpenX || y >= 40 || archTop) solid = true;
          }
          // Central island pillar in some basins
          if (!solid && roomType > 0.72 && (rx === 5 || rx === 6) && (rz === 5 || rz === 6)) {
            solid = true;
          }
          if (solid) chunk.setBlock(lx, y, lz, BLOCK.POOL_TILE);
        }

        // Vaulted tiled ceiling with bright atrium skylights
        const isSkylight = rx >= 4 && rx <= 7 && rz >= 4 && rz <= 7;
        if (isSkylight) {
          // Open lightwell in some rooms, glowing skylight diffuser in others
          if (roomType < 0.45) {
            chunk.setBlock(lx, 42, lz, BLOCK.SKYLIGHT);
          } else {
            chunk.setBlock(lx, 42, lz, BLOCK.AIR);
          }
        } else {
          chunk.setBlock(lx, 42, lz, BLOCK.POOL_TILE);
        }
      }
    }
  }

  // 3. The Dead Mall (Abandoned 90s two-story atrium, terrazzo floors, empty storefronts, neon)
  function genEndlessMall(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const PERIOD = 24;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, PERIOD);
        const rz = mod(wz, PERIOD);
        const cellX = Math.floor(wx / PERIOD);
        const cellZ = Math.floor(wz / PERIOD);

        chunk.setBlock(lx, 30, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 31, lz, BLOCK.CONCRETE);
        chunk.setBlock(lx, 32, lz, BLOCK.MALL_TILE);

        // Main wide concourses along X (rz in 0..9) and Z (rx in 0..9)
        const inConcourseX = rz < 10;
        const inConcourseZ = rx < 10;
        const inAtrium = inConcourseX || inConcourseZ;

        // Upper-level balcony rim (y = 38) along concourse sides
        if (inAtrium) {
          const isBalcony = (inConcourseX && !inConcourseZ && (rz === 0 || rz === 1 || rz === 8 || rz === 9)) ||
                            (inConcourseZ && !inConcourseX && (rx === 0 || rx === 1 || rx === 8 || rx === 9));
          if (isBalcony) {
            chunk.setBlock(lx, 38, lz, BLOCK.MALL_TILE);
            const isRail = rz === 1 || rz === 8 || rx === 1 || rx === 8;
            if (isRail) chunk.setBlock(lx, 39, lz, BLOCK.GLASS);
          }

          // Center atrium planter + lone indoor tree every 24 blocks
          if (rx >= 4 && rx <= 6 && rz >= 4 && rz <= 6 && !(cellX === 0 && cellZ === 0)) {
            if (rx === 5 && rz === 5) {
              chunk.setBlock(lx, 33, lz, BLOCK.DIRT);
              chunk.setBlock(lx, 34, lz, BLOCK.OAK_LOG);
              chunk.setBlock(lx, 35, lz, BLOCK.OAK_LOG);
              chunk.setBlock(lx, 36, lz, BLOCK.OAK_LEAVES);
            } else {
              chunk.setBlock(lx, 33, lz, BLOCK.BRICKS);
            }
          }

          // Glass skylight roof over atrium
          const isRib = (rx % 6 === 0) || (rz % 6 === 0);
          chunk.setBlock(lx, 45, lz, isRib ? BLOCK.PLASTER_WHITE : BLOCK.SKYLIGHT);
        } else {
          // Empty two-story retail storefronts facing the concourse
          const onFace = rx === 10 || rx === PERIOD - 1 || rz === 10 || rz === PERIOD - 1;
          const neonBlock = ((cellX + cellZ) & 1) === 0 ? BLOCK.NEON_CYAN : BLOCK.NEON_PINK;

          // Ground floor shop & second floor shop
          chunk.setBlock(lx, 38, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 44, lz, BLOCK.CEILING_TILE);
          chunk.setBlock(lx, 45, lz, BLOCK.CONCRETE);
          if ((rx === 17 && rz === 17) || (rx === 14 && rz === 14)) {
            chunk.setBlock(lx, 37, lz, BLOCK.FLUORESCENT);
            chunk.setBlock(lx, 44, lz, BLOCK.FLUORESCENT);
          }

          if (onFace) {
            const isDoor = (rx === 16 || rx === 17 || rz === 16 || rz === 17);
            for (let y = 33; y <= 44; y++) {
              if (y === 37 || y === 43) {
                chunk.setBlock(lx, y, lz, neonBlock);
              } else if (isDoor && (y <= 35 || (y >= 39 && y <= 41))) {
                chunk.setBlock(lx, y, lz, BLOCK.AIR);
              } else if (y === 34 || y === 35 || y === 40 || y === 41) {
                chunk.setBlock(lx, y, lz, BLOCK.GLASS);
              } else {
                chunk.setBlock(lx, y, lz, BLOCK.PLASTER_WHITE);
              }
            }
          } else if (rx === 17 && hash2D(cellX, cellZ, seed ^ 301) < 0.7) {
            // Interior divider wall between shops
            for (let y = 33; y <= 43; y++) {
              if (y !== 38) chunk.setBlock(lx, y, lz, BLOCK.PLASTER_WHITE);
            }
          }
        }
      }
    }
  }

  // 4. Level 5 — The Endless Hotel (Burgundy carpet, vintage hallways, identical rooms, warm sconces)
  function genInfiniteHotel(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const PERIOD = 16;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, PERIOD);
        const rz = mod(wz, PERIOD);

        chunk.setBlock(lx, 30, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 31, lz, BLOCK.OAK_PLANKS);
        chunk.setBlock(lx, 32, lz, BLOCK.HOTEL_CARPET);
        chunk.setBlock(lx, 37, lz, BLOCK.CEILING_TILE);
        chunk.setBlock(lx, 38, lz, BLOCK.OAK_PLANKS);

        // Main intersecting corridors: rx in [0..3] or rz in [0..3]
        const inHall = rx <= 3 || rz <= 3;

        if (inHall) {
          // Warm glowing ceiling sconces spaced down the hallway center
          if ((rx === 1 && rz === 8) || (rz === 1 && rx === 8) || (rx === 1 && rz === 1)) {
            chunk.setBlock(lx, 37, lz, BLOCK.GLOWSTONE);
          }
        } else {
          // Hotel rooms flanking corridors
          const isWall = rx === 4 || rx === 15 || rz === 4 || rz === 15 || rx === 10;
          const isDoor = (rx === 4 && (rz === 7 || rz === 12)) || (rz === 4 && rx === 7);

          if (isWall) {
            for (let y = 33; y <= 36; y++) {
              if (isDoor && y <= 34) {
                chunk.setBlock(lx, y, lz, BLOCK.AIR);
              } else {
                chunk.setBlock(lx, y, lz, BLOCK.HOTEL_WALL);
              }
            }
          } else {
            // Identical sparse furniture inside each room
            if ((rx === 8 && rz === 8) || (rx === 13 && rz === 12)) {
              chunk.setBlock(lx, 33, lz, BLOCK.OAK_PLANKS);
              chunk.setBlock(lx, 34, lz, BLOCK.TORCH);
            } else if (rx === 6 && rz === 13) {
              chunk.setBlock(lx, 33, lz, BLOCK.BOOKSHELF);
              chunk.setBlock(lx, 34, lz, BLOCK.BOOKSHELF);
            }
          }
        }
      }
    }
  }

  // 5. Level 1 — Endless Parking Deck (Stacked concrete levels, hazard pillars, ramps, dim tubes)
  function genParkingGarage(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const GRID = 10;
    const DECKS = [24, 32, 40];

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, GRID);
        const rz = mod(wz, GRID);
        const gx = Math.floor(wx / GRID);
        const gz = Math.floor(wz / GRID);

        chunk.setBlock(lx, 22, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 23, lz, BLOCK.CONCRETE);

        const isPillar = (rx === 4 || rx === 5) && (rz === 4 || rz === 5) && !(gx === 0 && gz === 0);
        const isRoad = rx <= 2 || rz <= 2;
        const isRampZone = gx === 1 && gz === 0 && rx >= 1 && rx <= 3 && rz >= 1 && rz <= 8;

        for (let d = 0; d < DECKS.length; d++) {
          const fy = DECKS[d];
          const cy = fy + 7;

          // Floor
          if (!isRampZone || d === 0) {
            chunk.setBlock(lx, fy, lz, isRoad ? BLOCK.ASPHALT : BLOCK.CONCRETE);
          }

          // Pillars with yellow/black hazard trim at bumper height
          if (isPillar) {
            for (let y = fy + 1; y <= cy; y++) {
              chunk.setBlock(lx, y, lz, y === fy + 2 ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);
            }
          }

          // Concrete divider barriers between parking bays
          if (!isPillar && rz === 5 && (rx === 6 || rx === 7 || rx === 8) && hash2D(gx, gz, seed ^ (500 + d)) < 0.45) {
            chunk.setBlock(lx, fy + 1, lz, BLOCK.CONCRETE);
          }

          // Sparse fluorescent strips in concrete ceiling
          const isTube = rx === 1 && (rz === 2 || rz === 3 || rz === 7 || rz === 8);
          const lit = hash2D(gx, gz, seed ^ (520 + d)) > 0.25;
          if (d === DECKS.length - 1) {
            chunk.setBlock(lx, cy + 1, lz, (isTube && lit) ? BLOCK.FLUORESCENT : BLOCK.CONCRETE);
          } else if (isTube && lit && !isRampZone) {
            chunk.setBlock(lx, cy, lz, BLOCK.FLUORESCENT);
          }
        }

        // Smooth concrete drive ramp between Deck A (24) -> Deck B (32) -> Deck C (40)
        if (isRampZone) {
          const stepH = rz; // 1..8
          chunk.setBlock(lx, 24 + stepH, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 32 + stepH, lz, BLOCK.CONCRETE);
          if (rx === 1 || rx === 3) {
            chunk.setBlock(lx, 25 + stepH, lz, BLOCK.HAZARD_STRIPE);
            chunk.setBlock(lx, 33 + stepH, lz, BLOCK.HAZARD_STRIPE);
          }
        }
      }
    }
  }

  // 6. Level 94 — Dreamcore Suburbia (Uncannily smooth green hills, empty roads, identical houses)
  function genSuburbia(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const BLOCK_SIZE = 28;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, BLOCK_SIZE);
        const rz = mod(wz, BLOCK_SIZE);
        const inRoad = rx < 5 || rz < 5;

        // Uncannily smooth rolling sine/perlin lawn hills (flattened near roads & houses)
        const hill = Math.sin(wx * 0.045) * 2.2 + Math.cos(wz * 0.045) * 2.2 + world.contNoise.noise2(wx * 0.02, wz * 0.02) * 3;
        const isHouseLot = rx >= 10 && rx <= 18 && rz >= 10 && rz <= 18;
        const h = (inRoad || isHouseLot) ? 32 : Math.floor(32 + Math.max(0, hill));

        chunk.setBlock(lx, 0, lz, BLOCK.BEDROCK);
        for (let y = 1; y < h; y++) chunk.setBlock(lx, y, lz, y >= h - 2 ? BLOCK.DIRT : BLOCK.STONE);

        if (inRoad) {
          const isCurb = rx === 0 || rx === 4 || rz === 0 || rz === 4;
          const isStripe = (rx === 2 && (rz & 3) < 2) || (rz === 2 && (rx & 3) < 2);
          chunk.setBlock(lx, h, lz, isCurb ? BLOCK.CONCRETE : isStripe ? BLOCK.PLASTER_WHITE : BLOCK.ASPHALT);
        } else {
          chunk.setBlock(lx, h, lz, BLOCK.GRASS);
        }

        // Identical uncanny minimal white-plaster suburban houses on every single lot
        if (rx >= 11 && rx <= 17 && rz >= 11 && rz <= 17) {
          const hx = rx - 11; // 0..6
          const hz = rz - 11; // 0..6
          chunk.setBlock(lx, h, lz, BLOCK.OAK_PLANKS);
          const onWall = hx === 0 || hx === 6 || hz === 0 || hz === 6;
          for (let dy = 1; dy <= 4; dy++) {
            if (onWall) {
              const isDoor = hz === 0 && hx === 3 && dy <= 2;
              const isWin = dy === 2 && ((hx === 1 || hx === 5) && (hz === 0 || hz === 6) || (hz === 3 && (hx === 0 || hx === 6)));
              chunk.setBlock(lx, h + dy, lz, isDoor ? BLOCK.AIR : isWin ? BLOCK.GLASS : BLOCK.PLASTER_WHITE);
            }
          }
          // Pitched minimal brick roof
          const distEdge = Math.min(hx, 6 - hx);
          chunk.setBlock(lx, h + 5 + distEdge, lz, BLOCK.BRICKS);
          if (hx === 3 && hz === 3) {
            chunk.setBlock(lx, h + 4, lz, BLOCK.FLUORESCENT);
          }
        }
      }
    }
  }

  // 7. The Ghost Subway (Glossy white tile tunnels, yellow safety edges, twin empty tracks)
  function genMetroStation(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const PERIOD_X = 20;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, PERIOD_X);
        const rz = mod(wz, 16);

        chunk.setBlock(lx, 29, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 30, lz, BLOCK.CONCRETE);

        // Layout across X (0..19):
        // 0..5 = Main Platform (spawn at x=0..5), 6..11 = Twin sunken rail tracks, 12..17 = Opposite platform, 18..19 = Tiled dividing wall with cross-passages
        const isTrack = rx >= 6 && rx <= 11;
        const isDivWall = rx >= 18;

        if (isTrack) {
          // Ballast + steel-stone rail lines
          const isRail = rx === 7 || rx === 10;
          chunk.setBlock(lx, 31, lz, isRail ? BLOCK.STONE : BLOCK.GRAVEL);
          // Vaulted tunnel ceiling
          chunk.setBlock(lx, 39, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 40, lz, BLOCK.CONCRETE);
        } else if (isDivWall) {
          chunk.setBlock(lx, 31, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 32, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 33, lz, BLOCK.CONCRETE);
          const isPassage = rz >= 6 && rz <= 9;
          for (let y = 34; y <= 38; y++) {
            if (!isPassage || y >= 37) chunk.setBlock(lx, y, lz, BLOCK.SUBWAY_TILE);
          }
          chunk.setBlock(lx, 39, lz, BLOCK.CONCRETE);
        } else {
          // Platforms at y = 33
          chunk.setBlock(lx, 31, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 32, lz, BLOCK.CONCRETE);
          const isSafetyEdge = rx === 5 || rx === 12;
          chunk.setBlock(lx, 33, lz, isSafetyEdge ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);

          // Support columns & wooden waiting benches
          if ((rx === 2 || rx === 15) && rz === 0) {
            for (let y = 34; y <= 38; y++) chunk.setBlock(lx, y, lz, BLOCK.SUBWAY_TILE);
          } else if ((rx === 2 || rx === 15) && rz >= 5 && rz <= 8) {
            chunk.setBlock(lx, 34, lz, BLOCK.OAK_PLANKS);
          }

          // Overhead fluorescent strip lighting
          const isLight = (rx === 3 || rx === 14) && (rz % 4 === 1 || rz % 4 === 2);
          chunk.setBlock(lx, 39, lz, isLight ? BLOCK.FLUORESCENT : BLOCK.SUBWAY_TILE);
          chunk.setBlock(lx, 40, lz, BLOCK.CONCRETE);
        }
      }
    }
  }

  // 8. The Checkerboard Void (Infinite surreal B&W plaza, neon vaporwave arches, impossible stairs)
  function genCheckerVoid(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const CELL = 20;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const gx = Math.floor(wx / CELL);
        const gz = Math.floor(wz / CELL);
        const rx = mod(wx, CELL);
        const rz = mod(wz, CELL);

        chunk.setBlock(lx, 29, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 30, lz, BLOCK.CHECKER_TILE);
        chunk.setBlock(lx, 31, lz, BLOCK.CHECKER_TILE);

        const feat = hash2D(gx, gz, seed ^ 801);
        const isSpawn = gx === 0 && gz === 0;

        // Shallow reflection pool in some cells, checkerboard floor elsewhere
        if (!isSpawn && feat < 0.28 && rx >= 4 && rx <= 15 && rz >= 4 && rz <= 15) {
          chunk.setBlock(lx, 32, lz, BLOCK.WATER);
        } else {
          chunk.setBlock(lx, 32, lz, BLOCK.CHECKER_TILE);
        }

        // Giant glowing neon vaporwave archways
        if (rx === 10 && rz >= 5 && rz <= 14 && (isSpawn || feat >= 0.28)) {
          const neon = ((gx + gz) & 1) === 0 ? BLOCK.NEON_CYAN : BLOCK.NEON_PINK;
          if (rz === 5 || rz === 14) {
            for (let y = 33; y <= 43; y++) chunk.setBlock(lx, y, lz, neon);
          } else {
            chunk.setBlock(lx, 43, lz, neon);
          }
        }

        // Impossible stairs to nowhere
        if (!isSpawn && feat >= 0.55 && feat < 0.8 && rz >= 7 && rz <= 9 && rx >= 4 && rx <= 14) {
          const sy = 33 + (rx - 4);
          chunk.setBlock(lx, sy, lz, BLOCK.PLASTER_WHITE);
          if (sy > 33) chunk.setBlock(lx, sy - 1, lz, BLOCK.CHECKER_TILE);
        }

        // Floating glass & neon dream cubes overhead
        if (feat >= 0.72 && rx >= 7 && rx <= 10 && rz >= 7 && rz <= 10) {
          for (let y = 47; y <= 50; y++) {
            const onShell = rx === 7 || rx === 10 || rz === 7 || rz === 10 || y === 47 || y === 50;
            chunk.setBlock(lx, y, lz, onShell ? BLOCK.GLASS : BLOCK.NEON_PINK);
          }
        }
      }
    }
  }

  // 9. The Endless Archive (Towering multi-story Borges library, mahogany bookshelves, chandeliers)
  function genInfiniteLibrary(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const CELL = 12;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const rx = mod(wx, CELL);
        const rz = mod(wz, CELL);

        chunk.setBlock(lx, 23, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 24, lz, BLOCK.OAK_PLANKS);

        // 3 vertical library galleries: y = 24, 32, 40, ceiling at 48
        const isAtriumWell = rx >= 4 && rx <= 7 && rz >= 4 && rz <= 7;
        const isBalcony = !isAtriumWell;
        const isCornerCol = (rx === 0 || rx === CELL - 1) && (rz === 0 || rz === CELL - 1);
        const isShelfWall = (rx === 0 && (rz <= 3 || rz >= 8)) || (rz === 0 && (rx <= 3 || rx >= 8));

        if (isBalcony) {
          chunk.setBlock(lx, 32, lz, BLOCK.OAK_PLANKS);
          chunk.setBlock(lx, 40, lz, BLOCK.OAK_PLANKS);
        }
        chunk.setBlock(lx, 48, lz, BLOCK.OAK_PLANKS);
        chunk.setBlock(lx, 49, lz, BLOCK.CONCRETE);

        for (let y = 25; y <= 47; y++) {
          if (isCornerCol) {
            chunk.setBlock(lx, y, lz, BLOCK.OAK_LOG);
          } else if (isShelfWall && y !== 32 && y !== 40) {
            chunk.setBlock(lx, y, lz, BLOCK.BOOKSHELF);
          }
        }

        // Hanging warm Glowstone chandeliers in center of every atrium well
        if (rx === 5 && rz === 5) {
          for (let y = 37; y <= 47; y++) {
            chunk.setBlock(lx, y, lz, (y === 37 || y === 44) ? BLOCK.GLOWSTONE : BLOCK.OAK_LOG);
          }
        }

        // Connecting wooden staircase on one edge of each gallery
        if (rx === 3 && rz >= 4 && rz <= 10) {
          const step = rz - 3; // 1..7
          chunk.setBlock(lx, 32 + step, lz, BLOCK.OAK_PLANKS);
        }
      }
    }
  }

  // 10. Brutalist Megastructure (Colossal misty concrete towers, cavernous shafts, suspended skybridges)
  function genBrutalistMonolith(world, chunk) {
    const wx0 = chunk.cx * CHUNK_SIZE;
    const wz0 = chunk.cz * CHUNK_SIZE;
    const seed = world.seed;
    const CELL = 24;

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const gx = Math.floor(wx / CELL);
        const gz = Math.floor(wz / CELL);
        const rx = mod(wx, CELL);
        const rz = mod(wz, CELL);

        // Deep abyssal concrete floor far below in the fog
        chunk.setBlock(lx, 6, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 7, lz, BLOCK.CONCRETE);

        // Wide suspended concrete skybridges at y=44 (spawn!) and y=60 along cell axes
        const onBridgeX = rz <= 3;
        const onBridgeZ = rx <= 3;
        if (onBridgeX || onBridgeZ) {
          chunk.setBlock(lx, 44, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 60, lz, BLOCK.CONCRETE);
          // Minimal brutalist parapet guardrails on outer edges
          const isEdge = (onBridgeX && !onBridgeZ && (rz === 0 || rz === 3)) ||
                         (onBridgeZ && !onBridgeX && (rx === 0 || rx === 3));
          if (isEdge) {
            chunk.setBlock(lx, 45, lz, BLOCK.CONCRETE);
            chunk.setBlock(lx, 61, lz, BLOCK.CONCRETE);
          }
          // Subtle recessed strip lights along bridge center
          if ((rx === 1 && (rz % 8 === 0)) || (rz === 1 && (rx % 8 === 0))) {
            chunk.setBlock(lx, 44, lz, BLOCK.SKYLIGHT);
          }
        }

        // Colossal hollow concrete monolith towers rising out of the abyss in every quadrant
        if (rx >= 7 && rx <= 20 && rz >= 7 && rz <= 20) {
          const towerTop = 64 + Math.floor(hash2D(gx, gz, seed ^ 1001) * 26);
          const onShell = rx === 7 || rx === 20 || rz === 7 || rz === 20;
          const isSlitWin = (rx === 11 || rx === 16 || rz === 11 || rz === 16);

          for (let y = 8; y <= towerTop; y++) {
            if (onShell) {
              // Dramatic tall vertical brutalist slit windows & recessed openings
              const winRow = (y >= 46 && y <= 56) || (y >= 64 && y <= 74);
              const bridgeDoor = (rx === 7 && rz >= 12 && rz <= 15 && y >= 45 && y <= 49);
              if (bridgeDoor) continue;
              if (isSlitWin && winRow) continue;
              chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
            } else if (y === 44 || y === 60 || y === towerTop) {
              // Hollow interior balconies with giant central chasm shaft
              const inShaft = rx >= 11 && rx <= 16 && rz >= 11 && rz <= 16;
              if (!inShaft) {
                chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
              }
            }
          }
        }

        // Short connecting concrete causeway from bridge into each monolith doorway
        if (rx >= 4 && rx <= 6 && rz >= 12 && rz <= 15) {
          chunk.setBlock(lx, 44, lz, BLOCK.CONCRETE);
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
