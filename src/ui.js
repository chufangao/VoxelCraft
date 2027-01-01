'use strict';

(function (VC) {
  const { getItemName, getMaxStack, CREATIVE_ITEMS } = VC;

  const SPLASHES = [
    '100% Zero Dependencies!',
    'Pure WebGL2 Power!',
    'Infinite Procedural Biomes!',
    'Smooth Vertex AO!',
    'Diggy Diggy Hole!',
    'Works Offline Too!',
    'Craft, Mine, Survive!',
  ];

  class UIController {
    constructor(game, icons) {
      this.game = game;
      this.icons = icons;
      this.cursorItem = null; // { id, count } while dragging in inventory
      this.craftSize = 2;
      this.craftSlots = new Array(9).fill(null);
      this.labelTimer = 0;
      this.toastTimer = 0;

      this._grabEls();
      this._bindEvents();
      this._buildHotbarDOM();
      this.el.splashText.textContent = SPLASHES[(Math.random() * SPLASHES.length) | 0];
    }

    _grabEls() {
      const $ = (id) => document.getElementById(id);
      this.el = {
        underwater: $('underwater-overlay'),
        horrorVignette: $('horror-vignette'),
        scanlines: $('scanlines-overlay'),
        glitch: $('glitch-overlay'),
        hurt: $('hurt-overlay'),
        crosshair: $('crosshair'),
        debugHud: $('debug-hud'),
        camcorderHud: $('camcorder-hud'),
        recTimer: $('rec-timer'),
        flashlightStatus: $('flashlight-status'),
        camcorderAnomaly: $('camcorder-anomaly'),
        toast: $('toast'),
        realmBadge: $('realm-badge'),
        hud: $('hud'),
        itemLabel: $('item-label'),
        statusBars: $('status-bars'),
        heartsBar: $('hearts-bar'),
        hungerBar: $('hunger-bar'),
        airBar: $('air-bar'),
        hotbar: $('hotbar'),

        titleScreen: $('title-screen'),
        splashText: $('splash-text'),
        btnModeSurvival: $('btn-mode-survival'),
        btnModeCreative: $('btn-mode-creative'),
        realmSelect: $('realm-select'),
        seedInput: $('seed-input'),
        btnRandomSeed: $('btn-random-seed'),
        btnPlay: $('btn-play'),
        btnContinue: $('btn-continue'),

        pauseMenu: $('pause-menu'),
        btnResume: $('btn-resume'),
        btnToggleMode: $('btn-toggle-mode'),
        btnSaveWorld: $('btn-save-world'),
        optRenderDist: $('opt-render-dist'),
        valRenderDist: $('val-render-dist'),
        optFov: $('opt-fov'),
        valFov: $('val-fov'),
        optSens: $('opt-sens'),
        valSens: $('val-sens'),
        optVolume: $('opt-volume'),
        valVolume: $('val-volume'),
        optMusic: $('opt-music'),
        btnRespawn: $('btn-respawn'),
        btnTitle: $('btn-title'),

        invModal: $('inventory-modal'),
        invTitle: $('inv-title'),
        btnCloseInv: $('btn-close-inv'),
        survivalCraftView: $('survival-crafting-view'),
        creativeCatalogView: $('creative-catalog-view'),
        craftGridLabel: $('craft-grid-label'),
        craftGrid: $('craft-grid'),
        craftOutput: $('craft-output'),
        recipeList: $('recipe-list'),
        creativeGrid: $('creative-grid'),
        invMainGrid: $('inv-main-grid'),
        invHotbarGrid: $('inv-hotbar-grid'),
        cursorItem: $('cursor-item'),

        deathScreen: $('death-screen'),
        deathReason: $('death-reason'),
        btnDeathRespawn: $('btn-death-respawn'),
        btnDeathTitle: $('btn-death-title'),
      };
    }

    _bindEvents() {
      const g = this.game;
      const e = this.el;

      // Title screen
      const setTitleMode = (mode) => {
        g.selectedMode = mode;
        e.btnModeSurvival.classList.toggle('active', mode === 'survival');
        e.btnModeCreative.classList.toggle('active', mode === 'creative');
        g.sound.playClick();
      };
      e.btnModeSurvival.addEventListener('click', () => setTitleMode('survival'));
      e.btnModeCreative.addEventListener('click', () => setTitleMode('creative'));
      e.btnRandomSeed.addEventListener('click', () => {
        e.seedInput.value = String(Math.floor(100000 + Math.random() * 8999999));
        g.sound.playClick();
      });
      e.btnPlay.addEventListener('click', () => {
        g.sound.init();
        g.sound.playClick();
        const realmChoice = e.realmSelect ? e.realmSelect.value : 'auto';
        g.startNewWorld(e.seedInput.value.trim(), g.selectedMode, realmChoice);
      });
      e.btnContinue.addEventListener('click', () => {
        g.sound.init();
        g.sound.playClick();
        g.continueSavedWorld();
      });

      // Pause menu
      e.btnResume.addEventListener('click', () => { g.sound.playClick(); g.resumeGame(); });
      e.btnToggleMode.addEventListener('click', () => { g.sound.playClick(); g.toggleGameMode(); });
      e.btnSaveWorld.addEventListener('click', () => { g.sound.playClick(); g.saveWorld(); });
      e.btnRespawn.addEventListener('click', () => {
        g.sound.playClick();
        g.player.respawn(g.world);
        g.resumeGame();
      });
      e.btnTitle.addEventListener('click', () => {
        g.sound.playClick();
        g.saveWorld(true);
        g.returnToTitle();
      });

      e.optRenderDist.addEventListener('input', () => {
        g.settings.renderDist = Number(e.optRenderDist.value);
        e.valRenderDist.textContent = String(g.settings.renderDist);
      });
      e.optFov.addEventListener('input', () => {
        g.settings.fov = Number(e.optFov.value);
        e.valFov.textContent = String(g.settings.fov);
      });
      e.optSens.addEventListener('input', () => {
        g.settings.sensitivity = Number(e.optSens.value);
        e.valSens.textContent = g.settings.sensitivity.toFixed(1);
      });
      e.optVolume.addEventListener('input', () => {
        const v = Number(e.optVolume.value);
        g.settings.volume = v / 100;
        e.valVolume.textContent = String(v);
        g.sound.setVolume(g.settings.volume);
      });
      e.optMusic.addEventListener('change', () => {
        g.settings.music = e.optMusic.checked;
        g.sound.setMusicEnabled(g.settings.music);
      });

      document.querySelectorAll('.time-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          g.timeOfDay = Number(btn.dataset.time);
          g.sound.playClick();
          this.showToast(`Time set to ${btn.textContent}`);
        });
      });

      // Inventory modal
      e.btnCloseInv.addEventListener('click', () => g.closeInventory());
      e.invModal.addEventListener('contextmenu', (ev) => ev.preventDefault());
      window.addEventListener('mousemove', (ev) => {
        if (this.cursorItem) {
          e.cursorItem.style.left = `${ev.clientX}px`;
          e.cursorItem.style.top = `${ev.clientY}px`;
        }
      });

      // Death screen
      e.btnDeathRespawn.addEventListener('click', () => {
        g.sound.playClick();
        g.player.respawn(g.world);
        e.deathScreen.classList.add('hidden');
        g.resumeGame();
      });
      e.btnDeathTitle.addEventListener('click', () => {
        g.sound.playClick();
        e.deathScreen.classList.add('hidden');
        g.returnToTitle();
      });
    }

    _buildHotbarDOM() {
      this.el.hotbar.innerHTML = '';
      this.hotbarEls = [];
      for (let i = 0; i < 9; i++) {
        const slot = document.createElement('div');
        slot.className = 'hotbar-slot';
        slot.innerHTML = `<span class="slot-key">${i + 1}</span><img class="slot-icon hidden" alt="" /><span class="slot-count"></span>`;
        slot.addEventListener('click', () => {
          this.game.selectHotbarSlot(i);
        });
        this.el.hotbar.appendChild(slot);
        this.hotbarEls.push(slot);
      }
    }

    showToast(msg, duration = 2.4) {
      this.el.toast.textContent = msg;
      this.el.toast.classList.remove('hidden');
      this.toastTimer = duration;
    }

    showItemLabel(name) {
      this.el.itemLabel.textContent = name || '';
      this.el.itemLabel.style.opacity = name ? '1' : '0';
      this.labelTimer = 2.0;
    }

    updateTimers(dt) {
      if (this.labelTimer > 0) {
        this.labelTimer -= dt;
        if (this.labelTimer <= 0) this.el.itemLabel.style.opacity = '0';
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) this.el.toast.classList.add('hidden');
      }
    }

    setContinueVisible(hasSave) {
      this.el.btnContinue.classList.toggle('hidden', !hasSave);
    }

    updateRealmBadge(realm) {
      if (!this.el.realmBadge) return;
      if (!realm) {
        this.el.realmBadge.classList.add('hidden');
        return;
      }
      this.el.realmBadge.textContent = realm.name;
      this.el.realmBadge.classList.toggle('liminal', realm.category === 'liminal');
      this.el.realmBadge.classList.remove('hidden');
    }

    showTitle() {
      this.el.titleScreen.classList.remove('hidden');
      this.el.pauseMenu.classList.add('hidden');
      this.el.invModal.classList.add('hidden');
      this.el.deathScreen.classList.add('hidden');
      this.el.hud.classList.add('hidden');
      this.el.crosshair.classList.add('hidden');
      this.el.debugHud.classList.add('hidden');
      if (this.el.realmBadge) this.el.realmBadge.classList.add('hidden');
      if (this.el.horrorVignette) this.el.horrorVignette.classList.add('hidden');
      if (this.el.scanlines) this.el.scanlines.classList.add('hidden');
      if (this.el.glitch) this.el.glitch.classList.add('hidden');
      if (this.el.camcorderHud) this.el.camcorderHud.classList.add('hidden');
    }

    showPlayingHUD() {
      this.el.titleScreen.classList.add('hidden');
      this.el.pauseMenu.classList.add('hidden');
      this.el.invModal.classList.add('hidden');
      this.el.deathScreen.classList.add('hidden');
      this.el.hud.classList.remove('hidden');
      this.el.crosshair.classList.remove('hidden');
      this.updateRealmBadge(this.game.world ? this.game.world.realm : null);
      this.refreshHUD();
    }

    showPause(mode) {
      this.el.pauseMenu.classList.remove('hidden');
      this.el.crosshair.classList.add('hidden');
      this.el.btnToggleMode.textContent = `Mode: ${mode === 'creative' ? 'Creative' : 'Survival'}`;
    }

    showDeath(reason) {
      this.el.deathReason.textContent = reason;
      this.el.deathScreen.classList.remove('hidden');
      this.el.crosshair.classList.add('hidden');
    }

    refreshHUD() {
      const p = this.game.player;
      const creative = this.game.gameMode === 'creative';

      // Hotbar
      for (let i = 0; i < 9; i++) {
        const el = this.hotbarEls[i];
        const s = p.inventory[i];
        el.classList.toggle('active', i === p.activeSlot);
        const img = el.querySelector('.slot-icon');
        const cnt = el.querySelector('.slot-count');
        if (s && s.count > 0) {
          img.src = this.icons[s.id] || '';
          img.classList.remove('hidden');
          cnt.textContent = !creative && s.count > 1 ? String(s.count) : '';
        } else {
          img.classList.add('hidden');
          cnt.textContent = '';
        }
      }

      // Status bars (Survival only)
      this.el.statusBars.classList.toggle('hidden', creative);
      if (!creative) {
        let heartsHtml = '';
        for (let i = 0; i < 10; i++) {
          const val = p.health - i * 2;
          const cls = val >= 2 ? 'heart-full' : val === 1 ? 'heart-half' : 'heart-empty';
          heartsHtml += `<span class="stat-icon ${cls}">♥</span>`;
        }
        this.el.heartsBar.innerHTML = heartsHtml;

        let hungerHtml = '';
        for (let i = 0; i < 10; i++) {
          const val = p.hunger - i * 2;
          const cls = val >= 2 ? 'food-full' : val === 1 ? 'food-half' : 'food-empty';
          hungerHtml += `<span class="stat-icon ${cls}">🍖</span>`;
        }
        this.el.hungerBar.innerHTML = hungerHtml;

        const showAir = p.eyesInWater || p.air < p.maxAir;
        this.el.airBar.classList.toggle('hidden', !showAir);
        if (showAir) {
          let airHtml = '';
          const bubbles = Math.ceil(p.air);
          for (let i = 0; i < 10; i++) {
            const cls = i < bubbles ? 'air-full' : 'air-empty';
            airHtml += `<span class="stat-icon ${cls}">●</span>`;
          }
          this.el.airBar.innerHTML = airHtml;
        }
      }
    }

    updateScreenFX(underwater, hurtTimer) {
      this.el.underwater.classList.toggle('hidden', !underwater);
      this.el.hurt.classList.toggle('hidden', hurtTimer <= 0);
      if (hurtTimer > 0) {
        this.el.hurt.style.opacity = String(Math.min(1, hurtTimer * 2.5));
      }
    }

    updateHorrorFX(isLiminal, horror) {
      if (!this.el.horrorVignette) return;
      this.el.horrorVignette.classList.toggle('hidden', !isLiminal);
      this.el.scanlines.classList.toggle('hidden', !isLiminal);
      this.el.camcorderHud.classList.toggle('hidden', !isLiminal);

      if (isLiminal && horror) {
        const vigOp = Math.min(1, 0.72 + horror.threat * 0.28);
        this.el.horrorVignette.style.opacity = vigOp.toFixed(2);
        const redEdge = Math.min(155, Math.round(horror.threat * 90 + (horror.redAlert || 0) * 85));
        this.el.horrorVignette.style.background =
          `radial-gradient(circle at center, rgba(0,0,0,0) ${Math.max(22, 42 - horror.threat * 14)}%, rgba(${redEdge},0,0,0.80) 86%, rgba(0,0,0,0.96) 100%)`;

        const showGlitch = horror.glitch > 0.04;
        this.el.glitch.classList.toggle('hidden', !showGlitch);
        if (showGlitch) {
          this.el.glitch.style.opacity = String(Math.min(0.85, horror.glitch));
          const jx = ((Math.random() - 0.5) * 14 * horror.glitch).toFixed(1);
          this.el.glitch.style.transform = `translateX(${jx}px)`;
        }

        const sec = Math.floor(horror.elapsed);
        const hh = String(Math.floor(sec / 3600)).padStart(2, '0');
        const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        this.el.recTimer.textContent = `${hh}:${mm}:${ss}`;
        this.el.flashlightStatus.textContent = `🔦 [L] Flashlight: ${horror.flashlightOn ? 'ON' : 'OFF'}`;
        if (this.el.camcorderAnomaly) {
          const warn = horror.warningText || '';
          this.el.camcorderAnomaly.classList.toggle('hidden', !warn);
          if (warn) this.el.camcorderAnomaly.textContent = warn;
        }
      } else if (this.el.glitch) {
        this.el.glitch.classList.add('hidden');
        if (this.el.camcorderAnomaly) this.el.camcorderAnomaly.classList.add('hidden');
      }
    }

    updateDebugHUD(visible, info) {
      this.el.debugHud.classList.toggle('hidden', !visible);
      if (!visible) return;
      this.el.debugHud.textContent =
        `VoxelCraft WebGL2 (0-Dep) | ${info.fps} FPS\n` +
        `Realm: ${info.realmName}\n` +
        `XYZ: ${info.x.toFixed(1)} / ${info.y.toFixed(1)} / ${info.z.toFixed(1)} (Chunk ${info.cx}, ${info.cz})\n` +
        `Facing: ${info.facing} | Biome: ${info.biome}\n` +
        `Light: Sky ${info.skyLight} / Block ${info.blockLight} | Time: ${info.timeStr}\n` +
        `Chunks: ${info.drawnChunks} drawn / ${info.loadedChunks} loaded | Mobs: ${info.mobs}\n` +
        `Mode: ${info.mode} | Seed: ${info.seed}`;
    }

    // --- Inventory & Crafting Modal ---
    openInventory(craftSize = 2) {
      this.craftSize = craftSize;
      this.craftSlots = new Array(craftSize * craftSize).fill(null);
      this.cursorItem = null;
      this._renderCursor();

      const creative = this.game.gameMode === 'creative';
      this.el.invTitle.textContent = creative
        ? 'Creative Catalog & Inventory'
        : craftSize === 3 ? 'Crafting Table (3×3)' : 'Inventory & Crafting';
      this.el.survivalCraftView.classList.toggle('hidden', creative);
      this.el.creativeCatalogView.classList.toggle('hidden', !creative);
      this.el.craftGridLabel.textContent = `Crafting (${craftSize}×${craftSize})`;
      this.el.craftGrid.className = `slot-grid grid-${craftSize}`;

      this.el.invModal.classList.remove('hidden');
      this.el.crosshair.classList.add('hidden');
      this.renderInventoryModal();
    }

    closeInventoryCleanup() {
      // Return any leftover crafting grid or cursor items to player inventory
      for (let i = 0; i < this.craftSlots.length; i++) {
        const s = this.craftSlots[i];
        if (s && s.count > 0) this.game.player.addItem(s.id, s.count);
        this.craftSlots[i] = null;
      }
      if (this.cursorItem && this.cursorItem.count > 0) {
        this.game.player.addItem(this.cursorItem.id, this.cursorItem.count);
        this.cursorItem = null;
      }
      this._renderCursor();
      this.el.invModal.classList.add('hidden');
      this.refreshHUD();
    }

    _makeSlotEl(item, onMouseDown, title = '') {
      const div = document.createElement('div');
      div.className = 'inv-slot';
      if (item && item.count > 0) {
        div.title = title || getItemName(item.id);
        const img = document.createElement('img');
        img.className = 'slot-icon';
        img.src = this.icons[item.id] || '';
        div.appendChild(img);
        if (item.count > 1) {
          const cnt = document.createElement('span');
          cnt.className = 'slot-count';
          cnt.textContent = String(item.count);
          div.appendChild(cnt);
        }
      }
      div.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        onMouseDown(ev.button);
      });
      return div;
    }

    _handleSlotInteract(arr, idx, button) {
      const slot = arr[idx];
      const cur = this.cursorItem;

      if (button === 0) {
        // Left click: pickup / place / stack / swap
        if (!cur) {
          if (slot) {
            this.cursorItem = { id: slot.id, count: slot.count };
            arr[idx] = null;
          }
        } else if (!slot) {
          arr[idx] = { id: cur.id, count: cur.count };
          this.cursorItem = null;
        } else if (slot.id === cur.id) {
          const maxS = getMaxStack(slot.id);
          const add = Math.min(cur.count, maxS - slot.count);
          slot.count += add;
          cur.count -= add;
          if (cur.count <= 0) this.cursorItem = null;
        } else {
          arr[idx] = cur;
          this.cursorItem = slot;
        }
      } else if (button === 2) {
        // Right click: split half or place 1
        if (!cur) {
          if (slot) {
            const half = Math.ceil(slot.count / 2);
            this.cursorItem = { id: slot.id, count: half };
            slot.count -= half;
            if (slot.count <= 0) arr[idx] = null;
          }
        } else if (!slot) {
          arr[idx] = { id: cur.id, count: 1 };
          cur.count--;
          if (cur.count <= 0) this.cursorItem = null;
        } else if (slot.id === cur.id && slot.count < getMaxStack(slot.id)) {
          slot.count++;
          cur.count--;
          if (cur.count <= 0) this.cursorItem = null;
        }
      }

      this.game.sound.playClick();
      this.renderInventoryModal();
      this.refreshHUD();
    }

    _renderCursor() {
      const el = this.el.cursorItem;
      if (!this.cursorItem || this.cursorItem.count <= 0) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
      }
      el.classList.remove('hidden');
      el.innerHTML = `<img src="${this.icons[this.cursorItem.id] || ''}" alt="" />` +
        (this.cursorItem.count > 1 ? `<span class="slot-count">${this.cursorItem.count}</span>` : '');
    }

    renderInventoryModal() {
      const p = this.game.player;
      const creative = this.game.gameMode === 'creative';
      this._renderCursor();

      if (creative) {
        this.el.creativeGrid.innerHTML = '';
        for (const id of CREATIVE_ITEMS) {
          const el = this._makeSlotEl({ id, count: 1 }, (btn) => {
            const maxS = getMaxStack(id);
            if (btn === 0) {
              this.cursorItem = { id, count: maxS };
            } else {
              p.addItem(id, maxS);
            }
            this.game.sound.playClick();
            this.renderInventoryModal();
            this.refreshHUD();
          }, getItemName(id));
          this.el.creativeGrid.appendChild(el);
        }
      } else {
        // Crafting grid
        this.el.craftGrid.innerHTML = '';
        const totalCraft = this.craftSize * this.craftSize;
        for (let i = 0; i < totalCraft; i++) {
          this.el.craftGrid.appendChild(
            this._makeSlotEl(this.craftSlots[i], (btn) => this._handleSlotInteract(this.craftSlots, i, btn))
          );
        }

        // Crafting output
        const match = VC.crafting.matchGrid(this.craftSlots, this.craftSize);
        this.el.craftOutput.innerHTML = '';
        if (match) {
          const out = match.out;
          this.el.craftOutput.title = `${getItemName(out.id)} ×${out.count}`;
          const img = document.createElement('img');
          img.className = 'slot-icon';
          img.src = this.icons[out.id] || '';
          this.el.craftOutput.appendChild(img);
          if (out.count > 1) {
            const cnt = document.createElement('span');
            cnt.className = 'slot-count';
            cnt.textContent = String(out.count);
            this.el.craftOutput.appendChild(cnt);
          }
          this.el.craftOutput.onmousedown = (ev) => {
            ev.preventDefault();
            // Craft once into cursor or directly to inventory
            if (!this.cursorItem) {
              this.cursorItem = { id: out.id, count: out.count };
            } else if (this.cursorItem.id === out.id && this.cursorItem.count + out.count <= getMaxStack(out.id)) {
              this.cursorItem.count += out.count;
            } else {
              p.addItem(out.id, out.count);
            }
            for (let i = 0; i < totalCraft; i++) {
              if (this.craftSlots[i]) {
                this.craftSlots[i].count--;
                if (this.craftSlots[i].count <= 0) this.craftSlots[i] = null;
              }
            }
            this.game.sound.playPlace('wood');
            this.renderInventoryModal();
            this.refreshHUD();
          };
        } else {
          this.el.craftOutput.onmousedown = null;
          this.el.craftOutput.title = '';
        }

        // Quick-Craft Recipe Book
        this.el.recipeList.innerHTML = '';
        for (const rec of VC.crafting.RECIPES) {
          const can = VC.crafting.canQuickCraft(rec, p);
          const btn = document.createElement('button');
          btn.className = 'recipe-btn';
          btn.disabled = !can;
          btn.innerHTML =
            `<img src="${this.icons[rec.out.id] || ''}" alt="" />` +
            `<div class="recipe-meta"><span>${rec.name} ×${rec.out.count}</span><span class="recipe-cost">${VC.crafting.formatCost(rec)}</span></div>`;
          btn.addEventListener('click', () => {
            if (VC.crafting.quickCraft(rec, p)) {
              this.game.sound.playPlace('wood');
              this.renderInventoryModal();
              this.refreshHUD();
            }
          });
          this.el.recipeList.appendChild(btn);
        }
      }

      // Main Inventory (slots 9..35)
      this.el.invMainGrid.innerHTML = '';
      for (let i = 9; i < 36; i++) {
        this.el.invMainGrid.appendChild(
          this._makeSlotEl(p.inventory[i], (btn) => this._handleSlotInteract(p.inventory, i, btn))
        );
      }

      // Hotbar (slots 0..8)
      this.el.invHotbarGrid.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        this.el.invHotbarGrid.appendChild(
          this._makeSlotEl(p.inventory[i], (btn) => this._handleSlotInteract(p.inventory, i, btn))
        );
      }
    }
  }

  VC.UIController = UIController;
})(window.VC || (window.VC = {}));
