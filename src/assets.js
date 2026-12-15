import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const MODEL_MANIFEST = {
  soldier:       'assets/models/mini-characters/soldier.glb',
  zombie:        'assets/models/graveyard/zombie.glb',
  skeleton:      'assets/models/graveyard/skeleton.glb',
  knight:        'assets/models/mini-dungeon/knight.glb',
  orc_boss:      'assets/models/mini-dungeon/orc_boss.glb',
  shield:        'assets/models/mini-dungeon/shield.glb',
  sword:         'assets/models/mini-dungeon/sword.glb',
  barrel:        'assets/models/pirate/barrel.glb',
  cannon:        'assets/models/pirate/cannon.glb',
  car_scout:     'assets/models/car/car_scout.glb',
  car_police:    'assets/models/car/car_police.glb',
  blaster_rifle: 'assets/models/blaster/blaster_rifle.glb',
  blaster_heavy: 'assets/models/blaster/blaster_heavy.glb',
  blaster_rail:  'assets/models/blaster/blaster_rail.glb',
  blaster_rocket:'assets/models/blaster/blaster_rocket.glb',
  pine_tall:     'assets/models/nature/pine_tall.glb',
  pine_default:  'assets/models/nature/pine_default.glb',
  rock_large:    'assets/models/nature/rock_large.glb',
  cactus:        'assets/models/nature/cactus.glb'
};

export const ASSETS = {
  ready: false,
  gltfs: {}
};

// Preload all 19 CC0 Kenney .glb assets (~1.69 MB total) with live progress callback
export async function loadAllAssets(onProgress) {
  const loader = new GLTFLoader();
  const entries = Object.entries(MODEL_MANIFEST);
  let loaded = 0;

  await Promise.all(
    entries.map(([key, url]) =>
      new Promise((resolve) => {
        loader.load(
          url,
          (gltf) => {
            // Enable shadow casting & crisp sRGB textures across every mesh
            gltf.scene.traverse((obj) => {
              if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
                if (obj.material && obj.material.map) {
                  obj.material.map.colorSpace = THREE.SRGBColorSpace;
                }
              }
            });
            ASSETS.gltfs[key] = gltf;
            loaded++;
            if (onProgress) onProgress(loaded / entries.length);
            resolve();
          },
          undefined,
          (err) => {
            console.warn(`Asset fallback for ${key}:`, err);
            loaded++;
            if (onProgress) onProgress(loaded / entries.length);
            resolve();
          }
        );
      })
    )
  );

  ASSETS.ready = true;
}

// Clone a rigged animated character properly (preserving Skeleton bindings!)
export function cloneRiggedGLB(key) {
  const gltf = ASSETS.gltfs[key];
  if (!gltf) return null;
  const scene = SkeletonUtils.clone(gltf.scene);
  scene.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
    }
  });
  return { scene, animations: gltf.animations || [] };
}

// Clone a static prop/vehicle/weapon .glb and auto-normalize height & ground to y = 0
export function clonePropGLB(key, targetHeight = 1.0) {
  const gltf = ASSETS.gltfs[key];
  if (!gltf) return null;
  const clone = gltf.scene.clone(true);
  clone.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const wrapper = new THREE.Group();
  const s = targetHeight / Math.max(0.01, size.y);
  clone.scale.setScalar(s);
  clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  wrapper.add(clone);
  return wrapper;
}

// Extract merged static BufferGeometry + textured MeshStandardMaterial from a .glb character for 300+ InstancedMesh swarms!
export function extractInstancedMeshData(key, targetHeight = 1.35, tintHex = null) {
  const gltf = ASSETS.gltfs[key];
  if (!gltf) return null;

  gltf.scene.updateMatrixWorld(true);
  const parts = [];
  let sharedMap = null;

  gltf.scene.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      g.applyMatrix4(obj.matrixWorld);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (obj.material && obj.material.map && !sharedMap) {
        sharedMap = obj.material.map;
      }
      parts.push(g);
    }
  });

  if (parts.length === 0) return null;

  let totalVerts = 0;
  for (const g of parts) totalVerts += g.attributes.position.count;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (const g of parts) {
    const count = g.attributes.position.count;
    positions.set(g.attributes.position.array, offset * 3);
    normals.set(g.attributes.normal.array, offset * 3);
    if (g.attributes.uv) {
      uvs.set(g.attributes.uv.array, offset * 2);
    }
    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  // Auto-normalize height and ground at y = 0
  merged.computeBoundingBox();
  const box = merged.boundingBox;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const s = targetHeight / Math.max(0.01, size.y);
  merged.translate(-center.x, -box.min.y, -center.z);
  merged.scale(s, s, s);
  merged.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    map: sharedMap || null,
    color: tintHex !== null ? tintHex : 0xffffff,
    roughness: 0.58,
    metalness: 0.12
  });

  return { geometry: merged, material: mat };
}
