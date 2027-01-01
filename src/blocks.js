'use strict';

(function (VC) {
  // Block IDs (0..63, stored in Uint8Array chunks)
  const BLOCK = {
    AIR: 0,
    GRASS: 1,
    DIRT: 2,
    STONE: 3,
    COBBLESTONE: 4,
    BEDROCK: 5,
    SAND: 6,
    GRAVEL: 7,
    OAK_LOG: 8,
    OAK_PLANKS: 9,
    OAK_LEAVES: 10,
    BIRCH_LOG: 11,
    BIRCH_PLANKS: 12,
    BIRCH_LEAVES: 13,
    SPRUCE_LOG: 14,
    SPRUCE_LEAVES: 15,
    WATER: 16,
    GLASS: 17,
    BRICKS: 18,
    COAL_ORE: 19,
    IRON_ORE: 20,
    GOLD_ORE: 21,
    DIAMOND_ORE: 22,
    CRAFTING_TABLE: 23,
    FURNACE: 24,
    TORCH: 25,
    SNOW_GRASS: 26,
    SNOW_BLOCK: 27,
    SANDSTONE: 28,
    CACTUS: 29,
    TALL_GRASS: 30,
    POPPY: 31,
    DANDELION: 32,
    GLOWSTONE: 33,
    BOOKSHELF: 34,
    TNT: 35,
    WALLPAPER: 36,
    DAMP_CARPET: 37,
    CEILING_TILE: 38,
    FLUORESCENT: 39,
    POOL_TILE: 40,
    SKYLIGHT: 41,
    CONCRETE: 42,
    HAZARD_STRIPE: 43,
    ASPHALT: 44,
    HOTEL_CARPET: 45,
    HOTEL_WALL: 46,
    MALL_TILE: 47,
    SUBWAY_TILE: 48,
    CHECKER_TILE: 49,
    NEON_CYAN: 50,
    NEON_PINK: 51,
    PLASTER_WHITE: 52,
    STAINED_WALLPAPER: 53,
    CRACKED_POOL_TILE: 54,
    VENT_DUCT: 55,
    IRON_GRATE: 56,
    EXIT_SIGN: 57,
    VENDING_MACHINE: 58,
    DARK_MARBLE: 59,
    TERRACOTTA_TILE: 60,
    RUSTED_METAL: 61,
    MOSSY_COBBLE: 62,
    PIPE_CONDUIT: 63,
    HANGING_BULB: 64,
    EMERGENCY_LIGHT: 65,
    CRT_MONITOR: 66,
    OFFICE_DESK: 67,
    CHAIR: 68,
    IRON_BARS: 69,
    RAILING: 70,
    LOCKER: 71,
    BLOOD_STAIN_FLOOR: 72,
    HOSPITAL_WALL: 73,
    CAUTION_BARRICADE: 74,
  };

  // Non-block Item / Tool IDs (100+)
  const ITEM = {
    STICK: 100,
    COAL: 101,
    IRON_INGOT: 102,
    GOLD_INGOT: 103,
    DIAMOND: 104,
    APPLE: 105,
    PORKCHOP: 106,

    WOOD_PICKAXE: 110,
    STONE_PICKAXE: 111,
    IRON_PICKAXE: 112,
    DIAMOND_PICKAXE: 113,

    WOOD_AXE: 114,
    STONE_AXE: 115,
    IRON_AXE: 116,
    DIAMOND_AXE: 117,

    WOOD_SHOVEL: 118,
    STONE_SHOVEL: 119,
    IRON_SHOVEL: 120,
    DIAMOND_SHOVEL: 121,

    WOOD_SWORD: 122,
    STONE_SWORD: 123,
    IRON_SWORD: 124,
    DIAMOND_SWORD: 125,
  };

  // Texture tile indices in WebGL2 TEXTURE_2D_ARRAY
  const TILE = {
    GRASS_TOP: 0,
    GRASS_SIDE: 1,
    DIRT: 2,
    STONE: 3,
    COBBLESTONE: 4,
    BEDROCK: 5,
    SAND: 6,
    GRAVEL: 7,
    OAK_LOG_TOP: 8,
    OAK_LOG_SIDE: 9,
    OAK_PLANKS: 10,
    OAK_LEAVES: 11,
    BIRCH_LOG_TOP: 12,
    BIRCH_LOG_SIDE: 13,
    BIRCH_PLANKS: 14,
    BIRCH_LEAVES: 15,
    SPRUCE_LOG_TOP: 16,
    SPRUCE_LOG_SIDE: 17,
    SPRUCE_LEAVES: 18,
    WATER: 19,
    GLASS: 20,
    BRICKS: 21,
    COAL_ORE: 22,
    IRON_ORE: 23,
    GOLD_ORE: 24,
    DIAMOND_ORE: 25,
    CRAFTING_TOP: 26,
    CRAFTING_SIDE: 27,
    FURNACE_TOP: 28,
    FURNACE_SIDE: 29,
    FURNACE_FRONT: 30,
    TORCH: 31,
    SNOW_TOP: 32,
    SNOW_GRASS_SIDE: 33,
    SANDSTONE_TOP: 34,
    SANDSTONE_SIDE: 35,
    CACTUS_TOP: 36,
    CACTUS_SIDE: 37,
    TALL_GRASS: 38,
    POPPY: 39,
    DANDELION: 40,
    GLOWSTONE: 41,
    BOOKSHELF: 42,
    TNT_TOP: 43,
    TNT_SIDE: 44,
    TNT_BOTTOM: 45,
    CRACK_0: 46, // 46..55 = 10 break stages
    WALLPAPER: 56,
    DAMP_CARPET: 57,
    CEILING_TILE: 58,
    FLUORESCENT: 59,
    POOL_TILE: 60,
    SKYLIGHT: 61,
    CONCRETE: 62,
    HAZARD_STRIPE: 63,
    ASPHALT: 64,
    HOTEL_CARPET: 65,
    HOTEL_WALL: 66,
    MALL_TILE: 67,
    SUBWAY_TILE: 68,
    CHECKER_TILE: 69,
    NEON_CYAN: 70,
    NEON_PINK: 71,
    PLASTER_WHITE: 72,
    STAINED_WALLPAPER: 73,
    CRACKED_POOL_TILE: 74,
    VENT_DUCT: 75,
    IRON_GRATE: 76,
    EXIT_SIGN: 77,
    VENDING_FRONT: 78,
    RUSTED_METAL: 79,
    DARK_MARBLE: 80,
    TERRACOTTA_TILE: 81,
    MOSSY_COBBLE: 82,
    PIPE_METAL: 83,
    BULB_GLOW: 84,
    EMERGENCY_RED: 85,
    CRT_SCREEN: 86,
    CRT_CASING: 87,
    DESK_WOOD: 88,
    LOCKER_FRONT: 89,
    LOCKER_SIDE: 90,
    BLOOD_FLOOR: 91,
    HOSPITAL_WALL: 92,
    IRON_BAR_TEX: 93,
    CAUTION_WOOD: 94,
    RED_CARPET_STAIN: 95,
  };
  const TOTAL_TILES = 96;

  // Block definitions
  const BLOCK_DEFS = {};
  function defBlock(id, cfg) {
    const t = cfg.tex;
    const faces = typeof t === 'number'
      ? { top: t, bottom: t, north: t, south: t, east: t, west: t }
      : {
          top: t.top,
          bottom: t.bottom !== undefined ? t.bottom : t.top,
          north: t.front !== undefined ? t.front : t.side,
          south: t.back !== undefined ? t.back : t.side,
          east: t.side,
          west: t.side,
        };
    BLOCK_DEFS[id] = {
      id,
      name: cfg.name,
      solid: cfg.solid !== undefined ? cfg.solid : true,
      opaque: cfg.opaque !== undefined ? cfg.opaque : true,
      translucent: !!cfg.translucent,
      cutout: !!cfg.cutout,
      fluid: !!cfg.fluid,
      cross: !!cfg.cross,
      torch: !!cfg.torch,
      boxes: cfg.boxes || null,
      bounds: cfg.bounds || null,
      redGlow: !!cfg.redGlow,
      light: cfg.light || 0,
      lightAtten: cfg.lightAtten !== undefined ? cfg.lightAtten : (cfg.opaque === false ? 1 : 15),
      hardness: cfg.hardness !== undefined ? cfg.hardness : 1.0,
      tool: cfg.tool || 'hand',
      drop: cfg.drop !== undefined ? cfg.drop : id,
      sound: cfg.sound || 'stone',
      interactive: !!cfg.interactive,
      faces,
    };
  }

  defBlock(BLOCK.AIR, {
    name: 'Air', solid: false, opaque: false, lightAtten: 0, hardness: 0, tex: 0,
  });
  defBlock(BLOCK.GRASS, {
    name: 'Grass Block', hardness: 0.6, tool: 'shovel', drop: BLOCK.DIRT, sound: 'grass',
    tex: { top: TILE.GRASS_TOP, bottom: TILE.DIRT, side: TILE.GRASS_SIDE },
  });
  defBlock(BLOCK.DIRT, {
    name: 'Dirt', hardness: 0.55, tool: 'shovel', sound: 'dirt', tex: TILE.DIRT,
  });
  defBlock(BLOCK.STONE, {
    name: 'Stone', hardness: 1.8, tool: 'pickaxe', drop: BLOCK.COBBLESTONE, sound: 'stone', tex: TILE.STONE,
  });
  defBlock(BLOCK.COBBLESTONE, {
    name: 'Cobblestone', hardness: 2.0, tool: 'pickaxe', sound: 'stone', tex: TILE.COBBLESTONE,
  });
  defBlock(BLOCK.BEDROCK, {
    name: 'Bedrock', hardness: -1, tool: 'pickaxe', drop: 0, sound: 'stone', tex: TILE.BEDROCK,
  });
  defBlock(BLOCK.SAND, {
    name: 'Sand', hardness: 0.5, tool: 'shovel', sound: 'sand', tex: TILE.SAND,
  });
  defBlock(BLOCK.GRAVEL, {
    name: 'Gravel', hardness: 0.6, tool: 'shovel', sound: 'sand', tex: TILE.GRAVEL,
  });
  defBlock(BLOCK.OAK_LOG, {
    name: 'Oak Log', hardness: 1.6, tool: 'axe', sound: 'wood',
    tex: { top: TILE.OAK_LOG_TOP, bottom: TILE.OAK_LOG_TOP, side: TILE.OAK_LOG_SIDE },
  });
  defBlock(BLOCK.OAK_PLANKS, {
    name: 'Oak Planks', hardness: 1.4, tool: 'axe', sound: 'wood', tex: TILE.OAK_PLANKS,
  });
  defBlock(BLOCK.OAK_LEAVES, {
    name: 'Oak Leaves', opaque: false, cutout: true, lightAtten: 1, hardness: 0.25, tool: 'hand',
    drop: BLOCK.OAK_LEAVES, sound: 'grass', tex: TILE.OAK_LEAVES,
  });
  defBlock(BLOCK.BIRCH_LOG, {
    name: 'Birch Log', hardness: 1.6, tool: 'axe', sound: 'wood',
    tex: { top: TILE.BIRCH_LOG_TOP, bottom: TILE.BIRCH_LOG_TOP, side: TILE.BIRCH_LOG_SIDE },
  });
  defBlock(BLOCK.BIRCH_PLANKS, {
    name: 'Birch Planks', hardness: 1.4, tool: 'axe', sound: 'wood', tex: TILE.BIRCH_PLANKS,
  });
  defBlock(BLOCK.BIRCH_LEAVES, {
    name: 'Birch Leaves', opaque: false, cutout: true, lightAtten: 1, hardness: 0.25, tool: 'hand',
    drop: BLOCK.BIRCH_LEAVES, sound: 'grass', tex: TILE.BIRCH_LEAVES,
  });
  defBlock(BLOCK.SPRUCE_LOG, {
    name: 'Spruce Log', hardness: 1.6, tool: 'axe', sound: 'wood',
    tex: { top: TILE.SPRUCE_LOG_TOP, bottom: TILE.SPRUCE_LOG_TOP, side: TILE.SPRUCE_LOG_SIDE },
  });
  defBlock(BLOCK.SPRUCE_LEAVES, {
    name: 'Spruce Leaves', opaque: false, cutout: true, lightAtten: 1, hardness: 0.25, tool: 'hand',
    drop: BLOCK.SPRUCE_LEAVES, sound: 'grass', tex: TILE.SPRUCE_LEAVES,
  });
  defBlock(BLOCK.WATER, {
    name: 'Water', solid: false, opaque: false, translucent: true, fluid: true, lightAtten: 2,
    hardness: -1, drop: 0, sound: 'water', tex: TILE.WATER,
  });
  defBlock(BLOCK.GLASS, {
    name: 'Glass', opaque: false, translucent: true, lightAtten: 0, hardness: 0.35, tool: 'hand',
    sound: 'glass', tex: TILE.GLASS,
  });
  defBlock(BLOCK.BRICKS, {
    name: 'Bricks', hardness: 2.0, tool: 'pickaxe', sound: 'stone', tex: TILE.BRICKS,
  });
  defBlock(BLOCK.COAL_ORE, {
    name: 'Coal Ore', hardness: 2.2, tool: 'pickaxe', drop: ITEM.COAL, sound: 'stone', tex: TILE.COAL_ORE,
  });
  defBlock(BLOCK.IRON_ORE, {
    name: 'Iron Ore', hardness: 2.6, tool: 'pickaxe', drop: ITEM.IRON_INGOT, sound: 'stone', tex: TILE.IRON_ORE,
  });
  defBlock(BLOCK.GOLD_ORE, {
    name: 'Gold Ore', hardness: 2.8, tool: 'pickaxe', drop: ITEM.GOLD_INGOT, sound: 'stone', tex: TILE.GOLD_ORE,
  });
  defBlock(BLOCK.DIAMOND_ORE, {
    name: 'Diamond Ore', hardness: 3.4, tool: 'pickaxe', drop: ITEM.DIAMOND, sound: 'stone', tex: TILE.DIAMOND_ORE,
  });
  defBlock(BLOCK.CRAFTING_TABLE, {
    name: 'Crafting Table', hardness: 1.5, tool: 'axe', sound: 'wood', interactive: true,
    tex: { top: TILE.CRAFTING_TOP, bottom: TILE.OAK_PLANKS, side: TILE.CRAFTING_SIDE },
  });
  defBlock(BLOCK.FURNACE, {
    name: 'Furnace', hardness: 2.2, tool: 'pickaxe', sound: 'stone', interactive: true,
    tex: { top: TILE.FURNACE_TOP, bottom: TILE.FURNACE_TOP, side: TILE.FURNACE_SIDE, front: TILE.FURNACE_FRONT },
  });
  defBlock(BLOCK.TORCH, {
    name: 'Torch', solid: false, opaque: false, torch: true, light: 14, lightAtten: 0,
    hardness: 0.08, tool: 'hand', sound: 'wood', tex: TILE.TORCH,
  });
  defBlock(BLOCK.SNOW_GRASS, {
    name: 'Snowy Grass', hardness: 0.55, tool: 'shovel', drop: BLOCK.DIRT, sound: 'grass',
    tex: { top: TILE.SNOW_TOP, bottom: TILE.DIRT, side: TILE.SNOW_GRASS_SIDE },
  });
  defBlock(BLOCK.SNOW_BLOCK, {
    name: 'Snow Block', hardness: 0.35, tool: 'shovel', sound: 'sand', tex: TILE.SNOW_TOP,
  });
  defBlock(BLOCK.SANDSTONE, {
    name: 'Sandstone', hardness: 1.2, tool: 'pickaxe', sound: 'stone',
    tex: { top: TILE.SANDSTONE_TOP, bottom: TILE.SANDSTONE_TOP, side: TILE.SANDSTONE_SIDE },
  });
  defBlock(BLOCK.CACTUS, {
    name: 'Cactus', hardness: 0.4, tool: 'hand', sound: 'grass',
    tex: { top: TILE.CACTUS_TOP, bottom: TILE.CACTUS_TOP, side: TILE.CACTUS_SIDE },
  });
  defBlock(BLOCK.TALL_GRASS, {
    name: 'Tall Grass', solid: false, opaque: false, cross: true, cutout: true, lightAtten: 0,
    hardness: 0.05, drop: 0, sound: 'grass', tex: TILE.TALL_GRASS,
  });
  defBlock(BLOCK.POPPY, {
    name: 'Poppy', solid: false, opaque: false, cross: true, cutout: true, lightAtten: 0,
    hardness: 0.05, sound: 'grass', tex: TILE.POPPY,
  });
  defBlock(BLOCK.DANDELION, {
    name: 'Dandelion', solid: false, opaque: false, cross: true, cutout: true, lightAtten: 0,
    hardness: 0.05, sound: 'grass', tex: TILE.DANDELION,
  });
  defBlock(BLOCK.GLOWSTONE, {
    name: 'Glowstone', light: 15, hardness: 0.45, tool: 'hand', sound: 'glass', tex: TILE.GLOWSTONE,
  });
  defBlock(BLOCK.BOOKSHELF, {
    name: 'Bookshelf', hardness: 1.3, tool: 'axe', sound: 'wood',
    tex: { top: TILE.OAK_PLANKS, bottom: TILE.OAK_PLANKS, side: TILE.BOOKSHELF },
  });
  defBlock(BLOCK.TNT, {
    name: 'TNT', hardness: 0.2, tool: 'hand', sound: 'grass', interactive: true,
    tex: { top: TILE.TNT_TOP, bottom: TILE.TNT_BOTTOM, side: TILE.TNT_SIDE },
  });
  defBlock(BLOCK.WALLPAPER, {
    name: 'Yellow Wallpaper', hardness: 1.0, tool: 'axe', sound: 'wood', tex: TILE.WALLPAPER,
  });
  defBlock(BLOCK.DAMP_CARPET, {
    name: 'Damp Carpet', hardness: 0.5, tool: 'hand', sound: 'grass', tex: TILE.DAMP_CARPET,
  });
  defBlock(BLOCK.CEILING_TILE, {
    name: 'Ceiling Tile', hardness: 0.8, tool: 'pickaxe', sound: 'stone', tex: TILE.CEILING_TILE,
  });
  defBlock(BLOCK.FLUORESCENT, {
    name: 'Fluorescent Light', light: 15, hardness: 0.4, tool: 'hand', sound: 'glass', tex: TILE.FLUORESCENT,
  });
  defBlock(BLOCK.POOL_TILE, {
    name: 'Pool Ceramic Tile', hardness: 1.4, tool: 'pickaxe', sound: 'stone', tex: TILE.POOL_TILE,
  });
  defBlock(BLOCK.SKYLIGHT, {
    name: 'Atrium Skylight', light: 15, hardness: 0.4, tool: 'hand', sound: 'glass', tex: TILE.SKYLIGHT,
  });
  defBlock(BLOCK.CONCRETE, {
    name: 'Raw Concrete', hardness: 2.2, tool: 'pickaxe', sound: 'stone', tex: TILE.CONCRETE,
  });
  defBlock(BLOCK.HAZARD_STRIPE, {
    name: 'Hazard Concrete', hardness: 2.0, tool: 'pickaxe', sound: 'stone', tex: TILE.HAZARD_STRIPE,
  });
  defBlock(BLOCK.ASPHALT, {
    name: 'Asphalt', hardness: 2.0, tool: 'pickaxe', sound: 'stone', tex: TILE.ASPHALT,
  });
  defBlock(BLOCK.HOTEL_CARPET, {
    name: 'Burgundy Carpet', hardness: 0.5, tool: 'hand', sound: 'grass', tex: TILE.HOTEL_CARPET,
  });
  defBlock(BLOCK.HOTEL_WALL, {
    name: 'Hotel Wallpaper', hardness: 1.1, tool: 'axe', sound: 'wood', tex: TILE.HOTEL_WALL,
  });
  defBlock(BLOCK.MALL_TILE, {
    name: 'Mall Terrazzo', hardness: 1.4, tool: 'pickaxe', sound: 'stone', tex: TILE.MALL_TILE,
  });
  defBlock(BLOCK.SUBWAY_TILE, {
    name: 'Subway Tile', hardness: 1.5, tool: 'pickaxe', sound: 'stone', tex: TILE.SUBWAY_TILE,
  });
  defBlock(BLOCK.CHECKER_TILE, {
    name: 'Checkerboard Tile', hardness: 1.2, tool: 'pickaxe', sound: 'stone', tex: TILE.CHECKER_TILE,
  });
  defBlock(BLOCK.NEON_CYAN, {
    name: 'Cyan Neon', light: 14, hardness: 0.4, tool: 'hand', sound: 'glass', tex: TILE.NEON_CYAN,
  });
  defBlock(BLOCK.NEON_PINK, {
    name: 'Magenta Neon', light: 14, hardness: 0.4, tool: 'hand', sound: 'glass', tex: TILE.NEON_PINK,
  });
  defBlock(BLOCK.PLASTER_WHITE, {
    name: 'White Plaster', hardness: 1.2, tool: 'pickaxe', sound: 'stone', tex: TILE.PLASTER_WHITE,
  });
  defBlock(BLOCK.STAINED_WALLPAPER, {
    name: 'Water-Damaged Wallpaper', hardness: 0.9, tool: 'axe', sound: 'wood', tex: TILE.STAINED_WALLPAPER,
  });
  defBlock(BLOCK.CRACKED_POOL_TILE, {
    name: 'Cracked Moldy Tile', hardness: 1.2, tool: 'pickaxe', sound: 'stone', tex: TILE.CRACKED_POOL_TILE,
  });
  defBlock(BLOCK.VENT_DUCT, {
    name: 'HVAC Vent Duct', hardness: 1.8, tool: 'pickaxe', sound: 'stone', tex: TILE.VENT_DUCT,
  });
  defBlock(BLOCK.IRON_GRATE, {
    name: 'Industrial Steel Grate', opaque: false, cutout: true, lightAtten: 1, hardness: 2.0, tool: 'pickaxe', sound: 'stone', tex: TILE.IRON_GRATE,
  });
  defBlock(BLOCK.EXIT_SIGN, {
    name: 'Emergency EXIT Sign', solid: false, opaque: false, light: 12, lightAtten: 0,
    hardness: 0.5, tool: 'hand', sound: 'glass',
    tex: { top: TILE.RUSTED_METAL, bottom: TILE.RUSTED_METAL, side: TILE.EXIT_SIGN },
    bounds: [0.10, 0.34, 0.34, 0.90, 1.0, 0.66],
    boxes: [
      [0.24, 0.78, 0.45, 0.31, 1.0, 0.55, TILE.RUSTED_METAL, 0],
      [0.69, 0.78, 0.45, 0.76, 1.0, 0.55, TILE.RUSTED_METAL, 0],
      [0.10, 0.34, 0.36, 0.90, 0.80, 0.64, { top: TILE.RUSTED_METAL, bottom: TILE.RUSTED_METAL, north: TILE.EXIT_SIGN, south: TILE.EXIT_SIGN, east: TILE.RUSTED_METAL, west: TILE.RUSTED_METAL }, 0.95],
    ],
  });
  defBlock(BLOCK.VENDING_MACHINE, {
    name: 'Vending Machine', light: 13, hardness: 1.8, tool: 'pickaxe', sound: 'glass',
    tex: { top: TILE.RUSTED_METAL, bottom: TILE.RUSTED_METAL, side: TILE.VENDING_FRONT },
  });
  defBlock(BLOCK.DARK_MARBLE, {
    name: 'Polished Dark Marble', hardness: 2.2, tool: 'pickaxe', sound: 'stone', tex: TILE.DARK_MARBLE,
  });
  defBlock(BLOCK.TERRACOTTA_TILE, {
    name: 'Terracotta Floor Tile', hardness: 1.5, tool: 'pickaxe', sound: 'stone', tex: TILE.TERRACOTTA_TILE,
  });
  defBlock(BLOCK.RUSTED_METAL, {
    name: 'Rusted Industrial Steel', hardness: 2.4, tool: 'pickaxe', sound: 'stone', tex: TILE.RUSTED_METAL,
  });
  defBlock(BLOCK.MOSSY_COBBLE, {
    name: 'Mossy Cobblestone', hardness: 2.0, tool: 'pickaxe', sound: 'stone', tex: TILE.MOSSY_COBBLE,
  });
  defBlock(BLOCK.PIPE_CONDUIT, {
    name: 'Industrial Pipe Conduit', solid: true, opaque: false, lightAtten: 0,
    hardness: 1.8, tool: 'pickaxe', sound: 'stone', tex: TILE.PIPE_METAL,
    bounds: [0.28, 0.28, 0.0, 0.72, 1.0, 1.0],
  });
  defBlock(BLOCK.HANGING_BULB, {
    name: 'Flickering Hanging Bulb', solid: false, opaque: false, light: 13, lightAtten: 0,
    hardness: 0.2, tool: 'hand', sound: 'glass', tex: TILE.BULB_GLOW,
    bounds: [0.36, 0.24, 0.36, 0.64, 1.0, 0.64],
    boxes: [
      [0.40, 0.94, 0.40, 0.60, 1.0, 0.60, TILE.RUSTED_METAL, 0],
      [0.48, 0.48, 0.48, 0.52, 0.94, 0.52, TILE.RUSTED_METAL, 0],
      [0.43, 0.40, 0.43, 0.57, 0.49, 0.57, TILE.PIPE_METAL, 0],
      [0.39, 0.24, 0.39, 0.61, 0.41, 0.61, TILE.BULB_GLOW, 1.0],
    ],
  });
  defBlock(BLOCK.EMERGENCY_LIGHT, {
    name: 'Crimson Emergency Beacon', solid: false, opaque: false, light: 11, redGlow: true, lightAtten: 0,
    hardness: 0.4, tool: 'hand', sound: 'glass', tex: TILE.EMERGENCY_RED,
    bounds: [0.28, 0.50, 0.28, 0.72, 1.0, 0.72],
    boxes: [
      [0.30, 0.85, 0.30, 0.70, 1.0, 0.70, TILE.RUSTED_METAL, 0],
      [0.35, 0.54, 0.35, 0.65, 0.85, 0.65, TILE.EMERGENCY_RED, 1.0],
      [0.31, 0.65, 0.31, 0.69, 0.71, 0.69, TILE.RUSTED_METAL, 0.2],
    ],
  });
  defBlock(BLOCK.CRT_MONITOR, {
    name: 'Surveillance CRT Monitor', solid: true, opaque: false, light: 10, lightAtten: 1,
    hardness: 1.0, tool: 'pickaxe', sound: 'glass',
    tex: { top: TILE.CRT_CASING, bottom: TILE.CRT_CASING, side: TILE.CRT_CASING, front: TILE.CRT_SCREEN, back: TILE.CRT_SCREEN },
    bounds: [0.12, 0.0, 0.14, 0.88, 0.78, 0.86],
    boxes: [
      [0.26, 0.0, 0.26, 0.74, 0.07, 0.74, TILE.CRT_CASING, 0],
      [0.40, 0.07, 0.40, 0.60, 0.16, 0.60, TILE.CRT_CASING, 0],
      [0.13, 0.16, 0.18, 0.87, 0.76, 0.82, { top: TILE.CRT_CASING, bottom: TILE.CRT_CASING, north: TILE.CRT_SCREEN, south: TILE.CRT_SCREEN, east: TILE.CRT_CASING, west: TILE.CRT_CASING }, 0.82],
    ],
  });
  defBlock(BLOCK.OFFICE_DESK, {
    name: 'Office Desk', solid: true, opaque: false, lightAtten: 1,
    hardness: 1.3, tool: 'axe', sound: 'wood', tex: TILE.DESK_WOOD,
    bounds: [0.0, 0.0, 0.0, 1.0, 1.0, 1.0],
    boxes: [
      [0.0, 0.86, 0.0, 1.0, 1.0, 1.0, TILE.DESK_WOOD, 0],
      [0.10, 0.66, 0.10, 0.90, 0.86, 0.90, TILE.CRT_CASING, 0],
      [0.04, 0.0, 0.04, 0.15, 0.86, 0.15, TILE.PIPE_METAL, 0],
      [0.85, 0.0, 0.04, 0.96, 0.86, 0.15, TILE.PIPE_METAL, 0],
      [0.04, 0.0, 0.85, 0.15, 0.86, 0.96, TILE.PIPE_METAL, 0],
      [0.85, 0.0, 0.85, 0.96, 0.86, 0.96, TILE.PIPE_METAL, 0],
    ],
  });
  defBlock(BLOCK.CHAIR, {
    name: 'Wooden Chair', solid: true, opaque: false, lightAtten: 0,
    hardness: 0.9, tool: 'axe', sound: 'wood', tex: TILE.DESK_WOOD,
    bounds: [0.18, 0.0, 0.18, 0.82, 0.96, 0.82],
    boxes: [
      [0.18, 0.43, 0.18, 0.82, 0.52, 0.82, { top: TILE.HOTEL_CARPET, bottom: TILE.DESK_WOOD, north: TILE.DESK_WOOD, south: TILE.DESK_WOOD, east: TILE.DESK_WOOD, west: TILE.DESK_WOOD }, 0],
      [0.18, 0.52, 0.72, 0.82, 0.96, 0.82, TILE.DESK_WOOD, 0],
      [0.20, 0.0, 0.20, 0.29, 0.43, 0.29, TILE.DESK_WOOD, 0],
      [0.71, 0.0, 0.20, 0.80, 0.43, 0.29, TILE.DESK_WOOD, 0],
      [0.20, 0.0, 0.71, 0.29, 0.43, 0.80, TILE.DESK_WOOD, 0],
      [0.71, 0.0, 0.71, 0.80, 0.43, 0.80, TILE.DESK_WOOD, 0],
    ],
  });
  defBlock(BLOCK.IRON_BARS, {
    name: 'Rusted Containment Bars', solid: true, opaque: false, lightAtten: 0,
    hardness: 2.4, tool: 'pickaxe', sound: 'stone', tex: TILE.IRON_BAR_TEX,
    bounds: [0.0, 0.0, 0.0, 1.0, 1.0, 1.0],
  });
  defBlock(BLOCK.RAILING, {
    name: 'Steel Safety Railing', solid: true, opaque: false, lightAtten: 0,
    hardness: 1.6, tool: 'pickaxe', sound: 'stone', tex: TILE.PIPE_METAL,
    bounds: [0.0, 0.0, 0.0, 1.0, 1.0, 1.0],
  });
  defBlock(BLOCK.LOCKER, {
    name: 'Steel Utility Locker', hardness: 1.9, tool: 'pickaxe', sound: 'stone',
    tex: { top: TILE.LOCKER_SIDE, bottom: TILE.LOCKER_SIDE, side: TILE.LOCKER_FRONT },
  });
  defBlock(BLOCK.BLOOD_STAIN_FLOOR, {
    name: 'Stained Horror Floor', hardness: 1.2, tool: 'pickaxe', sound: 'stone',
    tex: { top: TILE.BLOOD_FLOOR, bottom: TILE.CONCRETE, side: TILE.RED_CARPET_STAIN },
  });
  defBlock(BLOCK.HOSPITAL_WALL, {
    name: 'Asylum Ward Tile Wall', hardness: 1.5, tool: 'pickaxe', sound: 'stone', tex: TILE.HOSPITAL_WALL,
  });
  defBlock(BLOCK.CAUTION_BARRICADE, {
    name: 'Quarantine Barricade', solid: true, opaque: false, lightAtten: 0,
    hardness: 1.0, tool: 'axe', sound: 'wood', tex: TILE.HAZARD_STRIPE,
    bounds: [0.02, 0.0, 0.20, 0.98, 0.94, 0.80],
    boxes: [
      [0.02, 0.64, 0.40, 0.98, 0.92, 0.60, TILE.HAZARD_STRIPE, 0],
      [0.08, 0.28, 0.43, 0.92, 0.40, 0.57, TILE.CAUTION_WOOD, 0],
      [0.12, 0.0, 0.24, 0.22, 0.66, 0.36, TILE.CAUTION_WOOD, 0],
      [0.12, 0.0, 0.64, 0.22, 0.66, 0.76, TILE.CAUTION_WOOD, 0],
      [0.78, 0.0, 0.24, 0.88, 0.66, 0.36, TILE.CAUTION_WOOD, 0],
      [0.78, 0.0, 0.64, 0.88, 0.66, 0.76, TILE.CAUTION_WOOD, 0],
    ],
  });

  // Non-block item definitions
  const ITEM_DEFS = {
    [ITEM.STICK]: { id: ITEM.STICK, name: 'Stick', maxStack: 64, icon: 'stick' },
    [ITEM.COAL]: { id: ITEM.COAL, name: 'Coal', maxStack: 64, icon: 'coal' },
    [ITEM.IRON_INGOT]: { id: ITEM.IRON_INGOT, name: 'Iron Ingot', maxStack: 64, icon: 'iron_ingot' },
    [ITEM.GOLD_INGOT]: { id: ITEM.GOLD_INGOT, name: 'Gold Ingot', maxStack: 64, icon: 'gold_ingot' },
    [ITEM.DIAMOND]: { id: ITEM.DIAMOND, name: 'Diamond', maxStack: 64, icon: 'diamond' },
    [ITEM.APPLE]: { id: ITEM.APPLE, name: 'Apple', maxStack: 64, food: 4, heal: 2, icon: 'apple' },
    [ITEM.PORKCHOP]: { id: ITEM.PORKCHOP, name: 'Cooked Porkchop', maxStack: 64, food: 6, heal: 4, icon: 'porkchop' },

    [ITEM.WOOD_PICKAXE]: { id: ITEM.WOOD_PICKAXE, name: 'Wooden Pickaxe', maxStack: 1, toolType: 'pickaxe', speed: 2.5, damage: 2, tier: 'wood', icon: 'pickaxe_wood' },
    [ITEM.STONE_PICKAXE]: { id: ITEM.STONE_PICKAXE, name: 'Stone Pickaxe', maxStack: 1, toolType: 'pickaxe', speed: 4.2, damage: 3, tier: 'stone', icon: 'pickaxe_stone' },
    [ITEM.IRON_PICKAXE]: { id: ITEM.IRON_PICKAXE, name: 'Iron Pickaxe', maxStack: 1, toolType: 'pickaxe', speed: 6.5, damage: 4, tier: 'iron', icon: 'pickaxe_iron' },
    [ITEM.DIAMOND_PICKAXE]: { id: ITEM.DIAMOND_PICKAXE, name: 'Diamond Pickaxe', maxStack: 1, toolType: 'pickaxe', speed: 9.5, damage: 5, tier: 'diamond', icon: 'pickaxe_diamond' },

    [ITEM.WOOD_AXE]: { id: ITEM.WOOD_AXE, name: 'Wooden Axe', maxStack: 1, toolType: 'axe', speed: 2.5, damage: 3, tier: 'wood', icon: 'axe_wood' },
    [ITEM.STONE_AXE]: { id: ITEM.STONE_AXE, name: 'Stone Axe', maxStack: 1, toolType: 'axe', speed: 4.2, damage: 4, tier: 'stone', icon: 'axe_stone' },
    [ITEM.IRON_AXE]: { id: ITEM.IRON_AXE, name: 'Iron Axe', maxStack: 1, toolType: 'axe', speed: 6.5, damage: 5, tier: 'iron', icon: 'axe_iron' },
    [ITEM.DIAMOND_AXE]: { id: ITEM.DIAMOND_AXE, name: 'Diamond Axe', maxStack: 1, toolType: 'axe', speed: 9.5, damage: 6, tier: 'diamond', icon: 'axe_diamond' },

    [ITEM.WOOD_SHOVEL]: { id: ITEM.WOOD_SHOVEL, name: 'Wooden Shovel', maxStack: 1, toolType: 'shovel', speed: 2.5, damage: 2, tier: 'wood', icon: 'shovel_wood' },
    [ITEM.STONE_SHOVEL]: { id: ITEM.STONE_SHOVEL, name: 'Stone Shovel', maxStack: 1, toolType: 'shovel', speed: 4.2, damage: 2, tier: 'stone', icon: 'shovel_stone' },
    [ITEM.IRON_SHOVEL]: { id: ITEM.IRON_SHOVEL, name: 'Iron Shovel', maxStack: 1, toolType: 'shovel', speed: 6.5, damage: 3, tier: 'iron', icon: 'shovel_iron' },
    [ITEM.DIAMOND_SHOVEL]: { id: ITEM.DIAMOND_SHOVEL, name: 'Diamond Shovel', maxStack: 1, toolType: 'shovel', speed: 9.5, damage: 3, tier: 'diamond', icon: 'shovel_diamond' },

    [ITEM.WOOD_SWORD]: { id: ITEM.WOOD_SWORD, name: 'Wooden Sword', maxStack: 1, toolType: 'sword', speed: 1.5, damage: 4, tier: 'wood', icon: 'sword_wood' },
    [ITEM.STONE_SWORD]: { id: ITEM.STONE_SWORD, name: 'Stone Sword', maxStack: 1, toolType: 'sword', speed: 1.5, damage: 5, tier: 'stone', icon: 'sword_stone' },
    [ITEM.IRON_SWORD]: { id: ITEM.IRON_SWORD, name: 'Iron Sword', maxStack: 1, toolType: 'sword', speed: 1.5, damage: 6, tier: 'iron', icon: 'sword_iron' },
    [ITEM.DIAMOND_SWORD]: { id: ITEM.DIAMOND_SWORD, name: 'Diamond Sword', maxStack: 1, toolType: 'sword', speed: 1.5, damage: 8, tier: 'diamond', icon: 'sword_diamond' },
  };

  function isBlock(id) {
    return id > 0 && id < 100 && !!BLOCK_DEFS[id];
  }

  function getItemDef(id) {
    if (id < 100) return BLOCK_DEFS[id] || null;
    return ITEM_DEFS[id] || null;
  }

  function getItemName(id) {
    const d = getItemDef(id);
    return d ? d.name : '';
  }

  function getMaxStack(id) {
    if (id < 100) return 64;
    return ITEM_DEFS[id] ? ITEM_DEFS[id].maxStack : 64;
  }

  function isOpaque(id) {
    const d = BLOCK_DEFS[id];
    return d ? d.opaque : false;
  }

  function isSolid(id) {
    const d = BLOCK_DEFS[id];
    return d ? d.solid : false;
  }

  function getBreakTime(blockId, heldItemId) {
    const b = BLOCK_DEFS[blockId];
    if (!b || b.hardness < 0) return Infinity;
    if (b.hardness <= 0.08) return b.hardness;
    const item = heldItemId >= 100 ? ITEM_DEFS[heldItemId] : null;
    let speed = 1.0;
    if (item && item.toolType === b.tool) {
      speed = item.speed;
    } else if (b.tool === 'pickaxe' && (!item || item.toolType !== 'pickaxe')) {
      speed = 0.45; // Mining stone by hand is slow, like Minecraft!
    }
    return Math.max(0.12, b.hardness / speed);
  }

  // Creative catalog ordered cleanly
  const CREATIVE_ITEMS = [
    BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE, BLOCK.COBBLESTONE, BLOCK.MOSSY_COBBLE, BLOCK.SAND, BLOCK.SANDSTONE, BLOCK.GRAVEL, BLOCK.SNOW_GRASS,
    BLOCK.SNOW_BLOCK, BLOCK.OAK_LOG, BLOCK.OAK_PLANKS, BLOCK.OAK_LEAVES, BLOCK.BIRCH_LOG, BLOCK.BIRCH_PLANKS, BLOCK.BIRCH_LEAVES, BLOCK.SPRUCE_LOG, BLOCK.SPRUCE_LEAVES,
    BLOCK.CACTUS, BLOCK.BRICKS, BLOCK.GLASS, BLOCK.BOOKSHELF, BLOCK.CRAFTING_TABLE, BLOCK.FURNACE, BLOCK.TORCH, BLOCK.GLOWSTONE, BLOCK.TNT,
    BLOCK.BEDROCK, BLOCK.COAL_ORE, BLOCK.IRON_ORE, BLOCK.GOLD_ORE, BLOCK.DIAMOND_ORE, BLOCK.TALL_GRASS, BLOCK.POPPY, BLOCK.DANDELION, BLOCK.WATER,
    BLOCK.WALLPAPER, BLOCK.STAINED_WALLPAPER, BLOCK.DAMP_CARPET, BLOCK.CEILING_TILE, BLOCK.FLUORESCENT, BLOCK.POOL_TILE, BLOCK.CRACKED_POOL_TILE, BLOCK.SKYLIGHT, BLOCK.CONCRETE,
    BLOCK.HAZARD_STRIPE, BLOCK.ASPHALT, BLOCK.HOTEL_CARPET, BLOCK.HOTEL_WALL, BLOCK.MALL_TILE, BLOCK.SUBWAY_TILE, BLOCK.CHECKER_TILE, BLOCK.NEON_CYAN, BLOCK.NEON_PINK,
    BLOCK.PLASTER_WHITE, BLOCK.VENT_DUCT, BLOCK.IRON_GRATE, BLOCK.EXIT_SIGN, BLOCK.VENDING_MACHINE, BLOCK.DARK_MARBLE, BLOCK.TERRACOTTA_TILE, BLOCK.RUSTED_METAL,
    BLOCK.PIPE_CONDUIT, BLOCK.HANGING_BULB, BLOCK.EMERGENCY_LIGHT, BLOCK.CRT_MONITOR, BLOCK.OFFICE_DESK, BLOCK.CHAIR,
    BLOCK.IRON_BARS, BLOCK.RAILING, BLOCK.LOCKER, BLOCK.BLOOD_STAIN_FLOOR, BLOCK.HOSPITAL_WALL, BLOCK.CAUTION_BARRICADE,
    ITEM.APPLE, ITEM.PORKCHOP, ITEM.DIAMOND_PICKAXE, ITEM.DIAMOND_AXE, ITEM.DIAMOND_SHOVEL, ITEM.DIAMOND_SWORD,
    ITEM.IRON_PICKAXE, ITEM.IRON_AXE, ITEM.IRON_SHOVEL, ITEM.IRON_SWORD,
  ];

  VC.BLOCK = BLOCK;
  VC.ITEM = ITEM;
  VC.TILE = TILE;
  VC.TOTAL_TILES = TOTAL_TILES;
  VC.BLOCK_DEFS = BLOCK_DEFS;
  VC.ITEM_DEFS = ITEM_DEFS;
  VC.CREATIVE_ITEMS = CREATIVE_ITEMS;
  VC.isBlock = isBlock;
  VC.getItemDef = getItemDef;
  VC.getItemName = getItemName;
  VC.getMaxStack = getMaxStack;
  VC.isOpaque = isOpaque;
  VC.isSolid = isSolid;
  VC.getBreakTime = getBreakTime;
})(window.VC || (window.VC = {}));
