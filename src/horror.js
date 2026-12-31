'use strict';

(function (VC) {
  const { isSolid } = VC;
  const { clamp } = VC.math;

  class HorrorDirector {
    constructor() {
      this.flashlightOn = false;
      this.flashlightPower = 0;
      this.gridPower = 1.0;
      this.threat = 0;
      this.glitch = 0;
      this.elapsed = 0;

      // Power blackout state
      this.blackoutTimer = 0;
      this.nextBlackoutIn = 18;

      // Ambient scare foley timer
      this.nextFoleyIn = 9;

      // Shadow Watcher entity state
      this.watcher = null; // { x, y, z, yaw, life, stareTime, spotted, eyesRed }
      this.nextWatcherIn = 11;
    }

    resetForRealm(realm) {
      const isLiminal = realm && realm.category === 'liminal';
      this.flashlightOn = !!isLiminal;
      this.flashlightPower = isLiminal ? 1.0 : 0.0;
      this.gridPower = 1.0;
      this.threat = isLiminal ? 0.12 : 0.0;
      this.glitch = 0;
      this.elapsed = 0;
      this.blackoutTimer = 0;
      this.nextBlackoutIn = 14 + Math.random() * 14;
      this.nextFoleyIn = 6 + Math.random() * 7;
      this.watcher = null;
      this.nextWatcherIn = 8 + Math.random() * 10;
    }

    toggleFlashlight(sound) {
      this.flashlightOn = !this.flashlightOn;
      if (sound) sound.playFlashlightClick();
      return this.flashlightOn;
    }

    _findWatcherSpot(world, player, minDist, maxDist, preferAhead = true) {
      const baseYaw = preferAhead ? player.yaw : player.yaw + Math.PI;
      for (let attempt = 0; attempt < 24; attempt++) {
        const spread = preferAhead ? (Math.random() - 0.5) * 1.15 : (Math.random() - 0.5) * 1.6;
        const ang = baseYaw + spread;
        const dist = minDist + Math.random() * (maxDist - minDist);
        const wx = Math.floor(player.x + Math.sin(ang) * dist);
        const wz = Math.floor(player.z - Math.cos(ang) * dist);
        const py = Math.floor(player.y);

        // Scan near player's floor level for solid ground + 3 blocks of open headroom
        for (let dy = -3; dy <= 3; dy++) {
          const y = py + dy;
          if (y < 2 || y > 120) continue;
          if (
            isSolid(world.getBlock(wx, y - 1, wz)) &&
            !isSolid(world.getBlock(wx, y, wz)) &&
            !isSolid(world.getBlock(wx, y + 1, wz)) &&
            !isSolid(world.getBlock(wx, y + 2, wz))
          ) {
            return { x: wx + 0.5, y, z: wz + 0.5 };
          }
        }
      }
      return null;
    }

    _banishWatcher(particles) {
      if (!this.watcher) return;
      if (particles) {
        particles.spawnBurst(this.watcher.x, this.watcher.y + 1.4, this.watcher.z, [0.04, 0.04, 0.06], 18);
      }
      this.watcher = null;
      this.nextWatcherIn = 14 + Math.random() * 16;
    }

    update(dt, world, player, sound, particles) {
      this.elapsed += dt;
      const realm = world.realm;
      const isLiminal = realm && realm.category === 'liminal';
      const isIndoor = isLiminal && realm.clouds === false;

      if (this.glitch > 0) this.glitch = Math.max(0, this.glitch - dt * 2.4);

      // 1. Power Grid Surge / Blackout Director (in indoor liminal spaces)
      if (isIndoor) {
        if (this.blackoutTimer > 0) {
          this.blackoutTimer -= dt;
          if (this.blackoutTimer <= 0) {
            this.gridPower = 1.0;
            sound.playPowerOutage(true);
            this.nextBlackoutIn = 22 + Math.random() * 20;
          } else if (this.blackoutTimer > 1.7) {
            // Violent pre-outage strobe flicker
            this.gridPower = Math.random() < 0.5 ? 0.08 : 0.92;
          } else if (this.blackoutTimer < 0.35) {
            // Re-igniting stutter
            this.gridPower = Math.random() < 0.5 ? 0.25 : 0.95;
          } else {
            // Pitch black power failure
            this.gridPower = 0.04;
          }
        } else {
          this.gridPower = 1.0;
          this.nextBlackoutIn -= dt;
          if (this.nextBlackoutIn <= 0) {
            this.blackoutTimer = 2.1 + Math.random() * 1.4;
            sound.playPowerOutage(false);
            this.glitch = Math.max(this.glitch, 0.45);
          }
        }
      } else {
        this.gridPower = 1.0;
      }

      // 2. Shadow Watcher Psychological Horror Entity (active in all 10 Liminal Spaces!)
      let targetThreat = isLiminal ? 0.14 : 0.0;
      if (this.blackoutTimer > 0) targetThreat = Math.max(targetThreat, 0.62);

      if (isLiminal) {
        if (!this.watcher) {
          this.nextWatcherIn -= dt;
          if (this.nextWatcherIn <= 0) {
            const spot = this._findWatcherSpot(world, player, 13, 24, Math.random() < 0.72);
            if (spot) {
              this.watcher = {
                x: spot.x,
                y: spot.y,
                z: spot.z,
                yaw: Math.atan2(player.x - spot.x, player.z - spot.z),
                life: 14 + Math.random() * 10,
                stareTime: 0,
                spotted: false,
                eyesRed: Math.random() < 0.32,
              };
            } else {
              this.nextWatcherIn = 4;
            }
          }
        } else {
          const w = this.watcher;
          w.life -= dt;
          const dx = player.x - w.x;
          const dz = player.z - w.z;
          const dist = Math.hypot(dx, dz);
          w.yaw = Math.atan2(dx, dz);

          // Check if player is looking directly at the Shadow Watcher
          const [lx, ly, lz] = player.getLookDir();
          const toX = w.x - player.x;
          const toY = (w.y + 1.9) - player.eyeY;
          const toZ = w.z - player.z;
          const len = Math.hypot(toX, toY, toZ) || 1;
          const dot = (toX * lx + toY * ly + toZ * lz) / len;

          const proxThreat = clamp(1.0 - (dist - 5) / 22, 0, 1);
          targetThreat = Math.max(targetThreat, 0.25 + proxThreat * 0.75);

          if (dot > 0.89 && dist < 27) {
            w.stareTime += dt;
            if (!w.spotted) {
              w.spotted = true;
              this.glitch = Math.max(this.glitch, dist < 15 ? 0.95 : 0.65);
              sound.playHorrorStinger(dist < 15);
            }
            // Vanish right as you lock onto it — classic horror movie chill!
            if (w.stareTime > 1.15 || dist < 7.5) {
              this.glitch = Math.max(this.glitch, 0.7);
              this._banishWatcher(particles);
            }
          } else {
            // Creeps slowly closer while you aren't looking!
            if (dist > 7.5 && dist < 30) {
              const step = 1.65 * dt;
              const nx = w.x + (dx / dist) * step;
              const nz = w.z + (dz / dist) * step;
              if (!isSolid(world.getBlock(Math.floor(nx), Math.floor(w.y + 1), Math.floor(nz)))) {
                w.x = nx;
                w.z = nz;
              }
            }
          }

          if (this.watcher && (w.life <= 0 || dist > 38)) {
            this._banishWatcher(null);
          }
        }

        // 3. Stereo Ambient Horror Foley (distant slams, whispers, phantom footsteps)
        this.nextFoleyIn -= dt;
        if (this.nextFoleyIn <= 0) {
          this.nextFoleyIn = 10 + Math.random() * 14;
          const pan = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.5);
          const roll = Math.random();
          if (roll < 0.36) {
            sound.playWhisper(pan);
            this.glitch = Math.max(this.glitch, 0.25);
          } else if (roll < 0.68) {
            sound.playDistantSlam(pan);
          } else {
            const wet = realm.id === 'poolrooms';
            sound.playPhantomSteps(pan, wet);
          }
        }
      }

      this.threat += (targetThreat - this.threat) * Math.min(1, dt * 3.0);

      // 4. Flashlight power with realistic subtle horror sputter when threat/glitch is high
      if (!this.flashlightOn) {
        this.flashlightPower = 0.0;
      } else {
        let pwr = 1.0;
        if (this.glitch > 0.25 || this.threat > 0.65) {
          const flutter = Math.sin(this.elapsed * 42) * Math.sin(this.elapsed * 19.3);
          if (flutter < -0.45) pwr = 0.22;
          else if (flutter < -0.15) pwr = 0.72;
        }
        this.flashlightPower = pwr;
      }
    }

    // Build gaunt Shadow Watcher silhouette + piercing glowing eyes
    collectBoxes() {
      if (!this.watcher) return [];
      const w = this.watcher;
      const boxes = [];
      const cosY = Math.cos(w.yaw);
      const sinY = Math.sin(w.yaw);
      const bodyCol = [0.025, 0.025, 0.035];
      const eyeCol = w.eyesRed ? [1.0, 0.22, 0.22] : [0.96, 0.99, 1.0];
      const sway = Math.sin(this.elapsed * 1.9) * 0.04;

      const addPart = (lx, ly, lz, sx, sy, sz, color, emissive = false) => {
        const wx = w.x + lx * cosY + lz * sinY;
        const wz = w.z - lx * sinY + lz * cosY;
        boxes.push({ x: wx, y: w.y + ly, z: wz, sx, sy, sz, yaw: w.yaw, pitch: 0, color, emissive });
      };

      // Elongated 2.75-block silhouette
      addPart(sway, 2.38, 0, 0.40, 0.46, 0.40, bodyCol); // Gaunt head
      addPart(sway - 0.10, 2.42, 0.21, 0.075, 0.055, 0.04, eyeCol, true); // Left glowing eye
      addPart(sway + 0.10, 2.42, 0.21, 0.075, 0.055, 0.04, eyeCol, true); // Right glowing eye
      addPart(0, 1.62, 0, 0.46, 1.02, 0.24, bodyCol); // Tall slender torso
      addPart(-0.33, 1.44, 0.04, 0.15, 1.24, 0.15, bodyCol); // Long eerie drooping arms
      addPart(0.33, 1.44, 0.04, 0.15, 1.24, 0.15, bodyCol);
      addPart(-0.13, 0.56, 0, 0.17, 1.12, 0.17, bodyCol); // Long legs
      addPart(0.13, 0.56, 0, 0.17, 1.12, 0.17, bodyCol);
      return boxes;
    }
  }

  VC.HorrorDirector = HorrorDirector;
})(window.VC || (window.VC = {}));
