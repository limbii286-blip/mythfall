import * as THREE from 'three';

interface ActiveVfx {
  mesh: THREE.Object3D;
  elapsed: number;
  duration: number;
  update: (t: number) => void;
}

export class VfxManager {
  private effects: ActiveVfx[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public spawnProjectile(from: THREE.Vector3, to: THREE.Vector3, color: string): void {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.copy(from);
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      elapsed: 0,
      duration: 0.22,
      update: (t) => {
        mesh.position.lerpVectors(from, to, t);
        mesh.position.y += Math.sin(t * Math.PI) * 0.35;
      },
    });
  }

  public spawnRing(x: number, z: number, color: string, maxRadius = 1.6, duration = 0.45): void {
    const geo = new THREE.RingGeometry(0.2, 0.34, 24);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.08, z);
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      elapsed: 0,
      duration,
      update: (t) => {
        const s = 1 + t * maxRadius * 2.2;
        mesh.scale.setScalar(s);
        mat.opacity = (1 - t) * 0.85;
      },
    });
  }

  public spawnPillar(x: number, z: number, color: string, duration = 0.4): void {
    const geo = new THREE.CylinderGeometry(0.22, 0.38, 4.2, 10, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 2.1, z);
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      elapsed: 0,
      duration,
      update: (t) => {
        mat.opacity = (1 - t) * 0.8;
        mesh.scale.set(1 - t * 0.4, 1, 1 - t * 0.4);
      },
    });
  }

  public update(dt: number): void {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.elapsed += dt;
      const t = Math.min(1, fx.elapsed / fx.duration);
      fx.update(t);
      if (fx.elapsed >= fx.duration) {
        this.scene.remove(fx.mesh);
        if (fx.mesh instanceof THREE.Mesh) {
          fx.mesh.geometry.dispose();
          if (Array.isArray(fx.mesh.material)) {
            fx.mesh.material.forEach((m) => m.dispose());
          } else {
            fx.mesh.material.dispose();
          }
        }
        this.effects.splice(i, 1);
      }
    }
  }

  public clear(): void {
    for (const fx of this.effects) {
      this.scene.remove(fx.mesh);
    }
    this.effects = [];
  }
}
