import * as THREE from 'three';
import { createWoodBarrelTexture, drawOutlinedBadge, createBarricadeTexture } from './textures.js';
import { cloneRiggedGLB, clonePropGLB, extractInstancedMeshData } from './assets.js';

const MAT = {
  blueHelmet: new THREE.MeshStandardMaterial({ color: 0x2596ff, roughness: 0.25, metalness: 0.12 }),
  bluePants: new THREE.MeshStandardMaterial({ color: 0x246bd9, roughness: 0.55 }),
  khakiTunic: new THREE.MeshStandardMaterial({ color: 0xe6d4a8, roughness: 0.72 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xf4c29f, roughness: 0.65 }),
  leather: new THREE.MeshStandardMaterial({ color: 0x6b4628, roughness: 0.78 }),
  boot: new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.75 }),
  gunMetal: new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.35, metalness: 0.65 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.8 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xffc830, roughness: 0.28, metalness: 0.55 }),
  cyanGlow: new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x1aa8ff, emissiveIntensity: 0.75, roughness: 0.2 }),
  redArmor: new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.35, metalness: 0.25 }),
  mesa: new THREE.MeshStandardMaterial({ color: 0xb68657, roughness: 0.92 }),
  rock: new THREE.MeshStandardMaterial({ color: 0x858b94, roughness: 0.9 }),
};

const WOOD_BARREL_TEX = createWoodBarrelTexture(false);
const TNT_BARREL_TEX = createWoodBarrelTexture(true);
const BARRICADE_TEX = createBarricadeTexture();

const BARREL_WOOD_MAT = new THREE.MeshStandardMaterial({ map: WOOD_BARREL_TEX, roughness: 0.62, metalness: 0.12 });
const BARREL_TNT_MAT = new THREE.MeshStandardMaterial({ map: TNT_BARREL_TEX, roughness: 0.45, metalness: 0.25 });
const BARREL_CAP_MAT = new THREE.MeshStandardMaterial({ color: 0x7d4c24, roughness: 0.82 });
const BARREL_TNT_CAP_MAT = new THREE.MeshStandardMaterial({ color: 0x3b1218, roughness: 0.6 });

// =========================================================================
// 1. RIGGED KENNEY 3D PLAYER SOLDIER (Skeletal Sprint Animation + Blue Helmet + Blaster!)
// =========================================================================
export function createPlayerSoldierMesh(animOffset = 0) {
  const root = new THREE.Group();
  const rigged = cloneRiggedGLB('soldier');

  if (rigged) {
    const model = rigged.scene;
    // Normalize height to ~1.35 world units and face downrange (-Z)
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 1.35 / Math.max(0.1, size.y);
    model.scale.setScalar(scale);
    model.rotation.y = Math.PI; // face -Z downrange!
    root.add(model);

    // Attach crisp glossy blue tactical helmet onto head bone so Blue Squad pops from overhead!
    const headBone = model.getObjectByName('head');
    if (headBone) {
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.285, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
        MAT.blueHelmet
      );
      helm.position.set(0, 0.15, 0);
      helm.castShadow = true;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.31, 0.045, 12), MAT.blueHelmet);
      brim.position.set(0, 0.13, 0);
      headBone.add(helm, brim);
    }

    // Attach real 3D Kenney Blaster into right arm bone!
    const armR = model.getObjectByName('arm-right');
    const blaster = clonePropGLB('blaster_rifle', 0.28);
    if (armR && blaster) {
      blaster.position.set(0.02, -0.14, 0.18);
      blaster.rotation.set(0, Math.PI, 0);
      armR.add(blaster);
    }

    // Real skeletal AnimationMixer playing Kenney's 'sprint' clip!
    const mixer = new THREE.AnimationMixer(model);
    const sprintClip = rigged.animations.find((a) => a.name === 'sprint') || rigged.animations.find((a) => a.name === 'walk');
    if (sprintClip) {
      const action = mixer.clipAction(sprintClip);
      action.time = animOffset % sprintClip.duration;
      action.setEffectiveTimeScale(1.35);
      action.play();
    }

    root.userData = { mixer, isRigged: true };
    return root;
  }

  // Fallback procedural chibi soldier if GLB fails to load
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.7, 10), MAT.khakiTunic);
  body.position.y = 0.55;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), MAT.blueHelmet);
  head.position.y = 1.05;
  root.add(body, head);
  root.userData = { mixer: null, isRigged: false };
  return root;
}

// =========================================================================
// 2. COMPANION 3D VEHICLES (Real Kenney GLB Police Interceptor / Racer + Wheeled Siege Cannon!)
// =========================================================================
export function createVehicleMesh(type = 'dirtbike') {
  const g = new THREE.Group();
  if (type === 'cannon') {
    const glb = clonePropGLB('cannon', 1.35);
    if (glb) {
      glb.rotation.y = Math.PI; // barrel pointing downrange -Z
      g.add(glb);
      return g;
    }
  } else {
    const glb = clonePropGLB('car_police', 1.25) || clonePropGLB('car_scout', 1.15);
    if (glb) {
      glb.rotation.y = Math.PI; // nose pointing downrange -Z
      g.add(glb);
      return g;
    }
  }
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 1.5), MAT.blueHelmet);
  box.position.y = 0.35;
  g.add(box);
  return g;
}

// =========================================================================
// 3. FLOATING 3D REWARD ICONS ABOVE BARRELS (Real GLB Weapons & Vehicles!)
// =========================================================================
export function createRewardPreviewMesh(rewardType, weaponId) {
  const g = new THREE.Group();

  if (rewardType === 'vehicle') {
    const key = weaponId === 'cannon' ? 'cannon' : 'car_police';
    const prop = clonePropGLB(key, 1.05);
    if (prop) {
      prop.rotation.y = Math.PI * 0.45;
      g.add(prop);
      return g;
    }
  } else if (rewardType === 'weapon') {
    const keyMap = {
      shotgun: 'blaster_heavy',
      minigun: 'blaster_heavy',
      plasma: 'blaster_rail',
      laser: 'blaster_rail',
      rocket: 'blaster_rocket',
      rifle: 'blaster_rifle'
    };
    const prop = clonePropGLB(keyMap[weaponId] || 'blaster_rifle', 0.85);
    if (prop) {
      prop.position.y = 0.15;
      g.add(prop);
      return g;
    }
  } else if (rewardType === 'squad') {
    [[-0.36, 0, 0], [0.36, 0, 0], [0, 0.24, -0.2]].forEach(([x, y, z]) => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), MAT.blueHelmet);
      h.position.set(x, y + 0.35, z);
      g.add(h);
    });
    return g;
  } else if (rewardType === 'shield') {
    const prop = clonePropGLB('shield', 0.95);
    if (prop) {
      g.add(prop);
      return g;
    }
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), MAT.cyanGlow);
    sh.position.y = 0.5;
    g.add(sh);
    return g;
  } else {
    const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), MAT.redArmor);
    bomb.position.y = 0.42;
    g.add(bomb);
    return g;
  }

  const fallback = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.4), MAT.gold);
  fallback.position.y = 0.4;
  g.add(fallback);
  return g;
}

// =========================================================================
// 4. HORIZONTAL ROLLING WOODEN BARREL WITH BOUNCING HP BADGE
// =========================================================================
export function createHorizontalBarrelMesh(hp, rewardType, weaponId, label) {
  const root = new THREE.Group();
  const isExplosive = rewardType === 'nuke';

  const radius = isExplosive ? 0.78 : 0.96;
  const length = isExplosive ? 1.55 : 2.15;
  const cylGeo = new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, length, 20, 1, false);
  const posAttr = cylGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.abs(y) / (length * 0.5);
    const bulge = 1 + (1 - t * t) * 0.14;
    posAttr.setX(i, posAttr.getX(i) * bulge);
    posAttr.setZ(i, posAttr.getZ(i) * bulge);
  }
  cylGeo.computeVertexNormals();
  cylGeo.rotateZ(Math.PI / 2);

  const mats = isExplosive
    ? [BARREL_TNT_MAT, BARREL_TNT_CAP_MAT, BARREL_TNT_CAP_MAT]
    : [BARREL_WOOD_MAT, BARREL_CAP_MAT, BARREL_CAP_MAT];

  const barrelMesh = new THREE.Mesh(cylGeo, mats);
  barrelMesh.position.y = radius * 1.02;
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  root.add(barrelMesh);

  const preview = createRewardPreviewMesh(rewardType, weaponId);
  preview.position.y = radius * 2.08 + 0.15;
  root.add(preview);

  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 256;
  hpCanvas.height = 160;
  drawOutlinedBadge(hpCanvas, `${Math.ceil(hp)}`, isExplosive ? 'BOOM!' : label, {
    mainSize: 102,
    subSize: 30,
    mainColor: '#ffffff',
    subColor: isExplosive ? '#fde047' : '#bae6fd',
    strokeWidth: 16
  });
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  hpTex.colorSpace = THREE.SRGBColorSpace;
  const hpSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpTex, depthTest: false }));
  hpSprite.position.set(0, radius * 1.08, radius * 1.15);
  hpSprite.scale.set(2.15, 1.35, 1);
  hpSprite.renderOrder = 5;
  root.add(hpSprite);

  root.userData = {
    barrelMesh, preview, hpCanvas, hpTex, hpSprite,
    label: isExplosive ? 'BOOM!' : label,
    isExplosive, radius
  };
  return root;
}

export function updateBarrelLabel(barrelRoot, hp) {
  const { hpCanvas, hpTex, label, isExplosive } = barrelRoot.userData;
  drawOutlinedBadge(hpCanvas, `${Math.max(0, Math.ceil(hp))}`, label, {
    mainSize: 102, subSize: 30,
    mainColor: '#ffffff',
    subColor: isExplosive ? '#fde047' : '#bae6fd',
    strokeWidth: 16
  });
  hpTex.needsUpdate = true;
}

// =========================================================================
// 5. GLOSSY 3D MULTIPLIER GATE (Supports Trade-Off, Panic, Shield, OD!)
// =========================================================================
export function createGatePanelMesh(width = 4.6) {
  const g = new THREE.Group();
  const h = 2.25;

  const postGeo = new THREE.CylinderGeometry(0.14, 0.16, h + 0.35, 10);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3, metalness: 0.35 });
  const postL = new THREE.Mesh(postGeo, postMat);
  postL.position.set(-width * 0.5, (h + 0.35) * 0.5, 0);
  postL.castShadow = true;
  const postR = new THREE.Mesh(postGeo, postMat);
  postR.position.set(width * 0.5, (h + 0.35) * 0.5, 0);
  postR.castShadow = true;

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, 0.18, 0.22), postMat);
  topBar.position.set(0, h + 0.12, 0);
  topBar.castShadow = true;

  const textCanvas = document.createElement('canvas');
  textCanvas.width = 512;
  textCanvas.height = 256;
  const textTex = new THREE.CanvasTexture(textCanvas);
  textTex.colorSpace = THREE.SRGBColorSpace;

  const panelMat = new THREE.MeshBasicMaterial({
    map: textTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.18, h - 0.12), panelMat);
  panel.position.set(0, h * 0.5 + 0.06, 0);

  g.add(postL, postR, topBar, panel);
  g.userData = { postMat, textCanvas, textTex, panel, width, h };
  return g;
}

export function updateGateVisual(gateGroup, gateData) {
  const { postMat, textCanvas, textTex, panel } = gateGroup.userData;
  const positive = gateData.value > 0;
  const isMul = gateData.kind === 'mul';
  const isShield = gateData.kind === 'shield';
  const isOd = gateData.kind === 'od';
  const isTradeoff = gateData.kind === 'tradeoff';
  const locked = !!gateData.locked;

  let postHex = 0x2596ff;
  let bgFill = 'rgba(30, 152, 255, 0.70)';
  let borderColor = '#7be8ff';

  if (locked) {
    postHex = 0x475569;
    bgFill = positive ? 'rgba(51, 65, 85, 0.62)' : 'rgba(120, 32, 48, 0.66)';
    borderColor = '#94a3b8';
  } else if (isTradeoff) {
    postHex = 0xa855f7;
    bgFill = 'rgba(139, 44, 214, 0.78)';
    borderColor = '#fde047';
  } else if (!positive) {
    postHex = 0xe11d48;
    bgFill = 'rgba(225, 36, 72, 0.76)';
    borderColor = '#fda4af';
  } else if (isMul || isOd) {
    postHex = 0xf59e0b;
    bgFill = 'rgba(245, 168, 22, 0.74)';
    borderColor = '#fde047';
  } else if (isShield) {
    postHex = 0x10b981;
    bgFill = 'rgba(16, 185, 129, 0.72)';
    borderColor = '#6ee7b7';
  }
  postMat.color.setHex(postHex);
  if (panel && panel.material) panel.material.opacity = locked ? 0.76 : 0.92;

  let mainTxt = '';
  let subTxt = '';
  if (gateData.kind === 'add') {
    mainTxt = gateData.value >= 0 ? `+${gateData.value}` : `${gateData.value}`;
    subTxt = locked ? '🔒 SQUAD LOCKED' : (gateData.value < 0 ? 'SHOOT TO FLIP!' : 'SQUAD');
  } else if (gateData.kind === 'mul') {
    mainTxt = `×${gateData.value}`;
    subTxt = locked ? '🔒 LOCKED' : 'MULTIPLY!';
  } else if (gateData.kind === 'rate') {
    mainTxt = `${gateData.value > 0 ? '+' : ''}${gateData.value}%`;
    subTxt = locked ? '🔒 FIRE RATE' : (gateData.value < 0 ? 'FIRE RATE · SHOOT!' : 'FIRE RATE');
  } else if (gateData.kind === 'dmg') {
    mainTxt = `${gateData.value > 0 ? '+' : ''}${gateData.value}%`;
    subTxt = locked ? '🔒 DAMAGE' : (gateData.value < 0 ? 'DAMAGE · SHOOT!' : 'DAMAGE');
  } else if (gateData.kind === 'shield') {
    mainTxt = `+${gateData.value}`;
    subTxt = locked ? '🔒 SHIELDS' : 'SHIELDS';
  } else if (gateData.kind === 'od') {
    mainTxt = `+${gateData.value}%`;
    subTxt = locked ? '🔒 OVERDRIVE' : 'OVERDRIVE';
  } else if (gateData.kind === 'tradeoff') {
    mainTxt = `+${gateData.value}% DMG`;
    subTxt = locked ? `🔒 -${gateData.squadCostPct}% SQUAD` : `-${gateData.squadCostPct}% SQUAD`;
  }

  drawOutlinedBadge(textCanvas, mainTxt, subTxt, {
    bgFill, borderColor, borderWidth: 14,
    mainSize: isTradeoff ? 86 : 118,
    subSize: isTradeoff ? 42 : 36,
    mainColor: locked ? '#cbd5e1' : (isTradeoff ? '#fde047' : '#ffffff'),
    subColor: locked ? '#cbd5e1' : (isTradeoff ? '#fda4af' : (positive ? '#f0fdf4' : '#ffe4e6')),
    strokeWidth: 20
  });
  textTex.needsUpdate = true;
}

// =========================================================================
// 6. GPU-INSTANCED ENEMY SWARMS FROM REAL KENNEY .GLB MODELS!
//    - Raiders  = zombie.glb (warm crimson-tinted horde)
//    - Knights  = knight.glb (armored purple-tinted phalanx)
//    - Chargers = skeleton.glb (blazing orange suicide runners)
// =========================================================================
export function getInstancedEnemyAsset(kind) {
  if (kind === 'raider') {
    const data = extractInstancedMeshData('zombie', 1.32, 0xffb8b8);
    if (data) return data;
  } else if (kind === 'knight') {
    const data = extractInstancedMeshData('knight', 1.48, 0xd8b4fe);
    if (data) return data;
  } else if (kind === 'charger') {
    const data = extractInstancedMeshData('skeleton', 1.28, 0xff9b42);
    if (data) return data;
  }
  // Safe fallback
  return {
    geometry: new THREE.BoxGeometry(0.6, 1.2, 0.6),
    material: new THREE.MeshStandardMaterial({ color: kind === 'knight' ? 0x9333ea : kind === 'charger' ? 0xf97316 : 0xef4444 })
  };
}

// =========================================================================
// 7. GIANT RIGGED ORC/KNIGHT SHIELD BOSS TITAN (Skeletal Animations + Shield + Sword!)
// =========================================================================
export function createBossMesh(stage = 1) {
  const root = new THREE.Group();
  const key = stage % 2 === 1 ? 'orc_boss' : 'knight';
  const rigged = cloneRiggedGLB(key);

  if (rigged) {
    const model = rigged.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 4.5 / Math.max(0.1, size.y);
    model.scale.setScalar(scale);
    root.add(model);

    // Equip real 3D Kenney Shield + Sword onto boss arms!
    const armL = model.getObjectByName('arm-left');
    const shield = clonePropGLB('shield', 0.65);
    if (armL && shield) {
      shield.position.set(0.12, -0.1, 0.22);
      shield.rotation.y = 0.25;
      armL.add(shield);
    }

    const armR = model.getObjectByName('arm-right');
    const sword = clonePropGLB('sword', 0.85);
    if (armR && sword) {
      sword.position.set(-0.08, -0.12, 0.22);
      sword.rotation.x = 0.5;
      armR.add(sword);
    }

    const mixer = new THREE.AnimationMixer(model);
    const walkClip = rigged.animations.find((a) => a.name === 'walk') || rigged.animations.find((a) => a.name === 'sprint');
    const atkClip = rigged.animations.find((a) => a.name === 'attack-melee-right');
    let walkAction = null;
    let atkAction = null;
    if (walkClip) {
      walkAction = mixer.clipAction(walkClip);
      walkAction.play();
    }
    if (atkClip) {
      atkAction = mixer.clipAction(atkClip);
      atkAction.setLoop(THREE.LoopOnce, 1);
    }

    root.userData = { mixer, walkAction, atkAction, isRigged: true };
    return root;
  }

  const fallback = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.0, 1.8), MAT.redArmor);
  fallback.position.y = 2.0;
  root.add(fallback);
  root.userData = { mixer: null, isRigged: false };
  return root;
}

// =========================================================================
// 8. SPIKY SKULL GEAR BARRICADE
// =========================================================================
export function createBarricadeMesh(hp) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: BARRICADE_TEX, roughness: 0.45, metalness: 0.55 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.55, 0.55), mat);
  slab.position.y = 0.78;
  slab.castShadow = true;
  slab.receiveShadow = true;
  g.add(slab);

  const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.35, 10), MAT.chrome);
  gear.rotation.x = Math.PI / 2;
  gear.position.set(-1.75, 0.9, 0.22);
  gear.castShadow = true;
  g.add(gear);

  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 256;
  hpCanvas.height = 140;
  drawOutlinedBadge(hpCanvas, `${Math.ceil(hp)}`, '', { mainSize: 108, strokeWidth: 18 });
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  hpTex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpTex, depthTest: false }));
  sprite.position.set(-1.75, 0.9, 0.58);
  sprite.scale.set(1.75, 1.0, 1);
  sprite.renderOrder = 6;
  g.add(sprite);

  g.userData = { gear, hpCanvas, hpTex };
  return g;
}

export function updateBarricadeLabel(barricade, hp) {
  const { hpCanvas, hpTex } = barricade.userData;
  drawOutlinedBadge(hpCanvas, `${Math.max(0, Math.ceil(hp))}`, '', { mainSize: 108, strokeWidth: 18 });
  hpTex.needsUpdate = true;
}

// =========================================================================
// 9. REAL KENNEY 3D ENVIRONMENT PROPS (Pine Trees, Rocks, Desert Cacti!)
// =========================================================================
export function createPineTreeMesh() {
  const key = Math.random() < 0.55 ? 'pine_tall' : 'pine_default';
  const glb = clonePropGLB(key, 5.2);
  if (glb) return glb;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 7), new THREE.MeshStandardMaterial({ color: 0x2f5a28 }));
  cone.position.y = 2.25;
  return cone;
}

export function createCanyonRockMesh(desert = true) {
  if (desert && Math.random() < 0.28) {
    const cactus = clonePropGLB('cactus', 2.4);
    if (cactus) return cactus;
  }
  const rock = clonePropGLB('rock_large', desert ? 2.2 : 1.7);
  if (rock) {
    if (desert) {
      rock.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.material.color.setHex(0xc2905d);
        }
      });
    }
    return rock;
  }
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), desert ? MAT.mesa : MAT.rock);
  return m;
}

// =========================================================================
// 10. TELEGRAPHED RED DANGER ZONE, SAWBLADE & BOSS LASER
// =========================================================================
export function createDangerZoneMesh(radius = 2.0) {
  const g = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.88, radius, 32),
    new THREE.MeshBasicMaterial({ color: 0xff2b4a, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.06;

  const fillDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.92, 32),
    new THREE.MeshBasicMaterial({ color: 0xff3b5c, side: THREE.DoubleSide, transparent: true, opacity: 0.38 })
  );
  fillDisc.rotation.x = -Math.PI / 2;
  fillDisc.position.y = 0.05;
  fillDisc.scale.setScalar(0.05);

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  shell.position.y = 18;

  g.add(outerRing, fillDisc, shell);
  g.userData = { outerRing, fillDisc, shell, radius };
  return g;
}

export function createSawbladeMesh(radius = 1.25) {
  const g = new THREE.Group();

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.6, 10), MAT.redArmor);
  hub.position.y = 0.35;
  hub.castShadow = true;

  const bladeGroup = new THREE.Group();
  bladeGroup.position.y = 0.45;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.14, 18), MAT.chrome);
  disc.castShadow = true;
  bladeGroup.add(disc);

  const toothGeo = new THREE.ConeGeometry(0.22, 0.44, 4);
  toothGeo.rotateX(Math.PI / 2);
  const teethCount = 12;
  for (let i = 0; i < teethCount; i++) {
    const a = (i / teethCount) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, MAT.redArmor);
    t.position.set(Math.cos(a) * (radius + 0.08), 0, Math.sin(a) * (radius + 0.08));
    t.rotation.y = -a + Math.PI / 2;
    bladeGroup.add(t);
  }

  g.add(hub, bladeGroup);
  g.userData = { bladeGroup, radius };
  return g;
}

export function createBossLaserMesh() {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.68, 36, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff2a4d, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  outer.rotation.x = Math.PI / 2;
  outer.position.set(0, 1.25, 18);

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 36, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 1.25, 18);

  g.add(outer, core);
  g.visible = false;
  return g;
}

// =========================================================================
// 11. BOSS CLOSE-RANGE TELEGRAPHED MELEE CLEAVE ZONE
// =========================================================================
export function createBossCleaveZoneMesh(width = 7.2, depth = 7.4) {
  const g = new THREE.Group();

  // Outer glowing crimson warning border plane
  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  border.rotation.x = -Math.PI / 2;
  border.position.y = 0.07;

  // Expanding inner slam fill showing exact moment of impact!
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.96, depth * 0.96),
    new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
  );
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = 0.08;
  fill.scale.set(1, 0.05, 1);

  // Crisp bright red outline frame
  const edges = new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, depth));
  const frame = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xff94a8 }));
  frame.rotation.x = -Math.PI / 2;
  frame.position.y = 0.09;

  g.add(border, fill, frame);
  g.visible = false;
  g.userData = { fill, width, depth };
  return g;
}
