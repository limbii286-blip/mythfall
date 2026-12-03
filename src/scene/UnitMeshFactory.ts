import * as THREE from 'three';
import { UNIT_DEFS } from '../data/units';

export interface UnitVisualHandle {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  baseRing: THREE.Mesh;
  starHalo: THREE.Mesh | null;
  headHeight: number;
  attackAnimTimer: number;
  castAnimTimer: number;
  hitFlashTimer: number;
}

function mat(color: string, emissive?: string, emissiveIntensity = 0.25): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.45,
    metalness: 0.25,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity: emissive ? emissiveIntensity : 0,
  });
}

export function createUnitVisual(
  unitId: string,
  team: 'player' | 'enemy',
  star: 1 | 2 | 3
): UnitVisualHandle {
  const def = UNIT_DEFS[unitId];
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const primary = mat(def.visual.primaryColor);
  const secondary = mat(def.visual.secondaryColor, def.visual.secondaryColor, 0.15);
  const accent = mat(def.visual.accentColor, def.visual.accentColor, 0.45);

  const starScale = star === 1 ? 1.0 : star === 2 ? 1.14 : 1.28;
  const totalScale = def.visual.scale * starScale;
  bodyGroup.scale.setScalar(totalScale);

  // Team base ring
  const ringColor = team === 'player' ? '#38bdf8' : '#f43f5e';
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 24),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;
  group.add(baseRing);

  // Star pedestal halo for ★2 and ★3
  let starHalo: THREE.Mesh | null = null;
  if (star >= 2) {
    starHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.55, star === 3 ? 0.66 : 0.61, 24),
      new THREE.MeshBasicMaterial({
        color: star === 3 ? '#fde047' : '#f59e0b',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: star === 3 ? 0.9 : 0.65,
      })
    );
    starHalo.rotation.x = -Math.PI / 2;
    starHalo.position.y = 0.035;
    group.add(starHalo);
  }

  let headHeight = 1.35 * totalScale;
  const s = def.visual.silhouette;

  if (s === 'scarab') {
    // Low armored beetle dome + glowing crest
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), primary);
    shell.scale.set(1.0, 0.65, 1.25);
    shell.position.y = 0.34;
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accent);
    crest.position.set(0, 0.62, 0.15);
    const horns = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), secondary);
    horns.rotation.x = Math.PI / 3;
    horns.position.set(0, 0.36, 0.52);
    bodyGroup.add(shell, crest, horns);
    headHeight = 1.0 * totalScale;
  } else if (s === 'kodama') {
    // Floating spirit wisp with round bobbing head & leaf aura
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 10), primary);
    body.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), primary);
    head.position.y = 0.8;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), accent);
    orb.position.set(0.28, 0.95, 0.1);
    bodyGroup.add(body, head, orb);
    headHeight = 1.2 * totalScale;
  } else if (s === 'fenrir') {
    // Quadruped wolf silhouette
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.82), primary);
    torso.position.y = 0.44;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 6), secondary);
    head.rotation.x = Math.PI / 2.3;
    head.position.set(0, 0.64, 0.48);
    const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), accent);
    mane.position.set(0, 0.66, 0.22);
    bodyGroup.add(torso, head, mane);
    headHeight = 1.15 * totalScale;
  } else if (s === 'centaur') {
    // Equine lower body + archer upper torso + bow
    const horse = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.78), primary);
    horse.position.y = 0.38;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.48, 8), secondary);
    torso.position.set(0, 0.78, 0.18);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), accent);
    head.position.set(0, 1.12, 0.18);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 12, Math.PI), accent);
    bow.rotation.y = Math.PI / 2;
    bow.position.set(0.18, 0.85, 0.42);
    bodyGroup.add(horse, torso, head, bow);
    headHeight = 1.42 * totalScale;
  } else if (s === 'orochi' || s === 'serpent_spawn') {
    // Coiled serpent body + multi-head crest
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.13, 8, 16), primary);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.18;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.68, 8), primary);
    neck.position.set(0, 0.56, 0.1);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 6), secondary);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.94, 0.24);
    bodyGroup.add(coil, neck, head);
    if (s === 'orochi') {
      const leftHead = head.clone();
      leftHead.position.set(-0.26, 0.84, 0.18);
      leftHead.rotation.z = 0.35;
      const rightHead = head.clone();
      rightHead.position.set(0.26, 0.84, 0.18);
      rightHead.rotation.z = -0.35;
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accent);
      crown.position.set(0, 1.16, 0.12);
      bodyGroup.add(leftHead, rightHead, crown);
    }
    headHeight = (s === 'orochi' ? 1.45 : 1.15) * totalScale;
  } else {
    // Humanoid mythic warrior/god base + distinctive silhouette attachments
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.62, 8), primary);
    torso.position.y = 0.45;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), secondary);
    head.position.y = 0.92;
    bodyGroup.add(torso, head);

    if (s === 'valkyrie' || s === 'harpy' || s === 'tengu') {
      // Swept wings
      const wingGeo = new THREE.BoxGeometry(0.48, 0.28, 0.05);
      const lw = new THREE.Mesh(wingGeo, accent);
      lw.position.set(-0.34, 0.64, -0.14);
      lw.rotation.set(0, 0.35, 0.35);
      const rw = new THREE.Mesh(wingGeo, accent);
      rw.position.set(0.34, 0.64, -0.14);
      rw.rotation.set(0, -0.35, -0.35);
      bodyGroup.add(lw, rw);
    }

    if (s === 'draugr' || s === 'athena') {
      // Shield
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 10), accent);
      shield.rotation.z = Math.PI / 2;
      shield.rotation.y = Math.PI / 2;
      shield.position.set(-0.28, 0.52, 0.18);
      bodyGroup.add(shield);
      if (s === 'athena') {
        const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), accent);
        spear.position.set(0.28, 0.65, 0.12);
        bodyGroup.add(spear);
      }
    }

    if (s === 'thor') {
      // Mjolnir hammer
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), secondary);
      handle.position.set(0.32, 0.56, 0.2);
      handle.rotation.x = 0.5;
      const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.3), accent);
      hammerHead.position.set(0.32, 0.78, 0.32);
      bodyGroup.add(handle, hammerHead);
    }

    if (s === 'zeus' || s === 'ra' || s === 'amaterasu') {
      // Radiant halo / sun-disk behind head
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 16), accent);
      halo.position.set(0, 0.94, -0.12);
      bodyGroup.add(halo);
    }

    if (s === 'anubis' || s === 'bastet' || s === 'satyr') {
      // Tall ears / horns
      const earGeo = new THREE.ConeGeometry(0.06, 0.26, 6);
      const le = new THREE.Mesh(earGeo, accent);
      le.position.set(-0.11, 1.14, 0);
      const re = new THREE.Mesh(earGeo, accent);
      re.position.set(0.11, 1.14, 0);
      bodyGroup.add(le, re);
    }

    if (s === 'kitsune') {
      // Three glowing fox tails
      for (let t = -1; t <= 1; t++) {
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.44, 6), accent);
        tail.position.set(t * 0.16, 0.38, -0.26);
        tail.rotation.x = -0.8;
        tail.rotation.z = t * 0.3;
        bodyGroup.add(tail);
      }
    }

    headHeight = 1.38 * totalScale;
  }

  return {
    group,
    bodyGroup,
    baseRing,
    starHalo,
    headHeight,
    attackAnimTimer: 0,
    castAnimTimer: 0,
    hitFlashTimer: 0,
  };
}
