'use strict';

(function (VC) {
  const { isSolid, isOpaque } = VC;
  const { clamp } = VC.math;

  const ANOMALY_WARNINGS = [
    '⚠ MOTION DETECTED',
    '⚠ DO NOT LOOK BEHIND YOU',
    '⚠ SIGNAL CORRUPTION // TAPE ERR',
    '⚠ UNIDENTIFIED SILHOUETTE',
    '⚠ STAY IN THE LIGHT',
  ];

  class HorrorDirector {
    constructor() {
      this.flashlightOn = false;
      this.flashlightPower = 0;
      this.gridPower = 1.0;
      this.redAlert = 0.0;
      this.threat = 0;
      this.glitch = 0;
      this.elapsed = 0;
      this.warningText = '';
      this.warningTimer = 0;

      // Power blackout & emergency crimson backup-power state
      this.blackoutTimer = 0;
      this.redAlertTimer = 0;
      this.nextBlackoutIn = 18;

      // Ambient scare foley timer
      this.nextFoleyIn = 8;

      // Multi-mode Shadow Watcher entity: 'distant' | 'peeker' | 'twitcher'
      this.watcher = null;
      this.nextWatcherIn = 9;
    }

    resetForRealm(realm) {
      const isLiminal = realm && realm.category === 'liminal';
      this.flashlightOn = !!isLiminal;
      this.flashlightPower = isLiminal ? 1.0 : 0.0;
      this.gridPower = 1.0;
      this.redAlert = 0.0;
      this.threat = isLiminal ? 0.14 : 0.0;
      this.glitch = 0;
      this.elapsed = 0;
      this.warningText = '';
      this.warningTimer = 0;
      this.blackoutTimer = 0;
      this.redAlertTimer = 0;
      this.nextBlackoutIn = 15 + Math.random() * 14;
      this.nextFoleyIn = 6 + Math.random() * 6;
      this.watcher = null;
      this.nextWatcherIn = 7 + Math.random() * 8;
    }

    toggleFlashlight(sound) {
      this.flashlightOn = !this.flashlightOn;
      if (sound) sound.playFlashlightClick();
      return this.flashlightOn;
    }

    _setWarning(msg, duration = 2.8) {
      this.warningText = msg;
      this.warningTimer = duration;
    }

    _findWatcherSpot(world, player, minDist, maxDist, preferAhead = true, needWallBeside = false) {
      const baseYaw = preferAhead ? player.yaw : player.yaw + Math.PI;
      for (let attempt = 0; attempt < 28; attempt++) {
        const spread = preferAhead ? (Math.random() - 0.5) * 1.05 : (Math.random() - 0.5) * 1.65;
        const ang = baseYaw + spread;
        const dist = minDist + Math.random() * (maxDist - minDist);
        const wx = Math.floor(player.x + Math.sin(ang) * dist);
        const wz = Math.floor(player.z - Math.cos(ang) * dist);
        const py = Math.floor(player.y);

        for (let dy = -3; dy <= 3; dy++) {
          const y = py + dy;
          if (y < 2 || y > 120) continue;
          if (
            isSolid(world.getBlock(wx, y - 1, wz)) &&
            !isSolid(world.getBlock(wx, y, wz)) &&
            !isSolid(world.getBlock(wx, y + 1, wz)) &&
            !isSolid(world.getBlock(wx, y + 2, wz))
          ) {
            if (needWallBeside) {
              const wE = isOpaque(world.getBlock(wx + 1, y + 1, wz));
              const wW = isOpaque(world.getBlock(wx - 1, y + 1, wz));
              const wS = isOpaque(world.getBlock(wx, y + 1, wz + 1));
              const wN = isOpaque(world.getBlock(wx, y + 1, wz - 1));
              if (!wE && !wW && !wS && !wN) continue;
            }
            return { x: wx + 0.5, y, z: wz + 0.5 };
          }
        }
      }
      return null;
    }

    _banishWatcher(particles) {
      if (!this.watcher) return;
      if (particles) {
        particles.spawnBurst(this.watcher.x, this.watcher.y + 1.5, this.watcher.z, [0.03, 0.03, 0.05], 20);
      }
      this.watcher = null;
      this.nextWatcherIn = 11 + Math.random() * 14;
    }

    update(dt, world, player, sound, particles) {
      this.elapsed += dt;
      const realm = world.realm;
      const isLiminal = realm && realm.category === 'liminal';
      const isIndoor = isLiminal && realm.clouds === false;

      if (this.glitch > 0) this.glitch = Math.max(0, this.glitch - dt * 2.2);
      if (this.warningTimer > 0) {
        this.warningTimer -= dt;
        if (this.warningTimer <= 0) this.warningText = '';
      }

      // 1. Power Grid Blackout + Crimson Emergency Backup-Power Surge (indoor liminal spaces)
      if (isIndoor) {
        if (this.blackoutTimer > 0) {
          this.blackoutTimer -= dt;
          if (this.blackoutTimer <= 0) {
            this.gridPower = 1.0;
            sound.playPowerOutage(true);
            // 55% chance power recovers on crimson emergency backup generators for 5..7s!
            if (Math.random() < 0.55) {
              this.redAlertTimer = 5.2 + Math.random() * 2.4;
              if (sound.playRedAlertPulse) sound.playRedAlertPulse();
              this._setWarning('⚠ EMERGENCY BACKUP POWER // LOCKDOWN', 4.5);
            }
            this.nextBlackoutIn = 22 + Math.random() * 18;
          } else if (this.blackoutTimer > 1.75) {
            this.gridPower = Math.random() < 0.5 ? 0.07 : 0.92;
          } else if (this.blackoutTimer < 0.35) {
            this.gridPower = Math.random() < 0.5 ? 0.25 : 0.95;
          } else {
            this.gridPower = 0.035;
          }
        } else {
          this.gridPower = 1.0;
          this.nextBlackoutIn -= dt;
          if (this.nextBlackoutIn <= 0) {
            this.blackoutTimer = 2.2 + Math.random() * 1.4;
            sound.playPowerOutage(false);
            this.glitch = Math.max(this.glitch, 0.5);
            this._setWarning('⚠ GRID POWER FAILURE', 2.4);
          }
        }

        if (this.redAlertTimer > 0) {
          this.redAlertTimer -= dt;
          const pulse = 0.72 + Math.sin(this.elapsed * 5.2) * 0.24;
          this.redAlert += (pulse - this.redAlert) * Math.min(1, dt * 6);
        } else {
          this.redAlert = Math.max(0, this.redAlert - dt * 1.8);
        }
      } else {
        this.gridPower = 1.0;
        this.redAlert = 0.0;
      }

      // 2. Multi-Archetype Shadow Watcher Psychological Horror Entity (takes advantage of long view distance!)
      let targetThreat = isLiminal ? 0.14 : 0.0;
      if (this.blackoutTimer > 0) targetThreat = Math.max(targetThreat, 0.65);
      if (this.redAlert > 0.2) targetThreat = Math.max(targetThreat, 0.45);

      if (isLiminal) {
        if (!this.watcher) {
          this.nextWatcherIn -= dt;
          if (this.nextWatcherIn <= 0) {
            const roll = Math.random();
            // 3 terrifying behaviors:
            //   - 'distant': stands 26..50 blocks down a long corridor staring with glowing eyes!
            //   - 'peeker': leans sideways around a nearby wall corner (11..22 blocks)
            //   - 'twitcher': tall twitching silhouette (14..28 blocks) that creeps closer when unseen
            const behavior = roll < 0.40 ? 'distant' : roll < 0.70 ? 'peeker' : 'twitcher';
            const minD = behavior === 'distant' ? 25 : behavior === 'peeker' ? 11 : 14;
            const maxD = behavior === 'distant' ? 48 : behavior === 'peeker' ? 22 : 28;
            const spot = this._findWatcherSpot(world, player, minD, maxD, Math.random() < 0.80, behavior === 'peeker');

            if (spot) {
              this.watcher = {
                x: spot.x,
                y: spot.y,
                z: spot.z,
                yaw: Math.atan2(player.x - spot.x, player.z - spot.z),
                behavior,
                leanSign: Math.random() < 0.5 ? -1 : 1,
                life: behavior === 'distant' ? 22 + Math.random() * 12 : 15 + Math.random() * 10,
                stareTime: 0,
                spotted: false,
                eyesRed: behavior === 'twitcher' || this.redAlert > 0.2 || Math.random() < 0.36,
              };
            } else {
              this.nextWatcherIn = 3.5;
            }
          }
        } else {
          const w = this.watcher;
          w.life -= dt;
          const dx = player.x - w.x;
          const dz = player.z - w.z;
          const dist = Math.hypot(dx, dz);
          w.yaw = Math.atan2(dx, dz);

          const [lx, ly, lz] = player.getLookDir();
          const toX = w.x - player.x;
          const toY = (w.y + 1.95) - player.eyeY;
          const toZ = w.z - player.z;
          const len = Math.hypot(toX, toY, toZ) || 1;
          const dot = (toX * lx + toY * ly + toZ * lz) / len;

          const proxThreat = clamp(1.0 - (dist - 6) / 38, 0, 1);
          targetThreat = Math.max(targetThreat, 0.24 + proxThreat * 0.76);

          const spotRange = w.behavior === 'distant' ? 50 : 30;
          const coneThresh = dist > 26 ? 0.94 : 0.89;

          if (dot > coneThresh && dist < spotRange) {
            w.stareTime += dt;
            if (!w.spotted) {
              w.spotted = true;
              this.glitch = Math.max(this.glitch, dist < 18 ? 0.95 : 0.58);
              sound.playHorrorStinger(dist < 18);
              const msg = dist > 24
                ? `⚠ DISTANT ENTITY: ${Math.round(dist)}m`
                : ANOMALY_WARNINGS[(Math.random() * ANOMALY_WARNINGS.length) | 0];
              this._setWarning(msg, 2.8);
            }
            const vanishHold = w.behavior === 'distant' ? 2.1 : w.behavior === 'peeker' ? 0.75 : 1.25;
            if (w.stareTime > vanishHold || dist < 7.5) {
              this.glitch = Math.max(this.glitch, 0.75);
              this._banishWatcher(particles);
            }
          } else if (w.behavior !== 'peeker' && dist > 8.0 && dist < 46) {
            // Creeps silently closer whenever you look away!
            const speed = w.behavior === 'twitcher' ? 2.15 : 1.45;
            const step = speed * dt;
            const nx = w.x + (dx / dist) * step;
            const nz = w.z + (dz / dist) * step;
            if (!isSolid(world.getBlock(Math.floor(nx), Math.floor(w.y + 1), Math.floor(nz)))) {
              w.x = nx;
              w.z = nz;
            }
          }

          if (this.watcher && (w.life <= 0 || dist > 62)) {
            this._banishWatcher(null);
          }
        }

        // 3. Expanded Stereo Horror Movie Foley (rotary phone ring, pipe clanks, close breathing, whispers, slams, footsteps)
        this.nextFoleyIn -= dt;
        if (this.nextFoleyIn <= 0) {
          this.nextFoleyIn = 8.5 + Math.random() * 12;
          const pan = (Math.random() < 0.5 ? -1 : 1) * (0.48 + Math.random() * 0.5);
          const roll = Math.random();
          if (roll < 0.20) {
            sound.playWhisper(pan);
            this.glitch = Math.max(this.glitch, 0.24);
          } else if (roll < 0.38) {
            sound.playDistantSlam(pan);
          } else if (roll < 0.56) {
            const wet = realm.id === 'poolrooms';
            sound.playPhantomSteps(pan, wet);
          } else if (roll < 0.73 && sound.playEeriePhoneRing) {
            sound.playEeriePhoneRing(pan);
          } else if (roll < 0.88 && sound.playPipeClank) {
            sound.playPipeClank(pan);
          } else if (sound.playCloseBreathing) {
            sound.playCloseBreathing(pan > 0 ? 0.82 : -0.82);
            this._setWarning('⚠ DO NOT TURN AROUND', 2.2);
            this.glitch = Math.max(this.glitch, 0.35);
          }
        }
      }

      this.threat += (targetThreat - this.threat) * Math.min(1, dt * 3.0);

      // 4. Flashlight power with realistic filament sputter under intense paranormal threat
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

    // Build gaunt Shadow Watcher silhouette (supports corner-peeking lean & violent horror head-twitching!)
    collectBoxes() {
      if (!this.watcher) return [];
      const w = this.watcher;
      const boxes = [];
      const cosY = Math.cos(w.yaw);
      const sinY = Math.sin(w.yaw);
      const bodyCol = [0.022, 0.022, 0.030];
      const eyeCol = w.eyesRed ? [1.0, 0.18, 0.18] : [0.96, 0.99, 1.0];

      const isPeeker = w.behavior === 'peeker';
      const isTwitcher = w.behavior === 'twitcher';
      const lean = isPeeker ? w.leanSign * 0.36 : Math.sin(this.elapsed * 1.8) * 0.04;
      const twitchRoll = isTwitcher && (Math.sin(this.elapsed * 23.0) > 0.65)
        ? Math.sin(this.elapsed * 57.0) * 0.55
        : (isPeeker ? w.leanSign * -0.38 : 0);

      const addPart = (lx, ly, lz, sx, sy, sz, color, emissive = false, roll = 0) => {
        const wx = w.x + lx * cosY + lz * sinY;
        const wz = w.z - lx * sinY + lz * cosY;
        boxes.push({ x: wx, y: w.y + ly, z: wz, sx, sy, sz, yaw: w.yaw, pitch: 0, roll, color, emissive });
      };

      // Elongated 2.85-block uncanny humanoid silhouette with articulated crooked head & fingers
      const headX = lean * 1.15;
      addPart(headX, 2.46, 0.04, 0.38, 0.48, 0.38, bodyCol, false, twitchRoll);
      addPart(headX - 0.10, 2.50, 0.24, 0.08, 0.055, 0.05, eyeCol, true, twitchRoll);
      addPart(headX + 0.10, 2.50, 0.24, 0.08, 0.055, 0.05, eyeCol, true, twitchRoll);

      addPart(lean * 0.6, 1.66, 0, 0.44, 1.08, 0.22, bodyCol, false, isPeeker ? twitchRoll * 0.5 : 0);
      addPart(lean * 0.6 - 0.33, 1.38, 0.05, 0.13, 1.42, 0.13, bodyCol); // Unnaturally long dangling arms
      addPart(lean * 0.6 + 0.33, 1.38, 0.05, 0.13, 1.42, 0.13, bodyCol);
      addPart(-0.13, 0.58, 0, 0.16, 1.16, 0.16, bodyCol);
      addPart(0.13, 0.58, 0, 0.16, 1.16, 0.16, bodyCol);
      return boxes;
    }
  }

  VC.HorrorDirector = HorrorDirector;
})(window.VC || (window.VC = {}));
