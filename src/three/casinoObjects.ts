import * as THREE from 'three';

export type CasinoObjectId = 'roulette' | 'chips' | 'dice' | 'cards';
export type VaultFinishId = 'classic' | 'cobalt' | 'cyber';

export interface VaultFinishTheme {
  id: VaultFinishId;
  label: string;
  primaryMetal: number;
  woodOrBase: number;
  feltColor: number;
  accentColor: number;
  emissiveColor: number;
  emissiveIntensity: number;
}

export const VAULT_FINISHES: Record<VaultFinishId, VaultFinishTheme> = {
  classic: {
    id: 'classic',
    label: 'Mahogany & Gold',
    primaryMetal: 0xd4a843,
    woodOrBase: 0x3b1f17,
    feltColor: 0x0f3828,
    accentColor: 0x991b1b,
    emissiveColor: 0x000000,
    emissiveIntensity: 0,
  },
  cobalt: {
    id: 'cobalt',
    label: 'Platinum & Cobalt',
    primaryMetal: 0xcbd5e1,
    woodOrBase: 0x1e293b,
    feltColor: 0x172554,
    accentColor: 0x2563eb,
    emissiveColor: 0x000000,
    emissiveIntensity: 0,
  },
  cyber: {
    id: 'cyber',
    label: 'Cyber Neon 2077',
    primaryMetal: 0x22d3ee,
    woodOrBase: 0x0f0724,
    feltColor: 0x1e1b4b,
    accentColor: 0xd946ef,
    emissiveColor: 0x0e7490,
    emissiveIntensity: 0.35,
  },
};

export const CASINO_OBJECT_META: Record<
  CasinoObjectId,
  {title: string; actionLabel: string; subtitle: string}
> = {
  roulette: {
    title: 'European Roulette Rotor',
    actionLabel: 'Spin Wheel',
    subtitle: 'Mahogany lathe bowl, brass turret & 37-pocket rotor',
  },
  chips: {
    title: 'High-Roller Chip Stack',
    actionLabel: 'Shuffle Stack',
    subtitle: 'Weighted clay-composite chips with brass dealer puck',
  },
  dice: {
    title: 'Precision Acrylic Dice',
    actionLabel: 'Tumble Dice',
    subtitle: 'Beveled ruby dice with flush inlaid brass pips',
  },
  cards: {
    title: 'Royal Blackjack Hand',
    actionLabel: 'Flip Cards',
    subtitle: 'Double-sided linen cards on brushed brass stand',
  },
};

const WHEEL_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];
const RED_SET = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

function createRouletteRotorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#111614';
  ctx.fillRect(0, 0, size, size);

  const count = WHEEL_NUMBERS.length;
  const step = (Math.PI * 2) / count;

  for (let i = 0; i < count; i++) {
    const num = WHEEL_NUMBERS[i];
    const start = i * step - Math.PI / 2;
    const end = start + step;
    const isZero = num === 0;
    const isRed = RED_SET.has(num);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 480, start, end);
    ctx.closePath();
    ctx.fillStyle = isZero ? '#059669' : isRed ? '#991B1B' : '#141918';
    ctx.fill();

    // Inner pocket band
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 340, start, end);
    ctx.closePath();
    ctx.fillStyle = isZero ? '#065F46' : isRed ? '#7F1D1D' : '#0B0F0E';
    ctx.fill();

    // Gold fret lines
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(start) * 230, cy + Math.sin(start) * 230);
    ctx.lineTo(cx + Math.cos(start) * 485, cy + Math.sin(start) * 485);
    ctx.strokeStyle = '#D4A843';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Number label
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + step / 2 + Math.PI / 2);
    ctx.fillStyle = '#FAF8F5';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 0, -412);
    ctx.restore();
  }

  // Concentric brass rings
  [482, 340, 232].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#E5B952';
    ctx.lineWidth = 7;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createChipFaceTexture(
  value: number,
  rimHex: string,
  centerHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = rimHex;
  ctx.fillRect(0, 0, size, size);

  // Dashed edge spots
  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.fillStyle = i % 2 === 0 ? '#FAF8F5' : '#D4A843';
    ctx.fillRect(-18, -252, 36, 54);
  }
  ctx.restore();

  // Inner clay ring
  ctx.beginPath();
  ctx.arc(c, c, 178, 0, Math.PI * 2);
  ctx.fillStyle = centerHex;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#D4A843';
  ctx.stroke();

  // Value text
  ctx.fillStyle = '#FAF8F5';
  ctx.font = 'bold 92px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`$${value}`, c, c - 10);

  ctx.fillStyle = '#E5B952';
  ctx.font = 'bold 26px "Fraunces", serif';
  ctx.fillText('UNION ROYALE', c, c + 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDealerPuckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(c, c, 210, 0, Math.PI * 2);
  ctx.strokeStyle = '#D4A843';
  ctx.lineWidth = 14;
  ctx.stroke();

  ctx.fillStyle = '#0B0F0E';
  ctx.font = 'bold 74px "Fraunces", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEALER', c, c - 14);

  ctx.fillStyle = '#8C681F';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText('UNION ROYALE', c, c + 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCardFaceTexture(
  rank: string,
  suit: string,
  isRed: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 720;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#D4A843';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const color = isRed ? '#B91C1C' : '#141414';
  ctx.fillStyle = color;
  ctx.font = 'bold 84px "Fraunces", serif';
  ctx.textAlign = 'left';
  ctx.fillText(rank, 52, 114);
  ctx.font = '68px sans-serif';
  ctx.fillText(suit, 54, 184);

  ctx.save();
  ctx.translate(w - 52, h - 114);
  ctx.rotate(Math.PI);
  ctx.font = 'bold 84px "Fraunces", serif';
  ctx.fillText(rank, 0, 0);
  ctx.font = '68px sans-serif';
  ctx.fillText(suit, 2, 70);
  ctx.restore();

  ctx.font = '210px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit, w / 2, h / 2 + 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCardBackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 720;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F3828';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#D4A843';
  ctx.lineWidth = 14;
  ctx.strokeRect(26, 26, w - 52, h - 52);
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  ctx.strokeStyle = 'rgba(212, 168, 67, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 76; y < h - 76; y += 36) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(w - 64, y);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 84, 0, Math.PI * 2);
  ctx.fillStyle = '#0B0F0E';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#D4A843';
  ctx.stroke();

  ctx.fillStyle = '#E5B952';
  ctx.font = 'bold 68px "Fraunces", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UR', w / 2, h / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildDisplayPlinth(finish: VaultFinishTheme): THREE.Group {
  const group = new THREE.Group();
  group.name = 'plinth';

  const baseMat = new THREE.MeshStandardMaterial({
    color: finish.woodOrBase,
    roughness: 0.45,
    metalness: 0.15,
  });
  baseMat.userData.role = 'wood';

  const feltMat = new THREE.MeshStandardMaterial({
    color: finish.feltColor,
    roughness: 0.92,
    metalness: 0.02,
  });
  feltMat.userData.role = 'felt';

  const brassMat = new THREE.MeshStandardMaterial({
    color: finish.primaryMetal,
    roughness: 0.2,
    metalness: 0.9,
    emissive: finish.emissiveColor,
    emissiveIntensity: finish.emissiveIntensity * 0.4,
  });
  brassMat.userData.role = 'metal';

  const plinthBody = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.95, 0.34, 64), baseMat);
  plinthBody.position.y = -0.17;
  plinthBody.receiveShadow = true;
  group.add(plinthBody);

  const feltTop = new THREE.Mesh(new THREE.CylinderGeometry(2.46, 2.46, 0.04, 64), feltMat);
  feltTop.position.y = 0.01;
  feltTop.receiveShadow = true;
  group.add(feltTop);

  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.055, 20, 72), brassMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.01;
  group.add(trimRing);

  return group;
}

export function buildRouletteWheelGroup(
  finish: VaultFinishTheme,
  maxAnisotropy: number
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'roulette-root';

  const woodMat = new THREE.MeshStandardMaterial({
    color: finish.woodOrBase,
    roughness: 0.38,
    metalness: 0.12,
  });
  woodMat.userData.role = 'wood';

  const brassMat = new THREE.MeshStandardMaterial({
    color: finish.primaryMetal,
    roughness: 0.16,
    metalness: 0.92,
    emissive: finish.emissiveColor,
    emissiveIntensity: finish.emissiveIntensity,
  });
  brassMat.userData.role = 'metal';

  const feltMat = new THREE.MeshStandardMaterial({
    color: finish.feltColor,
    roughness: 0.85,
    metalness: 0.05,
  });
  feltMat.userData.role = 'felt';

  // 1. Sculpted Lathe Mahogany Bowl
  const bowlProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.92, 0.0),
    new THREE.Vector2(2.05, 0.16),
    new THREE.Vector2(1.98, 0.56),
    new THREE.Vector2(1.75, 0.62),
    new THREE.Vector2(1.52, 0.38),
    new THREE.Vector2(1.42, 0.2),
    new THREE.Vector2(0.0, 0.2),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlProfile, 64);
  const bowlMesh = new THREE.Mesh(bowlGeo, woodMat);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  bowlMesh.userData = {baseY: 0, explodeOffset: 0};
  root.add(bowlMesh);

  // 2. Outer Brass Rim Torus
  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.06, 20, 72), brassMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 0.6;
  rimMesh.userData = {baseY: 0.6, explodeOffset: 0.25};
  root.add(rimMesh);

  // 3. Instanced Diamond Ball Deflectors along track
  const diamondGeo = new THREE.OctahedronGeometry(0.055, 0);
  const deflectors = new THREE.InstancedMesh(diamondGeo, brassMat, 8);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    dummy.position.set(Math.cos(a) * 1.66, 0.44, Math.sin(a) * 1.66);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1.4, 0.6, 0.7);
    dummy.updateMatrix();
    deflectors.setMatrixAt(i, dummy.matrix);
  }
  deflectors.instanceMatrix.needsUpdate = true;
  deflectors.computeBoundingSphere();
  deflectors.userData = {baseY: 0, explodeOffset: 0.35};
  root.add(deflectors);

  // 4. Spinning Rotor Assembly
  const rotorGroup = new THREE.Group();
  rotorGroup.name = 'rotor';
  rotorGroup.position.y = 0.26;
  rotorGroup.userData = {baseY: 0.26, explodeOffset: 0.75};

  const rotorTex = createRouletteRotorTexture(maxAnisotropy);
  const rotorDiscMat = new THREE.MeshStandardMaterial({
    map: rotorTex,
    roughness: 0.35,
    metalness: 0.25,
  });
  const rotorDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 64), rotorDiscMat);
  rotorDisc.receiveShadow = true;
  rotorGroup.add(rotorDisc);

  // Inner felt cone
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.22, 48), feltMat);
  cone.position.y = 0.14;
  rotorGroup.add(cone);

  // 5. Turned Brass Turret & Crossbars
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.46, 32), brassMat);
  spindle.position.y = 0.3;
  spindle.castShadow = true;
  rotorGroup.add(spindle);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), brassMat);
  finial.position.y = 0.56;
  rotorGroup.add(finial);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 12), brassMat);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = (i * Math.PI) / 2;
    arm.position.y = 0.42;
    rotorGroup.add(arm);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), brassMat);
    const angle = (i * Math.PI) / 2;
    knob.position.set(Math.cos(angle) * 0.38, 0.42, Math.sin(angle) * 0.38);
    rotorGroup.add(knob);
  }

  root.add(rotorGroup);

  // 6. Ivory Ball Orbit Pivot
  const ballOrbit = new THREE.Group();
  ballOrbit.name = 'ball-orbit';
  ballOrbit.position.y = 0.43;
  ballOrbit.userData = {baseY: 0.43, explodeOffset: 1.25};

  const ballMat = new THREE.MeshPhysicalMaterial({
    color: 0xfaf8f5,
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 24), ballMat);
  ball.position.set(1.52, 0, 0);
  ball.castShadow = true;
  ballOrbit.add(ball);
  root.add(ballOrbit);

  return root;
}

export function buildChipStackGroup(
  finish: VaultFinishTheme,
  maxAnisotropy: number
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'chips-root';

  const specs = [
    {value: 500, rim: '#4C1D95', center: '#2E1065'},
    {value: 500, rim: '#4C1D95', center: '#2E1065'},
    {value: 100, rim: '#18181B', center: '#09090B'},
    {value: 100, rim: '#18181B', center: '#09090B'},
    {value: 25, rim: '#065F46', center: '#022C22'},
    {value: 25, rim: '#065F46', center: '#022C22'},
    {value: 10, rim: '#991B1B', center: '#450A0A'},
  ];

  specs.forEach((spec, idx) => {
    const faceTex = createChipFaceTexture(spec.value, spec.rim, spec.center, maxAnisotropy);
    const sideMat = new THREE.MeshStandardMaterial({
      color: spec.rim,
      roughness: 0.45,
      metalness: 0.1,
    });
    const capMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.38,
      metalness: 0.15,
    });

    const chipGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.12, 48);
    const chipMesh = new THREE.Mesh(chipGeo, [sideMat, capMat, capMat]);
    const y = 0.07 + idx * 0.132;
    const jitterX = Math.sin(idx * 1.9) * 0.05;
    const jitterZ = Math.cos(idx * 2.3) * 0.05;
    chipMesh.position.set(jitterX, y, jitterZ);
    chipMesh.rotation.y = idx * 0.55;
    chipMesh.castShadow = true;
    chipMesh.receiveShadow = true;
    chipMesh.userData = {
      baseY: y,
      baseX: jitterX,
      baseZ: jitterZ,
      explodeOffset: idx * 0.18,
      chipIndex: idx,
    };
    root.add(chipMesh);
  });

  // Top Brass-Collared Dealer Button
  const dealerTex = createDealerPuckTexture(maxAnisotropy);
  const brassCollarMat = new THREE.MeshStandardMaterial({
    color: finish.primaryMetal,
    roughness: 0.18,
    metalness: 0.92,
    emissive: finish.emissiveColor,
    emissiveIntensity: finish.emissiveIntensity,
  });
  brassCollarMat.userData.role = 'metal';

  const dealerCapMat = new THREE.MeshStandardMaterial({
    map: dealerTex,
    roughness: 0.25,
    metalness: 0.08,
  });

  const puckGroup = new THREE.Group();
  const puckY = 0.07 + specs.length * 0.132 + 0.08;
  puckGroup.position.set(0.02, puckY, -0.02);
  puckGroup.userData = {
    baseY: puckY,
    baseX: 0.02,
    baseZ: -0.02,
    explodeOffset: 1.5,
    chipIndex: specs.length,
  };

  const puckCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.16, 48),
    [brassCollarMat, dealerCapMat, dealerCapMat]
  );
  puckCore.castShadow = true;
  puckGroup.add(puckCore);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 16, 48), brassCollarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.075;
  puckGroup.add(collar);

  root.add(puckGroup);
  return root;
}

function createRoundedDieGeometry(size = 0.88): THREE.ExtrudeGeometry {
  const half = size * 0.38;
  const r = size * 0.12;
  const shape = new THREE.Shape();
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size * 0.76,
    bevelEnabled: true,
    bevelThickness: size * 0.12,
    bevelSize: size * 0.12,
    bevelSegments: 4,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

function buildSingleDie(
  finish: VaultFinishTheme,
  dieIndex: number
): THREE.Group {
  const dieGroup = new THREE.Group();
  const bodyGeo = createRoundedDieGeometry(0.88);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: finish.accentColor,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: finish.emissiveColor,
    emissiveIntensity: finish.emissiveIntensity * 0.5,
  });
  bodyMat.userData.role = 'accent';

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  dieGroup.add(bodyMesh);

  const pipMat = new THREE.MeshStandardMaterial({
    color: 0xfaf8f5,
    roughness: 0.25,
    metalness: 0.2,
  });
  const pipGeo = new THREE.SphereGeometry(0.068, 16, 16);

  // Face coordinates at ±0.445
  const d = 0.445;
  const s = 0.21;
  const facePips: Array<{normal: [number, number, number]; coords: Array<[number, number]>}> = [
    // +Y = 1
    {normal: [0, 1, 0], coords: [[0, 0]]},
    // -Y = 6
    {
      normal: [0, -1, 0],
      coords: [
        [-s, -s],
        [-s, 0],
        [-s, s],
        [s, -s],
        [s, 0],
        [s, s],
      ],
    },
    // +Z = 2
    {
      normal: [0, 0, 1],
      coords: [
        [-s, -s],
        [s, s],
      ],
    },
    // -Z = 5
    {
      normal: [0, 0, -1],
      coords: [
        [-s, -s],
        [-s, s],
        [0, 0],
        [s, -s],
        [s, s],
      ],
    },
    // +X = 3
    {
      normal: [1, 0, 0],
      coords: [
        [-s, -s],
        [0, 0],
        [s, s],
      ],
    },
    // -X = 4
    {
      normal: [-1, 0, 0],
      coords: [
        [-s, -s],
        [-s, s],
        [s, -s],
        [s, s],
      ],
    },
  ];

  facePips.forEach(({normal: [nx, ny, nz], coords}) => {
    coords.forEach(([u, v]) => {
      const pip = new THREE.Mesh(pipGeo, pipMat);
      if (ny !== 0) {
        pip.position.set(u, ny * d, v);
        pip.scale.set(1, 0.35, 1);
      } else if (nz !== 0) {
        pip.position.set(u, v, nz * d);
        pip.scale.set(1, 1, 0.35);
      } else {
        pip.position.set(nx * d, u, v);
        pip.scale.set(0.35, 1, 1);
      }
      dieGroup.add(pip);
    });
  });

  const baseX = dieIndex === 0 ? -0.68 : 0.68;
  const baseZ = dieIndex === 0 ? 0.14 : -0.18;
  dieGroup.position.set(baseX, 0.45, baseZ);
  dieGroup.rotation.set(0, dieIndex === 0 ? 0.25 : -0.45, 0);
  dieGroup.userData = {
    baseY: 0.45,
    baseX,
    baseZ,
    explodeOffset: dieIndex === 0 ? 0.2 : 0.75,
    dieIndex,
  };
  return dieGroup;
}

export function buildDicePairGroup(finish: VaultFinishTheme): THREE.Group {
  const root = new THREE.Group();
  root.name = 'dice-root';
  root.add(buildSingleDie(finish, 0));
  root.add(buildSingleDie(finish, 1));
  return root;
}

export function buildCardFanGroup(
  finish: VaultFinishTheme,
  maxAnisotropy: number
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'cards-root';

  const brassMat = new THREE.MeshStandardMaterial({
    color: finish.primaryMetal,
    roughness: 0.18,
    metalness: 0.92,
    emissive: finish.emissiveColor,
    emissiveIntensity: finish.emissiveIntensity,
  });
  brassMat.userData.role = 'metal';

  // Brass display rail pedestal
  const railBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.48), brassMat);
  railBase.position.y = 0.08;
  railBase.castShadow = true;
  railBase.receiveShadow = true;
  railBase.userData = {baseY: 0.08, explodeOffset: 0};
  root.add(railBase);

  const backTex = createCardBackTexture(maxAnisotropy);
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: 0.4,
    metalness: 0.1,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xe5e2da,
    roughness: 0.6,
    metalness: 0.05,
  });

  const cards = [
    {rank: 'K', suit: '♥', red: true, x: -0.68, z: -0.06, rotZ: 0.24},
    {rank: 'A', suit: '♠', red: false, x: 0, z: 0.02, rotZ: 0.0},
    {rank: 'Q', suit: '♦', red: true, x: 0.68, z: 0.1, rotZ: -0.24},
  ];

  cards.forEach((c, idx) => {
    const frontTex = createCardFaceTexture(c.rank, c.suit, c.red, maxAnisotropy);
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.35,
      metalness: 0.06,
    });

    const cardGeo = new THREE.BoxGeometry(0.95, 1.36, 0.026);
    const cardMesh = new THREE.Mesh(cardGeo, [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      frontMat,
      backMat,
    ]);
    const y = 0.86;
    cardMesh.position.set(c.x, y, c.z);
    cardMesh.rotation.set(-0.12, 0, c.rotZ);
    cardMesh.castShadow = true;
    cardMesh.userData = {
      baseY: y,
      baseX: c.x,
      baseZ: c.z,
      baseRotZ: c.rotZ,
      explodeOffset: 0.35 + idx * 0.25,
      cardIndex: idx,
    };
    root.add(cardMesh);
  });

  return root;
}

export function applyFinishToGroup(group: THREE.Object3D, finish: VaultFinishTheme) {
  group.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      const role = mat.userData?.role;
      if (role === 'metal') {
        mat.color.setHex(finish.primaryMetal);
        mat.emissive.setHex(finish.emissiveColor);
        mat.emissiveIntensity = finish.emissiveIntensity;
      } else if (role === 'wood') {
        mat.color.setHex(finish.woodOrBase);
      } else if (role === 'felt') {
        mat.color.setHex(finish.feltColor);
      } else if (role === 'accent') {
        mat.color.setHex(finish.accentColor);
        mat.emissive.setHex(finish.emissiveColor);
        mat.emissiveIntensity = finish.emissiveIntensity * 0.5;
      }
    });
  });
}

export function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.roughnessMap) std.roughnessMap.dispose();
        if (std.normalMap) std.normalMap.dispose();
        m.dispose();
      });
    }
  });
}
