'use strict';

(function (VC) {
  const { BLOCK, ITEM, BLOCK_DEFS, ITEM_DEFS, isBlock, getBreakTime, getItemName, CHUNK_SIZE } = VC;
  const { clamp } = VC.math;

  const SAVE_KEY = 'voxelcraft_save_v1';
  const DAY_CYCLE_SEC = 480; // 8-minute day/night cycle

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.tiles = VC.textures.generateAllTiles();
      this.icons = VC.textures.generateIcons(this.tiles);
      this.renderer = new VC.Renderer(this.canvas, this.tiles);
      this.sound = new VC.SoundEngine();

      this.settings = {
        renderDist: 10,
        fov: 75,
        sensitivity: 1.0,
        volume: 0.6,
        music: true,
      };

      this.state = 'title'; // 'title' | 'playing' | 'paused' | 'inventory' | 'dead'
      this.selectedMode = 'survival';
      this.gameMode = 'survival';
      this.showDebug = false;

      this.world = new VC.World('voxelcraft-1', 'overworld');
      this.player = new VC.Player();
      this.mobs = new VC.MobManager();
      this.particles = new VC.ParticleSystem();
      this.horror = new VC.HorrorDirector();

      this.timeSec = 0;
      this.timeOfDay = 0.22; // Bright pleasant morning
      this.selectedTarget = null;
      this.miningTargetKey = '';
      this.miningElapsed = 0;
      this.breakProgress = 0;
      this.placeCooldown = 0;
      this.hitSoundTimer = 0;

      this.input = {
        keys: {},
        mouseLeft: false,
        mouseRight: false,
        lastSpaceTap: 0,
        lastWTap: 0,
        doubleTapW: false,
        pointerLocked: false,
        lockTime: 0,
        dragging: false,
        dragMoved: false,
        dragButton: -1,
        dragStartX: 0,
        dragStartY: 0,
        lastMouseX: 0,
        lastMouseY: 0,
      };
      this.pointerHintEl = document.getElementById('pointer-hint');

      this.fpsFrames = 0;
      this.fpsTimer = 0;
      this.fps = 60;

      this.ui = new VC.UIController(this, this.icons);
      this._bindInputs();

      // Pre-generate spawn area for live 3D title panorama!
      this._bootstrapArea(0, 0, 3);
      const spawnH = this.world.getSurfaceHeight(0, 0);
      this.player.y = spawnH + 1.5;

      this.ui.setContinueVisible(this._hasSave());
      this.ui.showTitle();

      this.lastFrameTime = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    }

    _hasSave() {
      try {
        return !!localStorage.getItem(SAVE_KEY);
      } catch {
        return false;
      }
    }

    _bootstrapArea(wx, wz, radius) {
      const pcx = Math.floor(wx / CHUNK_SIZE);
      const pcz = Math.floor(wz / CHUNK_SIZE);
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          this.world.generateChunk(pcx + dx, pcz + dz);
        }
      }
      // Run cross-chunk relight pass so bootstrap seam chunks absorb neighbor light before meshing
      for (let pass = 0; pass < 2; pass++) {
        for (const ch of this.world.chunks.values()) {
          if (ch.dirtyLight) this.world.computeChunkLight(ch);
        }
      }
      for (const ch of this.world.chunks.values()) {
        if (ch.dirtyMesh) {
          const data = VC.mesher.buildChunkMesh(this.world, ch);
          this.renderer.uploadChunkMesh(ch, data);
          ch.dirtyMesh = false;
        }
      }
    }

    _disposeWorld() {
      for (const ch of this.world.chunks.values()) {
        this.renderer.deleteChunkMeshes(ch);
      }
      this.world.chunks.clear();
    }

    startNewWorld(seedStr, mode, realmChoice = 'auto') {
      // Request pointer lock FIRST while user click gesture is still fresh!
      this.state = 'playing';
      this.ui.showPlayingHUD();
      this._requestPointerLock();

      this._disposeWorld();
      this.gameMode = mode;
      this.world = new VC.World(seedStr || String(Math.floor(100000 + Math.random() * 8999999)), realmChoice);
      this.mobs.reset();
      this.particles.particles = [];
      this.horror.resetForRealm(this.world.realm);
      this.timeOfDay = 0.22;

      this._bootstrapArea(0, 0, Math.min(2, this.settings.renderDist));
      this.player = new VC.Player();
      this.player.resetInventory(mode);
      this.player.respawn(this.world);

      this.ui.updateRealmBadge(this.world.realm);
      this.ui.refreshHUD();
      const tag = this.world.realm.category === 'liminal' ? 'Liminal Space' : 'World';
      this.ui.showToast(`${tag}: ${this.world.realm.name} (Seed: ${this.world.seedText})`, 3.4);
      this._updatePointerHint();
    }

    continueSavedWorld() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);

        this.state = 'playing';
        this.ui.showPlayingHUD();
        this._requestPointerLock();

        this._disposeWorld();
        this.gameMode = data.gameMode || 'survival';
        this.timeOfDay = typeof data.timeOfDay === 'number' ? data.timeOfDay : 0.22;
        this.world = new VC.World(data.seed || 'voxelcraft-1', data.realmId || 'overworld');
        this.world.loadEdits(data.edits || []);
        this.mobs.reset();
        this.horror.resetForRealm(this.world.realm);

        this.player = new VC.Player();
        this.player.deserialize(data.player);
        this._bootstrapArea(this.player.x, this.player.z, Math.min(2, this.settings.renderDist));

        this.ui.updateRealmBadge(this.world.realm);
        this.ui.refreshHUD();
        this.ui.showToast(`Loaded: ${this.world.realm.name}`);
        this._updatePointerHint();
      } catch (err) {
        console.error('Failed to load save:', err);
        this.ui.showToast('Failed to load save — starting fresh');
        this.startNewWorld('', this.selectedMode, 'auto');
      }
    }

    saveWorld(silent = false) {
      try {
        const payload = {
          seed: this.world.seedText,
          realmId: this.world.realmId,
          gameMode: this.gameMode,
          timeOfDay: this.timeOfDay,
          player: this.player.serialize(),
          edits: this.world.serializeEdits(),
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
        this.ui.setContinueVisible(true);
        if (!silent) this.ui.showToast(`World saved (${payload.edits.length} block edits)`);
      } catch (err) {
        console.error('Save failed:', err);
        if (!silent) this.ui.showToast('Could not save world to storage');
      }
    }

    returnToTitle() {
      this._exitPointerLock();
      this.state = 'title';
      this.ui.setContinueVisible(this._hasSave());
      this.ui.showTitle();
      this._updatePointerHint();
    }

    resumeGame() {
      if (this.player.dead) return;
      this.state = 'playing';
      this.ui.showPlayingHUD();
      this._requestPointerLock();
      this._updatePointerHint();
    }

    pauseGame() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      this.input.mouseLeft = false;
      this.input.mouseRight = false;
      this.input.dragging = false;
      this.input.keys = {};
      this._exitPointerLock();
      this.ui.showPause(this.gameMode);
      this._updatePointerHint();
    }

    openInventory(craftSize = 2) {
      if (this.state !== 'playing') return;
      this.state = 'inventory';
      this.input.mouseLeft = false;
      this.input.mouseRight = false;
      this.input.dragging = false;
      this.input.keys = {};
      this._exitPointerLock();
      this.ui.openInventory(craftSize);
      this._updatePointerHint();
    }

    closeInventory() {
      if (this.state !== 'inventory') return;
      this.ui.closeInventoryCleanup();
      this.resumeGame();
    }

    toggleGameMode() {
      this.gameMode = this.gameMode === 'survival' ? 'creative' : 'survival';
      if (this.gameMode === 'survival') this.player.flying = false;
      this.ui.el.btnToggleMode.textContent = `Mode: ${this.gameMode === 'creative' ? 'Creative' : 'Survival'}`;
      this.ui.refreshHUD();
      this.ui.showToast(`Switched to ${this.gameMode === 'creative' ? 'Creative' : 'Survival'} Mode`);
    }

    selectHotbarSlot(idx) {
      this.player.activeSlot = ((idx % 9) + 9) % 9;
      this.ui.refreshHUD();
      this.ui.showItemLabel(getItemName(this.player.heldItemId));
    }

    _getPointerLockEl() {
      return document.pointerLockElement || document.mozPointerLockElement || document.webkitPointerLockElement || null;
    }

    _isPointerLocked() {
      return this._getPointerLockEl() === this.canvas;
    }

    _updatePointerHint() {
      if (!this.pointerHintEl) return;
      const show = this.state === 'playing' && !this._isPointerLocked();
      this.pointerHintEl.classList.toggle('hidden', !show);
    }

    _requestPointerLock() {
      try {
        const fn = this.canvas.requestPointerLock || this.canvas.mozRequestPointerLock || this.canvas.webkitRequestPointerLock;
        if (fn) {
          const p = fn.call(this.canvas);
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {
        // Fallback drag/arrow look remains active
      }
    }

    _exitPointerLock() {
      try {
        const exitFn = document.exitPointerLock || document.mozExitPointerLock || document.webkitExitPointerLock;
        if (this._getPointerLockEl() && exitFn) {
          exitFn.call(document);
        }
      } catch {}
    }

    _bindInputs() {
      const onPointerLockChange = () => {
        const locked = this._isPointerLocked();
        const wasLocked = this.input.pointerLocked;
        this.input.pointerLocked = locked;
        if (locked && !wasLocked) {
          this.input.lockTime = performance.now();
          this.input.dragging = false;
        }
        if (!locked && wasLocked && this.state === 'playing') {
          this.pauseGame();
        }
        this._updatePointerHint();
      };
      document.addEventListener('pointerlockchange', onPointerLockChange);
      document.addEventListener('mozpointerlockchange', onPointerLockChange);
      document.addEventListener('webkitpointerlockchange', onPointerLockChange);

      this.canvas.addEventListener('mousedown', (e) => {
        if (this.state !== 'playing') return;
        this.sound.init();

        const locked = this._isPointerLocked();
        if (!locked) {
          // Request pointer lock on canvas click AND arm drag-to-look fallback
          this._requestPointerLock();
          this.input.dragging = true;
          this.input.dragMoved = false;
          this.input.dragButton = e.button;
          this.input.dragStartX = e.clientX;
          this.input.dragStartY = e.clientY;
          this.input.lastMouseX = e.clientX;
          this.input.lastMouseY = e.clientY;
          if (e.button === 0) {
            this.input.mouseLeft = true;
          } else if (e.button === 1) {
            e.preventDefault();
            this._pickBlock();
          }
          return;
        }

        if (e.button === 0) {
          this.input.mouseLeft = true;
          this._onLeftClickStart();
        } else if (e.button === 2) {
          this.input.mouseRight = true;
          this._onRightClick();
        } else if (e.button === 1) {
          e.preventDefault();
          this._pickBlock();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (this.input.dragging && this.state === 'playing') {
          const wasClick = !this.input.dragMoved;
          const btn = this.input.dragButton;
          this.input.dragging = false;
          // If user clicked without dragging while unlocked, perform instant action
          if (wasClick && !this._isPointerLocked()) {
            if (btn === 0) this._onLeftClickStart();
            else if (btn === 2) this._onRightClick();
          }
        }
        if (e.button === 0) this.input.mouseLeft = false;
        if (e.button === 2) this.input.mouseRight = false;
      });

      window.addEventListener('blur', () => {
        this.input.keys = {};
        this.input.mouseLeft = false;
        this.input.mouseRight = false;
        this.input.dragging = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      window.addEventListener('mousemove', (e) => {
        if (this.state !== 'playing') return;
        const sens = 0.0024 * this.settings.sensitivity;

        if (this._isPointerLocked()) {
          const rawX = e.movementX || e.mozMovementX || e.webkitMovementX || 0;
          const rawY = e.movementY || e.mozMovementY || e.webkitMovementY || 0;
          // Discard single huge spike right after pointer lock engages in Chrome
          if (performance.now() - this.input.lockTime < 150 && (Math.abs(rawX) > 220 || Math.abs(rawY) > 220)) {
            return;
          }
          const mx = clamp(rawX, -140, 140);
          const my = clamp(rawY, -140, 140);
          this.player.yaw += mx * sens;
          this.player.pitch = clamp(this.player.pitch - my * sens, -1.55, 1.55);
        } else if (this.input.dragging) {
          const dx = e.clientX - this.input.lastMouseX;
          const dy = e.clientY - this.input.lastMouseY;
          this.input.lastMouseX = e.clientX;
          this.input.lastMouseY = e.clientY;
          if (!this.input.dragMoved && Math.hypot(e.clientX - this.input.dragStartX, e.clientY - this.input.dragStartY) > 4) {
            this.input.dragMoved = true;
            this.input.mouseLeft = false; // Cancel mining once dragging to look
          }
          this.player.yaw += dx * sens * 1.35;
          this.player.pitch = clamp(this.player.pitch - dy * sens * 1.35, -1.55, 1.55);
        }
      });

      window.addEventListener('wheel', (e) => {
        if (this.state !== 'playing') return;
        const dir = e.deltaY > 0 ? 1 : -1;
        this.selectHotbarSlot(this.player.activeSlot + dir);
      }, { passive: true });

      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

        if ((e.code === 'F3' || (e.code === 'KeyF' && this.state === 'playing')) && !e.repeat) {
          e.preventDefault();
          this.showDebug = !this.showDebug;
          return;
        }

        if (e.code === 'KeyE' && !e.repeat) {
          if (this.state === 'playing') {
            e.preventDefault();
            this.openInventory(2);
          } else if (this.state === 'inventory') {
            e.preventDefault();
            this.closeInventory();
          }
          return;
        }

        if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
          if (this.state === 'inventory') {
            e.preventDefault();
            this.closeInventory();
          } else if (this.state === 'paused') {
            e.preventDefault();
            this.resumeGame();
          } else if (this.state === 'playing') {
            e.preventDefault();
            this.pauseGame();
          }
          return;
        }

        if (this.state !== 'playing') return;

        // Number keys 1..9 for hotbar
        if (e.code.startsWith('Digit')) {
          const n = Number(e.code.slice(5));
          if (n >= 1 && n <= 9) this.selectHotbarSlot(n - 1);
        }

        // Toggle Creative/Survival quickly with M
        if (e.code === 'KeyM' && !e.repeat) {
          this.toggleGameMode();
          return;
        }

        // Toggle Handheld Flashlight with L
        if (e.code === 'KeyL' && !e.repeat) {
          const on = this.horror.toggleFlashlight(this.sound);
          this.ui.showToast(`Flashlight ${on ? 'ON' : 'OFF'}`, 1.1);
          return;
        }

        // Drop 1 item from active slot with Q
        if (e.code === 'KeyQ') {
          if (this.player.heldSlot) {
            this.player.consumeActive(1);
            this.sound.playClick();
            this.ui.refreshHUD();
          }
          return;
        }

        // Double-tap Space for Creative Flight
        if (e.code === 'Space' && !e.repeat) {
          const now = performance.now();
          if (this.gameMode === 'creative' && now - this.input.lastSpaceTap < 280) {
            this.player.flying = !this.player.flying;
            this.player.vy = 0;
            this.ui.showToast(this.player.flying ? 'Flight Enabled' : 'Flight Disabled', 1.2);
            this.input.lastSpaceTap = 0;
          } else {
            this.input.lastSpaceTap = now;
          }
        }

        // Double-tap W for Sprint
        if (e.code === 'KeyW' && !e.repeat) {
          const now = performance.now();
          if (now - this.input.lastWTap < 280) {
            this.input.doubleTapW = true;
          }
          this.input.lastWTap = now;
        }

        this.input.keys[e.code] = true;
      });

      window.addEventListener('keyup', (e) => {
        this.input.keys[e.code] = false;
        if (e.code === 'KeyW') this.input.doubleTapW = false;
      });

      window.addEventListener('resize', () => this.renderer.resize());
    }

    _pickBlock() {
      if (!this.selectedTarget) return;
      const bId = this.selectedTarget.blockId;
      if (this.gameMode === 'creative') {
        this.player.inventory[this.player.activeSlot] = { id: bId, count: 64 };
        this.ui.refreshHUD();
        this.ui.showItemLabel(getItemName(bId));
      } else {
        for (let i = 0; i < 9; i++) {
          if (this.player.inventory[i] && this.player.inventory[i].id === bId) {
            this.selectHotbarSlot(i);
            break;
          }
        }
      }
    }

    _onLeftClickStart() {
      this.player.triggerSwing();

      // 1. Check melee attack on mobs first
      const [dx, dy, dz] = this.player.getLookDir();
      const mob = this.mobs.raycastHit(this.player.x, this.player.eyeY, this.player.z, dx, dy, dz, 4.2);
      if (mob) {
        const held = ITEM_DEFS[this.player.heldItemId];
        const dmg = held && held.damage ? held.damage : 2;
        const len = Math.hypot(dx, dz) || 1;
        this.mobs.damageMob(mob, dmg, dx / len, dz / len, this.player, this.sound, this.particles);
        this.ui.refreshHUD();
        return;
      }

      // 2. Creative instant break
      if (this.gameMode === 'creative' && this.selectedTarget) {
        this._breakBlock(this.selectedTarget.x, this.selectedTarget.y, this.selectedTarget.z, false);
        this.miningElapsed = 0;
        this.breakProgress = 0;
      }
    }

    _onRightClick() {
      if (this.placeCooldown > 0) return;
      this.placeCooldown = 0.2;

      // 1. Eat food if holding edible item and hungry/injured
      const heldId = this.player.heldItemId;
      const itemDef = heldId >= 100 ? ITEM_DEFS[heldId] : null;
      if (itemDef && itemDef.food && (this.gameMode === 'survival' && (this.player.hunger < this.player.maxHunger || this.player.health < this.player.maxHealth))) {
        this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + itemDef.food);
        this.player.health = Math.min(this.player.maxHealth, this.player.health + (itemDef.heal || 2));
        this.player.consumeActive(1);
        this.player.triggerSwing();
        this.sound.playEat();
        this.ui.refreshHUD();
        return;
      }

      if (!this.selectedTarget) return;
      const { x, y, z, nx, ny, nz, blockId } = this.selectedTarget;

      // 2. Interactive blocks (Crafting Table, Furnace, TNT detonation!)
      if (!this.player.sneaking) {
        if (blockId === BLOCK.CRAFTING_TABLE || blockId === BLOCK.FURNACE) {
          this.sound.playClick();
          this.openInventory(3);
          return;
        }
        if (blockId === BLOCK.TNT) {
          this._detonateTNT(x, y, z);
          return;
        }
      }

      // 3. Place held block
      if (!heldId || !isBlock(heldId)) return;
      const px = x + nx;
      const py = y + ny;
      const pz = z + nz;

      const existing = this.world.getBlock(px, py, pz);
      if (existing !== BLOCK.AIR && existing !== BLOCK.WATER && existing !== BLOCK.TALL_GRASS) return;

      const placeDef = BLOCK_DEFS[heldId];
      if (placeDef.solid && this.player.intersectsBlock(px, py, pz)) return;

      if (this.world.setBlock(px, py, pz, heldId, true)) {
        this.player.triggerSwing();
        this.sound.playPlace(placeDef.sound);
        if (this.gameMode === 'survival') {
          this.player.consumeActive(1);
          this.ui.refreshHUD();
        }
      }
    }

    _detonateTNT(cx, cy, cz) {
      this.sound.playExplosion();
      const radius = 3.5;
      for (let dx = -4; dx <= 4; dx++) {
        for (let dy = -4; dy <= 4; dy++) {
          for (let dz = -4; dz <= 4; dz++) {
            const d = Math.hypot(dx, dy, dz);
            if (d <= radius + (Math.random() - 0.5) * 0.8) {
              const bx = cx + dx, by = cy + dy, bz = cz + dz;
              if (by <= 1) continue;
              const b = this.world.getBlock(bx, by, bz);
              if (b !== BLOCK.AIR && b !== BLOCK.BEDROCK) {
                this.world.setBlock(bx, by, bz, BLOCK.AIR, true);
              }
            }
          }
        }
      }
      this.particles.spawnBurst(cx + 0.5, cy + 0.5, cz + 0.5, [1.0, 0.55, 0.15], 36);
      this.particles.spawnBurst(cx + 0.5, cy + 0.5, cz + 0.5, [0.35, 0.35, 0.35], 28);
      this.ui.showToast('BOOM! TNT detonated!', 1.5);
    }

    _breakBlock(x, y, z, dropToInventory) {
      const bId = this.world.getBlock(x, y, z);
      if (bId === BLOCK.AIR) return;
      const def = BLOCK_DEFS[bId];
      if (!def) return;
      if (this.gameMode === 'survival' && def.hardness < 0) return;

      this.world.setBlock(x, y, z, BLOCK.AIR, true);
      this.sound.playBreak(def.sound);

      // Particle color approximation by sound/type
      const pCol =
        bId === BLOCK.GRASS || bId === BLOCK.OAK_LEAVES || bId === BLOCK.BIRCH_LEAVES ? [0.38, 0.65, 0.25] :
        bId === BLOCK.DIRT || bId === BLOCK.OAK_LOG ? [0.52, 0.36, 0.24] :
        bId === BLOCK.SAND || bId === BLOCK.SANDSTONE ? [0.86, 0.81, 0.58] :
        bId === BLOCK.DIAMOND_ORE ? [0.25, 0.88, 0.92] :
        bId === BLOCK.GOLD_ORE ? [0.95, 0.80, 0.22] :
        bId === BLOCK.BRICKS || bId === BLOCK.TNT ? [0.75, 0.28, 0.22] :
        [0.55, 0.55, 0.55];
      this.particles.spawnBurst(x + 0.5, y + 0.5, z + 0.5, pCol, 12);

      if (dropToInventory && def.drop > 0) {
        this.player.addItem(def.drop, 1);
        // Bonus apple drop chance from oak leaves!
        if (bId === BLOCK.OAK_LEAVES && Math.random() < 0.14) {
          this.player.addItem(ITEM.APPLE, 1);
        }
        this.ui.refreshHUD();
      }
    }

    _updateMining(dt) {
      if (this.placeCooldown > 0) this.placeCooldown -= dt;

      const [dx, dy, dz] = this.player.getLookDir();
      this.selectedTarget = this.world.raycast(this.player.x, this.player.eyeY, this.player.z, dx, dy, dz, 5.5);

      if (this.input.mouseLeft && this.selectedTarget && this.gameMode === 'survival') {
        const key = `${this.selectedTarget.x},${this.selectedTarget.y},${this.selectedTarget.z}`;
        if (key !== this.miningTargetKey) {
          this.miningTargetKey = key;
          this.miningElapsed = 0;
        }
        const bTime = getBreakTime(this.selectedTarget.blockId, this.player.heldItemId);
        if (isFinite(bTime)) {
          this.miningElapsed += dt;
          this.breakProgress = clamp(this.miningElapsed / bTime, 0, 1);
          this.hitSoundTimer += dt;
          if (this.hitSoundTimer >= 0.22) {
            this.hitSoundTimer = 0;
            this.player.triggerSwing();
            this.sound.playHit();
          }
          if (this.miningElapsed >= bTime) {
            this._breakBlock(this.selectedTarget.x, this.selectedTarget.y, this.selectedTarget.z, true);
            this.miningElapsed = 0;
            this.breakProgress = 0;
            this.miningTargetKey = '';
          }
        } else {
          this.breakProgress = 0;
        }
      } else {
        this.miningTargetKey = '';
        this.miningElapsed = 0;
        this.breakProgress = 0;
      }

      if (this.input.mouseRight && this.placeCooldown <= 0) {
        this._onRightClick();
      }
    }

    _formatTimeOfDay(t) {
      const hours = Math.floor(((t + 0.25) % 1) * 24);
      const mins = Math.floor(((((t + 0.25) % 1) * 24) % 1) * 60);
      return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    }

    _facingName(yaw) {
      const deg = (((yaw * 180) / Math.PI) % 360 + 360) % 360;
      if (deg >= 315 || deg < 45) return 'North (-Z)';
      if (deg < 135) return 'East (+X)';
      if (deg < 225) return 'South (+Z)';
      return 'West (-X)';
    }

    _loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.timeSec += dt;

      // FPS counter
      this.fpsFrames++;
      this.fpsTimer += dt;
      if (this.fpsTimer >= 0.4) {
        this.fps = Math.round(this.fpsFrames / this.fpsTimer);
        this.fpsFrames = 0;
        this.fpsTimer = 0;
      }

      this.ui.updateTimers(dt);

      let camX, camY, camZ, yaw, pitch, fovDeg, underwater, showViewmodel;

      if (this.state === 'title') {
        // Scenic live panorama orbit over spawn & cottage
        const a = this.timeSec * 0.14;
        camX = 6 + Math.cos(a) * 24;
        camZ = 6 + Math.sin(a) * 24;
        camY = this.world.getSurfaceHeight(Math.floor(camX), Math.floor(camZ)) + 16;
        yaw = Math.atan2(6 - camX, -(6 - camZ));
        pitch = -0.32;
        fovDeg = 72;
        underwater = false;
        showViewmodel = false;
        this.timeOfDay = (this.timeOfDay + dt / (DAY_CYCLE_SEC * 2)) % 1;
        this.world.updateChunks(6, 6, 4, this.renderer, 2, 3);
      } else {
        if (this.state === 'playing') {
          this.timeOfDay = (this.timeOfDay + dt / DAY_CYCLE_SEC) % 1;
          this.player.update(dt, this.input, this.world, this.sound, this.gameMode);
          this._updateMining(dt);
          this.particles.update(dt);

          const realm = this.world.realm;
          const isLiminal = !!(realm && realm.category === 'liminal');
          this.horror.update(dt, this.world, this.player, this.sound, this.particles);

          if (isLiminal) {
            this.sound.updateLiminalAmbient(dt, realm.audioMode, this.horror.threat);
          } else {
            this.sound.updateAmbient(dt, true);
          }

          if (!realm || realm.allowMobs) {
            const sunY = Math.sin(this.timeOfDay * Math.PI * 2);
            this.mobs.update(dt, this.world, this.player, sunY, this.sound, this.gameMode);
          }

          if (this.player.dead) {
            this.state = 'dead';
            this._exitPointerLock();
            this.ui.showDeath(this.player.deathReason);
          }

          this.ui.refreshHUD();
          this.ui.updateScreenFX(this.player.eyesInWater, this.player.hurtTimer);
          this.ui.updateHorrorFX(isLiminal, this.horror);
        }

        this.world.updateChunks(this.player.x, this.player.z, this.settings.renderDist, this.renderer, 6, 8);

        camX = this.player.x;
        camY = this.player.eyeY;
        camZ = this.player.z;
        yaw = this.player.yaw;
        pitch = this.player.pitch;
        fovDeg = this.settings.fov + this.player.fovOffset;
        underwater = this.player.eyesInWater;
        showViewmodel = this.state === 'playing';
      }

      this.renderer.render({
        world: this.world,
        camX, camY, camZ, yaw, pitch, fovDeg,
        renderDist: this.state === 'title' ? 5 : this.settings.renderDist,
        timeSec: this.timeSec,
        timeOfDay: this.timeOfDay,
        underwater,
        selectedTarget: this.state === 'playing' ? this.selectedTarget : null,
        breakProgress: this.state === 'playing' ? this.breakProgress : 0,
        mobs: this.mobs,
        particles: this.particles,
        horrorBoxes: this.state !== 'title' ? this.horror.collectBoxes() : null,
        flashlight: this.state !== 'title' ? this.horror.flashlightPower : 0,
        gridPower: this.state !== 'title' ? this.horror.gridPower : 1.0,
        redAlert: this.state !== 'title' ? this.horror.redAlert : 0.0,
        heldItemId: this.player.heldItemId,
        swingAnim: this.player.swingAnim,
        walkBob: this.player.walkBob,
        showViewmodel,
      });

      if (this.state !== 'title') {
        const px = Math.floor(this.player.x);
        const py = Math.floor(this.player.y);
        const pz = Math.floor(this.player.z);
        const [skyL, blkL] = this.world.getLight(px, py + 1, pz);
        this.ui.updateDebugHUD(this.showDebug, {
          fps: this.fps,
          realmName: this.world.realm ? this.world.realm.name : 'Overworld',
          x: this.player.x,
          y: this.player.y,
          z: this.player.z,
          cx: Math.floor(px / CHUNK_SIZE),
          cz: Math.floor(pz / CHUNK_SIZE),
          facing: this._facingName(this.player.yaw),
          biome: this.world.getBiomeAt(px, pz),
          skyLight: skyL,
          blockLight: blkL,
          timeStr: this._formatTimeOfDay(this.timeOfDay),
          drawnChunks: this.renderer.drawnChunks,
          loadedChunks: this.world.chunks.size,
          mobs: this.mobs.mobs.length,
          mode: this.gameMode === 'creative' ? 'Creative' : 'Survival',
          seed: this.world.seedText,
        });
      }

      requestAnimationFrame((t) => this._loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    try {
      VC.game = new Game();
    } catch (err) {
      document.body.innerHTML = `<div style="padding:32px;font-family:monospace;color:#fff;background:#181a20"><h2>VoxelCraft Error</h2><p>${err.message}</p></div>`;
      console.error(err);
    }
  });
})(window.VC || (window.VC = {}));
