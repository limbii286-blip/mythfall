import * as THREE from 'three';

/**
 * Luma, the Astral Owl-Sprite — purely ambient player mascot that walks/glides
 * to clicked locations on the arena deck without affecting combat or units.
 */
export class AvatarMesh {
  public readonly group = new THREE.Group();
  private body = new THREE.Group();
  private leftWing: THREE.Mesh;
  private rightWing: THREE.Mesh;
  private waypointRing: THREE.Mesh;
  private targetPos = new THREE.Vector3(-4.2, 0, 4.6);
  private waypointTimer = 0;
  private elapsed = 0;

  constructor(scene: THREE.Scene) {
    this.group.position.copy(this.targetPos);

    const cloakMat = new THREE.MeshStandardMaterial({
      color: '#4f46e5',
      roughness: 0.35,
      metalness: 0.3,
      emissive: new THREE.Color('#312e81'),
      emissiveIntensity: 0.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      roughness: 0.25,
      metalness: 0.6,
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.4,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#67e8f9' });

    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 10), cloakMat);
    torso.position.y = 0.55;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), cloakMat);
    head.position.y = 0.92;

    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    leftEye.position.set(-0.08, 0.94, 0.19);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    rightEye.position.set(0.08, 0.94, 0.19);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
    crest.position.set(0, 1.18, 0.04);

    const wingGeo = new THREE.BoxGeometry(0.32, 0.14, 0.04);
    this.leftWing = new THREE.Mesh(wingGeo, goldMat);
    this.leftWing.position.set(-0.28, 0.68, -0.02);
    this.rightWing = new THREE.Mesh(wingGeo, goldMat);
    this.rightWing.position.set(0.28, 0.68, -0.02);

    this.body.add(torso, head, leftEye, rightEye, crest, this.leftWing, this.rightWing);
    this.group.add(this.body);

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.42, 24),
      new THREE.MeshBasicMaterial({
        color: '#67e8f9',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.04;
    this.group.add(aura);

    // Waypoint ring placed in world space when player clicks the arena deck
    this.waypointRing = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.36, 20),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    this.waypointRing.rotation.x = -Math.PI / 2;
    this.waypointRing.position.y = 0.05;
    this.waypointRing.visible = false;

    scene.add(this.group);
    scene.add(this.waypointRing);
  }

  public moveTo(x: number, z: number): void {
    // Clamp inside outer arena deck radius
    const maxR = 6.8;
    const len = Math.hypot(x, z);
    if (len > maxR) {
      x = (x / len) * maxR;
      z = (z / len) * maxR;
    }
    this.targetPos.set(x, 0, z);
    this.waypointRing.position.set(x, 0.05, z);
    this.waypointRing.visible = true;
    this.waypointTimer = 0.7;
  }

  public update(dt: number): void {
    this.elapsed += dt;
    const dx = this.targetPos.x - this.group.position.x;
    const dz = this.targetPos.z - this.group.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.05) {
      const speed = 5.4;
      const step = Math.min(dist, speed * dt);
      this.group.position.x += (dx / dist) * step;
      this.group.position.z += (dz / dist) * step;

      const desiredYaw = Math.atan2(dx, dz);
      this.group.rotation.y = desiredYaw;
    }

    // Gentle hover & wing flap
    const movingBoost = dist > 0.1 ? 1.8 : 1.0;
    this.body.position.y = Math.sin(this.elapsed * 3.2) * 0.09;
    this.leftWing.rotation.z = Math.sin(this.elapsed * 7 * movingBoost) * 0.35 + 0.2;
    this.rightWing.rotation.z = -Math.sin(this.elapsed * 7 * movingBoost) * 0.35 - 0.2;

    if (this.waypointTimer > 0) {
      this.waypointTimer = Math.max(0, this.waypointTimer - dt);
      const t = this.waypointTimer / 0.7;
      const mat = this.waypointRing.material as THREE.MeshBasicMaterial;
      mat.opacity = t * 0.85;
      const s = 1 + (1 - t) * 0.8;
      this.waypointRing.scale.setScalar(s);
      if (this.waypointTimer === 0) {
        this.waypointRing.visible = false;
      }
    }
  }
}
