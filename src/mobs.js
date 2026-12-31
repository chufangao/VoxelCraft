'use strict';

(function (VC) {
  const { BLOCK, ITEM, isSolid, SEA_LEVEL } = VC;

  class Mob {
    constructor(type, x, y, z) {
      this.type = type; // 'pig' | 'sheep' | 'cow' | 'zombie'
      this.x = x;
      this.y = y;
      this.z = z;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.yaw = Math.random() * Math.PI * 2;
      this.hp = type === 'zombie' ? 16 : 10;
      this.maxHp = this.hp;
      this.hurtTimer = 0;
      this.walkPhase = Math.random() * Math.PI * 2;
      this.aiTimer = 1 + Math.random() * 3;
      this.moving = false;
      this.onGround = false;
      this.attackCooldown = 0;

      if (type === 'zombie') {
        this.width = 0.6;
        this.height = 1.8;
        this.speed = 2.4;
      } else if (type === 'cow') {
        this.width = 0.85;
        this.height = 1.3;
        this.speed = 1.5;
      } else {
        this.width = 0.78;
        this.height = 0.95;
        this.speed = 1.65;
      }
    }
  }

  class MobManager {
    constructor() {
      this.mobs = [];
      this.spawnTimer = 0;
    }

    reset() {
      this.mobs = [];
      this.spawnTimer = 0;
    }

    _collides(world, x, y, z, hw, h) {
      const minX = Math.floor(x - hw);
      const maxX = Math.floor(x + hw);
      const minY = Math.floor(y);
      const maxY = Math.floor(y + h - 0.01);
      const minZ = Math.floor(z - hw);
      const maxZ = Math.floor(z + hw);
      for (let bx = minX; bx <= maxX; bx++) {
        for (let by = minY; by <= maxY; by++) {
          for (let bz = minZ; bz <= maxZ; bz++) {
            if (isSolid(world.getBlock(bx, by, bz))) return true;
          }
        }
      }
      return false;
    }

    update(dt, world, player, sunHeight, sound, gameMode) {
      const isNight = sunHeight < -0.05;
      const maxMobs = 14;

      // Spawn peaceful animals during day, occasional zombies at night in survival
      this.spawnTimer += dt;
      if (this.spawnTimer > 2.2 && this.mobs.length < maxMobs) {
        this.spawnTimer = 0;
        const angle = Math.random() * Math.PI * 2;
        const dist = 16 + Math.random() * 26;
        const sx = Math.floor(player.x + Math.cos(angle) * dist);
        const sz = Math.floor(player.z + Math.sin(angle) * dist);
        const sy = world.getSurfaceHeight(sx, sz);
        const topB = world.getBlock(sx, sy, sz);
        if (sy > SEA_LEVEL && (topB === BLOCK.GRASS || topB === BLOCK.SNOW_GRASS || topB === BLOCK.SAND)) {
          let type;
          if (isNight && gameMode === 'survival' && Math.random() < 0.48) {
            type = 'zombie';
          } else {
            const r = Math.random();
            type = r < 0.4 ? 'pig' : r < 0.75 ? 'sheep' : 'cow';
          }
          this.mobs.push(new Mob(type, sx + 0.5, sy + 1.05, sz + 0.5));
        }
      }

      for (let i = this.mobs.length - 1; i >= 0; i--) {
        const m = this.mobs[i];
        const distToPlayer = Math.hypot(m.x - player.x, m.z - player.z);
        if (distToPlayer > 68 || m.y < -10) {
          this.mobs.splice(i, 1);
          continue;
        }

        if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
        if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);

        // Zombies burn in bright daylight
        if (m.type === 'zombie' && sunHeight > 0.25) {
          m.hp -= dt * 3.5;
          m.hurtTimer = 0.15;
          if (m.hp <= 0) {
            this.mobs.splice(i, 1);
            continue;
          }
        }

        // AI Behavior
        if (m.type === 'zombie' && gameMode === 'survival' && distToPlayer < 22) {
          const dx = player.x - m.x;
          const dz = player.z - m.z;
          m.yaw = Math.atan2(dx, dz);
          m.moving = distToPlayer > 1.1;
          if (distToPlayer < 1.35 && Math.abs(player.y - m.y) < 1.6 && m.attackCooldown <= 0) {
            m.attackCooldown = 1.15;
            player.takeDamage(2, 'Slain by a Zombie', sound);
          }
        } else {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.8 + Math.random() * 3.5;
            if (Math.random() < 0.62) {
              m.moving = true;
              m.yaw += (Math.random() - 0.5) * 2.4;
            } else {
              m.moving = false;
            }
          }
        }

        const inWater = world.getBlock(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z)) === BLOCK.WATER;
        const targetVx = m.moving ? Math.sin(m.yaw) * m.speed * (inWater ? 0.55 : 1) : 0;
        const targetVz = m.moving ? Math.cos(m.yaw) * m.speed * (inWater ? 0.55 : 1) : 0;

        m.vx += (targetVx - m.vx) * Math.min(1, dt * 8);
        m.vz += (targetVz - m.vz) * Math.min(1, dt * 8);

        if (inWater) {
          m.vy += 12 * dt;
          if (m.vy > 2.2) m.vy = 2.2;
        } else {
          m.vy -= 26 * dt;
          if (m.vy < -32) m.vy = -32;
        }

        const hw = m.width * 0.5;
        let blocked = false;

        // X axis
        const nx = m.x + m.vx * dt;
        if (!this._collides(world, nx, m.y, m.z, hw, m.height)) {
          m.x = nx;
        } else {
          blocked = true;
          m.vx = 0;
        }

        // Z axis
        const nz = m.z + m.vz * dt;
        if (!this._collides(world, m.x, m.y, nz, hw, m.height)) {
          m.z = nz;
        } else {
          blocked = true;
          m.vz = 0;
        }

        // Jump over 1-block obstacles
        if (blocked && m.onGround && m.moving) {
          m.vy = 7.4;
          m.onGround = false;
        }

        // Y axis
        const ny = m.y + m.vy * dt;
        if (!this._collides(world, m.x, ny, m.z, hw, m.height)) {
          m.y = ny;
          m.onGround = false;
        } else {
          if (m.vy < 0) {
            m.y = Math.floor(ny) + 1;
            m.onGround = true;
          }
          m.vy = 0;
        }

        if (m.moving) {
          m.walkPhase += dt * m.speed * 4.2;
        }
      }
    }

    // Raycast against mob AABBs for melee attacks
    raycastHit(ox, oy, oz, dx, dy, dz, maxDist = 4.2) {
      let closest = null;
      let bestT = maxDist;
      for (const m of this.mobs) {
        const hw = m.width * 0.55;
        const minX = m.x - hw, maxX = m.x + hw;
        const minY = m.y, maxY = m.y + m.height;
        const minZ = m.z - hw, maxZ = m.z + hw;

        let tmin = 0;
        let tmax = bestT;
        const axes = [
          [ox, dx, minX, maxX],
          [oy, dy, minY, maxY],
          [oz, dz, minZ, maxZ],
        ];
        let hit = true;
        for (const [o, d, lo, hi] of axes) {
          if (Math.abs(d) < 1e-6) {
            if (o < lo || o > hi) { hit = false; break; }
          } else {
            let t1 = (lo - o) / d;
            let t2 = (hi - o) / d;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            tmin = Math.max(tmin, t1);
            tmax = Math.min(tmax, t2);
            if (tmin > tmax) { hit = false; break; }
          }
        }
        if (hit && tmin >= 0 && tmin < bestT) {
          bestT = tmin;
          closest = m;
        }
      }
      return closest;
    }

    damageMob(mob, damage, knockX, knockZ, player, sound, particles) {
      mob.hp -= damage;
      mob.hurtTimer = 0.28;
      mob.vx = knockX * 6.5;
      mob.vz = knockZ * 6.5;
      mob.vy = 4.8;
      mob.onGround = false;
      sound.playHurt();

      if (particles) {
        particles.spawnBurst(mob.x, mob.y + mob.height * 0.6, mob.z, [0.9, 0.25, 0.25], 8);
      }

      if (mob.hp <= 0) {
        const idx = this.mobs.indexOf(mob);
        if (idx >= 0) this.mobs.splice(idx, 1);
        if (mob.type === 'pig' || mob.type === 'cow') {
          player.addItem(ITEM.PORKCHOP, 1);
        } else if (mob.type === 'sheep') {
          player.addItem(BLOCK.SNOW_BLOCK, 1);
        }
        if (particles) {
          particles.spawnBurst(mob.x, mob.y + 0.5, mob.z, [0.95, 0.95, 0.95], 14);
        }
        return true;
      }
      return false;
    }

    // Build box list for the renderer: { x, y, z, sx, sy, sz, yaw, pitch, color }
    collectBoxes() {
      const boxes = [];
      for (const m of this.mobs) {
        const swing = m.moving ? Math.sin(m.walkPhase) * 0.5 : 0;
        const hurt = m.hurtTimer > 0;
        const tint = (c) => hurt ? [Math.min(1, c[0] + 0.55), c[1] * 0.4, c[2] * 0.4] : c;

        const cosY = Math.cos(m.yaw);
        const sinY = Math.sin(m.yaw);
        const addPart = (lx, ly, lz, sx, sy, sz, color, pitch = 0) => {
          const wx = m.x + lx * cosY + lz * sinY;
          const wz = m.z - lx * sinY + lz * cosY;
          boxes.push({ x: wx, y: m.y + ly, z: wz, sx, sy, sz, yaw: m.yaw, pitch, color: tint(color) });
        };

        if (m.type === 'pig') {
          const pink = [0.94, 0.65, 0.66];
          const snout = [0.85, 0.52, 0.54];
          addPart(0, 0.52, 0, 0.56, 0.44, 0.85, pink); // Body
          addPart(0, 0.64, 0.52, 0.44, 0.42, 0.42, pink); // Head
          addPart(0, 0.56, 0.76, 0.24, 0.16, 0.1, snout); // Snout
          addPart(-0.18, 0.18, 0.28, 0.18, 0.36, 0.18, pink, swing);
          addPart(0.18, 0.18, 0.28, 0.18, 0.36, 0.18, pink, -swing);
          addPart(-0.18, 0.18, -0.28, 0.18, 0.36, 0.18, pink, -swing);
          addPart(0.18, 0.18, -0.28, 0.18, 0.36, 0.18, pink, swing);
        } else if (m.type === 'sheep') {
          const wool = [0.93, 0.92, 0.88];
          const face = [0.35, 0.31, 0.28];
          addPart(0, 0.62, 0, 0.62, 0.5, 0.88, wool); // Fluffy body
          addPart(0, 0.8, 0.52, 0.38, 0.38, 0.42, face); // Head
          addPart(0, 0.92, 0.48, 0.42, 0.2, 0.36, wool); // Wool cap
          addPart(-0.18, 0.22, 0.28, 0.18, 0.44, 0.18, face, swing);
          addPart(0.18, 0.22, 0.28, 0.18, 0.44, 0.18, face, -swing);
          addPart(-0.18, 0.22, -0.28, 0.18, 0.44, 0.18, face, -swing);
          addPart(0.18, 0.22, -0.28, 0.18, 0.44, 0.18, face, swing);
        } else if (m.type === 'cow') {
          const hide = [0.36, 0.24, 0.16];
          const spot = [0.85, 0.83, 0.78];
          addPart(0, 0.74, 0, 0.66, 0.54, 1.0, hide);
          addPart(0.18, 0.82, 0.1, 0.35, 0.26, 0.36, spot);
          addPart(0, 0.98, 0.62, 0.44, 0.44, 0.42, hide);
          addPart(-0.24, 1.24, 0.58, 0.08, 0.16, 0.08, spot); // Horns
          addPart(0.24, 1.24, 0.58, 0.08, 0.16, 0.08, spot);
          addPart(-0.2, 0.26, 0.34, 0.2, 0.52, 0.2, hide, swing);
          addPart(0.2, 0.26, 0.34, 0.2, 0.52, 0.2, hide, -swing);
          addPart(-0.2, 0.26, -0.34, 0.2, 0.52, 0.2, hide, -swing);
          addPart(0.2, 0.26, -0.34, 0.2, 0.52, 0.2, hide, swing);
        } else if (m.type === 'zombie') {
          const skin = [0.35, 0.56, 0.3];
          const shirt = [0.16, 0.56, 0.58];
          const pants = [0.22, 0.22, 0.52];
          addPart(0, 1.56, 0, 0.46, 0.46, 0.46, skin); // Head
          addPart(0, 1.02, 0, 0.5, 0.62, 0.28, shirt); // Torso
          addPart(-0.34, 1.15, 0.28, 0.2, 0.22, 0.62, skin); // Outstretched arms
          addPart(0.34, 1.15, 0.28, 0.2, 0.22, 0.62, skin);
          addPart(-0.14, 0.36, 0, 0.22, 0.72, 0.22, pants, swing);
          addPart(0.14, 0.36, 0, 0.22, 0.72, 0.22, pants, -swing);
        }
      }
      return boxes;
    }
  }

  // 3D Block Break & Explosion Particles
  class ParticleSystem {
    constructor() {
      this.particles = [];
    }

    spawnBurst(x, y, z, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.4 + Math.random() * 3.0;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 0.5,
          y: y + (Math.random() - 0.5) * 0.5,
          z: z + (Math.random() - 0.5) * 0.5,
          vx: Math.cos(a) * sp,
          vy: 2.2 + Math.random() * 3.2,
          vz: Math.sin(a) * sp,
          size: 0.09 + Math.random() * 0.08,
          life: 0.45 + Math.random() * 0.35,
          color: [
            Math.max(0, Math.min(1, color[0] + (Math.random() - 0.5) * 0.14)),
            Math.max(0, Math.min(1, color[1] + (Math.random() - 0.5) * 0.14)),
            Math.max(0, Math.min(1, color[2] + (Math.random() - 0.5) * 0.14)),
          ],
        });
      }
      if (this.particles.length > 260) {
        this.particles.splice(0, this.particles.length - 260);
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy -= 18 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
    }

    collectBoxes() {
      const out = [];
      for (const p of this.particles) {
        out.push({
          x: p.x, y: p.y, z: p.z,
          sx: p.size, sy: p.size, sz: p.size,
          yaw: p.life * 4, pitch: p.life * 3,
          color: p.color,
        });
      }
      return out;
    }
  }

  VC.MobManager = MobManager;
  VC.ParticleSystem = ParticleSystem;
})(window.VC || (window.VC = {}));
