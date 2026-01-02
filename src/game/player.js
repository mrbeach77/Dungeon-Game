import { isBlocked } from "./map.js";
import * as THREE from "three";

export default class Player {
  constructor(pos, dir = 0, opts = {}) {
    this.grid = { x: pos.x, z: pos.z };
    this.dir = dir; // 0=N,1=E,2=S,3=W
    this.tileSize = opts.tileSize || 1;

    this.worldPos = new THREE.Vector3(
      this.grid.x * this.tileSize,
      0.6,
      this.grid.z * this.tileSize
    );

    this.targetPos = this.worldPos.clone();
    this.yaw = (this.dir * Math.PI) / 2;
    this.targetYaw = this.yaw;
    this.moveTime = 0.18; // seconds
    this.turnTime = 0.12;
    this.moveTimer = 0;
    this.turnTimer = 0;
    this.moving = false;
    this.turning = false;
    this.weapon = null;
    this.swingRightTimer = 0;
    this.swingDuration = 0.3;
  }

  requestMove(amount, map) {
    if (this.moving || this.turning) return;
    const deltas = [
      { x: 0, z: -1 },
      { x: 1, z: 0 },
      { x: 0, z: 1 },
      { x: -1, z: 0 },
    ];
    const d = deltas[this.dir];
    const newGrid = {
      x: this.grid.x + d.x * amount,
      z: this.grid.z + d.z * amount,
    };
    if (isBlocked(map, newGrid.x, newGrid.z)) return;
    this.grid = newGrid;
    this.targetPos.set(
      this.grid.x * this.tileSize,
      this.worldPos.y,
      this.grid.z * this.tileSize
    );
    this.moveTimer = 0;
    this.moving = true;
  }

  requestTurn(amount) {
    if (this.moving || this.turning) return;
    this.dir = (this.dir + amount + 4) % 4;
    this.targetYaw = (this.dir * Math.PI) / 2;
    this.turnTimer = 0;
    this.turning = true;
  }

  attack(hand) {
    if (hand === 'right') {
      this.swingRightTimer = this.swingDuration;
      try {
        this.playSwing();
      } catch (e) {
        // audio failures shouldn't break the game
        console.warn('swing audio failed', e);
      }
    }
  }

  playSwing() {
    // create AudioContext lazily on first user interaction
    if (!this._audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return; // no audio support
      this._audioCtx = new Ctx();
    }
    const ctx = this._audioCtx;

    // short metallic whoosh using an oscillator frequency sweep and a highpass filter
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 800;

    osc.type = 'triangle';
    // start higher and sweep down for a swoosh
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
  }

  update(dt, map) {
    if (this.moving) {
      this.moveTimer += dt;
      const t = Math.min(1, this.moveTimer / this.moveTime);
      this.worldPos.lerpVectors(this.worldPos, this.targetPos, t);
      if (t >= 1) {
        this.moving = false;
        this.worldPos.copy(this.targetPos);
      }
    }
    if (this.turning) {
      this.turnTimer += dt;
      const t = Math.min(1, this.turnTimer / this.turnTime);
      // interpolate shortest angle
      const a0 = this.yaw;
      const a1 = this.targetYaw;
      let delta = a1 - a0;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      this.yaw = a0 + delta * t;
      if (t >= 1) {
        this.turning = false;
        this.yaw = this.targetYaw;
      }
    }

    // handle right-hand weapon swing animation
    if (this.swingRightTimer > 0) {
      this.swingRightTimer = Math.max(0, this.swingRightTimer - dt);
      const tt = 1 - this.swingRightTimer / this.swingDuration; // 0..1
      const swingAngle = Math.sin(tt * Math.PI) * -1.2; // forward swing
      if (this.weapon && this.weapon.parent) {
        this.weapon.position.set(0.45, -0.25, -0.4);
        this.weapon.rotation.set(swingAngle, -0.2, 0.4);
      }
      if (this.swingRightTimer === 0 && this.weapon && this.weapon.parent) {
        this.weapon.position.set(0.45, -0.25, -0.4);
        this.weapon.rotation.set(0, -0.2, 0.4);
      }
    }
  }

  setWeapon(obj3) {
    this.weapon = obj3;
  }

  updateCamera(camera) {
    camera.position.set(this.worldPos.x, this.worldPos.y, this.worldPos.z);
    camera.rotation.set(0, this.yaw, 0);
    // offset forward slightly so camera isn't inside wall when close
    const forward = new THREE.Vector3(
      Math.sin(this.yaw),
      0,
      Math.cos(this.yaw)
    );
    camera.position.add(forward.multiplyScalar(0));
  }
}
