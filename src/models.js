import * as THREE from 'three';
import { createWoodBarrelTexture, drawOutlinedBadge, createBarricadeTexture, createContainerTexture, createBlastDoorTexture } from './textures.js';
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

const CONTAINER_GOLD_MAT = new THREE.MeshStandardMaterial({ map: createContainerTexture('gold'), roughness: 0.52, metalness: 0.25 });
const CONTAINER_TEAL_MAT = new THREE.MeshStandardMaterial({ map: createContainerTexture('teal'), roughness: 0.48, metalness: 0.25 });
const CONTAINER_RED_MAT = new THREE.MeshStandardMaterial({ map: createContainerTexture('red'), roughness: 0.45, metalness: 0.28 });
const BLAST_DOOR_MAT = new THREE.MeshStandardMaterial({ map: createBlastDoorTexture(), roughness: 0.42, metalness: 0.55 });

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
// 2. COMPANION 3D VEHICLES (Gunship Helicopter + Police Interceptor + Siege Cannon!)
// =========================================================================
export function createHelicopterMesh() {
  const g = new THREE.Group();

  // Chunky stylized blue police gunship fuselage (Top War Images #2 & #3!)
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.82, 1.85), MAT.blueHelmet);
  body.position.set(0, 0.65, 0);
  body.castShadow = true;
  g.add(body);

  // Curved glass cockpit nose pointing downrange (-Z)
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x93e4ff, roughness: 0.15, metalness: 0.35 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), noseMat);
  nose.scale.set(0.92, 0.72, 1.15);
  nose.position.set(0, 0.68, -0.78);
  g.add(nose);

  // White tactical stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.16, 1.25), MAT.chrome);
  stripe.position.set(0, 0.55, 0.15);
  g.add(stripe);

  // Tail boom + tail fin
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 1.65), MAT.bluePants);
  tail.position.set(0, 0.76, 1.55);
  tail.castShadow = true;
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.48), MAT.blueHelmet);
  fin.position.set(0, 1.04, 2.25);
  g.add(tail, fin);

  // Landing skids
  const skidGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.75, 8);
  skidGeo.rotateX(Math.PI / 2);
  const skidL = new THREE.Mesh(skidGeo, MAT.gunMetal);
  skidL.position.set(-0.56, 0.12, -0.05);
  const skidR = new THREE.Mesh(skidGeo, MAT.gunMetal);
  skidR.position.set(0.56, 0.12, -0.05);
  g.add(skidL, skidR);

  // Twin side-mounted autocannons
  const gunGeo = new THREE.CylinderGeometry(0.07, 0.08, 0.95, 8);
  gunGeo.rotateX(Math.PI / 2);
  const gunL = new THREE.Mesh(gunGeo, MAT.gunMetal);
  gunL.position.set(-0.72, 0.48, -0.58);
  const gunR = new THREE.Mesh(gunGeo, MAT.gunMetal);
  gunR.position.set(0.72, 0.48, -0.58);
  g.add(gunL, gunR);

  // Spinning Main Rotor
  const rotorHub = new THREE.Group();
  rotorHub.position.set(0, 1.24, -0.05);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.25, 8), MAT.gunMetal);
  mast.position.y = -0.1;
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.05, 0.22), bladeMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 2.9), bladeMat);
  rotorHub.add(mast, b1, b2);
  g.add(rotorHub);

  // Spinning Tail Rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.16, 1.06, 2.25);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.65, 0.12), bladeMat);
  tailRotor.add(tb);
  g.add(tailRotor);

  g.userData = { rotorHub, tailRotor, isChopper: true };
  return g;
}

export function createVehicleMesh(type = 'dirtbike') {
  if (type === 'chopper') return createHelicopterMesh();
  const g = new THREE.Group();
  if (type === 'cannon') {
    const glb = clonePropGLB('cannon', 1.35);
    if (glb) {
      glb.rotation.y = Math.PI;
      g.add(glb);
      return g;
    }
  } else {
    const glb = clonePropGLB('car_police', 1.25) || clonePropGLB('car_scout', 1.15);
    if (glb) {
      glb.rotation.y = Math.PI;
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
// 3. FLOATING 3D REWARD ICONS ABOVE CONTAINERS & BARRELS
// =========================================================================
export function createRewardPreviewMesh(rewardType, weaponId) {
  const g = new THREE.Group();

  if (rewardType === 'vehicle' && weaponId === 'chopper') {
    const heli = createHelicopterMesh();
    heli.scale.setScalar(0.76);
    heli.rotation.y = Math.PI * 0.35;
    g.add(heli);
    return g;
  } else if (rewardType === 'vehicle') {
    const key = weaponId === 'cannon' ? 'cannon' : 'car_police';
    const prop = clonePropGLB(key, 1.15);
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
    const prop = clonePropGLB(keyMap[weaponId] || 'blaster_rifle', 1.05);
    if (prop) {
      prop.position.y = 0.2;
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
    const prop = clonePropGLB('shield', 1.0);
    if (prop) {
      g.add(prop);
      return g;
    }
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), MAT.cyanGlow);
    sh.position.y = 0.5;
    g.add(sh);
    return g;
  } else if (rewardType === 'od') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), MAT.gold);
    core.position.y = 0.6;
    g.add(core);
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
// 3B. TOP WAR CORRUGATED SHIPPING CONTAINER WITH HOLO-PAD REWARD!
// =========================================================================
export function createShippingContainerMesh(hp, rewardType, weaponId, label) {
  const root = new THREE.Group();
  const w = 3.65;
  const h = 2.05;
  const d = 4.6;

  const mat = rewardType === 'shield' ? CONTAINER_TEAL_MAT : rewardType === 'nuke' ? CONTAINER_RED_MAT : CONTAINER_GOLD_MAT;
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  box.position.y = h * 0.5;
  box.castShadow = true;
  box.receiveShadow = true;
  root.add(box);

  // Glowing cyan/gold holographic pad on top roof of container (Images #2 & #3!)
  const holoCol = rewardType === 'vehicle' ? 0x38e8ff : rewardType === 'od' ? 0xfde047 : 0x67e8f9;
  const padOuter = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.32, 28),
    new THREE.MeshBasicMaterial({ color: holoCol, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  padOuter.rotation.x = -Math.PI / 2;
  padOuter.position.set(0, h + 0.04, 0);
  const padInner = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 28),
    new THREE.MeshBasicMaterial({ color: holoCol, side: THREE.DoubleSide, transparent: true, opacity: 0.25 })
  );
  padInner.rotation.x = -Math.PI / 2;
  padInner.position.set(0, h + 0.03, 0);
  root.add(padOuter, padInner);

  // Floating rotating 3D reward preview hovering above the holo-pad!
  const preview = createRewardPreviewMesh(rewardType, weaponId);
  preview.position.y = h + 0.32;
  root.add(preview);

  // Bold cartoon HP number right on the front face of the shipping container
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 320;
  hpCanvas.height = 180;
  drawOutlinedBadge(hpCanvas, `${Math.ceil(hp)}`, label, {
    mainSize: 112,
    subSize: 34,
    mainColor: '#ffffff',
    subColor: '#fde047',
    strokeWidth: 18
  });
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  hpTex.colorSpace = THREE.SRGBColorSpace;
  const hpSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpTex, depthTest: false }));
  hpSprite.position.set(0, h * 0.52, d * 0.5 + 0.22);
  hpSprite.scale.set(2.9, 1.65, 1);
  hpSprite.renderOrder = 6;
  root.add(hpSprite);

  root.userData = {
    isContainer: true,
    box,
    preview,
    hpCanvas,
    hpTex,
    hpSprite,
    label,
    isExplosive: rewardType === 'nuke',
    radius: w * 0.5,
    halfDepth: d * 0.5,
    basePreviewY: h + 0.32
  };
  return root;
}

// =========================================================================
// 3C. COMPACT DOMINO GATE BARRIER FOR THE CONTINUOUS +1 CONVEYOR LANE!
// =========================================================================
export function createDominoGateMesh(width = 3.85) {
  const g = new THREE.Group();
  const h = 1.68;

  const postGeo = new THREE.CylinderGeometry(0.11, 0.13, h + 0.22, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2596ff, roughness: 0.28, metalness: 0.3 });
  const postL = new THREE.Mesh(postGeo, postMat);
  postL.position.set(-width * 0.5, (h + 0.22) * 0.5, 0);
  postL.castShadow = true;
  const postR = new THREE.Mesh(postGeo, postMat);
  postR.position.set(width * 0.5, (h + 0.22) * 0.5, 0);
  postR.castShadow = true;

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 0.15, 0.20), postMat);
  topBar.position.set(0, h + 0.08, 0);
  topBar.castShadow = true;

  const textCanvas = document.createElement('canvas');
  textCanvas.width = 384;
  textCanvas.height = 192;
  const textTex = new THREE.CanvasTexture(textCanvas);
  textTex.colorSpace = THREE.SRGBColorSpace;

  const panelMat = new THREE.MeshBasicMaterial({
    map: textTex, transparent: true, opacity: 0.90, side: THREE.DoubleSide
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.12, h - 0.08), panelMat);
  panel.position.set(0, h * 0.5 + 0.04, 0);

  g.add(postL, postR, topBar, panel);
  g.userData = { postMat, textCanvas, textTex, panel, width, h };
  return g;
}

export function updateDominoVisual(dominoGroup, d) {
  const { postMat, textCanvas, textTex } = dominoGroup.userData;
  const positive = d.value > 0;
  let postHex = 0x2596ff;
  let bgFill = 'rgba(34, 154, 255, 0.78)';
  let borderColor = '#7be8ff';
  let mainTxt = d.value > 0 ? `+${d.value}` : `${d.value}`;
  let subTxt = '';

  if (!positive) {
    postHex = 0xe11d48;
    bgFill = 'rgba(225, 36, 72, 0.82)';
    borderColor = '#fda4af';
    subTxt = 'DRAIN!';
  } else if (d.jackpot) {
    postHex = 0xfacc15;
    bgFill = 'rgba(250, 204, 21, 0.90)';
    borderColor = '#fef08a';
    if (d.kind === 'chopper') {
      mainTxt = 'GUNSHIP';
      subTxt = 'JACKPOT!';
    } else if (d.kind === 'dmg') {
      mainTxt = `+${d.value}%`;
      subTxt = 'JACKPOT DMG';
    } else {
      mainTxt = `+${d.value}`;
      subTxt = 'JACKPOT!';
    }
  } else if (d.kind === 'od') {
    postHex = 0xf59e0b;
    bgFill = 'rgba(245, 168, 22, 0.82)';
    borderColor = '#fde047';
    mainTxt = `+${d.value}%`;
    subTxt = 'OVERDRIVE';
  } else if (d.kind === 'dmg') {
    postHex = 0x9333ea;
    bgFill = 'rgba(147, 51, 234, 0.80)';
    borderColor = '#e9d5ff';
    mainTxt = `+${d.value}%`;
    subTxt = 'DMG';
  } else if (d.kind === 'shield') {
    postHex = 0x10b981;
    bgFill = 'rgba(16, 185, 129, 0.80)';
    borderColor = '#6ee7b7';
    subTxt = 'SHIELD';
  }

  postMat.color.setHex(postHex);
  drawOutlinedBadge(textCanvas, mainTxt, subTxt, {
    bgFill, borderColor, borderWidth: 12,
    mainSize: subTxt ? 94 : 118,
    subSize: 34,
    mainColor: '#ffffff',
    subColor: positive ? '#fef9c3' : '#ffe4e6',
    strokeWidth: 18
  });
  textTex.needsUpdate = true;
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
  const { hpCanvas, hpTex, label, isExplosive, isContainer } = barrelRoot.userData;
  drawOutlinedBadge(hpCanvas, `${Math.max(0, Math.ceil(hp))}`, label, {
    mainSize: isContainer ? 112 : 102,
    subSize: isContainer ? 34 : 30,
    mainColor: '#ffffff',
    subColor: isContainer ? '#fde047' : (isExplosive ? '#fde047' : '#bae6fd'),
    strokeWidth: isContainer ? 18 : 16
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

// =========================================================================
// 12. HINGED 90° L-SHAPED BLAST-DOOR WING FOR MID-STAGE SIEGE LOCKDOWN!
// =========================================================================
export function createBlastDoorWingMesh(side = 'left', hp = 1, isHeavy = false) {
  const root = new THREE.Group();
  const sign = side === 'left' ? -1 : 1; // Side-lane direction outward from inner hinge
  const h = 2.45;
  const sideW = 4.35; // Spans side lane from inner divider (+/-2.2) to outer curb (+/-6.55)
  const damW = 2.30;  // Swings 90 deg to cover half of the center Enemy River!

  // Heavy Cylindrical Industrial Hinge Pillar right on the inner lane divider
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, h + 0.32, 12),
    MAT.gunMetal
  );
  hinge.position.set(0, (h + 0.32) * 0.5, 0);
  hinge.castShadow = true;
  root.add(hinge);

  // Brass/steel hinge rings
  [0.55, 1.35, 2.15].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 12), MAT.chrome);
    ring.position.y = ry;
    root.add(ring);
  });

  // Rotating L-Bracket Pivot Group!
  // Closed (rotY = 0): frontLeaf blocks side lane; damLeaf hugs inner lane edge (-Z).
  // Swung Open (rotY = -PI/2 left, +PI/2 right): frontLeaf tucks back (-Z), damLeaf seals half of center lane!
  const doorPivot = new THREE.Group();
  root.add(doorPivot);

  // Front Leaf (blocks side lane when closed)
  const frontLeaf = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, 0.46), BLAST_DOOR_MAT);
  frontLeaf.position.set(sign * sideW * 0.5, h * 0.5, 0);
  frontLeaf.castShadow = true;
  frontLeaf.receiveShadow = true;
  doorPivot.add(frontLeaf);

  // Dam Leaf (sits at 90 deg to frontLeaf; becomes the steel dam across center horde when pivoted!)
  const damLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.46, h, damW), BLAST_DOOR_MAT);
  damLeaf.position.set(0, h * 0.5, -damW * 0.5);
  damLeaf.castShadow = true;
  damLeaf.receiveShadow = true;
  doorPivot.add(damLeaf);

  // Bold Cartoon HP Badge on the front leaf (e.g. "1" or "666")
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 320;
  hpCanvas.height = 176;
  drawOutlinedBadge(hpCanvas, `${Math.ceil(hp)}`, isHeavy ? 'JACKPOT' : 'OPEN', {
    mainSize: 118,
    subSize: 32,
    mainColor: '#ffffff',
    subColor: isHeavy ? '#fde047' : '#7be8ff',
    strokeWidth: 18
  });
  const hpTex = new THREE.CanvasTexture(hpCanvas);
  hpTex.colorSpace = THREE.SRGBColorSpace;
  const hpSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpTex, depthTest: false }));
  hpSprite.position.set(sign * sideW * 0.5, h * 0.54, 0.45);
  hpSprite.scale.set(2.9, 1.6, 1);
  hpSprite.renderOrder = 7;
  doorPivot.add(hpSprite);

  // Live Dam Integrity Bar floating over the center wing once slammed shut!
  const damBarGroup = new THREE.Group();
  damBarGroup.position.set(-sign * damW * 0.5, h + 0.55, 0.1);
  const barBg = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 0.30),
    new THREE.MeshBasicMaterial({ color: 0x09111f, side: THREE.DoubleSide })
  );
  const barFillMat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, side: THREE.DoubleSide });
  const barFill = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.20), barFillMat);
  barFill.position.z = 0.02;
  damBarGroup.add(barBg, barFill);
  damBarGroup.visible = false;
  root.add(damBarGroup);

  root.userData = {
    doorPivot,
    frontLeaf,
    damLeaf,
    hpCanvas,
    hpTex,
    hpSprite,
    damBarGroup,
    barFill,
    barFillMat,
    isHeavy,
    side
  };
  return root;
}

export function updateBlastDoorVisual(doorRoot, door) {
  const { hpCanvas, hpTex, hpSprite, damBarGroup, barFill, barFillMat, isHeavy } = doorRoot.userData;
  if (door.state === 'closed') {
    hpSprite.visible = true;
    damBarGroup.visible = false;
    drawOutlinedBadge(hpCanvas, `${Math.max(0, Math.ceil(door.hp))}`, isHeavy ? 'JACKPOT' : 'OPEN', {
      mainSize: 118,
      subSize: 32,
      mainColor: '#ffffff',
      subColor: isHeavy ? '#fde047' : '#7be8ff',
      strokeWidth: 18
    });
    hpTex.needsUpdate = true;
  } else if (door.state === 'damming') {
    hpSprite.visible = false;
    damBarGroup.visible = true;
    const pct = Math.max(0.02, Math.min(1, door.damHp / door.damMaxHp));
    barFill.scale.x = pct;
    barFill.position.x = -(1 - pct) * 0.94;
    barFillMat.color.setHex(pct > 0.5 ? 0x38e8ff : pct > 0.25 ? 0xfacc15 : 0xff3b5c);
  } else {
    hpSprite.visible = false;
    damBarGroup.visible = false;
  }
}
