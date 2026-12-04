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
 * 5. 3D Santa Cart & Peeking Santa Rig (Rides outside the window; Santa turns his body & leans in to peek through the window!)
 */
export interface WindowSantaCartRig {
  group: THREE.Group;
  santaUpperBodyPivot: THREE.Group;
  santaRightArmPivot: THREE.Group;
  wheels: THREE.Mesh[];
  setPeekAmount: (peekT: number, waveTime: number) => void;
}

export function createWindowSantaCartRig(): WindowSantaCartRig {
  const group = new THREE.Group();
  group.name = 'WindowSantaCart';

  const redBodyMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.22,
    metalness: 0.3,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    roughness: 0.18,
    metalness: 0.92,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.8,
  });
  const whiteFurMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.55,
  });

  // Cart Chassis (Moves along X outside the window)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, 1.3), redBodyMat);
  chassis.position.set(0, 0.55, 0);
  group.add(chassis);

  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.28, 16), redBodyMat);
  hood.rotation.x = Math.PI / 2;
  hood.position.set(1.1, 0.55, 0);
  group.add(hood);

  // Gold rails & runners
  [-0.66, 0.66].forEach((zPos) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.06), goldMat);
    rail.position.set(0.05, 0.72, zPos);
    group.add(rail);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 0.09), goldMat);
    runner.position.set(0.08, 0.12, zPos);
    group.add(runner);
  });

  // 4 Gold Spoked Cart Wheels
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.18, 18);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelCoords: [number, number][] = [
    [-0.78, -0.7],
    [0.85, -0.7],
    [-0.78, 0.7],
    [0.85, 0.7],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const wMesh = new THREE.Mesh(wheelGeo, darkMetalMat);
    wMesh.position.set(wx, 0.34, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 12), goldMat);
    hub.rotation.x = Math.PI / 2;
    wMesh.add(hub);
    group.add(wMesh);
    wheels.push(wMesh);
  });

  // Santa Claus Upper Body Pivot (Rotates toward +Z to face the house window and leans forward to peek inside!)
  const santaUpperBodyPivot = new THREE.Group();
  santaUpperBodyPivot.position.set(0.15, 0.88, 0.15);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.85, 16), redBodyMat);
  torso.position.y = 0.4;
  santaUpperBodyPivot.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.46, 0.14, 16), darkMetalMat);
  belt.position.y = 0.28;
  santaUpperBodyPivot.add(belt);

  // Santa Head (Large & expressive so you clearly see him peeking through the window!)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 18), skinMat);
  head.position.y = 1.05;
  santaUpperBodyPivot.add(head);

  // Eyes & Rosy Nose facing +X by default in local space
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), eyeMat);
  leftEye.position.set(0.32, 1.12, -0.12);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), eyeMat);
  rightEye.position.set(0.32, 1.12, 0.12);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  nose.position.set(0.36, 1.03, 0);
  santaUpperBodyPivot.add(leftEye, rightEye, nose);

  // Fluffy White Beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.55, 14), whiteFurMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0.22, 0.82, 0);
  santaUpperBodyPivot.add(beard);

  // Santa Hat + Pom-Pom
  const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.08, 10, 22), whiteFurMat);
  hatRim.rotation.x = Math.PI / 2;
  hatRim.position.y = 1.28;
  santaUpperBodyPivot.add(hatRim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.62, 14), redBodyMat);
  hatCone.position.set(-0.06, 1.56, 0);
  hatCone.rotation.z = 0.25;
  santaUpperBodyPivot.add(hatCone);

  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), whiteFurMat);
  pomPom.position.set(-0.18, 1.86, 0);
  santaUpperBodyPivot.add(pomPom);

  // Waving Right Arm Pivot
  const santaRightArmPivot = new THREE.Group();
  santaRightArmPivot.position.set(0.1, 0.72, 0.42);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.6, 12), redBodyMat);
  armMesh.position.y = 0.3;
  const gloveMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), whiteFurMat);
  gloveMesh.position.y = 0.62;
  santaRightArmPivot.add(armMesh, gloveMesh);
  santaUpperBodyPivot.add(santaRightArmPivot);

  group.add(santaUpperBodyPivot);

  // Toy Sack in Rear of Cart
  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 })
  );
  sack.position.set(-0.75, 1.05, 0);
  group.add(sack);

  function setPeekAmount(peekT: number, waveTime: number) {
    const clamped = THREE.MathUtils.clamp(peekT, 0, 1);
    // Rotate Santa's upper body -90 degrees around Y so his face (+X) turns toward +Z (looking straight through the window into the room!)
    santaUpperBodyPivot.rotation.y = -clamped * (Math.PI / 2);
    // Lean Santa forward toward the window glass (+Z) and slightly up so he peeks right through the panes!
    santaUpperBodyPivot.position.z = 0.15 + clamped * 0.55;
    santaUpperBodyPivot.position.y = 0.88 + clamped * 0.22;
    santaUpperBodyPivot.rotation.z = -clamped * 0.18;

    // Wave Santa's arm while peeking
    santaRightArmPivot.rotation.x = clamped * (0.4 + Math.sin(waveTime * 8) * 0.35);
    santaRightArmPivot.rotation.z = -clamped * 0.5;
  }

  return { group, santaUpperBodyPivot, santaRightArmPivot, wheels, setPeekAmount };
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
