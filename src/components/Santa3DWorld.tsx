import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DynamicLetterTexture,
  createChristmasTreeGroup,
  createFoldableLetterRig,
  createHouseInteriorGroup,
  createSantaSockRig,
  createTableGiftRig,
  createWindowSantaCartRig,
  createWritersDeskGroup,
} from '../three/proceduralModels.ts';
import type { OutputArtifact } from '../services/api.ts';

export type ChoreographyPhase =
  | 'writing'
  | 'folding_to_sock'
  | 'santa_window_peek'
  | 'gift_near_tree'
  | 'gift_flying_to_table'
  | 'gift_opened'
  | 'gift_archiving_to_tree';

export type CameraPreset = 'auto' | 'desk' | 'window' | 'tree' | 'room';

interface Santa3DWorldProps {
  phase: ChoreographyPhase;
  wishText: string;
  cameraPreset: CameraPreset;
  archivedGifts: OutputArtifact[];
  onGiftTapped: () => void;
  onArchivedGiftTapped: (artifact: OutputArtifact) => void;
  onLetterClickedOnDesk: () => void;
}

// Pre-allocated math helpers at module scope (Zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _sockOpeningPos = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

// Exact world coordinates for key choreography stations
const TABLE_LETTER_POS = new THREE.Vector3(0, 1.79, 5.45);
const TREE_GIFT_POP_POS = new THREE.Vector3(-1.35, 0.05, 0.25); // Where new gift pops up beside the Santa Tree
const TABLE_GIFT_DEST_POS = new THREE.Vector3(0, 1.77, 5.42); // Center of your Writing Table

// Positions around the base of the Christmas Tree (-3.4, 0, -1.5) where old gifts settle in a small size
const ARCHIVED_TREE_GIFT_SLOTS: Array<{
  pos: THREE.Vector3;
  rotY: number;
  colorHex: number;
}> = [
  { pos: new THREE.Vector3(-2.25, 0.04, -0.55), rotY: 0.35, colorHex: 0xdc2626 },
  { pos: new THREE.Vector3(-2.75, 0.04, -0.12), rotY: -0.28, colorHex: 0x2563eb },
  { pos: new THREE.Vector3(-3.35, 0.04, 0.08), rotY: 0.22, colorHex: 0x059669 },
  { pos: new THREE.Vector3(-3.98, 0.04, -0.15), rotY: -0.45, colorHex: 0x7c3aed },
  { pos: new THREE.Vector3(-2.0, 0.04, -1.2), rotY: 0.55, colorHex: 0xd97706 },
  { pos: new THREE.Vector3(-4.42, 0.04, -0.72), rotY: -0.6, colorHex: 0xdb2777 },
  { pos: new THREE.Vector3(-2.45, 0.04, 0.35), rotY: 0.14, colorHex: 0x0891b2 },
  { pos: new THREE.Vector3(-3.05, 0.04, 0.45), rotY: -0.32, colorHex: 0xb91c1c },
  { pos: new THREE.Vector3(-3.72, 0.04, 0.38), rotY: 0.4, colorHex: 0x4f46e5 },
  { pos: new THREE.Vector3(-1.82, 0.04, -0.22), rotY: -0.18, colorHex: 0x15803d },
];

const MINI_GIFT_SCALE = 0.46;

function createMiniArchivedGiftBox(colorHex: number, slotIndex: number): {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
} {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.32,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    roughness: 0.22,
    metalness: 0.82,
    emissive: 0xd97706,
    emissiveIntensity: 0.18,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.9), boxMat);
  body.position.y = 0.36;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.96), boxMat);
  lid.position.y = 0.76;
  lid.castShadow = true;
  group.add(lid);

  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.74, 0.16), goldMat);
  rib1.position.y = 0.37;
  group.add(rib1);

  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.94), goldMat);
  rib2.position.y = 0.37;
  group.add(rib2);

  const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 10, 20), goldMat);
  bowLeft.position.set(-0.11, 0.92, 0);
  bowLeft.rotation.z = 0.45;
  group.add(bowLeft);

  const bowRight = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 10, 20), goldMat);
  bowRight.position.set(0.11, 0.92, 0);
  bowRight.rotation.z = -0.45;
  group.add(bowRight);

  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 1.25, 1.25),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.52;
  hitProxy.layers.set(1);
  hitProxy.userData.isArchivedTreeGift = true;
  hitProxy.userData.slotIndex = slotIndex;
  group.add(hitProxy);

  group.scale.setScalar(MINI_GIFT_SCALE);
  return { group, hitProxy };
}

export const Santa3DWorld: React.FC<Santa3DWorldProps> = ({
  phase,
  wishText,
  cameraPreset,
  archivedGifts,
  onGiftTapped,
  onArchivedGiftTapped,
  onLetterClickedOnDesk,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);

  const phaseRef = useRef<ChoreographyPhase>(phase);
  const phaseTimeRef = useRef<number>(0);
  const previousPhaseRef = useRef<ChoreographyPhase>(phase);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const userControllingCameraRef = useRef<boolean>(false);

  const archivedGiftsRef = useRef<OutputArtifact[]>(archivedGifts);
  const onGiftTapRef = useRef(onGiftTapped);
  const onArchivedGiftTapRef = useRef(onArchivedGiftTapped);
  const onLetterClickRef = useRef(onLetterClickedOnDesk);
  const letterTextureRef = useRef<DynamicLetterTexture | null>(null);

  useEffect(() => {
    if (phaseRef.current !== phase) {
      previousPhaseRef.current = phaseRef.current;
      phaseRef.current = phase;
      phaseTimeRef.current = 0;
      if (cameraPresetRef.current === 'auto') {
        userControllingCameraRef.current = false;
      }
    }
  }, [phase]);

  useEffect(() => {
    archivedGiftsRef.current = archivedGifts;
  }, [archivedGifts]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
    userControllingCameraRef.current = false;
  }, [cameraPreset]);

  useEffect(() => {
    onGiftTapRef.current = onGiftTapped;
    onArchivedGiftTapRef.current = onArchivedGiftTapped;
    onLetterClickRef.current = onLetterClickedOnDesk;
  }, [onGiftTapped, onArchivedGiftTapped, onLetterClickedOnDesk]);

  useEffect(() => {
    letterTextureRef.current?.updateText(wishText);
  }, [wishText]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // 1. Software-WebGL Detection Guard
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer Setup
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 3. Scene & Studio Environment Reflection
    const scene = new THREE.Scene();
    const roomSkyHex = 0x081229;
    scene.background = new THREE.Color(roomSkyHex);
    scene.fog = new THREE.FogExp2(roomSkyHex, 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 4.05, 8.95);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 2.2;
    controls.maxDistance = 18;
    controls.target.set(0, 2.1, 2.2);

    controls.addEventListener('start', () => {
      userControllingCameraRef.current = true;
    });

    // 5. Cozy House Interior & Exterior Window Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xfef3c7, 0x1e293b, 0.85);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    keyLight.position.set(6, 11, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 10;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const deskLampLight = new THREE.PointLight(0xf59e0b, 3.4, 7.5, 1.4);
    deskLampLight.position.set(-1.6, 2.65, 4.9);
    scene.add(deskLampLight);

    const hearthLight = new THREE.PointLight(0xf97316, 4.2, 10, 1.4);
    hearthLight.position.set(3.4, 1.8, -2.1);
    scene.add(hearthLight);

    const treeGlowLight = new THREE.PointLight(0xf5c451, 3.4, 9, 1.4);
    treeGlowLight.position.set(-2.4, 3.2, -0.5);
    scene.add(treeGlowLight);

    const windowExteriorLight = new THREE.PointLight(0xfef08a, 4.5, 9, 1.2);
    windowExteriorLight.position.set(-0.5, 4.3, -4.7);
    scene.add(windowExteriorLight);

    // 6. Assemble 3D House Interior, Window, Fireplace, Santa Sock, Santa Tree, Table, Letter, Window Santa Cart, Active Gift & Archived Mini Gifts
    const { houseGroup, fireEmberMesh } = createHouseInteriorGroup();
    scene.add(houseGroup);

    const santaSockRig = createSantaSockRig();
    santaSockRig.root.position.set(2.35, 3.35, -2.45);
    santaSockRig.root.scale.setScalar(1.15);
    scene.add(santaSockRig.root);

    const { treeGroup, starMesh } = createChristmasTreeGroup();
    treeGroup.position.set(-3.4, 0, -1.5);
    scene.add(treeGroup);

    const deskGroup = createWritersDeskGroup();
    deskGroup.position.set(0, 0, 5.4);
    scene.add(deskGroup);

    const letterTex = new DynamicLetterTexture(renderer.capabilities.getMaxAnisotropy());
    letterTex.updateText(wishText);
    letterTextureRef.current = letterTex;

    const letterRig = createFoldableLetterRig(letterTex.texture);
    letterRig.root.position.copy(TABLE_LETTER_POS);
    scene.add(letterRig.root);

    const letterHitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.25, 1.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    letterHitProxy.layers.set(1);
    letterHitProxy.userData.isDeskLetter = true;
    letterRig.root.add(letterHitProxy);

    const windowSantaCart = createWindowSantaCartRig();
    windowSantaCart.group.position.set(-7.5, 2.05, -5.15);
    windowSantaCart.group.visible = false;
    scene.add(windowSantaCart.group);

    const giftRig = createTableGiftRig();
    giftRig.root.position.copy(TREE_GIFT_POP_POS);
    giftRig.root.visible = false;
    scene.add(giftRig.root);

    // Pre-allocated pool of small archived gift boxes around the base of the Christmas Tree!
    const miniTreeGiftPool = ARCHIVED_TREE_GIFT_SLOTS.map((slot, idx) => {
      const mini = createMiniArchivedGiftBox(slot.colorHex, idx);
      mini.group.position.copy(slot.pos);
      mini.group.rotation.y = slot.rotY;
      mini.group.visible = false;
      scene.add(mini.group);
      return mini;
    });

    // 7. Gentle Magical Sparkles & Exterior Window Snowfall
    const sparkleCount = 140;
    const sparklePositions = new Float32Array(sparkleCount * 3);
    for (let i = 0; i < sparkleCount; i++) {
      sparklePositions[i * 3] = (Math.random() - 0.5) * 14;
      sparklePositions[i * 3 + 1] = Math.random() * 7 + 0.5;
      sparklePositions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    }
    const sparkleGeo = new THREE.BufferGeometry();
    sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
    const sparkleMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.09,
      transparent: true,
      opacity: 0.7,
    });
    const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
    scene.add(sparklePoints);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 8. Raycasting for Active Gift, Small Archived Tree Gifts, and Table Letter
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    const interactiveTargets = [
      giftRig.hitProxy,
      letterHitProxy,
      ...miniTreeGiftPool.map((m) => m.hitProxy),
    ];

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    let lastHoverCheck = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveTargets, false);

      const validHit = hits.find((h) => {
        if (h.object.userData.isInteractiveGift && giftRig.root.visible) return true;
        if (
          h.object.userData.isDeskLetter &&
          letterRig.root.visible &&
          phaseRef.current === 'writing'
        ) {
          return true;
        }
        if (h.object.userData.isArchivedTreeGift) {
          const slotIdx = h.object.userData.slotIndex as number;
          return Boolean(miniTreeGiftPool[slotIdx]?.group.visible);
        }
        return false;
      });
      setIsHoveringInteractive(Boolean(validHit));
    };

    let pointerDownPos = { x: 0, y: 0 };
    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 8) return;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveTargets, false);

      for (const hit of hits) {
        if (hit.object.userData.isInteractiveGift && giftRig.root.visible) {
          onGiftTapRef.current();
          return;
        }
        if (hit.object.userData.isArchivedTreeGift) {
          const slotIdx = hit.object.userData.slotIndex as number;
          if (miniTreeGiftPool[slotIdx]?.group.visible) {
            const art = archivedGiftsRef.current[slotIdx];
            if (art) {
              onArchivedGiftTapRef.current(art);
              return;
            }
          }
        }
        if (
          hit.object.userData.isDeskLetter &&
          letterRig.root.visible &&
          phaseRef.current === 'writing'
        ) {
          onLetterClickRef.current();
          return;
        }
      }
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointermove', handlePointerMove);
    domElem.addEventListener('pointerdown', handlePointerDown);
    domElem.addEventListener('pointerup', handlePointerUp);

    // 9. Animation & Choreography Loop
    const clock = new THREE.Clock();
    let frameId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      phaseTimeRef.current += delta;
      const pTime = phaseTimeRef.current;
      const currentPhase = phaseRef.current;

      starMesh.rotation.y = elapsed * 1.3;
      hearthLight.intensity = 3.8 + Math.sin(elapsed * 9.0) * 0.6 + Math.cos(elapsed * 14.0) * 0.3;
      fireEmberMesh.scale.y = 1.05 + Math.sin(elapsed * 10.0) * 0.12;
      santaSockRig.root.rotation.z = Math.sin(elapsed * 2.2) * 0.04;

      const posAttr = sparkleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sparkleCount; i++) {
        let y = posAttr.getY(i) - delta * 0.65;
        if (y < 0.2) y = 7.2;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      santaSockRig.getOpeningWorldPosition(_sockOpeningPos);

      // Update visibility of small archived gift boxes sitting around the Christmas tree
      const totalArchived = Math.min(archivedGiftsRef.current.length, miniTreeGiftPool.length);
      const visibleArchivedCount =
        currentPhase === 'gift_archiving_to_tree'
          ? Math.max(0, totalArchived - 1)
          : totalArchived;

      for (let i = 0; i < miniTreeGiftPool.length; i++) {
        const mini = miniTreeGiftPool[i];
        const isVisible = i < visibleArchivedCount;
        mini.group.visible = isVisible;
        if (isVisible) {
          // Gentle festive shimmer on small gifts around the Christmas tree
          mini.group.position.y =
            ARCHIVED_TREE_GIFT_SLOTS[i].pos.y + Math.sin(elapsed * 2.4 + i) * 0.015;
        }
      }

      // --- 3D CHOREOGRAPHY STATE MACHINE ---
      if (currentPhase === 'writing') {
        letterRig.root.visible = true;
        letterRig.setFoldAmount(0);
        letterRig.root.position.copy(TABLE_LETTER_POS);
        letterRig.root.rotation.set(0, 0, 0);
        letterRig.root.scale.setScalar(1);

        santaSockRig.setHasLetter(false);
        windowSantaCart.group.visible = false;
        giftRig.root.visible = false;
        giftRig.setOpenAmount(0);
      } else if (currentPhase === 'gift_archiving_to_tree') {
        // When user clicks "New Chat", the old gift box shrinks and flies from the table to sit around the Christmas Tree!
        letterRig.root.visible = false;
        santaSockRig.setHasLetter(false);
        windowSantaCart.group.visible = false;
        giftRig.root.visible = true;
        giftRig.beaconRing.visible = false;

        const targetSlotIdx = Math.max(
          0,
          Math.min(archivedGiftsRef.current.length - 1, ARCHIVED_TREE_GIFT_SLOTS.length - 1)
        );
        const destSlot = ARCHIVED_TREE_GIFT_SLOTS[targetSlotIdx];

        const startPos =
          previousPhaseRef.current === 'gift_near_tree'
            ? TREE_GIFT_POP_POS
            : TABLE_GIFT_DEST_POS;

        // 0 -> 0.25s: close the gift lid quickly
        const closeT = THREE.MathUtils.clamp(pTime / 0.25, 0, 1);
        giftRig.setOpenAmount(1 - closeT);

        // 0.1s -> 1.0s: fly in a graceful arc to the Christmas tree base while shrinking to MINI_GIFT_SCALE (0.46)
        const flyT = THREE.MathUtils.clamp((pTime - 0.1) / 0.9, 0, 1);
        const smoothFly = THREE.MathUtils.smoothstep(flyT, 0, 1);

        _vec3C.lerpVectors(startPos, destSlot.pos, smoothFly);
        _vec3C.y += Math.sin(smoothFly * Math.PI) * 1.9;
        giftRig.root.position.copy(_vec3C);
        giftRig.root.rotation.set(0, smoothFly * (Math.PI * 2 + destSlot.rotY), 0);
        giftRig.root.scale.setScalar(THREE.MathUtils.lerp(1.0, MINI_GIFT_SCALE, smoothFly));
      } else if (currentPhase === 'folding_to_sock') {
        letterRig.root.visible = true;
        windowSantaCart.group.visible = false;
        giftRig.root.visible = false;

        const foldT = THREE.MathUtils.clamp(pTime / 0.6, 0, 1);
        letterRig.setFoldAmount(foldT);

        const flyT = THREE.MathUtils.clamp((pTime - 0.6) / 0.9, 0, 1);
        const smoothFly = THREE.MathUtils.smoothstep(flyT, 0, 1);

        _vec3A.copy(TABLE_LETTER_POS);
        _vec3C.lerpVectors(_vec3A, _sockOpeningPos, smoothFly);
        _vec3C.y += Math.sin(smoothFly * Math.PI) * 1.85;

        letterRig.root.position.copy(_vec3C);
        letterRig.root.rotation.set(
          smoothFly * 1.1,
          smoothFly * Math.PI * 1.2,
          -smoothFly * 0.2
        );
        letterRig.root.scale.setScalar(1 - smoothFly * 0.62);

        if (flyT >= 0.95) {
          letterRig.root.visible = false;
          santaSockRig.setHasLetter(true);
        }
      } else if (currentPhase === 'santa_window_peek') {
        windowSantaCart.group.visible = true;
        giftRig.root.visible = false;

        // 0 -> 0.95s: Santa's sleigh-cart pulls up outside the see-through window
        const arriveT = THREE.MathUtils.clamp(pTime / 0.95, 0, 1);
        const smoothArrive = THREE.MathUtils.smoothstep(arriveT, 0, 1);
        const cartX = THREE.MathUtils.lerp(-5.8, -0.55, smoothArrive);
        windowSantaCart.group.position.set(cartX, 2.05, -5.02);

        if (arriveT < 1) {
          windowSantaCart.wheels.forEach((w) => {
            w.rotation.z -= delta * 7;
          });
        }

        // 0.7s -> 1.25s: Santa turns toward the window and leans in to peek inside
        const peekT = THREE.MathUtils.smoothstep(
          THREE.MathUtils.clamp((pTime - 0.7) / 0.55, 0, 1),
          0,
          1
        );

        // 0.95s -> 1.6s: Folded letter flies out of the Santa Sock into Santa's outstretched hands at the window (no hand shaking!)
        const letterToSantaT = THREE.MathUtils.clamp((pTime - 0.95) / 0.65, 0, 1);
        const catchLetterT = THREE.MathUtils.smoothstep(letterToSantaT, 0, 1);

        // 1.65s -> 2.85s: After catching the letter, Santa turns around to his big Gift Bag in the back of the cart and checks inside his bag for a gift!
        const checkBagT = THREE.MathUtils.smoothstep(
          THREE.MathUtils.clamp((pTime - 1.65) / 0.95, 0, 1),
          0,
          1
        );

        windowSantaCart.setSantaAction({
          peekT,
          catchLetterT,
          checkBagT,
          elapsed,
        });

        if (letterToSantaT > 0 && letterToSantaT < 1) {
          santaSockRig.setHasLetter(false);
          letterRig.root.visible = true;
          letterRig.setFoldAmount(1);
          _vec3B.set(-0.35, 3.55, -4.45); // Right into Santa's hands at the window
          _vec3C.lerpVectors(_sockOpeningPos, _vec3B, catchLetterT);
          _vec3C.y += Math.sin(letterToSantaT * Math.PI) * 0.55;
          letterRig.root.position.copy(_vec3C);
          letterRig.root.scale.setScalar(0.36);
        } else if (letterToSantaT >= 1) {
          santaSockRig.setHasLetter(false);
          letterRig.root.visible = false;
        } else {
          santaSockRig.setHasLetter(true);
          letterRig.root.visible = false;
        }
      } else if (currentPhase === 'gift_near_tree') {
        letterRig.root.visible = false;
        santaSockRig.setHasLetter(false);

        const departT = THREE.MathUtils.clamp(pTime / 1.1, 0, 1);
        if (departT < 1) {
          windowSantaCart.group.visible = true;
          windowSantaCart.setSantaAction({
            peekT: 1 - departT,
            catchLetterT: 0,
            checkBagT: 0,
            elapsed,
          });
          windowSantaCart.group.position.set(
            THREE.MathUtils.lerp(-0.55, 5.2, THREE.MathUtils.smoothstep(departT, 0, 1)),
            2.05,
            -5.02
          );
        } else {
          windowSantaCart.group.visible = false;
        }

        giftRig.root.visible = true;
        giftRig.beaconRing.visible = true;
        giftRig.setOpenAmount(0);

        const popScale =
          pTime < 0.55
            ? THREE.MathUtils.smoothstep(pTime / 0.55, 0, 1) * 1.18
            : 1.05 + Math.sin(elapsed * 4.2) * 0.06;

        giftRig.root.position.set(
          TREE_GIFT_POP_POS.x,
          TREE_GIFT_POP_POS.y + Math.abs(Math.sin(elapsed * 3.6)) * 0.14,
          TREE_GIFT_POP_POS.z
        );
        giftRig.root.rotation.set(0, Math.sin(elapsed * 2.4) * 0.22, 0);
        giftRig.root.scale.setScalar(Math.max(0.01, popScale));
        giftRig.beaconRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.15);
      } else if (currentPhase === 'gift_flying_to_table') {
        letterRig.root.visible = false;
        santaSockRig.setHasLetter(false);
        windowSantaCart.group.visible = false;
        giftRig.root.visible = true;
        giftRig.beaconRing.visible = false;

        const flyT = THREE.MathUtils.clamp(pTime / 0.95, 0, 1);
        const smoothFly = THREE.MathUtils.smoothstep(flyT, 0, 1);

        _vec3C.lerpVectors(TREE_GIFT_POP_POS, TABLE_GIFT_DEST_POS, smoothFly);
        _vec3C.y += Math.sin(smoothFly * Math.PI) * 1.85;
        giftRig.root.position.copy(_vec3C);
        giftRig.root.rotation.set(0, (1 - smoothFly) * Math.PI * 2, 0);
        giftRig.root.scale.setScalar(1);

        const openT = THREE.MathUtils.clamp((pTime - 0.75) / 0.5, 0, 1);
        giftRig.setOpenAmount(THREE.MathUtils.smoothstep(openT, 0, 1));
      } else if (currentPhase === 'gift_opened') {
        letterRig.root.visible = false;
        santaSockRig.setHasLetter(false);
        windowSantaCart.group.visible = false;
        giftRig.root.visible = true;
        giftRig.beaconRing.visible = false;
        giftRig.root.position.copy(TABLE_GIFT_DEST_POS);
        giftRig.root.rotation.set(0, 0, 0);
        giftRig.root.scale.setScalar(1);
        giftRig.setOpenAmount(1);
      }

      // --- SMOOTH CAMERA CHOREOGRAPHY ---
      const activePreset = cameraPresetRef.current;
      if (!userControllingCameraRef.current) {
        if (activePreset === 'window') {
          _camTargetPos.set(-0.4, 3.85, 1.8);
          _camLookTarget.set(-0.5, 3.55, -4.5);
        } else if (activePreset === 'tree') {
          _camTargetPos.set(-0.8, 3.2, 4.8);
          _camLookTarget.set(-2.6, 1.2, -0.6);
        } else if (activePreset === 'room') {
          _camTargetPos.set(0, 5.1, 10.4);
          _camLookTarget.set(0, 2.2, 0.2);
        } else if (activePreset === 'desk') {
          _camTargetPos.set(0, 3.65, 8.25);
          _camLookTarget.set(0, 1.85, 5.2);
        } else {
          if (currentPhase === 'folding_to_sock') {
            _camTargetPos.set(0.6, 4.1, 7.6);
            _camLookTarget.set(1.6, 2.7, -0.8);
          } else if (currentPhase === 'santa_window_peek') {
            _camTargetPos.set(-0.2, 3.85, 2.6);
            _camLookTarget.set(-0.5, 3.55, -4.4);
          } else if (
            currentPhase === 'gift_near_tree' ||
            currentPhase === 'gift_archiving_to_tree'
          ) {
            _camTargetPos.set(-0.5, 3.2, 5.4);
            _camLookTarget.set(-2.3, 1.1, -0.4);
          } else if (
            currentPhase === 'gift_flying_to_table' ||
            currentPhase === 'gift_opened'
          ) {
            _camTargetPos.set(0, 3.6, 8.15);
            _camLookTarget.set(0, 1.95, 5.3);
          } else {
            _camTargetPos.set(0, 4.05, 8.95);
            _camLookTarget.set(0, 2.1, 2.2);
          }
        }

        const dampLambda = 3.2;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _camTargetPos.x,
          dampLambda,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _camTargetPos.y,
          dampLambda,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _camTargetPos.z,
          dampLambda,
          delta
        );

        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          _camLookTarget.x,
          dampLambda,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          _camLookTarget.y,
          dampLambda,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          _camLookTarget.z,
          dampLambda,
          delta
        );
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      domElem.removeEventListener('pointermove', handlePointerMove);
      domElem.addEventListener('pointerdown', handlePointerDown);
      domElem.addEventListener('pointerup', handlePointerUp);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      letterTex.dispose();
      controls.dispose();
      renderer.dispose();
      if (domElem.parentNode === container) {
        container.removeChild(domElem);
      }
    };
  }, []);

  return (
    <div
      ref={canvasMountRef}
      className={`w-full h-full relative select-none ${
        isHoveringInteractive ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
      }`}
      aria-label="Interactive 3D Christmas House with Writing Table, Fireplace Santa Sock, See-Through Window with Peeking Santa Cart, and Tree Gift Collection"
    />
  );
};
