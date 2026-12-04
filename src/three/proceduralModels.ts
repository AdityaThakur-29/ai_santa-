import * as THREE from 'three';

/**
 * Procedural CanvasTexture generator for the 3D Parchment Letter sitting on the user's table.
 */
export class DynamicLetterTexture {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public texture: THREE.CanvasTexture;

  constructor(maxAnisotropy = 4) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 640;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;
    this.updateText('');
  }

  public updateText(wishText: string): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#FDF6E2');
    grad.addColorStop(0.5, '#F7E8C4');
    grad.addColorStop(1, '#EDD6A4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    ctx.fillStyle = '#991B1B';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('LETTER TO SANTA CLAUS', 46, 72);

    ctx.fillStyle = '#1E293B';
    ctx.font = 'italic bold 28px Georgia, serif';
    ctx.fillText('Dear Santa AI,', 46, 122);

    ctx.strokeStyle = 'rgba(180, 130, 70, 0.28)';
    ctx.lineWidth = 1.5;
    for (let y = 172; y <= 520; y += 38) {
      ctx.beginPath();
      ctx.moveTo(46, y);
      ctx.lineTo(w - 46, y);
      ctx.stroke();
    }

    const displayWish =
      wishText.trim().length > 0
        ? wishText
        : 'Write your wish on the table or in the chat on the right, then press Send to fold into the Santa Sock...';

    ctx.fillStyle = wishText.trim().length > 0 ? '#0F172A' : '#78716C';
    ctx.font =
      wishText.trim().length > 0 ? '600 22px Georgia, serif' : 'italic 20px Georgia, serif';

    const words = displayWish.split(/\s+/);
    let line = '';
    let y = 165;
    const maxWidth = w - 96;

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && i > 0) {
        ctx.fillText(line, 48, y);
        line = words[i] + ' ';
        y += 38;
        if (y > 515) break;
      } else {
        line = testLine;
      }
    }
    if (y <= 515) {
      ctx.fillText(line, 48, y);
    }

    ctx.fillStyle = '#991B1B';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('For the Fireplace Santa Sock', 48, 578);

    ctx.beginPath();
    ctx.arc(w - 82, 565, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.strokeStyle = '#F5C451';
    ctx.lineWidth = 3;
    ctx.stroke();

    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}

/**
 * 0. Cozy 3D Christmas House Interior with a True See-Through Glass Window
 * Back wall has an actual open cutout at x ∈ [-2.3, +1.3], y ∈ [2.2, 5.4], z = -4.2
 * so when Santa's Cart rides past outside the window (z = -5.5), you clearly see Santa peek inside through the window!
 */
export function createHouseInteriorGroup(): {
  houseGroup: THREE.Group;
  fireEmberMesh: THREE.Mesh;
} {
  const houseGroup = new THREE.Group();
  houseGroup.name = 'CozyChristmasHouse';

  // 1. Warm Hardwood Oak Floor Inside the House
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x3b1f0e,
    roughness: 0.55,
    metalness: 0.06,
  });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 16), floorMat);
  floorMesh.position.set(0, -0.1, 3.6);
  floorMesh.receiveShadow = true;
  houseGroup.add(floorMesh);

  // Exterior Snowy Yard Outside the Window (z < -4.2)
  const snowYard = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.2, 18),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.85 })
  );
  snowYard.position.set(0, -0.12, -13.2);
  snowYard.receiveShadow = true;
  houseGroup.add(snowYard);

  // Exterior Pine Trees & Full Moon Outside the Window
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 20, 20),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 1.6,
    })
  );
  moonMesh.position.set(-3.2, 7.6, -15);
  houseGroup.add(moonMesh);

  const extPineMat = new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.8 });
  [-6.5, -3.8, 1.8, 4.8].forEach((px, idx) => {
    const pTree = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.2, 10), extPineMat);
    pTree.position.set(px, 2.0, -9.2 - (idx % 2) * 1.8);
    houseGroup.add(pTree);
  });

  // 2. Festive Crimson & Gold Woven Living Room Rug
  const rugTrim = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 0.03, 9.0),
    new THREE.MeshStandardMaterial({ color: 0xf5c451, roughness: 0.7 })
  );
  rugTrim.position.set(0, 0.015, 1.8);
  rugTrim.receiveShadow = true;
  houseGroup.add(rugTrim);

  const rugCenter = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.04, 8.4),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 })
  );
  rugCenter.position.set(0, 0.025, 1.8);
  rugCenter.receiveShadow = true;
  houseGroup.add(rugCenter);

  // 3. Back Wall Constructed Around a True See-Through Window Cutout!
  // Window opening center: x = -0.5, y = 3.75, width = 3.8 (x from -2.4 to +1.4), height = 3.1 (y from 2.2 to 5.3)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x172544,
    roughness: 0.8,
  });
  const wainscotMat = new THREE.MeshStandardMaterial({
    color: 0x452210,
    roughness: 0.6,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Lower wall across entire back (y: 0 to 2.2)
  const lowerBackWall = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 0.36), wainscotMat);
  lowerBackWall.position.set(0, 1.1, -4.2);
  lowerBackWall.receiveShadow = true;
  houseGroup.add(lowerBackWall);

  // Upper wall header above window (y: 5.3 to 9.5 => height 4.2, center y = 7.4)
  const upperBackWall = new THREE.Mesh(new THREE.BoxGeometry(22, 4.2, 0.36), wallMat);
  upperBackWall.position.set(0, 7.4, -4.2);
  upperBackWall.receiveShadow = true;
  houseGroup.add(upperBackWall);

  // Left back wall panel (x: -11 to -2.4 => width 8.6, center x = -6.7, y: 2.2 to 5.3 => height 3.1, center y = 3.75)
  const leftBackWall = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.1, 0.36), wallMat);
  leftBackWall.position.set(-6.7, 3.75, -4.2);
  leftBackWall.receiveShadow = true;
  houseGroup.add(leftBackWall);

  // Right back wall panel behind fireplace (x: +1.4 to +11 => width 9.6, center x = 6.2, y: 2.2 to 5.3)
  const rightBackWall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.1, 0.36), wallMat);
  rightBackWall.position.set(6.2, 3.75, -4.2);
  rightBackWall.receiveShadow = true;
  houseGroup.add(rightBackWall);

  // Left Room Wall at x = -9.5
  const leftSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 9.5, 18), wallMat);
  leftSideWall.position.set(-9.5, 4.75, 2);
  leftSideWall.receiveShadow = true;
  houseGroup.add(leftSideWall);

  // 4. See-Through Window Frame, Sill, Festive Wreath & Transparent Glass at (x = -0.5, y = 3.75, z = -4.15)
  const windowFrameGroup = new THREE.Group();
  windowFrameGroup.position.set(-0.5, 3.75, -4.15);

  const frameWoodMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  // Top & Bottom Window Sills
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.18, 0.45), frameWoodMat);
  topFrame.position.y = 1.56;
  const bottomSill = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.2, 0.55), frameWoodMat);
  bottomSill.position.y = -1.56;
  // Left & Right Window Posts
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.25, 0.45), frameWoodMat);
  leftPost.position.x = -1.92;
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.25, 0.45), frameWoodMat);
  rightPost.position.x = 1.92;

  // Thin center window mullions (kept thin at edges so Santa's face peeking in the center is 100% clear!)
  const upperCrossbar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.07, 0.08), frameWoodMat);
  upperCrossbar.position.y = 0.85;

  // Crystal-clear transparent window pane
  const clearGlassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.1),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.14,
      roughness: 0.1,
      metalness: 0.1,
      depthWrite: false,
    })
  );

  // Golden fairy lights along the top of the window frame
  const bulbGeo = new THREE.SphereGeometry(0.07, 10, 10);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
  });
  for (let i = -7; i <= 7; i++) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(i * 0.24, 1.44, 0.18);
    windowFrameGroup.add(bulb);
  }

  windowFrameGroup.add(
    topFrame,
    bottomSill,
    leftPost,
    rightPost,
    upperCrossbar,
    clearGlassPane
  );
  houseGroup.add(windowFrameGroup);

  // 5. Classic Brick Christmas Fireplace & Mantelpiece on Right Side of Back Wall at (x = 3.6, y = 0, z = -3.35)
  const fireplaceGroup = new THREE.Group();
  fireplaceGroup.position.set(3.6, 0, -3.35);

  const brickMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    roughness: 0.78,
  });
  const darkHearthMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9,
  });

  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.4, 1.3), brickMat);
  leftPillar.position.set(-1.45, 1.7, 0);
  leftPillar.castShadow = true;

  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.4, 1.3), brickMat);
  rightPillar.position.set(1.45, 1.7, 0);
  rightPillar.castShadow = true;

  const headerBrick = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.15, 1.3), brickMat);
  headerBrick.position.set(0, 2.85, 0);
  headerBrick.castShadow = true;

  const chimneyBreast = new THREE.Mesh(new THREE.BoxGeometry(3.0, 5.2, 0.9), brickMat);
  chimneyBreast.position.set(0, 6.0, -0.15);

  const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.25, 0.95), darkHearthMat);
  firebox.position.set(0, 1.15, -0.1);

  const mantelShelf = new THREE.Mesh(
    new THREE.BoxGeometry(4.45, 0.28, 1.58),
    new THREE.MeshStandardMaterial({ color: 0x3b1908, roughness: 0.4 })
  );
  mantelShelf.position.set(0, 3.52, 0.08);
  mantelShelf.castShadow = true;

  const garlandMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  for (let i = -4; i <= 4; i++) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), garlandMat);
    tuft.position.set(i * 0.45, 3.66, 0.72);
    fireplaceGroup.add(tuft);
  }

  const logMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.25, 10), logMat);
  log1.rotation.z = Math.PI / 2;
  log1.position.set(0, 0.25, 0.15);
  const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.15, 10), logMat);
  log2.rotation.z = Math.PI / 2;
  log2.rotation.y = 0.35;
  log2.position.set(0, 0.42, 0.22);

  const fireEmberMesh = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.42, 1),
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    })
  );
  fireEmberMesh.position.set(0, 0.52, 0.18);
  fireEmberMesh.scale.set(1.4, 1.05, 0.9);

  // Brass Mantel Hook where the Santa Sock hangs (x = -1.25 relative to fireplace => world x = 2.35, y = 3.4, z = -2.55)
  const hookBracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.28), goldTrimMat);
  hookBracket.position.set(-1.25, 3.42, 0.78);

  fireplaceGroup.add(
    leftPillar,
    rightPillar,
    headerBrick,
    chimneyBreast,
    firebox,
    mantelShelf,
    log1,
    log2,
    fireEmberMesh,
    hookBracket
  );
  houseGroup.add(fireplaceGroup);

  return { houseGroup, fireEmberMesh };
}

/**
 * 1. 3D Santa Sock (Christmas Stocking) hanging on the Fireplace Mantelpiece!
 */
export interface SantaSockRig {
  root: THREE.Group;
  tuckedLetter: THREE.Mesh;
  glowRing: THREE.Mesh;
  setHasLetter: (hasLetter: boolean) => void;
  getOpeningWorldPosition: (target: THREE.Vector3) => THREE.Vector3;
}

export function createSantaSockRig(): SantaSockRig {
  const root = new THREE.Group();
  root.name = 'SantaSockStocking';

  const redVelvetMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.62,
    metalness: 0.05,
  });
  const whitePlushMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.88,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.9,
  });

  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 10, 20), goldMat);
  loop.position.set(-0.22, 0.05, 0);
  root.add(loop);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.36, 20), whitePlushMat);
  cuff.position.set(0, -0.22, 0);
  cuff.castShadow = true;
  root.add(cuff);

  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.92, 20), redVelvetMat);
  leg.position.set(0, -0.82, 0);
  leg.castShadow = true;
  root.add(leg);

  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 16), goldMat);
  heel.position.set(-0.04, -1.25, 0);
  root.add(heel);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.65, 20), redVelvetMat);
  foot.rotation.z = Math.PI / 2.35;
  foot.position.set(0.28, -1.32, 0);
  foot.castShadow = true;
  root.add(foot);

  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 16), goldMat);
  toe.position.set(0.58, -1.4, 0);
  root.add(toe);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 12, 28), goldMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.set(0, -0.05, 0);
  root.add(glowRing);

  const tuckedLetter = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.42, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0xfdf6e2,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    })
  );
  tuckedLetter.position.set(0.04, 0.08, 0.02);
  tuckedLetter.rotation.z = -0.18;
  tuckedLetter.visible = false;
  root.add(tuckedLetter);

  function setHasLetter(hasLetter: boolean) {
    tuckedLetter.visible = hasLetter;
    const scaleBoost = hasLetter ? 1.14 : 1.0;
    leg.scale.set(scaleBoost, 1, scaleBoost);
  }

  function getOpeningWorldPosition(target: THREE.Vector3): THREE.Vector3 {
    root.updateMatrixWorld(true);
    target.set(0, 0.06, 0.05);
    return target.applyMatrix4(root.matrixWorld);
  }

  return { root, tuckedLetter, glowRing, setHasLetter, getOpeningWorldPosition };
}

/**
 * 2. Composite 3D Writer's Table in the Foreground
 */
export function createWritersDeskGroup(): THREE.Group {
  const deskGroup = new THREE.Group();
  deskGroup.name = 'WritersDesk';

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c2d16,
    roughness: 0.4,
    metalness: 0.08,
  });
  const darkWoodTrimMat = new THREE.MeshStandardMaterial({
    color: 0x36190a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x133824,
    roughness: 0.72,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    roughness: 0.2,
    metalness: 0.92,
  });
  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });

  const topMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 2.65), woodMat);
  topMesh.position.set(0, 1.65, 0);
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  deskGroup.add(topMesh);

  const rimMesh = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.12, 2.78), darkWoodTrimMat);
  rimMesh.position.set(0, 1.61, 0);
  rimMesh.receiveShadow = true;
  deskGroup.add(rimMesh);

  const blotterMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 1.95), leatherMat);
  blotterMesh.position.set(0, 1.75, 0.05);
  blotterMesh.receiveShadow = true;
  deskGroup.add(blotterMesh);

  const legGeo = new THREE.CylinderGeometry(0.14, 0.1, 1.6, 16);
  const legCoords: [number, number][] = [
    [-2.35, -1.1],
    [2.35, -1.1],
    [-2.35, 1.1],
    [2.35, 1.1],
  ];
  legCoords.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkWoodTrimMat);
    leg.position.set(lx, 0.8, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  });

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.1, 20), brassMat);
  lampBase.position.set(-2.0, 1.79, -0.7);
  deskGroup.add(lampBase);

  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 12), brassMat);
  lampStem.position.set(-2.0, 2.22, -0.7);
  deskGroup.add(lampStem);

  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 20, 1, true), lampShadeMat);
  lampShade.position.set(-1.82, 2.65, -0.62);
  lampShade.rotation.z = -0.25;
  deskGroup.add(lampShade);

  const inkwell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.21, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.8 })
  );
  inkwell.position.set(1.95, 1.85, -0.6);
  deskGroup.add(inkwell);

  const quillShaft = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.82, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  quillShaft.position.set(2.04, 2.22, -0.6);
  quillShaft.rotation.z = -0.35;
  quillShaft.rotation.x = 0.2;
  deskGroup.add(quillShaft);

  return deskGroup;
}

/**
 * 3. 3D Hinged Folding Parchment Letter on the Table
 */
export interface FoldableLetterRig {
  root: THREE.Group;
  topFlapPivot: THREE.Group;
  bottomFlapPivot: THREE.Group;
  waxSeal: THREE.Mesh;
  setFoldAmount: (t: number) => void;
}

export function createFoldableLetterRig(letterTexture: THREE.Texture): FoldableLetterRig {
  const root = new THREE.Group();
  root.name = 'FoldableLetter';

  const paperMat = new THREE.MeshStandardMaterial({
    map: letterTexture,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const centerGeo = new THREE.BoxGeometry(1.42, 0.018, 0.6);
  const centerMesh = new THREE.Mesh(centerGeo, paperMat);
  centerMesh.castShadow = true;
  root.add(centerMesh);

  const topFlapPivot = new THREE.Group();
  topFlapPivot.position.set(0, 0.005, -0.3);
  const topFlapMesh = new THREE.Mesh(new THREE.BoxGeometry(1.41, 0.016, 0.58), paperMat);
  topFlapMesh.position.set(0, 0, -0.29);
  topFlapMesh.castShadow = true;
  topFlapPivot.add(topFlapMesh);
  root.add(topFlapPivot);

  const bottomFlapPivot = new THREE.Group();
  bottomFlapPivot.position.set(0, 0.008, 0.3);
  const bottomFlapMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.016, 0.58), paperMat);
  bottomFlapMesh.position.set(0, 0, 0.29);
  bottomFlapMesh.castShadow = true;
  bottomFlapPivot.add(bottomFlapMesh);
  root.add(bottomFlapPivot);

  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.18, 0.04, 20),
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.3,
      metalness: 0.25,
    })
  );
  waxSeal.position.set(0, 0.045, 0);
  waxSeal.scale.setScalar(0.001);
  root.add(waxSeal);

  function setFoldAmount(t: number) {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    topFlapPivot.rotation.x = clamped * (Math.PI * 0.96);
    bottomFlapPivot.rotation.x = -clamped * (Math.PI * 0.95);
    const sealScale = THREE.MathUtils.smoothstep(clamped, 0.72, 1.0);
    waxSeal.scale.setScalar(Math.max(0.001, sealScale));
  }

  return { root, topFlapPivot, bottomFlapPivot, waxSeal, setFoldAmount };
}

/**
 * 4. Living Room 3D Christmas Tree (Santa Tree)
 */
export function createChristmasTreeGroup(): {
  treeGroup: THREE.Group;
  starMesh: THREE.Mesh;
} {
  const treeGroup = new THREE.Group();
  treeGroup.name = 'LivingRoomChristmasTree';

  const skirtBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.25, 0.12, 32),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 })
  );
  skirtBase.position.y = 0.06;
  skirtBase.receiveShadow = true;
  treeGroup.add(skirtBase);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.5, 1.3, 16),
    new THREE.MeshStandardMaterial({ color: 0x5c2c16, roughness: 0.8 })
  );
  trunk.position.y = 0.65;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const tierSpecs = [
    { radius: 1.95, height: 1.7, y: 1.65, color: 0x0f5132, roughness: 0.72 },
    { radius: 1.62, height: 1.55, y: 2.6, color: 0x146c43, roughness: 0.65 },
    { radius: 1.28, height: 1.38, y: 3.5, color: 0x15803d, roughness: 0.58 },
    { radius: 0.94, height: 1.18, y: 4.3, color: 0x16a34a, roughness: 0.52 },
    { radius: 0.62, height: 0.98, y: 5.0, color: 0x22c55e, roughness: 0.45 },
  ];

  tierSpecs.forEach((t) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(t.radius, t.height, 14),
      new THREE.MeshStandardMaterial({
        color: t.color,
        roughness: t.roughness,
        metalness: 0.08,
      })
    );
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    treeGroup.add(cone);
  });

  const starGeo = new THREE.OctahedronGeometry(0.45, 0);
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.9,
  });
  const starMesh = new THREE.Mesh(starGeo, starMat);
  starMesh.position.y = 5.7;
  treeGroup.add(starMesh);

  // Spiral Golden Garland
  const spiralPoints: THREE.Vector3[] = [];
  const turns = 4.2;
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const angle = frac * turns * Math.PI * 2;
    const y = 1.1 + frac * 4.05;
    const r = (1 - frac * 0.78) * 1.85;
    spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);
  const garlandGeo = new THREE.TubeGeometry(spiralCurve, 72, 0.045, 8, false);
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    roughness: 0.22,
    metalness: 0.92,
  });
  treeGroup.add(new THREE.Mesh(garlandGeo, garlandMat));

  // Ornaments
  const ornamentColors = [0xdc2626, 0xf5c451, 0x22d3ee, 0x3b82f6, 0xf43f5e];
  const ornGeo = new THREE.SphereGeometry(0.13, 14, 14);
  for (let i = 0; i < 24; i++) {
    const frac = (i + 1) / 26;
    const angle = i * 2.39996;
    const y = 1.15 + frac * 3.9;
    const r = (1 - frac * 0.75) * 1.75;
    const col = ornamentColors[i % ornamentColors.length];
    const ornMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.4,
      roughness: 0.12,
      metalness: 0.88,
    });
    const orn = new THREE.Mesh(ornGeo, ornMat);
    orn.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    treeGroup.add(orn);
  }

  return { treeGroup, starMesh };
}

/**
 * 5. 3D Santa Cart, Detailed Santa Claus & Gift Bag Rig
 * - Santa peeks through the window to catch the letter (no hand shaking),
 * - Then turns to his big toy bag in the cart and rummages inside the bag with both hands to check for the gift!
 */
export interface WindowSantaCartRig {
  group: THREE.Group;
  santaUpperBodyPivot: THREE.Group;
  santaHeadGroup: THREE.Group;
  santaLeftArmPivot: THREE.Group;
  santaRightArmPivot: THREE.Group;
  giftBagPivot: THREE.Group;
  pulledGiftMesh: THREE.Group;
  heldLetterMesh: THREE.Mesh;
  wheels: THREE.Mesh[];
  setSantaAction: (params: {
    peekT: number;
    catchLetterT: number;
    checkBagT: number;
    elapsed: number;
  }) => void;
}

export function createWindowSantaCartRig(): WindowSantaCartRig {
  const group = new THREE.Group();
  group.name = 'WindowSantaCart';

  const redVelvetMat = new THREE.MeshStandardMaterial({
    color: 0xc81e1e,
    roughness: 0.35,
    metalness: 0.12,
  });
  const crimsonCartMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.25,
    metalness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    roughness: 0.18,
    metalness: 0.92,
  });
  const darkLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.42,
    metalness: 0.3,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.82,
  });
  const whiteFurMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.9,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfcd3a1,
    roughness: 0.52,
  });
  const rosyMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    roughness: 0.48,
  });
  const mittenMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.55,
  });
  const greenSeatMat = new THREE.MeshStandardMaterial({
    color: 0x065f46,
    roughness: 0.6,
  });

  // --- A. ORNATE SLEIGH-CART CHASSIS ---
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.58, 1.36), crimsonCartMat);
  chassis.position.set(0, 0.54, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // Curved front hood & gold dashboard trim
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.34, 18), crimsonCartMat);
  hood.rotation.x = Math.PI / 2;
  hood.position.set(1.22, 0.56, 0);
  group.add(hood);

  const frontTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.61, 1.38, 18, 1, false, 0, Math.PI), goldMat);
  frontTrim.rotation.x = Math.PI / 2;
  frontTrim.position.set(1.22, 0.56, 0);
  group.add(frontTrim);

  // Tufted green velvet seat bench & rear cargo walls
  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 1.22), greenSeatMat);
  seatCushion.position.set(0.28, 0.88, 0);
  group.add(seatCushion);

  // Side sculpted panels & gold rails/runners
  [-0.68, 0.68].forEach((zPos) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 0.08), crimsonCartMat);
    sideWall.position.set(-0.05, 0.92, zPos);
    group.add(sideWall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.1), goldMat);
    rail.position.set(0, 1.11, zPos);
    group.add(rail);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.08, 0.09), goldMat);
    runner.position.set(0.1, 0.11, zPos);
    group.add(runner);

    // Front curled sleigh runner tip
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 18, Math.PI * 1.15), goldMat);
    curl.position.set(1.55, 0.35, zPos);
    curl.rotation.z = -Math.PI * 0.45;
    group.add(curl);
  });

  // Glowing Front Brass Lantern on the Cart
  const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), goldMat);
  lanternPole.position.set(1.58, 0.98, 0.58);
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
    })
  );
  lanternBulb.position.set(1.58, 1.22, 0.58);
  group.add(lanternPole, lanternBulb);

  // 4 Gold-Spoked Cart Wheels
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.16, 20);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelCoords: [number, number][] = [
    [-0.84, -0.72],
    [0.88, -0.72],
    [-0.84, 0.72],
    [0.88, 0.72],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const wMesh = new THREE.Mesh(wheelGeo, darkMetalMat);
    wMesh.position.set(wx, 0.35, wz);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 18), goldMat);
    rim.position.z = wz > 0 ? 0.08 : -0.08;
    wMesh.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 12), goldMat);
    hub.rotation.x = Math.PI / 2;
    wMesh.add(hub);
    group.add(wMesh);
    wheels.push(wMesh);
  });

  // --- B. DETAILED TOY & GIFT BAG IN THE REAR OF THE CART ---
  const giftBagPivot = new THREE.Group();
  giftBagPivot.position.set(-0.78, 0.86, 0.05);

  const sackMat = new THREE.MeshStandardMaterial({
    color: 0x854d0e,
    roughness: 0.86,
    metalness: 0.05,
  });
  const sackInnerMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.9,
  });

  // Lower plump sack body
  const sackBody = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 16), sackMat);
  sackBody.scale.set(1.08, 1.18, 1.04);
  sackBody.position.set(0, 0.46, 0);
  sackBody.castShadow = true;
  giftBagPivot.add(sackBody);

  // Golden rope cinch around the neck of the bag
  const sackRope = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 22), goldMat);
  sackRope.rotation.x = Math.PI / 2;
  sackRope.position.set(0, 0.94, 0);
  giftBagPivot.add(sackRope);

  // Open flared bag mouth so you can see colorful gifts inside when Santa checks his bag!
  const sackMouth = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.4, 0.24, 16), sackMat);
  sackMouth.position.set(0, 1.05, 0);
  giftBagPivot.add(sackMouth);

  const sackWell = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.25, 16), sackInnerMat);
  sackWell.position.set(0, 1.06, 0);
  giftBagPivot.add(sackWell);

  // Miniature colorful gifts peeking out of the open top of Santa's bag
  const bagGift1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.26, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 })
  );
  bagGift1.position.set(-0.14, 1.15, 0.12);
  bagGift1.rotation.set(0.2, 0.4, -0.15);

  const bagGift2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.28, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.3 })
  );
  bagGift2.position.set(0.14, 1.14, -0.12);
  bagGift2.rotation.set(-0.15, -0.3, 0.2);

  giftBagPivot.add(bagGift1, bagGift2);

  // Special Glowing Gift Box that Santa pulls up while checking inside his bag!
  const pulledGiftMesh = new THREE.Group();
  const pulledBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.3, 0.34),
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })
  );
  const pulledRib1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.31, 0.08), goldMat);
  const pulledRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.31, 0.36), goldMat);
  pulledGiftMesh.add(pulledBox, pulledRib1, pulledRib2);
  pulledGiftMesh.position.set(0.05, 1.05, 0.04);
  giftBagPivot.add(pulledGiftMesh);

  group.add(giftBagPivot);

  // --- C. DETAILED 3D SANTA CLAUS CHARACTER ---
  const santaUpperBodyPivot = new THREE.Group();
  santaUpperBodyPivot.position.set(0.26, 0.92, 0.14);

  // Coat Torso & Jolly Belly
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.88, 20), redVelvetMat);
  torso.position.y = 0.44;
  torso.castShadow = true;
  santaUpperBodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 16), redVelvetMat);
  belly.scale.set(1.06, 0.95, 0.96);
  belly.position.set(0.08, 0.38, 0);
  santaUpperBodyPivot.add(belly);

  // White plush fur bottom hem, vertical front placket, and collar
  const bottomFurHem = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.065, 10, 24), whiteFurMat);
  bottomFurHem.rotation.x = Math.PI / 2;
  bottomFurHem.position.y = 0.05;
  santaUpperBodyPivot.add(bottomFurHem);

  const verticalFurTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.14), whiteFurMat);
  verticalFurTrim.position.set(0.47, 0.45, 0);
  santaUpperBodyPivot.add(verticalFurTrim);

  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 10, 22), whiteFurMat);
  collarFur.rotation.x = Math.PI / 2;
  collarFur.position.y = 0.86;
  santaUpperBodyPivot.add(collarFur);

  // Black Leather Belt & Gold Buckle on front (+X in local character coordinates)
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.485, 0.49, 0.13, 20), darkLeatherMat);
  belt.position.set(0.05, 0.3, 0);
  santaUpperBodyPivot.add(belt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.17, 0.2), goldMat);
  beltBuckle.position.set(0.53, 0.3, 0);
  santaUpperBodyPivot.add(beltBuckle);

  // --- SANTA HEAD GROUP (Neck + Sculpted Face + Beard + Mustache + Glasses + Hat) ---
  const santaHeadGroup = new THREE.Group();
  santaHeadGroup.position.set(0.04, 1.14, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 20), skinMat);
  head.castShadow = true;
  santaHeadGroup.add(head);

  // Warm Rosy Cheeks & Nose (facing +X in local space)
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), rosyMat);
  leftCheek.position.set(0.28, -0.03, -0.17);
  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), rosyMat);
  rightCheek.position.set(0.28, -0.03, 0.17);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), rosyMat);
  nose.position.set(0.35, 0.01, 0);
  santaHeadGroup.add(leftCheek, rightCheek, nose);

  // Twinkling Dark Eyes + White Catchlights + Bushy White Eyebrows
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.15 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), eyeMat);
  leftEye.position.set(0.31, 0.09, -0.115);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), eyeMat);
  rightEye.position.set(0.31, 0.09, 0.115);

  const browGeo = new THREE.CapsuleGeometry(0.028, 0.085, 6, 10);
  const leftBrow = new THREE.Mesh(browGeo, whiteFurMat);
  leftBrow.position.set(0.32, 0.165, -0.115);
  leftBrow.rotation.set(Math.PI / 2, 0, -0.15);
  const rightBrow = new THREE.Mesh(browGeo, whiteFurMat);
  rightBrow.position.set(0.32, 0.165, 0.115);
  rightBrow.rotation.set(Math.PI / 2, 0, 0.15);
  santaHeadGroup.add(leftEye, rightEye, leftBrow, rightBrow);

  // Classic Gold-Rimmed Round Santa Spectacles
  const leftGlassRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 20), goldMat);
  leftGlassRim.rotation.y = Math.PI / 2;
  leftGlassRim.position.set(0.34, 0.085, -0.115);
  const rightGlassRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 20), goldMat);
  rightGlassRim.rotation.y = Math.PI / 2;
  rightGlassRim.position.set(0.34, 0.085, 0.115);
  const glassBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 8), goldMat);
  glassBridge.rotation.x = Math.PI / 2;
  glassBridge.position.set(0.35, 0.095, 0);
  santaHeadGroup.add(leftGlassRim, rightGlassRim, glassBridge);

  // Sculpted Multi-Part White Beard & Handlebar Mustache (No more funny upside-down cone!)
  const mustacheLeft = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 8, 12), whiteFurMat);
  mustacheLeft.position.set(0.33, -0.055, -0.09);
  mustacheLeft.rotation.set(1.35, 0.25, -0.2);

  const mustacheRight = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 8, 12), whiteFurMat);
  mustacheRight.position.set(0.33, -0.055, 0.09);
  mustacheRight.rotation.set(1.79, -0.25, -0.2);

  const beardCenter = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), whiteFurMat);
  beardCenter.scale.set(0.82, 1.15, 0.98);
  beardCenter.position.set(0.2, -0.22, 0);

  const beardTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), whiteFurMat);
  beardTip.scale.set(0.85, 1.1, 0.85);
  beardTip.position.set(0.24, -0.4, 0);

  const beardSideLeft = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), whiteFurMat);
  beardSideLeft.position.set(0.14, -0.11, -0.2);
  const beardSideRight = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), whiteFurMat);
  beardSideRight.position.set(0.14, -0.11, 0.2);

  santaHeadGroup.add(
    mustacheLeft,
    mustacheRight,
    beardCenter,
    beardTip,
    beardSideLeft,
    beardSideRight
  );

  // Detailed Curved Santa Hat with Fluffy Brim & Drooping Tip
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.085, 12, 24), whiteFurMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.rotation.y = -0.1;
  hatBrim.position.set(-0.01, 0.22, 0);
  santaHeadGroup.add(hatBrim);

  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.33, 0.34, 18), redVelvetMat);
  hatBase.position.set(-0.04, 0.38, 0);
  hatBase.rotation.z = 0.22;
  santaHeadGroup.add(hatBase);

  const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 16), redVelvetMat);
  hatTop.position.set(-0.18, 0.58, -0.04);
  hatTop.rotation.z = 0.72;
  hatTop.rotation.x = -0.18;
  santaHeadGroup.add(hatTop);

  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 14), whiteFurMat);
  pomPom.position.set(-0.36, 0.68, -0.08);
  santaHeadGroup.add(pomPom);

  santaUpperBodyPivot.add(santaHeadGroup);

  // --- BOTH ARTICULATED ARMS (For catching the letter & rummaging inside the gift bag!) ---
  function buildSantaArm(sideZ: number): {
    armPivot: THREE.Group;
    handGroup: THREE.Group;
  } {
    const armPivot = new THREE.Group();
    armPivot.position.set(0.06, 0.76, sideZ);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), redVelvetMat);
    armPivot.add(shoulder);

    // Arm extends forward along +X in rest pose so positive/negative Y & Z rotations aim cleanly
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.52, 14), redVelvetMat);
    sleeve.rotation.z = -Math.PI / 2;
    sleeve.position.set(0.26, 0, 0);
    armPivot.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.042, 10, 18), whiteFurMat);
    cuff.rotation.y = Math.PI / 2;
    cuff.position.set(0.52, 0, 0);
    armPivot.add(cuff);

    const handGroup = new THREE.Group();
    handGroup.position.set(0.63, 0, 0);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), mittenMat);
    mitten.scale.set(1.2, 0.9, 1.0);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mittenMat);
    thumb.position.set(-0.02, 0.08, sideZ > 0 ? -0.06 : 0.06);
    handGroup.add(mitten, thumb);
    armPivot.add(handGroup);

    return { armPivot, handGroup };
  }

  const leftArm = buildSantaArm(-0.44);
  const rightArm = buildSantaArm(0.44);
  const santaLeftArmPivot = leftArm.armPivot;
  const santaRightArmPivot = rightArm.armPivot;

  // Mini folded letter held in Santa's right hand once he catches it at the window
  const heldLetterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.035, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
  );
  const heldSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.042, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 })
  );
  heldLetterMesh.add(heldSeal);
  heldLetterMesh.position.set(0.08, 0.04, 0);
  heldLetterMesh.visible = false;
  rightArm.handGroup.add(heldLetterMesh);

  santaUpperBodyPivot.add(santaLeftArmPivot, santaRightArmPivot);
  group.add(santaUpperBodyPivot);

  /**
   * Animates Santa's two-stage window action:
   * 1. `peekT` & `catchLetterT`: Santa faces the window (-90 deg Y), leans toward the glass, and reaches his hands forward to catch the letter (NO hand shaking!).
   * 2. `checkBagT`: After catching the letter, Santa turns around toward the Gift Bag in the back of his cart (+145 deg Y),
   *    tilts his head down to look inside the open sack, and rummages inside the gift bag with his hands while checking for the gift!
   */
  function setSantaAction({
    peekT,
    catchLetterT,
    checkBagT,
    elapsed,
  }: {
    peekT: number;
    catchLetterT: number;
    checkBagT: number;
    elapsed: number;
  }) {
    const p = THREE.MathUtils.clamp(peekT, 0, 1);
    const c = THREE.MathUtils.clamp(catchLetterT, 0, 1);
    const b = THREE.MathUtils.clamp(checkBagT, 0, 1);

    // Body rotation:
    // - At window peek (p=1, b=0): rotation.y = -Math.PI / 2 (facing +Z into the house window)
    // - When checking bag (b=1): turns toward the rear gift bag at (-0.78, ..., 0.05) -> rotation.y = +Math.PI * 0.85
    const windowYaw = -p * (Math.PI / 2);
    const bagYaw = Math.PI * 0.85;
    santaUpperBodyPivot.rotation.y = THREE.MathUtils.lerp(windowYaw, bagYaw, b);

    // Body position & lean:
    // - When peeking at window: leans toward the window glass (+Z)
    // - When checking bag: slides/leans toward the rear gift bag (-X)
    santaUpperBodyPivot.position.x = 0.26 - b * 0.28;
    santaUpperBodyPivot.position.z = 0.14 + p * (1 - b) * 0.46;
    santaUpperBodyPivot.position.y = 0.92 + p * (1 - b) * 0.16;

    // Bend torso slightly forward over the gift bag when checking inside it
    santaUpperBodyPivot.rotation.z = -p * (1 - b) * 0.12 - b * 0.32;

    // Head look direction:
    // - Looks down into the open gift bag while rummaging (b > 0)
    santaHeadGroup.rotation.z = -b * 0.35;
    santaHeadGroup.rotation.y = b > 0.1 ? Math.sin(elapsed * 6.5) * 0.14 * b : 0;

    // Show the folded letter in Santa's hand right as he receives it, then he tucks it away as he checks the bag
    heldLetterMesh.visible = c >= 0.88 && b < 0.35;

    if (b <= 0.02) {
      // STAGE 1: Peeking in & smoothly extending hands to receive the letter (NO hand shaking!)
      const reach = THREE.MathUtils.smoothstep(c, 0, 1);
      santaRightArmPivot.rotation.set(0, -0.2 + reach * 0.25, 0.15 + reach * 0.25);
      santaLeftArmPivot.rotation.set(0, 0.2 - reach * 0.25, 0.1 + reach * 0.22);

      giftBagPivot.scale.setScalar(1);
      giftBagPivot.rotation.set(0, 0, 0);
      pulledGiftMesh.position.set(0.05, 1.05, 0.04);
    } else {
      // STAGE 2: Reaching both hands down into the Gift Bag and rummaging/checking for the gift!
      const rummageWave = Math.sin(elapsed * 11.0);
      const rummageCos = Math.cos(elapsed * 11.0);

      // Pitch arms downward toward the open mouth of the gift bag and alternate rummaging motion
      santaRightArmPivot.rotation.set(
        rummageWave * 0.18 * b,
        -0.28 * b,
        -0.38 * b + rummageWave * 0.22 * b
      );
      santaLeftArmPivot.rotation.set(
        -rummageWave * 0.18 * b,
        0.28 * b,
        -0.38 * b + rummageCos * 0.22 * b
      );

      // The gift bag rustles/squishes slightly as Santa searches inside it
      const bagSquish = 1 + Math.sin(elapsed * 13.0) * 0.045 * b;
      giftBagPivot.scale.set(bagSquish, 2 - bagSquish, bagSquish);
      giftBagPivot.rotation.z = Math.sin(elapsed * 10.0) * 0.06 * b;

      // As Santa finishes checking the bag (b > 0.55), he lifts the glowing crimson-and-gold gift out of the bag!
      const liftT = THREE.MathUtils.smoothstep(b, 0.55, 1.0);
      pulledGiftMesh.position.set(
        0.05 + liftT * 0.12,
        1.05 + liftT * 0.42,
        0.04
      );
      pulledGiftMesh.rotation.y = liftT * 0.8;
    }
  }

  return {
    group,
    santaUpperBodyPivot,
    santaHeadGroup,
    santaLeftArmPivot,
    santaRightArmPivot,
    giftBagPivot,
    pulledGiftMesh,
    heldLetterMesh,
    wheels,
    setSantaAction,
  };
}

/**
 * 6. Interactive 3D Gift Box (Pops up near the Santa Tree, and when tapped, flies to your table and opens!)
 */
export interface TableGiftRig {
  root: THREE.Group;
  lidPivot: THREE.Group;
  hitProxy: THREE.Mesh;
  beaconRing: THREE.Mesh;
  setOpenAmount: (t: number) => void;
}

export function createTableGiftRig(): TableGiftRig {
  const root = new THREE.Group();
  root.name = 'InteractiveGiftBox';

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.25,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.9,
  });
  const innerGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
  });

  // Glowing floor beacon ring under the gift so it stands out when it pops up near the Santa tree!
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.96, 32),
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      side: THREE.DoubleSide,
    })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.03;
  root.add(beaconRing);

  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.82, 1.1), crimsonMat);
  baseMesh.position.y = 0.41;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), innerGlowMat);
  innerCore.position.y = 0.62;
  root.add(innerCore);

  const vRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.83, 0.18), goldMat);
  vRib1.position.y = 0.41;
  const vRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.83, 1.14), goldMat);
  vRib2.position.y = 0.41;
  root.add(vRib1, vRib2);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.82, -0.55);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.1, 0.55);

  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.2, 1.18), crimsonMat);
  lidBox.castShadow = true;
  lidGroup.add(lidBox);

  const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.22, 0.2), goldMat);
  const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 1.22), goldMat);
  lidGroup.add(lidRib1, lidRib2);

  const bow1 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 12, 24), goldMat);
  bow1.position.set(-0.15, 0.2, 0);
  bow1.rotation.z = 0.4;
  const bow2 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 12, 24), goldMat);
  bow2.position.set(0.15, 0.2, 0);
  bow2.rotation.z = -0.4;
  lidGroup.add(bow1, bow2);

  lidPivot.add(lidGroup);
  root.add(lidPivot);

  // Generous hit proxy on Layer 1 so tapping the gift box near the tree (or on the table) is effortless
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.0, 2.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.8;
  hitProxy.layers.set(1);
  hitProxy.userData.isInteractiveGift = true;
  root.add(hitProxy);

  function setOpenAmount(t: number) {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    lidPivot.rotation.x = -clamped * (Math.PI * 0.75);
    innerCore.scale.setScalar(1 + clamped * 0.5);
  }

  return { root, lidPivot, hitProxy, beaconRing, setOpenAmount };
}
