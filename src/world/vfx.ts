import * as THREE from 'three';
import { makeClayBlob, makeClayMaterial } from '../art/clayMaterial';
import { Projectile } from '../game/types';

interface ClayParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  scale0: number;
}

interface BurstEffect {
  group: THREE.Group;
  life: number;
  maxLife: number;
  kind: 'guard' | 'vortex' | 'electric';
}

export class ClayVfxManager {
  private group = new THREE.Group();
  private particles: ClayParticle[] = [];
  private bursts: BurstEffect[] = [];
  private projMeshes = new Map<number, THREE.Group>();

  private matSparkYellow = makeClayMaterial({
    color: 0xffd22b,
    emissive: 0xffa812,
    emissiveIntensity: 0.75,
    roughness: 0.5,
  });
  private matSparkOrange = makeClayMaterial({
    color: 0xff641a,
    emissive: 0xff3c00,
    emissiveIntensity: 0.6,
    roughness: 0.55,
  });
  private matGuardCyan = makeClayMaterial({
    color: 0x45f2ff,
    emissive: 0x1bd8ff,
    emissiveIntensity: 0.9,
    roughness: 0.4,
  });
  private matVortex = makeClayMaterial({
    color: 0x38ffcf,
    emissive: 0x1ee8c8,
    emissiveIntensity: 1.1,
    roughness: 0.35,
  });
  private matElectric = new THREE.MeshBasicMaterial({ color: 0xf7ff66 });
  private matDust = makeClayMaterial({ color: 0xdfc196, roughness: 0.95 });
  private matBlankaChunk = makeClayMaterial({ color: 0xeb561e, roughness: 0.8 });

  private sparkGeom = makeClayBlob(0.11, 7, 0.14, 5, 1);
  private dustGeom = makeClayBlob(0.16, 7, 0.12, 4, 2);

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  spawnHitSparks(x: number, y: number, heavy: boolean, shock: boolean, superFinisher: boolean) {
    const count = superFinisher ? 22 : heavy ? 14 : 9;
    for (let i = 0; i < count; i++) {
      const mat = shock
        ? this.matElectric
        : superFinisher
        ? this.matVortex
        : i % 3 === 0
        ? this.matSparkOrange
        : this.matSparkYellow;
      const m = new THREE.Mesh(this.sparkGeom, mat);
      m.position.set(x, y, (Math.random() - 0.5) * 0.45);
      const a = Math.random() * Math.PI * 2;
      const spd = (heavy ? 5.2 : 3.6) + Math.random() * 4.5;
      const scale0 = (heavy ? 1.15 : 0.85) * (0.65 + Math.random() * 0.7);
      m.scale.set(scale0 * 1.4, scale0 * 0.7, scale0 * 0.7);
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, Math.sin(a) * spd + 1.8, (Math.random() - 0.5) * 2.2),
        rotVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.45,
        gravity: -16,
        scale0,
      });
    }

    if (shock) {
      this.spawnElectricBurst(x, y);
    }
    if (superFinisher) {
      this.spawnSuperVortex(x, y);
    }
  }

  /** Spiky cyan clay guard shield burst (Exact match to Frame 3!) */
  spawnGuardBurst(x: number, y: number) {
    const g = new THREE.Group();
    g.position.set(x, y, 0.25);

    const spikeCount = 14;
    for (let i = 0; i < spikeCount; i++) {
      const a = (i / spikeCount) * Math.PI * 2;
      const len = 0.52 + (i % 3) * 0.22;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.08, len, 6), this.matGuardCyan);
      cone.position.set(Math.cos(a) * len * 0.42, Math.sin(a) * len * 0.42, 0);
      cone.rotation.z = a - Math.PI / 2;
      g.add(cone);
    }

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), this.matGuardCyan);
    g.add(core);

    this.group.add(g);
    this.bursts.push({ group: g, life: 0.22, maxLife: 0.22, kind: 'guard' });
  }

  /** Jagged yellow-green 3D clay lightning arcs (Exact match to Frame 8!) */
  spawnElectricBurst(x: number, y: number) {
    const g = new THREE.Group();
    g.position.set(x, y, 0.15);

    for (let b = 0; b < 9; b++) {
      const a = (b / 9) * Math.PI * 2 + Math.random() * 0.4;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 5; s++) {
        const r = s * 0.34;
        pts.push(
          new THREE.Vector3(
            Math.cos(a) * r + (Math.random() - 0.5) * 0.25,
            Math.sin(a) * r + (Math.random() - 0.5) * 0.25,
            (Math.random() - 0.5) * 0.4
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.035, 5, false), this.matElectric);
      g.add(tube);
    }

    this.group.add(g);
    this.bursts.push({ group: g, life: 0.26, maxLife: 0.26, kind: 'electric' });
  }

  /** Swirling glowing emerald-cyan clay vortex ring (Exact match to Frame 20 K.O.!) */
  spawnSuperVortex(x: number, y: number) {
    const g = new THREE.Group();
    g.position.set(x, y, -0.1);

    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.65 + i * 0.34, 0.075 - i * 0.01, 8, 24, Math.PI * 1.65),
        i % 2 === 0 ? this.matVortex : this.matGuardCyan
      );
      ring.rotation.z = i * 1.2;
      g.add(ring);
    }

    this.group.add(g);
    this.bursts.push({ group: g, life: 0.72, maxLife: 0.72, kind: 'vortex' });
  }

  spawnDust(x: number, heavy: boolean) {
    const count = heavy ? 16 : 6;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.dustGeom, this.matDust);
      m.position.set(x + (Math.random() - 0.5) * (heavy ? 1.4 : 0.7), 0.16, (Math.random() - 0.5) * 0.65);
      const s = (heavy ? 1.55 : 0.8) * (0.65 + Math.random() * 0.65);
      m.scale.setScalar(s);
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * (heavy ? 4.4 : 3.2),
          0.9 + Math.random() * (heavy ? 2.1 : 1.5),
          (Math.random() - 0.5) * 1.6
        ),
        rotVel: new THREE.Vector3(2, 3, 2),
        life: 0.45 + Math.random() * 0.28,
        maxLife: 0.73,
        gravity: -3.2,
        scale0: s,
      });
    }
  }

  spawnRollChunk(x: number, y: number) {
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(this.sparkGeom, this.matBlankaChunk);
      m.position.set(x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4);
      const s = 0.7 + Math.random() * 0.6;
      m.scale.setScalar(s);
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 3.5, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2),
        rotVel: new THREE.Vector3(8, 8, 8),
        life: 0.42,
        maxLife: 0.42,
        gravity: -18,
        scale0: s,
      });
    }
  }

  syncProjectiles(projectiles: Projectile[], time: number) {
    const aliveIds = new Set<number>();
    for (const p of projectiles) {
      aliveIds.add(p.id);
      let pg = this.projMeshes.get(p.id);
      if (!pg) {
        pg = new THREE.Group();
        const orb = new THREE.Mesh(makeClayBlob(0.42, 12, 0.08, 4.5, p.id), this.matGuardCyan);
        pg.add(orb);
        const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 6, 18), this.matVortex);
        pg.add(halo1);
        const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.045, 6, 18), this.matGuardCyan);
        halo2.rotation.x = Math.PI / 2;
        pg.add(halo2);
        const pl = new THREE.PointLight(0x36eeff, 3.5, 5);
        pg.add(pl);
        this.group.add(pg);
        this.projMeshes.set(p.id, pg);
      }
      pg.position.set(p.x, p.y, 0);
      pg.rotation.z = time * 14;
      pg.rotation.y = time * 9;
    }

    for (const [id, pg] of this.projMeshes) {
      if (!aliveIds.has(id)) {
        this.group.remove(pg);
        this.projMeshes.delete(id);
      }
    }
  }

  update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      const frac = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.scale0 * frac);
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.group.remove(b.group);
        this.bursts.splice(i, 1);
        continue;
      }
      const prog = 1 - b.life / b.maxLife;
      if (b.kind === 'guard') {
        const sc = 0.65 + prog * 0.75;
        b.group.scale.setScalar(sc);
        b.group.rotation.z += dt * 4;
      } else if (b.kind === 'vortex') {
        const sc = 0.55 + prog * 1.35;
        b.group.scale.setScalar(sc);
        b.group.rotation.z -= dt * 11;
      } else if (b.kind === 'electric') {
        b.group.rotation.z += dt * 18;
        b.group.scale.setScalar(0.9 + Math.sin(prog * 20) * 0.15);
      }
    }
  }

  clear() {
    for (const p of this.particles) this.group.remove(p.mesh);
    this.particles = [];
    for (const b of this.bursts) this.group.remove(b.group);
    this.bursts = [];
    for (const [, pg] of this.projMeshes) this.group.remove(pg);
    this.projMeshes.clear();
  }
}
