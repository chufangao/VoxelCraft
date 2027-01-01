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
        fogStart: 14,
        fogEnd: 74,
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
        fogStart: 18,
        fogEnd: 92,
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
        fogStart: 18,
        fogEnd: 96,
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
        fogStart: 12,
        fogEnd: 68,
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
        fogStart: 14,
        fogEnd: 78,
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
        fogStart: 24,
        fogEnd: 118,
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
        fogStart: 16,
        fogEnd: 86,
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
        fogStart: 24,
        fogEnd: 122,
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
        fogStart: 14,
        fogEnd: 76,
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
        fogStart: 20,
        fogEnd: 126,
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
  // 1. LEVEL 0 — THE BACKROOMS (8 Distinct Procedural Districts & Anomaly Rooms!)
  //    - 'office'   : Asymmetric BSP Labyrinth (3D desks + CRT monitors, chairs, lockers, pipes, ritual anomaly rooms)
  //    - 'cubicles' : 1990s Open-Plan Cubicle Bullpen + Glass CCTV Surveillance Booth
  //    - 'lockdown' : Crimson Quarantine Breach Wing (3D iron bars, blood drag trails, emergency beacons, barricades)
  //    - 'asylum'   : Abandoned Medical / Asylum Ward (seafoam tiled walls, isolation cells, hanging bare bulbs)
  //    - 'pillars'  : Vaulted Double-Height Megapillar Hall + Elevated Grate Catwalks with 3D Railings
  //    - 'pitfalls' : Deep Chasm Balance-Beam Room with Warning Barricades & Crimson Abyss Glow
  //    - 'utility'  : Level 0.2 Flooded Steel-Grate Pipe & Boiler Undercroft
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
        const zNoise = world.contNoise.fbm2(wx * 0.015, wz * 0.015, 2);
        const mNoise = world.moistNoise.fbm2(wx * 0.019, wz * 0.019, 2);
        const roomRoll = hash2D(mx, mz, seed ^ 71);

        let zone = 'office';
        if (distSpawn > 13) {
          if (zNoise > 0.24) zone = 'pillars';
          else if (zNoise > 0.08 && mNoise > 0.10) zone = 'cubicles';
          else if (zNoise < -0.24) zone = 'utility';
          else if (zNoise < -0.08 && mNoise < -0.08) zone = 'lockdown';
          else if (mNoise < -0.24) zone = 'asylum';
          else if (mNoise > 0.26 && (Math.abs(mx) + Math.abs(mz)) > 1) zone = 'pitfalls';
          else if (roomRoll > 0.87) zone = 'lockdown';
          else if (roomRoll < 0.11) zone = 'cubicles';
        }

        const ceilY = zone === 'pillars' ? 43 : (zone === 'cubicles' || zone === 'asylum' ? 38 : 37);
        const wallMat = zone === 'asylum'
          ? BLOCK.HOSPITAL_WALL
          : zone === 'lockdown'
          ? BLOCK.CONCRETE
          : (mNoise < -0.14 || hash3D(wx, 33, wz, seed ^ 19) < 0.15)
          ? BLOCK.STAINED_WALLPAPER
          : BLOCK.WALLPAPER;

        // 1. Subfloor & Floor
        chunk.setBlock(lx, 22, lz, BLOCK.BEDROCK);
        if (zone === 'pitfalls' && rx >= 3 && rx <= 12 && rz >= 3 && rz <= 12) {
          for (let y = 23; y <= 24; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          if ((rx === 5 || rx === 10) && (rz === 5 || rz === 10)) {
            chunk.setBlock(lx, 25, lz, BLOCK.EMERGENCY_LIGHT);
          }
          const onBeam = (rx === 6 || rx === 10 || rz === 6 || rz === 10);
          if (onBeam) {
            chunk.setBlock(lx, 31, lz, BLOCK.WALLPAPER);
            chunk.setBlock(lx, 32, lz, BLOCK.DAMP_CARPET);
          }
        } else if (zone === 'utility') {
          for (let y = 23; y <= 29; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          const inTrench = (rx >= 5 && rx <= 10) || (rz >= 5 && rz <= 10);
          if (inTrench) {
            chunk.setBlock(lx, 30, lz, (rx === 7 && rz === 7) ? BLOCK.SKYLIGHT : BLOCK.CONCRETE);
            chunk.setBlock(lx, 31, lz, BLOCK.WATER);
            chunk.setBlock(lx, 32, lz, BLOCK.IRON_GRATE);
          } else {
            for (let y = 30; y <= 31; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
            chunk.setBlock(lx, 32, lz, (rx === 4 || rx === 11 || rz === 4 || rz === 11) ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);
          }
        } else if (zone === 'lockdown') {
          for (let y = 23; y <= 31; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          // Horror crimson stain drag trail leading into containment cell!
          const isBloodTrail = (rz === 5 && rx >= 4 && rx <= 11) || (rx === 11 && rz >= 5 && rz <= 9);
          chunk.setBlock(lx, 32, lz, isBloodTrail ? BLOCK.BLOOD_STAIN_FLOOR : ((rx === 1 || rx === 14) ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE));
        } else if (zone === 'asylum') {
          for (let y = 23; y <= 31; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          const isBlood = hash2D(wx, wz, seed ^ 93) < 0.06;
          chunk.setBlock(lx, 32, lz, isBlood ? BLOCK.BLOOD_STAIN_FLOOR : BLOCK.CHECKER_TILE);
        } else {
          for (let y = 23; y <= 31; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          const isLeak = distSpawn > 6 && mNoise < -0.24 && hash2D(wx, wz, seed ^ 88) < 0.22;
          chunk.setBlock(lx, 32, lz, isLeak ? BLOCK.WATER : BLOCK.DAMP_CARPET);
        }

        // 2. Ceiling, Lighting Fixtures & Fine 3D Overhead Pipe Conduits
        const trofferX = (rx >= 3 && rx <= 5) || (rx >= 11 && rx <= 13);
        const trofferZ = (rz === 4 || rz === 12);
        const isVent = (rx === 8 && (rz === 3 || rz === 11));
        const sectorLit = (mx === 0 && mz === 0) || hash2D(mx * 2 + (rx >> 3), mz * 2 + (rz >> 3), seed ^ 101) > 0.36;

        if (zone === 'lockdown') {
          chunk.setBlock(lx, ceilY, lz, BLOCK.CONCRETE);
          if ((rx === 3 || rx === 12) && (rz === 4 || rz === 12)) {
            chunk.setBlock(lx, ceilY - 1, lz, BLOCK.EMERGENCY_LIGHT);
          }
          if (rx === 2) chunk.setBlock(lx, ceilY - 1, lz, BLOCK.PIPE_CONDUIT);
        } else if (zone === 'asylum') {
          chunk.setBlock(lx, ceilY, lz, isVent ? BLOCK.VENT_DUCT : BLOCK.CEILING_TILE);
          if ((rx === 4 || rx === 12) && (rz === 4 || rz === 12)) {
            chunk.setBlock(lx, ceilY - 1, lz, (rx === 12 && rz === 12) ? BLOCK.EMERGENCY_LIGHT : BLOCK.HANGING_BULB);
          }
        } else {
          if (isVent) {
            chunk.setBlock(lx, ceilY, lz, BLOCK.VENT_DUCT);
          } else if (trofferX && trofferZ && sectorLit) {
            chunk.setBlock(lx, ceilY, lz, BLOCK.FLUORESCENT);
          } else {
            chunk.setBlock(lx, ceilY, lz, zone === 'utility' ? BLOCK.CONCRETE : BLOCK.CEILING_TILE);
          }
        }
        chunk.setBlock(lx, ceilY + 1, lz, BLOCK.CONCRETE);

        // Overhead 3D pipes & catwalks
        if (zone === 'pillars') {
          if (rx % 8 === 0 || rz % 8 === 0) chunk.setBlock(lx, ceilY - 1, lz, BLOCK.CONCRETE);
          if (rx === 3) chunk.setBlock(lx, ceilY - 2, lz, BLOCK.PIPE_CONDUIT);
          // Elevated steel-grate inspection catwalk at y=38 with 3D Railing balustrades!
          if (rz >= 7 && rz <= 9) {
            chunk.setBlock(lx, 38, lz, BLOCK.IRON_GRATE);
            if (rz === 7 || rz === 9) chunk.setBlock(lx, 39, lz, BLOCK.RAILING);
          }
        } else if (zone === 'utility') {
          if (rz === 2 || rx === 13) chunk.setBlock(lx, 36, lz, BLOCK.PIPE_CONDUIT);
        } else if (zone === 'office' && rx === 1 && hash2D(mx, mz, seed ^ 108) < 0.45) {
          chunk.setBlock(lx, 36, lz, BLOCK.PIPE_CONDUIT);
        }

        if (distSpawn < 2.6) continue;

        // 3. District-Specific Interior Room Architectures
        if (zone === 'pillars') {
          const px = mod(wx + ((mz & 1) * 3), 6);
          const pz = mod(wz + ((mx & 1) * 2), 6);
          if (px <= 1 && pz <= 1 && !(rz >= 7 && rz <= 9)) {
            for (let y = 33; y < ceilY; y++) {
              chunk.setBlock(lx, y, lz, y === 33 ? BLOCK.STAINED_WALLPAPER : wallMat);
            }
          }
          continue;
        }

        if (zone === 'pitfalls') {
          const onEdge = rx === 0 || rz === 0;
          const isGate = (rx === 0 && rz >= 5 && rz <= 10) || (rz === 0 && rx >= 5 && rx <= 10);
          if (onEdge && !isGate) {
            for (let y = 33; y < ceilY; y++) chunk.setBlock(lx, y, lz, wallMat);
          } else if (onEdge && (rz === 7 || rx === 7)) {
            chunk.setBlock(lx, 36, lz, BLOCK.EXIT_SIGN);
          } else if ((rx === 2 && rz === 8) || (rz === 2 && rx === 8)) {
            chunk.setBlock(lx, 33, lz, BLOCK.CAUTION_BARRICADE);
          }
          continue;
        }

        if (zone === 'cubicles') {
          // Open-plan 1990s Cubicle Bullpen + Glassed-In Security CCTV Observation Booth (rx>=11, rz>=11)!
          const inBooth = rx >= 11 && rx <= 15 && rz >= 11 && rz <= 15;
          const boothWall = (rx === 11 && rz >= 11) || (rz === 11 && rx >= 11);
          const boothDoor = rx === 11 && rz === 13;
          if (boothWall) {
            for (let y = 33; y < ceilY; y++) {
              if (boothDoor && y <= 34) continue;
              if (boothDoor && y === 35) { chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN); continue; }
              chunk.setBlock(lx, y, lz, (y === 34 || y === 35) ? BLOCK.GLASS : BLOCK.WALLPAPER);
            }
          } else if (inBooth) {
            if (rx === 14 && rz >= 12 && rz <= 14) {
              chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
              chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
            } else if (rx === 13 && rz === 13) {
              chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
            } else if (rx === 12 && rz === 15) {
              chunk.setBlock(lx, 33, lz, BLOCK.LOCKER);
              chunk.setBlock(lx, 34, lz, BLOCK.LOCKER);
            }
          } else {
            // Low 1-block cubicle divider fins + rows of 3D Desks, Glowing CRT Monitors & Chairs!
            const cxSub = rx % 5;
            const czSub = rz % 5;
            if (rx >= 2 && rx <= 9 && rz >= 2 && rz <= 9) {
              if (cxSub === 0 && czSub <= 3) {
                chunk.setBlock(lx, 33, lz, BLOCK.PLASTER_WHITE);
              } else if (cxSub === 1 && czSub === 2) {
                chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
                if (hash2D(wx, wz, seed ^ 151) < 0.7) chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
              } else if (cxSub === 2 && czSub === 2) {
                chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
              }
            }
          }
          continue;
        }

        if (zone === 'lockdown') {
          // Red-Lit Quarantine Lockdown Wing with 3D Iron-Bar Containment Cells & Barricades!
          const onOuter = (rx === 0 && (rz < 3 || rz > 6)) || (rz === 0 && (rx < 3 || rx > 6));
          const inCellWall = (rx === 9 && rz >= 4 && rz <= 14) || (rz === 4 && rx >= 9 && rx <= 15);
          const isBarWindow = rx === 9 && ((rz >= 6 && rz <= 8) || (rz >= 11 && rz <= 13));
          const isCellDoor = rx === 9 && rz === 9;
          if (onOuter) {
            for (let y = 33; y < ceilY; y++) chunk.setBlock(lx, y, lz, BLOCK.RUSTED_METAL);
          } else if (inCellWall) {
            for (let y = 33; y < ceilY; y++) {
              if (isCellDoor && y <= 34) {
                if (y === 33 && hash2D(mx, mz, seed ^ 161) < 0.5) chunk.setBlock(lx, y, lz, BLOCK.IRON_BARS);
                continue;
              }
              chunk.setBlock(lx, y, lz, (isBarWindow && y <= 35) ? BLOCK.IRON_BARS : BLOCK.RUSTED_METAL);
            }
          } else if (rx === 4 && rz === 8) {
            chunk.setBlock(lx, 33, lz, BLOCK.CAUTION_BARRICADE);
          } else if (rx === 13 && rz === 7) {
            chunk.setBlock(lx, 33, lz, BLOCK.CHAIR); // Lone interrogation chair on stained floor!
          } else if (rx === 14 && rz >= 11 && rz <= 13) {
            chunk.setBlock(lx, 33, lz, BLOCK.LOCKER);
            chunk.setBlock(lx, 34, lz, BLOCK.LOCKER);
          }
          continue;
        }

        if (zone === 'asylum') {
          // Institutional Medical / Asylum Ward: central corridor (rx in 5..9) flanked by glass/barred patient rooms!
          const onWardWall = (rx === 5 || rx === 10);
          const onRoomDiv = (rz === 0 || rz === 8) && (rx < 5 || rx > 10);
          const isDoor = onWardWall && (rz === 3 || rz === 11);
          const isObsGlass = onWardWall && (rz === 5 || rz === 13);
          if (onWardWall || onRoomDiv) {
            for (let y = 33; y < ceilY; y++) {
              if (isDoor && y <= 34) continue;
              if (isDoor && y === 35 && rz === 3) { chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN); continue; }
              if (isObsGlass && (y === 34 || y === 35)) {
                chunk.setBlock(lx, y, lz, (mx + mz) & 1 ? BLOCK.IRON_BARS : BLOCK.GLASS);
              } else {
                chunk.setBlock(lx, y, lz, BLOCK.HOSPITAL_WALL);
              }
            }
          } else if ((rx === 2 || rx === 13) && (rz === 2 || rz === 10)) {
            // Hospital gurney bed (snow pillow + white plaster sheet)
            chunk.setBlock(lx, 33, lz, BLOCK.SNOW_BLOCK);
          } else if ((rx === 2 || rx === 13) && (rz === 3 || rz === 11)) {
            chunk.setBlock(lx, 33, lz, BLOCK.PLASTER_WHITE);
          } else if (rx === 13 && rz === 6) {
            chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
            chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
          }
          continue;
        }

        // Standard 'office' & 'utility' irregular BSP Subdivision + Uncanny Horror Anomaly Rooms!
        const isAnomalyRoom = zone === 'office' && roomRoll > 0.78 && (Math.abs(mx) + Math.abs(mz)) > 1;
        if (isAnomalyRoom) {
          // Uncanny Horror Ritual / Observation Anomaly Room: perimeter walls, bare hanging bulb, blood center & ring of chairs facing a lone glowing CRT!
          const onEdge = rx === 0 || rz === 0;
          const isDoor = (rx === 0 && rz >= 7 && rz <= 8) || (rz === 0 && rx >= 7 && rx <= 8);
          if (onEdge && !isDoor) {
            for (let y = 33; y < ceilY; y++) chunk.setBlock(lx, y, lz, BLOCK.STAINED_WALLPAPER);
          } else if (rx === 8 && rz === 8) {
            chunk.setBlock(lx, 32, lz, BLOCK.BLOOD_STAIN_FLOOR);
            chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
            chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
            chunk.setBlock(lx, 36, lz, BLOCK.HANGING_BULB);
          } else if ((Math.abs(rx - 8) === 3 && rz === 8) || (Math.abs(rz - 8) === 3 && rx === 8)) {
            chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
          }
          continue;
        }

        const splitX = 5 + ((hash2D(mx, mz, seed ^ 111) * 7) | 0);
        const splitZ = 5 + ((hash2D(mx, mz, seed ^ 112) * 7) | 0);
        const doorOuterZ = 2 + ((hash2D(mx, mz, seed ^ 113) * 10) | 0);
        const doorOuterX = 2 + ((hash2D(mx, mz, seed ^ 114) * 10) | 0);
        const doorInnerZ = 1 + ((hash2D(mx, mz, seed ^ 115) * 12) | 0);
        const doorInnerX = 1 + ((hash2D(mx, mz, seed ^ 116) * 12) | 0);

        let wall = false;
        let isDoorway = false;
        let doorLintels = false;

        if (rx === 0 && hash2D(mx, mz, seed ^ 120) < 0.66) {
          if (Math.abs(rz - doorOuterZ) <= 1) {
            isDoorway = true;
            doorLintels = rz === doorOuterZ;
          } else {
            wall = true;
          }
        }
        if (rz === 0 && hash2D(mx, mz, seed ^ 121) < 0.66) {
          if (Math.abs(rx - doorOuterX) <= 1) {
            isDoorway = true;
            doorLintels = rx === doorOuterX;
          } else {
            wall = true;
          }
        }
        if (!wall && rx === splitX && hash2D(mx, mz, seed ^ 122) < 0.76) {
          if (Math.abs(rz - doorInnerZ) <= 1) isDoorway = true;
          else wall = true;
        }
        if (!wall && rz === splitZ && hash2D(mx, mz, seed ^ 123) < 0.76) {
          if (Math.abs(rx - doorInnerX) <= 1) isDoorway = true;
          else wall = true;
        }

        const primaryWall = zone === 'utility' ? BLOCK.RUSTED_METAL : wallMat;

        if (wall) {
          const hasWindow = zone === 'office' && hash2D(mx, mz, seed ^ 128) < 0.28 && ((rx === splitX && rz === splitZ - 2) || (rz === splitZ && rx === splitX - 2));
          for (let y = 33; y < ceilY; y++) {
            if (hasWindow && (y === 34 || y === 35)) {
              chunk.setBlock(lx, y, lz, BLOCK.GLASS);
            } else {
              chunk.setBlock(lx, y, lz, y === 33 && hash2D(wx, wz, seed ^ 129) < 0.35 ? BLOCK.STAINED_WALLPAPER : primaryWall);
            }
          }
        } else if (isDoorway) {
          const putExit = doorLintels && hash2D(mx, mz, seed ^ 130) < 0.32;
          chunk.setBlock(lx, 36, lz, putExit ? BLOCK.EXIT_SIGN : primaryWall);
        } else {
          // Rich 3D interior props (3D desks + CRT monitors, chairs, steel lockers, vending machines, barricades)
          const propRoll = hash2D(mx, mz, seed ^ 140);
          if (rx === splitX + 2 && rz === splitZ + 2 && splitX <= 12 && splitZ <= 12) {
            if (propRoll < 0.28) {
              chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
              if (propRoll < 0.16) chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
            } else if (propRoll < 0.44) {
              chunk.setBlock(lx, 33, lz, BLOCK.LOCKER);
              chunk.setBlock(lx, 34, lz, BLOCK.LOCKER);
            } else if (propRoll < 0.58) {
              chunk.setBlock(lx, 33, lz, BLOCK.VENDING_MACHINE);
              chunk.setBlock(lx, 34, lz, BLOCK.VENDING_MACHINE);
            } else if (propRoll < 0.70) {
              chunk.setBlock(lx, 33, lz, BLOCK.CAUTION_BARRICADE);
            } else if (propRoll < 0.82) {
              for (let y = 33; y < ceilY; y++) chunk.setBlock(lx, y, lz, primaryWall);
            }
          } else if (propRoll < 0.28 && rx === splitX + 3 && rz === splitZ + 2 && splitX <= 11 && splitZ <= 12) {
            chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
          }
        }
      }
    }
  }

  // =========================================================================
  // 2. LEVEL 37 — THE POOLROOMS (6 Distinct Aquatic Megastructure Zones!)
  //    - Roman Thermal Rotunda (fountain column, domed oculus, 3D Railing mezzanine balconies)
  //    - Sunken Locker & Tiled Shower Room (rows of steel Lockers, benches, 3D Pipe shower plumbing, Hanging Bulbs)
  //    - Submerged Glass Observation Tunnel (walk-through dry glass tunnel surrounded by deep glowing water!)
  //    - Tiered Waterfall Cascade Steps
  //    - Neglected Drained Deep-End Diving Pit (cracked algae tiles, 3D Railing board, Barricades, Emergency Lights)
  //    - Barrel-Vaulted Aqueduct Canal Labyrinth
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
        const zoneN = world.contNoise.fbm2(wx * 0.015, wz * 0.015, 2);
        const decayN = world.moistNoise.fbm2(wx * 0.019, wz * 0.019, 2);
        const cellRoll = hash2D(mx, mz, seed ^ 205);

        const isSpawnCell = (mx === 0 && mz === 0);
        const isDrained = !isSpawnCell && distSpawn > 16 && decayN < -0.22;
        const isRotunda = isSpawnCell || zoneN > 0.16;
        const isLockerShower = !isRotunda && !isDrained && cellRoll < 0.26;
        const isGlassTunnel = !isRotunda && !isDrained && !isLockerShower && cellRoll > 0.74;

        const tileMat = (isDrained || hash3D(wx, 31, wz, seed ^ 211) < 0.11)
          ? BLOCK.CRACKED_POOL_TILE
          : BLOCK.POOL_TILE;

        chunk.setBlock(lx, 23, lz, BLOCK.BEDROCK);
        for (let y = 24; y <= 27; y++) chunk.setBlock(lx, y, lz, tileMat);

        const cx = 11.5, cz = 11.5;
        const rad = Math.hypot(rx - cx, rz - cz);

        if (isRotunda) {
          const onPerimeterWalk = rad >= 8.8 || (rx <= 2 || rz <= 2);
          const onCenterFountain = rad <= 2.1;
          const onShallowRing = rad >= 7.0 && rad < 8.8;

          if (onPerimeterWalk) {
            for (let y = 28; y <= 32; y++) chunk.setBlock(lx, y, lz, tileMat);
          } else if (onCenterFountain) {
            for (let y = 28; y <= 44; y++) {
              chunk.setBlock(lx, y, lz, rad <= 1.1 ? tileMat : (y <= 33 ? tileMat : BLOCK.WATER));
            }
          } else {
            const isUnderLight = Math.abs(rad - 4.8) < 0.65 && ((rx === 11 || rx === 12) || (rz === 11 || rz === 12));
            chunk.setBlock(lx, 28, lz, isUnderLight ? BLOCK.SKYLIGHT : tileMat);
            chunk.setBlock(lx, 29, lz, isUnderLight ? BLOCK.IRON_GRATE : (onShallowRing ? tileMat : (isDrained ? BLOCK.AIR : BLOCK.WATER)));
            for (let y = 30; y <= 32; y++) {
              if (onShallowRing && y === 30) chunk.setBlock(lx, y, lz, tileMat);
              else if (!isDrained) chunk.setBlock(lx, y, lz, BLOCK.WATER);
            }
          }

          const colRing = Math.abs(rad - 9.3) < 0.75 && ((rx % 5 === 0) || (rz % 5 === 0));
          if (colRing && distSpawn > 2.5) {
            for (let y = 33; y <= 43; y++) chunk.setBlock(lx, y, lz, tileMat);
          }

          // Upper Mezzanine Balcony (y=38) with sleek 3D Steel Safety Railings!
          if ((rx <= 2 || rz <= 2) && !(rx <= 2 && rz <= 2)) {
            chunk.setBlock(lx, 38, lz, tileMat);
            if (rx === 2 || rz === 2) chunk.setBlock(lx, 39, lz, BLOCK.RAILING);
          }
          if (rx >= 1 && rx <= 2 && rz >= 4 && rz <= 9) {
            const sy = 33 + (rz - 4);
            chunk.setBlock(lx, sy, lz, tileMat);
            chunk.setBlock(lx, sy - 1, lz, tileMat);
            for (let cy = sy + 1; cy <= sy + 3; cy++) chunk.setBlock(lx, cy, lz, BLOCK.AIR);
          }

          const domeY = rad < 4.5 ? 46 : rad < 8.0 ? 45 : 44;
          chunk.setBlock(lx, domeY, lz, rad < 3.2 ? (isDrained ? BLOCK.IRON_GRATE : BLOCK.SKYLIGHT) : tileMat);
          chunk.setBlock(lx, domeY + 1, lz, rad < 3.2 ? BLOCK.SKYLIGHT : tileMat);
        } else if (isLockerShower) {
          // Sunken Tiled Locker & Open Communal Shower Hall!
          for (let y = 28; y <= 32; y++) chunk.setBlock(lx, y, lz, tileMat);
          if (rx % 6 === 3 && rz % 6 === 3) chunk.setBlock(lx, 32, lz, BLOCK.IRON_GRATE);
          chunk.setBlock(lx, 39, lz, (rx % 8 === 4 && rz % 8 === 4) ? BLOCK.SKYLIGHT : tileMat);
          // Overhead shower supply pipes & bare hanging bulbs
          if (rx === 4 || rx === 18) chunk.setBlock(lx, 38, lz, BLOCK.PIPE_CONDUIT);
          if ((rx === 8 || rx === 16) && (rz === 6 || rz === 18)) chunk.setBlock(lx, 38, lz, BLOCK.HANGING_BULB);

          // Perimeter walls with wide tiled doorways
          const onOuter = rx === 0 || rz === 0;
          const isDoor = (rx === 0 && rz >= 9 && rz <= 14) || (rz === 0 && rx >= 9 && rx <= 14);
          if (onOuter && !isDoor) {
            for (let y = 33; y <= 38; y++) chunk.setBlock(lx, y, lz, tileMat);
          } else if ((rx === 5 || rx === 13) && rz >= 4 && rz <= 19 && !(rz >= 10 && rz <= 13)) {
            // Rows of steel swimming-pool Lockers + wooden changing Chairs!
            chunk.setBlock(lx, 33, lz, BLOCK.LOCKER);
            chunk.setBlock(lx, 34, lz, BLOCK.LOCKER);
          } else if ((rx === 7 || rx === 15) && (rz === 6 || rz === 16)) {
            chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
          } else if (rx === 20 && rz % 4 === 0 && rz >= 4 && rz <= 20) {
            // Tiled shower stall divider fins + vertical pipe riser
            for (let y = 33; y <= 36; y++) chunk.setBlock(lx, y, lz, tileMat);
          } else if (rx === 22 && rz % 4 === 2 && rz >= 4 && rz <= 20) {
            for (let y = 35; y <= 38; y++) chunk.setBlock(lx, y, lz, BLOCK.PIPE_CONDUIT);
          }
        } else if (isGlassTunnel) {
          // Submerged Walk-Through Glass Observation Tunnel surrounded by glowing water overhead!
          for (let y = 28; y <= 32; y++) chunk.setBlock(lx, y, lz, (rx === 12 && rz % 6 === 0) ? BLOCK.SKYLIGHT : tileMat);
          chunk.setBlock(lx, 42, lz, (rx >= 9 && rx <= 14 && rz % 6 < 2) ? BLOCK.SKYLIGHT : tileMat);
          const inTunnelX = rx >= 9 && rx <= 14;
          const inTunnelZ = rz >= 9 && rz <= 14;
          const inDryWalk = (rx >= 10 && rx <= 13) || (rz >= 10 && rz <= 13);
          const onGlassShell = (inTunnelX || inTunnelZ) && !inDryWalk;

          for (let y = 33; y <= 39; y++) {
            if (inDryWalk && y <= 36) {
              // Dry air walkway inside the underwater glass tube!
            } else if ((inDryWalk && y === 37) || (onGlassShell && y <= 37)) {
              chunk.setBlock(lx, y, lz, BLOCK.GLASS);
            } else if (y <= 39) {
              chunk.setBlock(lx, y, lz, BLOCK.WATER);
            }
          }
        } else {
          // Aqueduct Canals, Waterfall Steps & Deep Drained Diving Pits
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
            if (isDrained && subX === 4 && subZ === 1) {
              chunk.setBlock(lx, 33, lz, BLOCK.CAUTION_BARRICADE);
            }
          } else if (isDrained) {
            // Deep empty drained diving pit with rusted bars drain, steps & crimson emergency light!
            chunk.setBlock(lx, 25, lz, (subX === 8 && subZ === 8) ? BLOCK.IRON_GRATE : BLOCK.CRACKED_POOL_TILE);
            if (subX === 9 && subZ === 9) chunk.setBlock(lx, 26, lz, BLOCK.EMERGENCY_LIGHT);
            if (subX === 2 && subZ >= 3 && subZ <= 9) {
              const stepY = 26 + (subZ - 3);
              chunk.setBlock(lx, stepY, lz, BLOCK.CRACKED_POOL_TILE);
            }
          } else {
            chunk.setBlock(lx, 28, lz, (subX === 3 && subZ === 6) ? BLOCK.SKYLIGHT : tileMat);
            for (let y = 29; y <= 32; y++) chunk.setBlock(lx, y, lz, BLOCK.WATER);
          }

          const wallX = subX === 0 && hType < 0.72;
          const wallZ = subZ === 0 && hType > 0.28;
          const archZ = subZ >= 4 && subZ <= 7;
          const archX = subX >= 4 && subX <= 7;

          for (let y = 33; y <= 41; y++) {
            let solid = (subX === 0 && subZ === 0);
            if (wallX && (!archZ || y >= 39 || (y === 38 && (subZ === 4 || subZ === 7)))) solid = true;
            if (wallZ && (!archX || y >= 39 || (y === 38 && (subX === 4 || subX === 7)))) solid = true;
            if (!solid && hType > 0.75 && subZ === 8 && (subX === 3 || subX === 9) && y <= 36) solid = true;
            if (solid) chunk.setBlock(lx, y, lz, tileMat);
          }

          if (wallX && subZ === 5 && isDrained) {
            chunk.setBlock(lx, 38, lz, BLOCK.EXIT_SIGN);
          }

          const vaultDrop = (subX === 1 || subX === 11 || subZ === 1 || subZ === 11) ? 1 : 0;
          const isLight = subX >= 5 && subX <= 6 && subZ >= 5 && subZ <= 6 && !isDrained;
          chunk.setBlock(lx, 42 - vaultDrop, lz, isLight ? BLOCK.SKYLIGHT : tileMat);
          if (vaultDrop > 0) chunk.setBlock(lx, 42, lz, tileMat);
        }
      }
    }
  }

  // =========================================================================
  // 3. THE DEAD MALL (Expanded with CCTV Security Office, Quarantined Shop, 3D Railings & Café Seating!)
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

        const inConcourseX = rz < 12;
        const inConcourseZ = rx < 12;
        const inIntersection = inConcourseX && inConcourseZ;
        const inAtrium = inConcourseX || inConcourseZ;

        if (inAtrium) {
          if (inIntersection && distSpawn > 2.8) {
            const dCenter = Math.hypot(rx - 6, rz - 6);
            if (!isFoodCourt) {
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
              // 3D Food-Court Café Tables & Chairs!
              if ((rx === 4 || rx === 8) && (rz === 4 || rz === 8)) {
                chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
              } else if ((rx === 3 || rx === 9) && (rz === 4 || rz === 8)) {
                chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
              }
            }
          }

          // Walkable Escalator Staircases connecting Ground (y=32) -> 2nd Floor Mezzanine (y=39)
          if (inConcourseX && !inConcourseZ && rz >= 4 && rz <= 5 && rx >= 14 && rx <= 20) {
            const stepY = 33 + (rx - 14);
            chunk.setBlock(lx, stepY, lz, BLOCK.IRON_GRATE);
            chunk.setBlock(lx, stepY - 1, lz, BLOCK.DARK_MARBLE);
            if (rz === 4) chunk.setBlock(lx, stepY + 1, lz, BLOCK.RAILING);
          }
          if (inConcourseX && !inConcourseZ && rx >= 21 && rx <= 22) {
            chunk.setBlock(lx, 39, lz, BLOCK.MALL_TILE);
            if (rx === 22 && rz >= 3 && rz <= 8) chunk.setBlock(lx, 40, lz, BLOCK.RAILING);
          }

          // Upper 2nd-Floor Mezzanine Promenade (y=39) + 3D Steel Guardrails!
          const isBalcony = (inConcourseX && !inConcourseZ && (rz <= 2 || rz >= 9)) ||
                            (inConcourseZ && !inConcourseX && (rx <= 2 || rx >= 9));
          if (isBalcony) {
            chunk.setBlock(lx, 39, lz, BLOCK.MALL_TILE);
            const isRail = (inConcourseX && (rz === 2 || rz === 9)) || (inConcourseZ && (rx === 2 || rx === 9));
            if (isRail && !(rx >= 20 && rx <= 22)) chunk.setBlock(lx, 40, lz, BLOCK.RAILING);
          }

          if (!inIntersection && inConcourseZ && rx >= 5 && rx <= 6 && (rz === 16 || rz === 26)) {
            chunk.setBlock(lx, 33, lz, BLOCK.DIRT);
            chunk.setBlock(lx, 34, lz, BLOCK.BIRCH_LOG);
            chunk.setBlock(lx, 35, lz, BLOCK.BIRCH_LOG);
            chunk.setBlock(lx, 36, lz, BLOCK.BIRCH_LEAVES);
          }

          const pitch = inIntersection ? 2 : (rx >= 3 && rx <= 8) || (rz >= 3 && rz <= 8) ? 1 : 0;
          const isRib = (rx % 6 === 0) || (rz % 6 === 0);
          const skyLit = hash2D(cellX, cellZ, seed ^ 305) > 0.30;
          const roofB = isRib ? BLOCK.DARK_MARBLE : (skyLit ? BLOCK.SKYLIGHT : BLOCK.GLASS);
          chunk.setBlock(lx, 46 + pitch, lz, roofB);
          if (pitch < 2) chunk.setBlock(lx, 47 + pitch, lz, roofB);
        } else {
          // 5 Varied Storefront Types: 0=Bookstore, 1=Neon Arcade, 2=Food Kiosk, 3=Quarantined Crime-Scene Store, 4=Mall CCTV Security Office!
          const shopType = (Math.abs(cellX * 3 + cellZ * 5)) % 5;
          const neonBlock = ((cellX + cellZ) & 1) === 0 ? BLOCK.NEON_CYAN : BLOCK.NEON_PINK;
          const inServiceHall = rx >= 21 && rx <= 22;

          if (shopType === 1 && !inServiceHall) chunk.setBlock(lx, 32, lz, BLOCK.CHECKER_TILE);
          if (shopType === 3 && !inServiceHall && hash2D(wx, wz, seed ^ 318) < 0.16) {
            chunk.setBlock(lx, 32, lz, BLOCK.BLOOD_STAIN_FLOOR);
          }
          chunk.setBlock(lx, 38, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 39, lz, shopType === 0 ? BLOCK.OAK_PLANKS : BLOCK.MALL_TILE);
          chunk.setBlock(lx, 45, lz, BLOCK.CEILING_TILE);
          chunk.setBlock(lx, 46, lz, BLOCK.CONCRETE);

          if (inServiceHall) {
            chunk.setBlock(lx, 37, lz, rz % 8 === 0 ? BLOCK.EXIT_SIGN : BLOCK.PIPE_CONDUIT);
          } else if ((rx === 16 || rx === 27) && (rz === 16 || rz === 26)) {
            if (shopType === 3) {
              chunk.setBlock(lx, 37, lz, BLOCK.EMERGENCY_LIGHT);
            } else if (hash2D(wx, wz, seed ^ 312) > 0.40) {
              chunk.setBlock(lx, 38, lz, BLOCK.FLUORESCENT);
            }
            if (hash2D(wx, wz, seed ^ 313) > 0.45) chunk.setBlock(lx, 45, lz, BLOCK.FLUORESCENT);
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
                chunk.setBlock(lx, y, lz, shopType === 3 ? BLOCK.HAZARD_STRIPE : neonBlock);
              } else if (isShopEntrance && (y <= 36 || (y >= 40 && y <= 42))) {
                if (shopType === 3 && y === 33 && (rz === 18 || rx === 18)) {
                  chunk.setBlock(lx, y, lz, BLOCK.CAUTION_BARRICADE);
                } else if (shopType === 3 && (y === 35 || y === 36 || y === 42)) {
                  chunk.setBlock(lx, y, lz, BLOCK.IRON_BARS);
                }
              } else if (y === 34 || y === 35 || y === 41 || y === 42) {
                chunk.setBlock(lx, y, lz, shopType === 4 ? BLOCK.IRON_BARS : BLOCK.GLASS);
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
            if (shopType === 0 && (rz === 16 || rz === 20 || rz === 25) && rx >= 14 && rx <= 18) {
              chunk.setBlock(lx, 33, lz, BLOCK.BOOKSHELF);
              chunk.setBlock(lx, 34, lz, BLOCK.BOOKSHELF);
              chunk.setBlock(lx, 35, lz, BLOCK.BOOKSHELF);
            } else if (shopType === 1 && (rx === 15 || rx === 27) && (rz % 3 === 0)) {
              chunk.setBlock(lx, 33, lz, rz % 6 === 0 ? BLOCK.VENDING_MACHINE : BLOCK.OFFICE_DESK);
              chunk.setBlock(lx, 34, lz, rz % 6 === 0 ? BLOCK.VENDING_MACHINE : BLOCK.CRT_MONITOR);
            } else if (shopType === 2 && rz === 15 && rx >= 14 && rx <= 19) {
              chunk.setBlock(lx, 33, lz, rx === 19 ? BLOCK.VENDING_MACHINE : BLOCK.TERRACOTTA_TILE);
              if (rx === 19) chunk.setBlock(lx, 34, lz, BLOCK.VENDING_MACHINE);
              chunk.setBlock(lx, 36, lz, neonBlock);
            } else if (shopType === 4) {
              // Mall Security CCTV Surveillance Room: multi-monitor desk bank + chairs + steel evidence lockers!
              if (rz === 15 && rx >= 14 && rx <= 18) {
                chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
                chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
              } else if (rz === 17 && (rx === 15 || rx === 17)) {
                chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
              } else if (rx === 29 && rz >= 15 && rz <= 25 && rz % 2 === 1) {
                chunk.setBlock(lx, 33, lz, BLOCK.LOCKER);
                chunk.setBlock(lx, 34, lz, BLOCK.LOCKER);
              }
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // 4. LEVEL 5 — THE ENDLESS HOTEL
  //    - Double-Height Marble Ballroom with 3D Railing Galleries & Crystal Chandeliers
  //    - Grand Art-Deco Reception Check-In Lobby (Front Desk + CRT Monitor + Key-Racks + Lounge Chairs)
  //    - Furnished Guest Suites with 3D Desks, Chairs, Wardrobes, Tiled En-Suite Bathrooms
  //    - Haunted "Room 237" Horror Crime-Scene Suites (Blood Stain Trails, Hanging Bulbs, Barricades!)
  //    - Sub-Basement Brick Boiler Tunnels with 3D Steam Pipe Conduits & Emergency Lights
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

        const wingRoll = hash2D(mx, mz, seed ^ 401);
        const isBallroom = !(mx === 0 && mz === 0) && wingRoll < 0.24;
        const isReceptionLobby = !(mx === 0 && mz === 0) && !isBallroom && wingRoll > 0.78;

        // Sub-basement Boiler Room beneath the hotel (y=24..30) with 3D Steam Pipes & Emergency Lights!
        chunk.setBlock(lx, 24, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 25, lz, BLOCK.BRICKS);
        const inBoilerHall = rx <= 4 || rz <= 4;
        if (!inBoilerHall) {
          for (let y = 26; y <= 30; y++) chunk.setBlock(lx, y, lz, BLOCK.BRICKS);
        } else {
          if (rx === 0 && rz % 6 === 0) {
            chunk.setBlock(lx, 26, lz, BLOCK.FURNACE);
            chunk.setBlock(lx, 27, lz, BLOCK.PIPE_CONDUIT);
            chunk.setBlock(lx, 28, lz, BLOCK.PIPE_CONDUIT);
          }
          if (rx === 4 && rz > 4) chunk.setBlock(lx, 29, lz, BLOCK.PIPE_CONDUIT);
          if (rx === 2 && rz === 2) chunk.setBlock(lx, 30, lz, BLOCK.EMERGENCY_LIGHT);
          if (rx === 2 && rz === 10) chunk.setBlock(lx, 30, lz, BLOCK.HANGING_BULB);
        }

        // Main Hotel Floor (y=32) + Boiler stairwell opening
        const inBasementStair = !isBallroom && !isReceptionLobby && rx === 2 && rz >= 14 && rz <= 20 && distSpawn > 4;
        if (inBasementStair) {
          const sy = 32 - (rz - 14);
          chunk.setBlock(lx, sy, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, sy - 1, lz, BLOCK.BRICKS);
        } else {
          chunk.setBlock(lx, 31, lz, BLOCK.OAK_PLANKS);
          const isMarbleBorder = (isBallroom || isReceptionLobby) && (rx <= 1 || rx >= 22 || rz <= 1 || rz >= 22 || ((rx + rz) % 6 === 0));
          chunk.setBlock(lx, 32, lz, isMarbleBorder ? BLOCK.DARK_MARBLE : BLOCK.HOTEL_CARPET);
        }

        if (isBallroom) {
          chunk.setBlock(lx, 44, lz, BLOCK.DARK_MARBLE);
          const onOuter = rx === 0 || rx === 23 || rz === 0 || rz === 23;
          const isEntry = (rx <= 3 || rz <= 3);

          if (onOuter && !isEntry) {
            for (let y = 33; y <= 43; y++) chunk.setBlock(lx, y, lz, BLOCK.HOTEL_WALL);
          }

          // Upper Ballroom Gallery (y=38) with 3D Railing Balustrades + Banquet Tables below!
          if ((rx <= 3 || rx >= 20 || rz <= 3 || rz >= 20) && !(rx >= 4 && rx <= 19 && rz >= 4 && rz <= 19)) {
            chunk.setBlock(lx, 38, lz, BLOCK.DARK_MARBLE);
            if (rx === 3 || rx === 20 || rz === 3 || rz === 20) chunk.setBlock(lx, 39, lz, BLOCK.RAILING);
          } else if ((rx === 7 || rx === 16) && (rz === 14 || rz === 16)) {
            chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
          } else if ((rx === 6 || rx === 8 || rx === 15 || rx === 17) && rz === 15) {
            chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
          }

          if (rx >= 11 && rx <= 12 && rz >= 4 && rz <= 9) {
            const sy = 38 - (rz - 4);
            chunk.setBlock(lx, sy, lz, BLOCK.HOTEL_CARPET);
            chunk.setBlock(lx, sy - 1, lz, BLOCK.DARK_MARBLE);
          }

          const dc = Math.hypot(rx - 11.5, rz - 11.5);
          if (dc <= 1.6) {
            chunk.setBlock(lx, 43, lz, BLOCK.DARK_MARBLE);
            chunk.setBlock(lx, 42, lz, BLOCK.GLASS);
            chunk.setBlock(lx, 41, lz, dc < 0.8 ? BLOCK.GLOWSTONE : BLOCK.GLASS);
          }
          continue;
        }

        if (isReceptionLobby) {
          // Grand Abandoned Hotel Reception Check-In Lobby!
          chunk.setBlock(lx, 39, lz, ((rx % 8 === 4) && (rz % 8 === 4)) ? BLOCK.GLOWSTONE : BLOCK.CEILING_TILE);
          chunk.setBlock(lx, 40, lz, BLOCK.OAK_PLANKS);
          const onOuter = (rx === 23 || rz === 23);
          if (onOuter) {
            for (let y = 33; y <= 38; y++) chunk.setBlock(lx, y, lz, BLOCK.HOTEL_WALL);
          } else if (rz === 18 && rx >= 7 && rx <= 17) {
            // Long Dark Marble Reception Check-In Counter + CRT Reservation Terminal!
            chunk.setBlock(lx, 33, lz, BLOCK.DARK_MARBLE);
            if (rx === 10 || rx === 15) chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
          } else if (rz === 21 && rx >= 8 && rx <= 16) {
            // Guest room key-cubbies & mail slots behind front desk
            chunk.setBlock(lx, 33, lz, BLOCK.BOOKSHELF);
            chunk.setBlock(lx, 34, lz, BLOCK.BOOKSHELF);
            chunk.setBlock(lx, 35, lz, BLOCK.BOOKSHELF);
          } else if ((rx === 7 || rx === 16) && (rz === 8 || rz === 11)) {
            chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
          } else if ((rx === 8 || rx === 15) && rz === 9) {
            chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
          }
          continue;
        }

        // Standard Wing Ceiling
        chunk.setBlock(lx, 37, lz, BLOCK.CEILING_TILE);
        chunk.setBlock(lx, 38, lz, BLOCK.OAK_PLANKS);

        const inHall = rx <= 3 || rz <= 3;

        if (inHall) {
          if ((rx === 1 && rz % 8 === 0) || (rz === 1 && rx % 8 === 0)) {
            if (hash2D(wx, wz, seed ^ 410) > 0.28) chunk.setBlock(lx, 37, lz, BLOCK.GLOWSTONE);
          }
          if (rx === 2 && rz === 13) chunk.setBlock(lx, 36, lz, BLOCK.EXIT_SIGN);
        } else {
          const suiteIdx = rx < 13 ? 0 : 1;
          const sx = suiteIdx === 0 ? rx - 4 : rx - 14;
          const sz = rz - 4;
          const roomHalf = sz < 10 ? 0 : 1;
          const isHauntedRoom237 = hash2D(mx * 4 + suiteIdx * 2 + roomHalf, mz, seed ^ 477) > 0.72;

          const outerWall = rx === 4 || rx === 13 || rx === 23 || rz === 4 || rz === 13 || rz === 23;
          const lzRoom = sz % 10;
          const inBath = sx >= 5 && sx <= 8 && lzRoom >= 6 && lzRoom <= 9;
          const bathWall = (sx === 5 && lzRoom >= 6) || (lzRoom === 6 && sx >= 5);
          const bathDoor = sx === 5 && lzRoom === 7;
          const isSuiteDoor = (rx === 4 && (rz === 7 || rz === 17)) || (rz === 4 && (rx === 8 || rx === 18));

          if (isHauntedRoom237 && !outerWall && !bathWall) {
            // Haunted "Room 237" crime-scene blood trail from bathtub out toward doorway!
            if ((lzRoom === 7 && sx >= 2 && sx <= 7) || (sx === 3 && lzRoom === 6)) {
              chunk.setBlock(lx, 32, lz, BLOCK.BLOOD_STAIN_FLOOR);
            }
            if (sx === 4 && lzRoom === 4) {
              chunk.setBlock(lx, 36, lz, BLOCK.HANGING_BULB);
            }
          }

          if (inBath && !outerWall) {
            chunk.setBlock(lx, 32, lz, isHauntedRoom237 && sx === 7 && lzRoom === 8 ? BLOCK.BLOOD_STAIN_FLOOR : (isHauntedRoom237 ? BLOCK.CRACKED_POOL_TILE : BLOCK.POOL_TILE));
            if (sx === 7 && lzRoom === 8) {
              chunk.setBlock(lx, 37, lz, isHauntedRoom237 ? BLOCK.CEILING_TILE : BLOCK.FLUORESCENT);
              if (isHauntedRoom237) chunk.setBlock(lx, 36, lz, BLOCK.EMERGENCY_LIGHT);
            }
          }

          if (outerWall) {
            const isElevator = rx === 4 && (rz === 11 || rz === 12);
            const isVending = rz === 4 && rx === 12;
            for (let y = 33; y <= 36; y++) {
              if (isSuiteDoor && y <= 34) {
                if (isHauntedRoom237 && y === 33 && rx === 4 && rz === 17) {
                  chunk.setBlock(lx, y, lz, BLOCK.CAUTION_BARRICADE);
                }
                continue;
              }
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
              chunk.setBlock(lx, y, lz, isHauntedRoom237 ? BLOCK.HOSPITAL_WALL : BLOCK.PLASTER_WHITE);
            }
          } else if (inBath) {
            if (sx === 8 && lzRoom === 8) chunk.setBlock(lx, 33, lz, BLOCK.GLASS);
            if (sx === 7 && lzRoom === 9) chunk.setBlock(lx, 33, lz, BLOCK.DARK_MARBLE);
          } else {
            // Fine 3D Guest Suite Furnishings: Double Bed, 3D Writing Desk + CRT TV / Lamp, 3D Chair, Wardrobe Lockers!
            if (sx >= 1 && sx <= 2 && lzRoom >= 2 && lzRoom <= 4) {
              chunk.setBlock(lx, 33, lz, lzRoom === 2 ? BLOCK.SNOW_BLOCK : BLOCK.HOTEL_CARPET);
              if (lzRoom === 2) chunk.setBlock(lx, 34, lz, BLOCK.OAK_PLANKS);
            } else if (sx === 7 && lzRoom === 2) {
              chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
              const lampRoll = hash2D(mx + suiteIdx, mz, seed ^ 433);
              if (lampRoll > 0.65) chunk.setBlock(lx, 34, lz, BLOCK.CRT_MONITOR);
              else if (lampRoll > 0.30) chunk.setBlock(lx, 34, lz, BLOCK.TORCH);
            } else if (sx === 6 && lzRoom === 2) {
              chunk.setBlock(lx, 33, lz, BLOCK.CHAIR);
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
  // 5. LEVEL 1 — ENDLESS PARKING DECK (Expanded with Quarantine Crash Bays, Security Booth & 3D Sprinkler Pipes!)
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

        const isQuarantineSector = !(mx === 0 && mz === 0) && hash2D(mx, mz, seed ^ 505) > 0.72;

        chunk.setBlock(lx, 21, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 22, lz, BLOCK.CONCRETE);
        chunk.setBlock(lx, 23, lz, BLOCK.WATER);

        const isPillar = ((rx === 6 || rx === 7 || rx === 17 || rx === 18) && (rz === 6 || rz === 7 || rz === 17 || rz === 18)) && distSpawn > 3;
        const inDriveLane = rx <= 5 || rz <= 5;
        const inRamp = rx >= 8 && rx <= 11 && rz >= 8 && rz <= 15;
        const inStairCore = rx >= 19 && rz >= 19;

        for (let d = 0; d < DECKS.length; d++) {
          const fy = DECKS[d];
          const cy = fy + 7;

          if (!inRamp || d === 0) {
            if (inStairCore && rx >= 20 && rx <= 22 && rz >= 20 && rz <= 22) {
              if (d === 0) chunk.setBlock(lx, fy, lz, BLOCK.CONCRETE);
            } else if (inDriveLane) {
              const isDrain = rx === 3 && rz === 12;
              const isLaneLine = (rx === 2 && (rz & 3) === 0);
              const isBlood = isQuarantineSector && rx >= 3 && rx <= 4 && rz >= 9 && rz <= 11;
              chunk.setBlock(lx, fy, lz, isDrain ? BLOCK.IRON_GRATE : isBlood ? BLOCK.BLOOD_STAIN_FLOOR : isLaneLine ? BLOCK.HAZARD_STRIPE : BLOCK.ASPHALT);
            } else {
              const isStallLine = (rz % 4 === 0) && rx >= 12 && rx <= 16;
              chunk.setBlock(lx, fy, lz, isStallLine ? BLOCK.PLASTER_WHITE : BLOCK.CONCRETE);
            }
          }

          if (isPillar) {
            for (let y = fy + 1; y <= cy; y++) {
              chunk.setBlock(lx, y, lz, y === fy + 2 ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);
            }
          }

          // Quarantine roadblocks & Security Guard Booth near Stair Core!
          if (isQuarantineSector && inDriveLane && rz === 14 && (rx === 2 || rx === 4) && distSpawn > 4) {
            chunk.setBlock(lx, fy + 1, lz, BLOCK.CAUTION_BARRICADE);
          }
          if (!inStairCore && rx === 18 && rz === 18) {
            chunk.setBlock(lx, fy + 1, lz, BLOCK.OFFICE_DESK);
            chunk.setBlock(lx, fy + 2, lz, BLOCK.CRT_MONITOR);
          }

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

          // Abandoned Parked Blocky Vehicles
          const stallIdx = Math.floor(rz / 4);
          const sz = rz % 4;
          const hasCar = !inStairCore && rx >= 13 && rx <= 16 && stallIdx >= 2 && stallIdx <= 3 &&
                         hash2D(mx * 10 + stallIdx, mz * 10 + d, seed ^ 515) < 0.48;
          if (hasCar && sz >= 1 && sz <= 2) {
            const carStyle = hash2D(mx + stallIdx, mz + d, seed ^ 516);
            const bodyBlock = carStyle < 0.35 ? BLOCK.RUSTED_METAL : carStyle < 0.7 ? BLOCK.PLASTER_WHITE : BLOCK.TERRACOTTA_TILE;
            const headlightsOn = carStyle > 0.76;
            if ((rx === 13 || rx === 16)) {
              chunk.setBlock(lx, fy + 1, lz, rx === 13 && headlightsOn ? BLOCK.GLOWSTONE : BLOCK.DARK_MARBLE);
            } else {
              chunk.setBlock(lx, fy + 1, lz, bodyBlock);
              chunk.setBlock(lx, fy + 2, lz, rx === 14 ? BLOCK.GLASS : bodyBlock);
            }
          }

          // Waffle-Slab Ceiling Girder Ribs, 3D Fire-Sprinkler Pipe Conduits & Lights
          if (!inRamp && !inStairCore) {
            const isGirder = (rx % 6 === 0) || (rz % 6 === 0);
            const isPipe = rx === 4 || rz === 4;
            const isTube = rx === 2 && (rz % 8 === 2 || rz % 8 === 3);
            const tubeLit = (mx === 0 && mz === 0 && d === 1) || hash2D(mx * 3 + d, mz * 3 + (rz >> 3), seed ^ 530) > 0.42;

            if (isQuarantineSector && rx === 2 && rz === 10) {
              chunk.setBlock(lx, cy - 1, lz, BLOCK.EMERGENCY_LIGHT);
            } else if (isPipe) {
              chunk.setBlock(lx, cy - 1, lz, BLOCK.PIPE_CONDUIT);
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

        // Sloped Vehicle Ramps with 3D Steel Safety Railings
        if (inRamp) {
          const stepH = rz - 7;
          chunk.setBlock(lx, 24 + stepH, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, 32 + stepH, lz, BLOCK.CONCRETE);
          if (rx === 8 || rx === 11) {
            chunk.setBlock(lx, 25 + stepH, lz, BLOCK.RAILING);
            chunk.setBlock(lx, 33 + stepH, lz, BLOCK.RAILING);
          }
        }
      }
    }
  }

  // =========================================================================
  // 6. LEVEL 94 — DREAMCORE SUBURBIA (Expanded to 5 Lot Archetypes including Abandoned Clinic + FurnishedCRT Living Rooms!)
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
        const lotType = lotRoll < 0.36 ? 0 : lotRoll < 0.62 ? 1 : lotRoll < 0.78 ? 2 : lotRoll < 0.90 ? 4 : 3;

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
          if ((rx === 5 && rz === 14) || (rz === 5 && rx === 14)) {
            for (let sy = 1; sy <= 4; sy++) chunk.setBlock(lx, h + sy, lz, BLOCK.PIPE_CONDUIT);
            chunk.setBlock(lx, h + 5, lz, BLOCK.GLOWSTONE);
          } else if (rx === 5 && rz === 16) {
            chunk.setBlock(lx, h + 1, lz, BLOCK.CHAIR); // Lonely bus-stop bench!
          }
          continue;
        }

        chunk.setBlock(lx, h, lz, BLOCK.GRASS);

        if (lotType <= 1 && ((rx === 7 || rx === 24) && rz >= 7 && rz <= 24 || (rz === 7 || rz === 24) && rx >= 7 && rx <= 24)) {
          if (!(rz === 7 && rx >= 13 && rx <= 15) && ((rx + rz) & 1) === 0) {
            chunk.setBlock(lx, h + 1, lz, BLOCK.PLASTER_WHITE);
          }
        }

        if (lotType === 0) {
          // Archetype 0: 2-Story Uncanny Colonial House with Glowing CRT TV visible through dark window + Attic Bulb!
          if (rx >= 10 && rx <= 18 && rz >= 9 && rz <= 16) {
            const hx = rx - 10;
            const hz = rz - 9;
            chunk.setBlock(lx, h, lz, hz <= 1 ? BLOCK.CONCRETE : BLOCK.OAK_PLANKS);

            if (hz <= 1) {
              if ((hx === 0 || hx === 8 || hx === 3 || hx === 5) && hz === 0) {
                for (let py = 1; py <= 3; py++) chunk.setBlock(lx, h + py, lz, BLOCK.PLASTER_WHITE);
              }
              chunk.setBlock(lx, h + 4, lz, BLOCK.BRICKS);
            } else {
              const onWall = hx === 0 || hx === 8 || hz === 2 || hz === 7;
              chunk.setBlock(lx, h + 4, lz, BLOCK.OAK_PLANKS);
              for (let dy = 1; dy <= 7; dy++) {
                if (hx === 8 && hz === 6) {
                  chunk.setBlock(lx, h + dy, lz, BLOCK.BRICKS);
                } else if (onWall) {
                  const isDoor = hz === 2 && hx === 4 && dy <= 2;
                  const isWin = (dy === 2 || dy === 6) && (hx === 2 || hx === 6 || hz === 4);
                  if (isDoor) continue;
                  chunk.setBlock(lx, h + dy, lz, isWin ? BLOCK.GLASS : BLOCK.PLASTER_WHITE);
                }
              }
              // Uncanny Living Room interior: lone CRT television glowing in front of an empty chair!
              if (!onWall && hx === 2 && hz === 5) {
                chunk.setBlock(lx, h + 1, lz, BLOCK.OFFICE_DESK);
                chunk.setBlock(lx, h + 2, lz, BLOCK.CRT_MONITOR);
              } else if (!onWall && hx === 4 && hz === 5) {
                chunk.setBlock(lx, h + 1, lz, BLOCK.CHAIR);
              }
              const roofStep = Math.min(hx, 8 - hx);
              chunk.setBlock(lx, h + 8 + Math.floor(roofStep * 0.6), lz, BLOCK.BRICKS);
              if (hx === 4 && hz === 4 && hash2D(lotX, lotZ, seed ^ 615) > 0.30) {
                chunk.setBlock(lx, h + 6, lz, BLOCK.HANGING_BULB);
              }
            }
          } else if (rx >= 12 && rx <= 18 && rz >= 19 && rz <= 22) {
            const onRim = rx === 12 || rx === 18 || rz === 19 || rz === 22;
            chunk.setBlock(lx, h, lz, onRim ? BLOCK.POOL_TILE : BLOCK.WATER);
            chunk.setBlock(lx, h - 1, lz, (rx === 15 && rz === 20) ? BLOCK.SKYLIGHT : BLOCK.POOL_TILE);
          }
        } else if (lotType === 1) {
          // Archetype 1: Mid-Century Ranch House + Furnished Interior + Terracotta Patio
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
            if (rx === 11 && rz === 15) {
              chunk.setBlock(lx, h + 1, lz, BLOCK.OFFICE_DESK);
              chunk.setBlock(lx, h + 2, lz, BLOCK.CRT_MONITOR);
            } else if (rx === 12 && rz === 15) {
              chunk.setBlock(lx, h + 1, lz, BLOCK.CHAIR);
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
            if (!onWall && (rx === 13 || rx === 17) && (rz === 13 || rz === 16 || rz === 18)) {
              chunk.setBlock(lx, h + 1, lz, BLOCK.CHAIR); // Chapel pews!
            }
            const peak = 3 - Math.abs(rx - 15);
            chunk.setBlock(lx, h + 7 + peak, lz, BLOCK.DARK_MARBLE);
            if (rx >= 14 && rx <= 16 && rz >= 10 && rz <= 12) {
              for (let sy = 8; sy <= 15; sy++) {
                chunk.setBlock(lx, h + sy, lz, sy === 13 ? BLOCK.GLOWSTONE : BLOCK.PLASTER_WHITE);
              }
            }
          }
        } else if (lotType === 4) {
          // Archetype 4: Abandoned Suburban Clinic / Psychiatric Sanitarium!
          if (rx >= 10 && rx <= 21 && rz >= 10 && rz <= 19) {
            const onWall = rx === 10 || rx === 21 || rz === 10 || rz === 19;
            chunk.setBlock(lx, h, lz, BLOCK.CHECKER_TILE);
            for (let dy = 1; dy <= 5; dy++) {
              if (onWall) {
                const isDoor = rz === 10 && (rx === 15 || rx === 16) && dy <= 2;
                const isBarWin = (dy === 2 || dy === 3) && (rx === 12 || rx === 19 || rz === 14);
                if (isDoor) continue;
                if (rz === 10 && rx === 15 && dy === 3) {
                  chunk.setBlock(lx, h + dy, lz, BLOCK.EMERGENCY_LIGHT);
                } else {
                  chunk.setBlock(lx, h + dy, lz, isBarWin ? BLOCK.IRON_BARS : BLOCK.HOSPITAL_WALL);
                }
              }
            }
            if (!onWall && rx === 18 && rz === 16) {
              chunk.setBlock(lx, h + 1, lz, BLOCK.OFFICE_DESK);
              chunk.setBlock(lx, h + 2, lz, BLOCK.CRT_MONITOR);
            } else if (!onWall && rx === 13 && rz === 16) {
              chunk.setBlock(lx, h, lz, BLOCK.BLOOD_STAIN_FLOOR);
              chunk.setBlock(lx, h + 1, lz, BLOCK.CHAIR);
            }
            chunk.setBlock(lx, h + 6, lz, BLOCK.CONCRETE);
          }
        } else {
          // Archetype 3: Empty Neighborhood Park + Gazebo + Lone Oak Tree
          if (rx >= 13 && rx <= 17 && rz >= 13 && rz <= 17) {
            chunk.setBlock(lx, h, lz, BLOCK.COBBLESTONE);
            if ((rx === 13 || rx === 17) && (rz === 13 || rz === 17)) {
              for (let y = 1; y <= 3; y++) chunk.setBlock(lx, h + y, lz, BLOCK.OAK_PLANKS);
            }
            chunk.setBlock(lx, h + 4, lz, BLOCK.OAK_PLANKS);
            if (rx === 15 && rz === 15) chunk.setBlock(lx, h + 3, lz, BLOCK.HANGING_BULB);
          } else if (rx === 21 && rz === 21) {
            for (let y = 1; y <= 4; y++) chunk.setBlock(lx, h + y, lz, BLOCK.OAK_LOG);
            chunk.setBlock(lx, h + 5, lz, BLOCK.OAK_LEAVES);
          }
        }
      }
    }
  }

  // =========================================================================
  // 7. THE GHOST SUBWAY (Expanded with 3D Railings, CRT Departure Screens, 3D Platform Chairs & Pipe Tunnels!)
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
        const rx = mod(wx, PERIOD_X);
        const rz = mod(wz, PERIOD_Z);
        const carCellZ = Math.floor(wz / PERIOD_Z);

        chunk.setBlock(lx, 29, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 30, lz, BLOCK.CONCRETE);

        const inTrack1 = rx >= 7 && rx <= 11;
        const inTrack2 = rx >= 12 && rx <= 16;
        const inTracks = inTrack1 || inTrack2;
        const inOuterWall = rx >= 24 || rx === 0;

        const archDist = Math.abs(rx - 12.5);
        const ceilY = archDist < 5 ? 47 : archDist < 9 ? 46 : 45;
        const isArchRib = rz % 8 === 0;
        chunk.setBlock(lx, ceilY, lz, isArchRib ? BLOCK.DARK_MARBLE : BLOCK.SUBWAY_TILE);
        chunk.setBlock(lx, ceilY + 1, lz, BLOCK.CONCRETE);

        if ((rx === 4 || rx === 12 || rx === 20) && (rz % 6 === 2 || rz % 6 === 3)) {
          chunk.setBlock(lx, ceilY, lz, BLOCK.FLUORESCENT);
        }
        if (rx === 1 || rx === 23) chunk.setBlock(lx, ceilY - 1, lz, BLOCK.PIPE_CONDUIT);

        // Upper Ticket Mezzanine Overpass Bridge at y=40 with 3D Railing Overlook & Ticket Booth CRT!
        if (rz <= 7 && rx >= 1 && rx <= 23) {
          const isStairOpening = rx >= 19 && rx <= 21 && rz >= 1 && rz <= 7;
          if (!isStairOpening) {
            chunk.setBlock(lx, 40, lz, BLOCK.TERRACOTTA_TILE);
            if (rz === 7) chunk.setBlock(lx, 41, lz, BLOCK.RAILING);
            if (rz === 3 && rx >= 4 && rx <= 14) {
              chunk.setBlock(lx, 41, lz, (rx & 1) ? BLOCK.RAILING : BLOCK.AIR);
            }
            if (rx >= 15 && rx <= 17 && rz >= 2 && rz <= 4) {
              chunk.setBlock(lx, 41, lz, rx === 16 && rz === 3 ? BLOCK.OFFICE_DESK : BLOCK.DARK_MARBLE);
              chunk.setBlock(lx, 42, lz, rx === 16 && rz === 3 ? BLOCK.CRT_MONITOR : BLOCK.GLASS);
              chunk.setBlock(lx, 43, lz, rx === 16 && rz === 2 ? BLOCK.EXIT_SIGN : BLOCK.DARK_MARBLE);
            }
          }
        }

        if (inOuterWall) {
          const isCrossPassage = rz >= 14 && rz <= 18;
          for (let y = 31; y < ceilY; y++) {
            if (isCrossPassage && y >= 34 && y <= 37) {
              if (y === 34 && rz === 16 && (carCellZ % 3 === 0)) {
                chunk.setBlock(lx, y, lz, BLOCK.CAUTION_BARRICADE);
              }
              continue;
            }
            if (isCrossPassage && y === 38 && rz === 16) {
              chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN);
            } else if (y >= 35 && y <= 37 && rz >= 8 && rz <= 11) {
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
          if (inTrack2 && rx === 14 && rz === 12) {
            chunk.setBlock(lx, 32, lz, BLOCK.EMERGENCY_LIGHT);
          }

          const hasCar = inTrack1 && rz >= 2 && rz <= 20 && mod(carCellZ, 3) !== 2;
          if (hasCar) {
            chunk.setBlock(lx, 32, lz, BLOCK.RUSTED_METAL);
            chunk.setBlock(lx, 33, lz, (rx === 9 && rz === 11 && (carCellZ & 1)) ? BLOCK.BLOOD_STAIN_FLOOR : BLOCK.CHECKER_TILE);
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
                chunk.setBlock(lx, y, lz, BLOCK.CHAIR);
              }
            }
          }
        } else {
          for (let y = 31; y <= 32; y++) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
          const isYellowEdge = rx === 6 || rx === 17;
          chunk.setBlock(lx, 33, lz, isYellowEdge ? BLOCK.HAZARD_STRIPE : BLOCK.CONCRETE);

          if (rx >= 19 && rx <= 21 && rz >= 7 && rz <= 13) {
            const stepY = 33 + (13 - rz);
            chunk.setBlock(lx, stepY, lz, BLOCK.SUBWAY_TILE);
            if (stepY > 33) chunk.setBlock(lx, stepY - 1, lz, BLOCK.CONCRETE);
          } else {
            if ((rx === 3 || rx === 20) && rz === 10) {
              for (let y = 34; y < ceilY; y++) chunk.setBlock(lx, y, lz, BLOCK.DARK_MARBLE);
            } else if (rx === 4 && rz === 10) {
              chunk.setBlock(lx, 37, lz, BLOCK.CRT_MONITOR); // Overhead train arrival CRT monitor!
            } else if (rx === 3 && rz >= 15 && rz <= 17) {
              chunk.setBlock(lx, 34, lz, BLOCK.CHAIR); // 3D Platform waiting chairs!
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

        const n = world.contNoise.noise2(mx * 0.45, mz * 0.45);
        const terraceH = (mx === 0 && mz === 0) ? 32 : (n > 0.16 ? 36 : n < -0.16 ? 28 : 32);

        chunk.setBlock(lx, 24, lz, BLOCK.BEDROCK);
        for (let y = 25; y < terraceH; y++) {
          chunk.setBlock(lx, y, lz, y === terraceH - 1 ? BLOCK.DARK_MARBLE : BLOCK.CHECKER_TILE);
        }

        const feat = hash2D(mx, mz, seed ^ 801);
        const neon = ((mx + mz) & 1) === 0 ? BLOCK.NEON_CYAN : BLOCK.NEON_PINK;

        if (distSpawn > 5 && feat < 0.30 && rx >= 5 && rx <= 18 && rz >= 5 && rz <= 18) {
          const onRim = rx === 5 || rx === 18 || rz === 5 || rz === 18;
          chunk.setBlock(lx, terraceH - 1, lz, (rx === 11 || rz === 11) ? neon : BLOCK.DARK_MARBLE);
          chunk.setBlock(lx, terraceH, lz, onRim ? BLOCK.DARK_MARBLE : BLOCK.WATER);
        } else {
          chunk.setBlock(lx, terraceH, lz, BLOCK.CHECKER_TILE);
        }

        if (distSpawn < 3.0) continue;

        if (feat >= 0.30 && feat < 0.58) {
          const onCol = (rx === 4 || rx === 19) && (rz % 4 === 0) && rz >= 4 && rz <= 20;
          if (onCol) {
            const brokenTop = 6 + ((hash2D(wx, wz, seed ^ 812) * 4) | 0);
            for (let dy = 1; dy <= brokenTop; dy++) chunk.setBlock(lx, terraceH + dy, lz, BLOCK.PLASTER_WHITE);
          }
          if ((rx === 4 || rx === 19) && rz >= 4 && rz <= 16) {
            chunk.setBlock(lx, terraceH + 8, lz, BLOCK.PLASTER_WHITE);
          }
          // Surreal lone CRT terminal & chair in center of colonnade
          if (rx === 11 && rz === 12) {
            chunk.setBlock(lx, terraceH + 1, lz, BLOCK.OFFICE_DESK);
            chunk.setBlock(lx, terraceH + 2, lz, BLOCK.CRT_MONITOR);
          } else if (rx === 12 && rz === 12) {
            chunk.setBlock(lx, terraceH + 1, lz, BLOCK.CHAIR);
          }
        }

        if (feat >= 0.58 && feat < 0.78 && rx >= 10 && rx <= 13 && rz >= 10 && rz <= 13) {
          const isCore = rx >= 11 && rx <= 12 && rz >= 11 && rz <= 12;
          const topH = isCore ? 18 : 15;
          for (let dy = 1; dy <= topH; dy++) {
            chunk.setBlock(lx, terraceH + dy, lz, (isCore && (dy % 4 === 0 || dy >= 16)) ? neon : BLOCK.DARK_MARBLE);
          }
        }

        if (rz >= 1 && rz <= 2 && rx >= 6 && rx <= 15) {
          const sy = terraceH + 1 + (rx - 6);
          chunk.setBlock(lx, sy, lz, BLOCK.CHECKER_TILE);
          chunk.setBlock(lx, sy - 1, lz, BLOCK.DARK_MARBLE);
        }
        if (rz >= 1 && rz <= 2 && rx >= 16 && rx <= 23) {
          chunk.setBlock(lx, terraceH + 10, lz, BLOCK.CHECKER_TILE);
          if (rz === 1) chunk.setBlock(lx, terraceH + 11, lz, BLOCK.RAILING);
        }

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
  // 9. THE ENDLESS ARCHIVE (Expanded with 3D Study Desks, Chairs, 3D Gallery Railings & Forbidden Restricted Cage!)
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
          const dx = Math.abs(rx - 11.5);
          const dz = Math.abs(rz - 11.5);
          const octDist = Math.max(dx, dz) + Math.min(dx, dz) * 0.42;
          const inWell = octDist < 6.8;

          if (!inWell) {
            chunk.setBlock(lx, 32, lz, rx <= 2 || rz <= 2 ? BLOCK.DARK_MARBLE : BLOCK.OAK_PLANKS);
            chunk.setBlock(lx, 40, lz, BLOCK.IRON_GRATE);
            if (Math.abs(octDist - 7.1) < 0.6 && distSpawn > 2.5) {
              chunk.setBlock(lx, 33, lz, BLOCK.RAILING);
              chunk.setBlock(lx, 41, lz, BLOCK.RAILING);
            }
          }

          // 3D Study Desks, Chairs & Banker Torches/CRT Catalog Terminals on Ground Floor (y=24)
          if (inWell && (rx === 9 || rx === 14) && rz >= 8 && rz <= 15) {
            chunk.setBlock(lx, 25, lz, BLOCK.OFFICE_DESK);
            if (rz === 10) chunk.setBlock(lx, 26, lz, BLOCK.TORCH);
            else if (rz === 13) chunk.setBlock(lx, 26, lz, BLOCK.CRT_MONITOR);
          } else if (inWell && (rx === 8 || rx === 15) && (rz === 10 || rz === 13)) {
            chunk.setBlock(lx, 25, lz, BLOCK.CHAIR);
          }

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

          if (rx === 3 && rz >= 6 && rz <= 13) {
            const sy = 32 + (rz - 6);
            chunk.setBlock(lx, sy, lz, BLOCK.OAK_PLANKS);
          }
          if (rz === 3 && rx >= 6 && rx <= 13) {
            const sy = 32 - (rx - 6);
            chunk.setBlock(lx, sy, lz, BLOCK.OAK_PLANKS);
          }

          const domeY = octDist < 5 ? 52 : 50;
          chunk.setBlock(lx, domeY, lz, octDist < 2.6 ? BLOCK.SKYLIGHT : BLOCK.OAK_PLANKS);
          if (domeY === 50) {
            chunk.setBlock(lx, 51, lz, BLOCK.OAK_PLANKS);
            chunk.setBlock(lx, 52, lz, BLOCK.OAK_PLANKS);
          }
          if (rx >= 11 && rx <= 12 && rz >= 11 && rz <= 12) {
            for (let y = 37; y < domeY; y++) {
              chunk.setBlock(lx, y, lz, (y === 37 || y === 43) ? BLOCK.GLOWSTONE : BLOCK.PIPE_CONDUIT);
            }
          }
        } else {
          // Claustrophobic Multi-Aisle Book-Stack Labyrinth + Iron-Bar Forbidden Archive Vault!
          const inRestricted = rx >= 15 && rx <= 21 && rz >= 15 && rz <= 21;
          chunk.setBlock(lx, 32, lz, inRestricted && rx === 18 && rz === 18 ? BLOCK.BLOOD_STAIN_FLOOR : ((rx % 4 === 2) ? BLOCK.IRON_GRATE : BLOCK.OAK_PLANKS));
          chunk.setBlock(lx, 40, lz, BLOCK.IRON_GRATE);
          chunk.setBlock(lx, 48, lz, BLOCK.OAK_PLANKS);

          if (inRestricted) {
            const onCage = rx === 15 || rx === 21 || rz === 15 || rz === 21;
            const isCageDoor = rx === 15 && rz === 18;
            if (onCage) {
              for (let y = 33; y <= 39; y++) {
                if (isCageDoor && y <= 34) continue;
                chunk.setBlock(lx, y, lz, BLOCK.IRON_BARS);
              }
            } else if (rx === 18 && rz === 18) {
              chunk.setBlock(lx, 33, lz, BLOCK.OFFICE_DESK);
              chunk.setBlock(lx, 39, lz, BLOCK.EMERGENCY_LIGHT);
            }
          } else {
            const inStack = (rx % 4 === 0) && !(rz >= 10 && rz <= 13) && !(rz === (hash2D(mx + rx, mz, seed ^ 912) * 20 | 0));
            if (inStack) {
              for (let y = 25; y <= 47; y++) {
                if (y === 32 || y === 40) continue;
                chunk.setBlock(lx, y, lz, (y % 6 === 0) ? BLOCK.OAK_LOG : BLOCK.BOOKSHELF);
              }
            }
          }
          if (rx % 8 === 2 && rz % 8 === 4) {
            chunk.setBlock(lx, 39, lz, BLOCK.HANGING_BULB);
            chunk.setBlock(lx, 47, lz, BLOCK.GLOWSTONE);
          }
        }
      }
    }
  }

  // =========================================================================
  // 10. BRUTALIST MEGASTRUCTURE (Expanded with 3D Bridge Railings, Reactor Pipe Conduits & Control Consoles!)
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

        chunk.setBlock(lx, 6, lz, BLOCK.BEDROCK);
        chunk.setBlock(lx, 7, lz, BLOCK.CONCRETE);

        const onBridgeX = rz <= 4;
        const onBridgeZ = rx <= 4;
        if (onBridgeX || onBridgeZ) {
          const isCenterGrate = (rx === 2 && !onBridgeX) || (rz === 2 && !onBridgeZ);
          chunk.setBlock(lx, 44, lz, isCenterGrate ? BLOCK.IRON_GRATE : BLOCK.CONCRETE);
          chunk.setBlock(lx, 60, lz, BLOCK.CONCRETE);

          const isOuter = (onBridgeX && !onBridgeZ && (rz === 0 || rz === 4)) ||
                          (onBridgeZ && !onBridgeX && (rx === 0 || rx === 4));
          if (isOuter) {
            chunk.setBlock(lx, 45, lz, (rx % 8 === 0 || rz % 8 === 0) ? BLOCK.HAZARD_STRIPE : BLOCK.RAILING);
            chunk.setBlock(lx, 61, lz, BLOCK.RAILING);
            chunk.setBlock(lx, 38, lz, BLOCK.RAILING);
          }
          chunk.setBlock(lx, 37, lz, BLOCK.IRON_GRATE);
          if (rx === 2 || rz === 2) chunk.setBlock(lx, 42, lz, BLOCK.PIPE_CONDUIT);
          if ((rx === 1 && rz % 10 === 0) || (rz === 1 && rx % 10 === 0)) {
            chunk.setBlock(lx, 44, lz, BLOCK.SKYLIGHT);
          }
        }

        if (rz >= 5 && rz <= 6 && rx >= 6 && rx <= 21) {
          const sy = 44 + (rx - 5);
          chunk.setBlock(lx, sy, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, sy - 1, lz, BLOCK.CONCRETE);
          if (rz === 6) chunk.setBlock(lx, sy + 1, lz, BLOCK.RAILING);
        }
        if (rx >= 5 && rx <= 6 && rz >= 6 && rz <= 12) {
          const sy = 44 - (rz - 5);
          chunk.setBlock(lx, sy, lz, BLOCK.IRON_GRATE);
        }

        if (Math.abs(rx - rz) <= 1 && rx >= 6 && rx <= 28) {
          const by = 22 + rx;
          chunk.setBlock(lx, by, lz, BLOCK.CONCRETE);
          chunk.setBlock(lx, by - 1, lz, BLOCK.CONCRETE);
        }

        const isSilo = ((gx + gz) & 1) !== 0;
        const towerTop = 70 + Math.floor(hash2D(gx, gz, seed ^ 1001) * 24);

        if (isSilo) {
          const dSilo = Math.hypot(rx - 18.5, rz - 18.5);
          if (dSilo <= 9.5) {
            const onShell = dSilo >= 7.8;
            const onCore = dSilo <= 1.8;
            const onCatwalk = (Math.abs(rx - 18.5) <= 1.2 || Math.abs(rz - 18.5) <= 1.2);
            const isDoor = rx <= 11 && Math.abs(rz - 18.5) <= 1.8;

            for (let y = 8; y <= towerTop; y++) {
              if (onCore) {
                chunk.setBlock(lx, y, lz, (y % 5 === 0) ? BLOCK.SKYLIGHT : (y % 9 === 0 ? BLOCK.EMERGENCY_LIGHT : BLOCK.PIPE_CONDUIT));
              } else if (onShell) {
                if (isDoor && ((y >= 45 && y <= 48) || (y >= 38 && y <= 40))) continue;
                if (isDoor && y === 49) { chunk.setBlock(lx, y, lz, BLOCK.EXIT_SIGN); continue; }
                const slit = (y % 12 >= 4 && y % 12 <= 9) && (Math.abs(rx - 18.5) <= 1.0 || Math.abs(rz - 18.5) <= 1.0);
                if (!slit) chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
              } else if ((y === 44 || y === 37 || y === 60) && onCatwalk) {
                chunk.setBlock(lx, y, lz, BLOCK.IRON_GRATE);
                if (y === 44 && rx === 15 && rz === 18) {
                  chunk.setBlock(lx, 45, lz, BLOCK.OFFICE_DESK);
                  chunk.setBlock(lx, 46, lz, BLOCK.CRT_MONITOR);
                }
              }
            }
          }
          if (rx >= 5 && rx <= 11 && rz >= 17 && rz <= 20) {
            chunk.setBlock(lx, 44, lz, BLOCK.CONCRETE);
            chunk.setBlock(lx, 37, lz, BLOCK.IRON_GRATE);
          }
        } else if (rx >= 10 && rx <= 27 && rz >= 10 && rz <= 27) {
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
              if (!inChasm) {
                chunk.setBlock(lx, y, lz, BLOCK.CONCRETE);
                if (y === 44 && (rx === 14 || rx === 23) && rz >= 15 && rz <= 22) {
                  chunk.setBlock(lx, 45, lz, BLOCK.RAILING);
                }
              }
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
