import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// 1. Sunlit Concrete Highway Road Texture (Image #1 / #3 style)
export function createRoadTexture(variant = 'asphalt') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  if (variant === 'stone') {
    // Pale sunlit citadel flagstones (Image #2)
    ctx.fillStyle = '#c8bfb5';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++) {
      const y = row * 32;
      const offset = (row % 2) * 32;
      for (let col = -1; col < 9; col++) {
        const x = col * 64 + offset;
        const shade = 190 + ((row * 17 + col * 31) % 24) - 12;
        ctx.fillStyle = `rgb(${shade + 8}, ${shade + 2}, ${shade - 5})`;
        ctx.fillRect(x + 2, y + 2, 60, 28);
      }
    }
    // Subtle weathering noise
    for (let i = 0; i < 4500; i++) {
      const v = Math.random() > 0.5 ? 255 : 90;
      ctx.fillStyle = `rgba(${v},${v},${v},0.05)`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    // Subtle 3-lane stone border & dividers
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(14, 0, 8, 512);
    ctx.fillRect(490, 0, 8, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(168, y, 8, 52);
      ctx.fillRect(336, y, 8, 52);
    }
  } else if (variant === 'sandroad') {
    // Warm sunlit sandy-tan 3-lane track
    ctx.fillStyle = '#dfc396';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,245,220,0.08)' : 'rgba(135,95,55,0.08)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(14, 0, 8, 512);
    ctx.fillRect(490, 0, 8, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(168, y, 8, 52);
      ctx.fillRect(336, y, 8, 52);
    }
  } else {
    // Warm sunlit grey asphalt 3-lane bridge
    ctx.fillStyle = '#928f8c';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle longitudinal wear bands in each of the 3 lanes
    ctx.fillStyle = 'rgba(65, 62, 60, 0.11)';
    ctx.fillRect(38, 0, 110, 512);
    ctx.fillRect(201, 0, 110, 512);
    ctx.fillRect(364, 0, 110, 512);

    // Concrete grain noise
    for (let i = 0; i < 8500; i++) {
      const a = Math.random() * 0.08;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(240,238,232,${a})` : `rgba(40,38,36,${a})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Crisp white outer edge lines + two dashed 3-lane dividers
    ctx.fillStyle = 'rgba(246, 247, 250, 0.85)';
    ctx.fillRect(14, 0, 8, 512);
    ctx.fillRect(490, 0, 8, 512);
    for (let y = 18; y < 512; y += 104) {
      ctx.fillRect(167, y, 10, 56);
      ctx.fillRect(335, y, 10, 56);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 2. Flanking Terrain Texture (Desert Sand / Forest Floor / Water / Basalt)
export function createTerrainTexture(variant = 'desert') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  if (variant === 'desert') {
    ctx.fillStyle = '#c59e72';
    ctx.fillRect(0, 0, 512, 512);
    // Soft wind-blown sand ripples
    for (let y = 0; y < 512; y += 16) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 16);
      grad.addColorStop(0, 'rgba(242, 212, 168, 0.14)');
      grad.addColorStop(0.5, 'rgba(130, 92, 54, 0.08)');
      grad.addColorStop(1, 'rgba(242, 212, 168, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, 512, 16);
    }
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,235,200,0.06)' : 'rgba(110,76,42,0.06)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
  } else if (variant === 'forest') {
    ctx.fillStyle = '#6c7c48';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(145,168,95,0.12)' : 'rgba(55,68,36,0.12)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
    }
  } else if (variant === 'water') {
    ctx.fillStyle = '#6899b5';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(220,245,255,0.16)' : 'rgba(55,95,125,0.14)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 44 + Math.random() * 60, 4);
    }
  } else {
    // Basalt volcanic canyon
    ctx.fillStyle = '#473c3a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 35; i++) {
      ctx.strokeStyle = 'rgba(255, 108, 36, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const sx = Math.random() * 512;
      const sy = Math.random() * 512;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (Math.random() - 0.5) * 140, sy + (Math.random() - 0.5) * 140);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 3. Detailed Wooden Barrel Stave + Iron Hoop Texture (Image #1 style!)
export function createWoodBarrelTexture(isExplosive = false) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  if (isExplosive) {
    // Red steel TNT hazard barrel
    const bg = ctx.createLinearGradient(0, 0, 512, 0);
    bg.addColorStop(0, '#961522');
    bg.addColorStop(0.5, '#e8293b');
    bg.addColorStop(1, '#961522');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Yellow/black hazard bands
    const drawBand = (y, h) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, y, 512, h);
      ctx.fillStyle = '#18181b';
      for (let x = -64; x < 576; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 24, y);
        ctx.lineTo(x + 6, y + h);
        ctx.lineTo(x - 18, y + h);
        ctx.closePath();
        ctx.fill();
      }
    };
    drawBand(36, 44);
    drawBand(432, 44);

    // Dark iron ribs
    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 478, 512, 34);
  } else {
    // Rich oak planks running around cylinder height (Y) -> mapped along horizontal barrel length
    const planks = 12;
    const pw = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const x = i * pw;
      const tone = (i % 3) * 10 - 10;
      ctx.fillStyle = `rgb(${168 + tone}, ${112 + tone}, ${62 + tone})`;
      ctx.fillRect(x, 0, pw, 512);

      // Wood grain streaks
      ctx.fillStyle = 'rgba(72, 38, 14, 0.22)';
      for (let g = 0; g < 10; g++) {
        ctx.fillRect(x + Math.random() * pw, 0, 2 + Math.random() * 2, 512);
      }

      // Plank seam groove
      ctx.fillStyle = '#3b210d';
      ctx.fillRect(x, 0, 3, 512);
      ctx.fillStyle = 'rgba(255, 224, 175, 0.22)';
      ctx.fillRect(x + 3, 0, 2, 512);
    }

    // Brushed steel barrel hoops near both rims (matching Image #1!)
    const drawHoop = (y, h) => {
      const grad = ctx.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, '#444b57');
      grad.addColorStop(0.35, '#8c96a6');
      grad.addColorStop(0.65, '#596270');
      grad.addColorStop(1, '#2a303a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, 512, h);

      // Rivets
      ctx.fillStyle = '#cbd5e1';
      for (let x = 22; x < 512; x += 64) {
        ctx.beginPath();
        ctx.arc(x, y + h * 0.5, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawHoop(14, 48);
    drawHoop(450, 48);
    drawHoop(125, 24);
    drawHoop(363, 24);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4. Bold Cartoon Outlined Text Texture for Barrels, Gates & Barricades (Images #1 & #3)
export function drawOutlinedBadge(canvas, mainText, subText = '', options = {}) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (options.bgFill) {
    ctx.fillStyle = options.bgFill;
    ctx.fillRect(0, 0, w, h);
  }

  if (options.borderColor) {
    ctx.strokeStyle = options.borderColor;
    ctx.lineWidth = options.borderWidth || 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const mainSize = options.mainSize || 138;
  const cy = subText ? h * 0.42 : h * 0.52;
  ctx.font = `900 ${mainSize}px 'Impact', 'Segoe UI Black', 'Arial Black', sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = options.strokeWidth || 20;
  ctx.strokeStyle = '#09111f';
  ctx.strokeText(mainText, w * 0.5, cy);
  ctx.fillStyle = options.mainColor || '#ffffff';
  ctx.fillText(mainText, w * 0.5, cy);

  if (subText) {
    const subSize = options.subSize || 42;
    ctx.font = `900 ${subSize}px 'Segoe UI', 'Arial Black', sans-serif`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#09111f';
    ctx.strokeText(subText, w * 0.5, h * 0.78);
    ctx.fillStyle = options.subColor || '#e0f7ff';
    ctx.fillText(subText, w * 0.5, h * 0.78);
  }
}

// 5. Steel Barricade with Cartoon Skull (Image #3 style)
export function createBarricadeTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  // Gunmetal armor slab
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#78859c');
  g.addColorStop(0.5, '#59657a');
  g.addColorStop(1, '#3d4657');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Border rivets
  ctx.fillStyle = '#9aa8bf';
  for (let x = 24; x < 500; x += 48) {
    ctx.beginPath(); ctx.arc(x, 22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, 234, 6, 0, Math.PI * 2); ctx.fill();
  }

  // Cartoon skull emblem in center
  ctx.save();
  ctx.translate(256, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, -14, 54, Math.PI * 0.85, Math.PI * 2.15);
  ctx.lineTo(36, 46);
  ctx.lineTo(-36, 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eyes & nose
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(-20, -12, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(20, -12, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-8, 22); ctx.lineTo(8, 22); ctx.closePath(); ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 6. Soft Radial Glow Texture for impact rings & plasma tracers
export function createGlowRingTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 42, 128, 128, 122);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(130,225,255,0.85)');
  g.addColorStop(0.76, 'rgba(255,255,255,1.0)');
  g.addColorStop(1, 'rgba(56,210,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 7. Corrugated Golden/Ochre Shipping Container Texture (Top War style!)
export function createContainerTexture(accent = 'gold') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  const palettes = {
    gold:  { base: '#c48f32', hi: '#e6b756', lo: '#7d5514', frame: '#61410e' },
    teal:  { base: '#258199', hi: '#45b2cf', lo: '#164f5e', frame: '#0f3842' },
    red:   { base: '#b82a34', hi: '#e64956', lo: '#6e141b', frame: '#4a0d12' }
  };
  const p = palettes[accent] || palettes.gold;

  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, 512, 512);

  // Corrugated steel vertical ribs
  const ribW = 24;
  for (let x = 28; x < 484; x += ribW) {
    const g = ctx.createLinearGradient(x, 0, x + ribW, 0);
    g.addColorStop(0, p.lo);
    g.addColorStop(0.32, p.hi);
    g.addColorStop(0.68, p.base);
    g.addColorStop(1, p.lo);
    ctx.fillStyle = g;
    ctx.fillRect(x, 28, ribW - 2, 456);
  }

  // Heavy outer steel container frame + corner castings
  ctx.strokeStyle = p.frame;
  ctx.lineWidth = 32;
  ctx.strokeRect(16, 16, 480, 480);

  // Inner highlight bevel
  ctx.strokeStyle = 'rgba(255,245,215,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, 444, 444);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 8. Industrial Gunmetal Blast-Door Texture with Yellow/Black Hazard Stripes!
export function createBlastDoorTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  // Heavy gunmetal steel body
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#647082');
  g.addColorStop(0.45, '#4c5666');
  g.addColorStop(1, '#313845');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle vertical steel plate seam & cross bracing
  ctx.strokeStyle = 'rgba(15,23,42,0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 34, 488, 188);
  ctx.beginPath();
  ctx.moveTo(256, 34); ctx.lineTo(256, 222);
  ctx.stroke();

  // Rivets along steel frame
  ctx.fillStyle = '#9aa8bd';
  for (let x = 28; x < 496; x += 44) {
    ctx.beginPath(); ctx.arc(x, 48, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, 208, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Bold yellow & black hazard chevron bars top and bottom
  const drawHazardBar = (y, h) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, 512, h);
    ctx.clip();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, y, 512, h);
    ctx.fillStyle = '#111827';
    for (let x = -40; x < 560; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 22, y);
      ctx.lineTo(x + 6, y + h);
      ctx.lineTo(x - 16, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  drawHazardBar(0, 28);
  drawHazardBar(228, 28);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
