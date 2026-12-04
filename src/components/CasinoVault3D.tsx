import {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  applyFinishToGroup,
  buildCardFanGroup,
  buildChipStackGroup,
  buildDicePairGroup,
  buildDisplayPlinth,
  buildRouletteWheelGroup,
  CASINO_OBJECT_META,
  createContactShadowTexture,
  disposeObjectTree,
  VAULT_FINISHES,
  type CasinoObjectId,
  type VaultFinishId,
} from '../three/casinoObjects';
import type {EraMode} from '../types/casino';
import {playCardDeal, playChipClick} from '../utils/sound';
import {triggerMascotLine} from './MascotCommentator';

interface CasinoVault3DProps {
  era: EraMode;
}

const OBJECT_OPTIONS: Array<{id: CasinoObjectId; label: string}> = [
  {id: 'roulette', label: 'Roulette'},
  {id: 'chips', label: 'Chip Stack'},
  {id: 'dice', label: 'Ruby Dice'},
  {id: 'cards', label: 'Card Fan'},
];

const FINISH_OPTIONS: Array<{id: VaultFinishId; swatch: string; label: string}> = [
  {id: 'classic', swatch: '#D4A843', label: 'Mahogany & Gold'},
  {id: 'cobalt', swatch: '#60A5FA', label: 'Platinum & Cobalt'},
  {id: 'cyber', swatch: '#22D3EE', label: 'Cyber Neon 2077'},
];

// Reusable module-scope math objects (zero GC in render loop)
const _rayPointer = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function CasinoVault3D({era}: CasinoVault3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [activeId, setActiveId] = useState<CasinoObjectId>('roulette');
  const [finishId, setFinishId] = useState<VaultFinishId>(
    era === '2077' ? 'cyber' : 'classic'
  );
  const [explodePct, setExplodePct] = useState(0);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [interactionNote, setInteractionNote] = useState(
    'Drag to orbit · Scroll to zoom · Click the 3D object to trigger motion'
  );

  // Mutable simulation refs so React updates never tear down WebGLRenderer
  const activeIdRef = useRef<CasinoObjectId>(activeId);
  const finishIdRef = useRef<VaultFinishId>(finishId);
  const explodeTargetRef = useRef<number>(0);
  const explodeCurrentRef = useRef<number>(0);

  const wheelVelRef = useRef(0.35);
  const ballVelRef = useRef(-0.75);
  const chipShuffleTimeRef = useRef(-10);
  const diceTumbleRef = useRef<{
    active: boolean;
    elapsed: number;
    targetRot0: [number, number, number];
    targetRot1: [number, number, number];
  }>({
    active: false,
    elapsed: 0,
    targetRot0: [0, 0.25, 0],
    targetRot1: [0, -0.45, 0],
  });
  const cardsFlippedRef = useRef(false);

  const rebuildModelRef = useRef<((id: CasinoObjectId, finish: VaultFinishId) => void) | null>(
    null
  );
  const rethemeModelRef = useRef<((finish: VaultFinishId) => void) | null>(null);

  useEffect(() => {
    if (era === '2077') {
      setFinishId('cyber');
    } else if (era === '2010') {
      setFinishId('cobalt');
    } else if (era === 'now') {
      setFinishId('classic');
    }
  }, [era]);

  const triggerAction = useCallback((idOverride?: CasinoObjectId) => {
    const id = idOverride ?? activeIdRef.current;
    if (id === 'roulette') {
      playChipClick();
      wheelVelRef.current = 7.5 + Math.random() * 2.5;
      ballVelRef.current = -(12.0 + Math.random() * 3.0);
      setInteractionNote('Wheel spinning—drag to inspect the brass rotor in 3D.');
      triggerMascotLine('Spinning the 3D brass turret—watch that ivory ball fly!', false);
    } else if (id === 'chips') {
      playChipClick();
      chipShuffleTimeRef.current = 0;
      setInteractionNote('Chip stack riffled—slide Explode to inspect clay inlays.');
      triggerMascotLine('A crisp 3D chip riffle. Notice the $500 inlays at the base!', false);
    } else if (id === 'dice') {
      playChipClick();
      const quarters = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
      const pick = () => quarters[Math.floor(Math.random() * quarters.length)];
      diceTumbleRef.current = {
        active: true,
        elapsed: 0,
        targetRot0: [pick(), Math.random() * Math.PI, pick()],
        targetRot1: [pick(), Math.random() * Math.PI, pick()],
      };
      setInteractionNote('Precision ruby dice tumbled—drag to read every pip.');
      triggerMascotLine('Tumbling precision 3D dice across the felt plinth!', false);
    } else if (id === 'cards') {
      playCardDeal();
      cardsFlippedRef.current = !cardsFlippedRef.current;
      setInteractionNote(
        cardsFlippedRef.current
          ? 'Cards flipped to show gold Union Royale backs.'
          : 'Cards revealed: King of Hearts, Ace of Spades, Queen of Diamonds.'
      );
      triggerMascotLine(
        cardsFlippedRef.current
          ? 'Flipped those 3D cards cleanly—admire that gold monogram.'
          : 'Ace of Spades front and center in 3D!',
        false
      );
    }
  }, []);

  const triggerActionRef = useRef(triggerAction);
  useEffect(() => {
    triggerActionRef.current = triggerAction;
  }, [triggerAction]);

  useEffect(() => {
    activeIdRef.current = activeId;
    cardsFlippedRef.current = false;
    rebuildModelRef.current?.(activeId, finishIdRef.current);
  }, [activeId]);

  useEffect(() => {
    finishIdRef.current = finishId;
    rethemeModelRef.current?.(finishId);
  }, [finishId]);

  useEffect(() => {
    explodeTargetRef.current = explodePct / 100;
  }, [explodePct]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key.toLowerCase() === 'h') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initWidth = container.clientWidth || 900;
    const initHeight = container.clientHeight || 480;
    renderer.setSize(initWidth, initHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const bgHex = 0x0b0f0e;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, initWidth / initHeight, 0.1, 60);
    camera.position.set(0, 3.1, 5.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.65, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.9;
    controls.maxDistance = 8.8;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.7;

    // 3-Point Studio Lighting + Cool Hemisphere Fill
    const hemiLight = new THREE.HemisphereLight(0xcbe5ff, 0x1a1512, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
    rimLight.position.set(-4.5, 3.8, -4.5);
    scene.add(rimLight);

    // Contact Shadow Ground Plane
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.5,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.35;
    scene.add(shadowPlane);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const plinth = buildDisplayPlinth(VAULT_FINISHES[finishIdRef.current]);
    scene.add(plinth);

    const stageHolder = new THREE.Group();
    scene.add(stageHolder);
    let currentObjectGroup: THREE.Group | null = null;

    const buildActiveObject = (id: CasinoObjectId, finishKey: VaultFinishId) => {
      if (currentObjectGroup) {
        stageHolder.remove(currentObjectGroup);
        disposeObjectTree(currentObjectGroup);
        currentObjectGroup = null;
      }
      const theme = VAULT_FINISHES[finishKey];
      if (id === 'roulette') {
        currentObjectGroup = buildRouletteWheelGroup(theme, maxAnisotropy);
      } else if (id === 'chips') {
        currentObjectGroup = buildChipStackGroup(theme, maxAnisotropy);
      } else if (id === 'dice') {
        currentObjectGroup = buildDicePairGroup(theme);
      } else {
        currentObjectGroup = buildCardFanGroup(theme, maxAnisotropy);
      }
      stageHolder.add(currentObjectGroup);
    };

    rebuildModelRef.current = buildActiveObject;
    rethemeModelRef.current = (finishKey: VaultFinishId) => {
      const theme = VAULT_FINISHES[finishKey];
      applyFinishToGroup(plinth, theme);
      if (currentObjectGroup) {
        applyFinishToGroup(currentObjectGroup, theme);
      }
    };

    buildActiveObject(activeIdRef.current, finishIdRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster for direct 3D object click & hover cursor
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = {x: 0, y: 0};
    let lastHoverCheck = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = {x: e.clientX, y: e.clientY};
      controls.autoRotate = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 60 || !currentObjectGroup) return;
      lastHoverCheck = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayPointer, camera);
      const hits = raycaster.intersectObject(currentObjectGroup, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36 || !currentObjectGroup) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayPointer, camera);
      const hits = raycaster.intersectObject(currentObjectGroup, true);
      if (hits.length > 0) {
        triggerActionRef.current();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Animation loop with software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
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
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const obj = currentObjectGroup;

      // Smooth Explode damping
      explodeCurrentRef.current = THREE.MathUtils.damp(
        explodeCurrentRef.current,
        explodeTargetRef.current,
        7,
        delta
      );

      if (obj) {
        const exp = explodeCurrentRef.current;

        obj.children.forEach((child) => {
          const baseY = typeof child.userData.baseY === 'number' ? child.userData.baseY : child.position.y;
          const expOffset =
            typeof child.userData.explodeOffset === 'number' ? child.userData.explodeOffset : 0;
          child.position.y = baseY + exp * expOffset;
        });

        const id = activeIdRef.current;
        if (id === 'roulette') {
          const rotor = obj.getObjectByName('rotor');
          const ballOrbit = obj.getObjectByName('ball-orbit');
          wheelVelRef.current = THREE.MathUtils.damp(wheelVelRef.current, 0.35, 1.35, delta);
          ballVelRef.current = THREE.MathUtils.damp(ballVelRef.current, -0.55, 1.15, delta);
          if (rotor) rotor.rotation.y += wheelVelRef.current * delta;
          if (ballOrbit) ballOrbit.rotation.y += ballVelRef.current * delta;
        } else if (id === 'chips') {
          if (chipShuffleTimeRef.current >= 0 && chipShuffleTimeRef.current < 1.3) {
            chipShuffleTimeRef.current += delta;
            const t = chipShuffleTimeRef.current;
            obj.children.forEach((child) => {
              const idx = Number(child.userData.chipIndex ?? 0);
              const phase = Math.max(0, t - idx * 0.055);
              if (phase > 0 && phase < 0.7) {
                const wave = Math.sin((phase / 0.7) * Math.PI);
                const baseY = Number(child.userData.baseY ?? 0);
                const expOffset = Number(child.userData.explodeOffset ?? 0);
                child.position.y = baseY + exp * expOffset + wave * 0.28;
                child.rotation.y += delta * 6.5 * wave;
              }
            });
          }
        } else if (id === 'dice') {
          const tumble = diceTumbleRef.current;
          if (tumble.active) {
            tumble.elapsed += delta;
            const progress = Math.min(1, tumble.elapsed / 0.85);
            const arc = Math.sin(progress * Math.PI) * 1.15;
            obj.children.forEach((die, idx) => {
              const target = idx === 0 ? tumble.targetRot0 : tumble.targetRot1;
              const baseY = Number(die.userData.baseY ?? 0.45);
              const expOffset = Number(die.userData.explodeOffset ?? 0);
              die.position.y = baseY + exp * expOffset + arc;
              die.rotation.x = THREE.MathUtils.damp(die.rotation.x, target[0] + Math.PI * 2, 7, delta);
              die.rotation.y = THREE.MathUtils.damp(die.rotation.y, target[1] + Math.PI * 2, 7, delta);
              die.rotation.z = THREE.MathUtils.damp(die.rotation.z, target[2], 7, delta);
            });
            if (progress >= 1) tumble.active = false;
          }
        } else if (id === 'cards') {
          const targetRotY = cardsFlippedRef.current ? Math.PI : 0;
          obj.children.forEach((child) => {
            if (typeof child.userData.cardIndex === 'number') {
              child.rotation.y = THREE.MathUtils.damp(child.rotation.y, targetRotY, 8, delta);
            }
          });
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      if (currentObjectGroup) disposeObjectTree(currentObjectGroup);
      disposeObjectTree(plinth);
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const meta = CASINO_OBJECT_META[activeId];

  return (
    <section
      id="vault-3d"
      className="mx-auto max-w-7xl px-6 py-14 lg:px-10"
      aria-labelledby="vault-3d-heading"
    >
      <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#D4A843]">
            Interactive WebGL Studio · Drag to Orbit & Click Objects
          </p>
          <h2
            id="vault-3d-heading"
            className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#F4F1EA]"
          >
            3D Casino Vault
          </h2>
        </div>
        <p className="text-xs text-[#9CA3AF]">{interactionNote}</p>
      </div>

      {/* Unobstructed 3D Canvas Viewport with Unified Collapsible Bottom Dock */}
      <div className="relative h-[460px] sm:h-[520px] w-full overflow-hidden rounded-xl border border-white/15 bg-[#0B0F0E]">
        {webglError ? (
          <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
            <p className="font-display text-xl text-[#F4F1EA]">
              {meta.title}
            </p>
            <p className="mt-2 max-w-md text-sm text-[#9CA3AF]">
              Interactive WebGL hardware acceleration is currently unavailable in this view.
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="h-full w-full" aria-label={`Interactive 3D ${meta.title}`} />
        )}

        {/* Minimal Top-Left Spec Title (never obscures center 3D model) */}
        <div className="pointer-events-none absolute top-4 left-4 z-10 rounded-lg border border-white/10 bg-[#0B0F0E]/88 px-3.5 py-2">
          <p className="font-display text-sm font-semibold text-[#F4F1EA]">{meta.title}</p>
          <p className="text-[11px] text-[#9CA3AF]">{meta.subtitle}</p>
        </div>

        {/* Collapsible Unified Bottom Control Dock (Zero backdrop-filter over WebGL) */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center px-3 transition-transform duration-300"
          style={{
            transform: dockOpen ? 'translateY(0)' : 'translateY(calc(100% - 34px))',
          }}
        >
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="pointer-events-auto mb-1.5 rounded-t-md border border-b-0 border-white/15 bg-[#0B0F0E]/94 px-3 py-1 font-mono-tabular text-[11px] font-medium text-[#C7C3B8] hover:text-[#F4F1EA] cursor-pointer"
          >
            {dockOpen ? '▾ Hide 3D Controls' : '▴ Show 3D Controls'}
          </button>

          <div className="pointer-events-auto flex w-full max-w-[900px] flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#0B0F0E]/94 px-4 py-3 shadow-2xl">
            {/* Object Switcher */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#131A17] p-1">
              {OBJECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playChipClick();
                    setActiveId(opt.id);
                  }}
                  className={`min-h-[32px] rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeId === opt.id
                      ? 'bg-[#D4A843] text-[#0B0F0E]'
                      : 'text-[#C7C3B8] hover:text-[#F4F1EA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Primary Trigger Action */}
            <button
              type="button"
              onClick={() => triggerAction()}
              className="min-h-[36px] rounded-md bg-[#D4A843] px-4 py-1.5 text-xs font-semibold text-[#0B0F0E] hover:bg-[#E2BA5B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {meta.actionLabel}
            </button>

            {/* Exploded View Slider */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="vault-explode-slider"
                className="font-mono-tabular text-[11px] text-[#9CA3AF] whitespace-nowrap"
              >
                Explode {explodePct}%
              </label>
              <input
                id="vault-explode-slider"
                type="range"
                min={0}
                max={100}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="w-24 accent-[#D4A843] cursor-pointer"
              />
            </div>

            {/* Finish Swatches */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Material Finish">
              {FINISH_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  title={f.label}
                  aria-label={`Finish: ${f.label}`}
                  onClick={() => setFinishId(f.id)}
                  className={`h-6 w-6 rounded-full border-2 transition-transform cursor-pointer ${
                    finishId === f.id ? 'scale-110 border-white' : 'border-white/25 opacity-75 hover:opacity-100'
                  }`}
                  style={{backgroundColor: f.swatch}}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
