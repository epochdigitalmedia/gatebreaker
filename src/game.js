import * as THREE from 'three';
import { SoundFX } from './audio.js';
import { loadAllAssets } from './assets.js';
import { CrazyGamesBridge } from './crazygames.js';
import {
  createRoadTexture,
  createTerrainTexture,
  createGlowRingTexture,
  drawOutlinedBadge
} from './textures.js';
import {
  createPlayerSoldierMesh,
  createVehicleMesh,
  createHorizontalBarrelMesh,
  createShippingContainerMesh,
  createDominoGateMesh,
  updateDominoVisual,
  updateBarrelLabel,
  createGatePanelMesh,
  updateGateVisual,
  getInstancedEnemyAsset,
  createBossMesh,
  createBarricadeMesh,
  updateBarricadeLabel,
  createPineTreeMesh,
  createCanyonRockMesh,
  createDangerZoneMesh,
  createSawbladeMesh,
  createBossLaserMesh,
  createBossCleaveZoneMesh,
  createBlastDoorWingMesh,
  updateBlastDoorVisual
} from './models.js';

// =========================================================================
// PLATFORM PROFILE & 3-LANE BRIDGE CONSTANTS (Top War Siege Layout!)
// =========================================================================
const IS_MOBILE = document.documentElement.dataset.platform === 'mobile';
const ROAD_W = 13.5;
const HALF_ROAD = ROAD_W * 0.5;
const LANE_X = [-4.4, 0, 4.4]; // Left, Center, Right dedicated functional lanes
const Z_PLAYER = 6.2;
const Z_SPAWN = -88;
const MAX_STRAFE_SPEED = IS_MOBILE ? 15.0 : 13.8;
const MAX_VISIBLE_SOLDIERS = IS_MOBILE ? 26 : 42;
const MAX_RAIDERS = IS_MOBILE ? 200 : 280;
const MAX_KNIGHTS = IS_MOBILE ? 130 : 180;
const MAX_CHARGERS = IS_MOBILE ? 60 : 80;
const MAX_BULLETS = IS_MOBILE ? 240 : 340;
const MAX_PARTICLES = IS_MOBILE ? 180 : 360;

// Stage-rotating lane assignments so every stage flips the tactical geometry!
const STAGE_LANE_LAYOUTS = [
  { loot: 0, horde: 1, domino: 2, hint: 'CRATES  |  HORDE  |  +1 GATES' },
  { domino: 0, loot: 1, horde: 2, hint: '+1 GATES  |  CRATES  |  HORDE' },
  { horde: 0, domino: 1, loot: 2, hint: 'HORDE  |  +1 GATES  |  CRATES' },
  { loot: 0, horde: 1, domino: 2, hint: 'CRATES  |  HORDE  |  +1 GATES' }
];

const DIFFICULTIES = {
  arcade: {
    id: 'arcade',
    name: 'ARCADE',
    badge: 'ARCADE',
    color: '#38e8ff',
    scoreMult: 1.0,
    enemyHpMult: 1.0,
    bossHpMult: 1.0,
    collisionLossPct: 0.20,
    vehicleFuel: 35,
    doubleRedChance: 0,
    slidingGateChance: 0,
    tradeoffGateChance: 0,
    knightArmor: 0,
    telegraphHazards: true,
    sawblades: false,
    chargers: false,
    greedBarrels: false,
    bossPhase2: false
  },
  veteran: {
    id: 'veteran',
    name: 'VETERAN',
    badge: 'VETERAN · 1.5×',
    color: '#fde047',
    scoreMult: 1.5,
    enemyHpMult: 1.32,
    bossHpMult: 1.35,
    collisionLossPct: 0.22,
    vehicleFuel: 25,
    doubleRedChance: 0.30,
    slidingGateChance: 0,
    tradeoffGateChance: 0,
    knightArmor: 0.50,
    telegraphHazards: true,
    sawblades: false,
    chargers: false,
    greedBarrels: false,
    bossPhase2: true
  },
  nightmare: {
    id: 'nightmare',
    name: 'NIGHTMARE',
    badge: 'NIGHTMARE · 2×',
    color: '#ff3b5c',
    scoreMult: 2.0,
    enemyHpMult: 1.65,
    bossHpMult: 1.70,
    collisionLossPct: 0.35,
    vehicleFuel: 18,
    doubleRedChance: 0.45,
    slidingGateChance: 0.44,
    tradeoffGateChance: 0.28,
    knightArmor: 0.55,
    telegraphHazards: true,
    sawblades: true,
    chargers: true,
    greedBarrels: true,
    bossPhase2: true
  }
};

const WEAPONS = {
  rifle:   { id: 'rifle',   name: 'PULSE RIFLE',    color: 0xd8f8ff, dmg: 11, cooldown: 0.19, pellets: 1, spread: 0.04, speed: 78, range: 35, pierce: 0, splash: 0,   len: 2.3, rad: 0.10 },
  shotgun: { id: 'shotgun', name: 'RIOT SHOTGUN',   color: 0xffd180, dmg: 9,  cooldown: 0.38, pellets: 5, spread: 0.24, speed: 72, range: 26, pierce: 0, splash: 0,   len: 1.7, rad: 0.11 },
  minigun: { id: 'minigun', name: 'VULCAN MINIGUN', color: 0xfff3a8, dmg: 8,  cooldown: 0.085,pellets: 1, spread: 0.08, speed: 88, range: 34, pierce: 0, splash: 0,   len: 2.4, rad: 0.09 },
  plasma:  { id: 'plasma',  name: 'TWIN PLASMA',    color: 0xc2f5ff, dmg: 17, cooldown: 0.21, pellets: 2, spread: 0.10, speed: 84, range: 39, pierce: 1, splash: 1.2, len: 2.6, rad: 0.12 },
  laser:   { id: 'laser',   name: 'RAIL LANCE',     color: 0xfbcfe8, dmg: 26, cooldown: 0.30, pellets: 1, spread: 0.01, speed: 120,range: 49, pierce: 5, splash: 0,   len: 3.8, rad: 0.13 },
  rocket:  { id: 'rocket',  name: 'HYDRA ROCKETS',  color: 0xff8a65, dmg: 36, cooldown: 0.50, pellets: 1, spread: 0.05, speed: 62, range: 44, pierce: 0, splash: 2.9, len: 2.0, rad: 0.20 }
};

const WEAPON_KEYS = ['shotgun', 'minigun', 'plasma', 'laser', 'rocket'];

const STAGE_THEMES = [
  {
    name: 'DESERT CANYON HIGHWAY',
    road: 'asphalt',
    terrain: 'desert',
    fogColor: 0xd9be9b,
    skyColor: 0xd9be9b,
    sunColor: 0xfff4dc,
    railColor: 0x7b828e,
    propType: 'desert',
    bossName: 'CRIMSON WARLORD'
  },
  {
    name: 'PINE VALLEY CAUSEWAY',
    road: 'sandroad',
    terrain: 'forest',
    fogColor: 0xc9dcb8,
    skyColor: 0xc9dcb8,
    sunColor: 0xfff8e6,
    railColor: 0x728096,
    propType: 'pine',
    bossName: 'IRON SHIELD COLOSSUS'
  },
  {
    name: 'CITADEL SEA BRIDGE',
    road: 'stone',
    terrain: 'water',
    fogColor: 0xb7d4e6,
    skyColor: 0xb7d4e6,
    sunColor: 0xffffff,
    railColor: 0x9aa4b0,
    propType: 'water',
    bossName: 'DREAD PHALANX TITAN'
  },
  {
    name: 'OBSIDIAN CITADEL RUN',
    road: 'asphalt',
    terrain: 'basalt',
    fogColor: 0x755956,
    skyColor: 0x755956,
    sunColor: 0xffd7b0,
    railColor: 0x52525b,
    propType: 'desert',
    bossName: 'INFERNO OVERLORD'
  }
];

const PERKS = [
  { id: 'reinforce', icon: '🪖', title: 'Drop Pod Squad',       desc: '+14 soldiers immediately & +10% weapon damage.',           apply: (g) => { g.addSquad(14); g.damageMult *= 1.1; } },
  { id: 'overclock', icon: '⚡', title: 'Rapid Fire Receivers',  desc: '+24% fire rate across every soldier and vehicle.',          apply: (g) => { g.fireRateMult *= 1.24; } },
  { id: 'piercing',  icon: '🔥', title: 'Tungsten Penetrators',  desc: '+28% bullet damage and +1 pierce on all rounds.',          apply: (g) => { g.damageMult *= 1.28; g.bonusPierce += 1; } },
  { id: 'chopper',   icon: '🚁', title: 'Police Gunship',        desc: 'Deploy a hovering Blue Gunship Helicopter raining twin fire.', apply: (g) => { g.addVehicle('chopper'); } },
  { id: 'cannon',    icon: '💥', title: 'Twin Siege Cannon',     desc: 'Deploy a wheeled siege cannon firing heavy splash shells.', apply: (g) => { g.addVehicle('cannon'); } },
  { id: 'aegis',     icon: '🛡️', title: 'Aegis Shield Matrix',   desc: '+6 squad shields (block deaths) & +35% Overdrive gain.',   apply: (g) => { g.shields += 6; g.odGainMult *= 1.35; } },
  { id: 'hacker',    icon: '💎', title: 'Gate Breacher Rounds',  desc: 'Boost domino gates & flip red drains 65% faster.',         apply: (g) => { g.gatePowerMult *= 1.65; } }
];

const ARMORY_STORAGE_KEY = 'gatebreaker_3d_armory_v1';
const ARMORY_UPGRADES = [
  { id: 'squad',  icon: '🪖', name: 'Start Squad', maxLv: 10, baseCost: 50,  mult: 1.55, stat: (lv) => `+${lv} troops` },
  { id: 'dmg',    icon: '🔥', name: 'Firepower',   maxLv: 10, baseCost: 65,  mult: 1.60, stat: (lv) => `+${lv * 8}% DMG` },
  { id: 'shield', icon: '🛡️', name: 'Start Shield',maxLv: 5,  baseCost: 110, mult: 1.75, stat: (lv) => `+${lv} shields` },
  { id: 'od',     icon: '⚡', name: 'Overdrive',   maxLv: 10, baseCost: 60,  mult: 1.55, stat: (lv) => `+${lv * 12}% charge` }
];
const DIFF_SUMMARIES = {
  arcade: 'Slow mortar telegraphs, armored red drain barriers, 35s fuel & 1-phase bosses.',
  veteran: 'Armored knights, 25s Gunship fuel & 2-phase melee/laser bosses.',
  nightmare: 'Lateral sawblades, skeleton chargers, guarded crates, 18s fuel & brutal hits.'
};
function loadArmory() {
  const def = { coins: 0, levels: { squad: 0, dmg: 0, shield: 0, od: 0 } };
  try {
    const raw = localStorage.getItem(ARMORY_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        coins: Math.max(0, Math.floor(Number(p.coins) || 0)),
        levels: { ...def.levels, ...(p.levels || {}) }
      };
    }
  } catch (_) {}
  return def;
}
function saveArmory(a) {
  try { localStorage.setItem(ARMORY_STORAGE_KEY, JSON.stringify(a)); } catch (_) {}
}
function armoryCost(u, lv) {
  return Math.round(u.baseCost * Math.pow(u.mult, lv) / 5) * 5;
}

const STORAGE_KEY = 'gatebreaker_3d_best_v2';
function defaultTierBest() {
  return { score: 0, stage: 1, squad: 5 };
}
function loadBest() {
  const base = { arcade: defaultTierBest(), veteran: defaultTierBest(), nightmare: defaultTierBest() };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        arcade: { ...defaultTierBest(), ...(parsed.arcade || {}) },
        veteran: { ...defaultTierBest(), ...(parsed.veteran || {}) },
        nightmare: { ...defaultTierBest(), ...(parsed.nightmare || {}) }
      };
    }
    // Migrate v1 best into arcade if present
    const v1 = localStorage.getItem('gatebreaker_3d_best_v1');
    if (v1) {
      base.arcade = { ...defaultTierBest(), ...JSON.parse(v1) };
    }
  } catch (_) {}
  return base;
}
function saveBest(b) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(b)); } catch (_) {}
}

function buildFormationOffsets(n) {
  const out = [{ x: 0, z: 0 }];
  let ring = 1;
  while (out.length < n) {
    const count = ring * 6;
    for (let i = 0; i < count && out.length < n; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.25;
      const r = ring * 0.56;
      out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r * 0.78 });
    }
    ring++;
  }
  return out;
}

// =========================================================================
// MAIN 3D GAME ENGINE
// =========================================================================
class Gatebreaker3D {
  constructor() {
    this.sfx = new SoundFX();
    this.cg = new CrazyGamesBridge();
    this.bestStats = loadBest();
    this.armory = loadArmory();
    this.difficultyId = 'veteran';
    this.assetsReady = false;
    this.revivedThisRun = false;
    this._adPausedMutePrev = false;
    this.hitStop = 0;
    this.runCoins = 0;
    this.newRecordShown = false;

    this.mode = 'loading'; // loading | title | playing | paused | perk | gameover | ad
    this.inputMode = IS_MOBILE ? 'drag' : 'follow';
    this.keys = { left: false, right: false };
    this.pointerDown = false;
    this.pointerWorldX = 0;
    this.usingKeyboard = false;
    this.touchAnchorX = 0;
    this.touchStartPlayerX = 0;

    this.initThree();
    this.initWorld();
    this.bindEvents();
    this.syncBestUI();

    this.lastTs = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);

    this.bootAssets();
  }

  async bootAssets() {
    const startBtn = document.getElementById('btnStart');
    const loadWrap = document.getElementById('loadWrap');
    const loadFill = document.getElementById('loadFill');
    const loadText = document.getElementById('loadText');
    if (startBtn) startBtn.disabled = true;

    await this.cg.init((shouldMute) => {
      this.sfx.muted = shouldMute;
      const btn = document.getElementById('btnMute');
      if (btn) btn.textContent = IS_MOBILE ? (this.sfx.muted ? '🔇' : '🔊') : (this.sfx.muted ? 'SFX: Off' : 'SFX: On');
    });
    this.cg.loadingStart();

    await loadAllAssets((pct) => {
      const p = Math.round(pct * 100);
      if (loadFill) loadFill.style.width = `${p}%`;
      if (loadText) loadText.textContent = `Loading 3D models… ${p}%`;
    });

    this.initPools();
    this.assetsReady = true;
    this.mode = 'title';
    this.resetState();
    this.cg.loadingStop();
    this.refreshBanners();
    if (loadWrap) loadWrap.style.display = 'none';
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.textContent = 'PLAY NOW';
    }
    this.renderArmoryUI();
  }

  refreshBanners() {
    if (IS_MOBILE) this.cg.requestBanners(['ad-mobile-top']);
    else this.cg.requestBanners(['ad-left-rail', 'ad-right-rail']);
  }

  _pauseForAd() {
    this._adPausedMutePrev = this.sfx.muted;
    this.sfx.muted = true;
    this._modeBeforeAd = this.mode;
    this.mode = 'ad';
  }

  _resumeAfterAd() {
    this.sfx.muted = this._adPausedMutePrev;
    const btn = document.getElementById('btnMute');
    if (btn) btn.textContent = IS_MOBILE ? (this.sfx.muted ? '🔇' : '🔊') : (this.sfx.muted ? 'SFX: Off' : 'SFX: On');
  }

  initThree() {
    this.canvas = document.getElementById('gameCanvas');
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !IS_MOBILE,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd9be9b);
    this.scene.fog = new THREE.Fog(0xd9be9b, 62, 118);

    // Responsive Desktop (16:9) vs Mobile Portrait (9:19) 3/4 overhead camera for 3-lane bridge!
    this.camera = new THREE.PerspectiveCamera(IS_MOBILE ? 57 : 47, window.innerWidth / window.innerHeight, 0.5, 160);
    if (IS_MOBILE) {
      this.camera.position.set(0, 23.0, 29.8);
      this.camera.lookAt(0, 0.2, -9.2);
    } else {
      this.camera.position.set(0, 18.4, 25.4);
      this.camera.lookAt(0, 0.4, -7.8);
    }

    // Bright Daylight Rig
    this.hemiLight = new THREE.HemisphereLight(0xf2f8ff, 0x997954, 1.12);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4dc, 1.85);
    this.sunLight.position.set(18, 30, 16);
    this.sunLight.castShadow = true;
    const smSize = IS_MOBILE ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(smSize, smSize);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 115;
    this.sunLight.shadow.camera.left = -26;
    this.sunLight.shadow.camera.right = 26;
    this.sunLight.shadow.camera.top = 52;
    this.sunLight.shadow.camera.bottom = -22;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  initWorld() {
    this.roadTextures = {
      asphalt: createRoadTexture('asphalt'),
      sandroad: createRoadTexture('sandroad'),
      stone: createRoadTexture('stone')
    };
    this.terrainTextures = {
      desert: createTerrainTexture('desert'),
      forest: createTerrainTexture('forest'),
      water: createTerrainTexture('water'),
      basalt: createTerrainTexture('basalt')
    };

    // Bridge Deck
    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTextures.asphalt,
      roughness: 0.86,
      metalness: 0.04
    });
    this.roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 136), this.roadMat);
    this.roadMesh.rotation.x = -Math.PI / 2;
    this.roadMesh.position.set(0, 0, -44);
    this.roadMesh.receiveShadow = true;
    this.scene.add(this.roadMesh);

    // Bridge Concrete Side Walls / Guardrails (Image #1 stone pillars!)
    this.railMat = new THREE.MeshStandardMaterial({ color: 0x7c838f, roughness: 0.78 });
    const railGeo = new THREE.BoxGeometry(0.55, 0.72, 136);
    this.railL = new THREE.Mesh(railGeo, this.railMat);
    this.railL.position.set(-HALF_ROAD - 0.28, 0.36, -44);
    this.railL.castShadow = true;
    this.railL.receiveShadow = true;
    this.railR = new THREE.Mesh(railGeo, this.railMat);
    this.railR.position.set(HALF_ROAD + 0.28, 0.36, -44);
    this.railR.castShadow = true;
    this.railR.receiveShadow = true;
    this.scene.add(this.railL, this.railR);

    // Repeating stone guardrail posts (scrolling seamlessly)
    this.railPosts = [];
    const postGeo = new THREE.BoxGeometry(0.86, 1.05, 0.86);
    for (let i = 0; i < 16; i++) {
      const z = 18 - i * 8;
      const pL = new THREE.Mesh(postGeo, this.railMat);
      pL.position.set(-HALF_ROAD - 0.28, 0.52, z);
      pL.castShadow = true;
      pL.receiveShadow = true;
      const pR = new THREE.Mesh(postGeo, this.railMat);
      pR.position.set(HALF_ROAD + 0.28, 0.52, z);
      pR.castShadow = true;
      pR.receiveShadow = true;
      this.scene.add(pL, pR);
      this.railPosts.push(pL, pR);
    }

    // Flanking Terrain below the bridge (desert / pine valley / turquoise sea)
    this.terrainMat = new THREE.MeshStandardMaterial({
      map: this.terrainTextures.desert,
      roughness: 0.94,
      metalness: 0.02
    });
    this.terrainMesh = new THREE.Mesh(new THREE.PlaneGeometry(140, 160), this.terrainMat);
    this.terrainMesh.rotation.x = -Math.PI / 2;
    this.terrainMesh.position.set(0, -1.65, -44);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);

    // Scenery props container (desert boulders / pine forest trees)
    this.sceneryGroup = new THREE.Group();
    this.scene.add(this.sceneryGroup);
    this.sceneryProps = [];

    // Dynamic entities group (gates, barrels, barricades, bosses)
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
  }

  rebuildScenery(propType) {
    while (this.sceneryGroup.children.length > 0) {
      this.sceneryGroup.remove(this.sceneryGroup.children[0]);
    }
    this.sceneryProps = [];
    if (propType === 'water') return; // clean open ocean for Citadel Sea Bridge!

    const count = propType === 'pine' ? (IS_MOBILE ? 28 : 44) : (IS_MOBILE ? 18 : 26);
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const mesh = propType === 'pine'
        ? (Math.random() < 0.78 ? createPineTreeMesh() : createCanyonRockMesh(false))
        : createCanyonRockMesh(true);
      const x = side * (HALF_ROAD + (propType === 'pine' ? 3.2 : 5.2) + Math.random() * 14);
      const z = 20 - Math.random() * 124;
      const scale = propType === 'pine' ? (0.85 + Math.random() * 0.65) : (0.85 + Math.random() * 1.15);
      mesh.scale.multiplyScalar(scale);
      mesh.position.set(x, -1.6, z);
      this.sceneryGroup.add(mesh);
      this.sceneryProps.push(mesh);
    }
  }

  initPools() {
    // 1. Player Squad pool (rigged Kenney .glb soldiers with skeletal Sprint animation!)
    this.squadGroup = new THREE.Group();
    this.scene.add(this.squadGroup);
    this.soldierPool = [];
    this.soldierOffsets = buildFormationOffsets(MAX_VISIBLE_SOLDIERS);
    for (let i = 0; i < MAX_VISIBLE_SOLDIERS; i++) {
      const m = createPlayerSoldierMesh(i * 0.13);
      m.visible = false;
      this.squadGroup.add(m);
      this.soldierPool.push(m);
    }

    // Companion vehicles group (Dirtbikes + Twin Cannons)
    this.vehicleGroup = new THREE.Group();
    this.scene.add(this.vehicleGroup);

    // Floating squad count badge above formation
    this.squadBadgeCanvas = document.createElement('canvas');
    this.squadBadgeCanvas.width = 256;
    this.squadBadgeCanvas.height = 128;
    this.squadBadgeTex = new THREE.CanvasTexture(this.squadBadgeCanvas);
    this.squadBadgeTex.colorSpace = THREE.SRGBColorSpace;
    this.squadBadge = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.squadBadgeTex, depthTest: false }));
    this.squadBadge.scale.set(2.3, 1.15, 1);
    this.squadBadge.renderOrder = 10;
    this.scene.add(this.squadBadge);

    // Shield aura ring around squad
    this.shieldRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.7, 32),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    this.shieldRing.rotation.x = -Math.PI / 2;
    this.shieldRing.position.y = 0.08;
    this.shieldRing.visible = false;
    this.scene.add(this.shieldRing);

    // 2. GPU-Instanced Enemy Swarms from REAL Kenney .glb character models!
    const raiderAsset = getInstancedEnemyAsset('raider');
    this.raiderInst = new THREE.InstancedMesh(raiderAsset.geometry, raiderAsset.material, MAX_RAIDERS);
    this.raiderInst.castShadow = true;
    this.raiderInst.receiveShadow = true;
    this.raiderInst.count = 0;
    this.raiderInst.frustumCulled = false;
    this.scene.add(this.raiderInst);

    const knightAsset = getInstancedEnemyAsset('knight');
    this.knightInst = new THREE.InstancedMesh(knightAsset.geometry, knightAsset.material, MAX_KNIGHTS);
    this.knightInst.castShadow = true;
    this.knightInst.receiveShadow = true;
    this.knightInst.count = 0;
    this.knightInst.frustumCulled = false;
    this.scene.add(this.knightInst);

    const chargerAsset = getInstancedEnemyAsset('charger');
    this.chargerInst = new THREE.InstancedMesh(chargerAsset.geometry, chargerAsset.material, MAX_CHARGERS);
    this.chargerInst.castShadow = true;
    this.chargerInst.receiveShadow = true;
    this.chargerInst.count = 0;
    this.chargerInst.frustumCulled = false;
    this.scene.add(this.chargerInst);

    // Boss Phase 2 Sweeping Laser + Close-Range Telegraphed Melee Cleave Zone
    this.bossLaser = createBossLaserMesh();
    this.scene.add(this.bossLaser);

    this.bossCleaveZone = createBossCleaveZoneMesh(ROAD_W * 0.56, 7.6);
    this.scene.add(this.bossCleaveZone);

    // 3. GPU-Instanced Glowing Bolts (Image #1 & #2 crisp plasma/tracer bolts!)
    const boltGeo = new THREE.CylinderGeometry(0.11, 0.03, 1.85, 6);
    boltGeo.rotateX(Math.PI / 2);
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.bulletInst = new THREE.InstancedMesh(boltGeo, boltMat, MAX_BULLETS);
    this.bulletInst.count = 0;
    this.bulletInst.frustumCulled = false;
    this.scene.add(this.bulletInst);

    // 4. GPU-Instanced 3D Particles (Wood splinters, Gold bursts, Sparks!)
    const partGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const partMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    this.particleInst = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    this.particleInst.count = 0;
    this.particleInst.frustumCulled = false;
    this.scene.add(this.particleInst);

    // Impact ring texture (Image #1 barrel hit ring!)
    this.glowRingTex = createGlowRingTexture();

    // Reusable dummy matrix/color for fast instancing
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
  }

  applyStageTheme(stageNum) {
    const theme = STAGE_THEMES[(stageNum - 1) % STAGE_THEMES.length];
    this.roadMat.map = this.roadTextures[theme.road];
    this.roadMat.needsUpdate = true;
    this.terrainMat.map = this.terrainTextures[theme.terrain];
    this.terrainMat.needsUpdate = true;
    this.railMat.color.setHex(theme.railColor);
    this.scene.background.setHex(theme.skyColor);
    this.scene.fog.color.setHex(theme.fogColor);
    this.sunLight.color.setHex(theme.sunColor);
    this.rebuildScenery(theme.propType);
  }

  // =========================================================================
  // STATE RESET & START
  // =========================================================================
  get diff() {
    return DIFFICULTIES[this.difficultyId] || DIFFICULTIES.veteran;
  }

  setDifficulty(id) {
    if (!DIFFICULTIES[id]) return;
    this.difficultyId = id;
    document.querySelectorAll('.diff-card').forEach((el) => {
      el.classList.toggle('selected', el.dataset.diff === id);
    });
    const sumEl = document.getElementById('diffSummary');
    if (sumEl && DIFF_SUMMARIES[id]) sumEl.textContent = DIFF_SUMMARIES[id];
    this.syncBestUI();
    this.updateHUD();
  }

  earnCoins(amount, wx = null, wz = null, showFloater = false) {
    const add = Math.max(1, Math.round(amount * this.diff.scoreMult));
    this.runCoins += add;
    this.armory.coins += add;
    if (showFloater && wx !== null && wz !== null) {
      this.sfx.playCoin();
      this.addFloater(wx, 2.7, wz, `+${add} 🪙`, '#fde047');
    }
  }

  buyArmoryUpgrade(id) {
    const u = ARMORY_UPGRADES.find((x) => x.id === id);
    if (!u) return;
    const lv = this.armory.levels[id] || 0;
    if (lv >= u.maxLv) return;
    const cost = armoryCost(u, lv);
    if (this.armory.coins < cost) return;
    this.sfx.init();
    this.armory.coins -= cost;
    this.armory.levels[id] = lv + 1;
    saveArmory(this.armory);
    this.sfx.playUpgrade();
    this.renderArmoryUI();
    // Reflect starting squad immediately on title preview!
    if (this.mode === 'title') {
      this.squad = 5 + (this.armory.levels.squad || 0);
      this.shields = this.armory.levels.shield || 0;
      this.updateSquadBadge();
      this.updateHUD();
    }
  }

  renderArmoryUI() {
    document.querySelectorAll('[data-coin-bal]').forEach((el) => {
      el.textContent = this.armory.coins.toLocaleString();
    });
    document.querySelectorAll('[data-armory-grid]').forEach((grid) => {
      grid.innerHTML = '';
      ARMORY_UPGRADES.forEach((u) => {
        const lv = this.armory.levels[u.id] || 0;
        const maxed = lv >= u.maxLv;
        const cost = armoryCost(u, lv);
        const canBuy = !maxed && this.armory.coins >= cost;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `armory-card${maxed ? ' maxed' : canBuy ? ' can-buy' : ''}`;
        btn.disabled = !canBuy;
        btn.innerHTML = `<div class="armory-ico">${u.icon}</div><div class="armory-name">${u.name}</div><div class="armory-lv">LV ${lv} · ${u.stat(lv)}</div><div class="armory-cost">${maxed ? 'MAX' : `🪙 ${cost}`}</div>`;
        btn.onclick = () => this.buyArmoryUpgrade(u.id);
        grid.appendChild(btn);
      });
    });
  }

  get laneLayout() {
    return STAGE_LANE_LAYOUTS[(this.stage - 1) % STAGE_LANE_LAYOUTS.length];
  }

  clearWorldEntities() {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    while (this.vehicleGroup.children.length > 0) {
      this.vehicleGroup.remove(this.vehicleGroup.children[0]);
    }
    this.gatePairs = [];
    this.dominoGates = [];
    this.barrels = [];
    this.barricades = [];
    this.dangerZones = [];
    this.sawblades = [];
    this.enemies = [];
    this.boss = null;
    this.siege = null;
    if (this.bossLaser) this.bossLaser.visible = false;
    if (this.bossCleaveZone) this.bossCleaveZone.visible = false;
    this.bullets = [];
    this.enemyShots = [];
    this.particles = [];
    this.impactRings = [];
    this.floaters = [];
    this.vehicles = [];
  }

  resetState() {
    this.clearWorldEntities();
    this.time = 0;
    this.stage = 1;
    this.stageProgress = 0;
    this.baseSpeed = 14.5;
    this.bossSpawned = false;
    this.bossActive = false;
    this.stageClearDelay = 0;

    this.playerX = 0;
    this.playerVx = 0;
    const arm = this.armory.levels || {};
    this.squad = 5 + (arm.squad || 0);
    this.peakSquad = this.squad;
    this.shields = arm.shield || 0;
    this.weapon = { ...WEAPONS.rifle };
    this.weaponLevel = 1;
    this.fireTimer = 0;
    this.fireRateMult = 1.0;
    this.damageMult = 1.0 + (arm.dmg || 0) * 0.08;
    this.bonusPierce = 0;
    this.gatePowerMult = 1.0;
    this.odGainMult = 1.0 + (arm.od || 0) * 0.12;

    this.overdrive = 0; // Starts at 0% — earn slowly or prioritize Overdrive gates!
    this.overdriveActive = 0;
    this.score = 0;
    this.runCoins = 0;
    this.newRecordShown = false;
    this.hitStop = 0;
    this.kills = 0;
    this.shake = 0;

    this.directorTimer = 0.8;
    this.hazardTimer = 4.2;
    this.hordeTimer = 0.35;
    this.containerTimer = 1.6;
    this.dominoCounter = 0;
    this.dominoDrainLeft = 0;
    this.leakedCounter = 0;
    this.breachCooldown = 0;
    this.breachStreak = 0;
    this.waveStep = 0;
    this.lastSiegeStage = 0;
    this.siegeTriggered = false;
    this.stageHasSiege = Math.random() < 0.50; // Occasional mid-stage mini-arena (~50% per eligible stage, never back-to-back!)

    this.applyStageTheme(1);
    this.updateSquadBadge();
    this.syncBestUI();
    this.updateHUD();
  }

  seedStage3Lanes() {
    // Pre-populate the continuous Domino Conveyor, first Shipping Containers, and opening Enemy River!
    this.dominoCounter = 0;
    this.dominoDrainLeft = 0;
    for (let z = -20; z >= -86; z -= 5.0) {
      this.spawnDominoGate(z);
    }
    this.spawnShippingContainer(-24, 'starter_weapon');
    this.spawnShippingContainer(-46, 'starter_chopper');
    this.spawnShippingContainer(-68, null);
    for (let z = -26; z >= -74; z -= 6.5) {
      this.spawnEnemyRiverRow(z);
    }
  }

  start() {
    if (!this.assetsReady) return;
    this.sfx.init();
    this.resetState();
    this.revivedThisRun = false;
    this.mode = 'playing';
    this.hideAllOverlays();
    this.showBanner(`STAGE 1 · ${this.laneLayout.hint}`, this.diff.color, 2.2);
    this.seedStage3Lanes();
    this.directorTimer = 4.5;
    this.sfx.startMusic();
    this.cg.gameplayStart();
    this.refreshBanners();
  }

  addVehicle(type) {
    const fuel = this.diff.vehicleFuel;
    if (this.vehicles.length >= 3) {
      for (const v of this.vehicles) {
        if (Number.isFinite(fuel)) { v.fuel = fuel; v.maxFuel = fuel; }
      }
      this.damageMult *= 1.15;
      this.addFloater(this.playerX, 2.5, Z_PLAYER, Number.isFinite(fuel) ? 'VEHICLES REFUELED +15% DMG!' : `${type.toUpperCase()} UPGRADED!`, '#fde047');
      return;
    }
    const mesh = createVehicleMesh(type);
    this.vehicleGroup.add(mesh);
    this.vehicles.push({
      type,
      mesh,
      fireTimer: 0,
      fuel,
      maxFuel: fuel,
      slot: this.vehicles.length
    });
    const fuelTxt = Number.isFinite(fuel) ? ` (${fuel}s)` : '';
    const vName = type === 'chopper' ? 'GUNSHIP CHOPPER' : type === 'cannon' ? 'SIEGE CANNON' : 'INTERCEPTOR';
    this.addFloater(this.playerX, 2.8, Z_PLAYER, vName + fuelTxt, '#38e8ff');
    this.sfx.playPowerup();
  }

  // =========================================================================
  // 3-LANE TOP WAR SIEGE SPAWNERS
  // =========================================================================
  spawnDominoGate(z = -88) {
    const x = LANE_X[this.laneLayout.domino];
    this.dominoCounter++;

    // Frequent Armored Red Drain Stretches on ALL difficulties (stops AFK lane camping!)
    if (this.dominoDrainLeft <= 0 && this.dominoCounter >= 6 && this.dominoCounter % 9 === 0) {
      this.dominoDrainLeft = this.diff.id === 'nightmare' ? 5 : this.diff.id === 'veteran' ? 4 : 3;
    }

    let kind = 'add';
    let value = 1;
    let maxValue = 2;
    let unupgradable = false;
    if (this.dominoDrainLeft > 0) {
      this.dominoDrainLeft--;
      kind = 'add';
      value = this.diff.id === 'nightmare' ? -6 : this.diff.id === 'veteran' ? -4 : -3;
      maxValue = value;
      unupgradable = true; // Armored red drain barriers can't be lazily shot away — strafe out!
    } else if (this.dominoCounter % 11 === 0) {
      kind = 'od';
      value = 18;
      maxValue = 30;
    } else if (this.dominoCounter % 7 === 0) {
      kind = Math.random() < 0.65 ? 'dmg' : 'shield';
      value = kind === 'dmg' ? 8 : 1;
      maxValue = kind === 'dmg' ? 16 : 2;
    } else {
      kind = 'add';
      value = 1;
      maxValue = this.squad >= 80 ? 1 : 2;
    }

    const squadDps = this.squad * this.weapon.dmg * this.weapon.pellets * (1 / this.weapon.cooldown) * this.damageMult * this.fireRateMult;
    const stepHp = Math.max(48, squadDps * 0.9);
    const mesh = createDominoGateMesh(3.85);
    mesh.position.set(x, 0, z);
    const d = { x, z, width: 3.85, kind, value, maxValue, unupgradable, hpAccum: 0, stepHp, bounce: 0, resolved: false, mesh };
    updateDominoVisual(mesh, d);
    this.worldGroup.add(mesh);
    this.dominoGates.push(d);
  }

  spawnShippingContainer(z = -86, preset = null) {
    const x = LANE_X[this.laneLayout.loot];
    const squadDps = this.squad * this.weapon.dmg * this.weapon.pellets * (1 / this.weapon.cooldown) * this.damageMult * this.fireRateMult;
    const vehDps = this.vehicles.reduce((s, v) => s + 115 * this.damageMult * this.fireRateMult, 0);
    const totalDps = Math.max(45, squadDps + vehDps);

    let rewardType = 'weapon';
    let weaponId = WEAPON_KEYS[Math.floor(Math.random() * WEAPON_KEYS.length)];
    let label = WEAPONS[weaponId].name.split(' ')[1] || WEAPONS[weaponId].name;
    let hp = Math.round(Math.max(28, Math.min(1350, totalDps * (0.62 + Math.random() * 0.44))));

    if (preset === 'starter_weapon') {
      rewardType = 'weapon';
      weaponId = 'minigun';
      label = 'MINIGUN';
      hp = 26;
    } else if (preset === 'starter_chopper') {
      rewardType = 'vehicle';
      weaponId = 'chopper';
      label = 'GUNSHIP';
      hp = Math.round(Math.max(55, Math.min(220, totalDps * 0.68)));
    } else {
      const r = Math.random();
      if (r < 0.24) {
        rewardType = 'vehicle';
        weaponId = 'chopper';
        label = 'GUNSHIP';
        hp = Math.round(Math.min(1450, hp * 1.28));
      } else if (r < 0.42) {
        rewardType = 'vehicle';
        weaponId = Math.random() < 0.5 ? 'cannon' : 'dirtbike';
        label = weaponId === 'cannon' ? 'CANNON' : 'INTERCEPTOR';
        hp = Math.round(Math.min(1300, hp * 1.15));
      } else if (r < 0.72) {
        rewardType = 'weapon';
        label = WEAPONS[weaponId].name.split(' ')[1];
      } else if (r < 0.88) {
        rewardType = 'od';
        weaponId = null;
        label = '+35% OD';
        hp = Math.round(hp * 0.85);
      } else {
        rewardType = 'shield';
        weaponId = null;
        label = '+3 SHIELD';
        hp = Math.round(hp * 0.9);
      }
    }

    const mesh = createShippingContainerMesh(hp, rewardType, weaponId, label);
    mesh.position.set(x, 0, z);
    this.worldGroup.add(mesh);

    this.barrels.push({
      x, z, hp, maxHp: hp,
      radius: 1.82, halfDepth: 2.3, isContainer: true,
      rewardType, weaponId, label, mesh, bounce: 0, dead: false
    });

    // Nightmare Greed Crate: drop armored shield knights right in front of top containers!
    if (!preset && this.diff.greedBarrels && (rewardType === 'vehicle' || weaponId === 'rocket' || weaponId === 'laser')) {
      for (let k = -1; k <= 1; k++) {
        const kHp = 40 * (1 + (this.stage - 1) * 0.6) * this.diff.enemyHpMult;
        this.enemies.push({
          kind: 'knight', x: x + k * 0.95, z: z + 3.2, hp: kHp, maxHp: kHp,
          speed: 3.4, radius: 0.45, dmg: 2, hitFlash: 0, animOff: Math.random() * 6, dead: false
        });
      }
    }
  }

  spawnEnemyRiverRow(z = -84) {
    const laneX = LANE_X[this.laneLayout.horde];
    const diff = this.diff;
    const stageScale = (1 + (this.stage - 1) * 0.65) * diff.enemyHpMult;
    const squadFactor = diff.id === 'arcade'
      ? (1 + Math.min(1.6, this.squad * 0.012))
      : (1 + Math.min(3.8, this.squad * 0.022));

    const isKnightRow = Math.random() < (diff.id === 'arcade' ? 0.18 : 0.34);
    const cols = 4;
    const rows = 2;
    const unitHp = (isKnightRow ? 34 : 18) * stageScale * squadFactor;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (this.enemies.length >= MAX_RAIDERS + MAX_KNIGHTS - 6) break;
        const xOff = (c - (cols - 1) * 0.5) * 0.96 + (Math.random() - 0.5) * 0.16;
        const x = laneX + xOff;
        this.enemies.push({
          kind: isKnightRow ? 'knight' : 'raider',
          x,
          z: z - r * 1.05 + (Math.random() - 0.5) * 0.22,
          hp: unitHp,
          maxHp: unitHp,
          speed: isKnightRow ? 3.0 : 4.8 + Math.random() * 0.8,
          radius: 0.45,
          dmg: isKnightRow ? 2 : 1,
          hitFlash: 0,
          animOff: Math.random() * Math.PI * 2,
          dead: false
        });
      }
    }
  }

  // =========================================================================
  // OCCASIONAL MID-STAGE BLAST-DOOR SIEGE MINI-ARENA ("PICK YOUR LANE")
  // =========================================================================
  spawnSiegeDomino(side, z, isHeavy, queueIndex = 0) {
    const x = side === 'left' ? LANE_X[0] : LANE_X[2];
    let kind = 'add';
    let value = 1;
    let maxValue = 1;
    let jackpot = false;
    const unupgradable = true; // Siege lane cards have crisp fixed rewards — no infinite inflation!

    if (isHeavy) {
      jackpot = true;
      // Only 2-3 spaced cards reach you during a siege; capped, earned rewards (never +34 spam!)
      if (queueIndex === 0) {
        kind = 'add';
        value = Math.min(8, 4 + this.stage);
      } else if (queueIndex === 1) {
        kind = 'dmg';
        value = 12;
      } else if (queueIndex === 2) {
        kind = 'chopper'; // Strictly ONE Gunship Chopper per siege!
        value = 1;
      } else if (queueIndex % 2 === 1) {
        kind = 'shield';
        value = 2;
      } else {
        kind = 'add';
        value = Math.min(7, 3 + this.stage);
      }
      maxValue = value;
    } else {
      // Cheap lane: modest +1 drip with periodic armored Red Drain hazards so you can't sit AFK!
      if (queueIndex >= 4 && queueIndex % 5 === 4) {
        kind = 'add';
        value = this.diff.id === 'arcade' ? -2 : -3;
      } else {
        kind = 'add';
        value = 1;
      }
      maxValue = value;
    }

    const mesh = createDominoGateMesh(3.85);
    mesh.position.set(x, 0, z);
    const d = {
      x, z, width: 3.85, kind, value, maxValue, jackpot, unupgradable,
      siegeSide: side, queueOffset: Math.max(2.6, (this.siege ? this.siege.z : -14.5) - z),
      hpAccum: 0, stepHp: 99999, bounce: 0, resolved: false, mesh
    };
    updateDominoVisual(mesh, d);
    this.worldGroup.add(mesh);
    this.dominoGates.push(d);
  }

  spawnSiegeCenterHordeRow(z = -56) {
    const diff = this.diff;
    const stageScale = (1 + (this.stage - 1) * 0.65) * diff.enemyHpMult;
    const squadFactor = diff.id === 'arcade'
      ? (1 + Math.min(1.5, this.squad * 0.011))
      : (1 + Math.min(3.5, this.squad * 0.02));
    const isKnightRow = Math.random() < (diff.id === 'arcade' ? 0.16 : 0.30);
    const cols = 4;
    const rows = 2;
    const unitHp = (isKnightRow ? 32 : 16) * stageScale * squadFactor;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (this.enemies.length >= MAX_RAIDERS + MAX_KNIGHTS - 6) break;
        const x = (c - (cols - 1) * 0.5) * 0.94 + (Math.random() - 0.5) * 0.14;
        this.enemies.push({
          kind: isKnightRow ? 'knight' : 'raider',
          x,
          z: z - r * 1.05 + (Math.random() - 0.5) * 0.2,
          hp: unitHp,
          maxHp: unitHp,
          speed: isKnightRow ? 3.4 : 5.2 + Math.random() * 0.7,
          radius: 0.45,
          dmg: isKnightRow ? 2 : 1,
          hitFlash: 0,
          animOff: Math.random() * Math.PI * 2,
          fromSiege: true,
          burstBoost: 1.0,
          dead: false
        });
      }
    }
  }

  startBlastDoorSiege() {
    if (this.siege || this.bossActive) return;
    this.siegeTriggered = true;
    this.lastSiegeStage = this.stage;

    // Clear far-ahead highway props so the Blast-Door Mini-Arena rolls in cleanly!
    for (let i = this.dominoGates.length - 1; i >= 0; i--) {
      if (this.dominoGates[i].z < -10) {
        this.worldGroup.remove(this.dominoGates[i].mesh);
        this.dominoGates.splice(i, 1);
      }
    }
    for (let i = this.barrels.length - 1; i >= 0; i--) {
      if (this.barrels[i].z < -10) {
        this.worldGroup.remove(this.barrels[i].mesh);
        this.barrels.splice(i, 1);
      }
    }
    for (let i = this.barricades.length - 1; i >= 0; i--) {
      if (this.barricades[i].z < -10) {
        this.worldGroup.remove(this.barricades[i].mesh);
        this.barricades.splice(i, 1);
      }
    }

    const cheapSide = Math.random() < 0.5 ? 'left' : 'right';
    const heavySide = cheapSide === 'left' ? 'right' : 'left';
    const squadDps = this.squad * this.weapon.dmg * this.weapon.pellets * (1 / this.weapon.cooldown) * this.damageMult * this.fireRateMult;
    const vehDps = this.vehicles.reduce((s, v) => s + 110 * this.damageMult * this.fireRateMult, 0);
    const totalDps = Math.max(55, squadDps + vehDps);

    const cheapHp = Math.max(1, Math.min(25, Math.round(1 + (this.stage - 1) * 5)));
    const heavyHp = Math.round(Math.max(160, Math.min(666, totalDps * 1.9)));
    const damMaxHp = Math.round((440 + this.stage * 150) * (this.diff.id === 'nightmare' ? 0.85 : 1.0));

    const startZ = -48;
    const leftIsHeavy = cheapSide !== 'left';
    const rightIsHeavy = cheapSide !== 'right';
    const leftHp = leftIsHeavy ? heavyHp : cheapHp;
    const rightHp = rightIsHeavy ? heavyHp : cheapHp;

    const leftMesh = createBlastDoorWingMesh('left', leftHp, leftIsHeavy);
    leftMesh.position.set(-2.2, 0, startZ);
    const rightMesh = createBlastDoorWingMesh('right', rightHp, rightIsHeavy);
    rightMesh.position.set(2.2, 0, startZ);
    this.worldGroup.add(leftMesh, rightMesh);

    this.siege = {
      phase: 'entering',
      z: startZ,
      targetZ: -14.5,
      timer: 14.0,
      maxTimer: 14.0,
      cheapSide,
      heavySide,
      hordeTimer: 0.3,
      tntTimer: 3.6,
      cheapSpawnIdx: 0,
      heavySpawnIdx: 0,
      left: {
        side: 'left', hingeX: -2.2, laneX: LANE_X[0], isHeavy: leftIsHeavy,
        hp: leftHp, maxHp: leftHp, state: 'closed',
        swing: 0, targetSwing: 0, damHp: damMaxHp, damMaxHp, bounce: 0, mesh: leftMesh
      },
      right: {
        side: 'right', hingeX: 2.2, laneX: LANE_X[2], isHeavy: rightIsHeavy,
        hp: rightHp, maxHp: rightHp, state: 'closed',
        swing: 0, targetSwing: 0, damHp: damMaxHp, damMaxHp, bounce: 0, mesh: rightMesh
      }
    };

    // Pre-stack modest +1 Blue Dominoes behind cheap door & spaced Gold Jackpot cards behind heavy door!
    for (let k = 0; k < 6; k++) {
      this.spawnSiegeDomino(cheapSide, startZ - 2.8 - k * 4.8, false, this.siege.cheapSpawnIdx++);
    }
    for (let k = 0; k < 4; k++) {
      this.spawnSiegeDomino(heavySide, startZ - 3.6 - k * 9.2, true, this.siege.heavySpawnIdx++);
    }
    // Thick crimson Enemy River marching straight down the center between the two doors!
    for (let z = startZ - 2.5; z >= startZ - 32; z -= 3.2) {
      this.spawnSiegeCenterHordeRow(z);
    }

    document.getElementById('bossName').textContent = 'BLAST-DOOR SIEGE · PICK YOUR LANE';
    document.getElementById('bossBar').classList.add('active');
    this.showBanner('BLAST-DOOR SIEGE · PICK YOUR LANE!', '#fde047', 2.2);
    this.sfx.playWarning();
  }

  endBlastDoorSiege() {
    if (!this.siege) return;
    const s = this.siege;

    // Shatter/retract remaining steel blast doors with big spark burst!
    [s.left, s.right].forEach((door) => {
      if (door.state !== 'broken') {
        this.worldGroup.remove(door.mesh);
        this.spawnParticles(door.hingeX, 1.4, s.z, 0xfacc15, 22, 1.6);
        this.spawnImpactRing(door.hingeX, 1.3, s.z, 0xff5a36, 4.2);
      }
    });

    // Clear unopened queued gates behind any door that stayed closed
    for (let i = this.dominoGates.length - 1; i >= 0; i--) {
      const d = this.dominoGates[i];
      if (d.siegeSide) {
        const door = s[d.siegeSide];
        if (door.state === 'closed' || d.z < s.z - 1.5) {
          this.worldGroup.remove(d.mesh);
          this.dominoGates.splice(i, 1);
        } else {
          d.siegeSide = null; // Already released gates finish scrolling naturally
        }
      }
    }

    // BURST LOOSE! Trapped enemies behind the dam surge forward in a thrilling rush!
    let released = 0;
    for (const e of this.enemies) {
      if (!e.dead && Math.abs(e.x) < 2.6 && e.z < s.z + 1.0) {
        e.burstBoost = 1.65;
        released++;
      }
    }

    const bonus = Math.round(1200 * this.stage * this.diff.scoreMult);
    this.score += bonus;
    this.earnCoins(45, 0, s.z, true);
    saveArmory(this.armory);
    this.sfx.playExplosion(true);
    this.shake = 0.85;
    document.getElementById('bossBar').classList.remove('active');
    this.showBanner(released > 6 ? `DAM OPEN · HORDE BURST LOOSE! +${bonus}` : `SIEGE CLEARED! +${bonus}`, '#4ade80', 1.9);

    this.siege = null;
    this.containerTimer = 1.4;
    this.hordeTimer = 1.2;
  }

  // =========================================================================
  // ENTITY SPAWNERS (3-TIER DIFFICULTY AWARE!)
  // =========================================================================
  spawnGatePair(z = Z_SPAWN, friendly = false) {
    const diff = this.diff;
    // Compute TRUE total DPS (including pellets + companion vehicles) so gates never auto-max instantly!
    const squadDps = this.squad * this.weapon.dmg * this.weapon.pellets * (1 / this.weapon.cooldown) * this.damageMult * this.fireRateMult;
    const vehDps = this.vehicles.reduce((sum, v) => sum + (v.type === 'cannon' ? 115 : 122) * this.damageMult * this.fireRateMult * (1 + this.stage * 0.35), 0);
    const trueDps = Math.max(55, squadDps + vehDps);

    const pool = this.squad >= 220
      ? ['dmg', 'rate', 'shield', 'od', 'add']
      : ['add', 'mul', 'rate', 'dmg', 'shield', 'od'];

    const pickWeighted = (excludeKind = null) => {
      const candidates = pool.filter((k) => k !== excludeKind);
      const weights = candidates.map((k) => {
        if (k === 'add') return this.squad < 40 ? 2.4 : this.squad < 150 ? 1.5 : 0.7;
        if (k === 'mul') return this.squad < 160 ? 1.4 : 0.5;
        if (k === 'dmg' || k === 'rate') return 1.5;
        return 1.0;
      });
      const sum = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * sum;
      for (let i = 0; i < candidates.length; i++) {
        r -= weights[i];
        if (r <= 0) return candidates[i];
      }
      return candidates[candidates.length - 1];
    };

    let leftKind = pickWeighted(null);
    let rightKind = pickWeighted(leftKind);

    // Double-Red "Panic" Pair (Veteran & Nightmare) — BOTH start negative, flip one in time!
    const isDoubleRed = !friendly && Math.random() < diff.doubleRedChance;
    if (isDoubleRed) {
      const flippable = ['add', 'rate', 'dmg'];
      leftKind = flippable[Math.floor(Math.random() * flippable.length)];
      const others = flippable.filter((k) => k !== leftKind);
      rightKind = others[Math.floor(Math.random() * others.length)];
    } else if (!friendly && Math.random() < diff.tradeoffGateChance) {
      // Nightmare Glass-Cannon Trade-off Gate (+65% DMG / -30% SQUAD)
      if (Math.random() < 0.5) leftKind = 'tradeoff';
      else rightKind = 'tradeoff';
    }

    const redSide = friendly ? 'left' : (Math.random() < 0.75 ? (Math.random() < 0.5 ? 'left' : 'right') : null);
    const isSliding = !friendly && Math.random() < diff.slidingGateChance;
    const gateW = isSliding ? (HALF_ROAD - 1.15) : (HALF_ROAD - 0.35);

    const makeGate = (side, kind) => {
      const baseX = side === 'left' ? -HALF_ROAD * 0.5 : HALF_ROAD * 0.5;
      const startRed = (isDoubleRed || side === redSide) && (kind === 'add' || kind === 'rate' || kind === 'dmg');
      let value = 0;
      let maxValue = 0;
      let squadCostPct = 0;
      // Calibrated for ~3.5s active shooting window (z >= -52): focused fire climbs meaningfully without hitting max every time!
      let stepHp = trueDps * 0.25;

      if (kind === 'add') {
        value = startRed
          ? -(6 + Math.floor(Math.random() * (10 + this.stage * 4)))
          : (5 + Math.floor(Math.random() * (7 + this.stage * 2)));
        maxValue = 30 + this.stage * 10;
        stepHp = trueDps * 0.25;
      } else if (kind === 'mul') {
        value = 2;
        maxValue = 4;
        // Requires ~2.9s of focused fire just to bump ×2 -> ×3; ×4 only reachable with Overdrive or Gate Breacher!
        stepHp = trueDps * 2.9;
      } else if (kind === 'rate') {
        value = startRed ? -20 : (10 + Math.floor(Math.random() * 2) * 5);
        maxValue = 45;
        stepHp = trueDps * 0.68;
      } else if (kind === 'dmg') {
        value = startRed ? -20 : (15 + Math.floor(Math.random() * 2) * 5);
        maxValue = 60;
        stepHp = trueDps * 0.68;
      } else if (kind === 'shield') {
        value = 2;
        maxValue = 6;
        stepHp = trueDps * 1.2;
      } else if (kind === 'od') {
        value = 25;
        maxValue = 80;
        stepHp = trueDps * 0.65;
      } else if (kind === 'tradeoff') {
        value = 65;
        maxValue = 95;
        squadCostPct = 30;
        stepHp = trueDps * 1.15;
      }

      const mesh = createGatePanelMesh(gateW);
      mesh.position.set(baseX, 0, z);
      const gateData = {
        side, baseX, x: baseX, width: gateW, kind, value, maxValue, squadCostPct,
        hpAccum: 0, stepHp: Math.max(20, stepHp), ticks: 0, locked: false, bounce: 0, mesh
      };
      updateGateVisual(mesh, gateData);
      this.worldGroup.add(mesh);
      return gateData;
    };

    const left = makeGate('left', leftKind);
    const right = makeGate('right', rightKind);
    this.gatePairs.push({
      z,
      left,
      right,
      resolved: false,
      committedSide: null,
      sliding: isSliding,
      slidePhase: Math.random() * Math.PI * 2,
      slideSpeed: 2.0 + Math.random() * 0.8,
      slideAmp: 1.05
    });
  }

  spawnBarrelRow(z = Z_SPAWN, showcaseDirtbike = false) {
    const dpsEst = Math.max(30, this.squad * this.weapon.dmg * (1 / this.weapon.cooldown) * 0.45 * this.damageMult);
    const baseHp = Math.round(Math.min(2200, Math.max(38, dpsEst * 0.62 * (0.85 + Math.random() * 0.35))));
    const lanes = showcaseDirtbike ? [-2.55, 2.55] : (Math.random() < 0.65 ? [-2.6, 2.6] : [Math.random() < 0.5 ? -2.4 : 2.4]);

    lanes.forEach((lx, idx) => {
      let rewardType = 'weapon';
      let weaponId = WEAPON_KEYS[Math.floor(Math.random() * WEAPON_KEYS.length)];
      let label = WEAPONS[weaponId].name.split(' ')[1] || WEAPONS[weaponId].name;
      let hp = baseHp;

      if (showcaseDirtbike && idx === 0) {
        rewardType = 'vehicle';
        weaponId = 'dirtbike';
        label = 'DIRTBIKE';
        hp = 42;
      } else if (showcaseDirtbike && idx === 1) {
        rewardType = 'squad';
        weaponId = null;
        label = '+8 SQUAD';
        hp = 55;
      } else {
        const roll = Math.random();
        if (roll < 0.28) {
          rewardType = 'vehicle';
          weaponId = Math.random() < 0.55 ? 'dirtbike' : 'cannon';
          label = weaponId === 'dirtbike' ? 'DIRTBIKE' : 'TWIN CANNON';
          hp = Math.round(baseHp * 1.15);
        } else if (roll < 0.62) {
          rewardType = 'weapon';
          label = WEAPONS[weaponId].name.split(' ')[1];
        } else if (roll < 0.82) {
          rewardType = 'squad';
          label = `+${7 + this.stage * 3} SQUAD`;
          hp = Math.round(baseHp * 0.85);
        } else {
          rewardType = 'shield';
          label = '+2 SHIELD';
          hp = Math.round(baseHp * 0.8);
        }
      }

      const mesh = createHorizontalBarrelMesh(hp, rewardType, weaponId, label);
      mesh.position.set(lx, 0, z - idx * 3.5);
      this.worldGroup.add(mesh);

      this.barrels.push({
        x: lx,
        z: z - idx * 3.5,
        hp,
        maxHp: hp,
        radius: 1.2,
        rewardType,
        weaponId,
        label,
        mesh,
        bounce: 0,
        dead: false
      });

      // Nightmare Greed Barrel: guard top vehicle/weapon barrels with armored knights in front!
      if (!showcaseDirtbike && this.diff.greedBarrels && idx === 0 && (rewardType === 'vehicle' || rewardType === 'weapon')) {
        for (let k = -1; k <= 1; k++) {
          const kx = Math.max(-HALF_ROAD + 0.8, Math.min(HALF_ROAD - 0.8, lx + k * 0.95));
          const kHp = 38 * (1 + (this.stage - 1) * 0.65) * this.diff.enemyHpMult;
          this.enemies.push({
            kind: 'knight', x: kx, z: z + 2.8, hp: kHp, maxHp: kHp,
            speed: 3.4, radius: 0.45, dmg: 2, hitFlash: 0, animOff: Math.random() * 6, dead: false
          });
        }
      }
    });
  }

  // Tight military block or organic swarm (Image #1 & Image #2!)
  spawnEnemyFormation(zStart = Z_SPAWN, kind = 'auto', forcedCount = 0) {
    const diff = this.diff;
    const stageScale = (1 + (this.stage - 1) * 0.65) * diff.enemyHpMult;
    const isKnightBlock = kind === 'knight' || (kind === 'auto' && Math.random() < 0.45);
    const cols = isKnightBlock ? (6 + Math.min(4, this.stage)) : (4 + Math.min(4, this.stage));
    const rows = forcedCount ? Math.ceil(forcedCount / cols) : (isKnightBlock ? 6 + Math.min(5, this.stage * 2) : 4 + this.stage);
    const laneCenter = Math.random() < 0.45 ? (Math.random() < 0.5 ? -2.2 : 2.2) : 0;
    const spacingX = isKnightBlock ? 0.82 : 1.05;
    const spacingZ = isKnightBlock ? 0.92 : 1.15;

    // Tighter squad-aware HP scaling on Veteran & Nightmare
    const squadFactor = diff.id === 'arcade'
      ? (1 + Math.min(1.5, this.squad * 0.012))
      : (1 + Math.min(3.5, this.squad * 0.022));
    const unitHp = (isKnightBlock ? 34 : 18) * stageScale * squadFactor;

    let spawned = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (forcedCount && spawned >= forcedCount) break;
        if (this.enemies.length >= MAX_RAIDERS + MAX_KNIGHTS - 4) break;
        const xOff = (c - (cols - 1) * 0.5) * spacingX + (isKnightBlock ? 0 : (Math.random() - 0.5) * 0.35);
        const x = Math.max(-HALF_ROAD + 0.7, Math.min(HALF_ROAD - 0.7, laneCenter + xOff));
        const z = zStart - r * spacingZ + (isKnightBlock ? 0 : (Math.random() - 0.5) * 0.45);
        this.enemies.push({
          kind: isKnightBlock ? 'knight' : 'raider',
          x,
          z,
          hp: unitHp,
          maxHp: unitHp,
          speed: isKnightBlock ? 3.2 : 5.2 + Math.random() * 1.4,
          radius: 0.45,
          dmg: isKnightBlock ? 2 : 1,
          hitFlash: 0,
          animOff: Math.random() * Math.PI * 2,
          dead: false
        });
        spawned++;
      }
    }

    // Drop a red explosive TNT drum right in front of the formation (chain reaction fun!)
    if (Math.random() < 0.58) {
      const tx = Math.max(-3.6, Math.min(3.6, laneCenter + (Math.random() - 0.5) * 2.0));
      const tz = zStart + 2.8;
      const hp = Math.round(30 * stageScale);
      const mesh = createHorizontalBarrelMesh(hp, 'nuke', null, 'BOOM!');
      mesh.position.set(tx, 0, tz);
      this.worldGroup.add(mesh);
      this.barrels.push({ x: tx, z: tz, hp, maxHp: hp, radius: 1.0, rewardType: 'nuke', weaponId: null, label: 'BOOM!', mesh, bounce: 0, dead: false });
    }
  }

  spawnBarricade(z = Z_SPAWN) {
    const side = Math.random() < 0.5 ? -2.65 : 2.65;
    const hp = Math.round(99 * (1 + (this.stage - 1) * 0.85) * this.diff.enemyHpMult);
    const mesh = createBarricadeMesh(hp);
    mesh.position.set(side, 0, z);
    this.worldGroup.add(mesh);
    this.barricades.push({ x: side, z, width: 3.8, hp, maxHp: hp, mesh, dead: false });
  }

  spawnDangerZone(targetX = null, targetZ = Z_PLAYER, delay = 1.2, radius = 2.05) {
    const x = targetX !== null
      ? Math.max(-HALF_ROAD + 1.4, Math.min(HALF_ROAD - 1.4, targetX))
      : Math.max(-HALF_ROAD + 1.4, Math.min(HALF_ROAD - 1.4, this.playerX + (Math.random() - 0.5) * 1.4));
    const mesh = createDangerZoneMesh(radius);
    mesh.position.set(x, 0, targetZ);
    this.worldGroup.add(mesh);
    this.dangerZones.push({ x, z: targetZ, radius, timer: delay, maxTimer: delay, mesh });
    this.sfx.playWarning();
  }

  spawnSawblade(z = Z_SPAWN) {
    const startX = (Math.random() - 0.5) * 5.0;
    const mesh = createSawbladeMesh(1.25);
    mesh.position.set(startX, 0, z);
    this.worldGroup.add(mesh);
    this.sawblades.push({
      x: startX,
      z,
      vx: (Math.random() < 0.5 ? -1 : 1) * (5.2 + this.stage * 0.6),
      radius: 1.35,
      hitCooldown: 0,
      mesh
    });
  }

  spawnChargerPack(z = Z_SPAWN) {
    const count = 4 + Math.min(6, this.stage * 2);
    const stageScale = (1 + (this.stage - 1) * 0.6) * this.diff.enemyHpMult;
    const hp = 24 * stageScale * (1 + Math.min(2.2, this.squad * 0.016));
    for (let i = 0; i < count; i++) {
      if (this.enemies.length >= MAX_RAIDERS + MAX_KNIGHTS + MAX_CHARGERS - 4) break;
      const x = (Math.random() - 0.5) * (ROAD_W - 2.0);
      this.enemies.push({
        kind: 'charger',
        x,
        z: z - i * 1.6,
        hp,
        maxHp: hp,
        speed: 14.5 + Math.random() * 2.5,
        radius: 0.48,
        dmg: Math.max(3, Math.ceil(this.squad * 0.08)),
        hitFlash: 0,
        animOff: Math.random() * Math.PI * 2,
        dead: false
      });
    }
    this.addFloater(0, 2.8, -28, 'CHARGERS INCOMING!', '#f97316');
  }

  spawnBoss() {
    this.bossSpawned = true;
    this.bossActive = true;
    for (let i = this.gatePairs.length - 1; i >= 0; i--) {
      if (this.gatePairs[i].z < -18) {
        this.worldGroup.remove(this.gatePairs[i].left.mesh, this.gatePairs[i].right.mesh);
        this.gatePairs.splice(i, 1);
      }
    }

    const theme = STAGE_THEMES[(this.stage - 1) % STAGE_THEMES.length];
    const dpsEst = Math.max(70, (this.squad + this.vehicles.length * 6) * this.weapon.dmg * (1 / this.weapon.cooldown) * this.damageMult);
    const bossHp = Math.round(Math.max(1600 * this.stage, dpsEst * 7.8) * this.diff.bossHpMult);

    const hordeX = LANE_X[this.laneLayout.horde];
    const mesh = createBossMesh(this.stage);
    mesh.position.set(hordeX, 0, -70);
    this.worldGroup.add(mesh);

    this.boss = {
      name: theme.bossName,
      x: hordeX,
      z: -58,
      vx: 2.6 + this.stage * 0.35,
      marchSpeed: 2.8 + this.stage * 0.32,
      fireSuppress: 0,      // Sustained gunfire slows the boss's march!
      stunTimer: 0,         // TNT / Overdrive stuns & knocks the boss back!
      vulnerableTimer: 0,   // Dodging melee cleave exposes boss for 1.5x damage!
      cleaveState: 'march', // march | windup | recover
      cleaveTimer: 0,
      cleaveX: hordeX,
      tntTimer: 4.5,
      hp: bossHp,
      maxHp: bossHp,
      radius: 2.2,
      attackTimer: 2.4,
      phase2: false,
      laserState: 'idle',
      laserTimer: 3.5,
      laserX: hordeX,
      laserDir: 1,
      laserHitCd: 0,
      hitFlash: 0,
      mesh
    };

    // Escort purple knight river behind the Boss!
    for (let z = -64; z >= -76; z -= 4.2) {
      this.spawnEnemyRiverRow(z);
    }

    document.getElementById('bossName').textContent = theme.bossName;
    document.getElementById('bossBar').classList.add('active');
    this.showBanner(`BOSS · ${theme.bossName}`, '#ff3b5c', 2.0);
    this.sfx.playExplosion(true);
  }

  // =========================================================================
  // COMBAT, EFFECTS & PROGRESSION
  // =========================================================================
  addSquad(delta) {
    const prev = this.squad;
    this.squad = Math.max(0, Math.min(500, Math.round(this.squad + delta)));
    if (this.squad > this.peakSquad) this.peakSquad = this.squad;
    this.updateSquadBadge();
    if (delta > 0) {
      this.addFloater(this.playerX, 2.3, Z_PLAYER, `+${Math.round(delta)} SQUAD`, '#38e8ff');
    } else if (delta < 0 && prev > 0) {
      this.addFloater(this.playerX, 2.3, Z_PLAYER, `${Math.round(delta)}`, '#ff4769');
    }
    if (this.squad <= 0) this.triggerGameOver();
  }

  updateSquadBadge() {
    drawOutlinedBadge(this.squadBadgeCanvas, `${this.squad}`, '', {
      mainSize: 94,
      mainColor: this.overdriveActive > 0 ? '#fde047' : '#ffffff',
      strokeWidth: 16
    });
    this.squadBadgeTex.needsUpdate = true;
  }

  hurtSquad(amount = 1, wx = this.playerX) {
    if (this.overdriveActive > 0) return;
    if (this.shields > 0) {
      this.shields--;
      this.spawnParticles(wx, 1.0, Z_PLAYER, 0x38e8ff, 12, 1.2);
      this.addFloater(wx, 2.4, Z_PLAYER, 'SHIELD!', '#38e8ff');
      this.sfx.playHit();
      return;
    }
    this.sfx.playSquadLoss();
    this.shake = Math.max(this.shake, 0.55);
    this.spawnParticles(wx, 0.9, Z_PLAYER, 0xff3b5c, 10, 1.1);
    this.addSquad(-amount);
  }

  equipWeapon(weaponId) {
    if (this.weapon.id === weaponId) {
      this.weaponLevel++;
      this.damageMult *= 1.14;
      this.addFloater(this.playerX, 2.8, Z_PLAYER, `${this.weapon.name} LV ${this.weaponLevel}!`, '#fde047');
    } else {
      this.weapon = { ...WEAPONS[weaponId] };
      this.weaponLevel = Math.max(1, this.weaponLevel);
      this.addFloater(this.playerX, 2.8, Z_PLAYER, `${this.weapon.name}!`, '#fde047');
    }
    this.sfx.playPowerup();
  }

  activateOverdrive() {
    if (this.mode !== 'playing' || this.overdrive < 100 || this.overdriveActive > 0) return;
    this.overdrive = 0;
    this.overdriveActive = 6.5;
    this.shake = 0.9;
    this.sfx.playExplosion(true);
    this.updateSquadBadge();
    this.showBanner('OVERDRIVE ENGAGED!', '#fde047', 1.4);
    this.spawnImpactRing(this.playerX, 1.0, Z_PLAYER - 1, 0xfde047, 5.5);
    this.spawnParticles(this.playerX, 1.2, Z_PLAYER, 0xfde047, 36, 2.2);

    // Clear enemy shots & blast nearby hordes
    for (const s of this.enemyShots) this.worldGroup.remove(s.mesh);
    this.enemyShots = [];
    for (const e of this.enemies) {
      if (!e.dead && e.z > -42) {
        this.damageEnemy(e, 180 * this.damageMult * this.stage);
      }
    }
    if (this.boss && this.boss.z > -55) {
      this.damageBoss(220 * this.damageMult * this.stage);
      this.staggerBoss(7.0, 1.1, 'OVERDRIVE KNOCKBACK!');
    }
  }

  spawnImpactRing(x, y, z, colorHex = 0x7be8ff, maxScale = 2.4) {
    const mat = new THREE.SpriteMaterial({ map: this.glowRingTex, color: colorHex, transparent: true, opacity: 1, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(0.5, 0.5, 1);
    sp.renderOrder = 8;
    this.worldGroup.add(sp);
    this.impactRings.push({ sprite: sp, life: 0.22, maxLife: 0.22, maxScale });
  }

  spawnParticles(x, y, z, colorHex, count = 8, speedScale = 1.0) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      this.particles.push({
        x, y, z,
        vx: (Math.random() - 0.5) * 7.5 * speedScale,
        vy: (2.6 + Math.random() * 6.0) * speedScale,
        vz: (Math.random() - 0.5) * 7.5 * speedScale,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        size: 0.55 + Math.random() * 0.9,
        color: colorHex,
        life: 0.32 + Math.random() * 0.36,
        maxLife: 0.68
      });
    }
  }

  addFloater(x, y, z, text, color = '#ffffff') {
    if (this.floaters.length > 14) {
      const old = this.floaters.shift();
      this.worldGroup.remove(old.sprite);
      old.tex.dispose();
    }
    // Prevent overlapping stacked popups
    let adjY = y;
    for (const f of this.floaters) {
      if (Math.abs(f.sprite.position.z - z) < 4 && Math.abs(f.sprite.position.y - adjY) < 1.15) {
        adjY = f.sprite.position.y + 1.25;
      }
    }
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    drawOutlinedBadge(c, text, '', { mainSize: 54, mainColor: color, strokeWidth: 14 });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.position.set(x, adjY, z);
    sp.scale.set(4.4, 1.1, 1);
    sp.renderOrder = 12;
    this.worldGroup.add(sp);
    this.floaters.push({ sprite: sp, tex, life: 0.9, maxLife: 0.9 });
  }

  isShieldedByDam(x, z) {
    if (!this.siege || this.siege.phase !== 'active') return false;
    if (z >= this.siege.z - 0.15 || Math.abs(x) > 2.4) return false;
    const halfDoor = x < 0 ? this.siege.left : this.siege.right;
    return halfDoor.state === 'damming';
  }

  damageEnemy(e, dmg, bypassArmor = false) {
    if (e.dead) return;
    // Mobs behind a shut steel blast door are 100% shielded — you chose powerups over killing them!
    if (this.isShieldedByDam(e.x, e.z)) return;
    let finalDmg = dmg;
    if (!bypassArmor && e.kind === 'knight' && this.diff.knightArmor > 0) {
      finalDmg *= (1 - this.diff.knightArmor);
      this.sfx.playArmorClink();
      this.spawnParticles(e.x, 0.9, e.z + 0.3, 0xcbd5e1, 2, 0.55);
    } else {
      this.sfx.playHit();
    }
    e.hp -= finalDmg;
    e.hitFlash = 0.08;
    if (e.hp <= 0) {
      e.dead = true;
      this.kills++;
      this.breachStreak = 0; // Actively clearing mobs resets anti-AFK breach escalation!
      const basePts = e.kind === 'knight' ? 45 : e.kind === 'charger' ? 60 : 25;
      this.score += basePts * this.diff.scoreMult;
      const coinAmt = e.kind === 'knight' ? 2 : e.kind === 'charger' ? 3 : 1;
      this.earnCoins(coinAmt);
      // Slow intentional Overdrive drip (~40-50% over a full stage without Overdrive gates)
      const odDrip = e.kind === 'knight' ? 0.42 : e.kind === 'charger' ? 0.6 : 0.22;
      this.overdrive = Math.min(100, this.overdrive + odDrip * this.odGainMult);
      // Golden coin/fire pop burst (Image #2!)
      this.spawnParticles(e.x, 0.85, e.z, Math.random() < 0.55 ? 0xfacc15 : 0xff7b2e, 5, 0.95);
    }
  }

  staggerBoss(knockback = 7.5, stunSecs = 1.2, label = 'BOSS STAGGERED!') {
    if (!this.boss) return;
    this.boss.z = Math.max(-52, this.boss.z - knockback);
    this.boss.stunTimer = Math.max(this.boss.stunTimer, stunSecs);
    // Cancel active melee windup on stagger!
    if (this.boss.cleaveState === 'windup') {
      this.boss.cleaveState = 'march';
      this.bossCleaveZone.visible = false;
    }
    this.spawnImpactRing(this.boss.x, 1.8, this.boss.z, 0xfde047, 4.8);
    this.addFloater(this.boss.x, 3.8, this.boss.z, label, '#fde047');
  }

  damageBoss(dmg) {
    if (!this.boss) return;
    const vulnMult = this.boss.vulnerableTimer > 0 ? 1.5 : 1.0;
    this.boss.hp -= dmg * vulnMult;
    this.boss.hitFlash = 0.07;
    // Sustained gunfire suppresses the Boss's forward march!
    this.boss.fireSuppress = Math.min(0.65, this.boss.fireSuppress + 0.14);
    this.sfx.playHit();

    // Boss Phase 2 Enrage at 50% HP (Veteran & Nightmare)
    if (this.diff.bossPhase2 && !this.boss.phase2 && this.boss.hp > 0 && this.boss.hp <= this.boss.maxHp * 0.5) {
      this.boss.phase2 = true;
      this.boss.vx *= 1.38;
      this.boss.laserTimer = 1.6;
      this.shake = 0.85;
      this.sfx.playExplosion(true);
      this.spawnImpactRing(this.boss.x, 2.0, this.boss.z, 0xff3b5c, 6.5);
      this.showBanner('BOSS ENRAGED · PHASE 2!', '#ff3b5c', 1.8);
      document.getElementById('bossName').textContent = `${this.boss.name} · PHASE 2`;
    }

    if (this.boss.hp <= 0) {
      const b = this.boss;
      this.boss = null;
      this.bossActive = false;
      this.bossLaser.visible = false;
      this.bossCleaveZone.visible = false;
      this.kills++;
      const pts = Math.round(3000 * this.stage * this.diff.scoreMult);
      this.score += pts;
      this.earnCoins(120 * this.stage, b.x, b.z, true);
      saveArmory(this.armory);
      this.hitStop = 0.065;
      // Modest +12% Overdrive reward on boss defeat (no free auto-100%!)
      this.overdrive = Math.min(100, this.overdrive + 12 * this.odGainMult);
      this.shake = 1.2;
      this.sfx.playExplosion(true);
      this.spawnParticles(b.x, 2.0, b.z, 0xfacc15, 55, 2.3);
      this.spawnParticles(b.x, 2.0, b.z, 0xff453a, 35, 2.0);
      this.spawnImpactRing(b.x, 2.0, b.z, 0xfde047, 9.0);
      this.addFloater(b.x, 3.8, b.z, `BOSS CRUSHED! +${pts}`, '#fde047');
      this.worldGroup.remove(b.mesh);
      for (const s of this.enemyShots) this.worldGroup.remove(s.mesh);
      this.enemyShots = [];
      for (const dz of this.dangerZones) this.worldGroup.remove(dz.mesh);
      this.dangerZones = [];
      for (const e of this.enemies) {
        if (!e.dead) {
          e.dead = true;
          this.spawnParticles(e.x, 0.85, e.z, 0xfacc15, 4, 1.1);
        }
      }
      document.getElementById('bossBar').classList.remove('active');
      this.stageClearDelay = 1.4;
      this.showBanner('STAGE CLEARED!', '#4ade80', 1.5);
      this.cg.happytime();
    }
  }

  detonateArea(x, z, radius, dmg, colorHex = 0xff5a36, staggerOnBoss = false) {
    this.sfx.playExplosion(radius > 2.4);
    this.shake = Math.max(this.shake, radius > 2.4 ? 0.75 : 0.35);
    this.spawnImpactRing(x, 0.9, z, colorHex, radius * 2.1);
    this.spawnParticles(x, 1.0, z, colorHex, 24, 1.7);
    this.spawnParticles(x, 1.0, z, 0xfacc15, 16, 1.5);

    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - x, e.z - z) <= radius + e.radius) {
        this.damageEnemy(e, dmg, true);
      }
    }
    if (this.boss && Math.hypot(this.boss.x - x, this.boss.z - z) <= radius + this.boss.radius + 1.2) {
      this.damageBoss(staggerOnBoss ? Math.max(dmg, this.boss.maxHp * 0.10) : dmg);
      if (staggerOnBoss) this.staggerBoss(8.0, 1.35, 'TNT STAGGER! -10% HP');
    }
  }

  crackBarrel(br) {
    br.dead = true;
    this.worldGroup.remove(br.mesh);
    this.score += 180 * this.diff.scoreMult;
    this.overdrive = Math.min(100, this.overdrive + 2.2 * this.odGainMult);

    if (br.rewardType === 'nuke') {
      this.detonateArea(br.x, br.z, 5.6, (160 + this.stage * 90) * this.damageMult, 0xff4d3b, true);
      this.addFloater(br.x, 2.2, br.z, 'KABOOM!', '#fde047');
    } else {
      // Shipping container steel shard burst OR wood plank explosion + micro hit-stop punch!
      if (br.isContainer) {
        this.hitStop = 0.032;
        this.earnCoins(12, br.x, br.z, true);
        saveArmory(this.armory);
      }
      this.spawnParticles(br.x, 1.1, br.z, br.isContainer ? 0xe0a124 : 0x9c6131, 24, 1.6);
      this.spawnParticles(br.x, 1.3, br.z, 0xfde047, 16, 1.4);
      this.spawnImpactRing(br.x, 1.2, br.z, 0x38e8ff, br.isContainer ? 4.4 : 3.6);

      if (br.rewardType === 'vehicle') {
        this.addVehicle(br.weaponId);
      } else if (br.rewardType === 'weapon') {
        this.equipWeapon(br.weaponId);
      } else if (br.rewardType === 'squad') {
        this.sfx.playPowerup();
        this.addSquad(7 + this.stage * 3);
      } else if (br.rewardType === 'shield') {
        this.sfx.playPowerup();
        this.shields += br.isContainer ? 3 : 2;
        this.addFloater(br.x, 2.3, br.z, br.isContainer ? '+3 SHIELDS!' : '+2 SHIELDS!', '#4ade80');
      } else if (br.rewardType === 'od') {
        this.sfx.playPowerup();
        this.overdrive = Math.min(100, this.overdrive + 35 * this.odGainMult);
        this.addFloater(br.x, 2.4, br.z, '+35% OVERDRIVE!', '#fde047');
      }
    }
  }

  applyGateEffect(g, z) {
    const good = g.value > 0;
    this.sfx.playGatePass(good);
    this.spawnParticles(g.x, 1.4, z, good ? 0x38e8ff : 0xff3b5c, 26, 1.6);
    this.spawnImpactRing(g.x, 1.2, z, good ? 0x38e8ff : 0xff3b5c, 4.2);
    this.shake = Math.max(this.shake, good ? 0.35 : 0.65);

    if (g.kind === 'add') {
      this.addSquad(g.value);
    } else if (g.kind === 'mul') {
      const gain = Math.min(180, this.squad * (g.value - 1));
      this.addSquad(gain);
      this.addFloater(this.playerX, 3.0, Z_PLAYER, `×${g.value} SQUAD!`, '#fde047');
    } else if (g.kind === 'rate') {
      const mult = 1 + g.value / 100;
      this.fireRateMult = Math.max(0.55, Math.min(4.5, this.fireRateMult * mult));
      this.addFloater(this.playerX, 2.6, Z_PLAYER, `FIRE RATE ${g.value > 0 ? '+' : ''}${g.value}%`, good ? '#38e8ff' : '#ff4769');
    } else if (g.kind === 'dmg') {
      const mult = 1 + g.value / 100;
      this.damageMult = Math.max(0.6, this.damageMult * mult);
      this.addFloater(this.playerX, 2.6, Z_PLAYER, `DAMAGE ${g.value > 0 ? '+' : ''}${g.value}%`, good ? '#fde047' : '#ff4769');
    } else if (g.kind === 'shield') {
      this.shields += g.value;
      this.addFloater(this.playerX, 2.6, Z_PLAYER, `+${g.value} SHIELDS!`, '#4ade80');
    } else if (g.kind === 'od') {
      this.overdrive = Math.min(100, this.overdrive + g.value);
      this.addFloater(this.playerX, 2.6, Z_PLAYER, `+${g.value}% OVERDRIVE!`, '#fde047');
    } else if (g.kind === 'tradeoff') {
      const loss = Math.max(1, Math.floor(this.squad * (g.squadCostPct / 100)));
      this.damageMult *= (1 + g.value / 100);
      this.addSquad(-loss);
      this.addFloater(this.playerX, 3.0, Z_PLAYER, `+${g.value}% DMG / -${loss} SQUAD!`, '#d8b4fe');
    }
    if (good) this.score += 180 * this.diff.scoreMult;
  }

  fireVolley() {
    const w = this.weapon;
    const odMult = this.overdriveActive > 0 ? 1.4 : 1.0;
    // Crisp muzzle flash glow at front of squad barrel line!
    this.spawnImpactRing(this.playerX + (Math.random() - 0.5) * 0.7, 0.95, Z_PLAYER - 0.95, this.overdriveActive > 0 ? 0xfde047 : w.color, 1.35);
    const vis = Math.min(this.squad, MAX_VISIBLE_SOLDIERS);
    const emitters = Math.min(18, Math.max(1, Math.ceil(vis * 0.48)));
    const dmgPerBullet = (w.dmg * this.damageMult * odMult) * (this.squad / emitters);
    const spreadScale = Math.min(1.35, 0.45 + Math.sqrt(vis) * 0.16);

    for (let i = 0; i < emitters; i++) {
      const off = this.soldierOffsets[i % this.soldierOffsets.length];
      const sx = Math.max(-HALF_ROAD + 0.5, Math.min(HALF_ROAD - 0.5, this.playerX + off.x * spreadScale));
      const sz = Z_PLAYER + off.z * spreadScale - 0.6;
      for (let p = 0; p < w.pellets; p++) {
        if (this.bullets.length >= MAX_BULLETS) this.bullets.shift();
        const fan = w.pellets > 1 ? ((p / (w.pellets - 1)) - 0.5) * w.spread : (Math.random() - 0.5) * w.spread;
        this.bullets.push({
          x: sx, y: 0.92, z: sz,
          minZ: sz - (w.range || 35),
          vx: fan * w.speed,
          vz: -w.speed,
          dmg: dmgPerBullet,
          pierce: w.pierce + this.bonusPierce,
          splash: w.splash,
          color: this.overdriveActive > 0 ? 0xfde047 : w.color,
          len: w.len,
          rad: w.rad,
          hitSet: new Set()
        });
      }
    }
    this.sfx.playShoot(w.id);
  }

  // =========================================================================
  // MAIN SIMULATION TICK
  // =========================================================================
  update(dt) {
    this.time += dt;

    // Scroll bridge road + guardrails + canyon scenery
    const siegeHold = this.siege && this.siege.phase === 'active';
    const runSpeed = this.mode !== 'playing'
      ? 7.5
      : siegeHold
        ? this.baseSpeed * 0.22
        : this.bossActive
          ? this.baseSpeed * 0.35
          : this.baseSpeed;
    this.roadMat.map.offset.y = (this.roadMat.map.offset.y + dt * runSpeed * 0.088) % 1;
    this.terrainMat.map.offset.y = (this.terrainMat.map.offset.y + dt * runSpeed * 0.088) % 1;

    for (const p of this.railPosts) {
      p.position.z += runSpeed * dt;
      if (p.position.z > 22) p.position.z -= 128;
    }
    for (const prop of this.sceneryProps) {
      prop.position.z += runSpeed * dt;
      if (prop.position.z > 24) prop.position.z -= 124;
    }

    if (!this.assetsReady) return;
    if (this.mode !== 'playing') {
      this.sfx.musicIntense = false;
      this.syncSquadVisuals(dt);
      return;
    }

    // Crunchy hit-stop micro-punch on Boss kills & Shipping Container cracks!
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      this.syncSquadVisuals(dt * 0.15);
      return;
    }

    this.sfx.musicIntense = this.bossActive || !!this.siege;

    // Live "NEW HIGH SCORE!" celebration once per run when beating saved tier record
    const savedTier = this.bestStats[this.difficultyId];
    if (!this.newRecordShown && savedTier && savedTier.score > 0 && Math.floor(this.score) > savedTier.score) {
      this.newRecordShown = true;
      this.sfx.playUpgrade();
      this.showBanner('🏆 NEW HIGH SCORE!', '#fde047', 1.7);
    }

    this.shake = Math.max(0, this.shake - dt * 2.8);
    if (this.overdriveActive > 0) {
      this.overdriveActive = Math.max(0, this.overdriveActive - dt);
      if (this.overdriveActive === 0) this.updateSquadBadge();
    }

    if (this.stageClearDelay > 0) {
      this.stageClearDelay -= dt;
      if (this.stageClearDelay <= 0) {
        this.stageClearDelay = 0;
        this.cg.gameplayStop();
        // CrazyGames Stage-Cleared Skippable Video Interstitial -> then opens Field Upgrade picker!
        this.cg.requestMidgameAd({
          onPause: () => this._pauseForAd(),
          onResume: () => this._resumeAfterAd(),
          onDone: () => this.openPerkPicker()
        });
        return;
      }
    }

    // Player lateral strafing with realistic max strafe speed cap (no instant cross-bridge mouse teleports!)
    const moveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (moveDir !== 0) {
      this.usingKeyboard = true;
      this.playerVx = moveDir * MAX_STRAFE_SPEED;
      this.playerX += this.playerVx * dt;
    } else if (!this.usingKeyboard && (this.inputMode === 'follow' || this.pointerDown)) {
      const diff = this.pointerWorldX - this.playerX;
      const desiredV = diff * 13;
      this.playerVx = Math.max(-MAX_STRAFE_SPEED, Math.min(MAX_STRAFE_SPEED, desiredV));
      const step = this.playerVx * dt;
      this.playerX += Math.abs(step) > Math.abs(diff) ? diff : step;
    } else {
      this.playerVx *= Math.max(0, 1 - dt * 14);
    }
    const maxOffset = Math.max(3.8, HALF_ROAD - 0.95 - Math.min(1.15, Math.sqrt(this.squad) * 0.14));
    this.playerX = Math.max(-maxOffset, Math.min(maxOffset, this.playerX));

    // Squad Auto-Fire
    const odRate = this.overdriveActive > 0 ? 2.2 : 1.0;
    this.fireTimer -= dt * this.fireRateMult * odRate;
    if (this.fireTimer <= 0) {
      this.fireTimer = this.weapon.cooldown;
      this.fireVolley();
    }

    // Companion Vehicles Auto-Fire (Hovering Gunship Chopper, Interceptor, Siege Cannon) + Timed Fuel
    for (let idx = this.vehicles.length - 1; idx >= 0; idx--) {
      const v = this.vehicles[idx];
      if (Number.isFinite(v.fuel)) {
        v.fuel -= dt;
        if (v.fuel <= 0) {
          this.vehicleGroup.remove(v.mesh);
          this.spawnParticles(v.mesh.position.x, v.type === 'chopper' ? 3.5 : 1.0, v.mesh.position.z, 0x94a3b8, 16, 1.2);
          const vLabel = v.type === 'chopper' ? 'GUNSHIP' : v.type === 'cannon' ? 'CANNON' : 'INTERCEPTOR';
          this.addFloater(v.mesh.position.x, 2.4, Z_PLAYER, `${vLabel} OUT OF FUEL!`, '#fb923c');
          this.vehicles.splice(idx, 1);
          continue;
        }
      }
      const isChopper = v.type === 'chopper';
      const isCannon = v.type === 'cannon';
      const side = idx === 0 ? -2.05 : idx === 1 ? 2.05 : 0;
      const targetX = Math.max(-HALF_ROAD + 0.9, Math.min(HALF_ROAD - 0.9, this.playerX + side));
      const targetZ = isChopper ? Z_PLAYER - 1.3 : idx === 2 ? Z_PLAYER - 1.9 : Z_PLAYER - 0.4;
      const targetY = isChopper
        ? 3.7 + Math.sin(this.time * 4.2 + idx * 1.4) * 0.24
        : Math.abs(Math.sin(this.time * 16 + idx)) * 0.08;
      v.mesh.position.set(targetX, targetY, targetZ);
      v.mesh.rotation.z = -Math.max(-0.26, Math.min(0.26, this.playerVx * (isChopper ? 0.025 : 0.02)));
      if (isChopper) {
        v.mesh.rotation.x = 0.09; // Slight forward attack pitch!
        if (v.mesh.userData.rotorHub) v.mesh.userData.rotorHub.rotation.y += dt * 24;
        if (v.mesh.userData.tailRotor) v.mesh.userData.tailRotor.rotation.x += dt * 28;
      }

      v.fireTimer -= dt * this.fireRateMult * odRate;
      if (v.fireTimer <= 0) {
        v.fireTimer = isChopper ? 0.14 : isCannon ? 0.48 : 0.18;
        if (isChopper) {
          // Twin side-mounted gunship tracer bursts!
          [-0.68, 0.68].forEach((ox) => {
            if (this.bullets.length < MAX_BULLETS) {
              this.bullets.push({
                x: targetX + ox, y: targetY - 0.25, z: targetZ - 1.0,
                minZ: (targetZ - 1.0) - 44,
                vx: 0, vz: -96,
                dmg: 18 * this.damageMult * (1 + this.stage * 0.35),
                pierce: 1,
                splash: 0,
                color: 0x38e8ff,
                len: 2.7,
                rad: 0.14,
                hitSet: new Set()
              });
            }
          });
          this.sfx.playShoot('dirtbike');
        } else if (this.bullets.length < MAX_BULLETS) {
          this.bullets.push({
            x: targetX, y: 1.05, z: targetZ - 0.9,
            minZ: (targetZ - 0.9) - (isCannon ? 42 : 38),
            vx: 0, vz: isCannon ? -70 : -92,
            dmg: (isCannon ? 55 : 22) * this.damageMult * (1 + this.stage * 0.35),
            pierce: isCannon ? 0 : 1,
            splash: isCannon ? 2.6 : 0,
            color: isCannon ? 0xffb347 : 0x38e8ff,
            len: isCannon ? 1.7 : 2.5,
            rad: isCannon ? 0.24 : 0.14,
            hitSet: new Set()
          });
          this.sfx.playShoot(isCannon ? 'cannon' : 'dirtbike');
        }
      }
    }

    // Periodic Telegraphed Red Mortar Danger Zones (ALL difficulties — stops AFK lane camping!)
    if (this.diff.telegraphHazards && !this.bossActive) {
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        const count = this.diff.id === 'nightmare' ? 2 : 1;
        const delay = this.diff.id === 'arcade' ? 1.65 : this.diff.id === 'veteran' ? 1.25 : 1.15;
        for (let h = 0; h < count; h++) {
          const offset = h === 0 ? 0 : (Math.random() < 0.5 ? -3.0 : 3.0);
          this.spawnDangerZone(this.playerX + offset, Z_PLAYER, delay, 2.05);
        }
        this.hazardTimer = this.diff.id === 'nightmare'
          ? Math.max(2.9, 4.4 - this.stage * 0.25)
          : this.diff.id === 'veteran'
            ? Math.max(4.0, 5.6 - this.stage * 0.25)
            : Math.max(4.8, 6.2 - this.stage * 0.2);
      }
    }

    // Stage progress, Occasional Blast-Door Siege Mini-Arena, & Continuous 3-Lane Spawners!
    if (this.siege) {
      const s = this.siege;
      if (s.phase === 'entering') {
        const dz = runSpeed * 1.45 * dt;
        s.z += dz;
        if (s.z >= s.targetZ) {
          s.z = s.targetZ;
          s.phase = 'active';
          this.shake = Math.max(this.shake, 0.45);
          this.sfx.playExplosion(false);
        }
        s.left.mesh.position.z = s.z;
        s.right.mesh.position.z = s.z;
        // Carry queued siege gates forward with the entering doors
        for (const d of this.dominoGates) {
          if (d.siegeSide) d.z = s.z - d.queueOffset;
        }
      } else {
        // ACTIVE MINI-ARENA LOCKDOWN
        s.timer -= dt;
        this.score += dt * (16 + this.stage * 6) * this.diff.scoreMult;

        // Animate hinged 90° L-doors smoothly into center dam position!
        [s.left, s.right].forEach((door) => {
          door.bounce = Math.max(0, door.bounce - dt * 10);
          const sc = 1 + door.bounce * 0.05;
          door.mesh.scale.set(sc, sc, sc);
          if (door.swing !== door.targetSwing) {
            door.swing = Math.min(door.targetSwing, door.swing + dt * 4.2);
            const dir = door.side === 'left' ? -1 : 1;
            door.mesh.userData.doorPivot.rotation.y = dir * door.swing * (Math.PI * 0.5);
          }
          if (door.state === 'damming') updateBlastDoorVisual(door.mesh, door);
        });

        // Continuous center crimson horde river pressing against the blast doors!
        s.hordeTimer -= dt;
        if (s.hordeTimer <= 0) {
          this.spawnSiegeCenterHordeRow(-56);
          s.hordeTimer = Math.max(0.65, 1.05 - this.stage * 0.06);
        }

        // Refill opened side-lane conveyors (modest +1s on cheap side, widely spaced gold cards on heavy side!)
        [s.left, s.right].forEach((door) => {
          if (door.state === 'closed') return;
          let minSideZ = 999;
          for (const d of this.dominoGates) {
            if (d.siegeSide === door.side && d.z < minSideZ) minSideZ = d.z;
          }
          const step = door.isHeavy ? 9.2 : 4.8;
          if (minSideZ > -46) {
            const idx = door.isHeavy ? s.heavySpawnIdx++ : s.cheapSpawnIdx++;
            this.spawnSiegeDomino(door.side, Math.min(s.z - 3.6, minSideZ - step), door.isHeavy, idx);
          }
        });

        // Update top siege bar
        const pct = Math.max(0, (s.timer / s.maxTimer) * 100);
        document.getElementById('bossHpFill').style.width = `${pct}%`;
        const sealedCount = (s.left.state === 'damming' ? 1 : 0) + (s.right.state === 'damming' ? 1 : 0);
        const sealTxt = sealedCount === 2 ? 'SEALED · MOBS SHIELDED!' : sealedCount === 1 ? 'HALF DAMMED' : 'SHOOT A BLAST DOOR!';
        document.getElementById('bossHpText').textContent = `${Math.ceil(Math.max(0, s.timer))}s · ${sealTxt}`;

        if (s.timer <= 0) {
          this.endBlastDoorSiege();
        }
      }
    } else {
      // Lane A: Continuous Domino Gate Conveyor
      let minDominoZ = 999;
      for (const d of this.dominoGates) {
        if (d.z < minDominoZ) minDominoZ = d.z;
      }
      if (this.dominoGates.length === 0) {
        this.spawnDominoGate(-84);
      } else {
        while (minDominoZ > -85) {
          minDominoZ -= 5.0;
          this.spawnDominoGate(minDominoZ);
        }
      }

      // Lane B: Continuous Numbered Shipping Containers
      this.containerTimer -= dt;
      if (this.containerTimer <= 0) {
        this.spawnShippingContainer(-86, null);
        this.containerTimer = this.bossActive ? 6.6 : Math.max(3.6, 5.0 - this.stage * 0.2);
      }

      // Lane C: Continuous Unbroken Enemy River (until Boss enters) + Special Threats
      if (!this.bossSpawned) {
        this.stageProgress = Math.min(100, this.stageProgress + dt * 2.45);
        this.score += dt * (10 + this.stage * 5) * this.diff.scoreMult;

        // Occasional Mid-Stage Blast-Door Siege Mini-Arena (~50% of eligible stages, never back-to-back!)
        if (this.stageHasSiege && !this.siegeTriggered && this.stageProgress >= 46) {
          this.startBlastDoorSiege();
        } else {
          this.hordeTimer -= dt;
          if (this.hordeTimer <= 0) {
            this.spawnEnemyRiverRow(-84);
            this.hordeTimer = Math.max(0.78, 1.32 - this.stage * 0.08);
          }

          this.directorTimer -= dt;
          if (this.stageProgress >= 100) {
            this.spawnBoss();
          } else if (this.directorTimer <= 0) {
            this.runDirector();
          }
        }
      } else if (this.bossActive) {
        // Keep light reinforcement stream behind Boss during fight
        this.hordeTimer -= dt;
        if (this.hordeTimer <= 0) {
          this.spawnEnemyRiverRow(-82);
          this.hordeTimer = 3.2;
        }
      }
    }

    // Update Bullets & Collisions (respects per-weapon bullet range + swept blast-door check so bullets never tunnel!)
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const prevZ = b.z;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const limitZ = b.minZ !== undefined ? b.minZ : -38;
      if (b.z < limitZ || b.z < -98 || Math.abs(b.x) > HALF_ROAD + 2) {
        this.bullets.splice(i, 1);
        continue;
      }

      let consumed = false;

      // 0. Blast-Door Siege Hinged Steel Doors (swept Z check prevents high-velocity tunneling!)
      // - Closed doors block side lanes until shot open
      // - Swung-in damming doors are SOLID BULLETPROOF STEEL WALLS shielding the piled-up mobs behind them!
      if (this.siege && prevZ >= this.siege.z - 0.8 && b.z <= this.siege.z + 1.1) {
        const s = this.siege;
        // First check solid bulletproof swung-in center dam wings!
        const hitLeftDam = s.left.state === 'damming' && b.x >= -2.35 && b.x <= 0.15;
        const hitRightDam = s.right.state === 'damming' && b.x >= -0.15 && b.x <= 2.35;
        if (hitLeftDam || hitRightDam) {
          this.sfx.playArmorClink();
          this.spawnParticles(b.x, 1.2, s.z + 0.35, 0xcbd5e1, 2, 0.65);
          consumed = true;
        } else {
          let hitDoor = null;
          if (s.left.state === 'closed' && b.x <= -2.05 && b.x >= -6.65) hitDoor = s.left;
          else if (s.right.state === 'closed' && b.x >= 2.05 && b.x <= 6.65) hitDoor = s.right;
          if (hitDoor) {
            hitDoor.hp -= b.dmg;
            hitDoor.bounce = 1.0;
            this.sfx.playArmorClink();
            this.spawnParticles(b.x, 1.15, s.z + 0.35, 0xfacc15, 3, 0.75);
            this.spawnImpactRing(b.x, 1.15, s.z + 0.4, 0xfde047, 1.6);
            if (hitDoor.hp <= 0) {
              hitDoor.hp = 0;
              hitDoor.state = 'damming';
              hitDoor.targetSwing = 1;
              this.sfx.playExplosion(false);
              this.shake = Math.max(this.shake, 0.65);
              this.spawnParticles(hitDoor.laneX, 1.3, s.z, 0xfacc15, 24, 1.6);
              this.spawnImpactRing(hitDoor.hingeX, 1.4, s.z, 0x38e8ff, 4.4);
              const bothSealed = s.left.state === 'damming' && s.right.state === 'damming';
              if (bothSealed) {
                this.showBanner('CENTER SEALED · MOBS STACKING UP!', '#fde047', 1.6);
              } else {
                this.addFloater(hitDoor.hingeX, 3.0, s.z, hitDoor.isHeavy ? 'JACKPOT OPEN! HALF DAMMED!' : 'LANE OPEN! HALF DAMMED!', '#38e8ff');
              }
            }
            updateBlastDoorVisual(hitDoor.mesh, hitDoor);
            consumed = true;
          }
        }
      }
      if (consumed) { this.bullets.splice(i, 1); continue; }

      // 1. Gates (only charge once clearly visible at z >= -34 + One-Side Commitment Lock!)
      for (const pair of this.gatePairs) {
        if (pair.resolved) continue;
        if (Math.abs(b.z - pair.z) < 1.35) {
          let g = null;
          if (Math.abs(b.x - pair.left.x) <= pair.left.width * 0.52) g = pair.left;
          else if (Math.abs(b.x - pair.right.x) <= pair.right.width * 0.52) g = pair.right;
          if (!g) continue;

          if (pair.z < -34) {
            if (b.pierce > 0) b.pierce--;
            else consumed = true;
            break;
          }

          // Locked sibling gate blocks upgrade bullets (can still be walked through at its frozen value)
          if (g.locked) {
            this.sfx.playArmorClink();
            this.spawnParticles(b.x, 1.1, pair.z, 0x94a3b8, 2, 0.45);
            if (b.pierce > 0) b.pierce--;
            else consumed = true;
            break;
          }

          g.bounce = 1.0;
          g.hpAccum += b.dmg * this.gatePowerMult;
          let changed = false;
          while (g.hpAccum >= g.stepHp && g.value < g.maxValue) {
            g.hpAccum -= g.stepHp;
            const prev = g.value;
            const inc = (g.kind === 'rate' || g.kind === 'dmg' || g.kind === 'od' || g.kind === 'tradeoff') ? 5 : 1;
            g.value = Math.min(g.maxValue, g.value + inc);
            g.ticks++;
            changed = true;
            if (prev < 0 && g.value >= 0) {
              if (g.value === 0) g.value = inc;
              this.sfx.playGateFlip();
              this.spawnParticles(g.x, 1.4, pair.z, 0x38e8ff, 18, 1.4);
              this.spawnImpactRing(g.x, 1.3, pair.z, 0x38e8ff, 3.2);
              this.addFloater(g.x, 2.7, pair.z, 'FLIPPED!', '#38e8ff');
            } else {
              this.sfx.playGateTick(g.value > 0);
            }

            // Commit to this gate once upgraded (2 ticks on fast-tick gates or 1 tick on mul/shield/flip) -> LOCK sibling!
            const commitThreshold = (g.kind === 'mul' || g.kind === 'shield' || g.kind === 'tradeoff') ? 1 : 2;
            if (!pair.committedSide && g.ticks >= commitThreshold) {
              pair.committedSide = g.side;
              const other = g.side === 'left' ? pair.right : pair.left;
              other.locked = true;
              updateGateVisual(other.mesh, other);
            }
          }
          if (changed) updateGateVisual(g.mesh, g);
          this.spawnParticles(b.x, 1.1, pair.z, g.value >= 0 ? 0x38e8ff : 0xff4769, 2, 0.55);
          if (b.pierce > 0) b.pierce--;
          else consumed = true;
          break;
        }
      }
      if (consumed) { this.bullets.splice(i, 1); continue; }

      // 1B. Continuous 3-Lane Domino Gates (Armored Red Drain & Siege cards cannot be shot away!)
      for (const d of this.dominoGates) {
        if (d.resolved) continue;
        if (Math.abs(b.z - d.z) < 1.15 && Math.abs(b.x - d.x) <= d.width * 0.52) {
          if (d.z < -36 || d.unupgradable) {
            if (d.unupgradable && d.value < 0) {
              this.sfx.playArmorClink();
              this.spawnParticles(b.x, 1.05, d.z, 0xff4769, 2, 0.45);
            }
            if (b.pierce > 0) b.pierce--;
            else consumed = true;
            break;
          }
          d.bounce = 1.0;
          d.hpAccum += b.dmg * this.gatePowerMult;
          let changed = false;
          while (d.hpAccum >= d.stepHp && d.value < d.maxValue) {
            d.hpAccum -= d.stepHp;
            const prev = d.value;
            const inc = (d.kind === 'od' || d.kind === 'dmg') ? 5 : 1;
            d.value = Math.min(d.maxValue, d.value + inc);
            changed = true;
            if (prev < 0 && d.value >= 0) {
              if (d.value === 0) d.value = 1;
              this.sfx.playGateFlip();
              this.spawnParticles(d.x, 1.3, d.z, 0x38e8ff, 14, 1.3);
              this.addFloater(d.x, 2.5, d.z, 'FLIPPED!', '#38e8ff');
            } else {
              this.sfx.playGateTick(d.value > 0);
            }
          }
          if (changed) updateDominoVisual(d.mesh, d);
          this.spawnParticles(b.x, 1.05, d.z, d.value >= 0 ? 0x38e8ff : 0xff4769, 2, 0.5);
          if (b.pierce > 0) b.pierce--;
          else consumed = true;
          break;
        }
      }
      if (consumed) { this.bullets.splice(i, 1); continue; }

      // 2. Shipping Containers & Rolling Barrels
      for (const br of this.barrels) {
        if (br.dead) continue;
        const zHalf = br.halfDepth || 1.45;
        if (Math.abs(b.z - br.z) < zHalf + 0.35 && Math.abs(b.x - br.x) < br.radius + 0.35) {
          br.hp -= b.dmg;
          br.bounce = 1.0;
          updateBarrelLabel(br.mesh, br.hp);
          this.sfx.playWoodHit();
          const hitZ = br.z + zHalf;
          this.spawnImpactRing(b.x, 1.15, hitZ, 0x7be8ff, br.isContainer ? 2.2 : 1.85);
          this.spawnParticles(b.x, 1.05, hitZ - 0.2, br.rewardType === 'nuke' ? 0xff4757 : br.isContainer ? 0xe0a124 : 0x9c6131, 4, 0.85);
          if (br.hp <= 0) this.crackBarrel(br);
          if (b.splash > 0) this.detonateArea(b.x, b.z, b.splash, b.dmg * 0.7, b.color);
          if (b.pierce > 0) b.pierce--;
          else consumed = true;
          break;
        }
      }
      if (consumed) { this.bullets.splice(i, 1); continue; }

      // 3. Spiky Barricades
      for (const bar of this.barricades) {
        if (bar.dead) continue;
        if (Math.abs(b.z - bar.z) < 1.1 && Math.abs(b.x - bar.x) < bar.width * 0.52) {
          bar.hp -= b.dmg;
          updateBarricadeLabel(bar.mesh, bar.hp);
          this.sfx.playHit();
          this.spawnParticles(b.x, 0.9, bar.z + 0.4, 0x94a3b8, 3, 0.7);
          if (bar.hp <= 0) {
            bar.dead = true;
            this.worldGroup.remove(bar.mesh);
            this.score += 220;
            this.spawnParticles(bar.x, 1.0, bar.z, 0x94a3b8, 22, 1.5);
            this.sfx.playExplosion(false);
          }
          consumed = true;
          break;
        }
      }
      if (consumed) { this.bullets.splice(i, 1); continue; }

      // 4. Boss Hit
      if (this.boss && Math.abs(b.z - this.boss.z) < 2.2 && Math.abs(b.x - this.boss.x) < this.boss.radius + 0.4) {
        const bossZ = this.boss.z;
        if (b.splash > 0) this.detonateArea(b.x, b.z, b.splash, b.dmg, b.color);
        else {
          this.damageBoss(b.dmg);
          this.spawnImpactRing(b.x, 1.6, bossZ + 1.4, b.color, 1.9);
          this.spawnParticles(b.x, 1.5, bossZ + 1.0, 0xfacc15, 4, 0.9);
        }
        consumed = true;
        this.bullets.splice(i, 1);
        continue;
      }

      // 5. Enemy Swarm Hits (Piercing rounds bypass Armored Knight shields!)
      for (const e of this.enemies) {
        if (e.dead || b.hitSet.has(e)) continue;
        if (Math.abs(b.z - e.z) < 1.1 && Math.abs(b.x - e.x) < e.radius + 0.32) {
          b.hitSet.add(e);
          if (b.splash > 0) {
            this.detonateArea(b.x, b.z, b.splash, b.dmg, b.color);
          } else {
            this.damageEnemy(e, b.dmg, b.pierce > 0);
          }
          if (b.pierce > 0) b.pierce--;
          else { consumed = true; break; }
        }
      }
      if (consumed) this.bullets.splice(i, 1);
    }

    // Update Gates (including Nightmare Sliding Gates!)
    for (let i = this.gatePairs.length - 1; i >= 0; i--) {
      const pair = this.gatePairs[i];
      pair.z += runSpeed * dt;
      const slideOff = pair.sliding ? Math.sin(this.time * pair.slideSpeed + pair.slidePhase) * pair.slideAmp : 0;
      [pair.left, pair.right].forEach((g) => {
        g.x = g.baseX + slideOff;
        g.mesh.position.set(g.x, 0, pair.z);
        g.bounce = Math.max(0, g.bounce - dt * 8);
        const s = 1 + g.bounce * 0.07;
        g.mesh.scale.set(s, s, 1);
      });

      if (!pair.resolved && pair.z >= Z_PLAYER - 0.6 && pair.z <= Z_PLAYER + 1.5) {
        pair.resolved = true;
        const dL = Math.abs(this.playerX - pair.left.x);
        const dR = Math.abs(this.playerX - pair.right.x);
        const chosen = dL <= dR ? pair.left : pair.right;
        this.applyGateEffect(chosen, pair.z);
        this.worldGroup.remove(pair.left.mesh, pair.right.mesh);
        this.gatePairs.splice(i, 1);
        continue;
      }
      if (pair.z > 18) {
        this.worldGroup.remove(pair.left.mesh, pair.right.mesh);
        this.gatePairs.splice(i, 1);
      }
    }

    // Update Continuous 3-Lane Domino Gates (+1 ding-ding-ding conveyor, Red Drain stretches & Siege Jackpot Lanes!)
    const squadRad = Math.min(2.1, 0.7 + Math.sqrt(this.squad) * 0.2);
    const colLossPct = this.diff.collisionLossPct;
    for (let i = this.dominoGates.length - 1; i >= 0; i--) {
      const d = this.dominoGates[i];
      if (d.siegeSide && this.siege) {
        const door = this.siege[d.siegeSide];
        if (door.state === 'closed') {
          // Stay visibly stacked behind the closed blast door!
          d.z = this.siege.z - d.queueOffset;
        } else {
          // Door swung open -> conveyor flows down that lane (heavy jackpot side flows slower & spaced!)
          d.z += (door.isHeavy ? 7.4 : 8.4) * dt;
        }
      } else {
        d.z += runSpeed * dt;
      }
      d.mesh.position.set(d.x, 0, d.z);
      d.bounce = Math.max(0, d.bounce - dt * 9);
      const s = 1 + d.bounce * 0.08;
      d.mesh.scale.set(s, s, 1);

      if (!d.resolved && Math.abs(d.z - Z_PLAYER) < 1.25 && Math.abs(this.playerX - d.x) < d.width * 0.5 + squadRad * 0.35) {
        d.resolved = true;
        const good = d.value > 0;
        this.sfx.playGateTick(good);
        this.spawnParticles(d.x, 1.2, d.z, d.jackpot ? 0xfacc15 : good ? 0x38e8ff : 0xff3b5c, d.jackpot ? 22 : 12, 1.25);
        if (d.kind === 'chopper') {
          this.addVehicle('chopper');
        } else if (d.kind === 'add') {
          if (d.value > 0) this.addSquad(d.value);
          else this.hurtSquad(Math.abs(d.value), d.x);
        } else if (d.kind === 'od') {
          this.overdrive = Math.min(100, this.overdrive + d.value * this.odGainMult);
          this.addFloater(this.playerX, 2.5, Z_PLAYER, `+${d.value}% OD!`, '#fde047');
        } else if (d.kind === 'dmg') {
          this.damageMult = Math.min(5.0, this.damageMult * (1 + d.value / 100));
          this.addFloater(this.playerX, 2.5, Z_PLAYER, `+${d.value}% DMG!`, d.jackpot ? '#fde047' : '#c084fc');
        } else if (d.kind === 'shield') {
          this.shields += d.value;
          this.addFloater(this.playerX, 2.5, Z_PLAYER, `+${d.value} SHIELD!`, '#4ade80');
        }
        if (good) this.score += (d.jackpot ? 180 : 45) * this.diff.scoreMult;
        this.worldGroup.remove(d.mesh);
        this.dominoGates.splice(i, 1);
        continue;
      }
      if (d.z > 16) {
        this.worldGroup.remove(d.mesh);
        this.dominoGates.splice(i, 1);
      }
    }

    // Update Shipping Containers & Rolling Barrels
    for (let i = this.barrels.length - 1; i >= 0; i--) {
      const br = this.barrels[i];
      if (br.dead) { this.barrels.splice(i, 1); continue; }
      const speedMult = br.isContainer ? 0.72 : 0.88;
      br.z += runSpeed * speedMult * dt;
      br.mesh.position.z = br.z;
      if (br.mesh.userData.barrelMesh) {
        br.mesh.userData.barrelMesh.rotation.x += runSpeed * speedMult * dt * 1.1;
      }
      if (br.mesh.userData.preview) {
        br.mesh.userData.preview.rotation.y += dt * 1.45;
        const basePy = br.mesh.userData.basePreviewY || (br.mesh.userData.radius * 2.08 + 0.2);
        br.mesh.userData.preview.position.y = basePy + Math.sin(this.time * 4.2 + br.x) * 0.14;
        // Spin helicopter preview rotors on top of the holo-pad!
        const firstChild = br.mesh.userData.preview.children[0];
        if (firstChild && firstChild.userData && firstChild.userData.isChopper) {
          if (firstChild.userData.rotorHub) firstChild.userData.rotorHub.rotation.y += dt * 16;
          if (firstChild.userData.tailRotor) firstChild.userData.tailRotor.rotation.x += dt * 20;
        }
      }
      br.bounce = Math.max(0, br.bounce - dt * 10);
      const sc = 1 + br.bounce * 0.08;
      br.mesh.scale.setScalar(sc);

      const zHit = (br.halfDepth || 1.35) + 0.35;
      if (Math.abs(br.z - Z_PLAYER) < zHit && Math.abs(br.x - this.playerX) < br.radius + squadRad * 0.62) {
        br.dead = true;
        this.worldGroup.remove(br.mesh);
        if (br.rewardType === 'nuke') {
          this.detonateArea(br.x, br.z, 4.0, 120, 0xff4d3b);
        }
        this.hurtSquad(Math.max(1, Math.ceil(this.squad * colLossPct)), br.x);
        this.barrels.splice(i, 1);
        continue;
      }
      if (br.z > 18) {
        this.worldGroup.remove(br.mesh);
        this.barrels.splice(i, 1);
      }
    }

    // Update Barricades
    for (let i = this.barricades.length - 1; i >= 0; i--) {
      const bar = this.barricades[i];
      if (bar.dead) { this.barricades.splice(i, 1); continue; }
      bar.z += runSpeed * dt;
      bar.mesh.position.z = bar.z;
      bar.mesh.userData.gear.rotation.y += dt * 2.4;

      if (Math.abs(bar.z - Z_PLAYER) < 1.2 && Math.abs(bar.x - this.playerX) < bar.width * 0.48 + squadRad * 0.5) {
        bar.dead = true;
        this.worldGroup.remove(bar.mesh);
        this.hurtSquad(Math.max(2, Math.ceil(this.squad * colLossPct * 1.15)), bar.x);
        this.barricades.splice(i, 1);
        continue;
      }
      if (bar.z > 18) {
        this.worldGroup.remove(bar.mesh);
        this.barricades.splice(i, 1);
      }
    }

    // Update Telegraphed Red Danger Zones (Veteran & Nightmare)
    for (let i = this.dangerZones.length - 1; i >= 0; i--) {
      const dz = this.dangerZones[i];
      dz.timer -= dt;
      const pct = Math.max(0.05, 1 - dz.timer / dz.maxTimer);
      dz.mesh.userData.fillDisc.scale.setScalar(pct);
      dz.mesh.userData.shell.position.y = Math.max(0.3, (1 - pct) * 20);
      if (dz.timer <= 0) {
        this.worldGroup.remove(dz.mesh);
        this.sfx.playExplosion(true);
        this.shake = Math.max(this.shake, 0.65);
        this.spawnImpactRing(dz.x, 0.8, dz.z, 0xff3b5c, dz.radius * 2.1);
        this.spawnParticles(dz.x, 0.9, dz.z, 0xff453a, 24, 1.6);
        this.spawnParticles(dz.x, 0.9, dz.z, 0xfde047, 14, 1.3);
        if (Math.hypot(this.playerX - dz.x, Z_PLAYER - dz.z) < dz.radius + squadRad * 0.55) {
          this.hurtSquad(Math.max(2, Math.ceil(this.squad * colLossPct)), dz.x);
        }
        this.dangerZones.splice(i, 1);
      }
    }

    // Update Lateral Sweeping Sawblades (Nightmare)
    for (let i = this.sawblades.length - 1; i >= 0; i--) {
      const sw = this.sawblades[i];
      sw.z += runSpeed * 0.92 * dt;
      sw.x += sw.vx * dt;
      if (sw.x < -HALF_ROAD + 1.35 || sw.x > HALF_ROAD - 1.35) {
        sw.vx *= -1;
        sw.x = Math.max(-HALF_ROAD + 1.35, Math.min(HALF_ROAD - 1.35, sw.x));
      }
      sw.mesh.position.set(sw.x, 0, sw.z);
      sw.mesh.userData.bladeGroup.rotation.y += dt * 14;
      sw.hitCooldown = Math.max(0, sw.hitCooldown - dt);

      if (sw.hitCooldown <= 0 && Math.abs(sw.z - Z_PLAYER) < 1.35 && Math.abs(sw.x - this.playerX) < sw.radius + squadRad * 0.6) {
        sw.hitCooldown = 0.55;
        this.hurtSquad(Math.max(2, Math.ceil(this.squad * colLossPct)), sw.x);
      }
      if (sw.z > 18) {
        this.worldGroup.remove(sw.mesh);
        this.sawblades.splice(i, 1);
      }
    }

    // Update Enemy Swarms (Enemy River stays in its lane; Blast-Door Damming & Capped Battering; Nightmare Chargers home!)
    this.breachCooldown = Math.max(0, (this.breachCooldown || 0) - dt);
    const hordeLaneX = this.siege ? 0 : LANE_X[this.laneLayout.horde];
    let leftBatterers = 0;
    let rightBatterers = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) { this.enemies.splice(i, 1); continue; }
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      const boost = e.burstBoost || 1.0;
      e.z += (runSpeed * 0.48 + e.speed * boost) * dt;

      // Blast-Door Mini-Arena Damming Physics: swung-in steel wings physically hold & shield the center horde!
      if (this.siege && this.siege.phase === 'active' && Math.abs(e.x) < 2.4) {
        const s = this.siege;
        const halfDoor = e.x < 0 ? s.left : s.right;
        const otherDoor = e.x < 0 ? s.right : s.left;
        if (halfDoor.state === 'damming' && e.z >= s.z - 2.6 && e.z <= s.z + 0.5) {
          // Stop enemy against the steel dam wing & pile up!
          const pileOff = (e.animOff % 1.4) * 1.1;
          if (e.z > s.z - 1.1 - pileOff) e.z = s.z - 1.1 - pileOff;
          if (e.x < 0) leftBatterers += (e.kind === 'knight' ? 1.6 : 1);
          else rightBatterers += (e.kind === 'knight' ? 1.6 : 1);
          if (Math.random() < dt * 1.4) {
            this.spawnParticles(e.x, 1.0, s.z - 0.5, 0xfacc15, 1, 0.55);
          }
          // If only ONE side is dammed, inner enemies gradually funnel around into the open half!
          if (otherDoor.state !== 'damming') {
            e.x += (e.x < 0 ? 1 : -1) * dt * 2.1;
          }
        }
      }

      if (e.kind === 'charger') {
        if (e.z > -45) {
          const dx = this.playerX - e.x;
          e.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 5.6);
        }
      } else if (e.z > -12 && Math.abs(this.playerX - hordeLaneX) < 2.2) {
        // Only lean slightly toward player if player is actually fighting in the Enemy River lane!
        const dx = this.playerX - e.x;
        e.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 1.8);
      }
      if (Math.abs(e.z - Z_PLAYER) < 1.15 && Math.abs(e.x - this.playerX) < e.radius + squadRad * 0.72) {
        e.dead = true;
        if (e.kind === 'charger') {
          this.sfx.playExplosion(false);
          this.spawnImpactRing(e.x, 0.9, Z_PLAYER, 0xf97316, 3.0);
          this.spawnParticles(e.x, 1.0, Z_PLAYER, 0xf97316, 18, 1.4);
          this.hurtSquad(Math.max(3, Math.ceil(this.squad * colLossPct * 0.65)), e.x);
        } else {
          this.hurtSquad(e.dmg, e.x);
        }
        this.enemies.splice(i, 1);
        continue;
      }
      if (e.z > Z_PLAYER + 3.0) {
        // Escalating Line-Breach Pressure: ignoring the Enemy River punishes AFK camping on EVERY difficulty!
        this.enemies.splice(i, 1);
        if (this.mode === 'playing') {
          this.leakedCounter++;
          const breachEvery = this.diff.id === 'arcade' ? 6 : this.diff.id === 'veteran' ? 5 : 4;
          if (this.leakedCounter >= breachEvery && this.breachCooldown <= 0) {
            this.leakedCounter = 0;
            this.breachStreak = (this.breachStreak || 0) + 1;
            this.breachCooldown = 0.55;
            const breachDmg = Math.min(8, 1 + Math.floor(this.breachStreak / 2));
            this.hurtSquad(breachDmg, e.x);
            this.addFloater(e.x, 2.2, Z_PLAYER + 1.2, `LINE BREACHED! -${breachDmg}`, '#ff4769');
          }
        }
      }
    }

    // Apply capped dam battering pressure so swung-in blast doors reliably hold ~9-11s before shattering!
    if (this.siege && this.siege.phase === 'active') {
      const s = this.siege;
      [[s.left, leftBatterers], [s.right, rightBatterers]].forEach(([door, cnt]) => {
        if (door.state === 'damming' && cnt > 0) {
          door.damHp -= Math.min(54, cnt * 6.5) * dt;
          if (door.damHp <= 0) {
            door.state = 'broken';
            this.worldGroup.remove(door.mesh);
            this.sfx.playExplosion(true);
            this.shake = Math.max(this.shake, 0.85);
            this.spawnParticles(door.hingeX, 1.4, s.z, 0xff4757, 28, 1.7);
            this.spawnImpactRing(door.hingeX, 1.3, s.z, 0xff3b5c, 5.2);
            this.addFloater(door.hingeX, 3.0, s.z, 'DAM SHATTERED!', '#ff3b5c');
            for (const em of this.enemies) {
              if (!em.dead && Math.abs(em.x) < 2.5 && em.z < s.z + 0.8) em.burstBoost = 1.5;
            }
          }
        }
      });
    }

    // Update Boss — Relentlessly Advances Down Bridge + Firepower Slowdown + TNT Stagger + Telegraphed Melee Cleave!
    if (this.boss) {
      const b = this.boss;
      b.hitFlash = Math.max(0, b.hitFlash - dt);
      b.laserHitCd = Math.max(0, b.laserHitCd - dt);
      b.fireSuppress = Math.max(0, b.fireSuppress - dt * 0.85);
      b.stunTimer = Math.max(0, b.stunTimer - dt);
      b.vulnerableTimer = Math.max(0, b.vulnerableTimer - dt);

      if (b.cleaveState === 'windup') {
        // Telegraphed close-range Melee Cleave!
        b.cleaveTimer -= dt;
        const pct = Math.min(1, Math.max(0.05, 1 - b.cleaveTimer / 0.92));
        this.bossCleaveZone.visible = true;
        this.bossCleaveZone.position.set(b.cleaveX, 0, Z_PLAYER - 0.6);
        this.bossCleaveZone.userData.fill.scale.set(1, pct, 1);

        if (b.cleaveTimer <= 0) {
          this.bossCleaveZone.visible = false;
          this.sfx.playExplosion(true);
          this.shake = 1.05;
          this.spawnImpactRing(b.cleaveX, 1.0, Z_PLAYER, 0xff2b4a, 6.2);
          this.spawnParticles(b.cleaveX, 1.2, Z_PLAYER, 0xff453a, 34, 1.8);
          if (b.mesh.userData.atkAction) b.mesh.userData.atkAction.reset().play();

          const halfW = this.bossCleaveZone.userData.width * 0.5;
          if (Math.abs(this.playerX - b.cleaveX) < halfW + squadRad * 0.35) {
            // Brutal melee hit!
            const cleaveLoss = Math.max(4, Math.ceil(this.squad * Math.max(0.28, colLossPct * 1.35)));
            this.hurtSquad(cleaveLoss, b.cleaveX);
            this.addFloater(this.playerX, 2.9, Z_PLAYER, 'CRUSHED BY CLEAVE!', '#ff3b5c');
            b.z = Math.max(-24, b.z - 12);
            b.cleaveState = 'march';
          } else {
            // Clean dodge -> Boss is winded & exposed for 1.5x damage!
            b.vulnerableTimer = 2.2;
            b.cleaveState = 'recover';
            b.cleaveTimer = 2.2;
            this.addFloater(b.x, 4.0, b.z, 'DODGED! EXPOSED 1.5× DMG!', '#fde047');
          }
        }
      } else if (b.cleaveState === 'recover') {
        b.cleaveTimer -= dt;
        if (b.cleaveTimer <= 0) {
          // Leap back to resume march
          b.z = Math.max(-28, b.z - 14);
          b.cleaveState = 'march';
          this.spawnImpactRing(b.x, 1.0, b.z, 0xff5a36, 3.8);
        }
      } else if (b.stunTimer <= 0) {
        // Active forward march — slowed by sustained gunfire (fireSuppress) and accelerated in Phase 2!
        const speedMult = (b.phase2 ? 1.32 : 1.0) * (1 - b.fireSuppress * 0.58);
        const fastEntry = b.z < -28 ? 9.5 : b.marchSpeed * speedMult;
        b.z += fastEntry * dt;

        // Lateral strafe toward/around player while marching
        b.x += b.vx * dt;
        const maxBossX = HALF_ROAD - 2.3;
        if (b.x > maxBossX || b.x < -maxBossX) {
          b.vx *= -1;
          b.x = Math.max(-maxBossX, Math.min(maxBossX, b.x));
        }

        // Trigger telegraphed Melee Cleave once Boss reaches player's front line!
        if (b.z >= Z_PLAYER - 4.2) {
          b.z = Z_PLAYER - 4.2;
          b.cleaveState = 'windup';
          b.cleaveTimer = 0.92;
          // Aim cleave on the half of the bridge where the player currently stands
          b.cleaveX = this.playerX >= 0 ? HALF_ROAD * 0.42 : -HALF_ROAD * 0.42;
          this.bossLaser.visible = false;
          b.laserState = 'idle';
          this.sfx.playWarning();
          this.addFloater(b.cleaveX, 3.2, Z_PLAYER - 2, 'CLEAVE! DODGE SIDE!', '#ff3b5c');
        }

        // Periodic Counterplay Explosive TNT Barrels right in Boss's path!
        b.tntTimer -= dt;
        if (b.tntTimer <= 0 && b.z < -4) {
          b.tntTimer = b.phase2 ? 4.2 : 5.6;
          const tx = Math.max(-HALF_ROAD + 1.8, Math.min(HALF_ROAD - 1.8, b.x + (Math.random() - 0.5) * 3.0));
          const tz = b.z + 3.2;
          const hp = Math.round(34 * (1 + (this.stage - 1) * 0.45));
          const m = createHorizontalBarrelMesh(hp, 'nuke', null, 'STUN TNT');
          m.position.set(tx, 0, tz);
          this.worldGroup.add(m);
          this.barrels.push({ x: tx, z: tz, hp, maxHp: hp, radius: 1.05, rewardType: 'nuke', weaponId: null, label: 'STUN TNT', mesh: m, bounce: 0, dead: false });
        }

        // Ranged salvos + minions while approaching
        if (b.z > -36 && b.z < -4) {
          b.attackTimer -= dt;
          if (b.attackTimer <= 0) {
            b.attackTimer = b.phase2 ? Math.max(1.2, 1.9 - this.stage * 0.1) : Math.max(1.6, 2.5 - this.stage * 0.12);
            const lanes = [-3.4, 0, 3.4];
            const safe = Math.floor(Math.random() * 3);
            lanes.forEach((lx, idx) => {
              if (idx === safe) return;
              const orb = new THREE.Mesh(
                new THREE.SphereGeometry(0.65, 12, 10),
                new THREE.MeshBasicMaterial({ color: 0xff3b5c })
              );
              orb.position.set(lx, 1.0, b.z + 2.0);
              this.worldGroup.add(orb);
              this.enemyShots.push({ x: lx, z: b.z + 2.0, vz: 20 + this.stage * 2 + (b.phase2 ? 5 : 0), radius: 0.7, mesh: orb });
            });
            this.spawnEnemyFormation(b.z - 3, 'raider', 5 + this.stage * 2);
            if (b.mesh.userData.atkAction) b.mesh.userData.atkAction.reset().play();

            if (b.phase2) {
              this.spawnDangerZone(this.playerX, Z_PLAYER, 1.15, 2.0);
              if (this.diff.id === 'nightmare') {
                this.spawnDangerZone(-this.playerX * 0.6, Z_PLAYER, 1.25, 1.9);
              }
            }
          }
        }

        // Boss Phase 2 Sweeping Bridge Laser (only while mid-bridge so it never overlaps cleave!)
        if (b.phase2 && b.z < -5) {
          b.laserTimer -= dt;
          if (b.laserState === 'idle' && b.laserTimer <= 0) {
            b.laserState = 'charge';
            b.laserTimer = 0.85;
            b.laserDir = this.playerX >= 0 ? -1 : 1;
            b.laserX = -b.laserDir * 4.2;
            this.sfx.playWarning();
            this.addFloater(b.x, 3.6, b.z, 'LASER SWEEP!', '#ff3b5c');
          } else if (b.laserState === 'charge') {
            this.bossLaser.visible = true;
            this.bossLaser.position.set(b.laserX, 0, b.z + 1.5);
            this.bossLaser.scale.set(0.28, 0.28, 1);
            if (b.laserTimer <= 0) {
              b.laserState = 'fire';
              b.laserTimer = 2.0;
              this.sfx.playExplosion(false);
            }
          } else if (b.laserState === 'fire') {
            b.laserX += b.laserDir * 4.2 * dt;
            this.bossLaser.visible = true;
            this.bossLaser.position.set(b.laserX, 0, b.z + 1.5);
            this.bossLaser.scale.set(1.1, 1.1, 1);
            if (b.laserHitCd <= 0 && Math.abs(this.playerX - b.laserX) < 0.9 + squadRad * 0.45) {
              b.laserHitCd = 0.45;
              this.hurtSquad(Math.max(2, Math.ceil(this.squad * colLossPct * 0.65)), b.laserX);
            }
            if (b.laserTimer <= 0) {
              b.laserState = 'idle';
              b.laserTimer = 4.2;
              this.bossLaser.visible = false;
            }
          }
        }
      }

      b.mesh.position.set(b.x, 0, b.z);
      if (b.mesh.userData.mixer && b.stunTimer <= 0) {
        const animRate = b.cleaveState === 'recover' ? 0.35 : (b.phase2 ? 1.45 : 1.0);
        b.mesh.userData.mixer.update(dt * animRate);
      }
      b.mesh.scale.setScalar(1 + (b.hitFlash > 0 ? 0.04 : 0));

      const pct = Math.max(0, (b.hp / b.maxHp) * 100);
      document.getElementById('bossHpFill').style.width = `${pct}%`;
      const statusSuffix = b.vulnerableTimer > 0 ? ' · EXPOSED 1.5×!' : b.stunTimer > 0 ? ' · STUNNED!' : '';
      document.getElementById('bossHpText').textContent = `${Math.ceil(Math.max(0, b.hp)).toLocaleString()} / ${b.maxHp.toLocaleString()}${statusSuffix}`;
    }

    // Update Boss Projectiles
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const s = this.enemyShots[i];
      s.z += s.vz * dt;
      s.mesh.position.z = s.z;
      if (Math.abs(s.z - Z_PLAYER) < 1.2 && Math.abs(s.x - this.playerX) < s.radius + squadRad * 0.65) {
        this.worldGroup.remove(s.mesh);
        this.detonateArea(s.x, s.z, 2.2, 0, 0xff3b5c);
        this.hurtSquad(Math.max(2, Math.ceil(this.squad * colLossPct * 0.85)), s.x);
        this.enemyShots.splice(i, 1);
        continue;
      }
      if (s.z > 18) {
        this.worldGroup.remove(s.mesh);
        this.enemyShots.splice(i, 1);
      }
    }

    // Update VFX (Particles, Impact Rings, Floaters)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 18 * dt;
      if (p.y < 0.12) { p.y = 0.12; p.vy *= -0.35; }
      p.z += p.vz * dt;
      p.rx += dt * 7;
      p.ry += dt * 5;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.impactRings.length - 1; i >= 0; i--) {
      const r = this.impactRings[i];
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      const s = 0.4 + r.maxScale * t;
      r.sprite.scale.set(s, s, 1);
      r.sprite.material.opacity = Math.max(0, 1 - t);
      if (r.life <= 0) {
        this.worldGroup.remove(r.sprite);
        r.sprite.material.dispose();
        this.impactRings.splice(i, 1);
      }
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.sprite.position.y += dt * 2.4;
      f.sprite.material.opacity = Math.max(0, f.life / f.maxLife);
      if (f.life <= 0) {
        this.worldGroup.remove(f.sprite);
        f.tex.dispose();
        f.sprite.material.dispose();
        this.floaters.splice(i, 1);
      }
    }

    // Sync Instanced Meshes + Squad + Camera
    this.syncSquadVisuals(dt);
    this.syncInstancedVisuals();
    this.updateHUD();
  }

  runDirector() {
    // Special tactical events layered onto the 3-Lane Top War Siege flow!
    const p = this.waveStep % 4;
    this.waveStep++;
    const hordeX = LANE_X[this.laneLayout.horde];

    if (p === 0) {
      // Drop a red explosive TNT drum inside the Enemy River for chain-reaction satisfaction!
      const tx = hordeX + (Math.random() - 0.5) * 1.8;
      const hp = Math.round(30 * (1 + (this.stage - 1) * 0.55) * this.diff.enemyHpMult);
      const m = createHorizontalBarrelMesh(hp, 'nuke', null, 'BOOM!');
      m.position.set(tx, 0, -76);
      this.worldGroup.add(m);
      this.barrels.push({ x: tx, z: -76, hp, maxHp: hp, radius: 1.0, rewardType: 'nuke', weaponId: null, label: 'BOOM!', mesh: m, bounce: 0, dead: false });
      this.directorTimer = 4.6;
    } else if (p === 1) {
      if (this.diff.sawblades) this.spawnSawblade(Z_SPAWN);
      else this.spawnEnemyRiverRow(-78);
      this.directorTimer = 4.8;
    } else if (p === 2) {
      if (this.diff.chargers) this.spawnChargerPack(Z_SPAWN);
      else {
        // Armored knight surge inside Enemy River!
        for (let z = -76; z >= -82; z -= 2.8) this.spawnEnemyRiverRow(z);
      }
      this.directorTimer = 5.0;
    } else {
      // Skull barricade inside Enemy River lane
      const hp = Math.round(90 * (1 + (this.stage - 1) * 0.8) * this.diff.enemyHpMult);
      const m = createBarricadeMesh(hp);
      m.position.set(hordeX, 0, -82);
      this.worldGroup.add(m);
      this.barricades.push({ x: hordeX, z: -82, width: 3.6, hp, maxHp: hp, mesh: m, dead: false });
      this.directorTimer = 5.2;
    }
  }

  syncSquadVisuals(dt) {
    const vis = Math.min(this.squad, MAX_VISIBLE_SOLDIERS);
    const spread = Math.min(1.35, 0.45 + Math.sqrt(vis) * 0.16);
    const bank = -Math.max(-0.22, Math.min(0.22, this.playerVx * 0.02));

    for (let i = 0; i < MAX_VISIBLE_SOLDIERS; i++) {
      const m = this.soldierPool[i];
      if (i >= vis) { m.visible = false; continue; }
      m.visible = true;
      const off = this.soldierOffsets[i];
      const sx = Math.max(-HALF_ROAD + 0.5, Math.min(HALF_ROAD - 0.5, this.playerX + off.x * spread));
      const sz = Z_PLAYER + off.z * spread;
      m.position.set(sx, 0, sz);
      m.rotation.z = bank;
      if (m.userData.mixer) {
        m.userData.mixer.update(dt);
      }
    }

    // Badge cleanly hovering right above squad
    this.squadBadge.position.set(this.playerX, 2.55, Z_PLAYER + 0.4);
    this.squadBadge.visible = this.squad > 0;

    // Shield/Overdrive Aura Ring
    if (this.shields > 0 || this.overdriveActive > 0) {
      this.shieldRing.visible = true;
      this.shieldRing.position.set(this.playerX, 0.08, Z_PLAYER);
      const rScale = 0.75 + spread * 0.95;
      this.shieldRing.scale.setScalar(rScale);
      this.shieldRing.material.color.setHex(this.overdriveActive > 0 ? 0xfde047 : 0x38e8ff);
    } else {
      this.shieldRing.visible = false;
    }

    // Subtle dynamic camera follow + screen shake (Desktop 16:9 vs Mobile Portrait for 3-Lane Bridge!)
    const camShakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const camShakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.6 : 0;
    const baseY = IS_MOBILE ? 23.0 : 18.4;
    const baseZ = IS_MOBILE ? 29.8 : 25.4;
    const lookZ = IS_MOBILE ? -9.2 : -7.8;
    this.camera.position.x += (this.playerX * (IS_MOBILE ? 0.16 : 0.22) - this.camera.position.x) * Math.min(1, dt * 6) + camShakeX;
    this.camera.position.y = baseY + camShakeY;
    this.camera.position.z = baseZ;
    this.camera.lookAt(this.playerX * 0.12, 0.3, lookZ);
  }

  syncInstancedVisuals() {
    const d = this._dummy;
    const col = this._tmpColor;

    // 1. Raiders, Armored Knights & Fast Chargers
    let rIdx = 0;
    let kIdx = 0;
    let cIdx = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const bob = Math.abs(Math.sin(this.time * (e.kind === 'charger' ? 18 : 11) + e.animOff)) * 0.16;
      d.position.set(e.x, bob, e.z);
      d.rotation.set(0, Math.sin(this.time * 9 + e.animOff) * 0.1, 0);
      const sc = e.hitFlash > 0 ? 1.12 : 1.0;
      d.scale.setScalar(sc);
      d.updateMatrix();
      if (e.kind === 'knight' && kIdx < MAX_KNIGHTS) {
        this.knightInst.setMatrixAt(kIdx++, d.matrix);
      } else if (e.kind === 'charger' && cIdx < MAX_CHARGERS) {
        this.chargerInst.setMatrixAt(cIdx++, d.matrix);
      } else if (rIdx < MAX_RAIDERS) {
        this.raiderInst.setMatrixAt(rIdx++, d.matrix);
      }
    }
    this.raiderInst.count = rIdx;
    this.raiderInst.instanceMatrix.needsUpdate = true;
    this.knightInst.count = kIdx;
    this.knightInst.instanceMatrix.needsUpdate = true;
    this.chargerInst.count = cIdx;
    this.chargerInst.instanceMatrix.needsUpdate = true;

    // 2. Bullets
    let bIdx = 0;
    for (const b of this.bullets) {
      if (bIdx >= MAX_BULLETS) break;
      d.position.set(b.x, b.y, b.z);
      d.rotation.set(0, Math.atan2(b.vx, b.vz), 0);
      d.scale.set(b.rad / 0.11, b.rad / 0.11, b.len / 1.85);
      d.updateMatrix();
      this.bulletInst.setMatrixAt(bIdx, d.matrix);
      this.bulletInst.setColorAt(bIdx, col.setHex(b.color));
      bIdx++;
    }
    this.bulletInst.count = bIdx;
    this.bulletInst.instanceMatrix.needsUpdate = true;
    if (this.bulletInst.instanceColor) this.bulletInst.instanceColor.needsUpdate = true;

    // 3. Particles
    let pIdx = 0;
    for (const p of this.particles) {
      if (pIdx >= MAX_PARTICLES) break;
      const fade = Math.max(0.05, p.life / p.maxLife);
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.rx, p.ry, 0);
      d.scale.setScalar(p.size * fade);
      d.updateMatrix();
      this.particleInst.setMatrixAt(pIdx, d.matrix);
      this.particleInst.setColorAt(pIdx, col.setHex(p.color));
      pIdx++;
    }
    this.particleInst.count = pIdx;
    this.particleInst.instanceMatrix.needsUpdate = true;
    if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;
  }

  // =========================================================================
  // UI, OVERLAYS & STAGE TRANSITIONS
  // =========================================================================
  hideAllOverlays() {
    ['titleOverlay', 'pauseOverlay', 'perkOverlay', 'gameOverOverlay'].forEach((id) => {
      document.getElementById(id).classList.add('hidden');
    });
  }

  showBanner(text, color = '#38e8ff', duration = 1.6) {
    const el = document.getElementById('banner');
    el.textContent = text;
    el.style.color = color;
    el.classList.add('show');
    clearTimeout(this._bannerTo);
    this._bannerTo = setTimeout(() => el.classList.remove('show'), duration * 1000);
  }

  syncBestUI() {
    const tier = this.bestStats[this.difficultyId] || defaultTierBest();
    document.getElementById('bestTierLabel').textContent = this.diff.name;
    document.getElementById('bestScore').textContent = tier.score.toLocaleString();
    document.getElementById('bestStage').textContent = tier.stage;
    document.getElementById('bestSquad').textContent = tier.squad;
  }

  commitBest() {
    const tier = this.bestStats[this.difficultyId] || defaultTierBest();
    let changed = false;
    if (Math.floor(this.score) > tier.score) { tier.score = Math.floor(this.score); changed = true; }
    if (this.stage > tier.stage) { tier.stage = this.stage; changed = true; }
    if (this.peakSquad > tier.squad) { tier.squad = this.peakSquad; changed = true; }
    this.bestStats[this.difficultyId] = tier;
    if (changed) { saveBest(this.bestStats); this.syncBestUI(); }
  }

  openPerkPicker() {
    this.mode = 'perk';
    this.commitBest();
    document.getElementById('perkBadge').textContent = `STAGE ${this.stage} CLEARED`;
    const chosen = [...PERKS].sort(() => Math.random() - 0.5).slice(0, 3);
    const grid = document.getElementById('perkGrid');
    grid.innerHTML = '';
    chosen.forEach((pk) => {
      const card = document.createElement('div');
      card.className = 'perk-card';
      card.innerHTML = `<div class="perk-icon">${pk.icon}</div><div><div class="perk-title">${pk.title}</div><div class="perk-desc">${pk.desc}</div></div>`;
      card.onclick = () => {
        pk.apply(this);
        this.sfx.playPowerup();
        this.advanceStage();
      };
      grid.appendChild(card);
    });
    document.getElementById('perkOverlay').classList.remove('hidden');
  }

  advanceStage() {
    this.stage++;
    this.stageProgress = 0;
    this.bossActive = false;
    this.bossSpawned = false;
    this.stageClearDelay = 0;
    this.baseSpeed = Math.min(22, 14.5 + (this.stage - 1) * 1.4);

    // Clear remaining stage props but keep player's squad & companion vehicles!
    for (const p of this.gatePairs) this.worldGroup.remove(p.left.mesh, p.right.mesh);
    for (const d of this.dominoGates) this.worldGroup.remove(d.mesh);
    for (const br of this.barrels) this.worldGroup.remove(br.mesh);
    for (const bar of this.barricades) this.worldGroup.remove(bar.mesh);
    for (const s of this.enemyShots) this.worldGroup.remove(s.mesh);
    for (const dz of this.dangerZones) this.worldGroup.remove(dz.mesh);
    for (const sw of this.sawblades) this.worldGroup.remove(sw.mesh);
    this.gatePairs = [];
    this.dominoGates = [];
    this.barrels = [];
    this.barricades = [];
    this.dangerZones = [];
    this.sawblades = [];
    this.enemies = [];
    this.enemyShots = [];
    this.leakedCounter = 0;
    this.siege = null;
    this.siegeTriggered = false;
    // Occasional Blast-Door Siege: never back-to-back, guaranteed at least once every 3 stages, ~50% otherwise!
    const stagesSince = this.stage - this.lastSiegeStage;
    if (this.lastSiegeStage === this.stage - 1) this.stageHasSiege = false;
    else if (stagesSince >= 3) this.stageHasSiege = true;
    else this.stageHasSiege = Math.random() < 0.50;
    if (this.bossLaser) this.bossLaser.visible = false;
    if (this.bossCleaveZone) this.bossCleaveZone.visible = false;
    document.getElementById('bossBar').classList.remove('active');

    this.applyStageTheme(this.stage);
    this.waveStep = 0;
    this.directorTimer = 4.2;
    this.hordeTimer = 0.5;
    this.containerTimer = 2.0;
    this.hideAllOverlays();
    this.mode = 'playing';
    const theme = STAGE_THEMES[(this.stage - 1) % STAGE_THEMES.length];
    this.showBanner(`STAGE ${this.stage} · ${this.laneLayout.hint}`, '#fde047', 2.4);
    this.seedStage3Lanes();
    this.cg.gameplayStart();
    this.refreshBanners();
  }

  reviveSquadWithAd() {
    if (this.revivedThisRun || this.mode !== 'gameover') return;
    const btn = document.getElementById('btnReviveAd');
    const msg = document.getElementById('reviveAdMsg');
    if (btn) btn.disabled = true;
    if (msg) msg.textContent = 'Loading rewarded video…';

    this.cg.requestRewardedAd({
      onPause: () => this._pauseForAd(),
      onResume: () => this._resumeAfterAd(),
      onReward: () => {
        this.revivedThisRun = true;
        if (msg) msg.textContent = '';
        this.hideAllOverlays();
        this.squad = Math.max(15, this.squad + 15);
        this.shields += 2;
        this.overdriveActive = 3.5; // Brief golden invincibility shield on revive!
        // Clear immediate threats right on top of the player
        for (const s of this.enemyShots) this.worldGroup.remove(s.mesh);
        this.enemyShots = [];
        for (const dz of this.dangerZones) this.worldGroup.remove(dz.mesh);
        this.dangerZones = [];
        for (const e of this.enemies) {
          if (!e.dead && e.z > -14) e.dead = true;
        }
        this.updateSquadBadge();
        this.mode = 'playing';
        this.showBanner('SQUAD REVIVED · +15 TROOPS!', '#fde047', 1.8);
        this.cg.gameplayStart();
      },
      onFail: (reason) => {
        this.mode = 'gameover';
        if (msg) msg.textContent = reason || 'Ad unavailable right now — tap Run It Back!';
        if (btn) btn.disabled = false;
      }
    });
  }

  triggerGameOver() {
    if (this.mode === 'gameover') return;
    this.mode = 'gameover';
    this.sfx.musicIntense = false;
    this.cg.gameplayStop();
    this.commitBest();
    saveArmory(this.armory);
    this.sfx.playExplosion(true);
    document.getElementById('goScore').textContent = Math.floor(this.score).toLocaleString();
    document.getElementById('goStage').textContent = this.stage;
    document.getElementById('goKills').textContent = this.kills.toLocaleString();
    document.getElementById('goPeakSquad').textContent = this.peakSquad;
    const goCoins = document.getElementById('goCoins');
    if (goCoins) goCoins.textContent = this.runCoins.toLocaleString();
    this.renderArmoryUI();
    document.getElementById('bossBar').classList.remove('active');
    const reviveBtn = document.getElementById('btnReviveAd');
    const reviveMsg = document.getElementById('reviveAdMsg');
    if (reviveMsg) reviveMsg.textContent = '';
    if (reviveBtn) {
      const canRevive = !this.revivedThisRun && this.cg.shouldShowBannerSlots;
      reviveBtn.style.display = canRevive ? '' : 'none';
      reviveBtn.disabled = false;
    }
    document.getElementById('gameOverOverlay').classList.remove('hidden');
  }

  updateHUD() {
    document.getElementById('hudSquad').textContent = this.squad;
    document.getElementById('hudScore').textContent = Math.floor(this.score).toLocaleString();
    document.getElementById('hudKills').textContent = this.kills.toLocaleString();
    const hudCoins = document.getElementById('hudCoins');
    if (hudCoins) hudCoins.textContent = this.armory.coins.toLocaleString();

    const theme = STAGE_THEMES[(this.stage - 1) % STAGE_THEMES.length];
    const diffPill = document.getElementById('hudDiffBadge');
    if (diffPill) {
      diffPill.textContent = this.diff.badge;
      diffPill.style.color = this.diff.color;
      diffPill.style.borderColor = this.diff.color;
    }
    document.getElementById('hudStageName').textContent = `STAGE ${this.stage} · ${theme.name}`;
    document.getElementById('hudStagePct').textContent = this.bossActive ? 'BOSS FIGHT' : this.siege ? 'SIEGE LOCKDOWN' : `${Math.floor(this.stageProgress)}%`;
    const prog = document.getElementById('hudProgress');
    prog.style.width = `${this.bossActive ? 100 : this.stageProgress}%`;
    prog.classList.toggle('boss', this.bossActive);

    document.getElementById('hudWeapon').textContent = this.weapon.name;
    document.getElementById('hudWeaponLv').textContent = `LV ${this.weaponLevel}`;
    document.getElementById('hudDmg').textContent = Math.round(this.weapon.dmg * this.damageMult);
    document.getElementById('hudRate').textContent = `${this.fireRateMult.toFixed(2)}x`;
    document.getElementById('hudShield').textContent = this.shields;
    let vehTxt = `${this.vehicles.length}`;
    if (this.vehicles.length > 0 && Number.isFinite(this.diff.vehicleFuel)) {
      const minFuel = Math.ceil(Math.min(...this.vehicles.map((v) => v.fuel)));
      vehTxt += ` (${minFuel}s)`;
    }
    document.getElementById('hudVehicles').textContent = vehTxt;

    const odPct = this.overdriveActive > 0 ? Math.round((this.overdriveActive / 6.5) * 100) : Math.floor(this.overdrive);
    const odPctEl = document.getElementById('hudOdPct');
    const odFillEl = document.getElementById('hudOdFill');
    const odCardEl = document.getElementById('odCard');
    const odHintEl = document.getElementById('hudOdHint');
    const ready = this.overdrive >= 100 && this.overdriveActive <= 0;
    if (odPctEl) odPctEl.textContent = this.overdriveActive > 0 ? 'ACTIVE!' : `${odPct}%`;
    if (odFillEl) odFillEl.style.width = `${odPct}%`;
    if (odCardEl) odCardEl.classList.toggle('ready', ready || this.overdriveActive > 0);
    if (odHintEl) {
      odHintEl.textContent =
        this.overdriveActive > 0 ? '2.2x FIRE RATE + INVINCIBLE' : ready ? (IS_MOBILE ? 'TAP OVERDRIVE!' : 'PRESS SPACE OR RIGHT-CLICK!') : 'Shoot enemies & barrels to charge';
    }
    const mobileOdBtn = document.getElementById('btnMobileOd');
    if (mobileOdBtn) {
      mobileOdBtn.classList.toggle('ready', ready);
      mobileOdBtn.classList.toggle('active', this.overdriveActive > 0);
      mobileOdBtn.textContent = this.overdriveActive > 0 ? `ACTIVE ${Math.ceil(this.overdriveActive)}s` : ready ? '⚡ OVERDRIVE!' : `⚡ ${odPct}%`;
    }
  }

  // =========================================================================
  // INPUT & LOOP
  // =========================================================================
  screenXToWorldX(clientX) {
    const nx = (clientX / window.innerWidth) * 2 - 1;
    return Math.max(-HALF_ROAD + 0.8, Math.min(HALF_ROAD - 0.8, nx * HALF_ROAD * 1.45));
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      clearTimeout(this._resizeAdTo);
      this._resizeAdTo = setTimeout(() => this.refreshBanners(), 400);
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.keys.left = true; this.usingKeyboard = true; }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.keys.right = true; this.usingKeyboard = true; }
      if (e.code === 'Space') {
        e.preventDefault();
        if (this.mode === 'title' || this.mode === 'gameover') this.start();
        else if (this.mode === 'playing') this.activateOverdrive();
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.mode === 'playing') {
          this.mode = 'paused';
          this.cg.gameplayStop();
          document.getElementById('pauseOverlay').classList.remove('hidden');
        } else if (this.mode === 'paused') {
          this.mode = 'playing';
          this.hideAllOverlays();
          this.cg.gameplayStart();
        }
      }
      if (e.code === 'KeyM') this.toggleMute();
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
    });

    if (IS_MOBILE) {
      // 1:1 Relative Thumb-Drag Steering anywhere on canvas (thumb never covers squad!)
      const onTouchStart = (e) => {
        this.sfx.init();
        if (this.mode !== 'playing') return;
        const t = e.touches ? e.touches[0] : e;
        this.pointerDown = true;
        this.usingKeyboard = false;
        this.touchAnchorX = t.clientX;
        this.touchStartPlayerX = this.playerX;
        this.pointerWorldX = this.playerX;
      };
      const onTouchMove = (e) => {
        if (!this.pointerDown || this.mode !== 'playing') return;
        if (e.cancelable) e.preventDefault();
        const t = e.touches ? e.touches[0] : e;
        const dxPx = t.clientX - this.touchAnchorX;
        const worldDelta = (dxPx / Math.max(260, window.innerWidth)) * (ROAD_W * 1.38);
        this.pointerWorldX = Math.max(-HALF_ROAD + 0.8, Math.min(HALF_ROAD - 0.8, this.touchStartPlayerX + worldDelta));
      };
      const onTouchEnd = () => { this.pointerDown = false; };

      this.canvas.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd);
      this.canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') onTouchStart(e); });
      window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') onTouchMove(e); });
      window.addEventListener('pointerup', onTouchEnd);
    } else {
      this.canvas.addEventListener('pointerdown', (e) => {
        this.sfx.init();
        if (e.button === 2) { this.activateOverdrive(); return; }
        this.pointerDown = true;
        this.usingKeyboard = false;
        this.pointerWorldX = this.screenXToWorldX(e.clientX);
      });
      window.addEventListener('pointermove', (e) => {
        if (this.mode !== 'playing') return;
        if (this.inputMode === 'follow' || this.pointerDown) {
          this.usingKeyboard = false;
          this.pointerWorldX = this.screenXToWorldX(e.clientX);
        }
      });
      window.addEventListener('pointerup', () => { this.pointerDown = false; });
    }
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    const mobileOdBtn = document.getElementById('btnMobileOd');
    if (mobileOdBtn) {
      mobileOdBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sfx.init();
        this.activateOverdrive();
      });
    }

    document.getElementById('btnStart').onclick = () => this.start();
    document.getElementById('btnRetry').onclick = () => {
      // Natural midgame transition on retry (CrazyGames SDK auto-throttles ad frequency!)
      this.cg.requestMidgameAd({
        onPause: () => this._pauseForAd(),
        onResume: () => this._resumeAfterAd(),
        onDone: () => this.start()
      });
    };
    const reviveBtn = document.getElementById('btnReviveAd');
    if (reviveBtn) reviveBtn.onclick = () => this.reviveSquadWithAd();
    const goMainMenu = () => {
      this.cg.gameplayStop();
      this.commitBest();
      this.resetState();
      this.mode = 'title';
      this.hideAllOverlays();
      document.getElementById('bossBar').classList.remove('active');
      document.getElementById('titleOverlay').classList.remove('hidden');
      this.syncBestUI();
      this.renderArmoryUI();
    };
    document.getElementById('btnChangeDiff').onclick = goMainMenu;
    document.getElementById('btnMainMenuPause').onclick = goMainMenu;
    document.querySelectorAll('.diff-card').forEach((card) => {
      card.onclick = () => this.setDifficulty(card.dataset.diff);
    });
    document.getElementById('btnResume').onclick = () => { this.mode = 'playing'; this.hideAllOverlays(); this.cg.gameplayStart(); };
    document.getElementById('btnRestartPause').onclick = () => this.start();
    document.getElementById('btnPause').onclick = () => {
      if (this.mode === 'playing') { this.mode = 'paused'; this.cg.gameplayStop(); document.getElementById('pauseOverlay').classList.remove('hidden'); }
      else if (this.mode === 'paused') { this.mode = 'playing'; this.hideAllOverlays(); this.cg.gameplayStart(); }
    };
    const musicBtn = document.getElementById('btnMusic');
    if (musicBtn) musicBtn.onclick = () => this.toggleMusic();
    const muteBtn = document.getElementById('btnMute');
    if (muteBtn) muteBtn.onclick = () => this.toggleMute();
    const inputBtn = document.getElementById('btnInputMode');
    if (inputBtn) {
      inputBtn.onclick = () => {
        this.inputMode = this.inputMode === 'follow' ? 'drag' : 'follow';
        inputBtn.textContent = this.inputMode === 'follow' ? 'Mouse: Follow' : 'Mouse: Drag';
      };
    }
  }

  toggleMusic() {
    this.sfx.musicMuted = !this.sfx.musicMuted;
    const btn = document.getElementById('btnMusic');
    if (btn) btn.textContent = IS_MOBILE ? (this.sfx.musicMuted ? '🔇🎵' : '🎵') : (this.sfx.musicMuted ? '🎵 Off' : '🎵 On');
  }

  toggleMute() {
    this.sfx.muted = !this.sfx.muted;
    const btn = document.getElementById('btnMute');
    if (btn) btn.textContent = IS_MOBILE ? (this.sfx.muted ? '🔇' : '🔊') : (this.sfx.muted ? 'SFX: Off' : 'SFX: On');
  }

  _loop(ts) {
    requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

window.__gatebreaker = new Gatebreaker3D();
