'use strict';

(function (VC) {
  const { BLOCK, ITEM, BLOCK_DEFS, ITEM_DEFS, isSolid, getMaxStack } = VC;
  const { clamp } = VC.math;

  const PLAYER_HALF_W = 0.3;
  const PLAYER_HEIGHT = 1.8;
  const EYE_STAND = 1.62;
  const EYE_SNEAK = 1.38;

  class Player {
    constructor() {
      this.x = 0.5;
      this.y = 45;
      this.z = 0.5;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.yaw = 0.6;
      this.pitch = -0.15;

      this.onGround = false;
      this.inWater = false;
      this.eyesInWater = false;
      this.flying = false;
      this.sprinting = false;
      this.sneaking = false;

      this.health = 20;
      this.maxHealth = 20;
      this.hunger = 20;
      this.maxHunger = 20;
      this.air = 10;
      this.maxAir = 10;
      this.dead = false;
      this.deathReason = '';

      this.hurtTimer = 0;
      this.drownTimer = 0;
      this.regenTimer = 0;
      this.hungerDrain = 0;
      this.fallStartY = null;
      this.stepDist = 0;
      this.walkBob = 0;
      this.swingAnim = 0;
      this.fovOffset = 0;

      // 36 slots: 0..8 = hotbar, 9..35 = main inventory
      this.inventory = new Array(36).fill(null);
      this.activeSlot = 0;
      this.resetInventory('survival');
    }

    resetInventory(mode) {
      this.inventory.fill(null);
      if (mode === 'creative') {
        const starter = [
          BLOCK.GRASS, BLOCK.OAK_PLANKS, BLOCK.COBBLESTONE, BLOCK.BRICKS,
          BLOCK.GLASS, BLOCK.OAK_LOG, BLOCK.TORCH, BLOCK.GLOWSTONE, BLOCK.TNT,
        ];
        for (let i = 0; i < starter.length; i++) {
          this.inventory[i] = { id: starter[i], count: 64 };
        }
      } else {
        this.inventory[0] = { id: ITEM.WOOD_PICKAXE, count: 1 };
        this.inventory[1] = { id: ITEM.WOOD_AXE, count: 1 };
        this.inventory[2] = { id: ITEM.WOOD_SHOVEL, count: 1 };
        this.inventory[3] = { id: BLOCK.OAK_PLANKS, count: 16 };
        this.inventory[4] = { id: BLOCK.COBBLESTONE, count: 16 };
        this.inventory[5] = { id: BLOCK.TORCH, count: 12 };
        this.inventory[6] = { id: BLOCK.CRAFTING_TABLE, count: 1 };
        this.inventory[7] = { id: ITEM.APPLE, count: 6 };
        this.inventory[8] = { id: BLOCK.GLASS, count: 8 };
      }
    }

    get eyeY() {
      return this.y + (this.sneaking ? EYE_SNEAK : EYE_STAND);
    }

    get heldSlot() {
      return this.inventory[this.activeSlot];
    }

    get heldItemId() {
      const s = this.inventory[this.activeSlot];
      return s && s.count > 0 ? s.id : 0;
    }

    getLookDir() {
      const cosP = Math.cos(this.pitch);
      return [
        Math.sin(this.yaw) * cosP,
        Math.sin(this.pitch),
        -Math.cos(this.yaw) * cosP,
      ];
    }

    addItem(id, count = 1) {
      if (!id || count <= 0) return false;
      const maxS = getMaxStack(id);
      let rem = count;
      // Stack into existing slots first
      for (let i = 0; i < 36 && rem > 0; i++) {
        const s = this.inventory[i];
        if (s && s.id === id && s.count < maxS) {
          const add = Math.min(rem, maxS - s.count);
          s.count += add;
          rem -= add;
        }
      }
      // Then empty slots
      for (let i = 0; i < 36 && rem > 0; i++) {
        if (!this.inventory[i]) {
          const add = Math.min(rem, maxS);
          this.inventory[i] = { id, count: add };
          rem -= add;
        }
      }
      return rem < count;
    }

    countItem(id) {
      let total = 0;
      for (let i = 0; i < 36; i++) {
        const s = this.inventory[i];
        if (s && s.id === id) total += s.count;
      }
      return total;
    }

    consumeItem(id, count = 1) {
      let rem = count;
      for (let i = 0; i < 36 && rem > 0; i++) {
        const s = this.inventory[i];
        if (s && s.id === id) {
          const take = Math.min(rem, s.count);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) this.inventory[i] = null;
        }
      }
      return rem === 0;
    }

    consumeActive(count = 1) {
      const s = this.inventory[this.activeSlot];
      if (!s) return;
      s.count -= count;
      if (s.count <= 0) this.inventory[this.activeSlot] = null;
    }

    triggerSwing() {
      this.swingAnim = 1.0;
    }

    takeDamage(amount, reason, sound) {
      if (this.dead || amount <= 0) return;
      this.health = Math.max(0, this.health - amount);
      this.hurtTimer = 0.35;
      if (sound) sound.playHurt();
      if (this.health <= 0) {
        this.dead = true;
        this.deathReason = reason || 'You died';
      }
    }

    respawn(world) {
      const sp = world.getSpawnPoint ? world.getSpawnPoint() : { x: 0.5, y: world.getSurfaceHeight(0, 0) + 1.5, z: 0.5 };
      this.x = sp.x;
      this.y = sp.y;
      this.z = sp.z;
      this.vx = this.vy = this.vz = 0;
      this.health = this.maxHealth;
      this.hunger = this.maxHunger;
      this.air = this.maxAir;
      this.dead = false;
      this.flying = false;
      this.fallStartY = null;
    }

    _collides(world, x, y, z) {
      const minX = Math.floor(x - PLAYER_HALF_W);
      const maxX = Math.floor(x + PLAYER_HALF_W);
      const minY = Math.floor(y);
      const maxY = Math.floor(y + PLAYER_HEIGHT - 0.01);
      const minZ = Math.floor(z - PLAYER_HALF_W);
      const maxZ = Math.floor(z + PLAYER_HALF_W);
      for (let bx = minX; bx <= maxX; bx++) {
        for (let by = minY; by <= maxY; by++) {
          for (let bz = minZ; bz <= maxZ; bz++) {
            if (isSolid(world.getBlock(bx, by, bz))) return true;
          }
        }
      }
      return false;
    }

    _hasGroundSupport(world, x, y, z) {
      const checkY = Math.floor(y - 0.08);
      const minX = Math.floor(x - PLAYER_HALF_W);
      const maxX = Math.floor(x + PLAYER_HALF_W);
      const minZ = Math.floor(z - PLAYER_HALF_W);
      const maxZ = Math.floor(z + PLAYER_HALF_W);
      for (let bx = minX; bx <= maxX; bx++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (isSolid(world.getBlock(bx, checkY, bz))) return true;
        }
      }
      return false;
    }

    intersectsBlock(bx, by, bz) {
      return (
        this.x + PLAYER_HALF_W > bx &&
        this.x - PLAYER_HALF_W < bx + 1 &&
        this.y + PLAYER_HEIGHT > by &&
        this.y < by + 1 &&
        this.z + PLAYER_HALF_W > bz &&
        this.z - PLAYER_HALF_W < bz + 1
      );
    }

    update(dt, input, world, sound, gameMode) {
      if (this.dead) return;
      if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      if (this.swingAnim > 0) this.swingAnim = Math.max(0, this.swingAnim - dt * 4.5);

      // Keyboard arrow-key camera turn fallback
      const keyTurn = 2.0 * dt;
      if (input.keys.ArrowLeft) this.yaw -= keyTurn;
      if (input.keys.ArrowRight) this.yaw += keyTurn;
      if (input.keys.ArrowUp) this.pitch = clamp(this.pitch + keyTurn * 0.8, -1.55, 1.55);
      if (input.keys.ArrowDown) this.pitch = clamp(this.pitch - keyTurn * 0.8, -1.55, 1.55);

      const wasInWater = this.inWater;
      const feetBlock = world.getBlock(Math.floor(this.x), Math.floor(this.y + 0.15), Math.floor(this.z));
      const bodyBlock = world.getBlock(Math.floor(this.x), Math.floor(this.y + 0.9), Math.floor(this.z));
      const eyeBlock = world.getBlock(Math.floor(this.x), Math.floor(this.eyeY), Math.floor(this.z));
      this.inWater = feetBlock === BLOCK.WATER || bodyBlock === BLOCK.WATER;
      this.eyesInWater = eyeBlock === BLOCK.WATER;

      if (!wasInWater && this.inWater && this.vy < -3) {
        sound.playSplash();
      }

      if (gameMode === 'survival') this.flying = false;

      // Movement direction on XZ plane
      const fwd = (input.keys.KeyW ? 1 : 0) - (input.keys.KeyS ? 1 : 0);
      const side = (input.keys.KeyD ? 1 : 0) - (input.keys.KeyA ? 1 : 0);
      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      let mx = sinY * fwd + cosY * side;
      let mz = -cosY * fwd + sinY * side;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) {
        mx /= mLen;
        mz /= mLen;
      }

      this.sneaking = !!(input.keys.ShiftLeft || input.keys.ShiftRight) && !this.flying;
      const wantSprint = (input.keys.ControlLeft || input.keys.ControlRight || input.doubleTapW) && fwd > 0 && !this.sneaking && (gameMode === 'creative' || this.hunger > 4);
      this.sprinting = wantSprint && mLen > 0;

      // Smooth FOV boost while sprinting or flying
      const targetFovOff = this.flying ? 7 : this.sprinting ? 8 : 0;
      this.fovOffset += (targetFovOff - this.fovOffset) * Math.min(1, dt * 10);

      let moveSpeed = 4.45;
      if (this.flying) moveSpeed = this.sprinting ? 13.5 : 9.0;
      else if (this.inWater) moveSpeed = 2.8;
      else if (this.sneaking) moveSpeed = 1.9;
      else if (this.sprinting) moveSpeed = 6.35;

      const accel = this.onGround || this.flying ? 16 : 6.5;
      this.vx += (mx * moveSpeed - this.vx) * Math.min(1, dt * accel);
      this.vz += (mz * moveSpeed - this.vz) * Math.min(1, dt * accel);

      // Vertical physics
      if (this.flying) {
        const flyY = (input.keys.Space ? 1 : 0) - ((input.keys.ShiftLeft || input.keys.ShiftRight) ? 1 : 0);
        this.vy += (flyY * 7.8 - this.vy) * Math.min(1, dt * 12);
        this.fallStartY = null;
      } else if (this.inWater) {
        if (input.keys.Space) {
          this.vy = Math.min(3.8, this.vy + 16 * dt);
        } else {
          this.vy = Math.max(-2.6, this.vy - 6.5 * dt);
        }
        this.vy *= Math.pow(0.25, dt);
        this.fallStartY = null;
      } else {
        if (input.keys.Space && this.onGround) {
          this.vy = 8.4; // Clears 1.25 blocks effortlessly like Minecraft
          this.onGround = false;
          if (gameMode === 'survival') this.hungerDrain += 0.15;
        }
        this.vy -= 26.5 * dt;
        if (this.vy < -42) this.vy = -42;
      }

      // Track fall height for Survival fall damage
      if (!this.onGround && !this.flying && !this.inWater) {
        if (this.vy < 0 && this.fallStartY === null) {
          this.fallStartY = this.y;
        }
      }

      // Axis-separated AABB collision resolution
      const prevX = this.x;
      const prevZ = this.z;

      // X axis
      const nextX = this.x + this.vx * dt;
      if (!this._collides(world, nextX, this.y, this.z)) {
        if (!(this.sneaking && this.onGround && !this._hasGroundSupport(world, nextX, this.y, this.z))) {
          this.x = nextX;
        } else {
          this.vx = 0;
        }
      } else {
        this.vx = 0;
      }

      // Z axis
      const nextZ = this.z + this.vz * dt;
      if (!this._collides(world, this.x, this.y, nextZ)) {
        if (!(this.sneaking && this.onGround && !this._hasGroundSupport(world, this.x, this.y, nextZ))) {
          this.z = nextZ;
        } else {
          this.vz = 0;
        }
      } else {
        this.vz = 0;
      }

      // Y axis
      const nextY = this.y + this.vy * dt;
      if (!this._collides(world, this.x, nextY, this.z)) {
        this.y = nextY;
        this.onGround = false;
      } else {
        if (this.vy < 0) {
          this.y = Math.floor(nextY) + 1;
          if (!this.onGround && this.fallStartY !== null && gameMode === 'survival') {
            const dist = this.fallStartY - this.y;
            if (dist > 3.6) {
              const dmg = Math.floor(dist - 3);
              this.takeDamage(dmg, 'Fell from a high place', sound);
            }
          }
          this.fallStartY = null;
          this.onGround = true;
        } else {
          this.y = Math.floor(nextY + PLAYER_HEIGHT) - PLAYER_HEIGHT - 0.001;
        }
        this.vy = 0;
      }

      // Void safety
      if (this.y < -12) {
        if (gameMode === 'survival') {
          this.takeDamage(20, 'Fell out of the world', sound);
        } else {
          this.y = 80;
        }
      }

      // Footsteps & viewmodel walk bobbing
      const horizMoved = Math.hypot(this.x - prevX, this.z - prevZ);
      if ((this.onGround || this.inWater) && horizMoved > 0.001) {
        this.walkBob += horizMoved * 2.4;
        this.stepDist += horizMoved;
        if (this.stepDist > 1.85) {
          this.stepDist = 0;
          if (this.inWater) {
            sound.playStep('water');
          } else {
            const below = world.getBlock(Math.floor(this.x), Math.floor(this.y - 0.1), Math.floor(this.z));
            const bDef = BLOCK_DEFS[below];
            sound.playStep(bDef ? bDef.sound : 'grass');
          }
        }
      }

      // Survival oxygen, hunger & health regen
      if (gameMode === 'survival') {
        if (this.eyesInWater) {
          this.air = Math.max(0, this.air - dt * 0.72);
          if (this.air <= 0) {
            this.drownTimer += dt;
            if (this.drownTimer >= 1.1) {
              this.drownTimer = 0;
              this.takeDamage(2, 'Drowned underwater', sound);
            }
          }
        } else {
          this.air = Math.min(this.maxAir, this.air + dt * 3.5);
          this.drownTimer = 0;
        }

        if (this.sprinting) this.hungerDrain += dt * 0.18;
        else if (horizMoved > 0.001) this.hungerDrain += dt * 0.03;

        if (this.hungerDrain >= 4.0) {
          this.hungerDrain = 0;
          if (this.hunger > 0) this.hunger--;
        }

        if (this.hunger >= 16 && this.health < this.maxHealth) {
          this.regenTimer += dt;
          if (this.regenTimer >= 3.2) {
            this.regenTimer = 0;
            this.health = Math.min(this.maxHealth, this.health + 1);
          }
        }
      } else {
        this.health = this.maxHealth;
        this.hunger = this.maxHunger;
        this.air = this.maxAir;
      }
    }

    serialize() {
      return {
        x: this.x, y: this.y, z: this.z,
        yaw: this.yaw, pitch: this.pitch,
        health: this.health, hunger: this.hunger,
        activeSlot: this.activeSlot,
        inventory: this.inventory,
      };
    }

    deserialize(data) {
      if (!data) return;
      if (typeof data.x === 'number') this.x = data.x;
      if (typeof data.y === 'number') this.y = data.y;
      if (typeof data.z === 'number') this.z = data.z;
      if (typeof data.yaw === 'number') this.yaw = data.yaw;
      if (typeof data.pitch === 'number') this.pitch = data.pitch;
      if (typeof data.health === 'number') this.health = data.health;
      if (typeof data.hunger === 'number') this.hunger = data.hunger;
      if (typeof data.activeSlot === 'number') this.activeSlot = data.activeSlot;
      if (Array.isArray(data.inventory) && data.inventory.length === 36) {
        this.inventory = data.inventory;
      }
    }
  }

  VC.Player = Player;
})(window.VC || (window.VC = {}));
