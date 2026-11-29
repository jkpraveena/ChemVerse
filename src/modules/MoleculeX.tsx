import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { ELEMENT_BY_SYMBOL, MOLECULES, type MoleculeSpec } from '../chemistry-core';
import { useApp } from '../context/AppContext';
import { Button, Card, SegmentedControl } from '../components/ui/Primitives';

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

const COVALENT_RADII_SCALE: Record<string, number> = {
  H: 0.28,
  B: 0.44,
  C: 0.44,
  N: 0.41,
  O: 0.40,
  F: 0.38,
  P: 0.54,
  S: 0.52,
  Cl: 0.50,
  Ni: 0.62,
  Xe: 0.64,
};

function detectWebGLSupport(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export const MoleculeX: React.FC = () => {
  const { locale, theme } = useApp();
  const [selectedId, setSelectedId] = useState<string>('h2o');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [renderStyle, setRenderStyle] = useState<'ball-stick' | 'space-fill'>('ball-stick');
  const [showLonePairs, setShowLonePairs] = useState<boolean>(true);
  const [selectedAtomInfo, setSelectedAtomInfo] = useState<string | null>(null);

  const webglCheck = useMemo(() => detectWebGLSupport(), []);
  const effectiveMode = webglCheck.supported ? viewMode : '2d';

  const molecule: MoleculeSpec = useMemo(
    () => MOLECULES.find((m) => m.id === selectedId) ?? MOLECULES[0],
    [selectedId]
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  // Build and update Three.js 3D scene
  useEffect(() => {
    if (effectiveMode !== '3d') return;
    const container = mountRef.current;
    if (!container) return;

    const { isSoftwareGl } = webglCheck;
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme === 'dark' ? '#0B1120' : '#F1F5F9');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 6.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    // Three-point studio lighting rig
    const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.6);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
    rimLight.position.set(-5, -2, -6);
    scene.add(rimLight);

    // Build Composite THREE.Group for the Molecule
    const molGroup = new THREE.Group();
    const disposables: Array<{ dispose: () => void }> = [envTexture];
    const clickableMeshes: THREE.Mesh[] = [];

    const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
    const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 20);
    disposables.push(sphereGeo, cylGeo);

    const bondMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x94a3b8 : 0x64748b,
      roughness: 0.45,
      metalness: 0.2,
    });
    disposables.push(bondMat);

    // Center molecule around origin
    const centroid = new THREE.Vector3();
    molecule.atoms.forEach((a) => centroid.add(_vecA.set(a.x, a.y, a.z)));
    centroid.divideScalar(molecule.atoms.length || 1);

    molecule.atoms.forEach((atom, idx) => {
      const el = ELEMENT_BY_SYMBOL[atom.element];
      const cpkHex = el?.cpkColor ?? '#CBD5E1';
      const baseRadius = COVALENT_RADII_SCALE[atom.element] ?? 0.46;
      const radius = renderStyle === 'space-fill' ? baseRadius * 2.15 : baseRadius;

      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(cpkHex),
        roughness: atom.element === 'Ni' ? 0.25 : 0.38,
        metalness: atom.element === 'Ni' ? 0.7 : 0.08,
        clearcoat: 0.35,
        clearcoatRoughness: 0.25,
      });
      disposables.push(mat);

      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.position.set(atom.x - centroid.x, atom.y - centroid.y, atom.z - centroid.z);
      mesh.scale.setScalar(radius);
      mesh.userData = {
        atomLabel: `${atom.element} (#${idx + 1})${atom.lonePairs ? ` · ${atom.lonePairs} lone pair(s)` : ''}`,
      };
      clickableMeshes.push(mesh);
      molGroup.add(mesh);

      // Optional VSEPR Lone Pair Lobes
      if (showLonePairs && atom.lonePairs && atom.lonePairs > 0 && renderStyle === 'ball-stick') {
        const lobeMat = new THREE.MeshPhysicalMaterial({
          color: 0xa78bfa,
          roughness: 0.3,
          metalness: 0.0,
          transparent: true,
          opacity: 0.42,
        });
        disposables.push(lobeMat);

        // Compute outward direction away from bonded neighbors
        const bondedVec = new THREE.Vector3();
        molecule.bonds.forEach((b) => {
          const otherId = b.from === atom.id ? b.to : b.to === atom.id ? b.from : -1;
          if (otherId >= 0) {
            const other = molecule.atoms.find((oa) => oa.id === otherId);
            if (other) {
              bondedVec.add(
                new THREE.Vector3(other.x - atom.x, other.y - atom.y, other.z - atom.z).normalize()
              );
            }
          }
        });
        const outward = bondedVec.lengthSq() > 0.001 ? bondedVec.negate().normalize() : new THREE.Vector3(0, 1, 0);
        const perp = Math.abs(outward.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const ortho = new THREE.Vector3().crossVectors(outward, perp).normalize();

        for (let lp = 0; lp < atom.lonePairs; lp++) {
          const lobeDir = outward.clone();
          if (atom.lonePairs === 2) {
            const sign = lp === 0 ? 1 : -1;
            lobeDir.addScaledVector(ortho, sign * 0.55).normalize();
          }
          const lobe = new THREE.Mesh(sphereGeo, lobeMat);
          lobe.scale.set(0.24, 0.42, 0.24);
          lobe.quaternion.setFromUnitVectors(_up, lobeDir);
          lobe.position.copy(mesh.position).addScaledVector(lobeDir, radius + 0.34);
          molGroup.add(lobe);
        }
      }
    });

    if (renderStyle === 'ball-stick') {
      molecule.bonds.forEach((bond) => {
        const a1 = molecule.atoms.find((a) => a.id === bond.from);
        const a2 = molecule.atoms.find((a) => a.id === bond.to);
        if (!a1 || !a2) return;

        _vecA.set(a1.x - centroid.x, a1.y - centroid.y, a1.z - centroid.z);
        _vecB.set(a2.x - centroid.x, a2.y - centroid.y, a2.z - centroid.z);
        _mid.copy(_vecA).add(_vecB).multiplyScalar(0.5);
        _dir.copy(_vecB).sub(_vecA);
        const len = _dir.length();
        if (len < 0.001) return;
        _dir.normalize();
        _quat.setFromUnitVectors(_up, _dir);

        const perp = Math.abs(_dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const offsetAxis = new THREE.Vector3().crossVectors(_dir, perp).normalize();

        const offsets = bond.order === 1 ? [0] : bond.order === 2 ? [-0.08, 0.08] : [-0.11, 0, 0.11];
        const cylRadius = bond.order === 1 ? 0.085 : 0.05;

        offsets.forEach((off) => {
          const cyl = new THREE.Mesh(cylGeo, bondMat);
          cyl.position.copy(_mid).addScaledVector(offsetAxis, off);
          cyl.quaternion.copy(_quat);
          cyl.scale.set(cylRadius, len, cylRadius);
          molGroup.add(cyl);
        });
      });
    }

    scene.add(molGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.2;
    controls.maxDistance = 14;
    controlsRef.current = controls;

    // On-demand render scheduler with software-WebGL afterDraw pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    // Raycast click-to-inspect atom
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        setSelectedAtomInfo(String(hits[0].object.userData.atomLabel ?? ''));
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [molecule, renderStyle, showLonePairs, theme, effectiveMode, webglCheck]);

  const resetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 1.4, 6.2);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      requestRenderRef.current?.();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta' ? 'MoleculeX · 3D & 2D மூலக்கூறு ஆய்வகம்' : 'MoleculeX · 3D & 2D Molecular Geometry Lab'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {locale === 'ta'
              ? 'VSEPR வடிவங்கள், இனக்கலப்பு, பிணைப்புக் கோணங்கள் மற்றும் தனித்த எலக்ட்ரான் இரட்டைகள்.'
              : 'Inspect syllabus-accurate VSEPR shapes, hybridization, bond angles, lone pairs, and polarity.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            value={effectiveMode}
            onChange={(v) => setViewMode(v as '3d' | '2d')}
            options={[
              { value: '3d', label: '3D WebGL' },
              { value: '2d', label: '2D Projection' },
            ]}
          />
          {effectiveMode === '3d' && (
            <SegmentedControl
              value={renderStyle}
              onChange={(v) => setRenderStyle(v as 'ball-stick' | 'space-fill')}
              options={[
                { value: 'ball-stick', label: 'Ball & Stick' },
                { value: 'space-fill', label: 'Space-Filling' },
              ]}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Curated Molecule Selector */}
        <div className="space-y-2 lg:col-span-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {locale === 'ta' ? 'பாடத்திட்ட மூலக்கூறுகள்' : 'Curated Syllabus Library (PubChem Verified)'}
          </div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 max-h-[540px] overflow-y-auto pr-1">
            {MOLECULES.map((m) => {
              const active = m.id === molecule.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(m.id);
                    setSelectedAtomInfo(null);
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-indigo-600 bg-indigo-50/70 dark:border-cyan-500 dark:bg-cyan-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-indigo-700 dark:text-cyan-400">
                      {m.formula}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {m.hybridization}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-950 dark:text-white">
                    {locale === 'ta' ? m.tamilName : m.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {m.vseprNotation} · {m.geometry.split('(')[0].trim()}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D / 2D Stage + VSEPR Properties */}
        <div className="space-y-4 lg:col-span-8">
          <Card className="overflow-hidden">
            {/* Stage Viewport */}
            <div className="relative h-[420px] w-full bg-slate-100 dark:bg-[#0B1120]">
              {effectiveMode === '3d' ? (
                <div ref={mountRef} className="h-full w-full" aria-label={`3D model of ${molecule.name}`} />
              ) : (
                <svg viewBox="-4 -3 8 6" className="h-full w-full" role="img" aria-label={`2D molecular projection of ${molecule.name}`}>
                  {molecule.bonds.map((b, idx) => {
                    const a1 = molecule.atoms.find((a) => a.id === b.from);
                    const a2 = molecule.atoms.find((a) => a.id === b.to);
                    if (!a1 || !a2) return null;
                    return (
                      <line
                        key={idx}
                        x1={a1.x}
                        y1={-a1.y}
                        x2={a2.x}
                        y2={-a2.y}
                        stroke={theme === 'dark' ? '#94A3B8' : '#475569'}
                        strokeWidth={b.order === 1 ? 0.08 : b.order === 2 ? 0.14 : 0.2}
                        strokeLinecap="round"
                      />
                    );
                  })}
                  {molecule.atoms.map((a) => {
                    const cpk = ELEMENT_BY_SYMBOL[a.element]?.cpkColor ?? '#CBD5E1';
                    return (
                      <g key={a.id}>
                        <circle
                          cx={a.x}
                          cy={-a.y}
                          r={a.element === 'H' ? 0.28 : 0.42}
                          fill={cpk}
                          stroke={theme === 'dark' ? '#E2E8F0' : '#0F172A'}
                          strokeWidth="0.04"
                        />
                        <text
                          x={a.x}
                          y={-a.y + 0.12}
                          textAnchor="middle"
                          fontSize="0.32"
                          fontWeight="bold"
                          fill="#0F172A"
                        >
                          {a.element}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}

              {/* Bottom Control Bar (Zero viewport center occlusion) */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900/95">
                {effectiveMode === '3d' && (
                  <>
                    <Button size="sm" variant="ghost" onClick={resetCamera}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset View</span>
                    </Button>
                    <label className="inline-flex items-center gap-1.5 px-2 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={showLonePairs}
                        onChange={(e) => setShowLonePairs(e.target.checked)}
                        className="accent-indigo-600"
                      />
                      <span>Lone-Pair Lobes</span>
                    </label>
                  </>
                )}
                {selectedAtomInfo && (
                  <span className="border-l border-slate-300 pl-2 font-mono text-indigo-700 dark:border-slate-700 dark:text-cyan-300 whitespace-nowrap">
                    Selected: {selectedAtomInfo}
                  </span>
                )}
              </div>
            </div>

            {/* Scientific Specifications */}
            <div className="p-5 space-y-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    {locale === 'ta' ? molecule.tamilName : molecule.name} ({molecule.formula})
                  </h2>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    IUPAC: {molecule.iupacName} · {molecule.unitRef} · PubChem CID {molecule.pubchemCid}
                    {!molecule.tamilVerified && ' · Tamil term pending teacher verification'}
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-cyan-400">
                  {molecule.vseprNotation}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {molecule.description}
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Geometry</div>
                  <div className="mt-1 font-semibold">{molecule.geometry}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Hybridization</div>
                  <div className="mt-1 font-mono font-semibold">{molecule.hybridization}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Bond Angles</div>
                  <div className="mt-1 font-mono font-semibold tabular-nums">{molecule.bondAngles}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Polarity / Dipole</div>
                  <div className="mt-1 font-semibold">
                    {molecule.polarity} ({molecule.dipoleMomentDebye})
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
