'use strict';

(function (VC) {
  const { BLOCK, ITEM, getItemName } = VC;

  // Recipes support both grid matching (2x2 / 3x3) and 1-click Quick Craft
  // pattern: array of strings (trimmed to minimal bounding box), key: char -> id or array of ids
  const RECIPES = [
    // Wood & Basics
    {
      name: 'Oak Planks',
      out: { id: BLOCK.OAK_PLANKS, count: 4 },
      shapeless: [[BLOCK.OAK_LOG, 1]],
    },
    {
      name: 'Birch Planks',
      out: { id: BLOCK.BIRCH_PLANKS, count: 4 },
      shapeless: [[BLOCK.BIRCH_LOG, 1]],
    },
    {
      name: 'Spruce to Planks',
      out: { id: BLOCK.OAK_PLANKS, count: 4 },
      shapeless: [[BLOCK.SPRUCE_LOG, 1]],
    },
    {
      name: 'Sticks',
      out: { id: ITEM.STICK, count: 4 },
      pattern: ['P', 'P'],
      key: { P: [BLOCK.OAK_PLANKS, BLOCK.BIRCH_PLANKS] },
      quickCost: [[BLOCK.OAK_PLANKS, 2]],
    },
    {
      name: 'Crafting Table',
      out: { id: BLOCK.CRAFTING_TABLE, count: 1 },
      pattern: ['PP', 'PP'],
      key: { P: [BLOCK.OAK_PLANKS, BLOCK.BIRCH_PLANKS] },
      quickCost: [[BLOCK.OAK_PLANKS, 4]],
    },
    {
      name: 'Torch',
      out: { id: BLOCK.TORCH, count: 4 },
      pattern: ['C', 'S'],
      key: { C: ITEM.COAL, S: ITEM.STICK },
      quickCost: [[ITEM.COAL, 1], [ITEM.STICK, 1]],
    },
    {
      name: 'Furnace',
      out: { id: BLOCK.FURNACE, count: 1 },
      pattern: ['CCC', 'C C', 'CCC'],
      key: { C: BLOCK.COBBLESTONE },
      quickCost: [[BLOCK.COBBLESTONE, 8]],
    },
    {
      name: 'Glass',
      out: { id: BLOCK.GLASS, count: 4 },
      shapeless: [[BLOCK.SAND, 2]],
    },
    {
      name: 'Sandstone',
      out: { id: BLOCK.SANDSTONE, count: 4 },
      pattern: ['SS', 'SS'],
      key: { S: BLOCK.SAND },
      quickCost: [[BLOCK.SAND, 4]],
    },
    {
      name: 'Bricks',
      out: { id: BLOCK.BRICKS, count: 4 },
      pattern: ['DD', 'DD'],
      key: { D: BLOCK.DIRT },
      quickCost: [[BLOCK.DIRT, 4]],
    },
    {
      name: 'Bookshelf',
      out: { id: BLOCK.BOOKSHELF, count: 1 },
      pattern: ['PPP', 'SSS', 'PPP'],
      key: { P: [BLOCK.OAK_PLANKS, BLOCK.BIRCH_PLANKS], S: ITEM.STICK },
      quickCost: [[BLOCK.OAK_PLANKS, 6], [ITEM.STICK, 3]],
    },
    {
      name: 'Glowstone',
      out: { id: BLOCK.GLOWSTONE, count: 2 },
      pattern: ['GG', 'GG'],
      key: { G: ITEM.GOLD_INGOT },
      quickCost: [[ITEM.GOLD_INGOT, 2]],
    },
    {
      name: 'TNT',
      out: { id: BLOCK.TNT, count: 1 },
      pattern: ['CSC', 'SCS', 'CSC'],
      key: { C: ITEM.COAL, S: BLOCK.SAND },
      quickCost: [[ITEM.COAL, 3], [BLOCK.SAND, 4]],
    },

    // Tools helper factory
    ...makeToolTier('Wooden', [BLOCK.OAK_PLANKS, BLOCK.BIRCH_PLANKS], BLOCK.OAK_PLANKS, ITEM.WOOD_PICKAXE, ITEM.WOOD_AXE, ITEM.WOOD_SHOVEL, ITEM.WOOD_SWORD),
    ...makeToolTier('Stone', BLOCK.COBBLESTONE, BLOCK.COBBLESTONE, ITEM.STONE_PICKAXE, ITEM.STONE_AXE, ITEM.STONE_SHOVEL, ITEM.STONE_SWORD),
    ...makeToolTier('Iron', ITEM.IRON_INGOT, ITEM.IRON_INGOT, ITEM.IRON_PICKAXE, ITEM.IRON_AXE, ITEM.IRON_SHOVEL, ITEM.IRON_SWORD),
    ...makeToolTier('Diamond', ITEM.DIAMOND, ITEM.DIAMOND, ITEM.DIAMOND_PICKAXE, ITEM.DIAMOND_AXE, ITEM.DIAMOND_SHOVEL, ITEM.DIAMOND_SWORD),
  ];

  function makeToolTier(label, matKey, quickMat, pickId, axeId, shovelId, swordId) {
    return [
      {
        name: `${label} Pickaxe`,
        out: { id: pickId, count: 1 },
        pattern: ['MMM', ' S ', ' S '],
        key: { M: matKey, S: ITEM.STICK },
        quickCost: [[quickMat, 3], [ITEM.STICK, 2]],
      },
      {
        name: `${label} Axe`,
        out: { id: axeId, count: 1 },
        pattern: ['MM', 'MS', ' S'],
        key: { M: matKey, S: ITEM.STICK },
        quickCost: [[quickMat, 3], [ITEM.STICK, 2]],
      },
      {
        name: `${label} Shovel`,
        out: { id: shovelId, count: 1 },
        pattern: ['M', 'S', 'S'],
        key: { M: matKey, S: ITEM.STICK },
        quickCost: [[quickMat, 1], [ITEM.STICK, 2]],
      },
      {
        name: `${label} Sword`,
        out: { id: swordId, count: 1 },
        pattern: ['M', 'M', 'S'],
        key: { M: matKey, S: ITEM.STICK },
        quickCost: [[quickMat, 2], [ITEM.STICK, 1]],
      },
    ];
  }

  function matchesId(actual, expected) {
    if (Array.isArray(expected)) return expected.includes(actual);
    return actual === expected;
  }

  // Match a 2x2 or 3x3 grid array of slots (each null or {id, count})
  function matchGrid(slots, size) {
    // Extract bounding box of non-empty items
    let minR = size, maxR = -1, minC = size, maxC = -1;
    const flatIds = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const s = slots[r * size + c];
        if (s && s.count > 0) {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
          flatIds.push(s.id);
        }
      }
    }
    if (flatIds.length === 0) return null;

    const h = maxR - minR + 1;
    const w = maxC - minC + 1;

    for (const rec of RECIPES) {
      if (rec.shapeless) {
        const needed = [];
        for (const [id, cnt] of rec.shapeless) {
          for (let i = 0; i < cnt; i++) needed.push(id);
        }
        if (needed.length !== flatIds.length) continue;
        const copy = flatIds.slice().sort((a, b) => a - b);
        needed.sort((a, b) => a - b);
        let ok = true;
        for (let i = 0; i < copy.length; i++) {
          if (copy[i] !== needed[i]) { ok = false; break; }
        }
        if (ok) return rec;
      } else if (rec.pattern) {
        const ph = rec.pattern.length;
        const pw = rec.pattern[0].length;
        if (ph !== h || pw !== w) continue;

        const check = (mirror) => {
          for (let r = 0; r < ph; r++) {
            for (let c = 0; c < pw; c++) {
              const ch = rec.pattern[r][mirror ? pw - 1 - c : c];
              const s = slots[(minR + r) * size + (minC + c)];
              if (ch === ' ') {
                if (s && s.count > 0) return false;
              } else {
                if (!s || s.count <= 0) return false;
                if (!matchesId(s.id, rec.key[ch])) return false;
              }
            }
          }
          return true;
        };

        if (check(false) || check(true)) return rec;
      }
    }
    return null;
  }

  function getRecipeCost(rec) {
    return rec.quickCost || rec.shapeless || [];
  }

  function canQuickCraft(rec, player) {
    const cost = getRecipeCost(rec);
    for (const [id, need] of cost) {
      if (id === BLOCK.OAK_PLANKS) {
        const total = player.countItem(BLOCK.OAK_PLANKS) + player.countItem(BLOCK.BIRCH_PLANKS);
        if (total < need) return false;
      } else if (player.countItem(id) < need) {
        return false;
      }
    }
    return true;
  }

  function quickCraft(rec, player) {
    if (!canQuickCraft(rec, player)) return false;
    const cost = getRecipeCost(rec);
    for (const [id, need] of cost) {
      if (id === BLOCK.OAK_PLANKS) {
        const oakHave = player.countItem(BLOCK.OAK_PLANKS);
        const useOak = Math.min(oakHave, need);
        if (useOak > 0) player.consumeItem(BLOCK.OAK_PLANKS, useOak);
        if (need - useOak > 0) player.consumeItem(BLOCK.BIRCH_PLANKS, need - useOak);
      } else {
        player.consumeItem(id, need);
      }
    }
    player.addItem(rec.out.id, rec.out.count);
    return true;
  }

  function formatCost(rec) {
    return getRecipeCost(rec).map(([id, cnt]) => `${cnt}× ${getItemName(id)}`).join(', ');
  }

  VC.crafting = {
    RECIPES,
    matchGrid,
    canQuickCraft,
    quickCraft,
    formatCost,
  };
})(window.VC || (window.VC = {}));
